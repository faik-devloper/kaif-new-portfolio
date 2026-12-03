import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';

const ROOT_DIR = process.cwd();
const OUT_DIR = path.join(ROOT_DIR, 'promo-video', 'output');
const WORK_DIR = path.join(ROOT_DIR, 'promo-video', '.work');
const AUDIO_WAV = path.join(WORK_DIR, 'score.wav');
const OUTPUT_MP4 = path.join(OUT_DIR, 'kaif-beyond-the-screen-promo.mp4');
const ARTIFACT_DIR = path.join(ROOT_DIR, '.aistudio', 'artifacts', 'computer_use');
const ARTIFACT_MP4 = path.join(ARTIFACT_DIR, 'kaif-beyond-the-screen-promo.mp4');

const PORT = 4199;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.wav': 'audio/wav',
  '.mp4': 'video/mp4',
};

function resolveSafeStaticPath(urlPathname) {
  const clean = decodeURIComponent(urlPathname.split('?')[0]);
  if (!clean.startsWith('/public/') && !clean.startsWith('/promo-video/')) {
    return null;
  }
  const resolved = path.resolve(ROOT_DIR, '.' + clean);
  const allowedBasePublic = path.resolve(ROOT_DIR, 'public') + path.sep;
  const allowedBasePromo = path.resolve(ROOT_DIR, 'promo-video') + path.sep;
  if (!resolved.startsWith(allowedBasePublic) && !resolved.startsWith(allowedBasePromo)) {
    return null;
  }
  return resolved;
}

function readRequestBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

let ffmpegProc = null;
let ffmpegDone = null;
let frameCount = 0;

function startSegmentPipe(segName) {
  if (ffmpegProc) {
    throw new Error('FFmpeg already active');
  }
  fs.mkdirSync(WORK_DIR, { recursive: true });
  const segPath = path.join(WORK_DIR, `seg_${segName}.mp4`);
  frameCount = 0;

  const args = [
    '-y',
    '-loglevel',
    'error',
    '-f',
    'image2pipe',
    '-vcodec',
    'mjpeg',
    '-framerate',
    '30',
    '-i',
    '-',
    '-c:v',
    'libx264',
    '-pix_fmt',
    'yuv420p',
    '-preset',
    'ultrafast',
    '-crf',
    '14',
    '-r',
    '30',
    segPath,
  ];

  ffmpegProc = spawn('ffmpeg', args, { stdio: ['pipe', 'pipe', 'pipe'] });
  let stderr = '';
  ffmpegProc.stderr.on('data', (d) => {
    stderr += d.toString();
  });

  ffmpegDone = new Promise((resolve, reject) => {
    ffmpegProc.on('close', (code) => {
      ffmpegProc = null;
      if (code === 0) {
        resolve({ code, frames: frameCount, segment: segPath });
      } else {
        reject(new Error(`FFmpeg segment ${segName} exited with ${code}: ${stderr}`));
      }
    });
    ffmpegProc.on('error', reject);
  });
}

function muxAllSegments(segCount) {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  fs.mkdirSync(ARTIFACT_DIR, { recursive: true });
  if (!fs.existsSync(AUDIO_WAV)) {
    throw new Error(`Missing synthesized soundtrack: ${AUDIO_WAV}`);
  }

  const concatListPath = path.join(WORK_DIR, 'concat.txt');
  const lines = [];
  for (let i = 0; i < segCount; i += 1) {
    const segPath = path.join(WORK_DIR, `seg_${i}.mp4`);
    if (!fs.existsSync(segPath)) {
      throw new Error(`Missing rendered segment: ${segPath}`);
    }
    lines.push(`file '${segPath.replace(/'/g, "'\\''")}'`);
  }
  fs.writeFileSync(concatListPath, lines.join('\n') + '\n', 'utf8');

  return new Promise((resolve, reject) => {
    const args = [
      '-y',
      '-loglevel',
      'error',
      '-f',
      'concat',
      '-safe',
      '0',
      '-i',
      concatListPath,
      '-i',
      AUDIO_WAV,
      '-c:v',
      'libx264',
      '-pix_fmt',
      'yuv420p',
      '-profile:v',
      'high',
      '-level:v',
      '4.1',
      '-preset',
      'medium',
      '-crf',
      '17',
      '-r',
      '30',
      '-c:a',
      'aac',
      '-b:a',
      '192k',
      '-ar',
      '48000',
      '-ac',
      '2',
      '-movflags',
      '+faststart',
      '-shortest',
      OUTPUT_MP4,
    ];
    const proc = spawn('ffmpeg', args, { stdio: ['ignore', 'pipe', 'pipe'] });
    let stderr = '';
    proc.stderr.on('data', (d) => {
      stderr += d.toString();
    });
    proc.on('close', (code) => {
      if (code === 0) {
        fs.copyFileSync(OUTPUT_MP4, ARTIFACT_MP4);
        resolve({ ok: true, output: OUTPUT_MP4, artifact: ARTIFACT_MP4 });
      } else {
        reject(new Error(`FFmpeg mux exited with ${code}: ${stderr}`));
      }
    });
    proc.on('error', reject);
  });
}

async function writeFrameToFfmpeg(buf) {
  if (!ffmpegProc || !ffmpegProc.stdin.writable) {
    throw new Error('FFmpeg stdin is not writable');
  }
  frameCount += 1;
  const ok = ffmpegProc.stdin.write(buf);
  if (!ok) {
    await new Promise((resolve) => ffmpegProc.stdin.once('drain', resolve));
  }
}

const server = http.createServer(async (req, res) => {
  try {
    const parsedUrl = new URL(req.url || '/', `http://127.0.0.1:${PORT}`);
    const pathname = parsedUrl.pathname;

    if (req.method === 'POST' && pathname === '/api/start') {
      const seg = parsedUrl.searchParams.get('seg') || '0';
      startSegmentPipe(seg);
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: true, seg }));
      return;
    }

    if (req.method === 'POST' && pathname === '/api/frame') {
      const body = await readRequestBody(req);
      await writeFrameToFfmpeg(body);
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: true, frames: frameCount }));
      return;
    }

    if (req.method === 'POST' && pathname === '/api/finish') {
      if (ffmpegProc && ffmpegProc.stdin.writable) {
        ffmpegProc.stdin.end();
      }
      const summary = await ffmpegDone;
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: true, ...summary }));
      return;
    }

    if (req.method === 'POST' && pathname === '/api/mux') {
      const count = Number(parsedUrl.searchParams.get('segments') || '4');
      const result = await muxAllSegments(count);
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(result));
      return;
    }

    if (req.method === 'GET') {
      const targetPath = resolveSafeStaticPath(pathname);
      if (!targetPath || !fs.existsSync(targetPath) || fs.statSync(targetPath).isDirectory()) {
        res.writeHead(404);
        res.end('Not Found');
        return;
      }
      const ext = path.extname(targetPath).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
      fs.createReadStream(targetPath).pipe(res);
      return;
    }

    res.writeHead(405);
    res.end('Method Not Allowed');
  } catch (err) {
    res.writeHead(500, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok: false, error: err instanceof Error ? err.message : String(err) }));
  }
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Promo render server listening on http://127.0.0.1:${PORT}`);
});
