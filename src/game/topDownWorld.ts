import { GroundTile, WaterBody, WaterLayout } from './types';

export const MAP_COLS = 52;
export const MAP_ROWS = 36;
export const TILE = 16;
export const CHUNK_SIZE = 16; // tiles per spatial chunk (256 world px)

export interface WorldProp {
  kind:
    | 'tree'
    | 'rock'
    | 'reed'
    | 'lily'
    | 'lily_flower'
    | 'flower'
    | 'cabin'
    | 'market'
    | 'tackle_shop'
    | 'atlas_sign'
    | 'worm_patch'
    | 'barrel'
    | 'lantern'
    | 'bench'
    | 'rope'
    | 'sign'
    | 'campfire'
    | 'boat'
    | 'water_rock'
    | 'snag'
    | 'crate'
    | 'torii'
    | 'stone_lantern'
    | 'lighthouse';
  x: number; // world px (anchor bottom-center)
  y: number;
  variant?: number;
  solid?: boolean;
  halfW?: number;
  halfH?: number;
  chopsLeft?: number;
  stump?: boolean;
  shakeTimer?: number;
}

export interface TopDownWorld {
  cols: number;
  rows: number;
  tiles: Uint8Array;
  shoreDist: Uint8Array;
  maxShoreDist: number;
  props: WorldProp[];
  chunkCols: number;
  chunkRows: number;
  propChunks: WorldProp[][];
  flatChunks: WorldProp[][];
  specialProps: WorldProp[];
  layout: WaterLayout;
  pierDir: 'south' | 'north' | 'east' | 'west';
  spawnX: number;
  spawnY: number;
  boatDockX: number;
  boatDockY: number;
  houseZone: { x: number; y: number; r: number };
  marketZone: { x: number; y: number; r: number };
  tackleZone: { x: number; y: number; r: number };
  atlasZone: { x: number; y: number; r: number };
  wormZone: { x: number; y: number; r: number };
  pierTiles: { x: number; y: number }[];
  waterCenterX: number;
  waterCenterY: number;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function isWaterTile(t: GroundTile): boolean {
  return (
    t === GroundTile.WATER_SHALLOW ||
    t === GroundTile.WATER_MID ||
    t === GroundTile.WATER_DEEP
  );
}

export function isWalkableTile(t: GroundTile): boolean {
  return !isWaterTile(t) && t !== GroundTile.BRIDGE_POST;
}

function getMapSize(water: WaterBody): { cols: number; rows: number } {
  // Oceans are ~3× the area of seas (360×252 = 90,720 → 624×436 = 272,064 tiles)!
  if (water.type === 'ocean') return { cols: 624, rows: 436 };
  // ~6.3× village pond area (144×100 = 14,400 → 360×252 = 90,720 tiles) for vast open seas!
  if (water.type === 'sea') return { cols: 360, rows: 252 };
  if (water.type === 'river') return { cols: 280, rows: 176 };
  if (water.type === 'fjord' || water.type === 'bay' || water.type === 'lagoon') {
    return { cols: 222, rows: 146 };
  }
  if (water.type === 'lake') return { cols: 194, rows: 132 };
  return { cols: 144, rows: 100 };
}

export function generateTopDownWorld(water: WaterBody): TopDownWorld {
  const rand = mulberry32(water.seed || 42);
  const { cols, rows } = getMapSize(water);
  const layout: WaterLayout = water.layout || 'south_pier';
  const tiles = new Uint8Array(cols * rows);

  const set = (x: number, y: number, id: GroundTile) => {
    if (x < 0 || x >= cols || y < 0 || y >= rows) return;
    tiles[y * cols + x] = id;
  };
  const get = (x: number, y: number): GroundTile => {
    if (x < 0 || x >= cols || y < 0 || y >= rows) return GroundTile.WATER_DEEP;
    return tiles[y * cols + x] as GroundTile;
  };
  const fillRect = (x0: number, y0: number, x1: number, y1: number, id: GroundTile) => {
    for (let y = Math.floor(y0); y <= Math.floor(y1); y++) {
      for (let x = Math.floor(x0); x <= Math.floor(x1); x++) set(x, y, id);
    }
  };
  const clearWaterRect = (x0: number, y0: number, x1: number, y1: number, id: GroundTile) => {
    for (let y = Math.floor(y0); y <= Math.floor(y1); y++) {
      for (let x = Math.floor(x0); x <= Math.floor(x1); x++) {
        if (isWaterTile(get(x, y))) set(x, y, id);
      }
    }
  };

  // Base meadow
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      set(x, y, rand() < 0.22 ? GroundTile.GRASS_ALT : GroundTile.GRASS);
    }
  }

  const p1 = rand() * Math.PI * 2;
  const p2 = rand() * Math.PI * 2;
  let cx = cols * 0.5;
  let cy = rows * 0.62;

  // ---- Shape vastly larger water bodies — huge open seas fill almost the entire 5x map! ----
  if (water.type === 'sea' || water.type === 'ocean') {
    fillRect(0, 0, cols - 1, rows - 1, GroundTile.WATER_DEEP);
    if (layout === 'island_cove') {
      // Compact harbor island base facing boundless open sea/ocean in every direction
      const icx = cols * 0.5;
      const icy = rows * 0.44;
      const irx = water.type === 'ocean' ? cols * 0.068 : cols * 0.11;
      const iry = water.type === 'ocean' ? rows * 0.068 : rows * 0.11;
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          const dx = (x - icx) / irx;
          const dy = (y - icy) / iry;
          const angle = Math.atan2(dy, dx);
          const wobble = Math.sin(angle * 3 + p1) * 0.08 + Math.cos(angle * 4 + p2) * 0.05;
          const d = Math.hypot(dx, dy) + wobble;
          if (d < 0.78) set(x, y, rand() < 0.22 ? GroundTile.GRASS_ALT : GroundTile.GRASS);
          else if (d < 0.94) set(x, y, GroundTile.SAND);
          else if (d < 1.18) set(x, y, GroundTile.WATER_SHALLOW);
          else if (d < 1.48) set(x, y, GroundTile.WATER_MID);
        }
      }
      cx = icx;
      cy = rows * 0.78;
    } else if (layout === 'north_pier') {
      // Southern coastal shelf opening north onto vast sea
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          const shoreCurve = rows * 0.76 + Math.sin(x * 0.032 + p1) * 6 + Math.cos(x * 0.015 + p2) * 4;
          const distFromShore = shoreCurve - y;
          if (distFromShore <= -2) set(x, y, rand() < 0.2 ? GroundTile.GRASS_ALT : GroundTile.GRASS);
          else if (distFromShore <= 3) set(x, y, GroundTile.SAND);
          else if (distFromShore <= 9) set(x, y, GroundTile.WATER_SHALLOW);
          else if (distFromShore <= 16) set(x, y, GroundTile.WATER_MID);
          else set(x, y, GroundTile.WATER_DEEP);
        }
      }
      cx = cols * 0.5;
      cy = rows * 0.3;
    } else {
      // Wide dramatic northern coastal shelf opening south onto an enormous deep sea
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          const shoreCurve = rows * 0.24 + Math.sin(x * 0.032 + p1) * 6 + Math.cos(x * 0.015 + p2) * 4;
          const distFromShore = y - shoreCurve;
          if (distFromShore <= -2) set(x, y, rand() < 0.2 ? GroundTile.GRASS_ALT : GroundTile.GRASS);
          else if (distFromShore <= 3) set(x, y, GroundTile.SAND);
          else if (distFromShore <= 9) set(x, y, GroundTile.WATER_SHALLOW);
          else if (distFromShore <= 16) set(x, y, GroundTile.WATER_MID);
          else set(x, y, GroundTile.WATER_DEEP);
        }
      }
      cx = cols * 0.5;
      cy = rows * 0.72;
    }
  } else if (water.type === 'river') {
    const isEastVillage = layout === 'east_bank';
    const riverBaseX = isEastVillage ? cols * 0.37 : cols * 0.63;
    const halfWidth = cols * 0.28; // Enormous flowing river!

    for (let y = 0; y < rows; y++) {
      const t = y / rows;
      const meander =
        Math.sin(t * Math.PI * 2.4 + p1) * (cols * 0.055) +
        Math.cos(t * Math.PI * 4.8 + p2) * (cols * 0.02);
      const center = riverBaseX + meander;
      const localHalf = halfWidth + Math.sin(t * Math.PI * 3.2 + p2) * (cols * 0.026);

      for (let x = 0; x < cols; x++) {
        const dist = Math.abs(x - center);
        // Add deep channel pockets & sandy riverbars
        const pocket = Math.sin(y * 0.14 + p1) * Math.cos(x * 0.11 + p2) * 0.16;
        const norm = dist / localHalf + pocket;
        if (norm < 0.46) set(x, y, GroundTile.WATER_DEEP);
        else if (norm < 0.82) set(x, y, GroundTile.WATER_MID);
        else if (norm < 0.99) set(x, y, GroundTile.WATER_SHALLOW);
        else if (norm < 1.1) set(x, y, GroundTile.SAND);
      }
    }
    cx = riverBaseX;
    cy = rows * 0.5;
  } else if (layout === 'island_cove') {
    // Huge open bay/lagoon filling almost the whole map with a spacious island village!
    fillRect(0, 0, cols - 1, rows - 1, GroundTile.WATER_DEEP);
    const icx = cols * 0.5;
    const icy = rows * 0.44;
    const irx = cols * 0.28;
    const iry = rows * 0.24;
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const dx = (x - icx) / irx;
        const dy = (y - icy) / iry;
        const angle = Math.atan2(dy, dx);
        const wobble = Math.sin(angle * 3 + p1) * 0.08 + Math.cos(angle * 4 + p2) * 0.05;
        const d = Math.hypot(dx, dy) + wobble;
        if (d < 0.78) set(x, y, rand() < 0.2 ? GroundTile.GRASS_ALT : GroundTile.GRASS);
        else if (d < 0.94) set(x, y, GroundTile.SAND);
        else if (d < 1.16) set(x, y, GroundTile.WATER_SHALLOW);
        else if (d < 1.5) set(x, y, GroundTile.WATER_MID);
        else set(x, y, GroundTile.WATER_DEEP);
      }
    }
    cx = icx;
    cy = rows * 0.8;
  } else {
    let rx = cols * 0.4;
    let ry = rows * 0.34;
    if (layout === 'south_pier') {
      cx = cols * 0.52;
      cy = rows * 0.68;
      rx = water.type === 'pond' ? cols * 0.36 : cols * 0.44;
      ry = water.type === 'pond' ? rows * 0.29 : rows * 0.34;
    } else if (layout === 'north_pier') {
      cx = cols * 0.5;
      cy = rows * 0.32;
      rx = cols * 0.46;
      ry = rows * 0.34;
    } else if (layout === 'west_bank') {
      cx = cols * 0.68;
      cy = rows * 0.5;
      rx = cols * 0.4;
      ry = rows * 0.43;
    } else if (layout === 'east_bank') {
      cx = cols * 0.32;
      cy = rows * 0.5;
      rx = cols * 0.4;
      ry = rows * 0.43;
    }

    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const dx = (x - cx) / rx;
        const dy = (y - cy) / ry;
        const angle = Math.atan2(dy, dx);
        const wobble = Math.sin(angle * 3 + p1) * 0.12 + Math.cos(angle * 5 + p2) * 0.07;
        const d = Math.hypot(dx, dy) + wobble;
        if (d < 0.56) set(x, y, GroundTile.WATER_DEEP);
        else if (d < 0.86) set(x, y, GroundTile.WATER_MID);
        else if (d < 1.0) set(x, y, GroundTile.WATER_SHALLOW);
        else if (d < 1.12) set(x, y, GroundTile.SAND);
      }
    }
  }

  const props: WorldProp[] = [];
  const pierTiles: { x: number; y: number }[] = [];
  let pierDir: 'south' | 'north' | 'east' | 'west' = 'south';
  let spawnX = Math.floor(cols * 0.5) * TILE;
  let spawnY = Math.floor(rows * 0.35) * TILE;
  let boatDockX = spawnX + 3 * TILE;
  let boatDockY = spawnY + 3 * TILE;
  let cabinX = 12 * TILE, cabinY = 7 * TILE;
  let atlasX = 18 * TILE, atlasY = 8 * TILE;
  let marketX = 27 * TILE, marketY = 7 * TILE;
  let tackleX = 33 * TILE, tackleY = 7 * TILE;
  let wormX = 7.5 * TILE, wormY = 9 * TILE;

  const pierGuard = { x0: 0, y0: 0, x1: 0, y1: 0 };

  // Helper to guarantee a clear boat dock water tile right next to the pier
  const carveDockWater = (bx: number, by: number) => {
    const tx = Math.max(2, Math.min(cols - 3, Math.floor(bx / TILE)));
    const ty = Math.max(2, Math.min(rows - 3, Math.floor(by / TILE)));
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const cur = get(tx + dx, ty + dy);
        if (!isWaterTile(cur) && cur !== GroundTile.PIER_PLANK && cur !== GroundTile.PIER_EDGE) {
          set(tx + dx, ty + dy, GroundTile.WATER_SHALLOW);
        }
      }
    }
    return { x: (tx + 0.5) * TILE, y: (ty + 0.5) * TILE };
  };

  if (layout === 'south_pier') {
    pierDir = 'south';
    const shoreBand = Math.max(22, Math.floor(rows * 0.31));
    clearWaterRect(3, 2, cols - 4, shoreBand, GroundTile.SAND);
    fillRect(3, 2, cols - 4, shoreBand - 2, GroundTile.GRASS);
    const pierX = Math.floor(cols * 0.5);
    let pierTop = shoreBand - 1;
    for (let y = Math.max(14, shoreBand - 3); y < rows - 10; y++) {
      if (isWaterTile(get(pierX + 1, y))) {
        pierTop = Math.max(15, y - 2);
        break;
      }
    }
    const pierEnd = Math.min(rows - 8, pierTop + 8);
    fillRect(pierX, pierTop, pierX + 2, pierEnd - 1, GroundTile.PIER_PLANK);
    fillRect(pierX, pierEnd, pierX + 2, pierEnd, GroundTile.PIER_EDGE);
    for (let y = pierTop; y <= pierEnd; y++) {
      for (let x = pierX; x <= pierX + 2; x++) pierTiles.push({ x, y });
    }
    Object.assign(pierGuard, { x0: pierX - 2, y0: pierTop - 1, x1: pierX + 5, y1: pierEnd + 2 });

    const leftX = Math.max(8, pierX - 26);
    const rightX = Math.min(cols - 8, pierX + 26);
    fillRect(leftX, pierTop - 1, rightX, pierTop, GroundTile.PATH);
    fillRect(pierX - 15, pierTop - 6, pierX - 14, pierTop, GroundTile.PATH);
    fillRect(pierX + 8, pierTop - 6, pierX + 9, pierTop, GroundTile.PATH);
    fillRect(pierX + 20, pierTop - 6, pierX + 21, pierTop, GroundTile.PATH);

    cabinX = (pierX - 14.5) * TILE; cabinY = (pierTop - 7.5) * TILE;
    atlasX = (pierX - 4.5) * TILE; atlasY = (pierTop - 3.0) * TILE;
    marketX = (pierX + 8.5) * TILE; marketY = (pierTop - 7.0) * TILE;
    tackleX = (pierX + 20.5) * TILE; tackleY = (pierTop - 7.5) * TILE;
    wormX = (pierX - 23.5) * TILE; wormY = (pierTop - 3.0) * TILE;
    spawnX = (pierX + 1.5) * TILE;
    spawnY = (pierTop + 2.4) * TILE;

    const dock = carveDockWater((pierX + 4.4) * TILE, (pierEnd - 1) * TILE);
    boatDockX = dock.x;
    boatDockY = dock.y;

    props.push({ kind: 'lantern', x: (pierX + 0.45) * TILE, y: (pierEnd + 0.2) * TILE, solid: true, halfW: 4, halfH: 4 });
    props.push({ kind: 'rope', x: (pierX + 2.55) * TILE, y: (pierEnd - 0.1) * TILE, solid: false });
    props.push({ kind: 'bench', x: (pierX - 8.2) * TILE, y: (pierTop - 2.0) * TILE, solid: true, halfW: 10, halfH: 4 });
    props.push({ kind: 'campfire', x: (pierX + 4.0) * TILE, y: (pierTop - 2.2) * TILE, solid: true, halfW: 6, halfH: 5 });
    props.push({ kind: 'barrel', x: (pierX + 14.5) * TILE, y: (pierTop - 2.4) * TILE, solid: true, halfW: 5, halfH: 4 });
  } else if (layout === 'north_pier') {
    pierDir = 'north';
    const shoreBand = Math.min(rows - 22, Math.floor(rows * 0.72));
    clearWaterRect(3, shoreBand, cols - 4, rows - 3, GroundTile.SAND);
    fillRect(3, shoreBand + 2, cols - 4, rows - 3, GroundTile.GRASS);
    const pierX = Math.floor(cols * 0.5);
    let pierBottom = shoreBand + 1;
    for (let y = Math.min(rows - 15, shoreBand + 3); y > 6; y--) {
      if (isWaterTile(get(pierX + 1, y))) {
        pierBottom = Math.min(rows - 16, y + 2);
        break;
      }
    }
    const pierTip = Math.max(8, pierBottom - 8);
    fillRect(pierX, pierTip, pierX + 2, pierTip, GroundTile.PIER_EDGE);
    fillRect(pierX, pierTip + 1, pierX + 2, pierBottom, GroundTile.PIER_PLANK);
    for (let y = pierTip; y <= pierBottom; y++) {
      for (let x = pierX; x <= pierX + 2; x++) pierTiles.push({ x, y });
    }
    Object.assign(pierGuard, { x0: pierX - 2, y0: pierTip - 1, x1: pierX + 5, y1: pierBottom + 2 });

    const leftX = Math.max(8, pierX - 26);
    const rightX = Math.min(cols - 8, pierX + 26);
    fillRect(leftX, pierBottom, rightX, pierBottom + 1, GroundTile.PATH);
    fillRect(pierX - 21, pierBottom, pierX - 20, pierBottom + 7, GroundTile.PATH);
    fillRect(pierX - 9, pierBottom, pierX - 8, pierBottom + 7, GroundTile.PATH);
    fillRect(pierX + 14, pierBottom, pierX + 15, pierBottom + 7, GroundTile.PATH);

    tackleX = (pierX - 20.5) * TILE; tackleY = (pierBottom + 8.5) * TILE;
    marketX = (pierX - 8.5) * TILE; marketY = (pierBottom + 8.5) * TILE;
    atlasX = (pierX + 5.5) * TILE; atlasY = (pierBottom + 3.2) * TILE;
    cabinX = (pierX + 14.5) * TILE; cabinY = (pierBottom + 8.5) * TILE;
    wormX = (pierX + 23.0) * TILE; wormY = (pierBottom + 3.2) * TILE;
    spawnX = (pierX + 1.5) * TILE;
    spawnY = (pierBottom - 2.4) * TILE;

    const dock = carveDockWater((pierX + 4.4) * TILE, (pierTip + 1.5) * TILE);
    boatDockX = dock.x;
    boatDockY = dock.y;

    props.push({ kind: 'lantern', x: (pierX + 0.45) * TILE, y: (pierTip + 0.7) * TILE, solid: true, halfW: 4, halfH: 4 });
    props.push({ kind: 'rope', x: (pierX + 2.55) * TILE, y: (pierTip + 1.0) * TILE, solid: false });
    props.push({ kind: 'campfire', x: (pierX - 3.0) * TILE, y: (pierBottom + 3.2) * TILE, solid: true, halfW: 6, halfH: 5 });
    props.push({ kind: 'bench', x: (pierX + 1.2) * TILE, y: (pierBottom + 3.5) * TILE, solid: true, halfW: 10, halfH: 4 });
    props.push({ kind: 'barrel', x: (pierX - 14.5) * TILE, y: (pierBottom + 3.2) * TILE, solid: true, halfW: 5, halfH: 4 });
  } else if (layout === 'west_bank') {
    pierDir = 'east';
    const shoreX = Math.max(22, Math.floor(cols * 0.25));
    clearWaterRect(2, 3, shoreX, rows - 4, GroundTile.SAND);
    fillRect(2, 3, shoreX - 2, rows - 4, GroundTile.GRASS);
    const pierY = Math.floor(rows * 0.5);
    let pierStart = shoreX - 1;
    for (let x = Math.max(16, shoreX - 4); x < cols - 8; x++) {
      if (isWaterTile(get(x, pierY + 1))) {
        pierStart = Math.max(17, x - 2);
        break;
      }
    }
    const pierEnd = Math.min(cols - 12, pierStart + 9);
    fillRect(pierStart, pierY, pierEnd, pierY + 2, GroundTile.PIER_PLANK);
    for (let x = pierStart; x <= pierEnd; x++) {
      for (let y = pierY; y <= pierY + 2; y++) pierTiles.push({ x, y });
    }
    Object.assign(pierGuard, { x0: pierStart - 1, y0: pierY - 2, x1: pierEnd + 2, y1: pierY + 5 });

    const roadX = Math.max(14, pierStart - 5);
    fillRect(roadX, Math.max(6, pierY - 22), roadX + 1, Math.min(rows - 6, pierY + 22), GroundTile.PATH);
    fillRect(roadX, pierY, pierStart, pierY + 1, GroundTile.PATH);

    cabinX = (roadX - 7.0) * TILE; cabinY = (pierY - 14.0) * TILE;
    tackleX = (roadX - 7.5) * TILE; tackleY = (pierY - 1.5) * TILE;
    marketX = (roadX - 6.8) * TILE; marketY = (pierY + 11.5) * TILE;
    atlasX = (roadX + 2.4) * TILE; atlasY = (pierY - 7.5) * TILE;
    wormX = (roadX - 0.5) * TILE; wormY = (pierY + 18.0) * TILE;
    spawnX = (pierStart + 2.6) * TILE;
    spawnY = (pierY + 1.5) * TILE;

    const dock = carveDockWater((pierEnd - 1.0) * TILE, (pierY + 4.4) * TILE);
    boatDockX = dock.x;
    boatDockY = dock.y;

    props.push({ kind: 'lantern', x: (pierEnd - 0.2) * TILE, y: (pierY + 0.5) * TILE, solid: true, halfW: 4, halfH: 4 });
    props.push({ kind: 'rope', x: (pierEnd - 0.4) * TILE, y: (pierY + 2.4) * TILE, solid: false });
    props.push({ kind: 'campfire', x: (roadX + 2.8) * TILE, y: (pierY + 5.2) * TILE, solid: true, halfW: 6, halfH: 5 });
    props.push({ kind: 'bench', x: (roadX + 2.8) * TILE, y: (pierY + 8.0) * TILE, solid: true, halfW: 10, halfH: 4 });
    props.push({ kind: 'barrel', x: (roadX - 1.4) * TILE, y: (pierY + 5.4) * TILE, solid: true, halfW: 5, halfH: 4 });
  } else if (layout === 'east_bank') {
    pierDir = 'west';
    const shoreX = Math.min(cols - 22, Math.floor(cols * 0.74));
    clearWaterRect(shoreX, 3, cols - 3, rows - 4, GroundTile.SAND);
    fillRect(shoreX + 2, 3, cols - 3, rows - 4, GroundTile.GRASS);
    const pierY = Math.floor(rows * 0.5);
    let pierStart = shoreX + 1;
    for (let x = Math.min(cols - 16, shoreX + 4); x > 8; x--) {
      if (isWaterTile(get(x, pierY + 1))) {
        pierStart = Math.min(cols - 17, x + 2);
        break;
      }
    }
    const pierTip = Math.max(8, pierStart - 9);
    fillRect(pierTip, pierY, pierStart, pierY + 2, GroundTile.PIER_PLANK);
    for (let x = pierTip; x <= pierStart; x++) {
      for (let y = pierY; y <= pierY + 2; y++) pierTiles.push({ x, y });
    }
    Object.assign(pierGuard, { x0: pierTip - 2, y0: pierY - 2, x1: pierStart + 1, y1: pierY + 5 });

    const roadX = Math.min(cols - 15, pierStart + 5);
    fillRect(roadX, Math.max(6, pierY - 22), roadX + 1, Math.min(rows - 6, pierY + 22), GroundTile.PATH);
    fillRect(pierStart, pierY, roadX + 1, pierY + 1, GroundTile.PATH);

    marketX = (roadX + 8.0) * TILE; marketY = (pierY - 13.5) * TILE;
    tackleX = (roadX + 8.5) * TILE; tackleY = (pierY - 1.0) * TILE;
    cabinX = (roadX + 8.0) * TILE; cabinY = (pierY + 12.0) * TILE;
    atlasX = (roadX - 2.4) * TILE; atlasY = (pierY - 7.5) * TILE;
    wormX = (roadX + 0.5) * TILE; wormY = (pierY + 18.0) * TILE;
    spawnX = (pierStart - 2.6) * TILE;
    spawnY = (pierY + 1.5) * TILE;

    const dock = carveDockWater((pierTip + 1.0) * TILE, (pierY + 4.4) * TILE);
    boatDockX = dock.x;
    boatDockY = dock.y;

    props.push({ kind: 'lantern', x: (pierTip + 0.6) * TILE, y: (pierY + 0.5) * TILE, solid: true, halfW: 4, halfH: 4 });
    props.push({ kind: 'rope', x: (pierTip + 0.8) * TILE, y: (pierY + 2.4) * TILE, solid: false });
    props.push({ kind: 'campfire', x: (roadX - 2.8) * TILE, y: (pierY + 5.2) * TILE, solid: true, halfW: 6, halfH: 5 });
    props.push({ kind: 'bench', x: (roadX - 2.8) * TILE, y: (pierY + 8.0) * TILE, solid: true, halfW: 10, halfH: 4 });
    props.push({ kind: 'barrel', x: (roadX + 2.2) * TILE, y: (pierY + 5.6) * TILE, solid: true, halfW: 5, halfH: 4 });
  } else if (layout === 'island_cove') {
    // island_cove: Spacious central village island inside a vast open sea!
    pierDir = 'south';
    const icx = Math.floor(cols * 0.5);
    const icy = Math.floor(rows * 0.44);
    clearWaterRect(icx - 22, icy - 10, icx + 22, icy + 11, GroundTile.SAND);
    fillRect(icx - 20, icy - 9, icx + 20, icy + 9, GroundTile.GRASS);

    const pierX = icx - 1;
    let pierTop = icy + 9;
    for (let y = icy + 7; y < rows - 8; y++) {
      if (isWaterTile(get(pierX + 1, y))) {
        pierTop = Math.max(icy + 8, y - 1);
        break;
      }
    }
    const pierEnd = Math.min(rows - 8, pierTop + 8);
    fillRect(pierX, pierTop, pierX + 2, pierEnd - 1, GroundTile.PIER_PLANK);
    fillRect(pierX, pierEnd, pierX + 2, pierEnd, GroundTile.PIER_EDGE);
    for (let y = pierTop; y <= pierEnd; y++) {
      for (let x = pierX; x <= pierX + 2; x++) pierTiles.push({ x, y });
    }
    Object.assign(pierGuard, { x0: pierX - 2, y0: pierTop - 1, x1: pierX + 5, y1: pierEnd + 2 });

    fillRect(icx - 17, icy + 3, icx + 17, icy + 4, GroundTile.PATH);
    fillRect(icx - 1, icy - 4, icx + 1, pierTop, GroundTile.PATH);

    cabinX = (icx - 14.0) * TILE; cabinY = (icy - 4.0) * TILE;
    atlasX = (icx - 4.5) * TILE; atlasY = (icy + 0.5) * TILE;
    marketX = (icx + 4.5) * TILE; marketY = (icy - 4.0) * TILE;
    tackleX = (icx + 15.5) * TILE; tackleY = (icy - 3.5) * TILE;
    wormX = (icx - 14.5) * TILE; wormY = (icy + 6.5) * TILE;
    spawnX = (pierX + 1.5) * TILE;
    spawnY = (pierTop + 2.4) * TILE;

    const dock = carveDockWater((pierX + 4.4) * TILE, (pierEnd - 1.0) * TILE);
    boatDockX = dock.x;
    boatDockY = dock.y;

    props.push({ kind: 'lantern', x: (pierX + 0.45) * TILE, y: (pierEnd + 0.2) * TILE, solid: true, halfW: 4, halfH: 4 });
    props.push({ kind: 'rope', x: (pierX + 2.55) * TILE, y: (pierEnd - 0.1) * TILE, solid: false });
    props.push({ kind: 'campfire', x: (icx + 4.5) * TILE, y: (icy + 6.5) * TILE, solid: true, halfW: 6, halfH: 5 });
    props.push({ kind: 'barrel', x: (icx + 10.5) * TILE, y: (icy + 6.2) * TILE, solid: true, halfW: 5, halfH: 4 });
  } else if (layout === 'peninsula') {
    pierDir = 'east';
    const capeX = Math.floor(cols * 0.36);
    const capeY = Math.floor(rows * 0.46);
    fillRect(capeX - 18, capeY - 19, capeX + 13, capeY + 17, GroundTile.GRASS);
    clearWaterRect(capeX + 12, capeY - 19, capeX + 16, capeY + 17, GroundTile.SAND);

    const pierY = capeY;
    const pierStart = capeX + 12;
    const pierEnd = Math.min(cols - 12, pierStart + 10);
    fillRect(pierStart, pierY, pierEnd, pierY + 2, GroundTile.PIER_PLANK);
    for (let x = pierStart; x <= pierEnd; x++) {
      for (let y = pierY; y <= pierY + 2; y++) pierTiles.push({ x, y });
    }
    Object.assign(pierGuard, { x0: pierStart - 1, y0: pierY - 2, x1: pierEnd + 2, y1: pierY + 5 });

    fillRect(capeX - 12, pierY, pierStart, pierY + 1, GroundTile.PATH);
    fillRect(capeX - 2, capeY - 15, capeX - 1, capeY + 14, GroundTile.PATH);

    cabinX = (capeX - 10.5) * TILE; cabinY = (capeY - 10.0) * TILE;
    tackleX = (capeX + 6.0) * TILE; tackleY = (capeY - 10.5) * TILE;
    atlasX = (capeX - 9.5) * TILE; atlasY = (capeY + 5.5) * TILE;
    marketX = (capeX + 6.5) * TILE; marketY = (capeY + 9.5) * TILE;
    wormX = (capeX - 9.5) * TILE; wormY = (capeY + 12.5) * TILE;
    spawnX = (pierStart + 3.0) * TILE;
    spawnY = (pierY + 1.5) * TILE;

    const dock = carveDockWater((pierEnd - 1.0) * TILE, (pierY + 4.4) * TILE);
    boatDockX = dock.x;
    boatDockY = dock.y;

    props.push({ kind: 'lantern', x: (pierEnd - 0.2) * TILE, y: (pierY + 0.5) * TILE, solid: true, halfW: 4, halfH: 4 });
    props.push({ kind: 'rope', x: (pierEnd - 0.4) * TILE, y: (pierY + 2.4) * TILE, solid: false });
    props.push({ kind: 'campfire', x: (capeX + 3.0) * TILE, y: (pierY - 3.6) * TILE, solid: true, halfW: 6, halfH: 5 });
    props.push({ kind: 'bench', x: (capeX - 5.5) * TILE, y: (pierY - 3.2) * TILE, solid: true, halfW: 10, halfH: 4 });
    props.push({ kind: 'barrel', x: (capeX + 7.5) * TILE, y: (pierY + 3.2) * TILE, solid: true, halfW: 5, halfH: 4 });
  } else if (layout === 'twin_coves') {
    pierDir = 'south';
    const px = Math.floor(cols * 0.5);
    const shoreY = Math.max(18, Math.floor(rows * 0.2));
    fillRect(px - 28, 3, px + 28, shoreY + 4, GroundTile.GRASS);
    clearWaterRect(px - 28, shoreY + 3, px + 28, shoreY + 6, GroundTile.SAND);

    let pierTop = shoreY + 4;
    for (let y = shoreY; y < rows - 8; y++) {
      if (isWaterTile(get(px + 1, y))) {
        pierTop = Math.max(shoreY + 3, y - 1);
        break;
      }
    }
    const pierEnd = Math.min(rows - 10, pierTop + 10);
    fillRect(px, pierTop, px + 2, pierEnd - 1, GroundTile.PIER_PLANK);
    fillRect(px, pierEnd, px + 2, pierEnd, GroundTile.PIER_EDGE);
    for (let y = pierTop; y <= pierEnd; y++) {
      for (let x = px; x <= px + 2; x++) pierTiles.push({ x, y });
    }
    Object.assign(pierGuard, { x0: px - 2, y0: pierTop - 1, x1: px + 5, y1: pierEnd + 2 });

    fillRect(px - 24, shoreY + 1, px + 24, shoreY + 2, GroundTile.PATH);
    fillRect(px, shoreY + 1, px + 1, pierTop, GroundTile.PATH);

    marketX = (px - 20.0) * TILE; marketY = (shoreY - 5.2) * TILE;
    cabinX = (px - 8.5) * TILE; cabinY = (shoreY - 5.5) * TILE;
    atlasX = (px + 5.5) * TILE; atlasY = (shoreY - 1.8) * TILE;
    tackleX = (px + 15.5) * TILE; tackleY = (shoreY - 5.5) * TILE;
    wormX = (px + 23.5) * TILE; wormY = (shoreY - 0.5) * TILE;
    spawnX = (px + 1.5) * TILE;
    spawnY = (pierTop + 3.0) * TILE;

    const dock = carveDockWater((px + 4.6) * TILE, (pierEnd - 1.0) * TILE);
    boatDockX = dock.x;
    boatDockY = dock.y;

    props.push({ kind: 'lantern', x: (px + 0.45) * TILE, y: (pierEnd + 0.2) * TILE, solid: true, halfW: 4, halfH: 4 });
    props.push({ kind: 'rope', x: (px + 2.55) * TILE, y: (pierEnd - 0.1) * TILE, solid: false });
    props.push({ kind: 'campfire', x: (px - 14.2) * TILE, y: (shoreY - 1.2) * TILE, solid: true, halfW: 6, halfH: 5 });
    props.push({ kind: 'bench', x: (px - 4.0) * TILE, y: (shoreY - 1.2) * TILE, solid: true, halfW: 10, halfH: 4 });
    props.push({ kind: 'lighthouse', x: (px + 1.8) * TILE, y: (shoreY - 9.0) * TILE, solid: true, halfW: 18, halfH: 18 });
  } else if (layout === 'delta_bridge') {
    pierDir = 'east';
    const shoreX = Math.max(22, Math.floor(cols * 0.24));
    clearWaterRect(2, 3, shoreX, rows - 4, GroundTile.SAND);
    fillRect(2, 3, shoreX - 2, rows - 4, GroundTile.GRASS);
    const pierY = Math.floor(rows * 0.52);
    let pierStart = shoreX - 1;
    for (let x = Math.max(16, shoreX - 4); x < cols - 8; x++) {
      if (isWaterTile(get(x, pierY + 1))) {
        pierStart = Math.max(17, x - 2);
        break;
      }
    }
    const pierEnd = Math.min(cols - 16, pierStart + 16);
    fillRect(pierStart, pierY, pierEnd, pierY + 2, GroundTile.PIER_PLANK);
    for (let x = pierStart; x <= pierEnd; x++) {
      for (let y = pierY; y <= pierY + 2; y++) pierTiles.push({ x, y });
    }
    Object.assign(pierGuard, { x0: pierStart - 1, y0: pierY - 2, x1: pierEnd + 2, y1: pierY + 5 });

    const roadX = Math.max(14, pierStart - 5);
    fillRect(roadX, Math.max(6, pierY - 22), roadX + 1, Math.min(rows - 6, pierY + 22), GroundTile.PATH);
    fillRect(roadX, pierY, pierStart, pierY + 1, GroundTile.PATH);

    tackleX = (roadX - 7.5) * TILE; tackleY = (pierY - 14.0) * TILE;
    marketX = (roadX - 7.0) * TILE; marketY = (pierY - 2.0) * TILE;
    cabinX = (roadX - 7.5) * TILE; cabinY = (pierY + 11.5) * TILE;
    atlasX = (roadX + 2.4) * TILE; atlasY = (pierY - 8.2) * TILE;
    wormX = (roadX + 0.5) * TILE; wormY = (pierY + 18.0) * TILE;
    spawnX = (pierStart + 4.5) * TILE;
    spawnY = (pierY + 1.5) * TILE;

    const dock = carveDockWater((pierEnd - 1.5) * TILE, (pierY + 4.4) * TILE);
    boatDockX = dock.x;
    boatDockY = dock.y;

    props.push({ kind: 'lantern', x: (pierEnd - 0.3) * TILE, y: (pierY + 0.4) * TILE, solid: true, halfW: 4, halfH: 4 });
    props.push({ kind: 'lantern', x: (pierStart + 6.5) * TILE, y: (pierY + 0.4) * TILE, solid: true, halfW: 4, halfH: 4 });
    props.push({ kind: 'rope', x: (pierEnd - 0.5) * TILE, y: (pierY + 2.4) * TILE, solid: false });
    props.push({ kind: 'campfire', x: (roadX + 2.8) * TILE, y: (pierY + 5.2) * TILE, solid: true, halfW: 6, halfH: 5 });
    props.push({ kind: 'bench', x: (pierStart + 8.0) * TILE, y: (pierY + 2.6) * TILE, solid: true, halfW: 10, halfH: 4 });
    props.push({ kind: 'barrel', x: (roadX - 1.4) * TILE, y: (pierY + 5.4) * TILE, solid: true, halfW: 5, halfH: 4 });
  }

  // Compute actual 3D render/interaction centers FIRST so terrain pads & tree clearance are exact!
  const zoneOffset = (bx: number, by: number, dx: number, dy: number) => ({ x: bx + dx, y: by + dy });
  const mZone =
    layout === 'north_pier'
      ? zoneOffset(marketX, marketY, 0, -14)
      : layout === 'west_bank'
        ? zoneOffset(marketX, marketY, 22, 0)
        : layout === 'east_bank'
          ? zoneOffset(marketX, marketY, -22, 0)
          : zoneOffset(marketX, marketY, 0, 12);
  const tZone =
    layout === 'north_pier'
      ? zoneOffset(tackleX, tackleY, 0, -14)
      : layout === 'west_bank'
        ? zoneOffset(tackleX, tackleY, 22, 0)
        : layout === 'east_bank'
          ? zoneOffset(tackleX, tackleY, -22, 0)
          : zoneOffset(tackleX, tackleY, 0, 12);
  const aZone =
    layout === 'west_bank'
      ? zoneOffset(atlasX, atlasY, -10, 6)
      : layout === 'east_bank'
        ? zoneOffset(atlasX, atlasY, 10, 6)
        : zoneOffset(atlasX, atlasY, 0, 8);
  const hZone =
    layout === 'north_pier'
      ? zoneOffset(cabinX, cabinY, 0, -14)
      : layout === 'west_bank'
        ? zoneOffset(cabinX, cabinY, 22, 0)
        : layout === 'east_bank'
          ? zoneOffset(cabinX, cabinY, -22, 0)
          : zoneOffset(cabinX, cabinY, 0, 12);

  // Guarantee dry flat grass pads underneath every single building & interactive spot
  const ensureGrassPad = (px: number, py: number, padX: number, padY: number) => {
    const cxT = Math.round(px / TILE);
    const cyT = Math.round(py / TILE);
    for (let dy = -padY; dy <= padY; dy++) {
      for (let dx = -padX; dx <= padX; dx++) {
        const cur = get(cxT + dx, cyT + dy);
        if (cur !== GroundTile.PATH && cur !== GroundTile.PIER_PLANK && cur !== GroundTile.PIER_EDGE) {
          set(cxT + dx, cyT + dy, GroundTile.GRASS);
        }
      }
    }
  };
  ensureGrassPad(hZone.x, hZone.y, 5, 5);
  ensureGrassPad(mZone.x, mZone.y, 3, 3);
  ensureGrassPad(tZone.x, tZone.y, 5, 5);
  ensureGrassPad(aZone.x, aZone.y, 2, 2);
  ensureGrassPad(wormX, wormY, 2, 2);

  // Push core buildings & interactive spots aligned to their actual 3D positions
  props.push({ kind: 'cabin', x: hZone.x, y: hZone.y, solid: true, halfW: 62, halfH: 48 });
  props.push({ kind: 'atlas_sign', x: aZone.x, y: aZone.y, solid: true, halfW: 16, halfH: 8 });
  props.push({ kind: 'market', x: mZone.x, y: mZone.y, solid: true, halfW: 32, halfH: 20 });
  props.push({ kind: 'tackle_shop', x: tZone.x, y: tZone.y, solid: true, halfW: 48, halfH: 32 });
  props.push({ kind: 'worm_patch', x: wormX, y: wormY, solid: false, halfW: 18, halfH: 14 });

  // Extra biome-distinct shore landmarks & crates (strictly clear of buildings!)
  const isClearOfBuildings = (wx: number, wy: number, padPx: number) => {
    if (Math.hypot(wx - hZone.x, wy - hZone.y) < 108 + padPx) return false;
    if (Math.hypot(wx - mZone.x, wy - mZone.y) < 62 + padPx) return false;
    if (Math.hypot(wx - tZone.x, wy - tZone.y) < 92 + padPx) return false;
    if (Math.hypot(wx - aZone.x, wy - aZone.y) < 42 + padPx) return false;
    if (Math.hypot(wx - wormX, wy - wormY) < 40 + padPx) return false;
    if (Math.hypot(wx - spawnX, wy - spawnY) < 42 + padPx) return false;
    if (Math.hypot(wx - boatDockX, wy - boatDockY) < 42 + padPx) return false;
    const tx = wx / TILE;
    const ty = wy / TILE;
    if (tx >= pierGuard.x0 - 1 && tx <= pierGuard.x1 + 1 && ty >= pierGuard.y0 - 1 && ty <= pierGuard.y1 + 1) {
      return false;
    }
    return true;
  };

  if (water.countryId === 'jp') {
    const tx = layout === 'west_bank' ? aZone.x - 42 : layout === 'east_bank' ? aZone.x + 42 : aZone.x;
    const ty = layout === 'west_bank' || layout === 'east_bank' ? aZone.y - 54 : layout === 'north_pier' ? aZone.y + 48 : aZone.y - 52;
    if (isClearOfBuildings(tx, ty, 24)) {
      props.push({ kind: 'torii', x: tx, y: ty, solid: true, halfW: 20, halfH: 8 });
    }
    const sl1x = hZone.x + 114;
    const sl1y = hZone.y + 24;
    if (!isWaterTile(get(Math.floor(sl1x / TILE), Math.floor(sl1y / TILE))) && Math.hypot(sl1x - mZone.x, sl1y - mZone.y) > 58 && Math.hypot(sl1x - tZone.x, sl1y - tZone.y) > 78) {
      props.push({ kind: 'stone_lantern', x: sl1x, y: sl1y, solid: true, halfW: 5, halfH: 4 });
    }
  } else if (water.id === 'no_2' || water.id === 'no_3' || water.id === 'ru_4') {
    const lx = layout === 'north_pier' ? 10 * TILE : layout === 'island_cove' ? (cols * 0.5 + 18) * TILE : (cols - 9) * TILE;
    const ly = layout === 'north_pier' ? (rows - 10) * TILE : layout === 'island_cove' ? (rows * 0.44 + 6) * TILE : 10 * TILE;
    if (isClearOfBuildings(lx, ly, 26)) {
      props.push({ kind: 'lighthouse', x: lx, y: ly, solid: true, halfW: 18, halfH: 18 });
    }
  }

  // Trees, rocks, wildflowers strictly outside full 3D building courtyards, landmarks & paths
  const landmarkObstacles: { x: number; y: number; r: number }[] = [];
  for (const pr of props) {
    if (pr.kind === 'lighthouse') landmarkObstacles.push({ x: pr.x, y: pr.y, r: 84 });
    else if (pr.kind === 'torii') landmarkObstacles.push({ x: pr.x, y: pr.y, r: 68 });
    else if (pr.kind === 'campfire' || pr.kind === 'bench' || pr.kind === 'barrel' || pr.kind === 'lantern' || pr.kind === 'stone_lantern') {
      landmarkObstacles.push({ x: pr.x, y: pr.y, r: 44 });
    }
  }

  for (let y = 2; y < rows - 2; y += 2) {
    for (let x = 2; x < cols - 2; x += 2) {
      const tx = x + Math.floor(rand() * 2);
      const ty = y + Math.floor(rand() * 2);
      const t = get(tx, ty);
      if (t !== GroundTile.GRASS && t !== GroundTile.GRASS_ALT) continue;

      const wx = (tx + 0.5) * TILE;
      const wy = (ty + 0.7) * TILE;

      // Full 3D footprint + generous walking/canopy clearance so no branch ever pokes a building!
      if (!isClearOfBuildings(wx, wy, 44)) continue;

      let blocked = false;
      for (let i = 0; i < landmarkObstacles.length; i++) {
        const ob = landmarkObstacles[i];
        if (Math.hypot(wx - ob.x, wy - ob.y) < ob.r) {
          blocked = true;
          break;
        }
      }
      if (blocked) continue;

      // Keep 2-tile clear margin around walking paths
      let nearPath = false;
      for (let pyOff = -2; pyOff <= 2 && !nearPath; pyOff++) {
        for (let pxOff = -2; pxOff <= 2; pxOff++) {
          if (get(tx + pxOff, ty + pyOff) === GroundTile.PATH) {
            nearPath = true;
            break;
          }
        }
      }
      if (nearPath) continue;

      if (rand() < 0.54) {
        props.push({
          kind: 'tree',
          x: wx,
          y: wy,
          variant: rand() < 0.5 ? 0 : 1,
          solid: true,
          halfW: 6,
          halfH: 5,
          chopsLeft: 3,
          stump: false,
          shakeTimer: 0,
        });
      } else if (rand() < 0.2) {
        props.push({ kind: 'rock', x: wx, y: wy, solid: true, halfW: 6, halfH: 4 });
      } else if (rand() < 0.55) {
        props.push({ kind: 'flower', x: wx, y: wy, variant: Math.floor(rand() * 3), solid: false });
      }
    }
  }

  // Reeds, lily pads, water boulders & shoreline snags scaled to massive 3× maps!
  const maxRocks = water.type === 'ocean' ? 46 : water.type === 'sea' ? 42 : water.type === 'river' ? 36 : water.countryId === 'no' ? 30 : 20;
  const maxSnags = water.type === 'sea' || water.type === 'ocean' ? 0 : water.type === 'river' ? 20 : 10;
  let rockCount = 0;
  let snagCount = 0;
  for (let y = 1; y < rows - 1; y++) {
    for (let x = 1; x < cols - 1; x++) {
      const t = get(x, y);
      if (x >= pierGuard.x0 && x <= pierGuard.x1 && y >= pierGuard.y0 && y <= pierGuard.y1) continue;
      if (Math.hypot((x + 0.5) * TILE - boatDockX, (y + 0.5) * TILE - boatDockY) < 32) continue;

      if (t === GroundTile.WATER_SHALLOW) {
        const adjLand =
          !isWaterTile(get(x - 1, y)) ||
          !isWaterTile(get(x + 1, y)) ||
          !isWaterTile(get(x, y - 1)) ||
          !isWaterTile(get(x, y + 1));
        if (adjLand && rand() < 0.24) {
          props.push({ kind: 'reed', x: (x + 0.5) * TILE, y: (y + 0.7) * TILE, solid: false });
        } else if (adjLand && water.salinity !== 'salt' && snagCount < maxSnags && rand() < 0.032) {
          props.push({ kind: 'snag', x: (x + 0.5) * TILE, y: (y + 0.6) * TILE, solid: false });
          snagCount++;
        } else if (rand() < 0.14 && water.salinity !== 'salt' && water.type !== 'river') {
          props.push({ kind: rand() < 0.38 ? 'lily_flower' : 'lily', x: (x + 0.5) * TILE, y: (y + 0.5) * TILE, solid: false });
        } else if (rockCount < maxRocks && rand() < 0.045) {
          props.push({ kind: 'water_rock', x: (x + 0.5) * TILE, y: (y + 0.6) * TILE, solid: false });
          rockCount++;
        }
      } else if (
        t === GroundTile.WATER_MID &&
        rockCount < maxRocks &&
        rand() < 0.005 &&
        (water.type === 'river' || water.countryId === 'no' || water.id === 'ru_4' || water.id === 'jp_3')
      ) {
        props.push({ kind: 'water_rock', x: (x + 0.5) * TILE, y: (y + 0.6) * TILE, solid: false });
        rockCount++;
      }
    }
  }

  // (mZone, tZone, aZone, hZone computed above before structure pads & tree clearance)

  // Fast flat-queue BFS shore distance field (in tiles) for offshore rarity/weight progression
  const total = cols * rows;
  const shoreDist = new Uint8Array(total);
  shoreDist.fill(255);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;
  for (let i = 0; i < total; i++) {
    if (!isWaterTile(tiles[i] as GroundTile)) {
      shoreDist[i] = 0;
      queue[tail++] = i;
    }
  }
  let maxShoreDist = 1;
  while (head < tail) {
    const idx = queue[head++];
    const curD = shoreDist[idx];
    if (curD >= 254) continue;
    const nd = curD + 1;
    const cxT = idx % cols;
    const cyT = (idx - cxT) / cols;
    if (cxT + 1 < cols && shoreDist[idx + 1] > nd) {
      shoreDist[idx + 1] = nd;
      if (nd > maxShoreDist) maxShoreDist = nd;
      queue[tail++] = idx + 1;
    }
    if (cxT > 0 && shoreDist[idx - 1] > nd) {
      shoreDist[idx - 1] = nd;
      if (nd > maxShoreDist) maxShoreDist = nd;
      queue[tail++] = idx - 1;
    }
    if (cyT + 1 < rows && shoreDist[idx + cols] > nd) {
      shoreDist[idx + cols] = nd;
      if (nd > maxShoreDist) maxShoreDist = nd;
      queue[tail++] = idx + cols;
    }
    if (cyT > 0 && shoreDist[idx - cols] > nd) {
      shoreDist[idx - cols] = nd;
      if (nd > maxShoreDist) maxShoreDist = nd;
      queue[tail++] = idx - cols;
    }
  }

  // Spatial chunk grid indexing for O(visible) rendering, collisions, lighting & woodcutting
  const chunkCols = Math.ceil(cols / CHUNK_SIZE);
  const chunkRows = Math.ceil(rows / CHUNK_SIZE);
  const chunkCount = chunkCols * chunkRows;
  const propChunks: WorldProp[][] = Array.from({ length: chunkCount }, () => []);
  const flatChunks: WorldProp[][] = Array.from({ length: chunkCount }, () => []);
  const specialProps: WorldProp[] = [];
  const chunkPx = CHUNK_SIZE * TILE;

  for (let i = 0; i < props.length; i++) {
    const pr = props[i];
    const cxC = Math.max(0, Math.min(chunkCols - 1, Math.floor(pr.x / chunkPx)));
    const cyC = Math.max(0, Math.min(chunkRows - 1, Math.floor(pr.y / chunkPx)));
    const cIdx = cyC * chunkCols + cxC;
    const k = pr.kind;
    if (k === 'lily' || k === 'lily_flower' || k === 'flower' || k === 'worm_patch' || k === 'rope') {
      flatChunks[cIdx].push(pr);
    } else {
      propChunks[cIdx].push(pr);
    }
    if (
      k === 'campfire' ||
      k === 'cabin' ||
      k === 'lantern' ||
      k === 'market' ||
      k === 'tackle_shop' ||
      k === 'atlas_sign' ||
      k === 'stone_lantern' ||
      k === 'lighthouse'
    ) {
      specialProps.push(pr);
    }
  }

  return {
    cols,
    rows,
    tiles,
    shoreDist,
    maxShoreDist,
    props,
    chunkCols,
    chunkRows,
    propChunks,
    flatChunks,
    specialProps,
    layout,
    pierDir,
    spawnX,
    spawnY,
    boatDockX,
    boatDockY,
    houseZone: { x: hZone.x, y: hZone.y, r: 38 },
    marketZone: { x: mZone.x, y: mZone.y, r: 36 },
    tackleZone: { x: tZone.x, y: tZone.y, r: 38 },
    atlasZone: { x: aZone.x, y: aZone.y, r: 30 },
    wormZone: { x: wormX, y: wormY + 2, r: 30 },
    pierTiles,
    waterCenterX: cx * TILE,
    waterCenterY: cy * TILE,
  };
}
