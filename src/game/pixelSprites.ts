import { BiomePalette, TreeStyle } from './types';

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  return [c, ctx];
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const num = parseInt(clean, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function shade(hex: string, factor: number): string {
  const [r, g, b] = hexToRgb(hex);
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return `rgb(${clamp(r * factor)},${clamp(g * factor)},${clamp(b * factor)})`;
}

function px(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

export interface SpritePack {
  grass: HTMLCanvasElement[];
  grassAlt: HTMLCanvasElement;
  path: HTMLCanvasElement[];
  sand: HTMLCanvasElement[];
  pierPlank: HTMLCanvasElement;
  pierEdge: HTMLCanvasElement;
  pierPost: HTMLCanvasElement;
  waterShallow: HTMLCanvasElement;
  waterMid: HTMLCanvasElement;
  waterDeep: HTMLCanvasElement;
  trees: HTMLCanvasElement[];
  rock: HTMLCanvasElement;
  reed: HTMLCanvasElement;
  lilyPad: HTMLCanvasElement;
  lilyFlower: HTMLCanvasElement;
  flowers: HTMLCanvasElement[];
  cabin: HTMLCanvasElement;
  market: HTMLCanvasElement;
  tackleShop: HTMLCanvasElement;
  atlasSign: HTMLCanvasElement;
  wormPatch: HTMLCanvasElement;
  barrel: HTMLCanvasElement;
  lanternPost: HTMLCanvasElement;
  bench: HTMLCanvasElement;
  ropeCoil: HTMLCanvasElement;
  signPost: HTMLCanvasElement;
  boat: HTMLCanvasElement;
  waterRock: HTMLCanvasElement;
  snag: HTMLCanvasElement;
  crate: HTMLCanvasElement;
  torii: HTMLCanvasElement;
  stoneLantern: HTMLCanvasElement;
  lighthouse: HTMLCanvasElement;
}

export function buildSpritePack(p: BiomePalette, treeStyle: TreeStyle): SpritePack {
  // ---- Grass tiles (3 crisp variations with pixel tufts) ----
  const grass: HTMLCanvasElement[] = [0, 1, 2].map((v) => {
    const [c, g] = makeCanvas(16, 16);
    px(g, 0, 0, 16, 16, p.grass);
    // subtle crisp dither speckles
    const d1 = p.grassDark;
    const l1 = shade(p.grass, 1.12);
    if (v === 0) {
      px(g, 2, 3, 2, 1, d1);
      px(g, 3, 2, 1, 1, d1);
      px(g, 11, 9, 1, 2, l1);
      px(g, 12, 10, 1, 2, d1);
      px(g, 6, 13, 2, 1, l1);
    } else if (v === 1) {
      px(g, 4, 5, 1, 2, l1);
      px(g, 5, 6, 1, 1, d1);
      px(g, 12, 3, 2, 1, d1);
      px(g, 8, 11, 1, 2, l1);
      px(g, 2, 12, 1, 1, d1);
    } else {
      px(g, 1, 8, 2, 1, l1);
      px(g, 9, 4, 1, 2, d1);
      px(g, 10, 5, 1, 1, l1);
      px(g, 13, 12, 2, 1, d1);
      px(g, 5, 2, 1, 1, l1);
    }
    return c;
  });

  const [grassAlt, ga] = makeCanvas(16, 16);
  px(ga, 0, 0, 16, 16, shade(p.grass, 0.92));
  px(ga, 3, 4, 1, 2, p.grassDark);
  px(ga, 4, 3, 1, 2, shade(p.grass, 1.08));
  px(ga, 10, 11, 2, 1, p.grassDark);
  px(ga, 12, 6, 1, 2, shade(p.grass, 1.06));
  px(ga, 7, 9, 1, 1, p.grassDark);

  // ---- Dirt path tiles ----
  const path: HTMLCanvasElement[] = [0, 1].map((v) => {
    const [c, g] = makeCanvas(16, 16);
    const base = shade(p.soil, 1.24);
    const dk = shade(p.soil, 0.96);
    const lt = shade(p.sand, 0.95);
    px(g, 0, 0, 16, 16, base);
    px(g, v === 0 ? 2 : 9, 3, 2, 2, dk);
    px(g, v === 0 ? 11 : 4, 11, 2, 1, lt);
    px(g, 6, v === 0 ? 8 : 5, 1, 1, dk);
    px(g, v === 0 ? 13 : 2, 7, 1, 1, lt);
    px(g, 5, 13, 2, 1, dk);
    return c;
  });

  // ---- Sand tiles ----
  const sand: HTMLCanvasElement[] = [0, 1].map((v) => {
    const [c, g] = makeCanvas(16, 16);
    const dk = shade(p.sand, 0.88);
    const lt = shade(p.sand, 1.08);
    px(g, 0, 0, 16, 16, p.sand);
    px(g, v === 0 ? 3 : 10, 4, 2, 1, dk);
    px(g, v === 0 ? 11 : 3, 12, 2, 1, dk);
    px(g, v === 0 ? 6 : 12, 8, 2, 1, lt);
    px(g, 1, 14, 1, 1, lt);
    return c;
  });

  // ---- Pier planks (crisp wood bevels & nail heads) ----
  const [pierPlank, pp] = makeCanvas(16, 16);
  px(pp, 0, 0, 16, 16, '#8f6239');
  for (let y = 0; y < 16; y += 4) {
    px(pp, 0, y, 16, 1, '#a87748'); // highlight
    px(pp, 0, y + 3, 16, 1, '#5e3c1f'); // seam
  }
  px(pp, 1, 1, 1, 1, '#3b2818');
  px(pp, 14, 1, 1, 1, '#3b2818');
  px(pp, 1, 9, 1, 1, '#3b2818');
  px(pp, 14, 9, 1, 1, '#3b2818');
  px(pp, 7, 5, 1, 1, '#6e4929');
  px(pp, 9, 13, 1, 1, '#6e4929');

  const [pierEdge, pe] = makeCanvas(16, 16);
  px(pe, 0, 0, 16, 10, '#8f6239');
  px(pe, 0, 0, 16, 1, '#a87748');
  px(pe, 0, 4, 16, 1, '#5e3c1f');
  px(pe, 0, 5, 16, 1, '#a87748');
  px(pe, 0, 9, 16, 2, '#4a2e18');
  px(pe, 0, 11, 16, 5, '#3b2514');
  // side posts
  px(pe, 1, 9, 3, 7, '#593920');
  px(pe, 12, 9, 3, 7, '#593920');
  px(pe, 1, 9, 3, 1, '#7a5230');
  px(pe, 12, 9, 3, 1, '#7a5230');

  const [pierPost, ppo] = makeCanvas(16, 16);
  px(ppo, 5, 4, 6, 12, '#4f331c');
  px(ppo, 6, 3, 4, 2, '#8a5d36');
  px(ppo, 5, 5, 1, 10, '#734b2a');
  px(ppo, 10, 5, 1, 10, '#2e1c0e');

  // ---- Water base tiles (richer layered pixel wave bands) ----
  const [waterShallow, ws] = makeCanvas(16, 16);
  px(ws, 0, 0, 16, 16, shade(p.waterTop, 1.2));
  px(ws, 1, 4, 5, 1, shade(p.waterTop, 1.36));
  px(ws, 8, 9, 4, 1, shade(p.waterTop, 1.08));
  px(ws, 9, 13, 5, 1, shade(p.waterTop, 1.3));
  px(ws, 3, 11, 2, 1, shade(p.waterTop, 1.06));

  const [waterMid, wm] = makeCanvas(16, 16);
  px(wm, 0, 0, 16, 16, p.waterTop);
  px(wm, 1, 3, 5, 1, shade(p.waterTop, 1.15));
  px(wm, 8, 7, 3, 1, shade(p.waterTop, 1.08));
  px(wm, 7, 11, 5, 1, shade(p.waterTop, 0.86));
  px(wm, 2, 14, 3, 1, shade(p.waterTop, 0.9));

  const [waterDeep, wd] = makeCanvas(16, 16);
  px(wd, 0, 0, 16, 16, p.waterDeep);
  px(wd, 2, 5, 5, 1, shade(p.waterDeep, 1.28));
  px(wd, 10, 10, 4, 1, shade(p.waterDeep, 0.86));
  px(wd, 8, 13, 4, 1, shade(p.waterDeep, 1.22));
  px(wd, 1, 2, 2, 1, shade(p.waterDeep, 1.14));

  // ---- Biome Trees (24x32 crisp pixel trees with outlines) ----
  const trees: HTMLCanvasElement[] = [0, 1].map((variant) => {
    const [c, g] = makeCanvas(28, 36);
    const out = '#1b241d';
    const leaf = variant === 0 ? p.treeLeaf : p.treeLeafAlt;
    const leafDark = shade(leaf, 0.72);
    const leafLight = shade(leaf, 1.22);
    const trunk = p.treeTrunk;
    const trunkDark = shade(trunk, 0.74);

    if (treeStyle === 'pine' || treeStyle === 'cypress') {
      // Trunk
      px(g, 11, 27, 6, 7, out);
      px(g, 12, 27, 4, 6, trunk);
      px(g, 14, 27, 2, 6, trunkDark);
      // 3 crisp tiered triangles
      const tiers = treeStyle === 'cypress' ? 4 : 3;
      for (let t = 0; t < tiers; t++) {
        const top = 3 + t * (treeStyle === 'cypress' ? 6 : 7);
        const halfW = treeStyle === 'cypress' ? 5 + (t < 3 ? t * 2 : 0) : 5 + t * 3;
        for (let row = 0; row < 9; row++) {
          const rw = Math.min(halfW, Math.floor((row / 8) * halfW) + 2);
          px(g, 14 - rw - 1, top + row, rw * 2 + 2, 1, out);
          px(g, 14 - rw, top + row, rw * 2, 1, row > 6 ? leafDark : row < 2 ? leafLight : leaf);
          if (row === 3) px(g, 14 - rw + 2, top + row, 2, 1, leafLight);
        }
      }
    } else if (treeStyle === 'palm') {
      // Curved pixel trunk
      for (let i = 0; i < 16; i++) {
        const ox = Math.floor(Math.sin(i * 0.2) * 2.5);
        px(g, 12 + ox - 1, 14 + i, 6, 2, out);
        px(g, 12 + ox, 14 + i, 4, 2, i % 3 === 0 ? trunkDark : trunk);
      }
      // Fronds
      const fronds = [
        [-11, -2], [-9, -6], [-4, -8], [4, -8], [9, -5], [11, -1],
      ];
      for (const [fx, fy] of fronds) {
        const steps = 6;
        for (let s = 1; s <= steps; s++) {
          const lx = Math.round(14 + (fx * s) / steps);
          const ly = Math.round(14 + (fy * s) / steps + (s * s) * 0.14);
          px(g, lx - 2, ly - 1, 4, 3, out);
          px(g, lx - 1, ly, 3, 1, s < 3 ? leafLight : leaf);
        }
      }
      px(g, 12, 13, 2, 2, '#6b4728');
      px(g, 15, 13, 2, 2, '#573920');
    } else if (treeStyle === 'bamboo') {
      for (const sx of [9, 14, 19]) {
        const h = sx === 14 ? 29 : 24;
        px(g, sx - 1, 34 - h, 4, h, out);
        px(g, sx, 34 - h, 2, h, sx === 14 ? leaf : leafDark);
        for (let y = 34 - h + 4; y < 32; y += 5) {
          px(g, sx, y, 2, 1, shade(leaf, 1.3));
        }
      }
      for (const [lx, ly] of [[7, 6], [10, 4], [15, 3], [19, 8], [12, 10]]) {
        px(g, lx, ly, 5, 3, out);
        px(g, lx + 1, ly + 1, 3, 1, leafLight);
      }
    } else if (treeStyle === 'cactus') {
      px(g, 11, 10, 6, 24, out);
      px(g, 12, 11, 4, 22, leaf);
      px(g, 13, 11, 1, 22, leafLight);
      px(g, 6, 15, 6, 5, out);
      px(g, 7, 16, 4, 3, leaf);
      px(g, 6, 12, 4, 5, out);
      px(g, 7, 13, 2, 3, leaf);
      px(g, 16, 18, 6, 5, out);
      px(g, 17, 19, 4, 3, leaf);
      px(g, 18, 13, 4, 6, out);
      px(g, 19, 14, 2, 4, leaf);
    } else {
      // Classic lush pixel round tree (birch, sakura, willow, autumn, baobab)
      px(g, 11, 23, 6, 11, out);
      px(g, 12, 23, 4, 10, trunk);
      px(g, 14, 23, 2, 10, trunkDark);
      if (treeStyle === 'birch') {
        px(g, 12, 25, 2, 1, '#2d2d2d');
        px(g, 14, 29, 2, 1, '#2d2d2d');
      }
      // Canopy cluster with dark crisp border
      const blobs = [
        [14, 12, 9],
        [9, 16, 6],
        [19, 16, 6],
        [14, 19, 7],
      ];
      for (const [bx, by, r] of blobs) {
        px(g, bx - r, by - r + 2, r * 2, r * 2 - 4, out);
        px(g, bx - r + 2, by - r, r * 2 - 4, r * 2, out);
      }
      for (const [bx, by, r] of blobs) {
        px(g, bx - r + 1, by - r + 3, r * 2 - 2, r * 2 - 6, leafDark);
        px(g, bx - r + 3, by - r + 1, r * 2 - 6, r * 2 - 2, leaf);
      }
      // Crisp pixel leaf highlights on top-left
      px(g, 8, 7, 5, 3, leafLight);
      px(g, 14, 5, 4, 2, leafLight);
      px(g, 6, 12, 3, 2, leafLight);
      if (treeStyle === 'sakura') {
        px(g, 16, 11, 2, 2, '#fff0f5');
        px(g, 10, 15, 2, 2, '#fff0f5');
      }
    }
    return c;
  });

  // ---- Mossy Rock ----
  const [rock, rk] = makeCanvas(16, 16);
  px(rk, 2, 6, 12, 8, '#1f252b');
  px(rk, 4, 4, 8, 10, '#1f252b');
  px(rk, 3, 7, 10, 6, p.stoneDark);
  px(rk, 4, 5, 8, 6, p.stone);
  px(rk, 5, 5, 5, 2, shade(p.stone, 1.24));
  px(rk, 4, 10, 3, 2, p.grassDark);

  // ---- Reed ----
  const [reed, rd] = makeCanvas(16, 16);
  px(rd, 4, 4, 2, 12, '#355c30');
  px(rd, 3, 2, 4, 4, '#593a22');
  px(rd, 9, 6, 2, 10, '#44703d');
  px(rd, 8, 4, 4, 3, '#6b472b');
  px(rd, 12, 9, 1, 7, '#355c30');

  // ---- Lily pads ----
  const [lilyPad, lp] = makeCanvas(16, 16);
  px(lp, 3, 5, 10, 7, '#1b3d28');
  px(lp, 4, 4, 8, 8, '#3b7a46');
  px(lp, 5, 5, 4, 2, '#5ca15e');
  px(lp, 9, 8, 4, 2, p.waterTop); // notch

  const [lilyFlower, lf] = makeCanvas(16, 16);
  lf.drawImage(lilyPad, 0, 0);
  px(lf, 6, 5, 4, 3, '#e87da0');
  px(lf, 7, 6, 2, 1, '#ffe073');

  // ---- Wildflowers ----
  const flowers = ['#f2c14e', '#f28ca8', '#e6edf5'].map((col) => {
    const [c, g] = makeCanvas(16, 16);
    px(g, 5, 9, 1, 4, '#3d6e35');
    px(g, 4, 7, 3, 3, col);
    px(g, 5, 8, 1, 1, '#fff');
    px(g, 11, 10, 1, 3, '#3d6e35');
    px(g, 10, 8, 3, 3, col);
    return c;
  });

  // ---- Cozy Fisherman's Cabin (56x48 crisp pixel art) ----
  const [cabin, cb] = makeCanvas(56, 48);
  const darkOut = '#1f1612';
  // Shadow
  px(cb, 4, 42, 48, 5, 'rgba(0,0,0,0.28)');
  // Cabin log walls
  px(cb, 6, 22, 44, 22, darkOut);
  px(cb, 7, 23, 42, 20, '#8f623d');
  for (let y = 25; y < 43; y += 4) {
    px(cb, 7, y, 42, 1, '#664328');
  }
  // Door
  px(cb, 24, 30, 8, 13, darkOut);
  px(cb, 25, 31, 6, 12, '#59371f');
  px(cb, 29, 36, 1, 2, '#f2c14e');
  // Warm windows
  for (const wx of [12, 37]) {
    px(cb, wx, 28, 8, 8, darkOut);
    px(cb, wx + 1, 29, 6, 6, '#f5d27a');
    px(cb, wx + 1, 29, 6, 2, '#fff0b8');
    px(cb, wx + 3, 29, 1, 6, '#4f331c');
    px(cb, wx + 1, 32, 6, 1, '#4f331c');
  }
  // Stone chimney
  px(cb, 39, 4, 7, 14, darkOut);
  px(cb, 40, 5, 5, 12, '#737c85');
  px(cb, 40, 5, 5, 2, '#99a3ad');
  // Crisp shingled roof
  for (let r = 0; r < 14; r++) {
    const x0 = 14 - r;
    const w = 28 + r * 2;
    px(cb, x0, 10 + r, w, 2, darkOut);
    px(cb, x0 + 1, 10 + r, w - 2, 1, r % 3 === 0 ? '#9c4c3f' : '#7d3a30');
  }
  px(cb, 3, 23, 50, 2, '#4d221c'); // eaves shadow

  // ---- Fish Market Stall (52x38) ----
  const [market, mk] = makeCanvas(52, 38);
  px(mk, 4, 32, 44, 5, 'rgba(0,0,0,0.28)');
  // Wooden posts & counter
  px(mk, 6, 14, 3, 20, darkOut);
  px(mk, 7, 15, 2, 18, '#734b2b');
  px(mk, 43, 14, 3, 20, darkOut);
  px(mk, 43, 15, 2, 18, '#734b2b');
  px(mk, 5, 24, 42, 11, darkOut);
  px(mk, 6, 25, 40, 9, '#8c5e38');
  px(mk, 6, 25, 40, 2, '#b07d4f'); // counter top
  // Fish crates on counter
  px(mk, 10, 21, 9, 4, '#597d8c');
  px(mk, 11, 22, 3, 2, '#d9e8ed');
  px(mk, 15, 22, 3, 2, '#f0a66e');
  // Small hanging scale
  px(mk, 33, 20, 6, 4, '#c4a464');
  // Striped awning
  for (let i = 0; i < 8; i++) {
    px(mk, 4 + i * 5.5, 6, 6, 9, darkOut);
    px(mk, 4 + i * 5.5, 7, 6, 7, i % 2 === 0 ? '#c94c3e' : '#f2ead8');
    px(mk, 4 + i * 5.5, 13, 6, 2, i % 2 === 0 ? '#8c3026' : '#cfc3ab');
  }
  px(mk, 3, 5, 46, 2, darkOut);

  // ---- Tackle Shop Cabin (56x46 slate-blue roofed shop with rod rack & gear crates) ----
  const [tackleShop, ts] = makeCanvas(56, 46);
  px(ts, 4, 40, 48, 5, 'rgba(0,0,0,0.28)');
  // Timber walls
  px(ts, 6, 20, 44, 22, darkOut);
  px(ts, 7, 21, 42, 20, '#785a40');
  for (let y = 24; y < 41; y += 4) {
    px(ts, 7, y, 42, 1, '#5c432f');
  }
  // Shop door
  px(ts, 22, 28, 9, 13, darkOut);
  px(ts, 23, 29, 7, 12, '#405466');
  px(ts, 24, 30, 5, 4, '#f5d98a'); // door window
  px(ts, 28, 35, 1, 2, '#f2c14e');
  // Display window with rods/lures silhouette
  px(ts, 9, 25, 10, 9, darkOut);
  px(ts, 10, 26, 8, 7, '#f2d98d');
  px(ts, 11, 27, 6, 2, '#fff4cc');
  px(ts, 13, 26, 1, 7, '#423020');
  px(ts, 10, 29, 8, 1, '#423020');
  // Hanging tackle sign & rod rack on right side
  px(ts, 34, 24, 13, 8, darkOut);
  px(ts, 35, 25, 11, 6, '#365873');
  px(ts, 37, 27, 7, 1, '#f5d27a'); // hook/bobber emblem
  px(ts, 40, 26, 2, 2, '#e04f3e');
  // Standing fishing rods outside wall
  px(ts, 36, 33, 1, 8, '#c7a46b');
  px(ts, 38, 32, 1, 9, '#5e9670');
  px(ts, 40, 34, 1, 7, '#6ba3cc');
  // Gear crate
  px(ts, 42, 34, 7, 7, darkOut);
  px(ts, 43, 35, 5, 5, '#996a3f');
  px(ts, 43, 37, 5, 1, '#664324');
  // Crisp slate-blue shingled roof
  for (let r = 0; r < 13; r++) {
    const x0 = 15 - r;
    const w = 26 + r * 2;
    px(ts, x0, 8 + r, w, 2, darkOut);
    px(ts, x0 + 1, 8 + r, w - 2, 1, r % 3 === 0 ? '#4d7394' : '#35536e');
  }
  // Roof ridge highlight
  px(ts, 15, 8, 26, 1, '#6f9bbd');
  px(ts, 3, 20, 50, 2, '#22384c'); // eaves shadow
  // Tiny brass lantern beside door
  px(ts, 31, 25, 3, 4, '#24292e');
  px(ts, 32, 26, 1, 2, '#ffe182');

  // ---- World Atlas Map Signpost (26x28 crisp wooden notice board) ----
  const [atlasSign, as] = makeCanvas(26, 28);
  px(as, 5, 24, 16, 3, 'rgba(0,0,0,0.26)');
  // Twin wooden legs
  px(as, 5, 16, 3, 10, darkOut);
  px(as, 6, 16, 1, 9, '#734b2b');
  px(as, 18, 16, 3, 10, darkOut);
  px(as, 19, 16, 1, 9, '#734b2b');
  // Framed board
  px(as, 2, 3, 22, 15, darkOut);
  px(as, 3, 4, 20, 13, '#8f6239');
  // Parchment map inside
  px(as, 5, 6, 16, 9, '#f0dfb4');
  // Tiny continents / seas on map
  px(as, 5, 6, 16, 9, '#7ab0cc');
  px(as, 6, 7, 4, 4, '#73a865'); // N.America/Europe feel
  px(as, 12, 7, 6, 3, '#73a865'); // Eurasia
  px(as, 11, 10, 4, 4, '#92b86e'); // Africa
  px(as, 7, 11, 3, 3, '#73a865'); // S.America
  px(as, 17, 12, 3, 2, '#c4a668'); // Oceania
  // Red compass pin
  px(as, 14, 8, 2, 2, '#d94538');
  // Tiny roof cap over map board
  px(as, 1, 2, 24, 2, darkOut);
  px(as, 2, 2, 22, 1, '#5e3c1f');

  // ---- Free Worm Soil Patch (32x24) ----
  const [wormPatch, wp] = makeCanvas(32, 24);
  px(wp, 1, 2, 30, 20, '#4f351e');
  px(wp, 2, 3, 28, 18, '#755030');
  px(wp, 4, 5, 24, 14, '#3d2819');
  // Soil ridges
  px(wp, 6, 7, 20, 2, '#573b24');
  px(wp, 6, 11, 20, 2, '#573b24');
  px(wp, 6, 15, 20, 2, '#573b24');
  // Little pink worms peeking out
  px(wp, 11, 7, 3, 1, '#de7c78');
  px(wp, 19, 12, 3, 1, '#de7c78');
  px(wp, 14, 15, 2, 1, '#de7c78');
  // Wooden sign shovel
  px(wp, 25, 0, 2, 12, '#8f6239');
  px(wp, 24, 10, 4, 4, '#9eaab5');

  // ---- Small crisp props ----
  const [barrel, br] = makeCanvas(16, 18);
  px(br, 3, 4, 10, 12, darkOut);
  px(br, 4, 5, 8, 10, '#855834');
  px(br, 4, 7, 8, 1, '#3c424a');
  px(br, 4, 12, 8, 1, '#3c424a');
  px(br, 4, 5, 8, 2, '#a37146');

  const [lanternPost, lnp] = makeCanvas(16, 26);
  px(lnp, 6, 10, 4, 14, darkOut);
  px(lnp, 7, 10, 2, 13, '#4f351e');
  px(lnp, 6, 3, 5, 2, '#2d333b');
  px(lnp, 5, 5, 7, 6, '#2d333b');
  px(lnp, 6, 6, 5, 4, '#ffe182');
  px(lnp, 7, 7, 3, 2, '#fff8cf');

  const [bench, bn] = makeCanvas(24, 14);
  px(bn, 2, 4, 20, 7, darkOut);
  px(bn, 3, 5, 18, 4, '#996a3f');
  px(bn, 4, 9, 2, 4, '#593920');
  px(bn, 18, 9, 2, 4, '#593920');

  const [ropeCoil, rc] = makeCanvas(14, 12);
  px(rc, 2, 3, 10, 7, '#594228');
  px(rc, 3, 4, 8, 5, '#c7a46b');
  px(rc, 5, 5, 4, 3, '#8f7245');

  const [signPost, sp] = makeCanvas(16, 20);
  px(sp, 7, 10, 2, 9, '#593920');
  px(sp, 2, 3, 12, 8, darkOut);
  px(sp, 3, 4, 10, 6, '#a37246');
  px(sp, 5, 6, 6, 1, '#4f351e');
  px(sp, 4, 8, 7, 1, '#4f351e');

  // ---- Moored Wooden Rowboat (30x18) ----
  const [boat, bt] = makeCanvas(30, 18);
  // Water shadow
  px(bt, 3, 13, 24, 3, 'rgba(10, 24, 38, 0.35)');
  // Hull outline
  px(bt, 3, 6, 24, 7, darkOut);
  px(bt, 5, 4, 20, 11, darkOut);
  px(bt, 1, 8, 28, 3, darkOut);
  // Outer plank rim
  px(bt, 5, 5, 20, 9, '#8c5a32');
  px(bt, 3, 7, 24, 5, '#8c5a32');
  // Inner recessed dark wood
  px(bt, 6, 6, 18, 7, '#59381e');
  px(bt, 4, 8, 22, 3, '#59381e');
  // Seat benches
  px(bt, 9, 6, 3, 7, '#a87444');
  px(bt, 18, 6, 3, 7, '#a87444');
  // Red trim stripe & coiled oar
  px(bt, 6, 5, 18, 1, '#cf4d3f');
  px(bt, 10, 11, 11, 1, '#d6c19e');
  px(bt, 21, 10, 3, 3, '#c4a472');

  // ---- Water Boulder with Foam Base (18x16) ----
  const [waterRock, wr] = makeCanvas(18, 16);
  px(wr, 1, 11, 16, 3, 'rgba(220,248,255,0.45)');
  px(wr, 3, 5, 12, 8, '#1a232b');
  px(wr, 5, 3, 8, 10, '#1a232b');
  px(wr, 4, 6, 10, 6, shade(p.stoneDark, 0.92));
  px(wr, 5, 4, 8, 6, p.stone);
  px(wr, 6, 4, 5, 2, shade(p.stone, 1.28));
  px(wr, 5, 10, 3, 1, '#3b5c4a'); // wet algae

  // ---- Gnarled Driftwood Snag (22x14) ----
  const [snag, sn] = makeCanvas(22, 14);
  px(sn, 2, 10, 18, 3, 'rgba(0,0,0,0.22)');
  px(sn, 2, 6, 17, 5, darkOut);
  px(sn, 3, 7, 15, 3, '#6e523a');
  px(sn, 4, 7, 10, 1, '#947354');
  // Branch fork
  px(sn, 12, 2, 4, 5, darkOut);
  px(sn, 13, 3, 2, 4, '#6e523a');
  px(sn, 16, 4, 4, 3, darkOut);
  px(sn, 17, 5, 2, 1, '#856548');

  // ---- Fishing Dock Crate (16x16) ----
  const [crate, cr] = makeCanvas(16, 16);
  px(cr, 2, 12, 12, 3, 'rgba(0,0,0,0.26)');
  px(cr, 2, 3, 12, 11, darkOut);
  px(cr, 3, 4, 10, 9, '#9c6e42');
  px(cr, 3, 4, 10, 2, '#ba8854');
  px(cr, 3, 8, 10, 1, '#634325');
  px(cr, 7, 4, 1, 9, '#634325');

  // ---- Japanese Torii Gate (34x34) ----
  const [torii, tr] = makeCanvas(34, 34);
  px(tr, 5, 30, 24, 3, 'rgba(0,0,0,0.24)');
  // Stone bases
  px(tr, 7, 26, 6, 5, darkOut);
  px(tr, 8, 27, 4, 3, '#5c646b');
  px(tr, 21, 26, 6, 5, darkOut);
  px(tr, 22, 27, 4, 3, '#5c646b');
  // Vermilion pillars
  px(tr, 8, 9, 4, 18, darkOut);
  px(tr, 9, 10, 2, 17, '#d13d2e');
  px(tr, 22, 9, 4, 18, darkOut);
  px(tr, 23, 10, 2, 17, '#d13d2e');
  // Lower tie beam
  px(tr, 4, 12, 26, 4, darkOut);
  px(tr, 5, 13, 24, 2, '#c9382a');
  // Center nameplate
  px(tr, 15, 7, 4, 7, darkOut);
  px(tr, 16, 8, 2, 5, '#2b211a');
  // Upper curved kasagi beam
  px(tr, 2, 4, 30, 5, darkOut);
  px(tr, 3, 5, 28, 3, '#e04a38');
  px(tr, 1, 3, 32, 2, '#24292e');

  // ---- Japanese Stone Lantern (16x24) ----
  const [stoneLantern, sl] = makeCanvas(16, 24);
  px(sl, 4, 20, 8, 3, 'rgba(0,0,0,0.24)');
  px(sl, 5, 14, 6, 7, '#1f252b');
  px(sl, 6, 15, 4, 5, '#8c9499');
  px(sl, 4, 8, 8, 7, '#1f252b');
  px(sl, 5, 9, 6, 5, '#767e85');
  px(sl, 6, 10, 4, 3, '#ffe082'); // glowing candle inside
  px(sl, 2, 5, 12, 4, '#1f252b');
  px(sl, 3, 6, 10, 2, '#99a1a6');
  px(sl, 6, 3, 4, 3, '#1f252b');
  px(sl, 7, 4, 2, 1, '#b5bdc2');

  // ---- Coastal Nordic Lighthouse Beacon (26x48) ----
  const [lighthouse, lh] = makeCanvas(26, 48);
  px(lh, 4, 42, 18, 5, 'rgba(0,0,0,0.3)');
  // Stone foundation
  px(lh, 4, 35, 18, 9, darkOut);
  px(lh, 5, 36, 16, 7, '#6d757d');
  // Red & white striped tower
  px(lh, 6, 14, 14, 23, darkOut);
  px(lh, 7, 15, 12, 21, '#f0ede6');
  px(lh, 7, 19, 12, 5, '#cf3e32');
  px(lh, 7, 29, 12, 5, '#cf3e32');
  px(lh, 16, 15, 3, 21, 'rgba(0,0,0,0.16)');
  // Tiny door & window
  px(lh, 11, 36, 4, 6, '#3b281a');
  px(lh, 11, 25, 3, 3, '#2b3b4a');
  // Balcony & lantern room
  px(lh, 4, 12, 18, 3, '#2d333b');
  px(lh, 7, 6, 12, 7, darkOut);
  px(lh, 8, 7, 10, 5, '#ffe58a');
  px(lh, 9, 8, 8, 3, '#fff9d6');
  // Dome roof
  px(lh, 6, 4, 14, 3, darkOut);
  px(lh, 7, 5, 12, 1, '#cf3e32');
  px(lh, 10, 2, 6, 3, darkOut);
  px(lh, 11, 3, 4, 1, '#cf3e32');

  return {
    grass,
    grassAlt,
    path,
    sand,
    pierPlank,
    pierEdge,
    pierPost,
    waterShallow,
    waterMid,
    waterDeep,
    trees,
    rock,
    reed,
    lilyPad,
    lilyFlower,
    flowers,
    cabin,
    market,
    tackleShop,
    atlasSign,
    wormPatch,
    barrel,
    lanternPost,
    bench,
    ropeCoil,
    signPost,
    boat,
    waterRock,
    snag,
    crate,
    torii,
    stoneLantern,
    lighthouse,
  };
}
