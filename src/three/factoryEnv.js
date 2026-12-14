import * as THREE from 'three';

const SCENE_SKY = { sky: 0xc4cfdc, ground: 0x9a948a, intensity: 1.18 };

export function createFactoryEnvMap() {
  const W = 256;
  const H = 128;
  const sky = new THREE.Color(SCENE_SKY.sky).multiplyScalar(0.95);
  const ground = new THREE.Color(SCENE_SKY.ground);
  const patchSky = new THREE.Color(0xffffff);
  const data = new Float32Array(W * H * 4);
  const fixtures = [];

  for (const elev of [42, 68]) {
    for (let k = 0; k < 8; k++) {
      const az = ((k + 0.5) / 8) * Math.PI * 2;
      const e = (elev * Math.PI) / 180;
      fixtures.push({ x: Math.cos(e) * Math.cos(az), y: Math.sin(e), z: Math.cos(e) * Math.sin(az) });
    }
  }

  const cosR = Math.cos((6 * Math.PI) / 180);
  for (let row = 0; row < H; row++) {
    const lat = ((row + 0.5) / H - 0.5) * Math.PI;
    const y = Math.sin(lat);
    const skyMix = Math.min(1, Math.max(0, 0.5 + y / 0.08));
    for (let col = 0; col < W; col++) {
      const lon = ((col + 0.5) / W) * Math.PI * 2;
      const dx = Math.cos(lat) * Math.cos(lon);
      const dz = Math.cos(lat) * Math.sin(lon);
      let r = ground.r + (sky.r - ground.r) * skyMix;
      let g = ground.g + (sky.g - ground.g) * skyMix;
      let b = ground.b + (sky.b - ground.b) * skyMix;
      for (const f of fixtures) {
        const c = dx * f.x + y * f.y + dz * f.z;
        if (c <= cosR) continue;
        const t = (c - cosR) / (1 - cosR);
        const w = 2.6 * t * t;
        r += patchSky.r * w;
        g += patchSky.g * w;
        b += patchSky.b * w;
      }
      const i = (row * W + col) * 4;
      data[i] = r;
      data[i + 1] = g;
      data[i + 2] = b;
      data[i + 3] = 1;
    }
  }

  const tex = new THREE.DataTexture(data, W, H, THREE.RGBAFormat, THREE.FloatType);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.LinearSRGBColorSpace;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

export function createHazardStripeTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#d9a414';
  ctx.fillRect(0, 0, 256, 64);
  ctx.fillStyle = '#1d2024';
  for (let x = -64; x < 320; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 22, 0);
    ctx.lineTo(x - 10, 64);
    ctx.lineTo(x - 32, 64);
    ctx.closePath();
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export function createMeshFenceTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 128, 128);
  ctx.strokeStyle = '#14171c';
  ctx.lineWidth = 4;
  for (let i = 0; i <= 128; i += 16) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 128);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(128, i);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export function createFactoryLights(scene) {
  const hemi = new THREE.HemisphereLight(SCENE_SKY.sky, SCENE_SKY.ground, SCENE_SKY.intensity);
  scene.add(hemi);

  const key = new THREE.DirectionalLight(0xfff3e0, 2.05);
  key.position.set(-7.5, 18.5, 9.5);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  const cam = key.shadow.camera;
  cam.left = -16;
  cam.right = 16;
  cam.top = 12;
  cam.bottom = -12;
  cam.near = 1;
  cam.far = 48;
  key.shadow.bias = -0.0005;
  key.shadow.normalBias = 0.025;
  key.shadow.radius = 4;
  scene.add(key);

  const fill = new THREE.DirectionalLight(0xdde6f2, 0.95);
  fill.position.set(11, 13, -10);
  scene.add(fill);

  return { hemi, key, fill };
}

export function buildFactoryHall(scene, renderer, mats) {
  const loader = new THREE.TextureLoader();
  const maxAniso = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);

  const floorTex = loader.load('/oip-textures/floor-concrete.webp');
  floorTex.colorSpace = THREE.SRGBColorSpace;
  floorTex.wrapS = THREE.RepeatWrapping;
  floorTex.wrapT = THREE.RepeatWrapping;
  floorTex.repeat.set(14, 9);
  floorTex.anisotropy = maxAniso;

  const wallTex = loader.load('/oip-textures/wall-panel.webp');
  wallTex.colorSpace = THREE.SRGBColorSpace;
  wallTex.wrapS = THREE.RepeatWrapping;
  wallTex.wrapT = THREE.RepeatWrapping;
  wallTex.repeat.set(9, 2);

  const floorMat = new THREE.MeshStandardMaterial({
    map: floorTex,
    color: 0xd0d4d8,
    roughness: 0.88,
    metalness: 0.04,
  });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(46, 30), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  const hazardTex = createHazardStripeTexture();
  hazardTex.repeat.set(14, 1);
  const hazardMat = new THREE.MeshStandardMaterial({ map: hazardTex, roughness: 0.72 });
  const frontStrip = new THREE.Mesh(new THREE.PlaneGeometry(21.6, 0.24), hazardMat);
  frontStrip.rotation.x = -Math.PI / 2;
  frontStrip.position.set(0.6, 0.006, 2.35);
  frontStrip.receiveShadow = true;
  scene.add(frontStrip);

  const backStrip = frontStrip.clone();
  backStrip.position.z = -2.45;
  scene.add(backStrip);

  const sideHazardTex = createHazardStripeTexture();
  sideHazardTex.repeat.set(3.2, 1);
  const sideHazardMat = new THREE.MeshStandardMaterial({ map: sideHazardTex, roughness: 0.72 });
  [-10.2, 11.4].forEach((sx) => {
    const s = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 0.24), sideHazardMat);
    s.rotation.x = -Math.PI / 2;
    s.rotation.z = Math.PI / 2;
    s.position.set(sx, 0.006, -0.05);
    s.receiveShadow = true;
    scene.add(s);
  });

  const walkwayMat = new THREE.MeshStandardMaterial({ color: 0x3b4754, roughness: 0.85 });
  const walkway = new THREE.Mesh(new THREE.PlaneGeometry(23, 1.55), walkwayMat);
  walkway.rotation.x = -Math.PI / 2;
  walkway.position.set(0.6, 0.004, 3.35);
  walkway.receiveShadow = true;
  scene.add(walkway);

  const wallMat = new THREE.MeshStandardMaterial({ map: wallTex, color: 0xc5ccd4, roughness: 0.76 });
  const backWall = new THREE.Mesh(new THREE.PlaneGeometry(46, 9.5), wallMat);
  backWall.position.set(0, 4.75, -9.5);
  backWall.receiveShadow = true;
  scene.add(backWall);

  const leftWall = new THREE.Mesh(new THREE.PlaneGeometry(30, 9.5), wallMat);
  leftWall.rotation.y = Math.PI / 2;
  leftWall.position.set(-19, 4.75, 2);
  scene.add(leftWall);

  const rightWall = new THREE.Mesh(new THREE.PlaneGeometry(30, 9.5), wallMat);
  rightWall.rotation.y = -Math.PI / 2;
  rightWall.position.set(20, 4.75, 2);
  scene.add(rightWall);

  const dadoMat = new THREE.MeshStandardMaterial({ color: 0x454f5b, roughness: 0.8 });
  const backDado = new THREE.Mesh(new THREE.BoxGeometry(46, 1.35, 0.14), dadoMat);
  backDado.position.set(0, 0.675, -9.42);
  scene.add(backDado);

  for (let x = -15; x <= 16; x += 6.2) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.32, 9.2, 0.36), mats.structuralBlue);
    col.position.set(x, 4.6, -9.2);
    col.castShadow = true;
    scene.add(col);

    const truss = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.35, 19), mats.darkIron);
    truss.position.set(x, 8.6, 0);
    scene.add(truss);

    const lampHousing = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.12, 0.45), mats.darkIron);
    lampHousing.position.set(x, 8.35, -0.5);
    const lampGlow = new THREE.Mesh(
      new THREE.PlaneGeometry(0.85, 0.36),
      new THREE.MeshBasicMaterial({ color: 0xfff8eb })
    );
    lampGlow.rotation.x = Math.PI / 2;
    lampGlow.position.set(x, 8.28, -0.5);
    scene.add(lampHousing, lampGlow);
  }

  buildBackgroundRacks(scene, mats);
  buildSafetyFence(scene, mats);
}

function buildBackgroundRacks(scene, mats) {
  const orangeBeamMat = new THREE.MeshStandardMaterial({ color: 0xd96b1f, roughness: 0.45, metalness: 0.2 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x9c7649, roughness: 0.85 });
  const spareDrumMat = new THREE.MeshStandardMaterial({ color: 0x1e4e79, roughness: 0.38, metalness: 0.15 });

  [-11.5, -5.0, 2.5, 9.2].forEach((rx) => {
    const rack = new THREE.Group();
    [-1.4, 1.4].forEach((ux) => {
      [-0.5, 0.5].forEach((uz) => {
        const upright = new THREE.Mesh(new THREE.BoxGeometry(0.1, 4.4, 0.1), mats.structuralBlue);
        upright.position.set(ux, 2.2, uz);
        upright.castShadow = true;
        rack.add(upright);
      });
    });

    [1.35, 2.75, 4.1].forEach((ly) => {
      [-0.5, 0.5].forEach((bz) => {
        const beam = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.11, 0.08), orangeBeamMat);
        beam.position.set(0, ly, bz);
        rack.add(beam);
      });

      if (ly < 3.5) {
        [-0.68, 0.68].forEach((px) => {
          const pallet = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.13, 0.96), woodMat);
          pallet.position.set(px, ly + 0.12, 0);
          pallet.castShadow = true;
          rack.add(pallet);
          [-0.26, 0.26].forEach((dx) => {
            const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.72, 14), spareDrumMat);
            drum.position.set(px + dx, ly + 0.54, 0);
            drum.castShadow = true;
            rack.add(drum);
          });
        });
      }
    });

    rack.position.set(rx, 0, -6.8);
    scene.add(rack);
  });
}

function buildSafetyFence(scene, mats) {
  const meshTex = createMeshFenceTexture();
  meshTex.repeat.set(5, 3);
  const meshMat = new THREE.MeshStandardMaterial({
    map: meshTex,
    transparent: true,
    alphaTest: 0.25,
    side: THREE.DoubleSide,
    roughness: 0.6,
  });

  const fenceSegments = [
    { x1: -9.8, z1: -2.35, x2: 11.0, z2: -2.35 },
    { x1: 11.0, z1: -2.35, x2: 11.0, z2: 0.55 },
  ];

  fenceSegments.forEach(({ x1, z1, x2, z2 }) => {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    const panels = Math.max(1, Math.round(len / 2.2));
    const angle = Math.atan2(dz, dx);

    for (let i = 0; i <= panels; i++) {
      const t = i / panels;
      const px = x1 + dx * t;
      const pz = z1 + dz * t;
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.75, 0.08), mats.safetyYellow);
      post.position.set(px, 0.875, pz);
      post.castShadow = true;
      scene.add(post);

      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.03, 0.18), mats.darkIron);
      foot.position.set(px, 0.015, pz);
      scene.add(foot);
    }

    const screen = new THREE.Mesh(new THREE.PlaneGeometry(len, 1.55), meshMat);
    screen.position.set((x1 + x2) / 2, 0.9, (z1 + z2) / 2);
    screen.rotation.y = -angle;
    scene.add(screen);

    const topRail = new THREE.Mesh(new THREE.BoxGeometry(len, 0.05, 0.05), mats.darkIron);
    topRail.position.set((x1 + x2) / 2, 1.7, (z1 + z2) / 2);
    topRail.rotation.y = -angle;
    scene.add(topRail);
  });
}
