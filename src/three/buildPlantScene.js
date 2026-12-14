import * as THREE from 'three';
import { buildFactoryHall, createFactoryEnvMap, createFactoryLights } from './factoryEnv';
import {
  buildBarrel60L,
  buildGranuleHoppers,
  buildHomogenizerStation,
  buildLiquidSection,
  buildPlannerStation,
  buildQueueBuffers,
  buildRollerConveyor,
  buildRotatorAndScanner,
  createIndustrialMaterials,
} from './factoryMachinery';
import {
  computeHomogenizerPhase,
  resolveProportionalSubUnit,
} from '../sim/pipelineEngine';

export const STAGE_CAMERAS = {
  overview: { pos: [0.5, 6.3, 17.4], target: [0.5, 1.55, -0.3] },
  0: {
    focus: { pos: [-6.8, 2.9, 4.8], target: [-8.1, 1.25, -0.5] },
    detail: { pos: [-7.5, 2.05, 2.1], target: [-8.0, 1.28, -0.9] },
    alt: { pos: [-11.4, 3.1, 3.2], target: [-8.1, 1.2, -0.4] },
    top: { pos: [-8.0, 6.4, 1.4], target: [-8.0, 1.0, -0.5] },
  },
  1: {
    focus: { pos: [-3.9, 2.65, 4.4], target: [-5.0, 1.35, 0.1] },
    detail: { pos: [-4.45, 1.85, 2.25], target: [-5.0, 1.42, 0.25] },
    alt: { pos: [-7.4, 2.8, 3.4], target: [-5.0, 1.3, 0] },
    top: { pos: [-5.0, 5.8, 1.1], target: [-5.0, 1.0, 0] },
  },
  2: {
    focus: { pos: [-0.85, 3.55, 6.1], target: [-0.85, 2.05, -0.1] },
    detail: { pos: [-0.85, 2.35, 3.1], target: [-0.95, 1.85, 0] },
    alt: { pos: [2.4, 3.4, 4.2], target: [-0.9, 2.1, -0.2] },
    top: { pos: [-0.85, 7.4, 1.6], target: [-0.85, 1.6, 0] },
  },
  3: {
    focus: { pos: [4.55, 3.5, 6.3], target: [4.45, 2.05, -0.25] },
    detail: { pos: [4.1, 2.25, 3.05], target: [4.45, 1.75, -0.1] },
    alt: { pos: [1.1, 3.4, 4.3], target: [4.6, 2.1, -0.35] },
    top: { pos: [4.5, 7.4, 1.6], target: [4.5, 1.6, -0.2] },
  },
  4: {
    focus: { pos: [6.4, 3.15, 4.7], target: [7.75, 1.8, -0.15] },
    detail: { pos: [6.7, 2.18, 2.45], target: [7.75, 1.68, 0] },
    alt: { pos: [10.4, 3.1, 3.8], target: [7.75, 1.85, -0.25] },
    top: { pos: [7.75, 6.2, 1.2], target: [7.75, 1.4, -0.2] },
  },
  5: {
    focus: { pos: [8.4, 2.8, 4.6], target: [9.5, 1.35, 0] },
    detail: { pos: [8.9, 2.05, 2.45], target: [9.65, 1.35, 0] },
    alt: { pos: [11.8, 2.9, 3.2], target: [9.5, 1.3, 0] },
    top: { pos: [9.5, 6.0, 1.2], target: [9.5, 1.0, 0] },
  },
};

const MAX_BARREL_POOL = 5;

export function buildPlantScene(container) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#9fb1c4');
  scene.fog = new THREE.Fog('#9fb1c4', 24, 52);

  const width = container.clientWidth || 960;
  const height = container.clientHeight || 540;
  const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 90);
  camera.position.set(...STAGE_CAMERAS.overview.pos);

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(width, height);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  container.innerHTML = '';
  container.appendChild(renderer.domElement);

  const envMap = createFactoryEnvMap();
  const mats = createIndustrialMaterials(envMap);
  createFactoryLights(scene);
  buildFactoryHall(scene, renderer, mats);

  const conveyor = buildRollerConveyor(scene, mats);
  const planner = buildPlannerStation(scene, mats);
  const rotator = buildRotatorAndScanner(scene, mats);
  const granules = buildGranuleHoppers(scene, mats);
  const liquids = buildLiquidSection(scene, mats);
  const homogenizer = buildHomogenizerStation(scene, mats);
  const buffers = buildQueueBuffers(scene, mats);

  const barrelPool = [];
  for (let i = 0; i < MAX_BARREL_POOL; i++) {
    const b = buildBarrel60L(scene, mats);
    b.group.visible = false;
    barrelPool.push(b);
  }

  const orbit = {
    theta: 0,
    phi: 0.38,
    radius: 17.8,
    zoomScale: 1,
    target: new THREE.Vector3(...STAGE_CAMERAS.overview.target),
    desiredTarget: new THREE.Vector3(...STAGE_CAMERAS.overview.target),
    desiredPos: new THREE.Vector3(...STAGE_CAMERAS.overview.pos),
    isDragging: false,
    lastX: 0,
    lastY: 0,
    manualOverride: false,
  };

  function applyCameraView(stageIndex, angleKey, zoomScale = orbit.zoomScale) {
    orbit.zoomScale = THREE.MathUtils.clamp(zoomScale, 0.55, 1.75);
    const preset =
      angleKey === 'overview'
        ? STAGE_CAMERAS.overview
        : STAGE_CAMERAS[stageIndex]?.[angleKey] || STAGE_CAMERAS.overview;
    const t = new THREE.Vector3(...preset.target);
    const p = new THREE.Vector3(...preset.pos);
    const dir = p.sub(t).multiplyScalar(orbit.zoomScale);
    orbit.desiredTarget.copy(t);
    orbit.desiredPos.copy(t).add(dir);
    orbit.manualOverride = false;
  }

  function syncSphericalFromCamera() {
    const offset = camera.position.clone().sub(orbit.target);
    orbit.radius = offset.length();
    orbit.theta = Math.atan2(offset.x, offset.z);
    orbit.phi = THREE.MathUtils.clamp(
      Math.asin(THREE.MathUtils.clamp(offset.y / orbit.radius, -0.94, 0.94)),
      0.08,
      1.32
    );
  }

  function onPointerDown(e) {
    orbit.isDragging = true;
    orbit.manualOverride = true;
    orbit.lastX = e.clientX;
    orbit.lastY = e.clientY;
    syncSphericalFromCamera();
  }

  function onPointerMove(e) {
    if (!orbit.isDragging) return;
    const dx = e.clientX - orbit.lastX;
    const dy = e.clientY - orbit.lastY;
    orbit.lastX = e.clientX;
    orbit.lastY = e.clientY;
    orbit.theta -= dx * 0.007;
    orbit.phi = THREE.MathUtils.clamp(orbit.phi + dy * 0.006, 0.08, 1.32);
  }

  function onPointerUp() {
    orbit.isDragging = false;
  }

  function onWheel(e) {
    e.preventDefault();
    if (!orbit.manualOverride) {
      syncSphericalFromCamera();
      orbit.manualOverride = true;
    }
    orbit.radius = THREE.MathUtils.clamp(orbit.radius + e.deltaY * 0.008, 2.2, 24);
  }

  const dom = renderer.domElement;
  dom.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);
  dom.addEventListener('wheel', onWheel, { passive: false });

  function resize() {
    if (!container) return;
    const w = container.clientWidth || 960;
    const h = container.clientHeight || 540;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  }

  const stateRef = {
    runners: [],
    isPlaying: true,
    scanError: false,
    queuedColors: [],
    completedColors: [],
    angleKey: 'overview',
    focusStageIndex: 0,
    theme: 'dark',
  };

  let rafId = 0;
  let lastTime = performance.now();
  const prevXBySlot = new Array(MAX_BARREL_POOL).fill(-7.9);

  function animate(now) {
    rafId = requestAnimationFrame(animate);
    const dt = Math.min((now - lastTime) / 1000, 0.08);
    lastTime = now;

    const { runners, isPlaying, scanError, queuedColors, completedColors, theme } = stateRef;

    const bgHex = theme === 'dark' ? '#637180' : '#9fb1c4';
    scene.background.set(bgHex);
    scene.fog.color.set(bgHex);

    buffers.infeedSlots.forEach((slot, idx) => {
      const col = queuedColors[idx];
      slot.group.visible = Boolean(col);
      if (col) slot.rimMat.color.set(col);
    });

    buffers.outfeedSlots.forEach((slot, idx) => {
      const col = completedColors[idx];
      slot.group.visible = Boolean(col);
      if (col) {
        slot.rimMat.color.set(col);
        slot.fillMat.color.set(col);
      }
    });

    const runnerAt = (stIdx) => runners.find((r) => r.stageIndex === stIdx) || null;
    const rPrep = runnerAt(0);
    const rScan = runnerAt(1);
    const rGranule = runnerAt(2);
    const rLiquid = runnerAt(3);
    const rHomo = runnerAt(4);

    const { lampGreenMat, lampAmberMat, lampRedMat } = conveyor.stackLights;
    lampRedMat.emissiveIntensity = scanError ? 1.6 : 0.08;
    lampAmberMat.emissiveIntensity = !scanError && (!isPlaying || Boolean(rHomo)) ? 1.2 : 0.08;
    lampGreenMat.emissiveIntensity = !scanError && isPlaying ? 1.15 : 0.1;

    let anyConveyorMoving = false;

    const homoPhase = rHomo
      ? computeHomogenizerPhase(rHomo.stageProgress)
      : { phase: 'idle', carriageY: 3.26, spinRate: 0, swirling: false, clamped: false };

    homogenizer.carriage.position.y = homoPhase.carriageY;
    if (isPlaying && homoPhase.spinRate > 0) {
      homogenizer.shaftGroup.rotation.y += dt * homoPhase.spinRate;
    }

    for (let i = 0; i < MAX_BARREL_POOL; i++) {
      const meshBarrel = barrelPool[i];
      const r = runners[i];
      if (!r) {
        meshBarrel.group.visible = false;
        continue;
      }
      meshBarrel.group.visible = true;
      const rec = r.barrel.recipe;
      meshBarrel.rimMat.color.set(rec.liquidColor);
      meshBarrel.updateQrImage(r.barrel.qrDataUrl);

      const moveDelta = Math.abs(r.x - prevXBySlot[i]);
      if (moveDelta > 0.008 && isPlaying && !r.waitingZone) {
        anyConveyorMoving = true;
      }
      prevXBySlot[i] = r.x;
      meshBarrel.group.position.x = r.x;

      meshBarrel.qrSticker.visible = r.stageIndex > 0 || r.stageProgress > 0.42;

      if (r.stageIndex === 1 && r.stageProgress >= 0.28) {
        const rotPhase = (r.stageProgress - 0.28) / 0.72;
        const rotAngle = Math.sin(rotPhase * Math.PI) * 0.55;
        meshBarrel.group.rotation.y = rotAngle;
      } else {
        meshBarrel.group.rotation.y = THREE.MathUtils.lerp(meshBarrel.group.rotation.y, 0, 0.2);
      }

      const gPcts = rec.granules.map((g) => Number(g.pct || 0));
      const lPcts = rec.liquids.map((l) => Number(l.pct || 0));
      const totalG = gPcts.reduce((a, b) => a + Math.max(0, b), 0);
      const totalL = lPcts.reduce((a, b) => a + Math.max(0, b), 0);
      const sumAll = Math.max(1, totalG + totalL);
      const granuleShare = THREE.MathUtils.clamp((totalG / sumAll) * 0.86, 0.06, 0.62);

      let fillLevel = 0;
      if (r.stageIndex === 2) fillLevel = THREE.MathUtils.lerp(0.02, granuleShare, r.stageProgress);
      else if (r.stageIndex === 3) fillLevel = THREE.MathUtils.lerp(granuleShare, 0.86, r.stageProgress);
      else if (r.stageIndex >= 4) fillLevel = 0.86;

      meshBarrel.fillMesh.visible = fillLevel > 0.01;
      meshBarrel.fillMesh.scale.y = Math.max(0.01, fillLevel);
      meshBarrel.fillMesh.position.y = 0.05 + (0.9 * meshBarrel.fillMesh.scale.y) / 2;

      const gCol = new THREE.Color(rec.granuleColor);
      const lCol = new THREE.Color(rec.liquidColor);
      if (r.stageIndex <= 2) meshBarrel.fillMat.color.copy(gCol);
      else if (r.stageIndex === 3) meshBarrel.fillMat.color.copy(gCol).lerp(lCol, r.stageProgress * 0.72);
      else if (r.stageIndex === 4) {
        const blendT = r.stageProgress < 0.26 ? 0.72 : 0.72 + Math.min(1, (r.stageProgress - 0.26) / 0.52) * 0.28;
        meshBarrel.fillMat.color.copy(gCol).lerp(lCol, blendT);
      } else {
        meshBarrel.fillMat.color.copy(lCol);
      }

      const swirlActive = r.stageIndex === 4 && isPlaying && homoPhase.swirling;
      meshBarrel.swirlRing.material.opacity = swirlActive ? 0.58 : 0;
      meshBarrel.swirlRing.position.y = 0.06 + 0.9 * meshBarrel.fillMesh.scale.y;
      if (swirlActive) meshBarrel.swirlRing.rotation.z += dt * 10;
    }

    if (anyConveyorMoving) {
      conveyor.rollers.forEach((rol) => {
        rol.rotation.z -= dt * 6.5;
      });
    }

    planner.emergingLabel.position.z = rPrep ? 0.2 + Math.min(rPrep.stageProgress * 0.12, 0.1) : 0.22;

    if (rScan && rScan.stageProgress >= 0.28) {
      const rotPhase = (rScan.stageProgress - 0.28) / 0.72;
      rotator.rotatorGroup.rotation.y = Math.sin(rotPhase * Math.PI) * 0.55;
      rotator.scanBeamMat.color.set(scanError ? 0xef4444 : 0x22c55e);
      rotator.scanBeamMat.opacity = scanError || (rotPhase > 0.14 && rotPhase < 0.92) ? 0.34 : 0;
    } else {
      rotator.rotatorGroup.rotation.y = THREE.MathUtils.lerp(rotator.rotatorGroup.rotation.y, 0, 0.15);
      rotator.scanBeamMat.opacity = 0;
    }

    const gPctsActive = rGranule ? rGranule.barrel.recipe.granules.map((g) => Number(g.pct || 0)) : [0, 0, 0];
    const activeHopperIdx = rGranule ? resolveProportionalSubUnit(rGranule.stageProgress, gPctsActive, 0.16) : -1;
    granules.granuleStreams.forEach((stream, idx) => {
      const active = Boolean(rGranule) && isPlaying && !rGranule.waitingZone && idx === activeHopperIdx && gPctsActive[idx] > 0;
      stream.group.visible = active;
      if (rGranule) stream.mat.color.set(rGranule.barrel.recipe.granuleColor);
      if (active) {
        stream.pellets.forEach((p) => {
          p.position.y -= dt * 2.4;
          if (p.position.y < 1.15) p.position.y = 2.02;
        });
      }
    });

    const lPctsActive = rLiquid ? rLiquid.barrel.recipe.liquids.map((l) => Number(l.pct || 0)) : [0, 0, 0, 0];
    const activeLiquidIdx = rLiquid ? resolveProportionalSubUnit(rLiquid.stageProgress, lPctsActive, 0.14) : -1;
    if (rLiquid) {
      liquids.sightGlassMats.forEach((m) => m.color.set(rLiquid.barrel.recipe.liquidColor));
    }
    liquids.liquidStreams.forEach((s, idx) => {
      const active = Boolean(rLiquid) && isPlaying && !rLiquid.waitingZone && idx === activeLiquidIdx && lPctsActive[idx] > 0;
      if (idx < 2 && rLiquid) s.material.color.set(rLiquid.barrel.recipe.liquidColor);
      s.material.opacity = active ? 0.86 : 0;
    });

    if (isPlaying && Boolean(rLiquid)) {
      liquids.tankAgitators.forEach((m) => {
        m.rotation.x += dt * 5;
      });
    }

    if (orbit.manualOverride) {
      camera.position.set(
        orbit.target.x + orbit.radius * Math.cos(orbit.phi) * Math.sin(orbit.theta),
        orbit.target.y + orbit.radius * Math.sin(orbit.phi),
        orbit.target.z + orbit.radius * Math.cos(orbit.phi) * Math.cos(orbit.theta)
      );
      camera.lookAt(orbit.target);
    } else {
      camera.position.lerp(orbit.desiredPos, 0.09);
      orbit.target.lerp(orbit.desiredTarget, 0.09);
      camera.lookAt(orbit.target);
    }

    renderer.render(scene, camera);
  }

  rafId = requestAnimationFrame(animate);

  return {
    updateState(nextState) {
      Object.assign(stateRef, nextState);
    },
    applyCameraView,
    zoomBy(factor) {
      if (orbit.manualOverride) {
        orbit.radius = THREE.MathUtils.clamp(orbit.radius * factor, 2.2, 24);
      } else {
        applyCameraView(stateRef.focusStageIndex || 0, stateRef.angleKey || 'overview', orbit.zoomScale * factor);
      }
    },
    resize,
    dispose() {
      cancelAnimationFrame(rafId);
      dom.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      dom.removeEventListener('wheel', onWheel);
      envMap.dispose();
      renderer.dispose();
    },
  };
}
