import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { useReducedMotion, useScroll, useSpring } from 'framer-motion';
import { ArrowDown } from 'lucide-react';
import {
  ATLAS_GLYPHS,
  KEYCAP_PHASES,
  KeycapPhaseInfo,
  TOTAL_KEYCAPS,
  computeCoreIntensity,
  computeKeycapFrame,
  generateKeycapDescriptors,
  getKeycapPhase,
} from '../utils/keycapChoreography';

// Pre-allocated scratch math helpers outside loop (zero GC)
const _dummy = new THREE.Object3D();
const _vec3 = new THREE.Vector3();
const _rayOrigin = new THREE.Vector3();
const _rayDir = new THREE.Vector3();
const _proj = new THREE.Vector3();

function createLetterAtlasTexture(): THREE.CanvasTexture {
  const size = 1024;
  const cells = 8;
  const cellSize = size / cells;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, size, size);

  for (let i = 0; i < ATLAS_GLYPHS.length; i++) {
    const col = i % cells;
    const row = Math.floor(i / cells);
    const cx = col * cellSize + cellSize * 0.5;
    const cy = row * cellSize + cellSize * 0.52;
    const ch = ATLAS_GLYPHS[i];

    // Subtle crisp outer glow + bright white core (shader multiplies by neon gradient)
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 54px "Space Grotesk", "Archivo", system-ui, sans-serif';
    ctx.shadowColor = 'rgba(255,255,255,0.85)';
    ctx.shadowBlur = 10;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(ch, cx, cy);
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.flipY = false;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Builds a single sculpted mechanical keycap BufferGeometry:
 * - Beveled bottom skirt (partMask = 2.0 -> backlit under-rim)
 * - Tapered sidewalls (partMask = 1.0 -> smoked dark polycarbonate #0F0A1A)
 * - Concave top dish (partMask = 0.0 -> crisp UV-mapped legend)
 */
function createSculptedKeycapGeometry(): THREE.BufferGeometry {
  const grid = 6;
  const halfBot = 0.34;
  const halfMid = 0.31;
  const halfTop = 0.245;
  const yBot = -0.18;
  const ySkirt = -0.11;
  const yTop = 0.18;

  const positions: number[] = [];
  const uvs: number[] = [];
  const partMasks: number[] = [];
  const indices: number[] = [];

  const pushVertex = (
    x: number,
    y: number,
    z: number,
    u: number,
    v: number,
    mask: number,
  ): number => {
    const idx = positions.length / 3;
    positions.push(x, y, z);
    uvs.push(u, v);
    partMasks.push(mask);
    return idx;
  };

  // Rounded-square coordinate helper
  const roundSquare = (nx: number, nz: number, half: number, roundness = 0.22) => {
    const sx = nx * half;
    const sz = nz * half;
    const len = Math.hypot(nx, nz);
    if (len < 0.001) return [0, 0];
    const radialScale = half * (1 - roundness + roundness / Math.max(Math.abs(nx), Math.abs(nz), 0.001));
    const lerpF = roundness;
    const rx = sx * (1 - lerpF) + (nx / len) * Math.min(half * 1.16, radialScale) * lerpF;
    const rz = sz * (1 - lerpF) + (nz / len) * Math.min(half * 1.16, radialScale) * lerpF;
    return [rx, rz];
  };

  // 1. Concave top dish grid (facing +Z in local keycap space so lookAt/outward normal aligns cleanly!)
  // Wait: let's build keycap facing +Z so `lookAt` / outward radial direction points along +Z!
  // Let's map (x, y) as keycap face plane and +z as outward height!
  const topStart = 0;
  for (let iy = 0; iy <= grid; iy++) {
    const v = iy / grid; // 0..1
    const ny = v * 2 - 1;
    for (let ix = 0; ix <= grid; ix++) {
      const u = ix / grid; // 0..1
      const nx = u * 2 - 1;
      const [px, py] = roundSquare(nx, ny, halfTop, 0.24);
      // Concave cylindrical/spherical dish scoop on top face
      const dish = (nx * nx * 0.65 + ny * ny * 0.35) * 0.042;
      const pz = yTop - 0.03 + dish;
      pushVertex(px, py, pz, u, 1 - v, 0.0);
    }
  }

  for (let iy = 0; iy < grid; iy++) {
    for (let ix = 0; ix < grid; ix++) {
      const a = topStart + iy * (grid + 1) + ix;
      const b = a + 1;
      const c = a + (grid + 1);
      const d = c + 1;
      indices.push(a, b, d, a, d, c);
    }
  }

  // 2. Perimeter rings for upper bevel + sidewalls + backlit lower skirt
  const segs = 28;
  const ringDefs = [
    { half: halfTop, z: yTop, mask: 0.8 },
    { half: halfMid, z: ySkirt, mask: 1.0 },
    { half: halfBot, z: yBot, mask: 2.0 },
    { half: halfBot * 0.82, z: yBot - 0.03, mask: 2.0 },
  ];

  const ringStarts: number[] = [];
  for (let r = 0; r < ringDefs.length; r++) {
    const def = ringDefs[r];
    ringStarts.push(positions.length / 3);
    for (let s = 0; s <= segs; s++) {
      const t = (s / segs) * Math.PI * 2;
      const cos = Math.cos(t);
      const sin = Math.sin(t);
      // Superellipse / squircle perimeter for crisp mechanical keycap profile
      const p = 5.0;
      const scale = Math.pow(Math.pow(Math.abs(cos), p) + Math.pow(Math.abs(sin), p), -1 / p);
      const px = cos * scale * def.half;
      const py = sin * scale * def.half;
      const dishZ = r === 0 ? (cos * cos * 0.65 + sin * sin * 0.35) * 0.042 - 0.03 : 0;
      pushVertex(px, py, def.z + dishZ, s / segs, r / (ringDefs.length - 1), def.mask);
    }
  }

  for (let r = 0; r < ringDefs.length - 1; r++) {
    const s0 = ringStarts[r];
    const s1 = ringStarts[r + 1];
    for (let s = 0; s < segs; s++) {
      const a = s0 + s;
      const b = s0 + s + 1;
      const c = s1 + s;
      const d = s1 + s + 1;
      indices.push(a, c, d, a, d, b);
    }
  }

  // Connect outer edge of top dish gently to ring 0 (already smooth/tight)
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute('aPartMask', new THREE.Float32BufferAttribute(partMasks, 1));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export function KeycapSphereHero() {
  const sectionRef = useRef<HTMLElement>(null);
  const mountRef = useRef<HTMLDivElement>(null);
  const prefersReduced = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start start', 'end end'],
  });

  const smoothScroll = useSpring(scrollYProgress, {
    stiffness: 240,
    damping: 30,
    mass: 0.45,
    restDelta: 0.0005,
  });

  const [activePhase, setActivePhase] = useState<KeycapPhaseInfo>(KEYCAP_PHASES[0]);
  const [heroOpacity, setHeroOpacity] = useState(1);
  const [pressedKeyLabel, setPressedKeyLabel] = useState<string | null>(null);

  const progressRef = useRef(0);
  const keyPulseRef = useRef(0);
  const lastPressedTimerRef = useRef<number>(0);

  useEffect(() => {
    const apply = (val: number) => {
      progressRef.current = val;
      const pInfo = getKeycapPhase(val);
      setActivePhase((prev) => (prev.id === pInfo.id ? prev : pInfo));

      // Fade introductory title smoothly between 12% and 34%
      const titleAlpha = val <= 0.14 ? 1 : val >= 0.34 ? 0 : 1 - (val - 0.14) / 0.2;
      setHeroOpacity(Number(titleAlpha.toFixed(2)));
    };

    apply(smoothScroll.get());
    return smoothScroll.on('change', apply);
  }, [smoothScroll]);

  // "PRESS ANY KEY TO EXPLORE" interactive keyboard listener
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      keyPulseRef.current = 1.0;
      const keyName = e.key === ' ' ? 'SPACE' : e.key.toUpperCase().slice(0, 8);
      setPressedKeyLabel(keyName);
      clearTimeout(lastPressedTimerRef.current);
      lastPressedTimerRef.current = window.setTimeout(() => {
        setPressedKeyLabel(null);
      }, 1400);

      if ((e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ') && window.scrollY < 160) {
        if (e.key === ' ') e.preventDefault();
        window.scrollBy({
          top: window.innerHeight * 0.85,
          behavior: prefersReduced ? 'auto' : 'smooth',
        });
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      clearTimeout(lastPressedTimerRef.current);
    };
  }, [prefersReduced]);

  const jumpToPhase = (scrollTarget: number) => {
    const sec = sectionRef.current;
    if (!sec) return;
    const rect = sec.getBoundingClientRect();
    const secTop = window.scrollY + rect.top;
    const scrollableSpan = Math.max(1, sec.offsetHeight - window.innerHeight);
    const targetY = secTop + scrollableSpan * scrollTarget;
    window.scrollTo({
      top: targetY,
      behavior: prefersReduced ? 'auto' : 'smooth',
    });
  };

  const scrollToBody = () => {
    const el = document.getElementById('sobre-mi-bloque') || document.getElementById('inicio');
    if (el) {
      el.scrollIntoView({ behavior: prefersReduced ? 'auto' : 'smooth' });
    }
  };

  // Main Three.js 77-Keycap Sphere Scene
  useEffect(() => {
    const container = mountRef.current;
    const sectionEl = sectionRef.current;
    if (!container || !sectionEl) return;

    const isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param));
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: false,
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      return;
    }

    const getSize = () => ({
      w: container.clientWidth || window.innerWidth || 1280,
      h: container.clientHeight || window.innerHeight || 800,
    });

    const { w: initW, h: initH } = getSize();
    renderer.setSize(initW, initH);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x07090c, 1);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x07090c, 0.036);

    const camera = new THREE.PerspectiveCamera(42, initW / initH, 0.1, 80);
    camera.position.set(0, 0.15, 9.6);
    camera.lookAt(0, 0, 0);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    pmrem.dispose();

    // Studio & Neon Lighting Rig
    const hemi = new THREE.HemisphereLight(0x88f4ff, 0x0b0a14, 0.75);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xeef6ff, 1.8);
    keyLight.position.set(4, 7, 6);
    scene.add(keyLight);

    const magentaRim = new THREE.DirectionalLight(0xff2bd6, 1.35);
    magentaRim.position.set(-6, -3, -4);
    scene.add(magentaRim);

    const cursorPointLight = new THREE.PointLight(0x27e0ff, 0, 9, 1.6);
    cursorPointLight.position.set(0, 0, 4.4);
    scene.add(cursorPointLight);

    const geometries: THREE.BufferGeometry[] = [];
    const materials: THREE.Material[] = [];
    const textures: THREE.Texture[] = [];

    // ---------------------------------------------------------
    // 1. Minimalist Mountain Silhouette + Neon Contours
    // ---------------------------------------------------------
    const mountainGroup = new THREE.Group();
    mountainGroup.position.set(0, -2.55, -13);
    scene.add(mountainGroup);

    const ridgeConfigs = [
      { z: 0, amp: 1.55, seed: 0.7, color: 0x27e0ff, opacity: 0.45 },
      { z: -3.2, amp: 2.3, seed: 2.1, color: 0x7a5cff, opacity: 0.36 },
      { z: -6.4, amp: 3.1, seed: 3.8, color: 0xff2bd6, opacity: 0.28 },
    ];

    ridgeConfigs.forEach((rc) => {
      const pts: THREE.Vector3[] = [];
      const shapePts: THREE.Vector2[] = [new THREE.Vector2(-26, -6)];
      const steps = 64;
      for (let i = 0; i <= steps; i++) {
        const x = -26 + (i / steps) * 52;
        const h =
          Math.abs(Math.sin(x * 0.19 + rc.seed)) * rc.amp +
          Math.abs(Math.cos(x * 0.43 - rc.seed * 1.3)) * (rc.amp * 0.42);
        pts.push(new THREE.Vector3(x, h, rc.z));
        shapePts.push(new THREE.Vector2(x, h));
      }
      shapePts.push(new THREE.Vector2(26, -6));

      // Dark obsidian mountain fill silhouette
      const fillShape = new THREE.Shape(shapePts);
      const fillGeo = new THREE.ShapeGeometry(fillShape);
      const fillMat = new THREE.MeshBasicMaterial({
        color: 0x07090d,
        side: THREE.DoubleSide,
      });
      const fillMesh = new THREE.Mesh(fillGeo, fillMat);
      fillMesh.position.z = rc.z - 0.05;
      mountainGroup.add(fillMesh);
      geometries.push(fillGeo);
      materials.push(fillMat);

      // Glowing neon ridge contour line
      const lineGeo = new THREE.BufferGeometry().setFromPoints(pts);
      const lineMat = new THREE.LineBasicMaterial({
        color: rc.color,
        transparent: true,
        opacity: rc.opacity,
      });
      const ridgeLine = new THREE.Line(lineGeo, lineMat);
      mountainGroup.add(ridgeLine);
      geometries.push(lineGeo);
      materials.push(lineMat);
    });

    // ---------------------------------------------------------
    // 2. Inner Luminous Core (Surges during Break-up 25%-55%)
    // ---------------------------------------------------------
    const coreGeo = new THREE.SphereGeometry(0.88, 28, 28);
    const coreMat = new THREE.MeshStandardMaterial({
      color: 0x27e0ff,
      emissive: 0x5c6cff,
      emissiveIntensity: 1.4,
      roughness: 0.2,
      transparent: true,
      opacity: 0.85,
    });
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    scene.add(coreMesh);
    geometries.push(coreGeo);
    materials.push(coreMat);

    const haloGeo = new THREE.SphereGeometry(1.45, 24, 24);
    const haloMat = new THREE.MeshBasicMaterial({
      color: 0x27e0ff,
      transparent: true,
      opacity: 0.14,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const haloMesh = new THREE.Mesh(haloGeo, haloMat);
    scene.add(haloMesh);
    geometries.push(haloGeo);
    materials.push(haloMat);

    // ---------------------------------------------------------
    // 3. 77 Sculpted Keycaps InstancedMesh + Custom Gradient & X-Ray Shader
    // ---------------------------------------------------------
    const keycapGeo = createSculptedKeycapGeometry();
    geometries.push(keycapGeo);

    const atlasTex = createLetterAtlasTexture();
    atlasTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    textures.push(atlasTex);

    const descriptors = generateKeycapDescriptors(2.68);
    const tileAttrArray = new Float32Array(TOTAL_KEYCAPS * 2);
    const phaseAttrArray = new Float32Array(TOTAL_KEYCAPS);
    const xrayAttrArray = new Float32Array(TOTAL_KEYCAPS);

    for (let i = 0; i < TOTAL_KEYCAPS; i++) {
      tileAttrArray[i * 2] = descriptors[i].atlasCol;
      tileAttrArray[i * 2 + 1] = descriptors[i].atlasRow;
      phaseAttrArray[i] = descriptors[i].ring / 8 + descriptors[i].slotInRing / Math.max(1, descriptors[i].ringCount) * 0.5;
      xrayAttrArray[i] = 0;
    }

    const tileAttr = new THREE.InstancedBufferAttribute(tileAttrArray, 2);
    const phaseAttr = new THREE.InstancedBufferAttribute(phaseAttrArray, 1);
    const xrayAttr = new THREE.InstancedBufferAttribute(xrayAttrArray, 1);
    keycapGeo.setAttribute('aTile', tileAttr);
    keycapGeo.setAttribute('aPhase', phaseAttr);
    keycapGeo.setAttribute('aXray', xrayAttr);

    const shaderUniforms = {
      uTime: { value: 0 },
      uAtlas: { value: atlasTex },
      uKeyPulse: { value: 0 },
    };

    const keycapMat = new THREE.MeshPhysicalMaterial({
      color: 0x0f0a1a,
      metalness: 0.42,
      roughness: 0.28,
      clearcoat: 0.85,
      clearcoatRoughness: 0.14,
      transparent: true,
      opacity: 1.0,
    });

    keycapMat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = shaderUniforms.uTime;
      shader.uniforms.uAtlas = shaderUniforms.uAtlas;
      shader.uniforms.uKeyPulse = shaderUniforms.uKeyPulse;

      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
          attribute float aPartMask;
          attribute vec2 aTile;
          attribute float aPhase;
          attribute float aXray;
          varying float vPartMask;
          varying vec2 vTile;
          varying float vPhase;
          varying float vXray;
          varying vec3 vLocalPos;
          varying vec2 vFaceUv;`,
        )
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          vPartMask = aPartMask;
          vTile = aTile;
          vPhase = aPhase;
          vXray = aXray;
          vLocalPos = position;
          vFaceUv = uv;`,
        );

      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
          uniform float uTime;
          uniform sampler2D uAtlas;
          uniform float uKeyPulse;
          varying float vPartMask;
          varying vec2 vTile;
          varying float vPhase;
          varying float vXray;
          varying vec3 vLocalPos;
          varying vec2 vFaceUv;

          vec3 ludicaGradient(float t) {
            vec3 cyan = vec3(0.153, 0.878, 1.0);
            vec3 violet = vec3(0.478, 0.361, 1.0);
            vec3 magenta = vec3(1.0, 0.169, 0.839);
            float f = fract(t);
            if (f < 0.333) return mix(cyan, violet, f * 3.0);
            if (f < 0.666) return mix(violet, magenta, (f - 0.333) * 3.0);
            return mix(magenta, cyan, (f - 0.666) * 3.0);
          }`,
        )
        .replace(
          '#include <emissivemap_fragment>',
          `#include <emissivemap_fragment>
          vec3 neonCol = ludicaGradient(vPhase * 0.85 - uTime * 0.16);
          float pulseBoost = 1.0 + uKeyPulse * 0.9;

          // Top dish illuminated letter from 8x8 atlas
          float glyphAlpha = 0.0;
          if (vPartMask < 0.5) {
            vec2 atlasUv = (vTile + clamp(vFaceUv, 0.06, 0.94)) / 8.0;
            glyphAlpha = texture2D(uAtlas, atlasUv).a;
            totalEmissiveRadiance += neonCol * glyphAlpha * 2.15 * pulseBoost;
          }

          // Lower skirt backlit underglow
          float rimMask = smoothstep(1.25, 1.95, vPartMask);
          totalEmissiveRadiance += neonCol * rimMask * 1.15 * pulseBoost;

          // Final phase cursor X-Ray mode: dark glass + crisp glowing cyan wireframe contours
          if (vXray > 0.02) {
            float borderDist = max(abs(vLocalPos.x), abs(vLocalPos.y));
            float edgeLine = smoothstep(0.22, 0.255, borderDist) + smoothstep(0.305, 0.338, borderDist);
            float zRim = smoothstep(0.145, 0.175, abs(vLocalPos.z));
            float wire = clamp(max(edgeLine, zRim * 0.7), 0.0, 1.0);
            vec3 xrayCyan = vec3(0.15, 0.94, 1.0);
            totalEmissiveRadiance += xrayCyan * wire * 2.4 * vXray;
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.03, 0.12, 0.18), vXray * 0.75);
            diffuseColor.a = mix(1.0, 0.32 + wire * 0.68, vXray);
          }`,
        );
    };

    materials.push(keycapMat);

    const keycapMesh = new THREE.InstancedMesh(keycapGeo, keycapMat, TOTAL_KEYCAPS);
    keycapMesh.frustumCulled = false;
    scene.add(keycapMesh);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Spring physics state per keycap for cursor repulsion
    const springOffset = Array.from({ length: TOTAL_KEYCAPS }, () => new THREE.Vector3());
    const springVel = Array.from({ length: TOTAL_KEYCAPS }, () => new THREE.Vector3());
    const xrayLevels = new Float32Array(TOTAL_KEYCAPS);

    const pointerNdc = new THREE.Vector2(99, 99);
    let pointerActive = false;

    const onPointerMove = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      pointerActive = true;
    };

    const onPointerLeave = () => {
      pointerActive = false;
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerleave', onPointerLeave);

    const onResize = () => {
      const { w, h } = getSize();
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    };
    window.addEventListener('resize', onResize);

    // IntersectionObserver to pause Hero render loop when off-screen
    let isHeroVisible = true;
    const io = new IntersectionObserver(
      (entries) => {
        isHeroVisible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.01 },
    );
    io.observe(sectionEl);

    let frameId = 0;
    let disposed = false;
    let lastTime = performance.now();
    let elapsed = 0;

    function updateScene(dt: number) {
      const motionMult = prefersReduced ? 0.15 : 1;
      elapsed += dt * motionMult;
      const progress = progressRef.current;

      // Decay keyboard ripple pulse
      keyPulseRef.current = Math.max(0, keyPulseRef.current - dt * 2.1);
      shaderUniforms.uTime.value = elapsed;
      shaderUniforms.uKeyPulse.value = keyPulseRef.current;

      // Core glow surge during 25%-55% break-up, then fades cleanly to 0 for Stage 3
      const coreInt = computeCoreIntensity(progress);
      coreMat.emissiveIntensity = coreInt * (1.2 + keyPulseRef.current * 0.8);
      coreMat.opacity = Math.min(0.88, coreInt * 0.95);
      const coreScale = 0.78 + coreInt * 0.28;
      coreMesh.scale.setScalar(coreScale);
      coreMesh.visible = coreInt > 0.02;
      haloMesh.visible = coreInt > 0.02;
      haloMat.opacity = Math.min(0.38, coreInt * 0.2);
      haloMesh.scale.setScalar(0.95 + coreInt * 0.42);

      // Subtle background mountain parallax
      mountainGroup.position.y = -2.55 - progress * 0.85;

      // Cursor ray in world space for zero-allocation proximity repulsion & Phase 3 X-Ray
      if (pointerActive) {
        _rayOrigin.set(pointerNdc.x, pointerNdc.y, 0.5).unproject(camera);
        _rayDir.copy(_rayOrigin).sub(camera.position).normalize();
      }

      const inFinalFloatingPhase = progress >= 0.52;
      if (inFinalFloatingPhase && pointerActive) {
        const distToPlane = (2.6 - camera.position.z) / (_rayDir.z || -1);
        cursorPointLight.position.set(
          camera.position.x + _rayDir.x * distToPlane,
          camera.position.y + _rayDir.y * distToPlane,
          4.2,
        );
        cursorPointLight.intensity = 5.5;
      } else {
        cursorPointLight.intensity = 0;
      }

      for (let i = 0; i < TOTAL_KEYCAPS; i++) {
        const desc = descriptors[i];
        const pose = computeKeycapFrame(desc, progress, elapsed);

        // Screen-space & world proximity for smooth spring push + x-ray hover
        let targetXray = 0;
        if (pointerActive && !prefersReduced) {
          _proj.set(pose.x, pose.y, pose.z).project(camera);
          const dxNdc = _proj.x - pointerNdc.x;
          const dyNdc = _proj.y - pointerNdc.y;
          const ndcDist = Math.hypot(dxNdc, dyNdc);

          if (ndcDist < 0.34 && _proj.z < 1) {
            const strength = (1 - ndcDist / 0.34);
            // Push outward away from center/cursor
            _vec3.set(pose.x, pose.y, pose.z).normalize();
            const push = strength * (0.48 + keyPulseRef.current * 0.35);
            springVel[i].x += (_vec3.x * push + dxNdc * 0.55 * strength) * dt * 28;
            springVel[i].y += (_vec3.y * push + dyNdc * 0.55 * strength) * dt * 28;
            springVel[i].z += (_vec3.z * push) * dt * 28;

            if (inFinalFloatingPhase && ndcDist < 0.16) {
              targetXray = 1;
            }
          }
        }

        // Keyboard pulse pops keys briefly outward
        if (keyPulseRef.current > 0.5 && !prefersReduced) {
          _vec3.set(pose.x, pose.y, pose.z).normalize();
          springVel[i].addScaledVector(_vec3, keyPulseRef.current * dt * 10);
        }

        // Damped spring integration
        const kSpring = 46;
        const kDamp = 9.5;
        springVel[i].addScaledVector(springOffset[i], -kSpring * dt);
        springVel[i].multiplyScalar(Math.max(0, 1 - kDamp * dt));
        springOffset[i].addScaledVector(springVel[i], dt);

        xrayLevels[i] += (targetXray - xrayLevels[i]) * Math.min(1, dt * 12);
        xrayAttrArray[i] = xrayLevels[i];

        _dummy.position.set(
          pose.x + springOffset[i].x,
          pose.y + springOffset[i].y,
          pose.z + springOffset[i].z,
        );
        _dummy.rotation.set(pose.rotX, pose.rotY, pose.rotZ);
        _dummy.scale.setScalar(pose.scale);
        _dummy.updateMatrix();
        keycapMesh.setMatrixAt(i, _dummy.matrix);
      }

      keycapMesh.instanceMatrix.needsUpdate = true;
      xrayAttr.needsUpdate = true;
    }

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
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

    function tick() {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min((now - lastTime) / 1000, 0.08);
      lastTime = now;

      if (isHeroVisible) {
        updateScene(dt);
        renderer.render(scene, camera);
      }

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    // Draw initial crisp frame immediately
    updateScene(0.016);
    renderer.render(scene, camera);
    tick();

    return () => {
      disposed = true;
      io.disconnect();
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerleave', onPointerLeave);
      window.removeEventListener('resize', onResize);

      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
      envRT.dispose();
      renderer.dispose();

      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [prefersReduced]);

  return (
    <section
      ref={sectionRef}
      id="hero-sphere"
      aria-label="Hero 3D Keycap Sphere de Nadine Rojas"
      className="relative h-[340vh]"
      data-phase={activePhase.label}
    >
      <div className="sticky top-0 h-screen w-full overflow-hidden bg-[#07090C]">
        {/* Subtle top cyan/violet aurora inside the Hero sky */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-36 left-1/2 -translate-x-1/2 w-[78vw] h-[44vh] rounded-full opacity-35"
          style={{
            background:
              'radial-gradient(ellipse at 50% 40%, rgba(39,224,255,0.28) 0%, rgba(122,92,255,0.18) 45%, rgba(255,43,214,0.08) 70%, transparent 100%)',
            filter: 'blur(64px)',
          }}
        />

        {/* Dedicated Three.js 77-Keycap Sphere Canvas */}
        <div
          ref={mountRef}
          data-testid="keycap-sphere-canvas"
          aria-hidden="true"
          className="absolute inset-0 w-full h-full z-0"
        />

        {/* Very faint scanlines overlay matching LUDICA atmospheric CRT touch */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[2] opacity-[0.045]"
          style={{
            backgroundImage:
              'repeating-linear-gradient(0deg, rgba(255,255,255,0.5) 0px, rgba(255,255,255,0.5) 1px, transparent 1px, transparent 3px)',
          }}
        />

        {/* Top-left & Bottom-left Editorial Hero Lockup (fades as sphere breaks into BUILD / NIXAI) */}
        <div
          className="relative z-10 h-full max-w-6xl mx-auto px-6 sm:px-10 py-8 flex flex-col justify-between pointer-events-none transition-opacity duration-200"
          style={{ opacity: heroOpacity }}
        >
          <div className="flex items-center justify-between gap-4">
            <span className="font-mono text-[11px] tracking-[0.22em] text-[#9BEFFF] uppercase">
              NIXAI · ARX STUDIO · 77 KEYS
            </span>

            {pressedKeyLabel ? (
              <span className="px-3 py-1 rounded-full bg-[#0F1622]/90 border border-[#27E0FF]/55 font-mono text-[11px] tracking-[0.14em] text-[#27E0FF]">
                KEY // {pressedKeyLabel}
              </span>
            ) : (
              <button
                type="button"
                onClick={scrollToBody}
                className="pointer-events-auto px-4 py-1.5 rounded-full pill-glow-tactile text-xs font-medium text-[#E8FCFF] hover:text-[#27E0FF] cursor-pointer whitespace-nowrap shrink-0"
              >
                <span className="relative z-10">Ir al Portfolio ↓</span>
              </button>
            )}
          </div>

          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 pb-4">
            <div className="max-w-xl">
              <h1
                className="text-[clamp(2rem,4.6vw,3.65rem)] font-extrabold italic tracking-tight leading-[1.02] text-[#F2F5F8] drop-shadow-[0_6px_28px_rgba(0,0,0,0.85)]"
                style={{ fontFamily: 'var(--font-archivo)' }}
              >
                NADINE ROJAS{' '}
                <span
                  className="not-italic font-normal text-[#27E0FF]"
                  style={{ fontFamily: 'var(--font-serif-accent)' }}
                >
                  —
                </span>
                <span className="block text-[clamp(1.25rem,2.4vw,1.95rem)] font-semibold not-italic tracking-[0.06em] text-[#D8E8F8] mt-1.5">
                  PRESS{' '}
                  <span
                    className="italic font-normal text-[#FF7BE5]"
                    style={{ fontFamily: 'var(--font-serif-accent)' }}
                  >
                    ANY KEY
                  </span>{' '}
                  TO EXPLORE
                </span>
              </h1>
            </div>

            <button
              type="button"
              onClick={() => jumpToPhase(0.42)}
              className="pointer-events-auto inline-flex items-center gap-2 px-4 py-2.5 rounded-full pill-glow-tactile text-xs font-mono tracking-[0.12em] text-[#E6F7FF] hover:text-[#27E0FF] cursor-pointer self-start sm:self-end whitespace-nowrap shrink-0"
            >
              <span className="relative z-10">Scroll to start</span>
              <ArrowDown className="w-3.5 h-3.5 text-[#27E0FF] relative z-10" />
            </button>
          </div>
        </div>

        {/* Minimalist Right-Side Phase Rail (01 Sphere -> 02 Break-up -> 03 Build) */}
        <nav
          aria-label="Fases de la esfera 3D"
          className="hidden md:flex absolute right-6 top-1/2 -translate-y-1/2 z-20 flex-col gap-3 pointer-events-auto bg-[#07090C]/75 border border-white/10 rounded-2xl px-3.5 py-3"
        >
          {KEYCAP_PHASES.map((p) => {
            const isActive = activePhase.id === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => jumpToPhase(p.scrollTarget)}
                className={`group flex items-center justify-end gap-2.5 text-right font-mono text-[10px] tracking-[0.16em] transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  isActive ? 'text-[#27E0FF]' : 'text-[#748296] hover:text-[#D8E2EE]'
                }`}
              >
                <span>
                  {p.code} {p.label}
                </span>
                <span
                  className={`h-[2px] rounded-full transition-all duration-200 ${
                    isActive
                      ? 'w-6 bg-gradient-to-r from-[#27E0FF] via-[#7A5CFF] to-[#FF2BD6]'
                      : 'w-2.5 bg-white/20 group-hover:w-4 group-hover:bg-white/45'
                  }`}
                />
              </button>
            );
          })}
        </nav>

        {/* Smooth bottom blend into obsidian portfolio body */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-b from-transparent to-[#07090C] z-10"
        />
      </div>
    </section>
  );
}
