import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { useReducedMotion } from 'framer-motion';
import {
  FOOTER_LOOP_DURATION,
  computeFooterAlienFrame,
} from '../utils/footerAlienChoreography';

const _dummy = new THREE.Object3D();

export function FooterAlienLoop() {
  const containerRef = useRef<HTMLDivElement>(null);
  const mountRef = useRef<HTMLDivElement>(null);
  const prefersReduced = useReducedMotion();
  const [phaseLabel, setPhaseLabel] = useState('01 // RAYO TRACTOR');

  useEffect(() => {
    const host = containerRef.current;
    const container = mountRef.current;
    if (!host || !container) return;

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
        alpha: true,
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      return;
    }

    const getSize = () => ({
      w: container.clientWidth || 960,
      h: container.clientHeight || 400,
    });

    const { w: initW, h: initH } = getSize();
    renderer.setSize(initW, initH);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.16;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x090d14, 0.045);

    const camera = new THREE.PerspectiveCamera(34, initW / initH, 0.1, 45);
    camera.position.set(0, 0.35, 8.6);
    camera.lookAt(0, -0.1, 0);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    pmrem.dispose();

    // 3-Point Warm/Cool Studio Lighting + Cyan UFO Fill
    const hemi = new THREE.HemisphereLight(0xbef8ff, 0x0b0f17, 1.0);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff9ee, 2.3);
    keyLight.position.set(4, 7, 6);
    scene.add(keyLight);

    const cyanFill = new THREE.PointLight(0x00f2ff, 4.0, 16, 1.6);
    cyanFill.position.set(-2, 2.2, 4.5);
    scene.add(cyanFill);

    const geometries: THREE.BufferGeometry[] = [];
    const materials: THREE.Material[] = [];
    const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
      geometries.push(g);
      return g;
    };
    const trackMat = <T extends THREE.Material>(m: T): T => {
      materials.push(m);
      return m;
    };

    // Shared Toy/Clay & Chrome Materials
    const chromeMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0xdce4ef,
        metalness: 0.92,
        roughness: 0.16,
        clearcoat: 1.0,
        clearcoatRoughness: 0.08,
      }),
    );
    const darkTitaniumMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x1e2531,
        metalness: 0.82,
        roughness: 0.44,
      }),
    );
    const domeGlassMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x8af8ff,
        metalness: 0.06,
        roughness: 0.08,
        transmission: isSoftwareGl ? 0 : 0.82,
        transparent: true,
        opacity: isSoftwareGl ? 0.38 : 0.78,
        ior: 1.48,
        thickness: 0.55,
        clearcoat: 1.0,
        depthWrite: false,
      }),
    );
    const alienSkinMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x67f2b4,
        roughness: 0.48,
        metalness: 0.06,
      }),
    );
    const glossyBlackMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x090c10,
        roughness: 0.1,
        metalness: 0.22,
      }),
    );
    const cyanLedMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x00ecff,
        emissive: 0x00dcf5,
        emissiveIntensity: 0.95,
        roughness: 0.2,
      }),
    );
    const whiteClayMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xf4f7fb,
        roughness: 0.62,
        metalness: 0.04,
      }),
    );
    const cowSpotMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x171b22,
        roughness: 0.66,
        metalness: 0.04,
      }),
    );
    const pinkSnoutMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xf6a4b8,
        roughness: 0.54,
        metalness: 0.04,
      }),
    );
    const hornCreamMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xf1e2c5,
        roughness: 0.5,
        metalness: 0.05,
      }),
    );
    const suitMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x262f3d,
        roughness: 0.56,
        metalness: 0.18,
      }),
    );
    const skinClayMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xf2c8aa,
        roughness: 0.58,
        metalness: 0.04,
      }),
    );

    // Subtle Ground Horizon Plane & Contact Shadow Discs
    const groundY = -1.42;
    const floorGeo = trackGeo(new THREE.PlaneGeometry(18, 8));
    const floorMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x0c1119,
        roughness: 0.88,
        metalness: 0.12,
      }),
    );
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = groundY - 0.02;
    scene.add(floor);

    const gridHelper = new THREE.GridHelper(16, 24, 0x00e5ff, 0x182434);
    gridHelper.position.y = groundY;
    (gridHelper.material as THREE.Material).transparent = true;
    (gridHelper.material as THREE.Material).opacity = 0.14;
    scene.add(gridHelper);

    const shadowDiscGeo = trackGeo(new THREE.CircleGeometry(0.68, 24));
    const cowShadowMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0x000000,
        transparent: true,
        opacity: 0.45,
        depthWrite: false,
      }),
    );
    const cowShadow = new THREE.Mesh(shadowDiscGeo, cowShadowMat);
    cowShadow.rotation.x = -Math.PI / 2;
    cowShadow.position.y = groundY + 0.015;
    scene.add(cowShadow);

    const personShadowMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0x000000,
        transparent: true,
        opacity: 0.4,
        depthWrite: false,
      }),
    );
    const personShadow = new THREE.Mesh(shadowDiscGeo, personShadowMat);
    personShadow.rotation.x = -Math.PI / 2;
    personShadow.position.y = groundY + 0.015;
    scene.add(personShadow);

    // =========================================================
    // 1. UFO + ALIEN + VOLUMETRIC BEAM GROUP
    // =========================================================
    const ufoRoot = new THREE.Group();
    const ufoBody = new THREE.Group();
    ufoRoot.add(ufoBody);
    scene.add(ufoRoot);

    const saucerPts = [
      new THREE.Vector2(0.0, -0.2),
      new THREE.Vector2(0.42, -0.2),
      new THREE.Vector2(0.96, -0.09),
      new THREE.Vector2(1.08, 0.0),
      new THREE.Vector2(0.94, 0.1),
      new THREE.Vector2(0.52, 0.18),
      new THREE.Vector2(0.0, 0.18),
    ];
    ufoBody.add(new THREE.Mesh(trackGeo(new THREE.LatheGeometry(saucerPts, 34)), chromeMat));

    const underRing = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.44, 0.05, 10, 28)),
      darkTitaniumMat,
    );
    underRing.rotation.x = Math.PI / 2;
    underRing.position.y = -0.2;
    ufoBody.add(underRing);

    const emitterLens = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.28, 0.24, 0.05, 22)),
      cyanLedMat,
    );
    emitterLens.position.y = -0.22;
    ufoBody.add(emitterLens);

    const rimLeds: THREE.MeshStandardMaterial[] = [];
    const ledGeo = trackGeo(new THREE.SphereGeometry(0.06, 10, 10));
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const mat = trackMat(
        new THREE.MeshStandardMaterial({
          color: 0x00ecff,
          emissive: 0x00e0f5,
          emissiveIntensity: 0.7,
          roughness: 0.2,
        }),
      );
      const led = new THREE.Mesh(ledGeo, mat);
      led.position.set(Math.cos(a) * 1.02, 0.01, Math.sin(a) * 1.02);
      ufoBody.add(led);
      rimLeds.push(mat);
    }

    // Alien Pilot
    const alienGroup = new THREE.Group();
    alienGroup.position.set(0, 0.16, 0);
    ufoBody.add(alienGroup);

    const alienTorso = new THREE.Mesh(
      trackGeo(new THREE.CapsuleGeometry(0.13, 0.12, 6, 12)),
      darkTitaniumMat,
    );
    alienTorso.position.y = 0.07;
    alienGroup.add(alienTorso);

    const alienHead = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.18, 18, 18)),
      alienSkinMat,
    );
    alienHead.scale.set(0.95, 1.18, 0.92);
    alienHead.position.y = 0.3;
    alienGroup.add(alienHead);

    const eyeGeo = trackGeo(new THREE.SphereGeometry(0.062, 12, 12));
    [-1, 1].forEach((side) => {
      const eye = new THREE.Mesh(eyeGeo, glossyBlackMat);
      eye.scale.set(0.85, 1.32, 0.55);
      eye.position.set(side * 0.074, 0.31, 0.148);
      eye.rotation.z = -side * 0.26;
      alienGroup.add(eye);
    });

    const stalkGeo = trackGeo(new THREE.CylinderGeometry(0.013, 0.016, 0.13, 8));
    const tipGeo = trackGeo(new THREE.SphereGeometry(0.03, 10, 10));
    [-1, 1].forEach((side) => {
      const stalk = new THREE.Mesh(stalkGeo, alienSkinMat);
      stalk.position.set(side * 0.1, 0.51, 0);
      stalk.rotation.z = -side * 0.32;
      alienGroup.add(stalk);

      const tip = new THREE.Mesh(tipGeo, cyanLedMat);
      tip.position.set(side * 0.14, 0.58, 0);
      alienGroup.add(tip);
    });

    const dome = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.51, 26, 16, 0, Math.PI * 2, 0, Math.PI * 0.54)),
      domeGlassMat,
    );
    dome.position.y = 0.14;
    dome.renderOrder = 3;
    ufoBody.add(dome);

    // Tractor Beam & Rising Motes
    const beamGroup = new THREE.Group();
    beamGroup.position.set(0, -0.22, 0);
    ufoRoot.add(beamGroup);

    const outerBeamMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0x00f2ff,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    );
    const outerBeamMesh = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.24, 1.05, 3.0, 26, 1, true)),
      outerBeamMat,
    );
    outerBeamMesh.position.y = -1.5;
    outerBeamMesh.renderOrder = 5;
    beamGroup.add(outerBeamMesh);

    const innerBeamMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0x80faff,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    );
    const innerBeamMesh = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.11, 0.52, 2.95, 20, 1, true)),
      innerBeamMat,
    );
    innerBeamMesh.position.y = -1.48;
    innerBeamMesh.renderOrder = 5;
    beamGroup.add(innerBeamMesh);

    const moteCount = 22;
    const moteMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xc2ffff,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    const beamMotes = new THREE.InstancedMesh(
      trackGeo(new THREE.SphereGeometry(0.036, 8, 8)),
      moteMat,
      moteCount,
    );
    beamMotes.frustumCulled = false;
    beamMotes.renderOrder = 6;
    beamGroup.add(beamMotes);

    // =========================================================
    // 2. COW 3D GROUP
    // =========================================================
    const cowRoot = new THREE.Group();
    scene.add(cowRoot);
    const cowBodyGroup = new THREE.Group();
    cowRoot.add(cowBodyGroup);

    const cowTorso = new THREE.Mesh(
      trackGeo(new THREE.CapsuleGeometry(0.28, 0.38, 10, 16)),
      whiteClayMat,
    );
    cowTorso.rotation.z = Math.PI / 2;
    cowTorso.position.y = 0.48;
    cowBodyGroup.add(cowTorso);

    const spotGeo = trackGeo(new THREE.SphereGeometry(0.15, 12, 12));
    const spotPositions: [number, number, number, number, number, number][] = [
      [-0.07, 0.56, 0.21, 1.15, 0.85, 0.45],
      [0.12, 0.44, -0.21, 0.95, 1.0, 0.45],
      [-0.18, 0.72, 0.04, 0.8, 0.55, 0.8],
    ];
    for (const [x, y, z, sx, sy, sz] of spotPositions) {
      const sp = new THREE.Mesh(spotGeo, cowSpotMat);
      sp.position.set(x, y, z);
      sp.scale.set(sx, sy, sz);
      cowBodyGroup.add(sp);
    }

    const collar = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.21, 0.028, 8, 22)),
      cyanLedMat,
    );
    collar.rotation.y = Math.PI / 2;
    collar.position.set(0.24, 0.54, 0);
    cowBodyGroup.add(collar);

    const cowHeadPivot = new THREE.Group();
    cowHeadPivot.position.set(0.36, 0.62, 0);
    cowBodyGroup.add(cowHeadPivot);

    const cowHead = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.22, 16, 16)),
      whiteClayMat,
    );
    cowHead.position.set(0.08, 0.04, 0);
    cowHeadPivot.add(cowHead);

    const snout = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.14, 14, 14)),
      pinkSnoutMat,
    );
    snout.scale.set(0.85, 0.78, 1.15);
    snout.position.set(0.24, -0.02, 0);
    cowHeadPivot.add(snout);

    const cowEyeGeo = trackGeo(new THREE.SphereGeometry(0.034, 10, 10));
    const hornGeo = trackGeo(new THREE.ConeGeometry(0.036, 0.13, 10));
    const earGeo = trackGeo(new THREE.CapsuleGeometry(0.04, 0.08, 6, 8));
    [-1, 1].forEach((side) => {
      const eye = new THREE.Mesh(cowEyeGeo, glossyBlackMat);
      eye.position.set(0.19, 0.09, side * 0.13);
      cowHeadPivot.add(eye);

      const horn = new THREE.Mesh(hornGeo, hornCreamMat);
      horn.position.set(0.04, 0.24, side * 0.1);
      horn.rotation.x = side * 0.35;
      horn.rotation.z = -0.15;
      cowHeadPivot.add(horn);

      const ear = new THREE.Mesh(earGeo, side > 0 ? cowSpotMat : whiteClayMat);
      ear.position.set(0.02, 0.14, side * 0.21);
      ear.rotation.x = side * 1.1;
      cowHeadPivot.add(ear);
    });

    const legGeo = trackGeo(new THREE.CapsuleGeometry(0.058, 0.21, 6, 10));
    const hoofGeo = trackGeo(new THREE.CylinderGeometry(0.06, 0.065, 0.06, 10));
    const cowLegs: THREE.Group[] = [];
    const legOffsets: [number, number][] = [
      [0.2, 0.14],
      [0.2, -0.14],
      [-0.2, 0.14],
      [-0.2, -0.14],
    ];
    for (const [lx, lz] of legOffsets) {
      const legPivot = new THREE.Group();
      legPivot.position.set(lx, 0.3, lz);
      const legMesh = new THREE.Mesh(legGeo, whiteClayMat);
      legMesh.position.y = -0.12;
      const hoof = new THREE.Mesh(hoofGeo, cowSpotMat);
      hoof.position.y = -0.26;
      legPivot.add(legMesh, hoof);
      cowBodyGroup.add(legPivot);
      cowLegs.push(legPivot);
    }

    const tailPivot = new THREE.Group();
    tailPivot.position.set(-0.44, 0.56, 0);
    const tailStem = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.02, 0.016, 0.24, 8)),
      whiteClayMat,
    );
    tailStem.position.set(-0.07, -0.1, 0);
    tailStem.rotation.z = -0.45;
    const tailTuft = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.048, 8, 8)),
      cowSpotMat,
    );
    tailTuft.position.set(-0.12, -0.21, 0);
    tailPivot.add(tailStem, tailTuft);
    cowBodyGroup.add(tailPivot);

    // =========================================================
    // 3. PERSON 3D GROUP + LIGHT BLASTER
    // =========================================================
    const personRoot = new THREE.Group();
    scene.add(personRoot);
    const personBody = new THREE.Group();
    personRoot.add(personBody);

    const pLegGeo = trackGeo(new THREE.CapsuleGeometry(0.072, 0.28, 6, 10));
    const pLegL = new THREE.Mesh(pLegGeo, darkTitaniumMat);
    pLegL.position.set(0, 0.21, 0.1);
    const pLegR = new THREE.Mesh(pLegGeo, darkTitaniumMat);
    pLegR.position.set(0, 0.21, -0.1);
    personBody.add(pLegL, pLegR);

    const pTorso = new THREE.Mesh(
      trackGeo(new THREE.CapsuleGeometry(0.18, 0.32, 8, 14)),
      suitMat,
    );
    pTorso.position.y = 0.6;
    personBody.add(pTorso);

    const belt = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.185, 0.022, 8, 22)),
      cyanLedMat,
    );
    belt.rotation.x = Math.PI / 2;
    belt.position.y = 0.46;
    personBody.add(belt);

    const pHead = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.19, 16, 16)),
      skinClayMat,
    );
    pHead.position.y = 0.98;
    personBody.add(pHead);

    const hair = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.2, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.52)),
      darkTitaniumMat,
    );
    hair.position.y = 1.0;
    hair.rotation.z = 0.15;
    personBody.add(hair);

    const visor = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.14, 0.07, 0.23)),
      cyanLedMat,
    );
    visor.position.set(0.13, 0.99, 0);
    personBody.add(visor);

    const pArmGeo = trackGeo(new THREE.CapsuleGeometry(0.058, 0.23, 6, 10));
    const armLPivot = new THREE.Group();
    armLPivot.position.set(0, 0.75, 0.22);
    const armLMesh = new THREE.Mesh(pArmGeo, suitMat);
    armLMesh.position.y = -0.12;
    armLPivot.add(armLMesh);
    personBody.add(armLPivot);

    const armRPivot = new THREE.Group();
    armRPivot.position.set(0.04, 0.75, -0.22);
    const armRMesh = new THREE.Mesh(pArmGeo, suitMat);
    armRMesh.rotation.z = Math.PI / 2;
    armRMesh.position.set(0.14, 0, 0);
    armRPivot.add(armRMesh);

    const blasterBarrel = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.04, 0.05, 0.3, 12)),
      chromeMat,
    );
    blasterBarrel.rotation.z = Math.PI / 2;
    blasterBarrel.position.set(0.38, 0.04, 0);
    armRPivot.add(blasterBarrel);

    const blasterCore = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.052, 0.016, 8, 16)),
      cyanLedMat,
    );
    blasterCore.rotation.y = Math.PI / 2;
    blasterCore.position.set(0.42, 0.04, 0);
    armRPivot.add(blasterCore);

    const muzzleMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xaaffff,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
      }),
    );
    const muzzleFlash = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.095, 10, 10)),
      muzzleMat,
    );
    muzzleFlash.position.set(0.54, 0.04, 0);
    armRPivot.add(muzzleFlash);
    personBody.add(armRPivot);

    // =========================================================
    // 4. LASER POOL & TAKEOFF FLASH RING
    // =========================================================
    const laserPool: { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial }[] = [];
    const laserGeo = trackGeo(new THREE.CapsuleGeometry(0.04, 0.48, 6, 10));
    laserGeo.rotateZ(Math.PI / 2);
    for (let i = 0; i < 3; i++) {
      const mat = trackMat(
        new THREE.MeshBasicMaterial({
          color: 0x00f8ff,
          transparent: true,
          opacity: 0,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      );
      const mesh = new THREE.Mesh(laserGeo, mat);
      mesh.visible = false;
      scene.add(mesh);
      laserPool.push({ mesh, mat });
    }

    const flashRingMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0x66ffff,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    const flashRing = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.58, 0.04, 12, 42)),
      flashRingMat,
    );
    flashRing.visible = false;
    scene.add(flashRing);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const onResize = () => {
      const { w, h } = getSize();
      camera.aspect = w / Math.max(h, 1);
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    };
    window.addEventListener('resize', onResize);

    // IntersectionObserver so footer 3D loop only renders when visible in viewport
    let isFooterVisible = false;
    const io = new IntersectionObserver(
      (entries) => {
        isFooterVisible = entries[0]?.isIntersecting ?? false;
      },
      { threshold: 0.01 },
    );
    io.observe(host);

    let frameId = 0;
    let disposed = false;
    let lastTime = performance.now();
    let loopClock = 1.8; // Start slightly into Act 1 so UFO + beam + cow are immediately framed cleanly!
    let lastLabel = '';

    function updateScene(dt: number) {
      const motionMult = prefersReduced ? 0.15 : 1;
      loopClock = (loopClock + dt * motionMult) % FOOTER_LOOP_DURATION;

      const { w } = getSize();
      const isNarrow = w < 640;
      const actorScale = isNarrow ? 0.78 : 1.0;
      const cowX = isNarrow ? -1.05 : -1.7;
      const personX = isNarrow ? 1.1 : 1.85;
      const skyY = 1.12;

      const frame = computeFooterAlienFrame(
        loopClock,
        cowX,
        personX,
        groundY,
        skyY,
      );

      if (frame.phaseLabel !== lastLabel) {
        lastLabel = frame.phaseLabel;
        setPhaseLabel(frame.phaseLabel);
      }

      const ufoHoverY = Math.sin(loopClock * 2.5) * 0.055 * motionMult;
      ufoRoot.position.set(
        frame.ufo.x + frame.ufo.shakeX,
        frame.ufo.y + ufoHoverY,
        0,
      );
      ufoRoot.scale.setScalar(frame.ufo.scale * actorScale);
      ufoBody.rotation.z = frame.ufo.rotZ;
      ufoBody.rotation.y = loopClock * 0.9 * motionMult + frame.ufo.rotY;

      for (let i = 0; i < rimLeds.length; i++) {
        const wave = 0.5 + 0.5 * Math.sin(loopClock * 7 - i * 0.55);
        rimLeds[i].emissiveIntensity = 0.55 + wave * 1.15;
      }

      const bInt = frame.ufo.beamIntensity;
      beamGroup.visible = bInt > 0.01;
      if (beamGroup.visible) {
        outerBeamMat.opacity = bInt * 0.16;
        innerBeamMat.opacity = bInt * 0.2;
        for (let i = 0; i < moteCount; i++) {
          const cycle = (loopClock * 0.85 + i / moteCount) % 1;
          const yPos = -2.95 + cycle * 2.85;
          const radius = THREE.MathUtils.lerp(0.9, 0.18, cycle);
          const ang = i * 2.399 + loopClock * 1.9;
          _dummy.position.set(
            Math.cos(ang) * radius,
            yPos,
            Math.sin(ang) * radius,
          );
          const s = (0.5 + 0.5 * Math.sin(cycle * Math.PI)) * bInt;
          _dummy.scale.setScalar(s);
          _dummy.updateMatrix();
          beamMotes.setMatrixAt(i, _dummy.matrix);
        }
        beamMotes.instanceMatrix.needsUpdate = true;
      }

      // Cow
      cowRoot.visible = frame.cow.visible;
      cowShadow.visible = frame.cow.visible;
      if (frame.cow.visible) {
        cowRoot.position.set(frame.cow.x, frame.cow.y, 0);
        cowRoot.scale.setScalar(frame.cow.scale * actorScale);
        cowBodyGroup.rotation.y = frame.cow.rotY;
        cowBodyGroup.rotation.z = frame.cow.rotZ;
        cowHeadPivot.rotation.z = frame.cow.headPitch;
        tailPivot.rotation.z = Math.sin(loopClock * 4.5) * 0.22 * motionMult;

        const cowAlt = Math.max(0, frame.cow.y - groundY);
        cowShadow.position.x = frame.cow.x;
        cowShadow.scale.setScalar(Math.max(0.3, 1 - cowAlt * 0.35) * frame.cow.scale * actorScale);
        cowShadowMat.opacity = Math.max(0.1, 0.45 - cowAlt * 0.2);

        const kick = frame.cow.legKickAmount;
        for (let i = 0; i < cowLegs.length; i++) {
          cowLegs[i].rotation.z =
            kick > 0.02
              ? Math.sin(loopClock * 14 * motionMult + i * 1.6) * 0.46 * kick
              : 0;
        }
      }

      // Person
      personRoot.visible = frame.person.visible;
      personShadow.visible = frame.person.visible;
      if (frame.person.visible) {
        personRoot.position.set(frame.person.x, frame.person.y, 0);
        personRoot.scale.setScalar(frame.person.scale * actorScale);
        personBody.rotation.y = frame.person.rotY;

        const pAlt = Math.max(0, frame.person.y - groundY);
        personShadow.position.x = frame.person.x;
        personShadow.scale.setScalar(Math.max(0.25, 0.85 - pAlt * 0.28) * frame.person.scale * actorScale);
        personShadowMat.opacity = Math.max(0.08, 0.42 - pAlt * 0.16);

        const wave = frame.person.armWaveAmount;
        if (wave > 0.05) {
          armLPivot.rotation.z = 2.4 + Math.sin(loopClock * 15 * motionMult) * 0.55 * wave;
          armRPivot.rotation.z = 2.2 - Math.sin(loopClock * 15 * motionMult) * 0.55 * wave;
        } else {
          armLPivot.rotation.z = -0.15;
          armRPivot.rotation.z = frame.person.aimAngle;
        }
        muzzleMat.opacity = frame.person.blasterGlow * 0.9;
      }

      // Lasers
      for (let i = 0; i < laserPool.length; i++) {
        const bolt = frame.lasers[i];
        if (bolt && bolt.active) {
          laserPool[i].mesh.visible = true;
          laserPool[i].mesh.position.set(bolt.x, bolt.y, 0.2);
          laserPool[i].mesh.rotation.z = bolt.angle;
          laserPool[i].mesh.scale.setScalar(actorScale);
          laserPool[i].mat.opacity = bolt.opacity;
        } else {
          laserPool[i].mesh.visible = false;
        }
      }

      // Takeoff Flash Ring
      if (frame.takeoffFlash.active) {
        flashRing.visible = true;
        flashRing.position.set(frame.takeoffFlash.x, frame.takeoffFlash.y, 0);
        const fp = frame.takeoffFlash.progress;
        flashRing.scale.setScalar((0.5 + fp * 2.5) * actorScale);
        flashRingMat.opacity = (1 - fp) * 0.85;
      } else {
        flashRing.visible = false;
      }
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

      if (isFooterVisible) {
        updateScene(dt);
        renderer.render(scene, camera);
      }

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    // Always draw crisp initial preview frame
    updateScene(0.016);
    renderer.render(scene, camera);
    tick();

    return () => {
      disposed = true;
      io.disconnect();
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', onResize);

      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      envRT.dispose();
      renderer.dispose();

      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [prefersReduced]);

  return (
    <div
      ref={containerRef}
      className="relative w-full h-[360px] sm:h-[400px] overflow-hidden rounded-[26px] bg-gradient-to-b from-[#080B10] via-[#0B1018] to-[#07090C]"
    >
      {/* Subtle radial cyan spotlight inside panoramic 3D viewport */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse at 50% 25%, rgba(0, 242, 255, 0.1) 0%, transparent 65%)',
        }}
      />

      <div
        ref={mountRef}
        data-testid="footer-alien-canvas"
        aria-hidden="true"
        className="w-full h-full"
      />

      {/* Discrete non-obstructive phase label (no backdrop-filter over WebGL) */}
      <div className="pointer-events-none absolute top-4 left-4 z-10 flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#0B1017]/90 border border-[#00F2FF]/30">
        <span className="w-1.5 h-1.5 rounded-full bg-[#00F2FF]" aria-hidden="true" />
        <span className="font-mono text-[10px] tracking-[0.16em] text-[#D8FCFF]">
          {phaseLabel}
        </span>
      </div>

      <div className="pointer-events-none absolute top-4 right-4 z-10 hidden sm:flex items-center px-3 py-1.5 rounded-full bg-[#0B1017]/85 border border-white/10">
        <span className="font-mono text-[10px] tracking-[0.14em] text-[#9EB0C4]">
          LOOP 3D · 18S
        </span>
      </div>
    </div>
  );
}
