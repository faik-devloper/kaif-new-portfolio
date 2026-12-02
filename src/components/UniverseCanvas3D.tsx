import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

import { findInteractiveElement } from '../utils/interactiveUi';

interface UniverseCanvas3DProps {
  scrollProgressRef: React.MutableRefObject<number>;
  pulse3dRef?: React.MutableRefObject<number>;
}

const _vec3 = new THREE.Vector3();
const _matrix = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _euler = new THREE.Euler();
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

export function UniverseCanvas3D({ scrollProgressRef, pulse3dRef }: UniverseCanvas3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let renderer: THREE.WebGLRenderer;
    try {
      const testCanvas = document.createElement('canvas');
      const testCtx = testCanvas.getContext('webgl2') || testCanvas.getContext('webgl');
      if (!testCtx) {
        setWebglUnavailable(true);
        return;
      }
      const isSoftwareGl = detectSoftwareGl();

      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        alpha: false,
      });
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.1;
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
      renderer.setSize(window.innerWidth, window.innerHeight);
      renderer.shadowMap.enabled = false;
      renderer.domElement.style.display = 'block';
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';

      container.innerHTML = '';
      container.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      scene.background = new THREE.Color(0x060608);
      scene.fog = new THREE.FogExp2(0x060608, 0.042);

      const camera = new THREE.PerspectiveCamera(
        48,
        window.innerWidth / window.innerHeight,
        0.1,
        120,
      );
      camera.position.set(0, 0.3, 12.2);

      const pmremGenerator = new THREE.PMREMGenerator(renderer);
      const envTexture = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
      scene.environment = envTexture;
      pmremGenerator.dispose();

      // Lighting rig: warm crimson key + cool metallic fill + sharp rim
      const hemiLight = new THREE.HemisphereLight(0xcbd5e1, 0x120608, 0.45);
      scene.add(hemiLight);

      const keyLight = new THREE.DirectionalLight(0xff4d4d, 1.8);
      keyLight.position.set(6, 7, 5);
      scene.add(keyLight);

      const rimLight = new THREE.DirectionalLight(0xe4e4e7, 1.4);
      rimLight.position.set(-7, -3, -4);
      scene.add(rimLight);

      const accentPoint = new THREE.PointLight(0xb91c1c, 2.6, 22);
      accentPoint.position.set(2.5, 1.2, 4.5);
      scene.add(accentPoint);

      // Composite 8-part procedural centerpiece: Obsidian & Chrome Gyro-Monolith
      const monolithGroup = new THREE.Group();
      monolithGroup.position.set(1.6, 0.4, -3.4);
      scene.add(monolithGroup);

      const obsidianMat = new THREE.MeshStandardMaterial({
        color: 0x111217,
        roughness: 0.72,
        metalness: 0.25,
      });

      const chromeMat = new THREE.MeshPhysicalMaterial({
        color: 0xd4d4d8,
        roughness: 0.14,
        metalness: 0.96,
        clearcoat: 0.8,
        clearcoatRoughness: 0.12,
      });

      const crimsonMat = new THREE.MeshStandardMaterial({
        color: 0x991b1b,
        emissive: 0x7f1d1d,
        emissiveIntensity: 0.85,
        roughness: 0.28,
        metalness: 0.45,
      });

      // Part 1: Primary beveled octagonal core (ExtrudeGeometry)
      const coreShape = new THREE.Shape();
      const sides = 8;
      const rCore = 1.05;
      for (let i = 0; i < sides; i++) {
        const a = (i / sides) * Math.PI * 2;
        const x = Math.cos(a) * rCore;
        const y = Math.sin(a) * rCore;
        if (i === 0) coreShape.moveTo(x, y);
        else coreShape.lineTo(x, y);
      }
      coreShape.closePath();
      const coreGeo = new THREE.ExtrudeGeometry(coreShape, {
        depth: 0.9,
        bevelEnabled: true,
        bevelSegments: 2,
        steps: 1,
        bevelSize: 0.12,
        bevelThickness: 0.12,
      });
      coreGeo.center();
      const coreMesh = new THREE.Mesh(coreGeo, obsidianMat);
      monolithGroup.add(coreMesh);

      // Part 2: Crimson inner faceted prism
      const crystalGeo = new THREE.OctahedronGeometry(0.62, 0);
      const crystalMesh = new THREE.Mesh(crystalGeo, crimsonMat);
      crystalMesh.position.set(0, 0, 0.62);
      monolithGroup.add(crystalMesh);

      // Parts 3, 4, 5: Three precision-machined chrome gyro rings
      const ringGeo1 = new THREE.TorusGeometry(1.75, 0.045, 16, 64);
      const ring1 = new THREE.Mesh(ringGeo1, chromeMat);
      ring1.rotation.set(0.45, 0.2, 0);
      monolithGroup.add(ring1);

      const ringGeo2 = new THREE.TorusGeometry(2.15, 0.032, 14, 64);
      const ring2 = new THREE.Mesh(ringGeo2, chromeMat);
      ring2.rotation.set(-0.55, 0.7, 0.2);
      monolithGroup.add(ring2);

      const ringGeo3 = new THREE.TorusGeometry(2.55, 0.025, 12, 64);
      const ring3 = new THREE.Mesh(ringGeo3, crimsonMat);
      ring3.rotation.set(0.95, -0.35, 0.1);
      monolithGroup.add(ring3);

      // Parts 6, 7, 8: Structural chrome stabilizer fins
      const finGeo = new THREE.BoxGeometry(0.14, 2.8, 0.26);
      for (let i = 0; i < 3; i++) {
        const fin = new THREE.Mesh(finGeo, chromeMat);
        const angle = (i / 3) * Math.PI * 2;
        fin.position.set(Math.cos(angle) * 1.38, Math.sin(angle) * 1.38, 0);
        fin.rotation.z = angle + Math.PI / 2;
        monolithGroup.add(fin);
      }

      // Instanced particle field (180 silver & crimson geometric motes)
      const particleCount = 180;
      const moteGeo = new THREE.OctahedronGeometry(0.045, 0);
      const moteMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.35,
        metalness: 0.7,
      });
      const particles = new THREE.InstancedMesh(moteGeo, moteMat, particleCount);
      particles.frustumCulled = false;

      const basePositions = new Float32Array(particleCount * 3);
      const basePhases = new Float32Array(particleCount);
      const baseScales = new Float32Array(particleCount);

      for (let i = 0; i < particleCount; i++) {
        const px = (Math.sin(i * 12.9898) * 43758.5453 % 1) * 26 - 13;
        const py = (Math.sin(i * 78.233) * 24634.6345 % 1) * 16 - 8;
        const pz = (Math.sin(i * 45.164) * 19283.123 % 1) * 14 - 10;
        basePositions[i * 3] = px;
        basePositions[i * 3 + 1] = py;
        basePositions[i * 3 + 2] = pz;
        basePhases[i] = i * 0.37;
        baseScales[i] = 0.65 + (i % 5) * 0.22;

        _vec3.set(px, py, pz);
        _quat.identity();
        _scale.setScalar(baseScales[i]);
        _matrix.compose(_vec3, _quat, _scale);
        particles.setMatrixAt(i, _matrix);
        _color.setHex(i % 4 === 0 ? 0xdc2626 : 0xa1a1aa);
        particles.setColorAt(i, _color);
      }
      particles.instanceMatrix.needsUpdate = true;
      if (particles.instanceColor) particles.instanceColor.needsUpdate = true;
      particles.computeBoundingSphere();
      scene.add(particles);

      // Subtle distant architectural horizon grid
      const gridHelper = new THREE.GridHelper(48, 32, 0x7f1d1d, 0x18181b);
      gridHelper.position.set(0, -4.6, -6);
      scene.add(gridHelper);

      if (!isSoftwareGl) {
        renderer.compile(scene, camera);
      }

      const pointerTarget = { x: 0, y: 0 };
      const pointerCurrent = { x: 0, y: 0 };

      const onPointerMove = (e: PointerEvent) => {
        const nx = (e.clientX / window.innerWidth) * 2 - 1;
        const ny = (e.clientY / window.innerHeight) * 2 - 1;
        pointerTarget.x = nx;
        pointerTarget.y = ny;
      };
      window.addEventListener('pointermove', onPointerMove, { passive: true });

      let pulseEnergy = 0;
      let spinOffset = 0;
      const onBackgroundClick = (e: MouseEvent) => {
        if (findInteractiveElement(e.target)) return;
        pulseEnergy = 1;
      };
      window.addEventListener('click', onBackgroundClick);

      const onResize = () => {
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
        renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
        if (prefersReducedMotion) {
          renderer.render(scene, camera);
        }
      };
      window.addEventListener('resize', onResize);

      const handleContextLost = (e: Event) => {
        e.preventDefault();
        setWebglUnavailable(true);
      };
      const handleContextRestored = () => {
        setWebglUnavailable(false);
      };
      renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

      let frameId = 0;
      let disposed = false;
      let lastTime = performance.now();

      function afterDraw(cb: () => void) {
        const gl = renderer.getContext() as WebGL2RenderingContext;
        if (!gl || typeof gl.fenceSync !== 'function') {
          frameId = window.setTimeout(cb, 90);
          return;
        }
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) {
            if (sync) gl.deleteSync(sync);
            return;
          }
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      }

      const updateScene = (dt: number, elapsed: number) => {
        const scroll = scrollProgressRef.current;

        if (pulse3dRef && pulse3dRef.current > 0) {
          pulseEnergy = Math.max(pulseEnergy, pulse3dRef.current);
          pulse3dRef.current = 0;
        }
        pulseEnergy = Math.max(0, pulseEnergy * Math.exp(-3.2 * dt));
        spinOffset += pulseEnergy * dt * 2.4;

        pointerCurrent.x = THREE.MathUtils.damp(pointerCurrent.x, pointerTarget.x, 4.5, dt);
        pointerCurrent.y = THREE.MathUtils.damp(pointerCurrent.y, pointerTarget.y, 4.5, dt);

        // Smooth camera parallax & scroll depth transition
        const isNarrow = window.innerWidth < 768;
        const targetCamX = pointerCurrent.x * 0.65 - scroll * 1.3;
        const targetCamY = -pointerCurrent.y * 0.4 + 0.3 - scroll * 0.8;
        const targetCamZ = (isNarrow ? 14.5 : 12.2) - scroll * 3.0;

        camera.position.x = THREE.MathUtils.damp(camera.position.x, targetCamX, 4, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, targetCamY, 4, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, targetCamZ, 4, dt);
        camera.lookAt(0.4 - scroll * 0.7, -0.1, -3.4);

        // Keep 3D centerpiece atmospheric: tucked behind right portrait on desktop and deep in fog on mobile
        monolithGroup.position.x = isNarrow ? 0.9 : 3.2;
        monolithGroup.position.y = isNarrow ? -3.4 : 0.2;
        monolithGroup.position.z = isNarrow ? -7.2 : -4.6;
        monolithGroup.scale.setScalar((isNarrow ? 0.5 : 0.82) * (1 + pulseEnergy * 0.08));

        // Rotate composite monolith smoothly with responsive kinetic pulse
        const spin = prefersReducedMotion ? 0 : elapsed + spinOffset;
        monolithGroup.rotation.y = spin * 0.16 + scroll * 1.3 + pointerCurrent.x * 0.25;
        monolithGroup.rotation.x = Math.sin(spin * 0.25) * 0.12 - pointerCurrent.y * 0.18;
        ring1.rotation.z = spin * 0.38;
        ring2.rotation.x = -0.55 + spin * 0.27;
        ring3.rotation.y = -0.35 - spin * 0.22;
        crystalMesh.rotation.y = -spin * 0.6;
        accentPoint.intensity = 2.6 + pulseEnergy * 4.5;
        crimsonMat.emissiveIntensity = 0.85 + pulseEnergy * 1.1;

        // Subtle drift for instanced particles
        if (!prefersReducedMotion) {
          for (let i = 0; i < particleCount; i++) {
            const bx = basePositions[i * 3];
            const by = basePositions[i * 3 + 1];
            const bz = basePositions[i * 3 + 2];
            const ph = basePhases[i];
            const driftY = Math.sin(elapsed * 0.45 + ph) * 0.28;
            const driftX = Math.cos(elapsed * 0.3 + ph) * 0.18;
            _vec3.set(bx + driftX, by + driftY, bz);
            _euler.set(elapsed * 0.4 + ph, elapsed * 0.25 + ph, 0);
            _quat.setFromEuler(_euler);
            _scale.setScalar(baseScales[i]);
            _matrix.compose(_vec3, _quat, _scale);
            particles.setMatrixAt(i, _matrix);
          }
          particles.instanceMatrix.needsUpdate = true;
        }
      };

      if (prefersReducedMotion) {
        updateScene(0.016, 0);
        renderer.render(scene, camera);
        const onScrollStatic = () => {
          updateScene(0.05, 0);
          renderer.render(scene, camera);
        };
        window.addEventListener('scroll', onScrollStatic, { passive: true });
        return () => {
          disposed = true;
          window.removeEventListener('scroll', onScrollStatic);
          window.removeEventListener('pointermove', onPointerMove);
          window.removeEventListener('click', onBackgroundClick);
          window.removeEventListener('resize', onResize);
          renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
          renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);
          envTexture.dispose();
          coreGeo.dispose();
          crystalGeo.dispose();
          ringGeo1.dispose();
          ringGeo2.dispose();
          ringGeo3.dispose();
          finGeo.dispose();
          moteGeo.dispose();
          obsidianMat.dispose();
          chromeMat.dispose();
          crimsonMat.dispose();
          moteMat.dispose();
          renderer.dispose();
        };
      }

      const startTime = performance.now();
      const tick = () => {
        frameId = 0;
        if (disposed || document.hidden) return;
        const now = performance.now();
        const dt = Math.min((now - lastTime) / 1000, 0.1);
        const elapsed = (now - startTime) / 1000;
        lastTime = now;

        updateScene(dt, elapsed);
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
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('click', onBackgroundClick);
        window.removeEventListener('resize', onResize);
        renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
        renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);
        envTexture.dispose();
        coreGeo.dispose();
        crystalGeo.dispose();
        ringGeo1.dispose();
        ringGeo2.dispose();
        ringGeo3.dispose();
        finGeo.dispose();
        moteGeo.dispose();
        obsidianMat.dispose();
        chromeMat.dispose();
        crimsonMat.dispose();
        moteMat.dispose();
        renderer.dispose();
      };
    } catch {
      setWebglUnavailable(true);
    }
  }, [scrollProgressRef, pulse3dRef]);

  return (
    <div
      className="fixed inset-0 z-0 pointer-events-none overflow-hidden"
      aria-hidden="true"
    >
      {webglUnavailable ? (
        <div
          data-testid="webgl-fallback"
          className="w-full h-full bg-[#060608] relative"
          style={{
            backgroundImage:
              'radial-gradient(circle at 75% 32%, rgba(185, 28, 28, 0.22) 0%, rgba(20, 20, 26, 0.6) 38%, rgba(6, 6, 8, 1) 75%)',
          }}
        >
          <div
            className="absolute inset-0 opacity-20"
            style={{
              backgroundImage:
                'linear-gradient(to right, rgba(255,255,255,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.06) 1px, transparent 1px)',
              backgroundSize: '64px 64px',
            }}
          />
        </div>
      ) : (
        <div ref={mountRef} data-testid="three-canvas-mount" className="w-full h-full" />
      )}
      {/* Subtle cinematic vignette for reliable text contrast over 3D geometry */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 68% 42%, rgba(6,6,8,0.48) 12%, rgba(6,6,8,0.84) 62%, rgba(6,6,8,0.96) 100%)',
        }}
      />
    </div>
  );
}
