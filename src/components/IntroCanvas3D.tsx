import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { IntroTimelineState } from '../utils/introChoreography';

interface IntroCanvas3DProps {
  timelineRef: React.MutableRefObject<IntroTimelineState>;
}

const _vec3 = new THREE.Vector3();
const _matrix = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _scale = new THREE.Vector3();
const _color = new THREE.Color();

function detectSoftwareGl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function createBrushedMetalTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#909098';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    for (let y = 0; y < canvas.height; y += 2) {
      const shade = 120 + ((Math.sin(y * 1.7) * 0.5 + 0.5) * 70);
      ctx.fillStyle = `rgb(${shade}, ${shade}, ${shade + 4})`;
      ctx.fillRect(0, y, canvas.width, 1);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  return tex;
}

interface KaifWordmarkRig {
  group: THREE.Group;
  letters: THREE.Object3D[];
}

function buildChromeKaifWordmark(material: THREE.Material): KaifWordmarkRig {
  const group = new THREE.Group();
  const extrudeSettings: THREE.ExtrudeGeometryOptions = {
    depth: 0.38,
    bevelEnabled: true,
    bevelSegments: 3,
    steps: 1,
    bevelSize: 0.048,
    bevelThickness: 0.058,
  };

  // Letter K
  const kStem = new THREE.Shape();
  kStem.moveTo(0, 0);
  kStem.lineTo(0.28, 0);
  kStem.lineTo(0.28, 1.5);
  kStem.lineTo(0, 1.5);
  kStem.closePath();

  const kUpper = new THREE.Shape();
  kUpper.moveTo(0.26, 0.72);
  kUpper.lineTo(0.95, 1.5);
  kUpper.lineTo(1.28, 1.5);
  kUpper.lineTo(0.55, 0.72);
  kUpper.closePath();

  const kLower = new THREE.Shape();
  kLower.moveTo(0.38, 0.76);
  kLower.lineTo(0.65, 0.76);
  kLower.lineTo(1.3, 0);
  kLower.lineTo(0.96, 0);
  kLower.closePath();

  const kGroup = new THREE.Group();
  [kStem, kUpper, kLower].forEach((s) => {
    const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, extrudeSettings), material);
    kGroup.add(m);
  });
  kGroup.position.set(-2.95, -0.75, 0);
  group.add(kGroup);

  // Letter A (with hollow cutout)
  const aShape = new THREE.Shape();
  aShape.moveTo(0, 0);
  aShape.lineTo(0.52, 1.5);
  aShape.lineTo(0.84, 1.5);
  aShape.lineTo(1.36, 0);
  aShape.lineTo(1.04, 0);
  aShape.lineTo(0.92, 0.38);
  aShape.lineTo(0.44, 0.38);
  aShape.lineTo(0.32, 0);
  aShape.closePath();

  const aHole = new THREE.Path();
  aHole.moveTo(0.51, 0.62);
  aHole.lineTo(0.85, 0.62);
  aHole.lineTo(0.68, 1.18);
  aHole.closePath();
  aShape.holes.push(aHole);

  const aMesh = new THREE.Mesh(new THREE.ExtrudeGeometry(aShape, extrudeSettings), material);
  aMesh.position.set(-1.35, -0.75, 0);
  group.add(aMesh);

  // Letter I
  const iShape = new THREE.Shape();
  iShape.moveTo(0, 0);
  iShape.lineTo(0.3, 0);
  iShape.lineTo(0.3, 1.5);
  iShape.lineTo(0, 1.5);
  iShape.closePath();
  const iMesh = new THREE.Mesh(new THREE.ExtrudeGeometry(iShape, extrudeSettings), material);
  iMesh.position.set(0.42, -0.75, 0);
  group.add(iMesh);

  // Letter F
  const fShape = new THREE.Shape();
  fShape.moveTo(0, 0);
  fShape.lineTo(0.28, 0);
  fShape.lineTo(0.28, 0.64);
  fShape.lineTo(0.92, 0.64);
  fShape.lineTo(0.92, 0.9);
  fShape.lineTo(0.28, 0.9);
  fShape.lineTo(0.28, 1.24);
  fShape.lineTo(1.08, 1.24);
  fShape.lineTo(1.08, 1.5);
  fShape.lineTo(0, 1.5);
  fShape.closePath();
  const fMesh = new THREE.Mesh(new THREE.ExtrudeGeometry(fShape, extrudeSettings), material);
  fMesh.position.set(1.18, -0.75, 0);
  group.add(fMesh);

  return { group, letters: [kGroup, aMesh, iMesh, fMesh] };
}

export function IntroCanvas3D({ timelineRef }: IntroCanvas3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      const testCanvas = document.createElement('canvas');
      const glCtx = testCanvas.getContext('webgl2') || testCanvas.getContext('webgl');
      if (!glCtx) {
        setFallback(true);
        return;
      }

      const isSoftwareGl = detectSoftwareGl();
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.35;
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
      renderer.setSize(window.innerWidth, window.innerHeight);

      container.innerHTML = '';
      container.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      scene.background = new THREE.Color(0x030305);
      scene.fog = new THREE.FogExp2(0x050204, 0.072);

      const camera = new THREE.PerspectiveCamera(
        45,
        window.innerWidth / window.innerHeight,
        0.1,
        100,
      );
      camera.position.set(0, 0.65, 11.5);

      const pmrem = new THREE.PMREMGenerator(renderer);
      const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      scene.environment = envTex;
      pmrem.dispose();

      // Atmospheric lighting + crisp studio key + sweeping crimson & chrome specular lights
      const hemi = new THREE.HemisphereLight(0xe4e4e7, 0x1a0305, 0.42);
      scene.add(hemi);

      const keyLight = new THREE.DirectionalLight(0xffffff, 2.35);
      keyLight.position.set(2.5, 5.5, 6.5);
      scene.add(keyLight);

      const rimLight = new THREE.DirectionalLight(0xf4f4f6, 1.75);
      rimLight.position.set(-4, 5, -5);
      scene.add(rimLight);

      const sweepLight = new THREE.PointLight(0xdc2626, 16, 18, 1.5);
      sweepLight.position.set(-7, 0.6, 3.6);
      scene.add(sweepLight);

      const crestLight = new THREE.PointLight(0xffffff, 8, 14, 1.7);
      crestLight.position.set(-6, 1.8, 3.4);
      scene.add(crestLight);

      // Realistic dark obsidian reflective floor surface
      const floorGeo = new THREE.PlaneGeometry(38, 30);
      const floorMat = new THREE.MeshStandardMaterial({
        color: 0x030305,
        roughness: 0.24,
        metalness: 0.72,
        envMapIntensity: 0.26,
      });
      const floor = new THREE.Mesh(floorGeo, floorMat);
      floor.rotation.x = -Math.PI / 2;
      floor.position.y = -1.25;
      scene.add(floor);

      // Subtle illuminated crimson plinth strip offset above floor (>= 0.025 to prevent z-fighting)
      const stripGeo = new THREE.PlaneGeometry(6.2, 0.05);
      const stripMat = new THREE.MeshBasicMaterial({
        color: 0xdc2626,
        transparent: true,
        opacity: 0,
      });
      const plinthStrip = new THREE.Mesh(stripGeo, stripMat);
      plinthStrip.rotation.x = -Math.PI / 2;
      plinthStrip.position.set(0, -1.22, -0.2);
      scene.add(plinthStrip);

      // Futuristic red scanning beam plane
      const beamGeo = new THREE.PlaneGeometry(0.14, 9);
      const beamMat = new THREE.MeshBasicMaterial({
        color: 0xef4444,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const beamMesh = new THREE.Mesh(beamGeo, beamMat);
      beamMesh.position.set(-6.5, 0.3, 1.2);
      scene.add(beamMesh);

      const beamHaloGeo = new THREE.PlaneGeometry(1.5, 9);
      const beamHaloMat = new THREE.MeshBasicMaterial({
        color: 0x991b1b,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const beamHalo = new THREE.Mesh(beamHaloGeo, beamHaloMat);
      beamMesh.add(beamHalo);

      // Brushed metallic chrome extruded KAIF wordmark with staggered letter animation
      const brushedTex = createBrushedMetalTexture();
      const chromeMat = new THREE.MeshPhysicalMaterial({
        color: 0xf4f4f6,
        metalness: 0.96,
        roughness: 0.12,
        bumpMap: brushedTex,
        bumpScale: 0.006,
        clearcoat: 1.0,
        clearcoatRoughness: 0.05,
        envMapIntensity: 1.75,
      });
      const { group: kaifLogo, letters } = buildChromeKaifWordmark(chromeMat);
      kaifLogo.position.set(0.35, 0.25, -0.4);
      scene.add(kaifLogo);

      letters.forEach((letter) => {
        letter.visible = false;
      });

      // Crimson red ember & silver particle cloud (InstancedMesh)
      const count = 160;
      const pGeo = new THREE.OctahedronGeometry(0.036, 0);
      const pMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
      const particles = new THREE.InstancedMesh(pGeo, pMat, count);
      particles.frustumCulled = false;

      const baseX = new Float32Array(count);
      const baseY = new Float32Array(count);
      const baseZ = new Float32Array(count);
      const speedY = new Float32Array(count);

      for (let i = 0; i < count; i++) {
        baseX[i] = ((Math.sin(i * 19.19) * 10000) % 1) * 14 - 7;
        baseY[i] = ((Math.cos(i * 37.71) * 10000) % 1) * 7 - 2;
        baseZ[i] = ((Math.sin(i * 73.13) * 10000) % 1) * 9 - 5;
        speedY[i] = 0.22 + (i % 5) * 0.08;
        _color.setHex(i % 3 === 0 ? 0xf4f4f6 : 0xdc2626);
        particles.setColorAt(i, _color);
      }
      if (particles.instanceColor) particles.instanceColor.needsUpdate = true;
      particles.computeBoundingSphere();
      scene.add(particles);

      const onResize = () => {
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
      };
      window.addEventListener('resize', onResize);

      let frameId = 0;
      let disposed = false;
      const startTime = performance.now();
      let lastTime = startTime;

      function afterDraw(cb: () => void) {
        const gl = renderer.getContext() as WebGL2RenderingContext;
        if (!gl || typeof gl.fenceSync !== 'function') {
          frameId = window.setTimeout(cb, 85);
          return;
        }
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) {
            if (sync) gl.deleteSync(sync);
            return;
          }
          const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (status === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 75);
          }
        };
        frameId = window.setTimeout(poll, 5);
      }

      const tick = () => {
        frameId = 0;
        if (disposed || document.hidden) return;
        const now = performance.now();
        const dt = Math.min((now - lastTime) / 1000, 0.1);
        const elapsed = (now - startTime) / 1000;
        lastTime = now;

        const state = timelineRef.current;

        // Camera choreography: smooth push-in, then zoom through on transition
        const isMobile = window.innerWidth < 640;
        const camBaseZ = isMobile ? 11.4 : 8.1;
        const targetZ = state.exiting ? 3.5 : camBaseZ - state.logoReveal * 0.95;
        const targetX = Math.sin(elapsed * 0.55) * 0.24;
        const targetY = state.exiting ? 0.45 : 0.22 + (1 - state.logoReveal) * 0.24;

        camera.position.x = THREE.MathUtils.damp(camera.position.x, targetX, 3.6, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, targetY, 3.6, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, targetZ, 3.3, dt);
        camera.lookAt(0, 0.14, -0.4);

        // Scanning beam sweep
        const scanActive = state.scanProgress > 0 && state.scanProgress < 1;
        beamMat.opacity = scanActive ? Math.sin(state.scanProgress * Math.PI) * 0.95 : 0;
        beamHaloMat.opacity = scanActive ? Math.sin(state.scanProgress * Math.PI) * 0.38 : 0;
        const beamX = -6.5 + state.scanProgress * 13;
        beamMesh.position.x = beamX;

        // Crimson & specular light sweep across chrome bevels
        const sweepActive = state.sweepProgress > 0 && state.sweepProgress < 1;
        if (scanActive) {
          sweepLight.position.x = beamX;
          sweepLight.intensity = 14;
          crestLight.intensity = 4;
        } else if (sweepActive) {
          const sx = -5.5 + state.sweepProgress * 11;
          sweepLight.position.x = sx;
          sweepLight.intensity = 22;
          crestLight.position.x = sx + 0.4;
          crestLight.intensity = 16;
        } else {
          sweepLight.position.x = Math.sin(elapsed * 0.85) * 3.6;
          sweepLight.intensity = 8 + state.logoReveal * 10;
          crestLight.position.x = -Math.sin(elapsed * 0.65) * 2.5;
          crestLight.intensity = 6 * state.logoReveal;
        }

        // Staggered per-letter 3D chrome emergence (K -> A -> I -> F)
        letters.forEach((letter, idx) => {
          const lr = state.letterReveals[idx] ?? 0;
          letter.visible = lr > 0.02;
          letter.position.z = -5.2 + lr * 5.2;
          const sc = 0.78 + lr * 0.22;
          letter.scale.setScalar(sc);
          letter.rotation.y = (1 - lr) * (idx % 2 === 0 ? 0.36 : -0.36);
        });

        kaifLogo.rotation.y = Math.sin(elapsed * 0.42) * 0.04;
        stripMat.opacity = state.logoReveal * 0.65;
        plinthStrip.scale.x = 0.1 + state.logoReveal * 0.9;

        // Particles drift upward
        const particleScale = state.stage === 'void' ? 0.12 : 1;
        for (let i = 0; i < count; i++) {
          const py = ((baseY[i] + elapsed * speedY[i] + 2.5) % 7) - 2.5;
          _vec3.set(baseX[i], py, baseZ[i]);
          _quat.identity();
          _scale.setScalar(particleScale);
          _matrix.compose(_vec3, _quat, _scale);
          particles.setMatrixAt(i, _matrix);
        }
        particles.instanceMatrix.needsUpdate = true;

        renderer.render(scene, camera);

        if (isSoftwareGl) {
          afterDraw(tick);
        } else {
          frameId = requestAnimationFrame(tick);
        }
      };

      const onVisibilityChange = () => {
        if (disposed) return;
        if (document.hidden) {
          cancelAnimationFrame(frameId);
          clearTimeout(frameId);
          frameId = 0;
        } else if (!frameId) {
          lastTime = performance.now();
          tick();
        }
      };
      document.addEventListener('visibilitychange', onVisibilityChange);

      tick();

      return () => {
        disposed = true;
        cancelAnimationFrame(frameId);
        clearTimeout(frameId);
        document.removeEventListener('visibilitychange', onVisibilityChange);
        window.removeEventListener('resize', onResize);
        envTex.dispose();
        brushedTex.dispose();
        floorGeo.dispose();
        floorMat.dispose();
        stripGeo.dispose();
        stripMat.dispose();
        beamGeo.dispose();
        beamMat.dispose();
        beamHaloGeo.dispose();
        beamHaloMat.dispose();
        pGeo.dispose();
        pMat.dispose();
        chromeMat.dispose();
        kaifLogo.traverse((obj) => {
          if (obj instanceof THREE.Mesh) {
            obj.geometry.dispose();
          }
        });
        renderer.dispose();
      };
    } catch {
      setFallback(true);
    }
  }, [timelineRef]);

  if (fallback) {
    return (
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[#040406]"
        style={{
          backgroundImage:
            'radial-gradient(circle at 50% 45%, rgba(185, 28, 28, 0.28) 0%, rgba(4, 4, 6, 1) 70%)',
        }}
      />
    );
  }

  return <div ref={mountRef} className="absolute inset-0 pointer-events-none" aria-hidden="true" />;
}
