import * as THREE from 'three';
import { HouseState } from './types';
import { buildUpperHouseFloors } from './houseUpperFloors';

export type HouseMoodMode = 'warm' | 'day' | 'evening' | 'party';

export const HOUSE_HALF_W = 8.6; // 17.2 m wide (exact 2x old 8.6m)
export const HOUSE_HALF_D = 7.2; // 14.4 m deep (exact 2x old 7.2m)
export const HOUSE_HEIGHT = 3.85; // lofty grand lodge ceiling
export const HOUSE_WALK_X = 7.95; // player walkable clamp X
export const HOUSE_WALK_Z = 6.52; // player walkable clamp Z
export const HOUSE_ELEV_Z = 1.44; // exact 2x old 0.72m on West wall

export interface HouseInteriorRig {
  group: THREE.Group;
  origin: THREE.Vector3;
  bedGroup: THREE.Group;
  tableGroup: THREE.Group;
  chestGroup: THREE.Group;
  stoveGroup: THREE.Group;
  lampGroup: THREE.Group;
  ceilingGroup: THREE.Group;
  doorPivot: THREE.Group;
  doorPivotR: THREE.Group;
  windowMat: THREE.MeshStandardMaterial;
  fireLight: THREE.PointLight | null;
  lampLight: THREE.PointLight | null;
  stoveFlames: THREE.Mesh[];
  trophyMeshes: THREE.Mesh[];
  bedPos: THREE.Vector3;
  doorPos: THREE.Vector3;
  workbenchPos: THREE.Vector3;
  fireplacePos: THREE.Vector3;
  clockPos: THREE.Vector3;
  chestPos: THREE.Vector3;
  elevatorPos: THREE.Vector3;
  sofaPos: THREE.Vector3;
  aquariumPos: THREE.Vector3;
  vinylPos: THREE.Vector3;
  elevatorGroup: THREE.Group;
  elevatorDoorL: THREE.Mesh;
  elevatorDoorR: THREE.Mesh;
  elevatorCallMat: THREE.MeshStandardMaterial;
  elevatorDisplayCtx: CanvasRenderingContext2D | null;
  elevatorDisplayTex: THREE.CanvasTexture;
  elevatorCabinLight: THREE.PointLight | null;
  setElevatorDoors: (openAmount: number) => void;
  setElevatorDisplay: (floor: number, arrow?: 'up' | 'down' | 'none') => void;
  setElevatorDial: (floorPos: number) => void;
  floorGroups: THREE.Group[];
  aquariumFish: THREE.Group[];
  aquariumBubbles: THREE.Mesh[];
  aquariumPlants: THREE.Mesh[];
  vinylDisk: THREE.Mesh;
  clockHandH: THREE.Mesh;
  clockHandM: THREE.Mesh;
  clockPendulum: THREE.Group;
  setActiveFloor: (floor: number) => void;
  syncStairs: (floors: number) => void;
  syncHouseState: (house: HouseState, trophyColors: string[], isNight: boolean) => void;
  setMoodLight: (mode: HouseMoodMode) => void;
  setFireplaceLit: (lit: boolean) => void;
  updateClockDisplay: (timeOfDay: number) => void;
  updateUpperFloors: (activeFloor: number, elapsed: number, dt: number) => void;
  triggerForgeHammer: () => void;
  triggerFireworks: () => void;
  triggerSonarPing: () => void;
}

export const HOUSE_INTERIOR_OFFSET = new THREE.Vector3(600, 0, 600);

function makeLabelSprite(text: string, colorHex = '#f5d27a'): THREE.Sprite {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 112;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 512, 112);
  let fontSize = 34;
  ctx.font = `bold ${fontSize}px system-ui, -apple-system, sans-serif`;
  while (fontSize > 16 && ctx.measureText(text).width > 436) {
    fontSize -= 2;
    ctx.font = `bold ${fontSize}px system-ui, -apple-system, sans-serif`;
  }
  const boxW = Math.min(484, Math.max(200, ctx.measureText(text).width + 58));
  const boxX = (512 - boxW) / 2;
  ctx.fillStyle = 'rgba(20, 14, 10, 0.86)';
  ctx.strokeStyle = colorHex;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.roundRect(boxX, 18, boxW, 76, 18);
  ctx.fill();
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(text, 256, 57);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: true, depthWrite: false }));
  sp.renderOrder = 10;
  return sp;
}

// ───────────────────── HIGH-RES PROCEDURAL PBR TEXTURES ─────────────────────

function configureTex(tex: THREE.CanvasTexture, rx: number, ry: number, isColor = true): THREE.CanvasTexture {
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(rx, ry);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = 4;
  return tex;
}

function makeParquetPair(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;

  const b = document.createElement('canvas');
  b.width = size;
  b.height = size;
  const btx = b.getContext('2d')!;
  btx.fillStyle = '#d8d8d8';
  btx.fillRect(0, 0, size, size);

  const plankH = 64;
  const hues = ['#8a5c34', '#7c502b', '#96663b', '#734824', '#8f6037', '#82552f'];
  for (let row = 0; row < size / plankH; row++) {
    const y = row * plankH;
    const off = (row % 2) * 128 + (row % 3) * 42;
    for (let col = -1; col < 3; col++) {
      const px = col * 256 + (off % 256);
      const pw = 256;
      const base = hues[(row * 3 + col + 9) % hues.length];
      ctx.fillStyle = base;
      ctx.fillRect(px, y, pw, plankH);

      // Subtle wood grain waves & knots
      for (let g = 0; g < 22; g++) {
        const gy = y + ((g * 3.1 + row * 7) % plankH);
        ctx.strokeStyle = g % 2 === 0 ? 'rgba(42,24,10,0.16)' : 'rgba(225,180,120,0.10)';
        ctx.lineWidth = 1.2 + (g % 3) * 0.4;
        ctx.beginPath();
        ctx.moveTo(px, gy);
        ctx.bezierCurveTo(
          px + 80, gy + Math.sin(g + row) * 3.2,
          px + 170, gy - Math.cos(g + col) * 3.0,
          px + pw, gy,
        );
        ctx.stroke();
      }
      if ((row + col) % 3 === 0) {
        const kx = px + 60 + ((row * 53) % 130);
        const ky = y + 20 + ((col * 29 + 40) % 24);
        ctx.fillStyle = 'rgba(48,26,12,0.28)';
        ctx.beginPath();
        ctx.ellipse(kx, ky, 9, 5, 0.2, 0, Math.PI * 2);
        ctx.fill();
      }
      // Slight bevel shadow along joints
      ctx.fillStyle = 'rgba(30,16,6,0.52)';
      ctx.fillRect(px, y, pw, 2);
      ctx.fillRect(px, y, 2, plankH);
      ctx.fillStyle = 'rgba(255,220,175,0.08)';
      ctx.fillRect(px + 2, y + 2, pw - 2, 2);

      btx.fillStyle = '#303030';
      btx.fillRect(px, y, pw, 3);
      btx.fillRect(px, y, 3, plankH);
    }
  }
  return {
    map: configureTex(new THREE.CanvasTexture(c), 4, 3.5, true),
    bumpMap: configureTex(new THREE.CanvasTexture(b), 4, 3.5, false),
  };
}

function makeLogWallPair(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;

  const b = document.createElement('canvas');
  b.width = size;
  b.height = size;
  const btx = b.getContext('2d')!;

  const logH = 64;
  for (let i = 0; i < size / logH; i++) {
    const y = i * logH;
    const grad = ctx.createLinearGradient(0, y, 0, y + logH);
    const tone = i % 2 === 0 ? 0 : 8;
    grad.addColorStop(0.0, `rgb(${78 + tone}, ${48 + tone}, ${24})`);
    grad.addColorStop(0.22, `rgb(${152 + tone}, ${106 + tone}, ${62})`);
    grad.addColorStop(0.50, `rgb(${168 + tone}, ${118 + tone}, ${70})`);
    grad.addColorStop(0.82, `rgb(${124 + tone}, ${82 + tone}, ${44})`);
    grad.addColorStop(1.0, `rgb(${56 + tone}, ${34 + tone}, ${16})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, y, size, logH);

    // Chinking line between logs
    ctx.fillStyle = 'rgba(218, 200, 168, 0.35)';
    ctx.fillRect(0, y + logH - 4, size, 3);

    // Wood fiber streaks
    for (let s = 0; s < 14; s++) {
      const sy = y + 6 + ((s * 4.1 + i * 3) % (logH - 12));
      ctx.strokeStyle = 'rgba(65,38,16,0.16)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(0, sy);
      ctx.bezierCurveTo(170, sy + Math.sin(s) * 2.5, 340, sy - Math.cos(s) * 2.5, size, sy);
      ctx.stroke();
    }

    // Matching cylindrical log bump
    const bg = btx.createLinearGradient(0, y, 0, y + logH);
    bg.addColorStop(0.0, '#181818');
    bg.addColorStop(0.2, '#b8b8b8');
    bg.addColorStop(0.5, '#f5f5f5');
    bg.addColorStop(0.8, '#a0a0a0');
    bg.addColorStop(1.0, '#181818');
    btx.fillStyle = bg;
    btx.fillRect(0, y, size, logH);
  }
  return {
    map: configureTex(new THREE.CanvasTexture(c), 3.5, 1.5, true),
    bumpMap: configureTex(new THREE.CanvasTexture(b), 3.5, 1.5, false),
  };
}

function makeBrickPair(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#9c9286';
  ctx.fillRect(0, 0, size, size);

  const b = document.createElement('canvas');
  b.width = size;
  b.height = size;
  const btx = b.getContext('2d')!;
  btx.fillStyle = '#262626';
  btx.fillRect(0, 0, size, size);

  const bh = 28;
  const bw = 60;
  for (let row = 0; row < 10; row++) {
    const y = row * 30 + 2;
    const off = (row % 2) * 32;
    for (let col = -1; col < 5; col++) {
      const x = col * 64 + off;
      const seed = (row * 17 + col * 31 + 99) % 10;
      const r = 135 + seed * 4;
      const g = 58 + (seed % 5) * 6;
      const bl = 42 + (seed % 4) * 5;
      ctx.fillStyle = `rgb(${r},${g},${bl})`;
      ctx.fillRect(x, y, bw, bh);
      ctx.fillStyle = 'rgba(0,0,0,0.16)';
      ctx.fillRect(x, y + bh - 4, bw, 4);
      ctx.fillStyle = 'rgba(255,220,180,0.08)';
      ctx.fillRect(x, y, bw, 3);
      btx.fillStyle = '#d4d4d4';
      btx.fillRect(x, y, bw, bh);
    }
  }
  return {
    map: configureTex(new THREE.CanvasTexture(c), 2, 2.2, true),
    bumpMap: configureTex(new THREE.CanvasTexture(b), 2, 2.2, false),
  };
}

function makeTileTexture(c1: string, c2: string, grout: string, repeatX = 6, repeatY = 5): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = grout;
  ctx.fillRect(0, 0, size, size);
  const half = size / 2;
  for (let r = 0; r < 2; r++) {
    for (let col = 0; col < 2; col++) {
      ctx.fillStyle = (r + col) % 2 === 0 ? c1 : c2;
      ctx.fillRect(col * half + 3, r * half + 3, half - 6, half - 6);
      // Soft marble vein shimmer
      ctx.strokeStyle = 'rgba(130,120,110,0.14)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(col * half + 8, r * half + 20 + r * 30);
      ctx.bezierCurveTo(col * half + 48, r * half + 60, col * half + 80, r * half + 40, col * half + half - 10, r * half + half - 16);
      ctx.stroke();
    }
  }
  return configureTex(new THREE.CanvasTexture(c), repeatX, repeatY, true);
}

function makeMarbleTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#eeeae2';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 12; i++) {
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(130,136,142,0.22)' : 'rgba(168,158,144,0.18)';
    ctx.lineWidth = 1.4 + (i % 3);
    ctx.beginPath();
    const y0 = (i * 23) % 256;
    ctx.moveTo(0, y0);
    ctx.bezierCurveTo(90, y0 + 28 * Math.sin(i), 170, y0 - 24 * Math.cos(i), 256, (y0 + 50) % 256);
    ctx.stroke();
  }
  return configureTex(new THREE.CanvasTexture(c), 2, 1, true);
}

function makePersianRugTexture(primary = '#7e2422', border = '#22334a', gold = '#d9b15e'): THREE.CanvasTexture {
  const w = 512;
  const h = 384;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = primary;
  ctx.fillRect(0, 0, w, h);

  // Outer navy border
  ctx.strokeStyle = border;
  ctx.lineWidth = 42;
  ctx.strokeRect(21, 21, w - 42, h - 42);
  ctx.strokeStyle = gold;
  ctx.lineWidth = 6;
  ctx.strokeRect(46, 46, w - 92, h - 92);
  ctx.strokeRect(6, 6, w - 12, h - 12);

  // Repeating border motifs
  ctx.fillStyle = gold;
  for (let x = 32; x < w - 32; x += 28) {
    ctx.beginPath();
    ctx.arc(x, 22, 6, 0, Math.PI * 2);
    ctx.arc(x, h - 22, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let y = 32; y < h - 32; y += 28) {
    ctx.beginPath();
    ctx.arc(22, y, 6, 0, Math.PI * 2);
    ctx.arc(w - 22, y, 6, 0, Math.PI * 2);
    ctx.fill();
  }

  // Central diamond medallion
  ctx.save();
  ctx.translate(w / 2, h / 2);
  ctx.fillStyle = border;
  ctx.beginPath();
  ctx.moveTo(0, -88);
  ctx.lineTo(132, 0);
  ctx.lineTo(0, 88);
  ctx.lineTo(-132, 0);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = gold;
  ctx.lineWidth = 5;
  ctx.stroke();

  ctx.fillStyle = primary;
  ctx.beginPath();
  ctx.moveTo(0, -52);
  ctx.lineTo(78, 0);
  ctx.lineTo(0, 52);
  ctx.lineTo(-78, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = gold;
  ctx.beginPath();
  ctx.arc(0, 0, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Subtle woven noise lines
  ctx.fillStyle = 'rgba(0,0,0,0.06)';
  for (let y = 0; y < h; y += 4) ctx.fillRect(0, y, w, 1);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function makePaintingTexture(variant: 'sunset' | 'alpine' | 'autumn'): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 176;
  const ctx = c.getContext('2d')!;
  const sky = ctx.createLinearGradient(0, 0, 0, 110);
  if (variant === 'sunset') {
    sky.addColorStop(0, '#3a4a7a');
    sky.addColorStop(0.55, '#d97a54');
    sky.addColorStop(1, '#f7c873');
  } else if (variant === 'alpine') {
    sky.addColorStop(0, '#4f86b8');
    sky.addColorStop(1, '#cbe3f5');
  } else {
    sky.addColorStop(0, '#6a829e');
    sky.addColorStop(1, '#e8cfa0');
  }
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 256, 110);

  if (variant === 'sunset') {
    ctx.fillStyle = '#fff0b3';
    ctx.beginPath();
    ctx.arc(160, 74, 20, 0, Math.PI * 2);
    ctx.fill();
  }

  // Mountains
  ctx.fillStyle = variant === 'alpine' ? '#566d85' : variant === 'sunset' ? '#4a3548' : '#635346';
  ctx.beginPath();
  ctx.moveTo(0, 110);
  ctx.lineTo(54, 58);
  ctx.lineTo(118, 92);
  ctx.lineTo(185, 42);
  ctx.lineTo(256, 98);
  ctx.lineTo(256, 110);
  ctx.closePath();
  ctx.fill();

  // Snow caps on alpine
  if (variant === 'alpine') {
    ctx.fillStyle = '#f2f7fc';
    ctx.beginPath();
    ctx.moveTo(185, 42);
    ctx.lineTo(166, 62);
    ctx.lineTo(202, 60);
    ctx.closePath();
    ctx.fill();
  }

  // Lake reflection
  const water = ctx.createLinearGradient(0, 110, 0, 176);
  water.addColorStop(0, variant === 'sunset' ? '#c97852' : '#4a85a8');
  water.addColorStop(1, variant === 'sunset' ? '#2c3048' : '#1f4159');
  ctx.fillStyle = water;
  ctx.fillRect(0, 110, 256, 66);

  // Foreground pines
  ctx.fillStyle = variant === 'autumn' ? '#c96b27' : '#1e3824';
  for (let i = 0; i < 6; i++) {
    const px = 14 + i * 16 + (i > 2 ? 128 : 0);
    const ph = 42 + (i % 3) * 14;
    ctx.beginPath();
    ctx.moveTo(px, 128 - ph);
    ctx.lineTo(px - 14, 128);
    ctx.lineTo(px + 14, 128);
    ctx.closePath();
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function makeClockDialTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#f6eedc';
  ctx.beginPath();
  ctx.arc(128, 128, 122, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#c89b42';
  ctx.lineWidth = 10;
  ctx.stroke();

  const romans = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
  ctx.fillStyle = '#241a12';
  ctx.font = 'bold 26px serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
    ctx.fillText(romans[i], 128 + Math.cos(a) * 90, 128 + Math.sin(a) * 90);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeBarometerDialTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#f4ebd9';
  ctx.beginPath();
  ctx.arc(128, 128, 120, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#b88b35';
  ctx.lineWidth = 10;
  ctx.stroke();
  ctx.fillStyle = '#2a221b';
  ctx.font = 'bold 18px serif';
  ctx.textAlign = 'center';
  ctx.fillText('БУРЯ', 68, 146);
  ctx.fillText('КЛЁВ', 128, 56);
  ctx.fillText('ШТИЛЬ', 188, 146);
  ctx.strokeStyle = '#b3382e';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(128, 128);
  ctx.lineTo(148, 64);
  ctx.stroke();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeBlueprintTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 384;
  c.height = 224;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#1b4778';
  ctx.fillRect(0, 0, 384, 224);
  ctx.strokeStyle = 'rgba(180,220,255,0.22)';
  ctx.lineWidth = 1;
  for (let x = 0; x < 384; x += 24) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 224); ctx.stroke();
  }
  for (let y = 0; y < 224; y += 24) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(384, y); ctx.stroke();
  }
  ctx.strokeStyle = '#dff2ff';
  ctx.lineWidth = 3;
  // Sketch of fishing rod & reel schematic
  ctx.beginPath(); ctx.moveTo(30, 175); ctx.quadraticCurveTo(180, 120, 352, 46); ctx.stroke();
  ctx.beginPath(); ctx.arc(100, 152, 22, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(275, 160, 48, 22, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#dff2ff';
  ctx.font = 'bold 16px monospace';
  ctx.fillText('СХЕМА ОКЕАН. СНАСТИ 5000 КГ', 26, 28);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// ───────────────────── MAIN 2x GRAND HOUSE INTERIOR BUILDER ─────────────────────

export function buildHouseInterior3D(isSoftwareGl: boolean, maxAnisotropy = 4): HouseInteriorRig {
  const group = new THREE.Group();
  group.position.copy(HOUSE_INTERIOR_OFFSET);
  group.visible = false;

  const parquet = makeParquetPair();
  const logWall = makeLogWallPair();
  const brick = makeBrickPair();
  const kitchenTile = makeTileTexture('#ebe4d6', '#3d4045', '#8c8375', 8, 6);
  const spaTile = makeTileTexture('#d8e6ea', '#8ab8c4', '#5c7c85', 8, 6);
  const marbleTex = makeMarbleTexture();
  const persianRed = makePersianRugTexture('#7e2422', '#203047', '#d9b15e');
  const persianNavy = makePersianRugTexture('#1e3a54', '#5e2f2b', '#e0be70');
  const persianEmerald = makePersianRugTexture('#1f4c3d', '#4d3622', '#e0c078');
  const clockDialTex = makeClockDialTexture();
  const baroDialTex = makeBarometerDialTexture();
  const blueprintTex = makeBlueprintTexture();
  const paintSunset = makePaintingTexture('sunset');
  const paintAlpine = makePaintingTexture('alpine');
  const paintAutumn = makePaintingTexture('autumn');

  // Shared PBR Materials
  const floorMat = new THREE.MeshStandardMaterial({
    map: parquet.map,
    bumpMap: parquet.bumpMap,
    bumpScale: 0.04,
    roughness: 0.56,
    metalness: 0.04,
  });
  const wallMat = new THREE.MeshStandardMaterial({
    map: logWall.map,
    bumpMap: logWall.bumpMap,
    bumpScale: 0.06,
    roughness: 0.82,
  });
  const beamMat = new THREE.MeshStandardMaterial({ color: 0x3f2614, roughness: 0.82 });
  const walnutMat = new THREE.MeshStandardMaterial({ color: 0x52301a, roughness: 0.45, metalness: 0.06 });
  const oakMat = new THREE.MeshStandardMaterial({ color: 0x9e6d3d, roughness: 0.55 });
  const brickMat = new THREE.MeshStandardMaterial({
    map: brick.map,
    bumpMap: brick.bumpMap,
    bumpScale: 0.05,
    roughness: 0.9,
  });
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x6b6a67, roughness: 0.88, flatShading: true });
  const marbleMat = new THREE.MeshStandardMaterial({ map: marbleTex, roughness: 0.18, metalness: 0.06 });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x26292e, roughness: 0.34, metalness: 0.88 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xd9a84e, roughness: 0.24, metalness: 0.92 });
  const copperMat = new THREE.MeshStandardMaterial({ color: 0xc97442, roughness: 0.26, metalness: 0.88 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xdce4ea, roughness: 0.16, metalness: 0.95 });
  const leatherMat = new THREE.MeshStandardMaterial({ color: 0x4f2b1a, roughness: 0.52 });
  const linenMat = new THREE.MeshStandardMaterial({ color: 0xf4ece0, roughness: 0.88 });
  // Crystal-clear real transparent architectural glass so the player sees the LIVE 3D world outside!
  const windowMat = new THREE.MeshStandardMaterial({
    color: 0xdff4ff,
    transparent: true,
    opacity: 0.14,
    depthWrite: false,
    roughness: 0.08,
    metalness: 0.22,
    side: THREE.DoubleSide,
  });
  const panoramicMat = new THREE.MeshStandardMaterial({
    color: 0xd6f2ff,
    transparent: true,
    opacity: 0.11,
    depthWrite: false,
    roughness: 0.06,
    metalness: 0.25,
    side: THREE.DoubleSide,
  });

  const W = HOUSE_HALF_W * 2; // 17.2
  const D = HOUSE_HALF_D * 2; // 14.4
  const H = HOUSE_HEIGHT; // 3.85

  // Shared Floor 1 base slab
  const floor = new THREE.Mesh(new THREE.BoxGeometry(W + 0.6, 0.24, D + 0.6), floorMat);
  floor.position.y = -0.12;
  floor.receiveShadow = true;

  // Helper to attach wall segments to a chosen parent group
  const makeWallIn = (parent: THREE.Group, w: number, h: number, d: number, x: number, y: number, z: number) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
    m.position.set(x, y, z);
    m.receiveShadow = true;
    parent.add(m);
    return m;
  };

  // Permanent waist-high sill perimeter (all floors 1..10) + West elevator shaft surround
  const SILL_H = 0.82;
  makeWallIn(group, W + 0.7, SILL_H, 0.36, 0, SILL_H / 2, -HOUSE_HALF_D); // North sill
  makeWallIn(group, W + 0.7, SILL_H, 0.36, 0, SILL_H / 2, HOUSE_HALF_D); // South sill
  makeWallIn(group, 0.36, SILL_H, 7.66, -HOUSE_HALF_W, SILL_H / 2, -3.37); // West north of elevator
  makeWallIn(group, 0.36, SILL_H, 4.78, -HOUSE_HALF_W, SILL_H / 2, 4.81); // West south of elevator
  makeWallIn(group, 0.36, SILL_H, D + 0.6, HOUSE_HALF_W, SILL_H / 2, 0); // East sill
  // Solid elevator doorway lintel & narrow jamb piers (keeps Art-Deco elevator cleanly framed on every floor)
  makeWallIn(group, 0.36, H - 2.75, 2.36, -HOUSE_HALF_W, 2.75 + (H - 2.75) / 2, HOUSE_ELEV_Z);
  makeWallIn(group, 0.36, 2.75, 0.28, -HOUSE_HALF_W, 1.375, 0.32);
  makeWallIn(group, 0.36, 2.75, 0.28, -HOUSE_HALF_W, 1.375, 2.56);

  // Header lintel band for enclosed floors (1..9) — hidden on open-air Floor 10 rooftop!
  const headerBandGroup = new THREE.Group();
  const HDR_H = H - 3.38; // 0.47
  const HDR_Y = 3.38 + HDR_H / 2;
  makeWallIn(headerBandGroup, W + 0.7, HDR_H, 0.36, 0, HDR_Y, -HOUSE_HALF_D);
  makeWallIn(headerBandGroup, W + 0.7, HDR_H, 0.36, 0, HDR_Y, HOUSE_HALF_D);
  makeWallIn(headerBandGroup, 0.36, HDR_H, 7.66, -HOUSE_HALF_W, HDR_Y, -3.37);
  makeWallIn(headerBandGroup, 0.36, HDR_H, 4.78, -HOUSE_HALF_W, HDR_Y, 4.81);
  makeWallIn(headerBandGroup, 0.36, HDR_H, D + 0.6, HOUSE_HALF_W, HDR_Y, 0);
  group.add(headerBandGroup);

  // Floor 1 solid upper log walls with REAL cut-out window openings (North x=±2.6, East z=-2.4)
  const floor1WallsGroup = new THREE.Group();
  // North wall (z = -7.2) with two 2.8m x 1.75m open windows centered at x=-2.6 & x=+2.6, y=2.15 (bottom 1.275, top 3.025)
  makeWallIn(floor1WallsGroup, W + 0.7, 1.275 - SILL_H, 0.36, 0, (1.275 + SILL_H) / 2, -HOUSE_HALF_D);
  makeWallIn(floor1WallsGroup, W + 0.7, 3.38 - 3.025, 0.36, 0, (3.38 + 3.025) / 2, -HOUSE_HALF_D);
  makeWallIn(floor1WallsGroup, 4.6, 1.75, 0.36, -6.3, 2.15, -HOUSE_HALF_D); // left of left win (-8.6..-4.0)
  makeWallIn(floor1WallsGroup, 2.4, 1.75, 0.36, 0, 2.15, -HOUSE_HALF_D); // center pillar (-1.2..+1.2)
  makeWallIn(floor1WallsGroup, 4.6, 1.75, 0.36, 6.3, 2.15, -HOUSE_HALF_D); // right of right win (4.0..8.6)
  // South wall (solid on Floor 1 behind double front door)
  makeWallIn(floor1WallsGroup, W + 0.7, 3.38 - SILL_H, 0.36, 0, (3.38 + SILL_H) / 2, HOUSE_HALF_D);
  // West wall north & south of elevator
  makeWallIn(floor1WallsGroup, 0.36, 3.38 - SILL_H, 7.66, -HOUSE_HALF_W, (3.38 + SILL_H) / 2, -3.37);
  makeWallIn(floor1WallsGroup, 0.36, 3.38 - SILL_H, 4.78, -HOUSE_HALF_W, (3.38 + SILL_H) / 2, 4.81);
  // East wall (x = +8.6) with 2.6m x 1.7m open window centered at z=-2.4, y=2.15 (bottom 1.30, top 3.00)
  makeWallIn(floor1WallsGroup, 0.36, 1.3 - SILL_H, D + 0.6, HOUSE_HALF_W, (1.3 + SILL_H) / 2, 0);
  makeWallIn(floor1WallsGroup, 0.36, 3.38 - 3.0, D + 0.6, HOUSE_HALF_W, (3.38 + 3.0) / 2, 0);
  makeWallIn(floor1WallsGroup, 0.36, 1.7, 3.5, HOUSE_HALF_W, 2.15, -5.45); // -7.2..-3.7
  makeWallIn(floor1WallsGroup, 0.36, 1.7, 8.3, HOUSE_HALF_W, 2.15, 3.05); // -1.1..+7.2

  // Corner structural timber posts (slim & crisp so view stays wide open!)
  for (const [px, pz] of [
    [-HOUSE_HALF_W + 0.16, -HOUSE_HALF_D + 0.16],
    [HOUSE_HALF_W - 0.16, -HOUSE_HALF_D + 0.16],
    [-HOUSE_HALF_W + 0.16, HOUSE_HALF_D - 0.16],
    [HOUSE_HALF_W - 0.16, HOUSE_HALF_D - 0.16],
  ]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.32, H + 0.1, 0.32), beamMat);
    post.position.set(px, H / 2, pz);
    headerBandGroup.add(post);
  }

  // Floors 2..9 full 360° real transparent glass walls + slim steel mullions
  const upperGlassGroup = new THREE.Group();
  const glassH = 3.38 - SILL_H; // 2.56
  const glassY = SILL_H + glassH / 2;
  const gN = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.4, glassH), panoramicMat);
  gN.position.set(0, glassY, -HOUSE_HALF_D + 0.08);
  const gS = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.4, glassH), panoramicMat);
  gS.position.set(0, glassY, HOUSE_HALF_D - 0.08);
  const gE = new THREE.Mesh(new THREE.PlaneGeometry(D - 0.4, glassH), panoramicMat);
  gE.rotation.y = Math.PI / 2;
  gE.position.set(HOUSE_HALF_W - 0.08, glassY, 0);
  const gWN = new THREE.Mesh(new THREE.PlaneGeometry(7.2, glassH), panoramicMat);
  gWN.rotation.y = Math.PI / 2;
  gWN.position.set(-HOUSE_HALF_W + 0.08, glassY, -3.42);
  const gWS = new THREE.Mesh(new THREE.PlaneGeometry(4.4, glassH), panoramicMat);
  gWS.rotation.y = Math.PI / 2;
  gWS.position.set(-HOUSE_HALF_W + 0.08, glassY, 4.82);
  upperGlassGroup.add(gN, gS, gE, gWN, gWS);
  // Slim steel mullions around N/S/E so glass reads as real architecture
  for (const mx of [-5.6, -2.8, 0, 2.8, 5.6]) {
    const mN = new THREE.Mesh(new THREE.BoxGeometry(0.08, glassH + 0.06, 0.12), ironMat);
    mN.position.set(mx, glassY, -HOUSE_HALF_D + 0.08);
    const mS = mN.clone();
    mS.position.z = HOUSE_HALF_D - 0.08;
    upperGlassGroup.add(mN, mS);
  }
  for (const mz of [-4.4, -1.6, 1.2, 4.0]) {
    const mE = new THREE.Mesh(new THREE.BoxGeometry(0.12, glassH + 0.06, 0.08), ironMat);
    mE.position.set(HOUSE_HALF_W - 0.08, glassY, mz);
    upperGlassGroup.add(mE);
  }
  upperGlassGroup.visible = false;
  group.add(upperGlassGroup);

  // Floor 10 open-air rooftop glass sky-railing (y: 0.82..1.48) with chrome cap rail — 360° unobstructed lake & sky view!
  const rooftopRailGroup = new THREE.Group();
  const railH = 0.66;
  const railY = SILL_H + railH / 2;
  const rGlassN = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.4, railH), panoramicMat);
  rGlassN.position.set(0, railY, -HOUSE_HALF_D + 0.06);
  const rGlassS = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.4, railH), panoramicMat);
  rGlassS.position.set(0, railY, HOUSE_HALF_D - 0.06);
  const rGlassE = new THREE.Mesh(new THREE.PlaneGeometry(D - 0.4, railH), panoramicMat);
  rGlassE.rotation.y = Math.PI / 2;
  rGlassE.position.set(HOUSE_HALF_W - 0.06, railY, 0);
  const rGlassWN = new THREE.Mesh(new THREE.PlaneGeometry(7.2, railH), panoramicMat);
  rGlassWN.rotation.y = Math.PI / 2;
  rGlassWN.position.set(-HOUSE_HALF_W + 0.06, railY, -3.42);
  const rGlassWS = new THREE.Mesh(new THREE.PlaneGeometry(4.4, railH), panoramicMat);
  rGlassWS.rotation.y = Math.PI / 2;
  rGlassWS.position.set(-HOUSE_HALF_W + 0.06, railY, 4.82);
  const railCapMat = new THREE.MeshStandardMaterial({ color: 0xd8dfe8, roughness: 0.25, metalness: 0.78 });
  const capN = new THREE.Mesh(new THREE.BoxGeometry(W + 0.2, 0.08, 0.14), railCapMat);
  capN.position.set(0, SILL_H + railH + 0.04, -HOUSE_HALF_D + 0.06);
  const capS = capN.clone();
  capS.position.z = HOUSE_HALF_D - 0.06;
  const capE = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, D + 0.2), railCapMat);
  capE.position.set(HOUSE_HALF_W - 0.06, SILL_H + railH + 0.04, 0);
  rooftopRailGroup.add(rGlassN, rGlassS, rGlassE, rGlassWN, rGlassWS, capN, capS, capE);
  rooftopRailGroup.visible = false;
  group.add(rooftopRailGroup);

  // Lofted ceiling with heavy timber cross-beams & recessed trim (hidden on Floor 10 open rooftop!)
  const ceilingGroup = new THREE.Group();
  const ceiling = new THREE.Mesh(new THREE.BoxGeometry(W + 0.8, 0.22, D + 0.8), beamMat);
  ceiling.position.y = H + 0.11;
  ceilingGroup.add(ceiling);
  for (const bz of [-4.8, -1.6, 1.6, 4.8]) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(W + 0.2, 0.3, 0.32), walnutMat);
    beam.position.set(0, H - 0.15, bz);
    ceilingGroup.add(beam);
  }
  group.add(ceilingGroup);

  // Ambient + subtle hemisphere fill inside the grand lodge
  const interiorAmbient = new THREE.AmbientLight(0xffe6c2, 0.46);
  const interiorHemi = new THREE.HemisphereLight(0xfff1d6, 0x3b2a1c, 0.36);
  group.add(interiorAmbient, interiorHemi);

  // Helper: real open framed window with crystal-clear glass pane, sill, mullions & curtains!
  const makeFramedWindow = (parent: THREE.Group, x: number, y: number, z: number, ry = 0, w = 2.6, h = 1.65) => {
    const wg = new THREE.Group();
    wg.position.set(x, y, z);
    wg.rotation.y = ry;
    // Open hollow 4-sided window frame (zero blocking back face!)
    const fTop = new THREE.Mesh(new THREE.BoxGeometry(w + 0.32, 0.16, 0.42), walnutMat);
    fTop.position.set(0, h / 2 + 0.08, 0);
    const fBot = new THREE.Mesh(new THREE.BoxGeometry(w + 0.44, 0.14, 0.5), beamMat);
    fBot.position.set(0, -h / 2 - 0.07, 0.04);
    const fL = new THREE.Mesh(new THREE.BoxGeometry(0.16, h + 0.04, 0.42), walnutMat);
    fL.position.set(-w / 2 - 0.08, 0, 0);
    const fR = fL.clone();
    fR.position.x = w / 2 + 0.08;
    const clearGlass = new THREE.Mesh(new THREE.PlaneGeometry(w, h), windowMat);
    clearGlass.position.z = 0;
    const mV = new THREE.Mesh(new THREE.BoxGeometry(0.06, h + 0.02, 0.08), walnutMat);
    const mH = new THREE.Mesh(new THREE.BoxGeometry(w + 0.02, 0.06, 0.08), walnutMat);
    // Draped velvet curtains flanking the window!
    const curtMat = new THREE.MeshStandardMaterial({ color: 0x6b2824, roughness: 0.9 });
    const cL = new THREE.Mesh(new THREE.BoxGeometry(0.42, h + 0.58, 0.14), curtMat);
    cL.position.set(-w / 2 - 0.24, -0.06, 0.22);
    const cR = cL.clone();
    cR.position.x = w / 2 + 0.24;
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, w + 1.15, 8), brassMat);
    rod.rotation.z = Math.PI / 2;
    rod.position.set(0, h / 2 + 0.26, 0.24);
    wg.add(fTop, fBot, fL, fR, clearGlass, mV, mH, cL, cR, rod);
    parent.add(wg);
  };

  // Helper: framed oil painting
  const makePainting = (parent: THREE.Group, tex: THREE.CanvasTexture, x: number, y: number, z: number, ry = 0, w = 2.0, h = 1.38) => {
    const pg = new THREE.Group();
    pg.position.set(x, y, z);
    pg.rotation.y = ry;
    const frame = new THREE.Mesh(new THREE.BoxGeometry(w + 0.2, h + 0.2, 0.09), brassMat);
    const art = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.05), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.65 }));
    art.position.z = 0.04;
    pg.add(frame, art);
    parent.add(pg);
  };

  // Helper: lush indoor potted plant
  const makeIndoorPlant = (px: number, pz: number, scale = 1) => {
    const pg = new THREE.Group();
    pg.position.set(px, 0, pz);
    pg.scale.setScalar(scale);
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.24, 0.58, 10), new THREE.MeshStandardMaterial({ color: 0xb86d46, roughness: 0.85 }));
    pot.position.y = 0.29;
    const soil = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.06, 10), new THREE.MeshStandardMaterial({ color: 0x382518, roughness: 0.98 }));
    soil.position.y = 0.56;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.075, 1.15, 7), beamMat);
    stem.position.y = 1.05;
    pg.add(pot, soil, stem);
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x3c8f52, roughness: 0.72 });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const frond = new THREE.Mesh(new THREE.ConeGeometry(0.24, 1.05, 5), leafMat);
      frond.position.set(Math.cos(a) * 0.32, 1.62 + (i % 2) * 0.14, Math.sin(a) * 0.32);
      frond.rotation.z = -Math.cos(a) * 0.82;
      frond.rotation.x = Math.sin(a) * 0.82;
      pg.add(frond);
    }
    return pg;
  };

  // ═══════════════════ FLOOR 1: GRAND LIVING HALL, HEARTH & MASTER SUITE ═══════════════════
  const floor1Group = new THREE.Group();
  floor1Group.add(floor, floor1WallsGroup);

  // Back & side grand curtained windows
  makeFramedWindow(floor1Group, -2.6, 2.15, -HOUSE_HALF_D + 0.2, 0, 2.8, 1.75);
  makeFramedWindow(floor1Group, 2.6, 2.15, -HOUSE_HALF_D + 0.2, 0, 2.8, 1.75);
  makeFramedWindow(floor1Group, HOUSE_HALF_W - 0.2, 2.15, -2.4, -Math.PI / 2, 2.6, 1.7);

  // Framed oil paintings on walls
  makePainting(floor1Group, paintSunset, 0, 2.25, -HOUSE_HALF_D + 0.22, 0, 1.9, 1.25);
  makePainting(floor1Group, paintAlpine, -HOUSE_HALF_W + 0.22, 2.2, -3.5, Math.PI / 2, 2.1, 1.4);
  makePainting(floor1Group, paintAutumn, HOUSE_HALF_W - 0.22, 2.2, 2.4, -Math.PI / 2, 2.0, 1.35);

  // Grand double front doors on South wall
  const doorArch = new THREE.Mesh(new THREE.BoxGeometry(2.75, 2.75, 0.2), walnutMat);
  doorArch.position.set(0, 1.38, HOUSE_HALF_D - 0.22);
  const doorPivot = new THREE.Group();
  doorPivot.position.set(-1.15, 1.3, HOUSE_HALF_D - 0.22);
  const doorPanelL = new THREE.Mesh(new THREE.BoxGeometry(1.14, 2.55, 0.14), walnutMat);
  doorPanelL.position.set(0.57, 0, 0);
  const knobL = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 10), brassMat);
  knobL.position.set(0.98, -0.05, -0.11);
  doorPivot.add(doorPanelL, knobL);

  const doorPivotR = new THREE.Group();
  doorPivotR.position.set(1.15, 1.3, HOUSE_HALF_D - 0.22);
  const doorPanelR = new THREE.Mesh(new THREE.BoxGeometry(1.14, 2.55, 0.14), walnutMat);
  doorPanelR.position.set(-0.57, 0, 0);
  const knobR = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 10), brassMat);
  knobR.position.set(-0.98, -0.05, -0.11);
  doorPivotR.add(doorPanelR, knobR);

  const welcomeMat = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 0.03, 1.15),
    new THREE.MeshStandardMaterial({ color: 0x8a5b32, roughness: 0.96, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }),
  );
  welcomeMat.position.set(0, 0.015, 6.1);
  const doorLabel = makeLabelSprite('E · ВЫЙТИ НА УЛИЦУ', '#f5d27a');
  doorLabel.position.set(0, 2.95, 6.4);
  doorLabel.scale.set(2.8, 0.62, 1);
  floor1Group.add(doorArch, doorPivot, doorPivotR, welcomeMat, doorLabel);

  // Giant Persian Wool Rug in the central living hall (zero z-fight!)
  const rug1 = new THREE.Mesh(
    new THREE.BoxGeometry(6.8, 0.03, 5.0),
    new THREE.MeshStandardMaterial({ map: persianRed, roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }),
  );
  rug1.position.set(0.2, 0.02, -1.2);
  floor1Group.add(rug1);

  // --- MASTER CANOPY BED (North-West Suite) ---
  const bedPos = new THREE.Vector3(-5.6, 0, -4.3);
  const bedGroup = new THREE.Group();
  bedGroup.position.copy(bedPos);
  const bedBase = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.44, 2.35), walnutMat);
  bedBase.position.y = 0.28;
  const bedHead = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.85, 2.48), walnutMat);
  bedHead.position.set(-1.46, 0.98, 0);
  const bedTuft = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.25, 2.1), new THREE.MeshStandardMaterial({ color: 0x5c2c2c, roughness: 0.85 }));
  bedTuft.position.set(-1.32, 1.05, 0);
  // Four turned canopy posts + overhead frame
  for (const [px, pz] of [[-1.46, -1.12], [1.46, -1.12], [-1.46, 1.12], [1.46, 1.12]]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 2.55, 8), walnutMat);
    p.position.set(px, 1.28, pz);
    bedGroup.add(p);
  }
  const cTopN = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.1, 0.1), walnutMat);
  cTopN.position.set(0, 2.52, -1.12);
  const cTopS = cTopN.clone();
  cTopS.position.z = 1.12;
  const cTopW = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 2.34), walnutMat);
  cTopW.position.set(-1.46, 2.52, 0);
  const cTopE = cTopW.clone();
  cTopE.position.x = 1.46;
  const mattress = new THREE.Mesh(new THREE.BoxGeometry(2.85, 0.34, 2.15), linenMat);
  mattress.position.set(0.06, 0.62, 0);
  const quilt = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.38, 2.22), new THREE.MeshStandardMaterial({ color: 0x992e2e, roughness: 0.88 }));
  quilt.position.set(0.48, 0.64, 0);
  const throwBlanket = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.41, 2.24), new THREE.MeshStandardMaterial({ color: 0xe3b868, roughness: 0.9 }));
  throwBlanket.position.set(1.12, 0.65, 0);
  const pillow1 = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.2, 0.88), linenMat);
  pillow1.position.set(-0.95, 0.86, -0.5);
  const pillow2 = pillow1.clone();
  pillow2.position.z = 0.5;
  // Two matching nightstands with glowing warm bedside lamps
  for (const nz of [-1.58, 1.58]) {
    const ns = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.65, 0.62), walnutMat);
    ns.position.set(-1.12, 0.32, nz);
    const lStem = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.12, 0.38, 8), brassMat);
    lStem.position.set(-1.12, 0.84, nz);
    const lShade = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.24, 0.28, 10), new THREE.MeshStandardMaterial({ color: 0xffe6b3, emissive: 0xffc66b, emissiveIntensity: 1.5 }));
    lShade.position.set(-1.12, 1.12, nz);
    bedGroup.add(ns, lStem, lShade);
  }
  const bedLabel = makeLabelSprite('E · ЛЕЧЬ СПАТЬ', '#a8d1ff');
  bedLabel.position.set(0, 2.9, 0);
  bedLabel.scale.set(2.5, 0.56, 1);
  bedGroup.add(bedBase, bedHead, bedTuft, cTopN, cTopS, cTopW, cTopE, mattress, quilt, throwBlanket, pillow1, pillow2, bedLabel);
  floor1Group.add(bedGroup);

  // --- GRAND BRICK FIREPLACE & HEARTH (North-East Wall) ---
  const fireplacePos = new THREE.Vector3(5.6, 0, -5.6);
  const stoveGroup = new THREE.Group();
  stoveGroup.position.set(5.6, 0, -6.25);
  const hearthSlab = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.14, 1.85), stoneMat);
  hearthSlab.position.set(0, 0.07, 0.35);
  const fpBody = new THREE.Mesh(new THREE.BoxGeometry(2.85, 2.25, 1.35), brickMat);
  fpBody.position.y = 1.12;
  const fpChimney = new THREE.Mesh(new THREE.BoxGeometry(1.45, 2.1, 0.95), brickMat);
  fpChimney.position.set(0, 3.05, -0.15);
  const mantle = new THREE.Mesh(new THREE.BoxGeometry(3.15, 0.18, 1.52), walnutMat);
  mantle.position.set(0, 2.28, 0.06);
  // Dark firebox niche + stacked logs + grate
  const fpHole = new THREE.Mesh(new THREE.BoxGeometry(1.45, 1.1, 0.2), new THREE.MeshStandardMaterial({ color: 0x1a120e, roughness: 0.98 }));
  fpHole.position.set(0, 0.72, 0.62);
  for (const lx of [-0.3, 0, 0.3]) {
    const fLog = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.72, 6), beamMat);
    fLog.rotation.z = Math.PI / 2;
    fLog.position.set(lx * 0.4, 0.3, 0.68);
    stoveGroup.add(fLog);
  }
  const embersMat = new THREE.MeshStandardMaterial({ color: 0xff5a00, emissive: 0xff4500, emissiveIntensity: 2.2 });
  const embers = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.12, 0.36), embersMat);
  embers.position.set(0, 0.24, 0.68);
  // Animated flame tongues
  const stoveFlames: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) {
    const fl = new THREE.Mesh(
      new THREE.ConeGeometry(0.16 - i * 0.02, 0.56 - (i % 2) * 0.14, 6),
      new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0xffd24d : 0xff7b26 }),
    );
    fl.position.set(-0.36 + i * 0.24, 0.55, 0.7);
    stoveGroup.add(fl);
    stoveFlames.push(fl);
  }
  // Brass candlesticks on mantlepiece
  for (const cx of [-1.05, 1.05]) {
    const cs = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.11, 0.34, 8), brassMat);
    cs.position.set(cx, 2.54, 0.12);
    const cd = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.22, 6), linenMat);
    cd.position.set(cx, 2.8, 0.12);
    stoveGroup.add(cs, cd);
  }
  stoveGroup.add(hearthSlab, fpBody, fpChimney, mantle, fpHole, embers);
  const fireLight = !isSoftwareGl ? new THREE.PointLight(0xff8c38, 18, 18, 2) : null;
  if (fireLight) {
    fireLight.position.set(5.6, 1.25, -4.8);
    floor1Group.add(fireLight);
  }
  floor1Group.add(stoveGroup);

  // --- COZY CHESTERFIELD LOUNGE IN FRONT OF FIREPLACE ---
  const chesterSofa = new THREE.Group();
  chesterSofa.position.set(4.5, 0, -2.55);
  chesterSofa.rotation.y = 0.28;
  const csSeat = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.45, 1.05), leatherMat);
  csSeat.position.y = 0.35;
  const csBack = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.78, 0.28), leatherMat);
  csBack.position.set(0, 0.82, 0.44);
  const csArmL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.62, 1.08), leatherMat);
  csArmL.position.set(-1.32, 0.62, 0);
  const csArmR = csArmL.clone();
  csArmR.position.x = 1.32;
  chesterSofa.add(csSeat, csBack, csArmL, csArmR);
  floor1Group.add(chesterSofa);

  // --- GRAND OAK DINING TABLE & 6 CHAIRS (Center Living Hall) ---
  const tableGroup = new THREE.Group();
  tableGroup.position.set(0.2, 0, -1.2);
  const dtTop = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.14, 1.85), oakMat);
  dtTop.position.y = 0.82;
  tableGroup.add(dtTop);
  for (const [lx, lz] of [[-1.62, -0.72], [1.62, -0.72], [-1.62, 0.72], [1.62, 0.72]]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.07, 0.8, 8), walnutMat);
    leg.position.set(lx, 0.4, lz);
    tableGroup.add(leg);
  }
  // Plates, mugs & centerpiece fruit bowl
  for (const px of [-1.1, 0, 1.1]) {
    for (const pz of [-0.52, 0.52]) {
      const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.19, 0.04, 12), linenMat);
      plate.position.set(px, 0.91, pz);
      tableGroup.add(plate);
    }
  }
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.16, 0.14, 12), brassMat);
  bowl.position.set(0, 0.96, 0);
  const apple1 = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), new THREE.MeshStandardMaterial({ color: 0xc93a2e }));
  apple1.position.set(-0.07, 1.05, 0.04);
  const apple2 = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), new THREE.MeshStandardMaterial({ color: 0x7cb843 }));
  apple2.position.set(0.08, 1.05, -0.04);
  tableGroup.add(bowl, apple1, apple2);

  for (const cz of [-1.25, 1.25]) {
    for (const cx of [-1.1, 0, 1.1]) {
      const chSeat = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.48, 0.52), walnutMat);
      chSeat.position.set(cx, 0.24, cz);
      const chBack = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.62, 0.1), walnutMat);
      chBack.position.set(cx, 0.72, cz + (cz > 0 ? 0.22 : -0.22));
      tableGroup.add(chSeat, chBack);
    }
  }
  floor1Group.add(tableGroup);

  // --- GRANDFATHER CLOCK (South-West beside entrance) ---
  const clockPos = new THREE.Vector3(-4.2, 0, 6.2);
  const gfClock = new THREE.Group();
  gfClock.position.set(-4.2, 0, 6.65);
  gfClock.rotation.y = Math.PI;
  const clBase = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.62, 0.58), walnutMat);
  clBase.position.y = 0.31;
  const clTrunk = new THREE.Mesh(new THREE.BoxGeometry(0.76, 1.55, 0.46), walnutMat);
  clTrunk.position.y = 1.38;
  const clHead = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.78, 0.54), walnutMat);
  clHead.position.y = 2.48;
  const clDial = new THREE.Mesh(new THREE.CircleGeometry(0.32, 18), new THREE.MeshBasicMaterial({ map: clockDialTex }));
  clDial.position.set(0, 2.48, 0.28);
  const clockHandH = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.16, 0.02), ironMat);
  clockHandH.geometry.translate(0, 0.07, 0);
  clockHandH.position.set(0, 2.48, 0.3);
  const clockHandM = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.23, 0.02), ironMat);
  clockHandM.geometry.translate(0, 0.1, 0);
  clockHandM.position.set(0, 2.48, 0.31);
  const clockPendulum = new THREE.Group();
  clockPendulum.position.set(0, 1.95, 0.24);
  const pendRod = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.75, 0.02), brassMat);
  pendRod.position.y = -0.38;
  const pendBob = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.04, 12), brassMat);
  pendBob.rotation.x = Math.PI / 2;
  pendBob.position.y = -0.78;
  clockPendulum.add(pendRod, pendBob);
  gfClock.add(clBase, clTrunk, clHead, clDial, clockHandH, clockHandM, clockPendulum);
  floor1Group.add(gfClock);

  // --- IRON-BOUND TREASURE CHEST (South-East Corner) ---
  const chestPos = new THREE.Vector3(6.6, 0, 5.4);
  const chestGroup = new THREE.Group();
  chestGroup.position.copy(chestPos);
  const cBody = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.85, 2.2), walnutMat);
  cBody.position.y = 0.42;
  const cLid = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.24, 2.24), beamMat);
  cLid.position.y = 0.94;
  for (const sz of [-0.68, 0.68]) {
    const strap = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.96, 0.12), ironMat);
    strap.position.set(0, 0.56, sz);
    chestGroup.add(strap);
  }
  const cLock = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.22, 0.18), brassMat);
  cLock.position.set(-0.74, 0.78, 0);
  chestGroup.add(cBody, cLid, cLock);
  floor1Group.add(chestGroup);

  // --- ALWAYS-PRESENT GRAND CRAFTING WORKBENCH (East Wall) ---
  const workbenchPos = new THREE.Vector3(6.8, 0, 1.4);
  const workbench = new THREE.Group();
  workbench.position.copy(workbenchPos);
  const wbTop = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.14, 3.2), oakMat);
  wbTop.position.y = 0.94;
  workbench.add(wbTop);
  for (const [lx, lz] of [[-0.6, -1.35], [0.6, -1.35], [-0.6, 1.35], [0.6, 1.35]]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.92, 0.14), walnutMat);
    leg.position.set(lx, 0.46, lz);
    workbench.add(leg);
  }
  const vise = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.26, 0.36), ironMat);
  vise.position.set(-0.55, 1.12, -1.1);
  const wbLabel = makeLabelSprite('E · УЛУЧШИТЬ ДОМ', '#9be8b0');
  wbLabel.position.set(0, 1.95, 0);
  wbLabel.scale.set(2.5, 0.58, 1);
  workbench.add(vise, wbLabel);
  floor1Group.add(workbench);

  // --- GRAND WROUGHT-IRON CHANDELIER & WARM CENTRAL LIGHT ---
  const lampGroup = new THREE.Group();
  const chanChain = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.15, 6), ironMat);
  chanChain.position.set(0.2, H - 0.58, -1.2);
  const chanRing = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.06, 8, 20), ironMat);
  chanRing.rotation.x = Math.PI / 2;
  chanRing.position.set(0.2, H - 1.12, -1.2);
  const chandelierBulbMat = new THREE.MeshStandardMaterial({ color: 0xfff0c2, emissive: 0xffc857, emissiveIntensity: 2.2, roughness: 0.2 });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), chandelierBulbMat);
    bulb.position.set(0.2 + Math.cos(a) * 1.05, H - 0.98, -1.2 + Math.sin(a) * 1.05);
    lampGroup.add(bulb);
  }
  lampGroup.add(chanChain, chanRing);
  const lampLight = !isSoftwareGl ? new THREE.PointLight(0xffd27a, 24, 28, 1.5) : null;
  if (lampLight) {
    lampLight.position.set(0.2, H - 1.25, -1.2);
    group.add(lampLight);
  }
  floor1Group.add(lampGroup, makeIndoorPlant(-7.2, 5.8, 1.15), makeIndoorPlant(7.1, -5.8, 1.15));

  // --- 4 Real 3D Trophy Plaques on Walls ---
  const trophyMeshes: THREE.Mesh[] = [];
  const plaquePositions: [number, number, number, number][] = [
    [-4.8, 2.35, -HOUSE_HALF_D + 0.22, 0],
    [0.0, 3.05, -HOUSE_HALF_D + 0.22, 0],
    [HOUSE_HALF_W - 0.22, 2.45, -5.2, -Math.PI / 2],
    [HOUSE_HALF_W - 0.22, 2.45, 5.1, -Math.PI / 2],
  ];
  for (const [px, py, pz, ry] of plaquePositions) {
    const pg = new THREE.Group();
    pg.position.set(px, py, pz);
    pg.rotation.y = ry;
    const plaque = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.65, 0.1), walnutMat);
    const fishMesh = new THREE.Mesh(
      new THREE.BoxGeometry(1.08, 0.3, 0.16),
      new THREE.MeshStandardMaterial({ color: 0x6ea8d6, roughness: 0.28, metalness: 0.35 }),
    );
    fishMesh.position.z = 0.08;
    fishMesh.visible = false;
    pg.add(plaque, fishMesh);
    group.add(pg);
    trophyMeshes.push(fishMesh);
  }

  // ═══════════════════ ULTRA-REALISTIC ART-DECO BRASS & MAHOGANY 3D ELEVATOR (West wall) ═══════════════════
  const elevatorPos = new THREE.Vector3(-7.45, 0, HOUSE_ELEV_Z);
  const elevatorGroup = new THREE.Group();
  elevatorGroup.position.set(-HOUSE_HALF_W + 0.14, 0, HOUSE_ELEV_Z);

  const elevWoodMat = new THREE.MeshStandardMaterial({ color: 0x452411, roughness: 0.42, metalness: 0.08 });
  const elevTrimWoodMat = new THREE.MeshStandardMaterial({ color: 0x2f170a, roughness: 0.52, metalness: 0.06 });
  const elevDoorMat = new THREE.MeshStandardMaterial({ color: 0xc89b4f, roughness: 0.24, metalness: 0.82 });
  const elevDoorDarkMat = new THREE.MeshStandardMaterial({ color: 0x997030, roughness: 0.3, metalness: 0.85 });
  const elevPanelMat = new THREE.MeshStandardMaterial({ color: 0x1d2026, roughness: 0.32, metalness: 0.72 });
  const elevFrostedGlassMat = new THREE.MeshStandardMaterial({
    color: 0xdcf4ff,
    emissive: 0x94c8e0,
    emissiveIntensity: 0.38,
    roughness: 0.22,
    metalness: 0.12,
    transparent: true,
    opacity: 0.78,
  });

  // Procedural checkered marble floor texture for elevator cabin
  const elevFloorCanvas = document.createElement('canvas');
  elevFloorCanvas.width = 256;
  elevFloorCanvas.height = 256;
  {
    const ef = elevFloorCanvas.getContext('2d')!;
    const cell = 64;
    for (let y = 0; y < 4; y++) {
      for (let x = 0; x < 4; x++) {
        const dark = (x + y) % 2 === 0;
        ef.fillStyle = dark ? '#2a2826' : '#e6dfd1';
        ef.fillRect(x * cell, y * cell, cell, cell);
        // Subtle marble veins
        ef.strokeStyle = dark ? 'rgba(205,190,165,0.18)' : 'rgba(90,82,70,0.15)';
        ef.lineWidth = 2;
        ef.beginPath();
        ef.moveTo(x * cell + 8, y * cell + 6);
        ef.bezierCurveTo(x * cell + 28, y * cell + 30, x * cell + 34, y * cell + 18, x * cell + 58, y * cell + 56);
        ef.stroke();
      }
    }
    ef.strokeStyle = '#c89b4f';
    ef.lineWidth = 6;
    ef.strokeRect(3, 3, 250, 250);
  }
  const elevFloorTex = new THREE.CanvasTexture(elevFloorCanvas);
  elevFloorTex.colorSpace = THREE.SRGBColorSpace;
  elevFloorTex.anisotropy = 4;

  // Semi-circular analog brass floor dial texture (1..5)
  const dialCanvas = document.createElement('canvas');
  dialCanvas.width = 256;
  dialCanvas.height = 144;
  {
    const dctx = dialCanvas.getContext('2d')!;
    dctx.fillStyle = '#1b140d';
    dctx.fillRect(0, 0, 256, 144);
    // Warm cream parchment semicircle
    const cx = 128;
    const cy = 132;
    const grad = dctx.createRadialGradient(cx, cy - 10, 12, cx, cy - 10, 118);
    grad.addColorStop(0, '#fff7de');
    grad.addColorStop(0.75, '#e8d39f');
    grad.addColorStop(1, '#b89452');
    dctx.fillStyle = grad;
    dctx.beginPath();
    dctx.arc(cx, cy, 114, Math.PI, 0, false);
    dctx.closePath();
    dctx.fill();
    dctx.strokeStyle = '#c89b4f';
    dctx.lineWidth = 8;
    dctx.stroke();
    // Tick marks & numerals 1..10
    const labels = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10'];
    for (let i = 0; i < 10; i++) {
      const ang = Math.PI - (i / 9) * Math.PI;
      const a = Math.PI - 0.16 - (i / 9) * (Math.PI - 0.32);
      const tx = cx + Math.cos(a) * 84;
      const ty = cy - Math.sin(a) * 84;
      dctx.fillStyle = '#2d1c0c';
      dctx.font = 'bold 19px Georgia, serif';
      dctx.textAlign = 'center';
      dctx.textBaseline = 'middle';
      dctx.fillText(labels[i], tx, ty);
      const x1 = cx + Math.cos(a) * 102;
      const y1 = cy - Math.sin(a) * 102;
      const x2 = cx + Math.cos(a) * 112;
      const y2 = cy - Math.sin(a) * 112;
      dctx.strokeStyle = '#3d2410';
      dctx.lineWidth = 4;
      dctx.beginPath();
      dctx.moveTo(x1, y1);
      dctx.lineTo(x2, y2);
      dctx.stroke();
      void ang;
    }
  }
  const dialTex = new THREE.CanvasTexture(dialCanvas);
  dialTex.colorSpace = THREE.SRGBColorSpace;
  dialTex.anisotropy = 4;

  // Fluted Art-Deco mahogany & brass portal archway
  const frameOuterL = new THREE.Mesh(new THREE.BoxGeometry(0.36, 3.04, 0.34), elevTrimWoodMat);
  frameOuterL.position.set(0.11, 1.52, -1.18);
  const frameOuterR = frameOuterL.clone();
  frameOuterR.position.z = 1.18;
  const frameL = new THREE.Mesh(new THREE.BoxGeometry(0.34, 2.86, 0.16), brassMat);
  frameL.position.set(0.13, 1.43, -1.03);
  const frameR = frameL.clone();
  frameR.position.z = 1.03;
  // Fluted decorative ribs along jambs
  for (const side of [-1, 1]) {
    const flute = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 2.78, 6), brassMat);
    flute.position.set(0.28, 1.43, side * 1.18);
    elevatorGroup.add(flute);
    const basePlinth = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.22, 0.42), elevTrimWoodMat);
    basePlinth.position.set(0.14, 0.11, side * 1.18);
    elevatorGroup.add(basePlinth);
  }
  const frameTop = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.24, 2.74), brassMat);
  frameTop.position.set(0.13, 2.88, 0);
  const cornice = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.16, 2.94), elevTrimWoodMat);
  cornice.position.set(0.16, 3.06, 0);
  const brassSill = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.06, 2.15), chromeMat);
  brassSill.position.set(0.08, 0.015, 0);
  elevatorGroup.add(frameOuterL, frameOuterR, frameL, frameR, frameTop, cornice, brassSill);

  // Dark recessed shaft surround inside portal
  const shaftTrackTop = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.06, 2.08), elevPanelMat);
  shaftTrackTop.position.set(0.04, 2.74, 0);
  elevatorGroup.add(shaftTrackTop);

  // Spacious luxury Art-Deco cabin behind doors
  const cabFloor = new THREE.Mesh(
    new THREE.BoxGeometry(2.35, 0.18, 2.2),
    new THREE.MeshStandardMaterial({ map: elevFloorTex, roughness: 0.26, metalness: 0.08 }),
  );
  cabFloor.position.set(-1.12, -0.09, 0);
  const cabCeil = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.18, 2.2), elevWoodMat);
  cabCeil.position.set(-1.12, 2.85, 0);
  // Skylight diffuser ceiling with brass cross-mullions
  const cabLightPanel = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.05, 1.42), new THREE.MeshBasicMaterial({ color: 0xfff3cf }));
  cabLightPanel.position.set(-1.12, 2.74, 0);
  const cabMullionX = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.07, 0.05), brassMat);
  cabMullionX.position.set(-1.12, 2.72, 0);
  const cabMullionZ = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.07, 1.48), brassMat);
  cabMullionZ.position.set(-1.12, 2.72, 0);
  elevatorGroup.add(cabMullionX, cabMullionZ);

  const cabBack = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.95, 2.2), elevWoodMat);
  cabBack.position.set(-2.22, 1.42, 0);
  // Raised wood wainscot trim + brass dado rail around cabin
  const cabDadoBack = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.07, 2.04), brassMat);
  cabDadoBack.position.set(-2.12, 1.0, 0);
  const cabBaseBack = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.16, 2.04), elevTrimWoodMat);
  cabBaseBack.position.set(-2.11, 0.08, 0);
  // Framed beveled mirror on back wall
  const mirrorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.42, 1.38), brassMat);
  mirrorFrame.position.set(-2.11, 1.72, 0);
  const cabMirror = new THREE.Mesh(
    new THREE.BoxGeometry(0.04, 1.28, 1.24),
    new THREE.MeshStandardMaterial({ color: 0xd8eef5, roughness: 0.04, metalness: 0.96 }),
  );
  cabMirror.position.set(-2.08, 1.72, 0);
  elevatorGroup.add(cabDadoBack, cabBaseBack, mirrorFrame, cabMirror);

  const cabWallN = new THREE.Mesh(new THREE.BoxGeometry(2.25, 2.95, 0.16), elevWoodMat);
  cabWallN.position.set(-1.12, 1.42, -1.05);
  const cabWallS = cabWallN.clone();
  cabWallS.position.z = 1.05;
  // Side brass dado rails + raised panel moldings
  for (const sz of [-1, 1]) {
    const sideDado = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.06, 0.06), brassMat);
    sideDado.position.set(-1.12, 1.0, sz * 0.95);
    const sidePanel = new THREE.Mesh(new THREE.BoxGeometry(1.65, 1.22, 0.04), elevTrimWoodMat);
    sidePanel.position.set(-1.12, 1.76, sz * 0.96);
    const sideHandrail = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 1.55, 8), brassMat);
    sideHandrail.rotation.z = Math.PI / 2;
    sideHandrail.position.set(-1.12, 0.94, sz * 0.86);
    elevatorGroup.add(sideDado, sidePanel, sideHandrail);
  }
  const cabRail = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 1.65, 8), brassMat);
  cabRail.rotation.x = Math.PI / 2;
  cabRail.position.set(-1.94, 0.94, 0);
  // Standoff brackets for back handrail
  for (const bz of [-0.65, 0.65]) {
    const br = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.04, 0.04), brassMat);
    br.position.set(-2.03, 0.94, bz);
    elevatorGroup.add(br);
  }
  // Illuminated circular 1..5 button plate + brass emergency bell badge inside cabin
  const copPlate = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.86, 0.04), brassMat);
  copPlate.position.set(-0.34, 1.38, 0.95);
  const copInner = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.78, 0.05), elevPanelMat);
  copInner.position.set(-0.34, 1.38, 0.945);
  elevatorGroup.add(copPlate, copInner);
  for (let b = 0; b < 5; b++) {
    const row = Math.floor(b / 2);
    const col = b % 2;
    const bx = b === 4 ? -0.34 : -0.41 + col * 0.14;
    const by = 1.64 - row * 0.16;
    const btnMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.032, 0.032, 0.025, 10),
      new THREE.MeshBasicMaterial({ color: b === 0 ? 0xffd66b : 0xfff0c4 }),
    );
    btnMesh.rotation.x = Math.PI / 2;
    btnMesh.position.set(bx, by, 0.92);
    elevatorGroup.add(btnMesh);
  }
  const bellBtn = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.025, 10), new THREE.MeshBasicMaterial({ color: 0xe65345 }));
  bellBtn.rotation.x = Math.PI / 2;
  bellBtn.position.set(-0.34, 1.12, 0.92);
  elevatorGroup.add(bellBtn);

  elevatorGroup.add(cabFloor, cabCeil, cabLightPanel, cabBack, cabWallN, cabWallS, cabRail);

  // Detailed beveled double sliding doors (attachments are children of doorL/doorR so sliding keeps them glued!)
  const addDoorDetail = (door: THREE.Mesh, innerSide: number) => {
    const kick = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.34, 0.96), elevDoorDarkMat);
    kick.position.set(0, -1.19, 0);
    const topRecess = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.08, 0.68), elevDoorDarkMat);
    topRecess.position.set(0, 0.56, 0);
    const glassSlit = new THREE.Mesh(new THREE.BoxGeometry(0.132, 0.92, 0.16), elevFrostedGlassMat);
    glassSlit.position.set(0, 0.56, innerSide * 0.18);
    const midBand = new THREE.Mesh(new THREE.BoxGeometry(0.125, 0.09, 0.96), brassMat);
    midBand.position.set(0, -0.05, 0);
    const edgeSeam = new THREE.Mesh(new THREE.BoxGeometry(0.13, 2.72, 0.05), elevPanelMat);
    edgeSeam.position.set(0, 0, innerSide * 0.475);
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.38, 0.045), chromeMat);
    handle.position.set(0.03, -0.1, innerSide * 0.36);
    door.add(kick, topRecess, glassSlit, midBand, edgeSeam, handle);
  };
  const elevatorDoorL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.72, 0.99), elevDoorMat);
  elevatorDoorL.position.set(0.05, 1.36, -0.495);
  addDoorDetail(elevatorDoorL, 1);
  const elevatorDoorR = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.72, 0.99), elevDoorMat);
  elevatorDoorR.position.set(0.05, 1.36, 0.495);
  addDoorDetail(elevatorDoorR, -1);
  elevatorGroup.add(elevatorDoorL, elevatorDoorR);

  // Brass wall call station with recessed up/down chevrons
  const callPlate = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.46, 0.28), brassMat);
  callPlate.position.set(0.16, 1.32, 1.44);
  const callBox = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.38, 0.22), elevPanelMat);
  callBox.position.set(0.175, 1.32, 1.44);
  const elevatorCallMat = new THREE.MeshStandardMaterial({ color: 0xffe48f, emissive: 0xffc642, emissiveIntensity: 1.5, roughness: 0.2 });
  const callBtn = new THREE.Mesh(new THREE.SphereGeometry(0.056, 12, 12), elevatorCallMat);
  callBtn.position.set(0.24, 1.32, 1.44);
  elevatorGroup.add(callPlate, callBox, callBtn);

  // Semi-circular analog brass floor dial + rotating needle mounted cleanly forward & clear of cornice/ceiling beam!
  const dialHousing = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.48, 0.96), brassMat);
  dialHousing.position.set(0.30, 3.34, 0);
  const dialFace = new THREE.Mesh(
    new THREE.PlaneGeometry(0.88, 0.44),
    new THREE.MeshBasicMaterial({ map: dialTex, polygonOffset: true, polygonOffsetFactor: -1 }),
  );
  dialFace.rotation.y = Math.PI / 2;
  dialFace.position.set(0.425, 3.34, 0);
  const dialNeedlePivot = new THREE.Group();
  dialNeedlePivot.position.set(0.44, 3.16, 0);
  const needleBlade = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.30, 0.028), new THREE.MeshBasicMaterial({ color: 0xc92a22 }));
  needleBlade.position.y = 0.14;
  const needleCap = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), brassMat);
  dialNeedlePivot.add(needleBlade, needleCap);
  elevatorGroup.add(dialHousing, dialFace, dialNeedlePivot);

  // Crisp backlit digital display proudly mounted IN FRONT of frameTop (front face x=0.34 -> display back x=0.345 => ZERO z-fighting!)
  const dispCanvas = document.createElement('canvas');
  dispCanvas.width = 160;
  dispCanvas.height = 64;
  const elevatorDisplayCtx = dispCanvas.getContext('2d');
  const elevatorDisplayTex = new THREE.CanvasTexture(dispCanvas);
  elevatorDisplayTex.colorSpace = THREE.SRGBColorSpace;
  const dispBezel = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.30, 0.78), elevPanelMat);
  dispBezel.position.set(0.355, 2.88, 0);
  const dispMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.72, 0.24),
    new THREE.MeshBasicMaterial({ map: elevatorDisplayTex }),
  );
  dispMesh.rotation.y = Math.PI / 2;
  dispMesh.position.set(0.375, 2.88, 0);
  elevatorGroup.add(dispBezel, dispMesh);

  // Cleanly positioned badge beside call station so the brass dial & display are 100% unobstructed!
  const elevLabel = makeLabelSprite('E · ЛИФТ', '#fae3a0');
  elevLabel.position.set(0.42, 1.82, 1.44);
  elevLabel.scale.set(1.22, 0.28, 1);
  elevatorGroup.add(elevLabel);

  const elevatorCabinLight = !isSoftwareGl ? new THREE.PointLight(0xffebc2, 9, 9, 2) : null;
  if (elevatorCabinLight) {
    elevatorCabinLight.position.set(-1.1, 2.4, 0);
    elevatorGroup.add(elevatorCabinLight);
  }
  group.add(elevatorGroup);

  const setElevatorDoors = (openAmount: number) => {
    const t = Math.max(0, Math.min(1, openAmount));
    const slide = t * 0.92;
    elevatorDoorL.position.z = -0.495 - slide;
    elevatorDoorR.position.z = 0.495 + slide;
  };
  let lastDialVal = -999;
  const setElevatorDial = (floorPos: number) => {
    const clamped = Math.max(1, Math.min(10, floorPos));
    if (Math.abs(clamped - lastDialVal) < 0.005) return;
    lastDialVal = clamped;
    // Rotate needle across semicircle: floor 1 = LEFT (+1.32 rad), floor 10 = RIGHT (-1.32 rad)!
    const t = (clamped - 1) / 9;
    dialNeedlePivot.rotation.x = THREE.MathUtils.lerp(1.32, -1.32, t);
  };
  setElevatorDial(1);

  let lastDispKey = '';
  const setElevatorDisplay = (floorNum: number, arrow: 'up' | 'down' | 'none' = 'none') => {
    const key = `${floorNum}_${arrow}`;
    if (key === lastDispKey || !elevatorDisplayCtx) return;
    lastDispKey = key;
    const ctx = elevatorDisplayCtx;
    ctx.fillStyle = '#120f0d';
    ctx.fillRect(0, 0, 160, 64);
    ctx.strokeStyle = '#d9a84e';
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, 156, 60);
    ctx.fillStyle = '#ffd66b';
    ctx.font = 'bold 38px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const glyph = arrow === 'up' ? '▲ ' : arrow === 'down' ? '▼ ' : '';
    ctx.fillText(`${glyph}${floorNum}`, 80, 34);
    elevatorDisplayTex.needsUpdate = true;
  };
  setElevatorDisplay(1, 'none');

  // Helper to build a grand 2x-sized themed upper floor (2..5)
  const makeRoomShell = (floorMatOrColor: THREE.Material | number, wallTrimColor: number, rugTex: THREE.CanvasTexture | null, title: string, panoramic = false) => {
    const fg = new THREE.Group();
    fg.visible = false;
    const fm = typeof floorMatOrColor === 'number'
      ? new THREE.MeshStandardMaterial({ color: floorMatOrColor, roughness: 0.65 })
      : floorMatOrColor;
    const fMesh = new THREE.Mesh(new THREE.BoxGeometry(W + 0.6, 0.24, D + 0.6), fm);
    fMesh.position.y = -0.12;
    fMesh.receiveShadow = true;
    fg.add(fMesh);

    if (rugTex) {
      const rugM = new THREE.Mesh(
        new THREE.BoxGeometry(6.8, 0.03, 4.8),
        new THREE.MeshStandardMaterial({ map: rugTex, roughness: 0.94, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }),
      );
      rugM.position.set(0.4, 0.02, 0.2);
      fg.add(rugM);
    }

    const wTint = new THREE.MeshStandardMaterial({ color: wallTrimColor, roughness: 0.8 });
    for (const [wx, wz, ww, wd] of [
      [0, -HOUSE_HALF_D + 0.2, W, 0.16],
      [0, HOUSE_HALF_D - 0.2, W, 0.16],
      [-HOUSE_HALF_W + 0.2, -3.37, 0.16, 7.66],
      [-HOUSE_HALF_W + 0.2, 4.81, 0.16, 4.78],
      [HOUSE_HALF_W - 0.2, 0, 0.16, D],
    ]) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(ww, 0.34, wd), wTint);
      strip.position.set(wx, 0.17, wz);
      fg.add(strip);
    }

    if (panoramic) {
      // Floor 10 open rooftop keeps low glass railing; Floors 5..9 use the shared 360° real transparent glass band!
      const pBotSill = new THREE.Mesh(new THREE.BoxGeometry(W - 0.4, 0.12, 0.26), ironMat);
      pBotSill.position.set(0, SILL_H + 0.02, -HOUSE_HALF_D + 0.18);
      fg.add(pBotSill);
    }

    const banner = makeLabelSprite(title, '#f7e7c0');
    banner.position.set(0, 3.48, -HOUSE_HALF_D + 0.55);
    banner.scale.set(3.8, 0.62, 1);
    fg.add(banner);
    group.add(fg);
    return fg;
  };

  // ═══════════════════ FLOOR 2: CHEF'S KITCHEN & GRAND BANQUET HALL ═══════════════════
  const floor2Group = makeRoomShell(
    new THREE.MeshStandardMaterial({ map: kitchenTile, roughness: 0.35, metalness: 0.08 }),
    0xbfa082,
    null,
    '2 ЭТАЖ · ШЕФ-КУХНЯ И СТОЛОВАЯ',
  );
  // L-shaped Carrara marble counter backing
  const counterNorth = new THREE.Mesh(new THREE.BoxGeometry(11.6, 1.0, 1.15), walnutMat);
  counterNorth.position.set(-0.4, 0.5, -6.2);
  const marbleNorth = new THREE.Mesh(new THREE.BoxGeometry(11.8, 0.1, 1.28), marbleMat);
  marbleNorth.position.set(-0.4, 1.04, -6.2);
  floor2Group.add(counterNorth, marbleNorth);

  const kStove = new THREE.Group();
  kStove.position.set(-4.8, 0, -5.95);
  const ksBody = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.12, 1.28), ironMat);
  ksBody.position.y = 0.56;
  const ksGlow = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.45, 0.08), new THREE.MeshBasicMaterial({ color: 0xff8c2b }));
  ksGlow.position.set(0, 0.58, 0.65);
  const ksPot = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.34, 0.46, 12), copperMat);
  ksPot.position.set(-0.55, 1.34, 0);
  const ksKettle = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), brassMat);
  ksKettle.position.set(0.55, 1.28, 0);
  const hood = new THREE.Mesh(new THREE.ConeGeometry(1.4, 1.1, 4), ironMat);
  hood.rotation.y = Math.PI / 4;
  hood.position.set(0, 3.05, 0);
  kStove.add(ksBody, ksGlow, ksPot, ksKettle, hood);
  floor2Group.add(kStove);

  const kFridge = new THREE.Group();
  kFridge.position.set(-1.6, 0, -6.0);
  const frBody = new THREE.Mesh(new THREE.BoxGeometry(1.65, 2.75, 1.22), new THREE.MeshStandardMaterial({ color: 0xe8f0f2, roughness: 0.22, metalness: 0.15 }));
  frBody.position.y = 1.38;
  const frH1 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.68, 0.09), chromeMat);
  frH1.position.set(-0.14, 1.65, 0.64);
  const frH2 = frH1.clone();
  frH2.position.x = 0.14;
  kFridge.add(frBody, frH1, frH2);
  floor2Group.add(kFridge);

  const kSink = new THREE.Group();
  kSink.position.set(1.6, 0, -6.05);
  const sinkBasin = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.2, 0.85), chromeMat);
  sinkBasin.position.y = 1.06;
  const faucet = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.04, 8, 12, Math.PI), brassMat);
  faucet.position.set(0, 1.38, -0.35);
  kSink.add(sinkBasin, faucet);
  floor2Group.add(kSink);

  const kSamBase = new THREE.Mesh(new THREE.BoxGeometry(1.25, 1.08, 1.2), walnutMat);
  kSamBase.position.set(4.6, 0.54, -6.0);
  const kSamovar = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.36, 0.88, 14), brassMat);
  kSamovar.position.set(4.6, 1.52, -6.0);
  floor2Group.add(kSamBase, kSamovar);

  // Marble kitchen island
  const kIsland = new THREE.Mesh(new THREE.BoxGeometry(4.8, 1.0, 1.65), walnutMat);
  kIsland.position.set(-2.2, 0.5, -1.6);
  const kIslandTop = new THREE.Mesh(new THREE.BoxGeometry(5.05, 0.12, 1.85), marbleMat);
  kIslandTop.position.set(-2.2, 1.06, -1.6);
  floor2Group.add(kIsland, kIslandTop);

  // Grand 8-seat banquet table
  const kDining = new THREE.Group();
  kDining.position.set(1.2, 0, 2.2);
  const kdTop = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.15, 2.1), oakMat);
  kdTop.position.y = 0.84;
  kDining.add(kdTop);
  for (const [lx, lz] of [[-2.4, -0.82], [2.4, -0.82], [-2.4, 0.82], [2.4, 0.82]]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.82, 0.16), walnutMat);
    leg.position.set(lx, 0.41, lz);
    kDining.add(leg);
  }
  for (const cx of [-1.8, -0.6, 0.6, 1.8]) {
    for (const cz of [-1.35, 1.35]) {
      const ch = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.48, 0.5), walnutMat);
      ch.position.set(cx, 0.24, cz);
      kDining.add(ch);
    }
  }
  floor2Group.add(kDining);

  const kCupboard = new THREE.Mesh(new THREE.BoxGeometry(1.3, 2.9, 4.2), walnutMat);
  kCupboard.position.set(7.6, 1.45, -1.0);
  floor2Group.add(kCupboard, makeIndoorPlant(7.0, 5.6, 1.1));

  // ═══════════════════ FLOOR 3: MASTER WORKSHOP & GIANT AQUARIUM MUSEUM ═══════════════════
  const floor3Group = makeRoomShell(0x3a4352, 0x5c728f, persianNavy, '3 ЭТАЖ · МАСТЕРСКАЯ И ОКЕАНСКИЙ АКВАРИУМ');
  const mBench = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.0, 1.35), oakMat);
  mBench.position.set(-5.2, 0.5, -5.6);
  floor3Group.add(mBench);

  const mRodRack = new THREE.Group();
  mRodRack.position.set(7.4, 0, -2.2);
  const rackBase = new THREE.Mesh(new THREE.BoxGeometry(0.9, 2.4, 4.2), walnutMat);
  rackBase.position.y = 1.2;
  mRodRack.add(rackBase);
  const rcColors = [0xe6a145, 0x5cc4f5, 0x68d483, 0xe86e5f, 0xd8a8ff, 0xffe066, 0xffffff, 0x45d6d9];
  for (let i = 0; i < 8; i++) {
    const rodC = new THREE.Mesh(
      new THREE.CylinderGeometry(0.03, 0.055, 3.1, 6),
      new THREE.MeshStandardMaterial({ color: rcColors[i], metalness: 0.35, roughness: 0.3 }),
    );
    rodC.position.set(-0.52, 1.6, -1.6 + i * 0.46);
    mRodRack.add(rodC);
  }
  floor3Group.add(mRodRack);

  const mAnvil = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.88, 0.72), ironMat);
  mAnvil.position.set(-3.2, 0.44, 3.8);
  floor3Group.add(mAnvil);

  // ═══════════════════ ULTRA-REALISTIC 6.6m BUILT-IN CORAL REEF AQUARIUM ═══════════════════
  const aquariumPos = new THREE.Vector3(0.4, 0, -5.5);
  const mAquarium = new THREE.Group();
  mAquarium.position.set(0.4, 0, -5.85);

  // Procedural deep-ocean caustic backdrop canvas
  const aqBackCanvas = document.createElement('canvas');
  aqBackCanvas.width = 512;
  aqBackCanvas.height = 192;
  {
    const actx = aqBackCanvas.getContext('2d')!;
    const bg = actx.createLinearGradient(0, 0, 0, 192);
    bg.addColorStop(0, '#1aa6d4');
    bg.addColorStop(0.32, '#0a6594');
    bg.addColorStop(0.75, '#063357');
    bg.addColorStop(1, '#041d36');
    actx.fillStyle = bg;
    actx.fillRect(0, 0, 512, 192);
    // Volumetric sun rays from LED canopy
    for (let r = 0; r < 9; r++) {
      const rx = 38 + r * 54;
      const rg = actx.createLinearGradient(rx, 0, rx + 26, 170);
      rg.addColorStop(0, 'rgba(155, 240, 255, 0.28)');
      rg.addColorStop(1, 'rgba(155, 240, 255, 0.0)');
      actx.fillStyle = rg;
      actx.beginPath();
      actx.moveTo(rx - 14, 0);
      actx.lineTo(rx + 18, 0);
      actx.lineTo(rx + 56, 175);
      actx.lineTo(rx - 8, 175);
      actx.closePath();
      actx.fill();
    }
    // Soft distant reef silhouettes
    actx.fillStyle = 'rgba(4, 24, 44, 0.45)';
    actx.beginPath();
    actx.moveTo(0, 192);
    for (let x = 0; x <= 512; x += 24) {
      actx.lineTo(x, 148 + Math.sin(x * 0.03) * 18 + Math.cos(x * 0.07) * 9);
    }
    actx.lineTo(512, 192);
    actx.closePath();
    actx.fill();
  }
  const aqBackTex = new THREE.CanvasTexture(aqBackCanvas);
  aqBackTex.colorSpace = THREE.SRGBColorSpace;
  aqBackTex.anisotropy = 4;

  // Walnut cabinetry base with toe kick & 4 recessed brass-handle doors
  const aqToeKick = new THREE.Mesh(new THREE.BoxGeometry(6.48, 0.12, 1.32), elevTrimWoodMat);
  aqToeKick.position.y = 0.06;
  const aqStand = new THREE.Mesh(new THREE.BoxGeometry(6.64, 0.94, 1.46), walnutMat);
  aqStand.position.y = 0.59;
  const aqCounter = new THREE.Mesh(new THREE.BoxGeometry(6.76, 0.08, 1.56), brassMat);
  aqCounter.position.y = 1.08;
  mAquarium.add(aqToeKick, aqStand, aqCounter);
  for (let d = 0; d < 4; d++) {
    const dx = -2.35 + d * 1.57;
    const doorPanel = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.72, 0.04), elevTrimWoodMat);
    doorPanel.position.set(dx, 0.6, 0.73);
    const doorTrim = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.56, 0.05), walnutMat);
    doorTrim.position.set(dx, 0.6, 0.735);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.034, 8, 8), brassMat);
    knob.position.set(dx + (d % 2 === 0 ? 0.44 : -0.44), 0.64, 0.78);
    mAquarium.add(doorPanel, doorTrim, knob);
  }

  // Sculpted coral-sand floor bed with natural dunes
  const sandMatAq = new THREE.MeshStandardMaterial({ color: 0xe6d6ad, roughness: 0.95 });
  const aqSand = new THREE.Mesh(new THREE.BoxGeometry(6.28, 0.16, 1.2), sandMatAq);
  aqSand.position.y = 1.18;
  mAquarium.add(aqSand);
  for (const dune of [[-2.0, -0.1, 1.15, 0.14], [0.2, 0.08, 1.4, 0.12], [2.1, -0.12, 1.2, 0.15]]) {
    const dm = new THREE.Mesh(new THREE.SphereGeometry(dune[2], 10, 6), sandMatAq);
    dm.scale.set(1, dune[3] / dune[2], 0.45);
    dm.position.set(dune[0], 1.24, dune[1]);
    mAquarium.add(dm);
  }

  // Deep-ocean backdrop panel inside back wall
  const aqBack = new THREE.Mesh(
    new THREE.PlaneGeometry(6.28, 1.92),
    new THREE.MeshBasicMaterial({ map: aqBackTex }),
  );
  aqBack.position.set(0, 2.08, -0.61);
  mAquarium.add(aqBack);

  // Layered limestone reef rocks & colorful branching corals!
  const rockMatAq = new THREE.MeshStandardMaterial({ color: 0x5c6870, roughness: 0.92 });
  const rockMatDark = new THREE.MeshStandardMaterial({ color: 0x454f57, roughness: 0.94 });
  const rockSpecs: [number, number, number, number, number, number][] = [
    [-2.45, 1.42, -0.25, 0.56, 0.36, 0.36],
    [-2.0, 1.34, -0.18, 0.38, 0.24, 0.28],
    [-0.75, 1.46, -0.28, 0.62, 0.4, 0.38],
    [-0.18, 1.36, -0.2, 0.44, 0.26, 0.32],
    [1.45, 1.5, -0.26, 0.66, 0.44, 0.4],
    [2.12, 1.36, -0.18, 0.4, 0.28, 0.3],
  ];
  rockSpecs.forEach(([rx, ry, rz, sx, sy, sz], idx) => {
    const rk = new THREE.Mesh(new THREE.DodecahedronGeometry(1, 0), idx % 2 === 0 ? rockMatAq : rockMatDark);
    rk.scale.set(sx, sy, sz);
    rk.position.set(rx, ry, rz);
    rk.rotation.set(idx * 0.4, idx * 0.9, idx * 0.2);
    mAquarium.add(rk);
  });

  // Branching coral clusters (pink staghorn, orange fan, violet reef, turquoise tubes)
  const coralColors = [0xff6b8b, 0xff944d, 0xb878ff, 0x3edbb7, 0xffc857, 0xff5a6e];
  const coralSpots: [number, number, number][] = [
    [-2.45, 1.68, -0.22],
    [-0.82, 1.72, -0.25],
    [-0.15, 1.58, -0.18],
    [1.38, 1.78, -0.24],
    [2.15, 1.56, -0.18],
    [0.62, 1.32, -0.22],
  ];
  coralSpots.forEach(([cx, cy, cz], ci) => {
    const cMat = new THREE.MeshStandardMaterial({ color: coralColors[ci % coralColors.length], roughness: 0.72, emissive: coralColors[ci % coralColors.length], emissiveIntensity: 0.14 });
    const cg = new THREE.Group();
    cg.position.set(cx, cy, cz);
    for (let b = 0; b < 5; b++) {
      const br = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.045, 0.26 + (b % 3) * 0.1, 6), cMat);
      const ang = (b / 5) * Math.PI * 2;
      br.position.set(Math.cos(ang) * 0.06, 0.12, Math.sin(ang) * 0.05);
      br.rotation.z = Math.cos(ang) * 0.42;
      br.rotation.x = Math.sin(ang) * 0.34;
      cg.add(br);
    }
    mAquarium.add(cg);
  });

  // Swaying kelp / seaweed blades anchored to sandbed
  const aquariumPlants: THREE.Mesh[] = [];
  const kelpMatA = new THREE.MeshStandardMaterial({ color: 0x229954, roughness: 0.65, side: THREE.DoubleSide });
  const kelpMatB = new THREE.MeshStandardMaterial({ color: 0x1e8449, roughness: 0.68, side: THREE.DoubleSide });
  for (let p = 0; p < 14; p++) {
    const h = 0.62 + (p % 4) * 0.22;
    const blade = new THREE.Mesh(new THREE.PlaneGeometry(0.11, h, 1, 3), p % 2 === 0 ? kelpMatA : kelpMatB);
    blade.geometry.translate(0, h / 2, 0);
    const px = -2.85 + p * 0.43 + Math.sin(p * 2.1) * 0.08;
    const pz = -0.4 + (p % 3) * 0.22;
    blade.position.set(px, 1.24, pz);
    blade.rotation.y = (p * 0.7) % Math.PI;
    blade.userData.baseRotY = blade.rotation.y;
    blade.userData.phase = p * 0.9;
    mAquarium.add(blade);
    aquariumPlants.push(blade);
  }

  // Water surface shimmer layer + corner dark silicone/brass pillars + LED hood
  const aqSurface = new THREE.Mesh(
    new THREE.PlaneGeometry(6.28, 1.24),
    new THREE.MeshBasicMaterial({ color: 0xa6f0ff, transparent: true, opacity: 0.45, side: THREE.DoubleSide }),
  );
  aqSurface.rotation.x = Math.PI / 2;
  aqSurface.position.set(0, 2.94, 0);
  mAquarium.add(aqSurface);

  const aqGlass = new THREE.Mesh(
    new THREE.BoxGeometry(6.34, 1.9, 1.26),
    new THREE.MeshStandardMaterial({
      color: 0x7ce6ff,
      emissive: 0x1174a8,
      emissiveIntensity: 0.22,
      transparent: true,
      opacity: 0.22,
      roughness: 0.05,
      metalness: 0.12,
      depthWrite: false,
    }),
  );
  aqGlass.position.y = 2.08;
  aqGlass.renderOrder = 3;
  mAquarium.add(aqGlass);

  // Corner mullions / anodized framing + crown hood + LED light strips
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.94, 0.08), elevPanelMat);
      post.position.set(sx * 3.18, 2.08, sz * 0.64);
      mAquarium.add(post);
    }
  }
  const aqCap = new THREE.Mesh(new THREE.BoxGeometry(6.72, 0.18, 1.52), walnutMat);
  aqCap.position.y = 3.12;
  const aqCapTrim = new THREE.Mesh(new THREE.BoxGeometry(6.78, 0.05, 1.58), brassMat);
  aqCapTrim.position.y = 3.04;
  const ledStripCool = new THREE.Mesh(new THREE.BoxGeometry(5.9, 0.035, 0.12), new THREE.MeshBasicMaterial({ color: 0xbaf5ff }));
  ledStripCool.position.set(0, 3.01, 0.22);
  const ledStripWarm = new THREE.Mesh(new THREE.BoxGeometry(5.9, 0.035, 0.12), new THREE.MeshBasicMaterial({ color: 0xfff0d4 }));
  ledStripWarm.position.set(0, 3.01, -0.22);
  mAquarium.add(aqCap, aqCapTrim, ledStripCool, ledStripWarm);

  // 10 Composite Multi-Part Realistic Tropical Fish (with wagging tails, dorsal/pectoral fins & glinting eyes!)
  const aquariumFish: THREE.Group[] = [];
  const species: { body: number; fin: number; stripe?: number; scale: number; yBase: number; zLane: number; speed: number }[] = [
    { body: 0xff6d24, fin: 0xfff8f0, stripe: 0xffffff, scale: 1.05, yBase: 1.82, zLane: 0.28, speed: 0.44 }, // Clownfish
    { body: 0x1e6be8, fin: 0xffe033, stripe: 0x0c1b3b, scale: 1.25, yBase: 2.38, zLane: -0.05, speed: 0.56 }, // Blue Tang
    { body: 0xffdd2e, fin: 0xffe970, scale: 1.12, yBase: 2.15, zLane: 0.18, speed: 0.48 }, // Yellow Tang
    { body: 0xe6f2ff, fin: 0xffb347, stripe: 0x263345, scale: 1.18, yBase: 2.52, zLane: -0.18, speed: 0.34 }, // Angelfish
    { body: 0xff9a3c, fin: 0xfff0d9, stripe: 0x1a1a1a, scale: 0.96, yBase: 1.65, zLane: 0.12, speed: 0.52 }, // Butterflyfish
    { body: 0xe63b52, fin: 0xffd1d9, stripe: 0x38d8ff, scale: 0.72, yBase: 1.98, zLane: 0.34, speed: 0.74 }, // Neon Cardinal
    { body: 0x9b59ff, fin: 0xff85c0, scale: 0.92, yBase: 2.26, zLane: -0.24, speed: 0.46 }, // Royal Dottyback
    { body: 0x26d99a, fin: 0x80ffe5, stripe: 0xffe066, scale: 0.98, yBase: 1.72, zLane: -0.12, speed: 0.62 }, // Emerald Wrasse
    { body: 0xf7b731, fin: 0x3d8eff, stripe: 0x2e2e2e, scale: 0.88, yBase: 2.48, zLane: 0.22, speed: 0.39 }, // Mandarin
    { body: 0xfff2e6, fin: 0xffd966, stripe: 0x1f242b, scale: 1.16, yBase: 2.02, zLane: 0.0, speed: 0.41 }, // Moorish Idol
  ];
  const eyeDarkMat = new THREE.MeshBasicMaterial({ color: 0x0b0e12 });
  const eyeGlintMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

  species.forEach((sp, i) => {
    const fg = new THREE.Group();
    const bMat = new THREE.MeshStandardMaterial({ color: sp.body, roughness: 0.32, metalness: 0.12, emissive: sp.body, emissiveIntensity: 0.14 });
    const fMat = new THREE.MeshStandardMaterial({ color: sp.fin, roughness: 0.4, transparent: true, opacity: 0.9, side: THREE.DoubleSide });

    // Streamlined compressed tropical body
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), bMat);
    body.scale.set(1.55, 0.92, 0.48);
    fg.add(body);

    // Optional vivid species vertical stripe
    if (sp.stripe !== undefined) {
      const sMat = new THREE.MeshBasicMaterial({ color: sp.stripe });
      const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.06, 8), sMat);
      stripe.rotation.z = Math.PI / 2;
      stripe.scale.set(1.0, 1.15, 0.62);
      stripe.position.x = 0.03;
      fg.add(stripe);
    }

    // Dorsal crest fin
    const dorsal = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.18, 4), fMat);
    dorsal.scale.set(1.2, 1.0, 0.18);
    dorsal.rotation.z = 0.35;
    dorsal.position.set(-0.02, 0.14, 0);
    fg.add(dorsal);

    // Pelvic fin underneath
    const pelvic = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.11, 4), fMat);
    pelvic.scale.set(1.0, 1.0, 0.18);
    pelvic.rotation.z = Math.PI - 0.35;
    pelvic.position.set(0.02, -0.12, 0);
    fg.add(pelvic);

    // Paired pectoral fins
    for (const side of [-1, 1]) {
      const pec = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.07), fMat);
      pec.position.set(0.05, -0.02, side * 0.078);
      pec.rotation.y = side * 0.55;
      fg.add(pec);
    }

    // Pivoting forked tail fin (wagging in engine.ts!)
    const tailPivot = new THREE.Group();
    tailPivot.position.x = -0.19;
    const tailUpper = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.17, 4), fMat);
    tailUpper.scale.set(0.95, 1.0, 0.16);
    tailUpper.rotation.z = Math.PI / 2 + 0.32;
    tailUpper.position.set(-0.065, 0.042, 0);
    const tailLower = new THREE.Mesh(new THREE.ConeGeometry(0.064, 0.16, 4), fMat);
    tailLower.scale.set(0.95, 1.0, 0.16);
    tailLower.rotation.z = Math.PI / 2 - 0.32;
    tailLower.position.set(-0.06, -0.04, 0);
    tailPivot.add(tailUpper, tailLower);
    fg.add(tailPivot);

    // Eyes with crisp white glint
    for (const side of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.024, 6, 6), eyeDarkMat);
      eye.position.set(0.15, 0.032, side * 0.048);
      const glint = new THREE.Mesh(new THREE.SphereGeometry(0.009, 4, 4), eyeGlintMat);
      glint.position.set(0.162, 0.04, side * 0.062);
      fg.add(eye, glint);
    }

    fg.scale.setScalar(sp.scale);
    fg.position.set(-2.2 + i * 0.48, sp.yBase, sp.zLane);
    fg.userData = { tail: tailPivot, yBase: sp.yBase, zLane: sp.zLane, speed: sp.speed };
    mAquarium.add(fg);
    aquariumFish.push(fg);
  });

  // 16 Rising Bubbles from 3 aeration stones
  const aquariumBubbles: THREE.Mesh[] = [];
  const bubMat = new THREE.MeshBasicMaterial({ color: 0xeafbff, transparent: true, opacity: 0.72 });
  const aeratorXs = [-2.25, 0.1, 2.3];
  for (let i = 0; i < 16; i++) {
    const bub = new THREE.Mesh(new THREE.SphereGeometry(0.028 + (i % 3) * 0.014, 6, 6), bubMat);
    const ax = aeratorXs[i % aeratorXs.length];
    bub.position.set(ax + Math.sin(i * 1.9) * 0.12, 1.3 + (i % 5) * 0.3, -0.18 + (i % 2) * 0.25);
    bub.userData.baseX = ax;
    mAquarium.add(bub);
    aquariumBubbles.push(bub);
  }
  floor3Group.add(mAquarium);

  const mTrophyCase = new THREE.Mesh(new THREE.BoxGeometry(3.8, 2.3, 1.05), walnutMat);
  mTrophyCase.position.set(4.5, 1.15, 4.2);
  const mBlueprints = new THREE.Mesh(new THREE.BoxGeometry(3.8, 2.15, 0.1), new THREE.MeshBasicMaterial({ map: blueprintTex }));
  mBlueprints.position.set(-HOUSE_HALF_W + 0.24, 2.0, -3.5);
  mBlueprints.rotation.y = Math.PI / 2;
  floor3Group.add(mTrophyCase, mBlueprints);

  // ═══════════════════ FLOOR 4: NORDIC CEDAR SPA, SAUNA, POOL & GYM ═══════════════════
  const floor4Group = makeRoomShell(
    new THREE.MeshStandardMaterial({ map: spaTile, roughness: 0.28, metalness: 0.08 }),
    0xb58d60,
    persianEmerald,
    '4 ЭТАЖ · БАНЯ, ГИДРОБАССЕЙН И СПОРТЗАЛ',
  );
  const sSauna = new THREE.Group();
  sSauna.position.set(-5.2, 0, -4.8);
  const saunaBench1 = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.55, 1.15), new THREE.MeshStandardMaterial({ color: 0xc9965d, roughness: 0.8 }));
  saunaBench1.position.set(0, 0.28, -0.7);
  const saunaBench2 = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.95, 1.05), new THREE.MeshStandardMaterial({ color: 0xb8844c, roughness: 0.82 }));
  saunaBench2.position.set(0, 0.48, -1.7);
  const saunaStones = new THREE.Mesh(
    new THREE.CylinderGeometry(0.58, 0.62, 0.92, 10),
    new THREE.MeshStandardMaterial({ color: 0x45423e, emissive: 0xff5a1a, emissiveIntensity: 0.65 }),
  );
  saunaStones.position.set(2.4, 0.46, -0.6);
  sSauna.add(saunaBench1, saunaBench2, saunaStones);
  floor4Group.add(sSauna);

  // Large luxury turquoise hydro-pool / hot tub!
  const sHotTub = new THREE.Group();
  sHotTub.position.set(3.8, 0, -3.6);
  const tubRim = new THREE.Mesh(new THREE.CylinderGeometry(2.55, 2.75, 0.96, 24), marbleMat);
  tubRim.position.y = 0.48;
  const tubWater = new THREE.Mesh(
    new THREE.CircleGeometry(2.25, 24),
    new THREE.MeshStandardMaterial({ color: 0x38d9e0, emissive: 0x16949c, emissiveIntensity: 0.58, roughness: 0.06 }),
  );
  tubWater.rotation.x = -Math.PI / 2;
  tubWater.position.y = 0.97;
  sHotTub.add(tubRim, tubWater);
  floor4Group.add(sHotTub);

  const sTreadmill = new THREE.Group();
  sTreadmill.position.set(-2.2, 0, 3.6);
  const tmDeck = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.22, 2.8), ironMat);
  tmDeck.position.y = 0.14;
  const tmBar = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.55, 0.18), ironMat);
  tmBar.position.set(0, 0.9, -1.15);
  sTreadmill.add(tmDeck, tmBar);
  floor4Group.add(sTreadmill);

  const sLounge = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.65, 2.6), linenMat);
  sLounge.position.set(2.6, 0.32, 3.2);
  const sAroma = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 12), new THREE.MeshStandardMaterial({ color: 0xffe49e, emissive: 0xffa838, emissiveIntensity: 2.0 }));
  sAroma.position.set(0, 1.6, 0);
  const sBookshelf = new THREE.Mesh(new THREE.BoxGeometry(0.85, 3.0, 4.4), walnutMat);
  sBookshelf.position.set(7.6, 1.5, 2.2);
  floor4Group.add(sLounge, sAroma, sBookshelf, makeIndoorPlant(-7.1, 5.2, 1.2));

  // ═══════════════════ FLOOR 5: PANORAMIC SKY PENTHOUSE & OBSERVATORY ═══════════════════
  const floor5Group = makeRoomShell(0x2b3342, 0x6f8db5, persianNavy, '5 ЭТАЖ · ПЕНТХАУС И ОБСЕРВАТОРИЯ', true);
  const sofaPos = new THREE.Vector3(0.3, 0, 1.6);

  // Giant Brass Refractor Telescope
  const pTelescope = new THREE.Group();
  pTelescope.position.set(-3.4, 0, -4.4);
  const telStand = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.68, 1.75, 8), ironMat);
  telStand.position.y = 0.88;
  const telTube = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.34, 2.65, 14), brassMat);
  telTube.position.set(0, 2.05, -0.5);
  telTube.rotation.x = 1.05;
  pTelescope.add(telStand, telTube);
  floor5Group.add(pTelescope);

  // Detailed Brass Barometer Dial
  const pBarometer = new THREE.Group();
  pBarometer.position.set(4.5, 2.1, -HOUSE_HALF_D + 0.3);
  const baroRim = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.16, 18), brassMat);
  baroRim.rotation.x = Math.PI / 2;
  const baroFace = new THREE.Mesh(new THREE.CircleGeometry(0.54, 18), new THREE.MeshBasicMaterial({ map: baroDialTex }));
  baroFace.position.z = 0.09;
  pBarometer.add(baroRim, baroFace);
  floor5Group.add(pBarometer);

  // Plush Oversized Modular U-Shaped Velvet Chill Sofa
  const chillLounge = new THREE.Group();
  chillLounge.position.copy(sofaPos);
  const velvetMat = new THREE.MeshStandardMaterial({ color: 0x523769, roughness: 0.86 });
  const cushionMat = new THREE.MeshStandardMaterial({ color: 0xf4e8d8, roughness: 0.9 });
  const pillowGold = new THREE.MeshStandardMaterial({ color: 0xe8a454, roughness: 0.85 });
  const pillowTeal = new THREE.MeshStandardMaterial({ color: 0x4ca6ad, roughness: 0.85 });
  const sMain = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.48, 1.35), velvetMat);
  sMain.position.set(0, 0.36, 0);
  const sBack = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.86, 0.32), velvetMat);
  sBack.position.set(0, 0.85, 0.56);
  const sWingL = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.48, 2.4), velvetMat);
  sWingL.position.set(-2.28, 0.36, -1.55);
  const sWingR = sWingL.clone();
  sWingR.position.x = 2.28;
  for (let i = -2; i <= 2; i++) {
    const cu = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.16, 1.05), cushionMat);
    cu.position.set(i * 1.1, 0.62, -0.04);
    chillLounge.add(cu);
  }
  const p1 = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.45, 0.2), pillowGold);
  p1.position.set(-1.8, 0.92, 0.28);
  const p2 = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.45, 0.2), pillowTeal);
  p2.position.set(1.8, 0.92, 0.28);
  const chillLabel = makeLabelSprite('E · СЕСТЬ ОТДОХНУТЬ (+РАДОСТЬ)', '#ffe3a8');
  chillLabel.position.set(0, 1.9, 0.1);
  chillLabel.scale.set(3.4, 0.65, 1);
  chillLounge.add(sMain, sBack, sWingL, sWingR, p1, p2, chillLabel);
  floor5Group.add(chillLounge);

  // Oversized marble coffee table
  const coffeeTable = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.14, 1.35), marbleMat);
  coffeeTable.position.set(0.3, 0.56, -1.35);
  const cBase = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.48, 1.0), walnutMat);
  cBase.position.set(0.3, 0.24, -1.35);
  floor5Group.add(coffeeTable, cBase);

  // Optional pouf
  const pSofa = new THREE.Group();
  const pouf = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.5, 0.42, 14), pillowGold);
  pouf.position.set(-3.4, 0.21, 0.4);
  pSofa.add(pouf);
  floor5Group.add(pSofa);

  // Sky Juice & Cocktail Bar with Barstools
  const pJuiceBar = new THREE.Group();
  pJuiceBar.position.set(5.4, 0, -2.0);
  const jbBase = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.18, 4.2), new THREE.MeshStandardMaterial({ color: 0x221c2e, roughness: 0.35 }));
  jbBase.position.y = 0.59;
  const jbTop = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.1, 4.4), marbleMat);
  jbTop.position.y = 1.22;
  const jbNeon = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.12, 4.26), new THREE.MeshBasicMaterial({ color: 0xff78a5 }));
  jbNeon.position.y = 1.1;
  pJuiceBar.add(jbBase, jbTop, jbNeon);
  floor5Group.add(pJuiceBar);

  // Vinyl Turntable Console with spinning disk!
  const vinylPos = new THREE.Vector3(6.2, 0, 3.6);
  const vinylStand = new THREE.Group();
  vinylStand.position.copy(vinylPos);
  const vsCab = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.92, 2.2), walnutMat);
  vsCab.position.y = 0.46;
  const vinylDisk = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.05, 20), ironMat);
  vinylDisk.position.set(0, 0.96, 0);
  const vsLbl = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.06, 12), new THREE.MeshBasicMaterial({ color: 0xe87354 }));
  vsLbl.position.set(0, 0.97, 0);
  vinylStand.add(vsCab, vinylDisk, vsLbl);
  floor5Group.add(vinylStand);

  const pRadioStand = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.85, 0.85), walnutMat);
  pRadioStand.position.set(-6.4, 0.42, -3.5);
  const pRadio = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.65, 0.58), new THREE.MeshStandardMaterial({ color: 0xb87639, roughness: 0.5 }));
  pRadio.position.set(-6.4, 1.18, -3.5);
  floor5Group.add(pRadioStand, pRadio);

  const pChandelier = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.75, 1),
    new THREE.MeshStandardMaterial({ color: 0xfff2c2, emissive: 0xffd166, emissiveIntensity: 2.3, metalness: 0.8, roughness: 0.1 }),
  );
  pChandelier.position.set(0, H - 1.1, 0);
  floor5Group.add(pChandelier, makeIndoorPlant(-6.8, -5.6, 1.35), makeIndoorPlant(6.8, -5.6, 1.35));

  // Floors 6–10 with animated upgrades on every single floor!
  const upperFloors = buildUpperHouseFloors({
    makeRoomShell,
    marbleMat,
    brassMat,
    walnutMat,
    ironMat,
    rugTex: persianNavy,
    houseHalfD: HOUSE_HALF_D,
  });

  group.add(floor1Group);
  const floorGroups = [floor1Group, floor2Group, floor3Group, floor4Group, floor5Group, ...upperFloors.floorGroups];

  let fireplaceLit = true;

  const setMoodLight = (mode: HouseMoodMode) => {
    if (mode === 'day') {
      interiorAmbient.color.setHex(0xffffff);
      interiorAmbient.intensity = 0.78;
      if (lampLight) { lampLight.color.setHex(0xfff8eb); lampLight.intensity = 28; }
      chandelierBulbMat.emissive.setHex(0xfff4d6);
    } else if (mode === 'evening') {
      interiorAmbient.color.setHex(0x9fb8e8);
      interiorAmbient.intensity = 0.28;
      if (lampLight) { lampLight.color.setHex(0xffb56b); lampLight.intensity = 18; }
      chandelierBulbMat.emissive.setHex(0xff9b42);
    } else if (mode === 'party') {
      interiorAmbient.color.setHex(0xffb3e6);
      interiorAmbient.intensity = 0.52;
      if (lampLight) { lampLight.color.setHex(0x9e7bff); lampLight.intensity = 32; }
      chandelierBulbMat.emissive.setHex(0xff66c4);
    } else {
      interiorAmbient.color.setHex(0xffe6c2);
      interiorAmbient.intensity = 0.46;
      if (lampLight) { lampLight.color.setHex(0xffd27a); lampLight.intensity = 24; }
      chandelierBulbMat.emissive.setHex(0xffc857);
    }
  };

  const setFireplaceLit = (lit: boolean) => {
    fireplaceLit = lit;
    for (const fl of stoveFlames) fl.visible = lit;
    embersMat.emissiveIntensity = lit ? 2.2 : 0.08;
    if (fireLight) fireLight.visible = lit && floor1Group.visible && stoveGroup.visible;
  };

  const updateClockDisplay = (timeOfDay: number) => {
    const totalMinutes = Math.floor(((timeOfDay % 1) + 1) % 1 * 24 * 60);
    const hrs = (totalMinutes / 60) % 12;
    const mins = totalMinutes % 60;
    clockHandH.rotation.z = -(hrs / 12) * Math.PI * 2;
    clockHandM.rotation.z = -(mins / 60) * Math.PI * 2;
  };

  const syncStairs = (floors: number) => {
    elevatorGroup.visible = floors >= 1;
  };

  let activeFloorIdx = 0;
  let currentHouseStage = 0;

  const setActiveFloor = (floorNum: number) => {
    const idx = Math.max(0, Math.min(floorGroups.length - 1, floorNum - 1));
    activeFloorIdx = idx;
    for (let i = 0; i < floorGroups.length; i++) floorGroups[i].visible = i === idx;
    // Real see-through exterior architecture: Floor 1 framed windows, Floors 2..9 360° glass, Floor 10 open rooftop!
    upperGlassGroup.visible = idx >= 1 && idx <= 8;
    rooftopRailGroup.visible = idx === 9;
    headerBandGroup.visible = idx !== 9;
    ceilingGroup.visible = currentHouseStage === 2 && idx !== 9;
    for (const pm of trophyMeshes) {
      if (pm.parent) pm.parent.visible = idx === 0;
    }
    if (fireLight) fireLight.visible = idx === 0 && stoveGroup.visible && fireplaceLit;
    if (lampLight) lampLight.visible = idx === 0 ? lampGroup.visible : true;
  };

  const syncHouseState = (house: HouseState, trophyColors: string[], _isNight: boolean) => {
    currentHouseStage = house.stage;
    syncStairs(house.floors ?? 1);
    bedGroup.visible = house.hasBed;
    tableGroup.visible = house.hasTable;
    chestGroup.visible = house.hasChest;
    stoveGroup.visible = house.hasStove;
    lampGroup.visible = house.hasLamp;
    ceilingGroup.visible = house.stage === 2 && activeFloorIdx !== 9;
    if (fireLight) fireLight.visible = house.hasStove && floor1Group.visible && fireplaceLit;
    if (lampLight) lampLight.visible = floor1Group.visible ? house.hasLamp : true;

    kStove.visible = Boolean(house.hasKitchenStove);
    kFridge.visible = Boolean(house.hasFridge);
    kSink.visible = Boolean(house.hasSink);
    kSamovar.visible = Boolean(house.hasSamovar);
    kSamBase.visible = Boolean(house.hasSamovar);
    kDining.visible = Boolean(house.hasDiningSet);
    kCupboard.visible = Boolean(house.hasCupboard);

    mBench.visible = Boolean(house.hasMasterBench);
    mRodRack.visible = Boolean(house.hasRodRack);
    mAnvil.visible = Boolean(house.hasAnvil);
    mAquarium.visible = Boolean(house.hasAquarium);
    mTrophyCase.visible = Boolean(house.hasTrophyCase);
    mBlueprints.visible = Boolean(house.hasBlueprints);

    sSauna.visible = Boolean(house.hasSauna);
    sHotTub.visible = Boolean(house.hasHotTub);
    sTreadmill.visible = Boolean(house.hasTreadmill);
    sLounge.visible = Boolean(house.hasLoungeChair);
    sAroma.visible = Boolean(house.hasAromaLamp);
    sBookshelf.visible = Boolean(house.hasBookshelf);

    pTelescope.visible = Boolean(house.hasTelescope);
    pBarometer.visible = Boolean(house.hasBarometer);
    pSofa.visible = Boolean(house.hasPanoramaSofa);
    pJuiceBar.visible = Boolean(house.hasJuiceBar);
    pRadio.visible = Boolean(house.hasRadio);
    pRadioStand.visible = Boolean(house.hasRadio);
    pChandelier.visible = Boolean(house.hasChandelier);
    upperFloors.sync(house);

    for (let i = 0; i < trophyMeshes.length; i++) {
      const m = trophyMeshes[i];
      if (i < trophyColors.length) {
        m.visible = true;
        (m.material as THREE.MeshStandardMaterial).color.set(trophyColors[i]);
      } else {
        m.visible = false;
      }
    }
  };

  // Clamp all interior texture anisotropy to device budget (huge bandwidth win on mobile GPUs)
  const clampTex = (t: THREE.Texture | null | undefined) => {
    if (t && t.anisotropy > maxAnisotropy) t.anisotropy = maxAnisotropy;
  };
  group.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh) return;
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const m of mats) {
      const std = m as THREE.MeshStandardMaterial;
      clampTex(std.map);
      clampTex(std.bumpMap);
      clampTex(std.roughnessMap);
      clampTex(std.emissiveMap);
    }
  });

  return {
    group,
    origin: HOUSE_INTERIOR_OFFSET.clone(),
    bedGroup,
    tableGroup,
    chestGroup,
    stoveGroup,
    lampGroup,
    ceilingGroup,
    doorPivot,
    doorPivotR,
    windowMat,
    fireLight,
    lampLight,
    stoveFlames,
    trophyMeshes,
    bedPos,
    doorPos: new THREE.Vector3(0, 0, 6.2),
    workbenchPos,
    fireplacePos,
    clockPos,
    chestPos,
    elevatorPos,
    sofaPos,
    aquariumPos,
    vinylPos,
    elevatorGroup,
    elevatorDoorL,
    elevatorDoorR,
    elevatorCallMat,
    elevatorDisplayCtx,
    elevatorDisplayTex,
    elevatorCabinLight,
    setElevatorDoors,
    setElevatorDisplay,
    setElevatorDial,
    floorGroups,
    aquariumFish,
    aquariumBubbles,
    aquariumPlants,
    vinylDisk,
    clockHandH,
    clockHandM,
    clockPendulum,
    setActiveFloor,
    syncStairs,
    syncHouseState,
    setMoodLight,
    setFireplaceLit,
    updateClockDisplay,
    updateUpperFloors: upperFloors.update,
    triggerForgeHammer: upperFloors.triggerHammerStrike,
    triggerFireworks: upperFloors.triggerFireworks,
    triggerSonarPing: upperFloors.triggerSonarPing,
  };
}
