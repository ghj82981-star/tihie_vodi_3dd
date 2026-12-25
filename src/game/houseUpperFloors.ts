import * as THREE from 'three';
import { HouseState } from './types';

export interface UpperFloorsRig {
  floorGroups: THREE.Group[]; // [floor6, floor7, floor8, floor9, floor10]
  sync: (house: HouseState) => void;
  update: (activeFloor: number, elapsed: number, dt: number) => void;
  triggerHammerStrike: () => void;
  triggerFireworks: () => void;
  triggerSonarPing: () => void;
}

interface UpperBuildContext {
  makeRoomShell: (
    floorMatOrColor: THREE.Material | number,
    wallTrimColor: number,
    rugTex: THREE.CanvasTexture | null,
    title: string,
    panoramic?: boolean,
  ) => THREE.Group;
  marbleMat: THREE.MeshStandardMaterial;
  brassMat: THREE.MeshStandardMaterial;
  walnutMat: THREE.MeshStandardMaterial;
  ironMat: THREE.MeshStandardMaterial;
  rugTex: THREE.CanvasTexture | null;
  houseHalfD: number;
}

function makeTiledFloorMat(
  hexA: string,
  hexB: string,
  grout: string,
  repeatX: number,
  repeatY: number,
  roughness = 0.55,
  metalness = 0.08,
): THREE.MeshStandardMaterial {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = grout;
  ctx.fillRect(0, 0, 256, 256);
  const cells = 4;
  const step = 256 / cells;
  for (let y = 0; y < cells; y++) {
    for (let x = 0; x < cells; x++) {
      ctx.fillStyle = (x + y) % 2 === 0 ? hexA : hexB;
      ctx.fillRect(x * step + 3, y * step + 3, step - 6, step - 6);
      // Subtle surface grain / sheen
      ctx.fillStyle = 'rgba(255,255,255,0.04)';
      for (let g = 0; g < 16; g++) {
        const gx = x * step + 6 + ((g * 19 + x * 13) % (step - 14));
        const gy = y * step + 6 + ((g * 23 + y * 17) % (step - 14));
        ctx.fillRect(gx, gy, 3 + (g % 5), 2);
      }
      ctx.fillStyle = 'rgba(0,0,0,0.06)';
      ctx.fillRect(x * step + 3, y * step + step - 8, step - 6, 4);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial({ map: tex, roughness, metalness });
}

function makeBrickMat(): THREE.MeshStandardMaterial {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#3a2c24';
  ctx.fillRect(0, 0, 256, 256);
  const rows = 8;
  const bh = 256 / rows;
  const bw = 64;
  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * (bw / 2);
    for (let x = -bw; x < 256 + bw; x += bw) {
      const shade = (Math.abs(x * 7 + r * 31) % 3) * 14;
      ctx.fillStyle = `rgb(${112 + shade}, ${54 + Math.floor(shade * 0.5)}, ${38 + Math.floor(shade * 0.4)})`;
      ctx.fillRect(x + off + 3, r * bh + 3, bw - 6, bh - 6);
      ctx.fillStyle = 'rgba(255,210,180,0.08)';
      ctx.fillRect(x + off + 4, r * bh + 4, bw - 8, 5);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.92, bumpMap: tex, bumpScale: 0.04 });
}

function makeSonarCanvas(): { tex: THREE.CanvasTexture; ctx: CanvasRenderingContext2D } {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#032421';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = 'rgba(72, 255, 175, 0.35)';
  ctx.lineWidth = 2;
  for (const r of [34, 68, 102, 122]) {
    ctx.beginPath();
    ctx.arc(128, 128, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(128, 6); ctx.lineTo(128, 250);
  ctx.moveTo(6, 128); ctx.lineTo(250, 128);
  ctx.stroke();
  for (const [bx, by, br] of [[78, 92, 5], [166, 72, 4], [182, 162, 6], [94, 178, 4]]) {
    ctx.fillStyle = '#6bffb8';
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return { tex, ctx };
}

function makeHelipadMat(): THREE.MeshBasicMaterial {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#1e2228';
  ctx.beginPath();
  ctx.arc(256, 256, 250, 0, Math.PI * 2);
  ctx.fill();
  // Asphalt grain
  ctx.fillStyle = 'rgba(255,255,255,0.035)';
  for (let i = 0; i < 650; i++) {
    ctx.fillRect((i * 97) % 512, (i * 53) % 512, 3, 3);
  }
  // Yellow landing circle + crisp H
  ctx.strokeStyle = '#ffdf4d';
  ctx.lineWidth = 22;
  ctx.beginPath();
  ctx.arc(256, 256, 198, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ffdf4d';
  ctx.fillRect(166, 142, 42, 228);
  ctx.fillRect(304, 142, 42, 228);
  ctx.fillRect(198, 232, 116, 48);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshBasicMaterial({ map: tex, transparent: true });
}

/**
 * Builds Floors 6–10 with rich procedural PBR textures, real panoramic glass openings,
 * and working animated equipment on EVERY upgrade! Tuned for 60 FPS on Samsung A32.
 */
export function buildUpperHouseFloors(ctx: UpperBuildContext): UpperFloorsRig {
  const { makeRoomShell, marbleMat, brassMat, walnutMat, ironMat, rugTex, houseHalfD } = ctx;
  const brickMat = makeBrickMat();
  const darkWoodMat = new THREE.MeshStandardMaterial({ color: 0x3b2416, roughness: 0.72 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x7c8691, roughness: 0.28, metalness: 0.88 });
  const copperMat = new THREE.MeshStandardMaterial({ color: 0xc97442, roughness: 0.26, metalness: 0.86 });

  // =========================================================================
  // FLOOR 6: TROPHY HALL (rich mahogany-gold tile, fluted pedestals, spotlights)
  // =========================================================================
  const floor6Mat = makeTiledFloorMat('#4f3826', '#3e2b1d', '#9c7838', 5, 4, 0.42, 0.14);
  const floor6Group = makeRoomShell(floor6Mat, 0xd9a84e, rugTex, '6 ЭТАЖ · ТРОФЕЙНЫЙ ЗАЛ', true);

  const f6Pedestals = new THREE.Group();
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xffcf54,
    roughness: 0.2,
    metalness: 0.88,
    emissive: 0x452b00,
    emissiveIntensity: 0.35,
  });
  const glowRingMat = new THREE.MeshBasicMaterial({ color: 0xffe68a, transparent: true, opacity: 0.72, side: THREE.DoubleSide });
  const pedX = [-3.6, 0, 3.6];
  for (const x of pedX) {
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.22, 1.75), marbleMat);
    base.position.set(x, 0.11, -3.5);
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.66, 1.18, 12), marbleMat);
    col.position.set(x, 0.78, -3.5);
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.68, 0.16, 12), brassMat);
    collar.position.set(x, 1.42, -3.5);
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.72, 0.9, 18), glowRingMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(x, 1.52, -3.5);
    f6Pedestals.add(base, col, collar, ring);
  }
  floor6Group.add(f6Pedestals);

  const f6GoldenFish = new THREE.Group();
  const trophyFishGroups: THREE.Group[] = [];
  for (let i = 0; i < 3; i++) {
    const fg = new THREE.Group();
    fg.position.set(pedX[i], 2.18, -3.5);
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 0.62, 6), brassMat);
    rod.position.y = -0.36;
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.38, 12, 10), goldMat);
    body.scale.set(1.68, 0.72, 0.42);
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.54, 6), goldMat);
    tail.rotation.z = -Math.PI / 2;
    tail.position.x = -0.74;
    const dorsal = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.36, 4), goldMat);
    dorsal.position.set(-0.08, 0.34, 0);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.055, 6, 6), new THREE.MeshBasicMaterial({ color: 0x1a120a }));
    eye.position.set(0.42, 0.08, 0.16);
    const eye2 = eye.clone(); eye2.position.z = -0.16;
    fg.add(rod, body, tail, dorsal, eye, eye2);
    f6GoldenFish.add(fg);
    trophyFishGroups.push(fg);
  }
  floor6Group.add(f6GoldenFish);

  const f6Gems = new THREE.Group();
  const gemMeshes: THREE.Mesh[] = [];
  const gemColors = [0x4cf2ff, 0xffaa33, 0xb875ff, 0x52ff9b];
  for (let i = 0; i < 4; i++) {
    const gx = -4.5 + i * 3.0;
    const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.44, 1.15, 10), darkWoodMat);
    stand.position.set(gx, 0.58, 1.9);
    const trim = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.08, 10), brassMat);
    trim.position.set(gx, 1.18, 1.9);
    const gm = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.34, 0),
      new THREE.MeshStandardMaterial({
        color: gemColors[i],
        emissive: gemColors[i],
        emissiveIntensity: 0.65,
        roughness: 0.12,
        metalness: 0.3,
      }),
    );
    gm.position.set(gx, 1.85, 1.9);
    const cloche = new THREE.Mesh(
      new THREE.CylinderGeometry(0.4, 0.4, 0.85, 12, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xdff8ff, transparent: true, opacity: 0.14, depthWrite: false, side: THREE.DoubleSide }),
    );
    cloche.position.set(gx, 1.65, 1.9);
    f6Gems.add(stand, trim, gm, cloche);
    gemMeshes.push(gm);
  }
  floor6Group.add(f6Gems);

  const f6PhotoWall = new THREE.Group();
  for (let i = 0; i < 4; i++) {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.35, 0.14), brassMat);
    frame.position.set(-4.8 + i * 3.2, 2.2, -houseHalfD + 0.25);
    const plaque = new THREE.Mesh(
      new THREE.PlaneGeometry(1.82, 1.08),
      new THREE.MeshStandardMaterial({ color: [0x264866, 0x2e4c3a, 0x4a2f46, 0x4a3820][i], emissive: 0x101822, emissiveIntensity: 0.45 }),
    );
    plaque.position.set(-4.8 + i * 3.2, 2.2, -houseHalfD + 0.33);
    f6PhotoWall.add(frame, plaque);
  }
  floor6Group.add(f6PhotoWall);

  const f6Spotlights = new THREE.Group();
  const spotBeams: THREE.Mesh[] = [];
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xffe89e,
    transparent: true,
    opacity: 0.13,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  for (const sx of [-3.6, 0, 3.6]) {
    const beam = new THREE.Mesh(new THREE.ConeGeometry(1.25, 3.1, 12, 1, true), beamMat);
    beam.position.set(sx, 2.65, -3.5);
    f6Spotlights.add(beam);
    spotBeams.push(beam);
  }
  floor6Group.add(f6Spotlights);

  const f6Rope = new THREE.Group();
  const ropeMat = new THREE.MeshStandardMaterial({ color: 0xa11b2a, roughness: 0.78 });
  for (const rx of [-5.2, -1.7, 1.7, 5.2]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.08, 0.92, 8), brassMat);
    post.position.set(rx, 0.46, -1.55);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), brassMat);
    ball.position.set(rx, 0.96, -1.55);
    f6Rope.add(post, ball);
  }
  const ropeBar = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 10.4, 6), ropeMat);
  ropeBar.rotation.z = Math.PI / 2;
  ropeBar.position.set(0, 0.8, -1.55);
  f6Rope.add(ropeBar);
  floor6Group.add(f6Rope);

  // =========================================================================
  // FLOOR 7: FORGE & STONEWORKS (masonry brick furnace, A-frame hammer, saw, barrel)
  // =========================================================================
  const floor7Mat = makeTiledFloorMat('#3b3736', '#2e2a29', '#1c1918', 6, 5, 0.82, 0.12);
  const floor7Group = makeRoomShell(floor7Mat, 0xff8248, null, '7 ЭТАЖ · КУЗНЯ И КАМНЕРЕЗНЯ', true);

  // Textured Brick Masonry Forge + tapering hood + glowing coal bed + animated sparks
  const f7Furnace = new THREE.Group();
  const forgeBody = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.85, 1.85), brickMat);
  forgeBody.position.set(-4.4, 0.92, -5.0);
  const forgeHood = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 1.7, 1.85, 4), ironMat);
  forgeHood.rotation.y = Math.PI / 4;
  forgeHood.position.set(-4.4, 2.75, -5.0);
  const forgeLedge = new THREE.Mesh(new THREE.BoxGeometry(3.65, 0.18, 2.1), marbleMat);
  forgeLedge.position.set(-4.4, 0.88, -4.92);
  const forgeHole = new THREE.Mesh(new THREE.BoxGeometry(1.72, 1.0, 0.25), new THREE.MeshBasicMaterial({ color: 0x1a0602 }));
  forgeHole.position.set(-4.4, 1.25, -4.1);
  const coalBed = new THREE.Mesh(
    new THREE.BoxGeometry(1.55, 0.18, 0.72),
    new THREE.MeshStandardMaterial({ color: 0xff4500, emissive: 0xff3b00, emissiveIntensity: 1.6, roughness: 0.9 }),
  );
  coalBed.position.set(-4.4, 0.98, -4.25);
  f7Furnace.add(forgeBody, forgeHood, forgeLedge, forgeHole, coalBed);

  const forgeFlames: THREE.Mesh[] = [];
  const fColors = [0xff5c00, 0xff9d00, 0xffe066, 0xff7000];
  for (let i = 0; i < 4; i++) {
    const fl = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.72, 6), new THREE.MeshBasicMaterial({ color: fColors[i] }));
    fl.position.set(-4.92 + i * 0.35, 1.28, -4.18);
    f7Furnace.add(fl);
    forgeFlames.push(fl);
  }
  floor7Group.add(f7Furnace);

  // Heavy Hydraulic A-Frame Power Hammer + Anvil + Glowing Ingot + Forged Spark Burst!
  const f7Hammer = new THREE.Group();
  const hPed = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.24, 1.5), ironMat);
  hPed.position.set(0.2, 0.12, -4.0);
  const anvilStand = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.56, 0.72, 8), darkWoodMat);
  anvilStand.position.set(0.2, 0.52, -4.0);
  const anvilTop = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.32, 0.56), steelMat);
  anvilTop.position.set(0.2, 0.98, -4.0);
  const anvilHorn = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.45, 6), steelMat);
  anvilHorn.rotation.z = Math.PI / 2;
  anvilHorn.position.set(-0.56, 1.0, -4.0);
  const frameL = new THREE.Mesh(new THREE.BoxGeometry(0.2, 2.2, 0.24), ironMat);
  frameL.position.set(1.18, 1.22, -4.35);
  const frameR = frameL.clone(); frameR.position.z = -3.65;
  const frameTop = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.24, 0.98), ironMat);
  frameTop.position.set(0.48, 2.22, -4.0);
  const hotIngot = new THREE.Mesh(
    new THREE.BoxGeometry(0.68, 0.14, 0.28),
    new THREE.MeshStandardMaterial({ color: 0xff9b38, emissive: 0xff4500, emissiveIntensity: 1.8, roughness: 0.3 }),
  );
  hotIngot.position.set(0.2, 1.2, -4.0);
  const hammerPivot = new THREE.Group();
  hammerPivot.position.set(1.15, 1.48, -4.0);
  const hArm = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.16, 0.2), ironMat);
  hArm.position.set(-0.6, 0, 0);
  const hHead = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.58, 0.48), steelMat);
  hHead.position.set(-0.98, -0.04, 0);
  const hBrass = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.48, 8), brassMat);
  hBrass.position.set(-0.55, 0.24, 0);
  hammerPivot.add(hArm, hHead, hBrass);

  // Flying orange hammer spark particles!
  const forgeSparks: THREE.Mesh[] = [];
  const sparkMat = new THREE.MeshBasicMaterial({ color: 0xffd066 });
  for (let i = 0; i < 12; i++) {
    const sp = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.06), sparkMat);
    sp.visible = false;
    f7Hammer.add(sp);
    forgeSparks.push(sp);
  }
  f7Hammer.add(hPed, anvilStand, anvilTop, anvilHorn, frameL, frameR, frameTop, hotIngot, hammerPivot);
  floor7Group.add(f7Hammer);

  // Industrial Diamond Gem-Cutter Table with Steel Guard & Spinning Toothed Blade
  const f7Cutter = new THREE.Group();
  const cTop = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.16, 1.45), steelMat);
  cTop.position.set(4.6, 0.94, -4.0);
  for (const [lx, lz] of [[-1.15, -0.58], [1.15, -0.58], [-1.15, 0.58], [1.15, 0.58]]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.92, 0.14), ironMat);
    leg.position.set(4.6 + lx, 0.46, -4.0 + lz);
    f7Cutter.add(leg);
  }
  const sawBlade = new THREE.Mesh(
    new THREE.CylinderGeometry(0.56, 0.56, 0.06, 20),
    new THREE.MeshStandardMaterial({ color: 0xd9f2ff, roughness: 0.16, metalness: 0.95, emissive: 0x1e5c7a, emissiveIntensity: 0.35 }),
  );
  sawBlade.rotation.x = Math.PI / 2;
  sawBlade.position.set(4.6, 1.24, -4.0);
  const bladeGuard = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.08, 6, 12, Math.PI), copperMat);
  bladeGuard.position.set(4.6, 1.24, -4.0);
  const cutGem = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.24, 0),
    new THREE.MeshStandardMaterial({ color: 0x4cf2ff, emissive: 0x1a9cb8, emissiveIntensity: 0.7, roughness: 0.1 }),
  );
  cutGem.position.set(3.85, 1.18, -4.0);
  f7Cutter.add(cTop, sawBlade, bladeGuard, cutGem);
  floor7Group.add(f7Cutter);

  // Oak-Barrel Quench Tank with Iron Hoops & Subtle Wispy Steam Rings
  const f7Tank = new THREE.Group();
  const tankBody = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.84, 0.98, 16), darkWoodMat);
  tankBody.position.set(-4.2, 0.49, 2.2);
  for (const hy of [0.22, 0.52, 0.82]) {
    const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.89 + hy * 0.04, 0.04, 6, 18), ironMat);
    hoop.rotation.x = Math.PI / 2;
    hoop.position.set(-4.2, hy, 2.2);
    f7Tank.add(hoop);
  }
  const tankWater = new THREE.Mesh(
    new THREE.CircleGeometry(0.82, 16),
    new THREE.MeshStandardMaterial({ color: 0x2caac9, emissive: 0x093c4f, emissiveIntensity: 0.4, roughness: 0.12 }),
  );
  tankWater.rotation.x = -Math.PI / 2;
  tankWater.position.set(-4.2, 0.98, 2.2);
  f7Tank.add(tankBody, tankWater);
  const steamMat = new THREE.MeshBasicMaterial({ color: 0xe6f6ff, transparent: true, opacity: 0.18, depthWrite: false, side: THREE.DoubleSide });
  const steamPuffs: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) {
    const sp = new THREE.Mesh(new THREE.RingGeometry(0.18, 0.34, 12), steamMat);
    sp.rotation.x = -Math.PI / 2;
    sp.position.set(-4.2, 1.15 + i * 0.35, 2.2);
    f7Tank.add(sp);
    steamPuffs.push(sp);
  }
  floor7Group.add(f7Tank);

  // Multi-tier Timber Shelf holding Copper/Gold Ingots & Glowing Crystals
  const f7Shelf = new THREE.Group();
  for (const sx of [2.5, 5.9]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.25, 0.72), darkWoodMat);
    post.position.set(sx, 1.12, 2.4);
    f7Shelf.add(post);
  }
  for (const sy of [0.55, 1.25, 1.95]) {
    const plank = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.08, 0.7), walnutMat);
    plank.position.set(4.2, sy, 2.4);
    f7Shelf.add(plank);
    for (let i = 0; i < 4; i++) {
      const mat = sy === 1.95
        ? new THREE.MeshStandardMaterial({ color: [0x4cf2ff, 0xffaa33, 0xb875ff, 0x52ff9b][i], emissive: [0x1b6673, 0x663d00, 0x432066, 0x165e32][i], emissiveIntensity: 0.55 })
        : i % 2 === 0 ? copperMat : brassMat;
      const item = new THREE.Mesh(
        sy === 1.95 ? new THREE.OctahedronGeometry(0.2, 0) : new THREE.BoxGeometry(0.55, 0.16, 0.28),
        mat,
      );
      item.position.set(3.05 + i * 0.76, sy + (sy === 1.95 ? 0.22 : 0.12), 2.4);
      f7Shelf.add(item);
    }
  }
  floor7Group.add(f7Shelf);

  // Blacksmith Tool Rack on solid timber backing board
  const f7Tools = new THREE.Group();
  const rackBoard = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.1, 0.12), darkWoodMat);
  rackBoard.position.set(-0.2, 0.85, 5.4);
  f7Tools.add(rackBoard);
  for (let i = 0; i < 4; i++) {
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.9, 6), walnutMat);
    handle.position.set(-1.3 + i * 0.72, 0.88, 5.3);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.16, 0.14), steelMat);
    head.position.set(-1.3 + i * 0.72, 1.32, 5.3);
    f7Tools.add(handle, head);
  }
  floor7Group.add(f7Tools);

  // =========================================================================
  // FLOOR 8: GREENHOUSE & WATERFALL (mossy stone floor, real scrolling water)
  // =========================================================================
  const floor8Mat = makeTiledFloorMat('#496350', '#3d5243', '#27362b', 6, 5, 0.78, 0.05);
  const floor8Group = makeRoomShell(floor8Mat, 0x5ce6a0, null, '8 ЭТАЖ · ОРАНЖЕРЕЯ И ВОДОПАД', true);

  const wfCanvas = document.createElement('canvas');
  wfCanvas.width = 128;
  wfCanvas.height = 128;
  const wCtx = wfCanvas.getContext('2d')!;
  const wGrad = wCtx.createLinearGradient(0, 0, 0, 128);
  wGrad.addColorStop(0, '#32a8db');
  wGrad.addColorStop(0.5, '#86ecff');
  wGrad.addColorStop(1, '#1e82b5');
  wCtx.fillStyle = wGrad;
  wCtx.fillRect(0, 0, 128, 128);
  wCtx.fillStyle = 'rgba(255,255,255,0.52)';
  for (let i = 0; i < 28; i++) {
    wCtx.fillRect((i * 19) % 128, (i * 29) % 128, 7, 30);
  }
  const wfTex = new THREE.CanvasTexture(wfCanvas);
  wfTex.wrapS = THREE.RepeatWrapping;
  wfTex.wrapT = THREE.RepeatWrapping;
  wfTex.colorSpace = THREE.SRGBColorSpace;

  const f8Waterfall = new THREE.Group();
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x58635e, roughness: 0.92, flatShading: true });
  for (let i = 0; i < 5; i++) {
    const cr = new THREE.Mesh(new THREE.DodecahedronGeometry(0.95 + (i % 2) * 0.35, 0), rockMat);
    cr.scale.set(1.2, 1.9, 0.85);
    cr.position.set(-2.2 + i * 1.1, 1.45, -5.65);
    f8Waterfall.add(cr);
  }
  const wfSheet = new THREE.Mesh(
    new THREE.PlaneGeometry(3.4, 2.95),
    new THREE.MeshBasicMaterial({ map: wfTex, transparent: true, opacity: 0.86 }),
  );
  wfSheet.position.set(0, 1.55, -5.0);
  const wfRim = new THREE.Mesh(new THREE.TorusGeometry(3.05, 0.24, 7, 20), rockMat);
  wfRim.rotation.x = Math.PI / 2;
  wfRim.position.set(0, 0.24, -3.5);
  const wfPool = new THREE.Mesh(
    new THREE.CircleGeometry(2.95, 20),
    new THREE.MeshStandardMaterial({ color: 0x26b8db, emissive: 0x0b5266, emissiveIntensity: 0.42, roughness: 0.12 }),
  );
  wfPool.rotation.x = -Math.PI / 2;
  wfPool.position.set(0, 0.26, -3.5);
  f8Waterfall.add(wfSheet, wfRim, wfPool);
  floor8Group.add(f8Waterfall);

  const f8Palms = new THREE.Group();
  const palmCrowns: THREE.Group[] = [];
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6e4f33, roughness: 0.92 });
  const potMat = new THREE.MeshStandardMaterial({ color: 0xa65a38, roughness: 0.85 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x3ba85c, roughness: 0.7, side: THREE.DoubleSide });
  for (const [px, pz] of [[-5.2, -3.4], [5.2, -3.4], [-5.2, 2.8], [5.2, 2.8]]) {
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.34, 0.56, 10), potMat);
    pot.position.set(px, 0.28, pz);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.2, 2.05, 7), trunkMat);
    trunk.position.set(px, 1.48, pz);
    const crown = new THREE.Group();
    crown.position.set(px, 2.48, pz);
    for (let j = 0; j < 7; j++) {
      const a = (j / 7) * Math.PI * 2;
      const frond = new THREE.Mesh(new THREE.ConeGeometry(0.28, 1.65, 4), leafMat);
      frond.position.set(Math.cos(a) * 0.72, 0.14, Math.sin(a) * 0.72);
      frond.rotation.z = -Math.cos(a) * 1.12;
      frond.rotation.x = Math.sin(a) * 1.12;
      crown.add(frond);
    }
    f8Palms.add(pot, trunk, crown);
    palmCrowns.push(crown);
  }
  floor8Group.add(f8Palms);

  const f8Flowers = new THREE.Group();
  const flowerColors = [0xff6b9d, 0xffd24c, 0xa875ff, 0xff8a4c];
  for (let i = 0; i < 2; i++) {
    const bedX = i === 0 ? -3.6 : 3.6;
    const planter = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.45, 1.15), darkWoodMat);
    planter.position.set(bedX, 0.22, 1.3);
    const soil = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.08, 0.95), new THREE.MeshStandardMaterial({ color: 0x3b281a, roughness: 0.96 }));
    soil.position.set(bedX, 0.46, 1.3);
    f8Flowers.add(planter, soil);
    for (let j = 0; j < 5; j++) {
      const fl = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.16, 0),
        new THREE.MeshBasicMaterial({ color: flowerColors[(i + j) % flowerColors.length] }),
      );
      fl.position.set(bedX - 0.9 + j * 0.45, 0.68, 1.3 + (j % 2 === 0 ? -0.18 : 0.18));
      f8Flowers.add(fl);
    }
  }
  floor8Group.add(f8Flowers);

  const f8Dome = new THREE.Group();
  const domeRim = new THREE.Mesh(
    new THREE.TorusGeometry(4.8, 0.09, 6, 24),
    new THREE.MeshStandardMaterial({ color: 0x8ef5c8, emissive: 0x268a5c, emissiveIntensity: 0.45 }),
  );
  domeRim.rotation.x = Math.PI / 2;
  domeRim.position.set(0, 3.62, -0.5);
  f8Dome.add(domeRim);
  floor8Group.add(f8Dome);

  const f8Butterflies = new THREE.Group();
  const butterflies: THREE.Group[] = [];
  for (let i = 0; i < 8; i++) {
    const bg = new THREE.Group();
    const bMat = new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0xffdf6b : 0x7df5ff, side: THREE.DoubleSide });
    const wL = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.12), bMat);
    wL.position.x = -0.08;
    const wR = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.12), bMat);
    wR.position.x = 0.08;
    bg.add(wL, wR);
    bg.userData = { wL, wR };
    f8Butterflies.add(bg);
    butterflies.push(bg);
  }
  floor8Group.add(f8Butterflies);

  const f8Gazebo = new THREE.Group();
  const gTable = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 0.88, 0.1, 14), walnutMat);
  gTable.position.set(0, 0.72, 3.6);
  const gLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 0.72, 8), walnutMat);
  gLeg.position.set(0, 0.36, 3.6);
  const teapot = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), copperMat);
  teapot.position.set(0, 0.88, 3.6);
  f8Gazebo.add(gTable, gLeg, teapot);
  floor8Group.add(f8Gazebo);

  // =========================================================================
  // FLOOR 9: ABYSSAL OCEAN MUSEUM & CINEMA (real anglerfish tank, live movie!)
  // =========================================================================
  const floor9Mat = makeTiledFloorMat('#16293d', '#112030', '#0a1520', 6, 5, 0.34, 0.22);
  const floor9Group = makeRoomShell(floor9Mat, 0x4cd6ff, null, '9 ЭТАЖ · МОРСКОЙ МУЗЕЙ И КИНОЗАЛ', true);

  const f9Abyss = new THREE.Group();
  const abStand = new THREE.Mesh(new THREE.BoxGeometry(7.0, 0.72, 1.55), ironMat);
  abStand.position.set(-1.8, 0.36, -5.0);
  const abBack = new THREE.Mesh(
    new THREE.PlaneGeometry(6.7, 2.35),
    new THREE.MeshBasicMaterial({ color: 0x031829 }),
  );
  abBack.position.set(-1.8, 1.9, -5.66);
  const abGlass = new THREE.Mesh(
    new THREE.BoxGeometry(6.8, 2.45, 1.38),
    new THREE.MeshStandardMaterial({ color: 0x0c597d, emissive: 0x042840, emissiveIntensity: 0.55, transparent: true, opacity: 0.26, depthWrite: false, roughness: 0.08 }),
  );
  abGlass.position.set(-1.8, 1.94, -5.0);
  // Coral & rocks inside the Abyssal Aquarium
  const abRockMat = new THREE.MeshStandardMaterial({ color: 0x26323d, roughness: 0.92, flatShading: true });
  for (let i = 0; i < 6; i++) {
    const r = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32 + (i % 2) * 0.14, 0), abRockMat);
    r.position.set(-4.3 + i * 1.0, 0.9, -5.1 + (i % 2) * 0.25);
    f9Abyss.add(r);
  }
  const abBubbles: THREE.Mesh[] = [];
  for (let i = 0; i < 10; i++) {
    const b = new THREE.Mesh(
      new THREE.SphereGeometry(0.055, 6, 6),
      new THREE.MeshBasicMaterial({ color: 0x9ef2ff, transparent: true, opacity: 0.7 }),
    );
    b.position.set(-4.4 + i * 0.58, 1.0 + (i % 4) * 0.38, -4.95);
    f9Abyss.add(b);
    abBubbles.push(b);
  }
  // Detailed miniature Anglerfish inside tank (body, curved stalk, cyan lure, jaw, fangs, fins, tail!)
  const miniAngler = new THREE.Group();
  miniAngler.position.set(-1.8, 1.95, -4.95);
  const maSkin = new THREE.MeshStandardMaterial({ color: 0x0e2236, roughness: 0.24, metalness: 0.28 });
  const maBody = new THREE.Mesh(new THREE.SphereGeometry(0.38, 12, 10), maSkin);
  maBody.scale.set(1.22, 0.94, 0.85);
  const maEye = new THREE.Mesh(new THREE.SphereGeometry(0.065, 6, 6), new THREE.MeshBasicMaterial({ color: 0xbffcff }));
  maEye.position.set(0.28, 0.14, 0.22);
  const maEye2 = maEye.clone(); maEye2.position.z = -0.22;
  const maStalk = new THREE.Mesh(
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.18, 0.3, 0),
        new THREE.Vector3(0.36, 0.56, 0),
        new THREE.Vector3(0.62, 0.38, 0),
      ]),
      8, 0.02, 5, false,
    ),
    maSkin,
  );
  const maLure = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), new THREE.MeshBasicMaterial({ color: 0x5df7ff }));
  maLure.position.set(0.62, 0.34, 0);
  const maTail = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.44, 5), maSkin);
  maTail.rotation.z = -Math.PI / 2;
  maTail.position.set(-0.56, 0, 0);
  for (let i = 0; i < 4; i++) {
    const f = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.14, 4), new THREE.MeshBasicMaterial({ color: 0xeefbff }));
    f.position.set(0.42, -0.06, -0.14 + i * 0.09);
    miniAngler.add(f);
  }
  miniAngler.add(maBody, maEye, maEye2, maStalk, maLure, maTail);
  f9Abyss.add(abStand, abBack, abGlass, miniAngler);

  const jellies: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) {
    const jf = new THREE.Mesh(
      new THREE.SphereGeometry(0.2, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.6),
      new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0xff7ce8 : 0x6ce8ff, transparent: true, opacity: 0.78 }),
    );
    jf.position.set(-4.0 + i * 1.45, 2.15, -5.0);
    f9Abyss.add(jf);
    jellies.push(jf);
  }
  floor9Group.add(f9Abyss);

  // LIVE ANIMATED CINEMA SCREEN (real ocean movie animation!)
  const f9Cinema = new THREE.Group();
  const cCanvas = document.createElement('canvas');
  cCanvas.width = 256;
  cCanvas.height = 144;
  const cCtx = cCanvas.getContext('2d')!;
  const cinemaTex = new THREE.CanvasTexture(cCanvas);
  cinemaTex.colorSpace = THREE.SRGBColorSpace;
  const screenFrame = new THREE.Mesh(new THREE.BoxGeometry(4.48, 2.48, 0.12), ironMat);
  screenFrame.position.set(5.1, 2.12, -3.5);
  screenFrame.rotation.y = -Math.PI * 0.25;
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(4.18, 2.18), new THREE.MeshBasicMaterial({ map: cinemaTex }));
  screen.position.set(5.04, 2.12, -3.44);
  screen.rotation.y = -Math.PI * 0.25;
  const projBox = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.28, 0.55), steelMat);
  projBox.position.set(2.9, 3.25, -1.2);
  const projBeam = new THREE.Mesh(
    new THREE.ConeGeometry(0.9, 3.4, 10, 1, true),
    new THREE.MeshBasicMaterial({ color: 0x7be0ff, transparent: true, opacity: 0.12, depthWrite: false, side: THREE.DoubleSide }),
  );
  projBeam.position.set(4.0, 2.65, -2.35);
  projBeam.rotation.x = Math.PI * 0.5;
  projBeam.rotation.z = Math.PI * 0.25;
  f9Cinema.add(screenFrame, screen, projBox, projBeam);
  floor9Group.add(f9Cinema);

  // Plush multi-part VIP leather cinema recliners (base, tilted backrest, armrests, headrest!)
  const f9Recliners = new THREE.Group();
  const leatherMat = new THREE.MeshStandardMaterial({ color: 0x4f2128, roughness: 0.58 });
  for (let i = 0; i < 3; i++) {
    const cg = new THREE.Group();
    cg.position.set(2.2 + i * 1.65, 0, 2.0);
    cg.rotation.y = -0.35;
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.42, 0.88), leatherMat);
    seat.position.set(0, 0.24, 0);
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.78, 0.22), leatherMat);
    back.position.set(0, 0.68, 0.36);
    back.rotation.x = -0.22;
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.24, 0.22), leatherMat);
    head.position.set(0, 1.08, 0.44);
    cg.add(seat, back, head);
    for (const ax of [-0.52, 0.52]) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.54, 0.82), leatherMat);
      arm.position.set(ax, 0.4, 0.04);
      cg.add(arm);
    }
    f9Recliners.add(cg);
  }
  floor9Group.add(f9Recliners);

  // Brass-rimmed Holographic Sonar Radar Table with grid & blips!
  const f9Sonar = new THREE.Group();
  const { tex: sonarTex } = makeSonarCanvas();
  const sonarBase = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.32, 0.9, 20), ironMat);
  sonarBase.position.set(-3.4, 0.45, 2.2);
  const sonarRim = new THREE.Mesh(new THREE.TorusGeometry(1.14, 0.08, 8, 22), brassMat);
  sonarRim.rotation.x = Math.PI / 2;
  sonarRim.position.set(-3.4, 0.92, 2.2);
  const sonarScreen = new THREE.Mesh(
    new THREE.CircleGeometry(1.08, 22),
    new THREE.MeshBasicMaterial({ map: sonarTex }),
  );
  sonarScreen.rotation.x = -Math.PI / 2;
  sonarScreen.position.set(-3.4, 0.93, 2.2);
  const sonarSweepPivot = new THREE.Group();
  sonarSweepPivot.position.set(-3.4, 0.95, 2.2);
  const sweepLine = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.03, 1.02), new THREE.MeshBasicMaterial({ color: 0x52ffa6 }));
  sweepLine.position.z = 0.51;
  sonarSweepPivot.add(sweepLine);
  const pingRing = new THREE.Mesh(
    new THREE.RingGeometry(0.15, 0.24, 18),
    new THREE.MeshBasicMaterial({ color: 0x52ffa6, transparent: true, opacity: 0.75, side: THREE.DoubleSide }),
  );
  pingRing.rotation.x = -Math.PI / 2;
  pingRing.position.set(-3.4, 0.96, 2.2);
  pingRing.visible = false;
  f9Sonar.add(sonarBase, sonarRim, sonarScreen, sonarSweepPivot, pingRing);
  floor9Group.add(f9Sonar);

  // Yellow deep-sea bathyscaphe model with spinning rear propeller
  const f9Sub = new THREE.Group();
  const subGroup = new THREE.Group();
  subGroup.position.set(4.5, 1.45, -5.8);
  const subBody = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.28, 0.78, 4, 10),
    new THREE.MeshStandardMaterial({ color: 0xffc83b, roughness: 0.28, metalness: 0.4 }),
  );
  subBody.rotation.z = Math.PI / 2;
  const subTower = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.34, 8), steelMat);
  subTower.position.set(0.05, 0.34, 0);
  const subGlass = new THREE.Mesh(new THREE.SphereGeometry(0.19, 8, 8), new THREE.MeshBasicMaterial({ color: 0x7ce8ff }));
  subGlass.position.set(0.42, 0.02, 0);
  const subProp = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.38, 0.08), steelMat);
  subProp.position.set(-0.68, 0, 0);
  subGroup.add(subBody, subTower, subGlass, subProp);
  f9Sub.add(subGroup);
  floor9Group.add(f9Sub);

  // Sculpted organic branching coral arch (instead of thick plastic noodle!)
  const f9Arch = new THREE.Group();
  const coralMat = new THREE.MeshStandardMaterial({ color: 0xff6b7f, emissive: 0x5c1824, emissiveIntensity: 0.3, roughness: 0.85 });
  for (let i = 0; i < 9; i++) {
    const a = (i / 8) * Math.PI;
    const node = new THREE.Mesh(new THREE.DodecahedronGeometry(0.18 + (i % 2) * 0.08, 0), coralMat);
    node.position.set(Math.cos(a) * 1.9, 0.3 + Math.sin(a) * 1.85, 5.2);
    f9Arch.add(node);
  }
  floor9Group.add(f9Arch);

  // =========================================================================
  // FLOOR 10: ROOFTOP OBSERVATORY & HELIPAD (real sky view, granite deck, fireworks!)
  // =========================================================================
  const floor10Mat = makeTiledFloorMat('#2a2d36', '#23262e', '#14161c', 7, 6, 0.72, 0.14);
  const floor10Group = makeRoomShell(floor10Mat, 0xff8ce0, null, '10 ЭТАЖ · КРЫША И ОБСЕРВАТОРИЯ', true);

  // Realistic textured asphalt Helipad + blinking corner perimeter lights
  const f10Heli = new THREE.Group();
  const heliPad = new THREE.Mesh(new THREE.CircleGeometry(3.15, 28), makeHelipadMat());
  heliPad.rotation.x = -Math.PI / 2;
  heliPad.position.set(-2.6, 0.04, -0.6);
  f10Heli.add(heliPad);
  const heliLights: THREE.Mesh[] = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const housing = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.1, 8), ironMat);
    housing.position.set(-2.6 + Math.cos(a) * 3.18, 0.05, -0.6 + Math.sin(a) * 3.18);
    const hl = new THREE.Mesh(new THREE.SphereGeometry(0.09, 6, 6), new THREE.MeshBasicMaterial({ color: 0xffc83b }));
    hl.position.set(-2.6 + Math.cos(a) * 3.18, 0.13, -0.6 + Math.sin(a) * 3.18);
    f10Heli.add(housing, hl);
    heliLights.push(hl);
  }
  floor10Group.add(f10Heli);

  // Detailed Equatorial Observatory Telescope with tripod, finder scope & optical lens
  const f10Tel = new THREE.Group();
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 1.55, 6), ironMat);
    leg.position.set(3.8 + Math.cos(a) * 0.45, 0.65, -3.6 + Math.sin(a) * 0.45);
    leg.rotation.z = Math.cos(a) * 0.34;
    leg.rotation.x = -Math.sin(a) * 0.34;
    f10Tel.add(leg);
  }
  const mountHub = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.34, 0.42, 10), brassMat);
  mountHub.position.set(3.8, 1.38, -3.6);
  const btPivot = new THREE.Group();
  btPivot.position.set(3.8, 1.62, -3.6);
  const btTube = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.3, 2.35, 14),
    new THREE.MeshStandardMaterial({ color: 0xf4f6fa, roughness: 0.22, metalness: 0.55 }),
  );
  btTube.rotation.x = 1.08;
  btTube.position.set(0, 0.35, -0.35);
  const btRing = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.14, 14), brassMat);
  btRing.rotation.x = 1.08;
  btRing.position.set(0, 0.78, -1.2);
  const btLens = new THREE.Mesh(new THREE.CircleGeometry(0.2, 12), new THREE.MeshBasicMaterial({ color: 0x8be2ff }));
  btLens.position.set(0, 0.84, -1.28);
  btPivot.add(btTube, btRing, btLens);
  f10Tel.add(mountHub, btPivot);
  floor10Group.add(f10Tel);

  // Fireworks Launcher with soaring rocket + vivid multi-color burst sparks!
  const f10Fireworks = new THREE.Group();
  const fwLauncher = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.62, 0.9), ironMat);
  fwLauncher.position.set(4.5, 0.31, 3.6);
  for (let i = 0; i < 4; i++) {
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.65, 8), copperMat);
    tube.position.set(4.25 + (i % 2) * 0.5, 0.78, 3.35 + Math.floor(i / 2) * 0.5);
    f10Fireworks.add(tube);
  }
  f10Fireworks.add(fwLauncher);
  const fwSparks: THREE.Mesh[] = [];
  const fwColors = [0xff4d9e, 0xffe34d, 0x4df5ff, 0x6bff8e, 0xb875ff];
  for (let i = 0; i < 20; i++) {
    const sp = new THREE.Mesh(new THREE.SphereGeometry(0.14, 6, 6), new THREE.MeshBasicMaterial({ color: fwColors[i % fwColors.length] }));
    sp.visible = false;
    f10Fireworks.add(sp);
    fwSparks.push(sp);
  }
  floor10Group.add(f10Fireworks);

  // Golden Lighthouse Beacon Tower with lantern room & sweeping beam
  const f10Beacon = new THREE.Group();
  const bcBase = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 0.6, 10), ironMat);
  bcBase.position.set(-5.8, 0.3, -5.0);
  const bcTower = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 2.1, 10), brassMat);
  bcTower.position.set(-5.8, 1.55, -5.0);
  const bcLamp = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), new THREE.MeshBasicMaterial({ color: 0xfff3a8 }));
  bcLamp.position.set(-5.8, 2.75, -5.0);
  const bcPivot = new THREE.Group();
  bcPivot.position.set(-5.8, 2.75, -5.0);
  const bcBeam = new THREE.Mesh(
    new THREE.ConeGeometry(0.85, 5.2, 10, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xffe68a, transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide }),
  );
  bcBeam.rotation.z = Math.PI / 2;
  bcBeam.position.x = 2.6;
  bcPivot.add(bcBeam);
  f10Beacon.add(bcBase, bcTower, bcLamp, bcPivot);
  floor10Group.add(f10Beacon);

  // Cedar-slat Sky Jacuzzi with marble rim, aqua water & gentle mist wisps
  const f10Jacuzzi = new THREE.Group();
  const jCedar = new THREE.Mesh(new THREE.CylinderGeometry(1.72, 1.66, 0.78, 18), walnutMat);
  jCedar.position.set(1.2, 0.39, 3.6);
  const jRim = new THREE.Mesh(new THREE.TorusGeometry(1.62, 0.14, 7, 20), marbleMat);
  jRim.rotation.x = Math.PI / 2;
  jRim.position.set(1.2, 0.8, 3.6);
  const jWater = new THREE.Mesh(
    new THREE.CircleGeometry(1.52, 20),
    new THREE.MeshStandardMaterial({ color: 0x3ed9f5, emissive: 0x0e5e73, emissiveIntensity: 0.45, roughness: 0.12 }),
  );
  jWater.rotation.x = -Math.PI / 2;
  jWater.position.set(1.2, 0.82, 3.6);
  f10Jacuzzi.add(jCedar, jRim, jWater);
  floor10Group.add(f10Jacuzzi);

  // Steel-Mast Rotating Weather Radar Dish
  const f10Radar = new THREE.Group();
  const rMast = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.2, 1.95, 8), steelMat);
  rMast.position.set(5.8, 0.98, 0.2);
  const rPivot = new THREE.Group();
  rPivot.position.set(5.8, 2.08, 0.2);
  const rDish = new THREE.Mesh(new THREE.SphereGeometry(0.76, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.4), marbleMat);
  rDish.rotation.x = 0.88;
  const rFeed = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.65, 5), copperMat);
  rFeed.position.set(0, 0.35, -0.4);
  rFeed.rotation.x = 0.88;
  rPivot.add(rDish, rFeed);
  f10Radar.add(rMast, rPivot);
  floor10Group.add(f10Radar);

  // Animation timers (zero per-frame allocations!)
  let hammerTimer = 0;
  let fireworkTimer = 0;
  let sonarPingTimer = 0;
  let cinemaDrawAccum = 0;

  const drawCinemaFrame = (t: number) => {
    const g = cCtx.createLinearGradient(0, 0, 0, 144);
    g.addColorStop(0, '#0a4870');
    g.addColorStop(0.55, '#05263d');
    g.addColorStop(1, '#02101a');
    cCtx.fillStyle = g;
    cCtx.fillRect(0, 0, 256, 144);
    // Moving ocean sunbeams
    for (let i = 0; i < 4; i++) {
      const x = ((i * 75 + t * 18) % 300) - 22;
      cCtx.fillStyle = 'rgba(130, 225, 255, 0.12)';
      cCtx.beginPath();
      cCtx.moveTo(x, 0);
      cCtx.lineTo(x + 28, 0);
      cCtx.lineTo(x + 58, 144);
      cCtx.lineTo(x + 12, 144);
      cCtx.closePath();
      cCtx.fill();
    }
    // Swimming fish silhouettes
    for (let i = 0; i < 5; i++) {
      const fx = ((t * (28 + i * 7) + i * 62) % 300) - 22;
      const fy = 40 + i * 19 + Math.sin(t * 2 + i) * 6;
      cCtx.fillStyle = i === 0 ? 'rgba(90, 240, 255, 0.78)' : 'rgba(180, 235, 255, 0.55)';
      cCtx.beginPath();
      cCtx.ellipse(fx, fy, 11 + (i === 0 ? 12 : 0), 5 + (i === 0 ? 4 : 0), 0, 0, Math.PI * 2);
      cCtx.fill();
    }
    // Rising bubbles
    cCtx.fillStyle = 'rgba(220, 250, 255, 0.55)';
    for (let i = 0; i < 8; i++) {
      const bx = 24 + i * 30;
      const by = 144 - ((t * (22 + i * 4) + i * 19) % 144);
      cCtx.beginPath();
      cCtx.arc(bx, by, 2.5, 0, Math.PI * 2);
      cCtx.fill();
    }
    cinemaTex.needsUpdate = true;
  };
  drawCinemaFrame(0);

  const sync = (house: HouseState) => {
    f6Pedestals.visible = Boolean(house.hasTrophyPedestals);
    f6GoldenFish.visible = Boolean(house.hasGoldenFish);
    f6Gems.visible = Boolean(house.hasGemDisplay);
    f6PhotoWall.visible = Boolean(house.hasPhotoWall);
    f6Spotlights.visible = Boolean(house.hasSpotlightRig);
    f6Rope.visible = Boolean(house.hasVelvetRope);

    f7Furnace.visible = Boolean(house.hasForgeFurnace);
    f7Hammer.visible = Boolean(house.hasPowerHammer);
    f7Cutter.visible = Boolean(house.hasGemCutter);
    f7Tank.visible = Boolean(house.hasCoolingTank);
    f7Shelf.visible = Boolean(house.hasStoneShelf);
    f7Tools.visible = Boolean(house.hasToolWall);

    f8Waterfall.visible = Boolean(house.hasIndoorWaterfall);
    f8Palms.visible = Boolean(house.hasPalmGrove);
    f8Flowers.visible = Boolean(house.hasFlowerBeds);
    f8Dome.visible = Boolean(house.hasGlassDome);
    f8Butterflies.visible = Boolean(house.hasButterflyLanterns);
    f8Gazebo.visible = Boolean(house.hasTeaGazebo);

    f9Abyss.visible = Boolean(house.hasAbyssTank);
    f9Cinema.visible = Boolean(house.hasCinemaProjector);
    f9Recliners.visible = Boolean(house.hasLeatherRecliners);
    f9Sonar.visible = Boolean(house.hasSonarTable);
    f9Sub.visible = Boolean(house.hasSubmarineModel);
    f9Arch.visible = Boolean(house.hasCoralArch);

    f10Heli.visible = Boolean(house.hasHelipad);
    f10Tel.visible = Boolean(house.hasBigTelescope);
    f10Fireworks.visible = Boolean(house.hasFireworkLauncher);
    f10Beacon.visible = Boolean(house.hasBeaconTower);
    f10Jacuzzi.visible = Boolean(house.hasSkyJacuzzi);
    f10Radar.visible = Boolean(house.hasWeatherRadar);
  };

  const update = (activeFloor: number, elapsed: number, dt: number) => {
    if (activeFloor === 6) {
      for (let i = 0; i < trophyFishGroups.length; i++) {
        trophyFishGroups[i].rotation.y = elapsed * (0.95 + i * 0.25);
        trophyFishGroups[i].position.y = 2.18 + Math.sin(elapsed * 2.1 + i) * 0.08;
      }
      for (let i = 0; i < gemMeshes.length; i++) {
        gemMeshes[i].rotation.y = elapsed * (1.25 + i * 0.22);
        gemMeshes[i].position.y = 1.85 + Math.sin(elapsed * 2.4 + i * 1.4) * 0.1;
      }
      for (let i = 0; i < spotBeams.length; i++) {
        spotBeams[i].rotation.z = Math.sin(elapsed * 1.15 + i * 1.5) * 0.22;
      }
    } else if (activeFloor === 7) {
      for (let i = 0; i < forgeFlames.length; i++) {
        forgeFlames[i].scale.set(1, 0.78 + Math.sin(elapsed * (13 + i * 3)) * 0.3, 1);
      }
      if (hammerTimer > 0) {
        hammerTimer = Math.max(0, hammerTimer - dt);
        const strike = Math.sin(hammerTimer * 22);
        hammerPivot.rotation.z = Math.max(-0.08, strike * 0.62);
        const burst = 1 - hammerTimer / 1.35;
        for (let i = 0; i < forgeSparks.length; i++) {
          const sp = forgeSparks[i];
          sp.visible = true;
          const a = (i / forgeSparks.length) * Math.PI * 2;
          sp.position.set(
            0.2 + Math.cos(a) * burst * 1.45,
            1.25 + Math.sin(burst * Math.PI) * 0.95 + (i % 3) * 0.12,
            -4.0 + Math.sin(a) * burst * 1.45,
          );
          sp.scale.setScalar(Math.max(0.25, 1.3 - burst));
        }
      } else {
        hammerPivot.rotation.z = Math.max(-0.06, Math.sin(elapsed * 3.8) * 0.45);
        for (let i = 0; i < forgeSparks.length; i++) forgeSparks[i].visible = false;
      }
      sawBlade.rotation.y += dt * 8.5;
      cutGem.rotation.y = elapsed * 1.8;
      for (let i = 0; i < steamPuffs.length; i++) {
        const sp = steamPuffs[i];
        const ph = (elapsed * 0.52 + i * 0.25) % 1;
        sp.position.y = 1.05 + ph * 1.35;
        sp.scale.setScalar(0.75 + ph * 1.15);
      }
    } else if (activeFloor === 8) {
      wfTex.offset.y = (wfTex.offset.y + dt * 0.85) % 1;
      for (let i = 0; i < palmCrowns.length; i++) {
        palmCrowns[i].rotation.z = Math.sin(elapsed * 1.3 + i) * 0.08;
      }
      for (let i = 0; i < butterflies.length; i++) {
        const bg = butterflies[i];
        const a = elapsed * (0.9 + (i % 3) * 0.3) + i * 0.8;
        bg.position.set(
          Math.cos(a) * (2.2 + (i % 3) * 0.9),
          1.75 + Math.sin(elapsed * 3.2 + i) * 0.42,
          -1.2 + Math.sin(a * 1.2) * 2.4,
        );
        bg.rotation.y = -a;
        const flap = Math.sin(elapsed * 18 + i * 1.7) * 0.72;
        (bg.userData.wL as THREE.Mesh).rotation.z = flap;
        (bg.userData.wR as THREE.Mesh).rotation.z = -flap;
      }
    } else if (activeFloor === 9) {
      const mPhase = elapsed * 0.52;
      miniAngler.position.x = -1.8 + Math.sin(mPhase) * 2.1;
      miniAngler.position.y = 1.92 + Math.sin(elapsed * 1.8) * 0.16;
      miniAngler.rotation.y = Math.cos(mPhase) >= 0 ? 0 : Math.PI;
      maTail.rotation.y = Math.sin(elapsed * 9) * 0.35;
      for (let i = 0; i < jellies.length; i++) {
        jellies[i].position.y = 2.02 + Math.sin(elapsed * 1.6 + i * 1.3) * 0.28;
        const sc = 0.92 + Math.sin(elapsed * 3.2 + i) * 0.1;
        jellies[i].scale.set(sc, 1.05 - (sc - 0.92), sc);
      }
      for (let i = 0; i < abBubbles.length; i++) {
        const b = abBubbles[i];
        b.position.y += dt * (0.4 + (i % 3) * 0.16);
        if (b.position.y > 2.95) b.position.y = 0.95;
      }
      sonarSweepPivot.rotation.y = elapsed * 2.4;
      if (sonarPingTimer > 0) {
        sonarPingTimer = Math.max(0, sonarPingTimer - dt);
        const pp = 1 - sonarPingTimer / 1.1;
        pingRing.visible = true;
        pingRing.scale.setScalar(0.5 + pp * 4.2);
      } else {
        pingRing.visible = false;
      }
      subGroup.position.y = 1.45 + Math.sin(elapsed * 1.4) * 0.08;
      subProp.rotation.x += dt * 11;
      cinemaDrawAccum += dt;
      if (cinemaDrawAccum >= 0.08) {
        cinemaDrawAccum = 0;
        drawCinemaFrame(elapsed);
      }
    } else if (activeFloor === 10) {
      rPivot.rotation.y += dt * 1.45;
      bcPivot.rotation.y += dt * 1.8;
      btPivot.rotation.y = Math.sin(elapsed * 0.45) * 0.85;
      for (let i = 0; i < heliLights.length; i++) {
        heliLights[i].visible = ((Math.floor(elapsed * 4) + i) % 3) !== 0;
      }
      if (fireworkTimer > 0) {
        fireworkTimer = Math.max(0, fireworkTimer - dt);
        const p = 1 - fireworkTimer / 2.2;
        for (let i = 0; i < fwSparks.length; i++) {
          const sp = fwSparks[i];
          sp.visible = true;
          const a = (i / fwSparks.length) * Math.PI * 2;
          const r = 0.2 + p * 3.4;
          sp.position.set(
            4.5 + Math.cos(a) * r,
            1.4 + Math.sin(p * Math.PI) * 2.2 + Math.sin(a * 3) * 0.35 * p,
            3.6 + Math.sin(a) * r,
          );
          sp.scale.setScalar(Math.max(0.22, 1.25 - p * 0.95));
        }
      } else {
        for (let i = 0; i < fwSparks.length; i++) fwSparks[i].visible = false;
      }
    }
  };

  return {
    floorGroups: [floor6Group, floor7Group, floor8Group, floor9Group, floor10Group],
    sync,
    update,
    triggerHammerStrike: () => {
      hammerTimer = 1.35;
    },
    triggerFireworks: () => {
      fireworkTimer = 2.2;
    },
    triggerSonarPing: () => {
      sonarPingTimer = 1.1;
    },
  };
}
