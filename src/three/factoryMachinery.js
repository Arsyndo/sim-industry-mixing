import * as THREE from 'three';

export function createIndustrialMaterials(envMap) {
  const metal = (opts) =>
    new THREE.MeshStandardMaterial({
      envMap,
      envMapIntensity: 0.75,
      ...opts,
    });

  return {
    stainless: metal({ color: 0xd0d7df, metalness: 0.82, roughness: 0.24 }),
    galvanized: metal({ color: 0xaab4bf, metalness: 0.68, roughness: 0.36 }),
    rollerMetal: metal({ color: 0xd8dee6, metalness: 0.88, roughness: 0.2 }),
    conveyorTeal: new THREE.MeshStandardMaterial({ color: 0x2c728e, metalness: 0.28, roughness: 0.44 }),
    motorBlue: new THREE.MeshStandardMaterial({ color: 0x1e5388, metalness: 0.35, roughness: 0.38 }),
    structuralBlue: new THREE.MeshStandardMaterial({ color: 0x264b73, metalness: 0.25, roughness: 0.55 }),
    safetyYellow: new THREE.MeshStandardMaterial({ color: 0xe0a81c, metalness: 0.18, roughness: 0.42 }),
    darkIron: new THREE.MeshStandardMaterial({ color: 0x262b31, metalness: 0.42, roughness: 0.52 }),
    cabinetBeige: new THREE.MeshStandardMaterial({ color: 0xd6d9dd, metalness: 0.15, roughness: 0.45 }),
    sensorOrange: new THREE.MeshStandardMaterial({ color: 0xc2541b, metalness: 0.12, roughness: 0.42 }),
    chrome: metal({ color: 0xeef2f6, metalness: 0.94, roughness: 0.12 }),
  };
}

function createFinnedMotor(mats, scale = 1) {
  const group = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.16 * scale, 0.16 * scale, 0.36 * scale, 18), mats.motorBlue);
  body.castShadow = true;
  const fanCowling = new THREE.Mesh(
    new THREE.CylinderGeometry(0.155 * scale, 0.145 * scale, 0.12 * scale, 18),
    mats.darkIron
  );
  fanCowling.position.y = 0.23 * scale;
  const junctionBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.11 * scale, 0.13 * scale, 0.11 * scale),
    mats.motorBlue
  );
  junctionBox.position.set(0.16 * scale, 0.02 * scale, 0);
  group.add(body, fanCowling, junctionBox);

  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2;
    const fin = new THREE.Mesh(
      new THREE.BoxGeometry(0.018 * scale, 0.32 * scale, 0.03 * scale),
      mats.motorBlue
    );
    fin.position.set(Math.cos(angle) * 0.165 * scale, 0, Math.sin(angle) * 0.165 * scale);
    fin.rotation.y = -angle;
    group.add(fin);
  }
  return group;
}

function createPlcCabinet(mats, labelText) {
  const group = new THREE.Group();
  const box = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.84, 0.34), mats.cabinetBeige);
  box.castShadow = true;
  const doorSeam = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.78, 0.02), mats.stainless);
  doorSeam.position.z = 0.165;
  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.14, 0.04), mats.darkIron);
  handle.position.set(0.24, 0, 0.185);
  const ledGreen = new THREE.Mesh(
    new THREE.CylinderGeometry(0.022, 0.022, 0.02, 12),
    new THREE.MeshBasicMaterial({ color: 0x22c55e })
  );
  ledGreen.rotation.x = Math.PI / 2;
  ledGreen.position.set(-0.2, 0.28, 0.18);

  const canvas = document.createElement('canvas');
  canvas.width = 160;
  canvas.height = 48;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#1d2229';
  ctx.fillRect(0, 0, 160, 48);
  ctx.fillStyle = '#e2e8f0';
  ctx.font = 'bold 24px Consolas, monospace';
  ctx.textAlign = 'center';
  ctx.fillText(labelText, 80, 32);
  const tagTex = new THREE.CanvasTexture(canvas);
  tagTex.colorSpace = THREE.SRGBColorSpace;
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.095), new THREE.MeshBasicMaterial({ map: tagTex }));
  plate.position.set(0, 0.28, 0.182);

  group.add(box, doorSeam, handle, ledGreen, plate);
  return group;
}

export function buildRollerConveyor(scene, mats) {
  const group = new THREE.Group();
  const length = 20.6;
  const centerX = 0.5;

  const sideGeo = new THREE.BoxGeometry(length, 0.18, 0.07);
  const frontRail = new THREE.Mesh(sideGeo, mats.conveyorTeal);
  frontRail.position.set(centerX, 0.74, 0.58);
  frontRail.castShadow = true;
  const backRail = frontRail.clone();
  backRail.position.z = -0.58;
  group.add(frontRail, backRail);

  const guardGeo = new THREE.BoxGeometry(length, 0.13, 0.035);
  const frontGuard = new THREE.Mesh(guardGeo, mats.galvanized);
  frontGuard.position.set(centerX, 0.89, 0.59);
  const backGuard = frontGuard.clone();
  backGuard.position.z = -0.59;
  group.add(frontGuard, backGuard);

  const boltGeo = new THREE.CylinderGeometry(0.015, 0.015, 0.03, 6);
  boltGeo.rotateX(Math.PI / 2);
  const boltCount = 52;
  const boltInst = new THREE.InstancedMesh(boltGeo, mats.chrome, boltCount * 2);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < boltCount; i++) {
    const bx = -9.6 + i * 0.395;
    dummy.position.set(bx, 0.77, 0.62);
    dummy.updateMatrix();
    boltInst.setMatrixAt(i, dummy.matrix);
    dummy.position.set(bx, 0.77, -0.62);
    dummy.updateMatrix();
    boltInst.setMatrixAt(boltCount + i, dummy.matrix);
  }
  group.add(boltInst);

  const rollerGeo = new THREE.CylinderGeometry(0.055, 0.055, 1.06, 16);
  rollerGeo.rotateX(Math.PI / 2);
  const rollers = [];
  for (let x = -9.5; x <= 10.5; x += 0.34) {
    if (Math.abs(x - -5.0) < 0.68) continue;
    const roller = new THREE.Mesh(rollerGeo, mats.rollerMetal);
    roller.position.set(x, 0.8, 0);
    roller.castShadow = true;
    group.add(roller);
    rollers.push(roller);
  }

  for (let x = -9.2; x <= 10.2; x += 2.42) {
    [-0.56, 0.56].forEach((lz) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.68, 0.08), mats.galvanized);
      leg.position.set(x, 0.34, lz);
      leg.castShadow = true;
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.03, 0.18), mats.darkIron);
      foot.position.set(x, 0.015, lz);
      group.add(leg, foot);
    });
    const brace = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 1.12), mats.galvanized);
    brace.position.set(x, 0.24, 0);
    group.add(brace);
  }

  const pbPanel = new THREE.Group();
  const pbBase = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.15, 0.08), mats.cabinetBeige);
  const startBtn = new THREE.Mesh(
    new THREE.CylinderGeometry(0.032, 0.032, 0.04, 14),
    new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x15803d, emissiveIntensity: 0.4 })
  );
  startBtn.rotation.x = Math.PI / 2;
  startBtn.position.set(-0.14, 0, 0.04);
  const stopBtn = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.04, 14), mats.darkIron);
  stopBtn.rotation.x = Math.PI / 2;
  stopBtn.position.set(0, 0, 0.04);
  const estopBox = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.13, 0.07), mats.safetyYellow);
  estopBox.position.set(0.15, 0, 0.015);
  const estopBtn = new THREE.Mesh(
    new THREE.CylinderGeometry(0.038, 0.025, 0.05, 16),
    new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35 })
  );
  estopBtn.rotation.x = Math.PI / 2;
  estopBtn.position.set(0.15, 0, 0.055);
  pbPanel.add(pbBase, startBtn, stopBtn, estopBox, estopBtn);
  pbPanel.position.set(-6.4, 0.74, 0.65);
  group.add(pbPanel);

  const stackPole = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 1.9, 12), mats.chrome);
  stackPole.position.set(-3.8, 1.65, -0.75);
  const lampGreenMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, emissive: 0x22c55e, emissiveIntensity: 0.8 });
  const lampAmberMat = new THREE.MeshStandardMaterial({ color: 0xb45309, emissive: 0xf59e0b, emissiveIntensity: 0.1 });
  const lampRedMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, emissive: 0xef4444, emissiveIntensity: 0.1 });
  const lampG = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.11, 16), lampGreenMat);
  lampG.position.set(-3.8, 2.52, -0.75);
  const lampA = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.11, 16), lampAmberMat);
  lampA.position.set(-3.8, 2.64, -0.75);
  const lampR = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.11, 16), lampRedMat);
  lampR.position.set(-3.8, 2.76, -0.75);
  const lampCap = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.04, 16), mats.darkIron);
  lampCap.position.set(-3.8, 2.84, -0.75);
  group.add(stackPole, lampG, lampA, lampR, lampCap);

  scene.add(group);
  return { rollers, stackLights: { lampGreenMat, lampAmberMat, lampRedMat } };
}

export function buildPlannerStation(scene, mats) {
  const group = new THREE.Group();
  const basePlate = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.35, 0.06, 20), mats.darkIron);
  basePlate.position.y = 0.03;
  const column = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 1.28, 16), mats.stainless);
  column.position.y = 0.67;
  column.castShadow = true;

  const hmiFrame = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.5, 0.12), mats.darkIron);
  hmiFrame.position.set(0, 1.4, 0.05);
  hmiFrame.rotation.x = -0.24;
  hmiFrame.castShadow = true;

  const hmiCanvas = document.createElement('canvas');
  hmiCanvas.width = 256;
  hmiCanvas.height = 176;
  const ctx = hmiCanvas.getContext('2d');
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 256, 176);
  ctx.fillStyle = '#2563eb';
  ctx.fillRect(0, 0, 256, 30);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 14px Segoe UI, sans-serif';
  ctx.fillText('MIXING PLANNER 60L', 12, 20);
  ctx.fillStyle = '#22c55e';
  ctx.fillRect(14, 46, 110, 22);
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 12px monospace';
  ctx.fillText('QR READY', 26, 61);
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(14, 82, 226, 12);
  ctx.fillRect(14, 104, 180, 12);
  ctx.fillRect(14, 126, 204, 12);
  const hmiTex = new THREE.CanvasTexture(hmiCanvas);
  hmiTex.colorSpace = THREE.SRGBColorSpace;
  const hmiScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.64, 0.42), new THREE.MeshBasicMaterial({ map: hmiTex }));
  hmiScreen.position.set(0, 1.4, 0.115);
  hmiScreen.rotation.x = -0.24;

  const tableTop = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.06, 0.68), mats.stainless);
  tableTop.position.set(0.88, 0.9, 0);
  tableTop.castShadow = true;
  [
    [0.46, -0.28],
    [1.3, -0.28],
    [0.46, 0.28],
    [1.3, 0.28],
  ].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.9, 10), mats.galvanized);
    leg.position.set(lx, 0.45, lz);
    group.add(leg);
  });

  const printerBody = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.3, 0.38), mats.darkIron);
  printerBody.position.set(0.86, 1.08, 0);
  printerBody.castShadow = true;
  const printerCover = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.1, 0.34), mats.cabinetBeige);
  printerCover.position.set(0.86, 1.24, -0.01);
  const emergingLabel = new THREE.Mesh(
    new THREE.PlaneGeometry(0.18, 0.18),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6, side: THREE.DoubleSide })
  );
  emergingLabel.position.set(0.86, 1.03, 0.23);
  emergingLabel.rotation.x = 0.4;

  group.add(basePlate, column, hmiFrame, hmiScreen, tableTop, printerBody, printerCover, emergingLabel);
  group.position.set(-8.6, 0, -1.45);
  scene.add(group);
  return { emergingLabel };
}

export function buildRotatorAndScanner(scene, mats) {
  const rotatorGroup = new THREE.Group();
  const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.64, 0.68, 0.22, 32), mats.safetyYellow);
  skirt.position.y = 0.67;
  const deck = new THREE.Mesh(new THREE.CylinderGeometry(0.61, 0.61, 0.08, 32), mats.darkIron);
  deck.position.y = 0.8;
  deck.receiveShadow = true;
  const rotRollerGeo = new THREE.CylinderGeometry(0.04, 0.04, 0.92, 12);
  rotRollerGeo.rotateX(Math.PI / 2);
  for (let rx = -0.36; rx <= 0.36; rx += 0.18) {
    const rr = new THREE.Mesh(rotRollerGeo, mats.rollerMetal);
    rr.position.set(rx, 0.85, 0);
    rotatorGroup.add(rr);
  }
  const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.56, 20), mats.conveyorTeal);
  pedestal.position.y = 0.28;
  rotatorGroup.add(skirt, deck, pedestal);
  rotatorGroup.position.set(-5.0, 0, 0);
  scene.add(rotatorGroup);

  const scannerPost = new THREE.Mesh(new THREE.BoxGeometry(0.09, 1.65, 0.09), mats.galvanized);
  scannerPost.position.set(-5.0, 0.825, 1.05);
  scannerPost.castShadow = true;
  const scannerFoot = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.04, 0.24), mats.darkIron);
  scannerFoot.position.set(-5.0, 0.02, 1.05);
  const scannerArm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.32), mats.darkIron);
  scannerArm.position.set(-5.0, 1.48, 0.92);
  const scannerHead = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.2, 0.26), mats.sensorOrange);
  scannerHead.position.set(-5.0, 1.48, 0.78);
  scannerHead.castShadow = true;
  const lensRing = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.015, 10, 20), mats.chrome);
  lensRing.position.set(-5.0, 1.48, 0.65);

  const scanBeamMat = new THREE.MeshBasicMaterial({
    color: 0x22c55e,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const scanBeam = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.65, 4, 1, true), scanBeamMat);
  scanBeam.rotation.x = Math.PI / 2;
  scanBeam.position.set(-5.0, 1.44, 0.34);

  const plc1 = createPlcCabinet(mats, 'PLC-01');
  plc1.position.set(-5.0, 2.35, -1.65);
  const plcStand1 = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.0, 0.12), mats.darkIron);
  plcStand1.position.set(-5.0, 1.0, -1.65);

  scene.add(scannerPost, scannerFoot, scannerArm, scannerHead, lensRing, scanBeam, plc1, plcStand1);
  return { rotatorGroup, scanBeamMat };
}

export function buildGranuleHoppers(scene, mats) {
  const hopperXs = [-2.2, -0.85, 0.5];
  const streams = [];
  const pelletsPerStream = 22;

  const frameTop = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.14, 1.3), mats.structuralBlue);
  frameTop.position.set(-0.85, 2.65, -0.2);
  frameTop.castShadow = true;
  scene.add(frameTop);

  [-2.95, 1.25].forEach((gx) => {
    [-0.8, 0.45].forEach((gz) => {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.13, 2.65, 0.13), mats.structuralBlue);
      col.position.set(gx, 1.325, gz);
      col.castShadow = true;
      scene.add(col);
    });
  });

  hopperXs.forEach((hx) => {
    const hGroup = new THREE.Group();
    const topRim = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.08, 0.96), mats.stainless);
    topRim.position.y = 3.68;
    const upperBox = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.36, 0.9), mats.stainless);
    upperBox.position.y = 3.48;
    upperBox.castShadow = true;
    const pyramid = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.14, 0.72, 4), mats.stainless);
    pyramid.rotation.y = Math.PI / 4;
    pyramid.position.y = 2.94;
    pyramid.castShadow = true;

    const augerTube = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.88, 18), mats.galvanized);
    augerTube.rotation.z = Math.PI / 2;
    augerTube.position.set(0.12, 2.46, 0);
    augerTube.castShadow = true;

    const flange = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.04, 18), mats.chrome);
    flange.rotation.z = Math.PI / 2;
    flange.position.set(0.54, 2.46, 0);

    const motor = createFinnedMotor(mats, 0.78);
    motor.rotation.z = -Math.PI / 2;
    motor.position.set(0.72, 2.46, 0);

    const chute = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.065, 0.44, 16), mats.stainless);
    chute.position.set(-0.22, 2.18, 0);

    hGroup.add(topRim, upperBox, pyramid, augerTube, flange, motor, chute);
    hGroup.position.set(hx, 0, 0);
    scene.add(hGroup);

    const pelletGroup = new THREE.Group();
    const pelletGeo = new THREE.DodecahedronGeometry(0.022, 0);
    const pelletMat = new THREE.MeshStandardMaterial({ color: 0xa8b3c2, roughness: 0.7 });
    const pellets = [];
    for (let i = 0; i < pelletsPerStream; i++) {
      const p = new THREE.Mesh(pelletGeo, pelletMat);
      p.position.set(
        hx - 0.22 + (Math.random() - 0.5) * 0.06,
        1.15 + (i / pelletsPerStream) * 0.9,
        (Math.random() - 0.5) * 0.06
      );
      pelletGroup.add(p);
      pellets.push(p);
    }
    pelletGroup.visible = false;
    scene.add(pelletGroup);
    streams.push({ group: pelletGroup, pellets, mat: pelletMat, x: hx - 0.22 });
  });

  return { hopperXs: hopperXs.map((x) => x - 0.22), granuleStreams: streams };
}

export function buildLiquidSection(scene, mats) {
  const tankXs = [2.7, 4.45];
  const pumpXs = [5.65, 6.45];
  const tankAgitators = [];
  const liquidStreams = [];
  const sightGlassMats = [];

  tankXs.forEach((tx, idx) => {
    const tank = new THREE.Group();
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 1.12, 24), mats.stainless);
    drum.rotation.z = Math.PI / 2;
    drum.position.set(0, 2.65, -0.58);
    drum.castShadow = true;

    const capL = new THREE.Mesh(new THREE.SphereGeometry(0.46, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2), mats.stainless);
    capL.rotation.z = Math.PI / 2;
    capL.position.set(-0.56, 2.65, -0.58);
    const capR = capL.clone();
    capR.rotation.z = -Math.PI / 2;
    capR.position.x = 0.56;

    const funnel = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.1, 0.36, 16), mats.galvanized);
    funnel.position.set(-0.22, 3.25, -0.58);
    const motor = createFinnedMotor(mats, 0.92);
    motor.rotation.z = -Math.PI / 2;
    motor.position.set(0.84, 2.65, -0.58);
    tankAgitators.push(motor);

    const sightMat = new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.2, metalness: 0.1 });
    sightGlassMats.push(sightMat);
    const sightGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.56, 12), sightMat);
    sightGlass.position.set(-0.25, 2.65, -0.1);

    const standLegs = [
      [-0.48, -0.92],
      [0.48, -0.92],
      [-0.48, -0.22],
      [0.48, -0.22],
    ];
    standLegs.forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 2.25, 12), mats.galvanized);
      leg.position.set(lx, 1.125, lz);
      leg.castShadow = true;
      tank.add(leg);
    });

    const pipeDown = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.65, 14), mats.chrome);
    pipeDown.position.set(0, 2.22, -0.28);
    pipeDown.rotation.x = 0.72;
    const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.042, 0.36, 14), mats.chrome);
    nozzle.position.set(0, 1.98, 0);
    const valveBody = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.11, 14), mats.safetyYellow);
    valveBody.position.set(0, 2.08, 0);

    tank.add(drum, capL, capR, funnel, motor, sightGlass, pipeDown, nozzle, valveBody);
    tank.position.set(tx, 0, 0);
    scene.add(tank);

    const plc = createPlcCabinet(mats, `PLC-0${idx + 2}`);
    plc.position.set(tx, 3.35, -1.65);
    scene.add(plc);

    const lMat = new THREE.MeshStandardMaterial({
      color: 0x1e3a5f,
      transparent: true,
      opacity: 0,
      roughness: 0.15,
    });
    const stream = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.044, 0.85, 14), lMat);
    stream.position.set(tx, 1.48, 0);
    scene.add(stream);
    liquidStreams.push(stream);
  });

  const headerPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 4.6, 14), mats.chrome);
  headerPipe.rotation.z = Math.PI / 2;
  headerPipe.position.set(4.5, 3.55, -1.1);
  scene.add(headerPipe);

  pumpXs.forEach((px) => {
    const pump = new THREE.Group();
    const skid = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.07, 0.66), mats.darkIron);
    skid.position.set(0, 2.1, -0.58);
    const support = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.1, 0.1), mats.structuralBlue);
    support.position.set(0, 1.05, -0.78);
    const motor = createFinnedMotor(mats, 0.72);
    motor.rotation.x = Math.PI / 2;
    motor.position.set(0, 2.3, -0.72);
    const volute = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.13, 18), mats.stainless);
    volute.rotation.x = Math.PI / 2;
    volute.position.set(0, 2.3, -0.42);
    const dropPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.56, 12), mats.chrome);
    dropPipe.position.set(0, 2.18, -0.2);
    dropPipe.rotation.x = 0.75;
    const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.03, 0.28, 12), mats.chrome);
    nozzle.position.set(0, 1.98, 0);

    pump.add(skid, support, motor, volute, dropPipe, nozzle);
    pump.position.set(px, 0, 0);
    scene.add(pump);

    const pMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0,
      roughness: 0.12,
    });
    const stream = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.85, 12), pMat);
    stream.position.set(px, 1.48, 0);
    scene.add(stream);
    liquidStreams.push(stream);
  });

  return { tankXs, pumpXs, tankAgitators, liquidStreams, sightGlassMats };
}

export function buildHomogenizerStation(scene, mats) {
  const x = 7.75;
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.1, 0.86), mats.darkIron);
  base.position.set(x, 0.05, -0.96);
  base.receiveShadow = true;

  const mast = new THREE.Mesh(new THREE.BoxGeometry(0.28, 3.65, 0.28), mats.structuralBlue);
  mast.position.set(x, 1.85, -0.96);
  mast.castShadow = true;

  [-0.1, 0.1].forEach((rx) => {
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 3.4, 12), mats.chrome);
    rod.position.set(x + rx, 1.85, -0.78);
    scene.add(rod);
  });

  const liftCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 1.5, 16), mats.safetyYellow);
  liftCyl.position.set(x, 3.05, -1.18);

  const carriage = new THREE.Group();
  const sliderBlock = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.34, 0.34), mats.darkIron);
  const boom = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 1.05), mats.stainless);
  boom.position.set(0, 0.06, 0.52);
  boom.castShadow = true;
  const motor = createFinnedMotor(mats, 1.05);
  motor.position.set(0, 0.42, 0.96);

  const shaftGroup = new THREE.Group();
  const coupling = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.14, 16), mats.safetyYellow);
  coupling.position.y = -0.06;
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 1.12, 16), mats.chrome);
  shaft.position.y = -0.6;
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.08, 16), mats.stainless);
  hub.position.y = -1.14;
  const shroud = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.018, 10, 24), mats.chrome);
  shroud.rotation.x = Math.PI / 2;
  shroud.position.y = -1.14;

  for (let i = 0; i < 4; i++) {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.035, 0.08), mats.stainless);
    blade.position.y = -1.14;
    blade.rotation.y = (i * Math.PI) / 2;
    blade.rotation.x = 0.35;
    shaftGroup.add(blade);
  }
  shaftGroup.add(coupling, shaft, hub, shroud);
  shaftGroup.position.set(0, 0, 0.96);

  // Press/splash lid seats flush on the 60L barrel rim (y=1.92) when carriage is at y=2.20.
  const pressLidGroup = new THREE.Group();
  const lidPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.43, 0.44, 0.06, 28), mats.stainless);
  const lidSeal = new THREE.Mesh(new THREE.TorusGeometry(0.415, 0.025, 10, 28), mats.darkIron);
  lidSeal.rotation.x = Math.PI / 2;
  lidSeal.position.y = -0.03;
  const clampBar = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.05, 0.14), mats.safetyYellow);
  clampBar.position.y = 0.05;
  pressLidGroup.add(lidPlate, lidSeal, clampBar);
  pressLidGroup.position.set(0, -0.26, 0.96);

  carriage.add(sliderBlock, boom, motor, shaftGroup, pressLidGroup);
  carriage.position.set(x, 3.26, -0.96);

  const plc4 = createPlcCabinet(mats, 'PLC-04');
  plc4.position.set(x + 1.05, 2.35, -1.65);

  scene.add(base, mast, liftCyl, carriage, plc4);
  return { homogenizerX: x, carriage, shaftGroup, pressLidGroup };
}

export function buildBarrel60L(scene, mats) {
  const group = new THREE.Group();
  const points = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.36, 0.0),
    new THREE.Vector2(0.38, 0.05),
    new THREE.Vector2(0.4, 0.28),
    new THREE.Vector2(0.43, 0.31),
    new THREE.Vector2(0.4, 0.34),
    new THREE.Vector2(0.4, 0.68),
    new THREE.Vector2(0.43, 0.71),
    new THREE.Vector2(0.4, 0.74),
    new THREE.Vector2(0.4, 0.98),
    new THREE.Vector2(0.43, 1.03),
    new THREE.Vector2(0.39, 1.06),
  ];
  const shellGeo = new THREE.LatheGeometry(points, 32);
  const shellMat = new THREE.MeshPhysicalMaterial({
    color: 0xeaf0f6,
    roughness: 0.24,
    metalness: 0.04,
    transmission: 0.44,
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
  });
  const shell = new THREE.Mesh(shellGeo, shellMat);
  shell.castShadow = true;

  const rimMat = new THREE.MeshStandardMaterial({ color: 0x1e5388, metalness: 0.3, roughness: 0.38 });
  const rimBand = new THREE.Mesh(new THREE.TorusGeometry(0.415, 0.026, 12, 32), rimMat);
  rimBand.rotation.x = Math.PI / 2;
  rimBand.position.y = 1.04;

  const qrLabelGeo = new THREE.CylinderGeometry(0.408, 0.408, 0.32, 24, 1, true, -0.42, 0.84);
  const qrCanvas = document.createElement('canvas');
  qrCanvas.width = 256;
  qrCanvas.height = 256;
  const qrCtx = qrCanvas.getContext('2d');
  qrCtx.fillStyle = '#ffffff';
  qrCtx.fillRect(0, 0, 256, 256);
  qrCtx.fillStyle = '#11161d';
  qrCtx.fillRect(28, 28, 200, 200);
  const qrTexture = new THREE.CanvasTexture(qrCanvas);
  qrTexture.colorSpace = THREE.SRGBColorSpace;

  const qrSticker = new THREE.Mesh(
    qrLabelGeo,
    new THREE.MeshStandardMaterial({ map: qrTexture, roughness: 0.55 })
  );
  qrSticker.position.y = 0.53;

  const fillMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.28, metalness: 0.08 });
  const fillMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.365, 0.355, 0.9, 28), fillMat);
  fillMesh.position.y = 0.48;
  fillMesh.scale.y = 0.01;
  fillMesh.visible = false;

  const swirlRing = new THREE.Mesh(
    new THREE.RingGeometry(0.08, 0.32, 24),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, side: THREE.DoubleSide })
  );
  swirlRing.rotation.x = -Math.PI / 2;
  swirlRing.position.y = 0.9;

  group.add(shell, rimBand, qrSticker, fillMesh, swirlRing);
  group.position.set(-7.9, 0.86, 0);
  scene.add(group);

  let lastQrUrl = '';
  function updateQrImage(dataUrl) {
    if (!dataUrl || dataUrl === lastQrUrl) return;
    lastQrUrl = dataUrl;
    const img = new Image();
    img.onload = () => {
      qrCtx.fillStyle = '#ffffff';
      qrCtx.fillRect(0, 0, 256, 256);
      qrCtx.drawImage(img, 24, 18, 208, 208);
      qrCtx.fillStyle = '#11161d';
      qrCtx.font = 'bold 16px Consolas, monospace';
      qrCtx.textAlign = 'center';
      qrCtx.fillText('60L RECIPE QR', 128, 244);
      qrTexture.needsUpdate = true;
    };
    img.src = dataUrl;
  }

  return { group, rimMat, qrSticker, fillMesh, fillMat, swirlRing, updateQrImage };
}

export function buildQueueBuffers(scene, mats) {
  const infeedSlots = [];
  const outfeedSlots = [];

  const createMiniBarrel = (isFilled) => {
    const g = new THREE.Group();
    const shell = new THREE.Mesh(
      new THREE.CylinderGeometry(0.36, 0.34, 0.96, 20),
      new THREE.MeshPhysicalMaterial({
        color: 0xeaf0f6,
        roughness: 0.28,
        transmission: 0.38,
        transparent: true,
        opacity: 0.74,
      })
    );
    shell.position.y = 0.48;
    shell.castShadow = true;

    const rimMat = new THREE.MeshStandardMaterial({ color: 0x1e5388, roughness: 0.38 });
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.024, 10, 24), rimMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.95;

    const qrTag = new THREE.Mesh(
      new THREE.PlaneGeometry(0.24, 0.24),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    qrTag.position.set(0, 0.56, 0.365);
    const qrMark = new THREE.Mesh(
      new THREE.PlaneGeometry(0.18, 0.18),
      new THREE.MeshBasicMaterial({ color: 0x11161d })
    );
    qrMark.position.z = 0.004;
    qrTag.add(qrMark);

    const fillMat = new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.3 });
    const fill = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.31, 0.8, 18), fillMat);
    fill.position.y = 0.43;
    fill.visible = isFilled;

    g.add(shell, rim, qrTag, fill);
    g.visible = false;
    return { group: g, rimMat, fillMat };
  };

  const infeedPallet = new THREE.Mesh(
    new THREE.BoxGeometry(2.1, 0.14, 1.9),
    new THREE.MeshStandardMaterial({ color: 0x8f6b43, roughness: 0.85 })
  );
  infeedPallet.position.set(-9.4, 0.07, 1.25);
  infeedPallet.receiveShadow = true;
  scene.add(infeedPallet);

  const infeedCoords = [
    [-8.85, 0.14, 0.85],
    [-9.8, 0.14, 0.85],
    [-8.85, 0.14, 1.65],
    [-9.8, 0.14, 1.65],
  ];
  infeedCoords.forEach(([x, y, z]) => {
    const slot = createMiniBarrel(false);
    slot.group.position.set(x, y, z);
    scene.add(slot.group);
    infeedSlots.push(slot);
  });

  const outfeedPallet = new THREE.Mesh(
    new THREE.BoxGeometry(2.1, 0.14, 1.9),
    new THREE.MeshStandardMaterial({ color: 0x8f6b43, roughness: 0.85 })
  );
  outfeedPallet.position.set(10.1, 0.07, 1.25);
  outfeedPallet.receiveShadow = true;
  scene.add(outfeedPallet);

  const outfeedCoords = [
    [9.65, 0.14, 0.85],
    [10.55, 0.14, 0.85],
    [9.65, 0.14, 1.65],
    [10.55, 0.14, 1.65],
  ];
  outfeedCoords.forEach(([x, y, z]) => {
    const slot = createMiniBarrel(true);
    slot.group.position.set(x, y, z);
    scene.add(slot.group);
    outfeedSlots.push(slot);
  });

  return { infeedSlots, outfeedSlots };
}
