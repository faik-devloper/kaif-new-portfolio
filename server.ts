import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import nodemailer from 'nodemailer';
import { validateContactInput } from './src/utils/contactValidation';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const DEFAULT_TO_EMAIL = 'kaifomate@gmail.com';

// Simple in-memory rate limiter for contact endpoint (max 5 submissions per 10 mins per IP)
const rateLimitMap = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = rateLimitMap.get(ip);
  if (!entry || now > entry.resetAt) {
    rateLimitMap.set(ip, { count: 1, resetAt: now + 10 * 60 * 1000 });
    return true;
  }
  if (entry.count >= 5) {
    return false;
  }
  entry.count += 1;
  return true;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getEmailProviderConfig() {
  const resendKey = process.env.RESEND_API_KEY?.trim();
  const smtpHost = process.env.SMTP_HOST?.trim();
  const smtpUser = process.env.SMTP_USER?.trim();
  const smtpPass = process.env.SMTP_PASS?.trim();
  const smtpPort = Number(process.env.SMTP_PORT || '587');
  const smtpSecure = process.env.SMTP_SECURE === 'true' || smtpPort === 465;
  const toEmail = process.env.CONTACT_TO_EMAIL?.trim() || DEFAULT_TO_EMAIL;
  const fromEmail =
    process.env.RESEND_FROM_EMAIL?.trim() ||
    smtpUser ||
    'portfolio@resend.dev';

  if (resendKey) {
    return {
      configured: true as const,
      provider: 'resend' as const,
      resendKey,
      toEmail,
      fromEmail,
    };
  }

  if (smtpHost && smtpUser && smtpPass) {
    return {
      configured: true as const,
      provider: 'smtp' as const,
      smtpHost,
      smtpPort,
      smtpSecure,
      smtpUser,
      smtpPass,
      toEmail,
      fromEmail,
    };
  }

  return {
    configured: false as const,
    provider: 'none' as const,
    toEmail,
  };
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.get('/api/contact/status', (_req: Request, res: Response) => {
    const cfg = getEmailProviderConfig();
    res.json({
      configured: cfg.configured,
      provider: cfg.provider,
      recipient: cfg.toEmail,
    });
  });

  app.post('/api/contact', async (req: Request, res: Response) => {
    const clientIp = req.ip || 'unknown';
    if (!checkRateLimit(clientIp)) {
      res.status(429).json({
        ok: false,
        code: 'RATE_LIMITED',
        message: 'Too many messages sent recently. Please wait a few minutes or use email directly.',
      });
      return;
    }

    const body = req.body as Record<string, unknown>;
    const name = typeof body?.name === 'string' ? body.name : '';
    const email = typeof body?.email === 'string' ? body.email : '';
    const message = typeof body?.message === 'string' ? body.message : '';

    const validation = validateContactInput({ name, email, message });
    if (!validation.valid) {
      res.status(400).json({
        ok: false,
        code: 'VALIDATION_ERROR',
        errors: validation.errors,
        message: 'Please correct the highlighted fields.',
      });
      return;
    }

    const cleanName = name.trim();
    const cleanEmail = email.trim();
    const cleanMessage = message.trim();

    const cfg = getEmailProviderConfig();
    if (!cfg.configured) {
      res.status(200).json({
        ok: false,
        code: 'EMAIL_NOT_CONFIGURED',
        configured: false,
        recipient: cfg.toEmail,
        message:
          'Direct server email delivery is not configured yet. Set RESEND_API_KEY (or SMTP_HOST, SMTP_USER, SMTP_PASS) in your server secrets, or use the direct email option below.',
      });
      return;
    }

    try {
      if (cfg.provider === 'resend') {
        const response = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${cfg.resendKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            from: cfg.fromEmail,
            to: [cfg.toEmail],
            reply_to: cleanEmail,
            subject: `Portfolio Contact from ${cleanName}`,
            text: `Name: ${cleanName}\nEmail: ${cleanEmail}\n\nMessage:\n${cleanMessage}`,
            html: `
              <div style="font-family: sans-serif; line-height: 1.6; color: #111;">
                <h2>New Message from KAIF — Beyond The Screen</h2>
                <p><strong>Name:</strong> ${escapeHtml(cleanName)}</p>
                <p><strong>Email:</strong> ${escapeHtml(cleanEmail)}</p>
                <hr />
                <p style="white-space: pre-wrap;">${escapeHtml(cleanMessage)}</p>
              </div>
            `,
          }),
        });

        if (!response.ok) {
          const errText = await response.text();
          console.error('Resend API delivery error:', response.status, errText);
          res.status(502).json({
            ok: false,
            code: 'DELIVERY_FAILED',
            message: 'Email provider rejected the delivery request. Please try the direct email option.',
          });
          return;
        }
      } else {
        const transporter = nodemailer.createTransport({
          host: cfg.smtpHost,
          port: cfg.smtpPort,
          secure: cfg.smtpSecure,
          auth: {
            user: cfg.smtpUser,
            pass: cfg.smtpPass,
          },
        });

        await transporter.sendMail({
          from: `"${cleanName.replace(/"/g, '')}" <${cfg.fromEmail}>`,
          to: cfg.toEmail,
          replyTo: cleanEmail,
          subject: `Portfolio Contact from ${cleanName}`,
          text: `Name: ${cleanName}\nEmail: ${cleanEmail}\n\nMessage:\n${cleanMessage}`,
          html: `
            <div style="font-family: sans-serif; line-height: 1.6; color: #111;">
              <h2>New Message from KAIF — Beyond The Screen</h2>
              <p><strong>Name:</strong> ${escapeHtml(cleanName)}</p>
              <p><strong>Email:</strong> ${escapeHtml(cleanEmail)}</p>
              <hr />
              <p style="white-space: pre-wrap;">${escapeHtml(cleanMessage)}</p>
            </div>
          `,
        });
      }

      res.json({
        ok: true,
        message: 'Message delivered successfully. Kaif will reply soon.',
      });
    } catch (error) {
      console.error('Contact email error:', error);
      res.status(500).json({
        ok: false,
        code: 'DELIVERY_FAILED',
        message: 'Unable to send email right now. Please try the direct mail link below.',
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      const indexFile = path.join(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
