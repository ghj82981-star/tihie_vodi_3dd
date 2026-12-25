import { COUNTRY_BY_ID, WATER_BY_ID } from './atlasData';
import { getWeatherRarityBoost, PET_BY_ID } from './campData';
import { AXE_BY_ID, BAIT_BY_ID, BOAT_BY_ID, FISH_SPECIES, LINE_BY_ID, PICKAXE_BY_ID, RARITY_META, REEL_BY_ID, ROD_BY_ID, SECRET_SEA_GIANTS } from './catalogData';
import { CaughtFish, FarmPlot, FishSpecies, GraphicsQuality, SaveData, WaterBody, WeatherKind } from './types';

const SAVE_KEY = 'quiet_waters_save_v5';
const BACKUP_KEY = 'quiet_waters_save_v5_bak';
const LEGACY_SAVE_KEY = 'quiet_waters_save_v4';

export const INFINITE_COINS = 999_999_999;

export function detectDefaultGraphicsQuality(): GraphicsQuality {
  if (typeof window === 'undefined' || typeof document === 'undefined') return 'medium';
  try {
    const ua = navigator.userAgent || '';
    const nav = navigator as Navigator & { deviceMemory?: number };
    const mem = nav.deviceMemory ?? 8;
    const cores = navigator.hardwareConcurrency ?? 8;
    const gl = document.createElement('canvas').getContext('webgl2') || document.createElement('canvas').getContext('webgl');
    let gpu = '';
    if (gl) {
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      gpu = String(gl.getParameter(param) || '');
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    }
    if (
      /SwiftShader|llvmpipe|softpipe|Mali-G5[0-7]|Mali-G6[0-8]|Mali-G3|Mali-T|Mali-4|PowerVR|IMG |Adreno[^0-9]*(3|4|5|60|61|62)|Spreadtrum|Unisoc|Tegra|Videocore/i.test(
        gpu,
      )
    ) {
      return 'low';
    }
    const isMobile =
      window.matchMedia?.('(pointer: coarse)').matches ||
      /Android|iPhone|iPad|iPod|SM-|Samsung|Realme|RMX|Redmi|POCO|OPPO|CPH|vivo|TECNO|Infinix|itel|Moto|Nokia|HONOR|HUAWEI/i.test(
        ua,
      ) ||
      Math.min(window.innerWidth, window.innerHeight) < 600;
    if (isMobile) {
      if (mem <= 4 || cores <= 6) return 'low';
      if (/Adreno[^0-9]*(64|65|66|68|69|7|8)|Mali-G7[2-9]|Mali-G9|Immortalis|Xclipse/i.test(gpu) && mem >= 6) {
        return 'medium';
      }
      return 'low';
    }
    if (/Intel|UHD|Iris|Radeon Vega/i.test(gpu)) return 'medium';
    return 'high';
  } catch {
    return 'medium';
  }
}

export function createInitialSave(): SaveData {
  return {
    version: 5,
    coins: INFINITE_COINS,
    xp: 0,
    day: 1,
    timeOfDay: 0.34,
    currentWaterId: 'ru_1',
    unlockedCountryIds: ['ru'],
    unlockedWaterIds: ['ru_1'],
    visitedWaterIds: ['ru_1'],
    ownedRodIds: ['rod_bamboo'],
    equippedRodId: 'rod_bamboo',
    ownedReelIds: ['reel_basic'],
    equippedReelId: 'reel_basic',
    lines: { line_nylon_18: 1 },
    equippedLineId: 'line_nylon_18',
    ownedLureIds: [],
    ownedBoatIds: [],
    equippedBoatId: '',
    wood: 0,
    hasAxe: true,
    ownedAxeIds: ['axe_basic'],
    equippedAxeId: 'axe_basic',
    ownedPickaxeIds: ['pick_iron'],
    equippedPickaxeId: 'pick_iron',
    stones: {},
    season: 'summer',
    ownedAugerIds: [],
    equippedAugerId: '',
    house: {
      stage: 0,
      floors: 1,
      hasBed: false,
      hasTable: false,
      hasChest: false,
      hasStove: false,
      hasLamp: false,
    },
    baits: {
      bait_worm: 20,
      bait_corn: 0,
      bait_maggot: 0,
      bait_shrimp: 0,
    },
    equippedBaitId: 'bait_worm',
    keepnet: [],
    codex: {},
    waterCatches: {},
    soundEnabled: true,
    showTouchControls: null,
    graphicsQuality: detectDefaultGraphicsQuality(),
    hunger: 100,
    thirst: 100,
    energy: 100,
    joy: 90,
    foodBag: {
      water_bottle: 2,
      sandwich: 2,
    },
    fitnessLevel: 0,
    testGrant100m: false,
    farmPlots: Array.from({ length: 6 }, (_, index): FarmPlot => ({ index, cropId: null, plantedAt: 0, readyAt: 0 })),
    ownedPetIds: [],
    activePetId: null,
    claimedTrophies: [],
  };
}

function clampStat(val: unknown, fallback = 100): number {
  if (typeof val !== 'number' || !Number.isFinite(val)) return fallback;
  return Math.max(0, Math.min(100, val));
}

function sanitizeSave(parsed: Partial<SaveData>): SaveData {
  const base = createInitialSave();
  const rawFloors = typeof parsed.house?.floors === 'number' ? Math.floor(parsed.house.floors) : 1;
  return {
    ...base,
    ...parsed,
    version: 5,
    coins: INFINITE_COINS,
    testGrant100m: false,
    ownedRodIds: Array.isArray(parsed.ownedRodIds) ? parsed.ownedRodIds : base.ownedRodIds,
    ownedReelIds: Array.isArray(parsed.ownedReelIds) ? parsed.ownedReelIds : base.ownedReelIds,
    ownedLureIds: Array.isArray(parsed.ownedLureIds) ? parsed.ownedLureIds : [],
    ownedBoatIds: Array.isArray(parsed.ownedBoatIds)
      ? Array.from(new Set(parsed.ownedBoatIds.filter((id) => Boolean(BOAT_BY_ID[id]))))
      : [],
    equippedBoatId:
      parsed.equippedBoatId &&
      BOAT_BY_ID[parsed.equippedBoatId] &&
      Array.isArray(parsed.ownedBoatIds) &&
      parsed.ownedBoatIds.includes(parsed.equippedBoatId)
        ? parsed.equippedBoatId
        : '',
    wood: typeof parsed.wood === 'number' && parsed.wood >= 0 ? Math.floor(parsed.wood) : 0,
    hasAxe: typeof parsed.hasAxe === 'boolean' ? parsed.hasAxe : true,
    ownedAxeIds: Array.isArray(parsed.ownedAxeIds)
      ? Array.from(new Set(['axe_basic', ...parsed.ownedAxeIds.filter((id) => Boolean(AXE_BY_ID[id]))]))
      : ['axe_basic'],
    equippedAxeId:
      parsed.equippedAxeId &&
      AXE_BY_ID[parsed.equippedAxeId] &&
      Array.isArray(parsed.ownedAxeIds) &&
      parsed.ownedAxeIds.includes(parsed.equippedAxeId)
        ? parsed.equippedAxeId
        : 'axe_basic',
    ownedPickaxeIds: Array.isArray(parsed.ownedPickaxeIds)
      ? Array.from(new Set(['pick_iron', ...parsed.ownedPickaxeIds.filter((id) => Boolean(PICKAXE_BY_ID[id]))]))
      : ['pick_iron'],
    equippedPickaxeId:
      parsed.equippedPickaxeId &&
      PICKAXE_BY_ID[parsed.equippedPickaxeId] &&
      Array.isArray(parsed.ownedPickaxeIds) &&
      parsed.ownedPickaxeIds.includes(parsed.equippedPickaxeId)
        ? parsed.equippedPickaxeId
        : 'pick_iron',
    stones:
      parsed.stones && typeof parsed.stones === 'object'
        ? Object.fromEntries(
            Object.entries(parsed.stones)
              .filter(([, v]) => typeof v === 'number' && v > 0)
              .map(([k, v]) => [k, Math.floor(v as number)]),
          )
        : {},
    house: {
      ...base.house,
      ...(parsed.house || {}),
      floors: Math.max(1, Math.min(10, rawFloors)),
    },
    lines: parsed.lines || base.lines,
    baits: { ...base.baits, ...(parsed.baits || {}) },
    equippedRodId:
      parsed.equippedRodId === ''
        ? ''
        : parsed.equippedRodId && ROD_BY_ID[parsed.equippedRodId]
          ? parsed.equippedRodId
          : base.equippedRodId,
    equippedReelId:
      parsed.equippedReelId === ''
        ? ''
        : parsed.equippedReelId && REEL_BY_ID[parsed.equippedReelId]
          ? parsed.equippedReelId
          : base.equippedReelId,
    equippedLineId:
      parsed.equippedLineId === null
        ? null
        : parsed.equippedLineId && LINE_BY_ID[parsed.equippedLineId]
          ? parsed.equippedLineId
          : base.equippedLineId,
    equippedBaitId:
      parsed.equippedBaitId && BAIT_BY_ID[parsed.equippedBaitId]
        ? parsed.equippedBaitId
        : base.equippedBaitId,
    keepnet: Array.isArray(parsed.keepnet) ? parsed.keepnet : [],
    codex: parsed.codex || {},
    waterCatches: parsed.waterCatches || {},
    currentWaterId:
      parsed.currentWaterId && WATER_BY_ID[parsed.currentWaterId]
        ? parsed.currentWaterId
        : base.currentWaterId,
    unlockedCountryIds: Array.isArray(parsed.unlockedCountryIds)
      ? Array.from(new Set(['ru', ...parsed.unlockedCountryIds.filter((id) => Boolean(COUNTRY_BY_ID[id]))]))
      : base.unlockedCountryIds,
    unlockedWaterIds: Array.isArray(parsed.unlockedWaterIds)
      ? Array.from(new Set(['ru_1', ...parsed.unlockedWaterIds.filter((id) => Boolean(WATER_BY_ID[id]))]))
      : base.unlockedWaterIds,
    visitedWaterIds: Array.isArray(parsed.visitedWaterIds)
      ? Array.from(new Set(['ru_1', ...parsed.visitedWaterIds.filter((id) => Boolean(WATER_BY_ID[id]))]))
      : base.visitedWaterIds,
    graphicsQuality:
      parsed.graphicsQuality === 'low' ||
      parsed.graphicsQuality === 'medium' ||
      parsed.graphicsQuality === 'high'
        ? parsed.graphicsQuality
        : base.graphicsQuality,
    hunger: clampStat(parsed.hunger, 100),
    thirst: clampStat(parsed.thirst, 100),
    energy: clampStat(parsed.energy, 100),
    joy: clampStat(parsed.joy, 90),
    foodBag: parsed.foodBag && typeof parsed.foodBag === 'object' ? { ...parsed.foodBag } : { ...base.foodBag },
    fitnessLevel:
      typeof parsed.fitnessLevel === 'number' && Number.isFinite(parsed.fitnessLevel)
        ? Math.max(0, Math.min(5, Math.floor(parsed.fitnessLevel)))
        : 0,
    telescopeBuffUntil:
      typeof parsed.telescopeBuffUntil === 'number' ? parsed.telescopeBuffUntil : undefined,
    farmPlots:
      Array.isArray(parsed.farmPlots) && parsed.farmPlots.length === 6
        ? parsed.farmPlots.map((p, idx) => ({
            index: idx,
            cropId: typeof p?.cropId === 'string' ? p.cropId : null,
            plantedAt: typeof p?.plantedAt === 'number' ? p.plantedAt : 0,
            readyAt: typeof p?.readyAt === 'number' ? p.readyAt : 0,
          }))
        : Array.from({ length: 6 }, (_, index): FarmPlot => ({ index, cropId: null, plantedAt: 0, readyAt: 0 })),
    ownedPetIds: Array.isArray(parsed.ownedPetIds)
      ? Array.from(new Set(parsed.ownedPetIds.filter((id) => Boolean(PET_BY_ID[id]))))
      : [],
    activePetId:
      parsed.activePetId &&
      PET_BY_ID[parsed.activePetId] &&
      Array.isArray(parsed.ownedPetIds) &&
      parsed.ownedPetIds.includes(parsed.activePetId)
        ? parsed.activePetId
        : null,
    claimedTrophies: Array.isArray(parsed.claimedTrophies)
      ? Array.from(new Set(parsed.claimedTrophies.filter((s) => typeof s === 'string')))
      : [],
    season:
      parsed.season === 'spring' ||
      parsed.season === 'summer' ||
      parsed.season === 'autumn' ||
      parsed.season === 'winter'
        ? parsed.season
        : 'summer',
    ownedAugerIds: Array.isArray(parsed.ownedAugerIds)
      ? Array.from(new Set(parsed.ownedAugerIds.filter((s) => typeof s === 'string')))
      : [],
    equippedAugerId: typeof parsed.equippedAugerId === 'string' ? parsed.equippedAugerId : '',
  };
}

export function loadSave(): SaveData {
  // Primary slot, then crash-recovery backup slot
  for (const key of [SAVE_KEY, BACKUP_KEY]) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) continue;
      const parsed = JSON.parse(raw) as Partial<SaveData>;
      if (parsed && typeof parsed === 'object') {
        const clean = sanitizeSave(parsed);
        if (key === BACKUP_KEY) persistSave(clean);
        return clean;
      }
    } catch {
      // fall through to backup or fresh save
    }
  }
  // Fresh start with infinite coins, preserving graphics / sound / touch preferences from legacy save
  const fresh = createInitialSave();
  try {
    const prevRaw = localStorage.getItem(LEGACY_SAVE_KEY);
    if (prevRaw) {
      const prev = JSON.parse(prevRaw) as Partial<SaveData>;
      if (prev.graphicsQuality === 'low' || prev.graphicsQuality === 'medium' || prev.graphicsQuality === 'high') {
        fresh.graphicsQuality = prev.graphicsQuality;
      }
      if (typeof prev.soundEnabled === 'boolean') fresh.soundEnabled = prev.soundEnabled;
      if (prev.showTouchControls === true || prev.showTouchControls === false || prev.showTouchControls === null) {
        fresh.showTouchControls = prev.showTouchControls;
      }
    }
  } catch {
    // ignore
  }
  persistSave(fresh);
  return fresh;
}

export function persistSave(data: SaveData) {
  try {
    const serialized = JSON.stringify(data);
    localStorage.setItem(SAVE_KEY, serialized);
    localStorage.setItem(BACKUP_KEY, serialized);
  } catch {
    // ignore quota issues
  }
}

export function exportSaveToJson(data: SaveData): string {
  return JSON.stringify(
    {
      app: 'quiet_waters_3d',
      exportedAt: new Date().toISOString(),
      save: data,
    },
    null,
    2,
  );
}

export function parseImportedSave(rawText: string): SaveData | null {
  try {
    const parsed = JSON.parse(rawText) as { save?: Partial<SaveData> } & Partial<SaveData>;
    const candidate = parsed && typeof parsed === 'object' && parsed.save ? parsed.save : parsed;
    if (!candidate || typeof candidate !== 'object') return null;
    if (typeof candidate.coins !== 'number' && !Array.isArray(candidate.ownedRodIds)) return null;
    return sanitizeSave(candidate);
  } catch {
    return null;
  }
}

export function getTimePhase(timeOfDay: number): 'day' | 'dusk' | 'night' {
  if (timeOfDay >= 0.25 && timeOfDay < 0.72) return 'day';
  if ((timeOfDay >= 0.18 && timeOfDay < 0.25) || (timeOfDay >= 0.72 && timeOfDay < 0.84)) return 'dusk';
  return 'night';
}

export function formatGameClock(timeOfDay: number): string {
  const totalMinutes = Math.floor((timeOfDay % 1) * 24 * 60);
  const hh = Math.floor(totalMinutes / 60) % 24;
  const mm = Math.floor((totalMinutes % 60) / 5) * 5;
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

export function getTimeLabel(timeOfDay: number): string {
  const h = (timeOfDay % 1) * 24;
  if (h >= 5 && h < 9) return 'Рассвет';
  if (h >= 9 && h < 17) return 'День';
  if (h >= 17 && h < 21) return 'Закат';
  return 'Ночь';
}

export function getEligibleFishForWater(water: WaterBody): FishSpecies[] {
  let pool: FishSpecies[] = [];
  if (water.fishIds && water.fishIds.length > 0) {
    const idSet = new Set(water.fishIds);
    const exact = FISH_SPECIES.filter((f) => idSet.has(f.id));
    if (exact.length > 0) pool = exact;
  }
  if (pool.length === 0) {
    const country = COUNTRY_BY_ID[water.countryId];
    const sig = new Set(country?.signatureFishIds || []);
    pool = FISH_SPECIES.filter((f) => sig.has(f.id) || f.salinity.includes(water.salinity)).slice(0, 8);
  }
  if (water.type === 'sea' || water.type === 'ocean') {
    const existingIds = new Set(pool.map((f) => f.id));
    const extras = SECRET_SEA_GIANTS.filter((s) => !existingIds.has(s.id));
    return [...pool, ...extras];
  }
  return pool;
}

export const PREDATOR_IDS = new Set<string>([
  'perch',
  'goby',
  'pike',
  'zander',
  'trout_rainbow',
  'trout_brown',
  'bass_largemouth',
  'cod',
  'piranha',
  'salmon_atlantic',
  'grayling',
  'omul',
  'halibut',
  'dorado_river',
  'mahi_mahi',
  'tigerfish',
  'barramundi',
  'eel_electric',
  'char_arctic',
  'lantern_fish',
  'tuna_yellow',
  'mackerel',
  'catfish_small',
  'catfish_wels',
  'sturgeon',
  'taimen',
  'arapaima',
  'nile_perch',
  'salmon_king',
  'napoleon_wrasse',
  'crystal_axolotl',
  'swordfish',
  'legend_baikal_pearl',
  'legend_aurora_salmon',
  'legend_emerald_leviathan',
  'legend_mirage_marlin',
  'legend_star_cenote',
  'legend_sun_oasis',
  'legend_golden_dragon',
  'volcanic_koi',
  'asp',
  'burbot',
  'nelma',
  'wolffish',
  'pollock',
  'redfish_sea',
  'yellowtail',
  'muskellunge',
  'white_sturgeon',
  'peacock_bass',
  'redtail_catfish',
  'barracuda',
  'lionfish',
  'pufferfish',
  'sec_giant_bluefin',
  'sec_black_marlin',
  'sec_tiger_shark',
  'sec_colossal_squid',
  'sec_greenland_titan',
  'sec_giant_manta',
  'sec_mola_titan',
  'sec_great_white',
  'sec_whale_shark',
  'sec_blue_whale',
]);

// Distinct target predators boosted by each spinning lure type
export const LURE_TARGET_FISH: Record<'spoon' | 'wobbler' | 'spinner', Set<string>> = {
  spoon: new Set([
    'pike',
    'taimen',
    'halibut',
    'sturgeon',
    'catfish_wels',
    'swordfish',
    'cod',
    'asp',
    'wolffish',
    'pollock',
    'redfish_sea',
    'white_sturgeon',
    'redtail_catfish',
    'barracuda',
    'yellowtail',
    'legend_baikal_pearl',
    'legend_aurora_salmon',
    'legend_golden_dragon',
  ]),
  wobbler: new Set([
    'zander',
    'bass_largemouth',
    'mahi_mahi',
    'barramundi',
    'salmon_atlantic',
    'pike',
    'napoleon_wrasse',
    'crystal_axolotl',
    'muskellunge',
    'peacock_bass',
    'nelma',
    'barracuda',
    'yellowtail',
    'burbot',
    'legend_mirage_marlin',
    'legend_sun_oasis',
  ]),
  spinner: new Set([
    'perch',
    'trout_rainbow',
    'trout_brown',
    'grayling',
    'omul',
    'mackerel',
    'char_arctic',
    'tuna_yellow',
    'goby',
    'lantern_fish',
    'volcanic_koi',
    'chub',
    'ide',
    'asp',
    'ayu',
    'pollock',
    'peacock_bass',
    'nelma',
    'muskellunge',
  ]),
};

export interface FishBehavior {
  speedRange: [number, number]; // preferred spinning retrieve speed (1..30)
  zone: 'surface' | 'mid' | 'bottom';
}

export const FISH_BEHAVIOR: Record<string, FishBehavior> = {
  // Bottom / slow retrieve (1–12)
  catfish_wels: { speedRange: [1, 8], zone: 'bottom' },
  halibut: { speedRange: [2, 10], zone: 'bottom' },
  sturgeon: { speedRange: [2, 11], zone: 'bottom' },
  cod: { speedRange: [4, 12], zone: 'bottom' },
  catfish_small: { speedRange: [3, 10], zone: 'bottom' },
  goby: { speedRange: [3, 11], zone: 'bottom' },
  lantern_fish: { speedRange: [4, 12], zone: 'bottom' },
  eel_electric: { speedRange: [4, 12], zone: 'bottom' },
  legend_baikal_pearl: { speedRange: [3, 12], zone: 'bottom' },
  legend_star_cenote: { speedRange: [4, 13], zone: 'bottom' },

  // Mid-water / medium retrieve (8–20)
  pike: { speedRange: [7, 17], zone: 'mid' },
  zander: { speedRange: [6, 15], zone: 'bottom' },
  bass_largemouth: { speedRange: [10, 20], zone: 'mid' },
  taimen: { speedRange: [8, 18], zone: 'mid' },
  salmon_atlantic: { speedRange: [12, 22], zone: 'mid' },
  salmon_king: { speedRange: [11, 21], zone: 'mid' },
  omul: { speedRange: [13, 22], zone: 'mid' },
  barramundi: { speedRange: [9, 19], zone: 'mid' },
  nile_perch: { speedRange: [8, 18], zone: 'mid' },
  arapaima: { speedRange: [7, 16], zone: 'mid' },
  dorado_river: { speedRange: [12, 22], zone: 'mid' },
  napoleon_wrasse: { speedRange: [10, 20], zone: 'mid' },
  crystal_axolotl: { speedRange: [6, 15], zone: 'mid' },
  volcanic_koi: { speedRange: [8, 17], zone: 'mid' },
  legend_aurora_salmon: { speedRange: [12, 23], zone: 'mid' },
  legend_golden_dragon: { speedRange: [10, 20], zone: 'mid' },
  legend_emerald_leviathan: { speedRange: [8, 18], zone: 'mid' },
  legend_sun_oasis: { speedRange: [11, 21], zone: 'mid' },

  // Fast / active / surface retrieve (16–30)
  perch: { speedRange: [13, 26], zone: 'mid' },
  trout_rainbow: { speedRange: [16, 27], zone: 'surface' },
  trout_brown: { speedRange: [14, 24], zone: 'mid' },
  grayling: { speedRange: [18, 29], zone: 'surface' },
  char_arctic: { speedRange: [16, 26], zone: 'mid' },
  mackerel: { speedRange: [20, 30], zone: 'surface' },
  mahi_mahi: { speedRange: [20, 30], zone: 'surface' },
  tuna_yellow: { speedRange: [21, 30], zone: 'surface' },
  swordfish: { speedRange: [18, 30], zone: 'surface' },
  tigerfish: { speedRange: [19, 30], zone: 'surface' },
  piranha: { speedRange: [16, 26], zone: 'mid' },
  legend_mirage_marlin: { speedRange: [19, 30], zone: 'surface' },

  // New diverse species
  burbot: { speedRange: [2, 9], zone: 'bottom' },
  sterlet: { speedRange: [2, 10], zone: 'bottom' },
  sazan: { speedRange: [3, 10], zone: 'bottom' },
  wolffish: { speedRange: [2, 10], zone: 'bottom' },
  redfish_sea: { speedRange: [3, 11], zone: 'bottom' },
  white_sturgeon: { speedRange: [2, 9], zone: 'bottom' },
  redtail_catfish: { speedRange: [2, 9], zone: 'bottom' },
  pufferfish: { speedRange: [4, 12], zone: 'bottom' },
  chub: { speedRange: [12, 22], zone: 'mid' },
  ide: { speedRange: [10, 20], zone: 'mid' },
  nelma: { speedRange: [13, 23], zone: 'mid' },
  pollock: { speedRange: [14, 24], zone: 'mid' },
  muskellunge: { speedRange: [7, 17], zone: 'mid' },
  peacock_bass: { speedRange: [15, 25], zone: 'surface' },
  lionfish: { speedRange: [5, 14], zone: 'mid' },
  asp: { speedRange: [19, 30], zone: 'surface' },
  ayu: { speedRange: [15, 26], zone: 'surface' },
  yellowtail: { speedRange: [20, 30], zone: 'surface' },
  barracuda: { speedRange: [19, 30], zone: 'surface' },
};

const AMBUSH_PREDATORS = new Set<string>([
  'pike',
  'zander',
  'bass_largemouth',
  'taimen',
  'barramundi',
  'dorado_river',
  'nile_perch',
  'napoleon_wrasse',
  'swordfish',
  'arapaima',
]);

// Explicit natural depth layer preference for EVERY fish species (peaceful + predator!)
export const FISH_DEPTH_PREF: Record<string, 'surface' | 'mid' | 'bottom'> = {
  // Surface feeders & cruisers
  bleak: 'surface',
  sardine: 'surface',
  mackerel: 'surface',
  mahi_mahi: 'surface',
  tuna_yellow: 'surface',
  swordfish: 'surface',
  tigerfish: 'surface',
  trout_rainbow: 'surface',
  grayling: 'surface',
  clownfish: 'surface',
  legend_mirage_marlin: 'surface',

  // Mid-water dwellers
  roach: 'mid',
  perch: 'mid',
  bluegill: 'mid',
  tilapia: 'mid',
  koi_red: 'mid',
  desert_pupfish: 'mid',
  cave_tetra: 'mid',
  piranha: 'mid',
  pike: 'mid',
  bass_largemouth: 'mid',
  trout_brown: 'mid',
  char_arctic: 'mid',
  salmon_atlantic: 'mid',
  salmon_king: 'mid',
  omul: 'mid',
  taimen: 'mid',
  barramundi: 'mid',
  nile_perch: 'mid',
  arapaima: 'mid',
  dorado_river: 'mid',
  napoleon_wrasse: 'mid',
  crystal_axolotl: 'mid',
  volcanic_koi: 'mid',
  legend_aurora_salmon: 'mid',
  legend_golden_dragon: 'mid',
  legend_emerald_leviathan: 'mid',
  legend_sun_oasis: 'mid',

  // Bottom feeders & deep dwellers
  crucian: 'bottom',
  bream: 'bottom',
  carp_common: 'bottom',
  tench: 'bottom',
  goby: 'bottom',
  catfish_small: 'bottom',
  catfish_wels: 'bottom',
  zander: 'bottom',
  cod: 'bottom',
  halibut: 'bottom',
  sturgeon: 'bottom',
  lantern_fish: 'bottom',
  eel_electric: 'bottom',
  legend_baikal_pearl: 'bottom',
  legend_star_cenote: 'bottom',

  // New species depth zones
  asp: 'surface',
  ayu: 'surface',
  yellowtail: 'surface',
  barracuda: 'surface',
  peacock_bass: 'surface',
  chub: 'mid',
  ide: 'mid',
  nelma: 'mid',
  pollock: 'mid',
  muskellunge: 'mid',
  lionfish: 'mid',
  burbot: 'bottom',
  sazan: 'bottom',
  sterlet: 'bottom',
  wolffish: 'bottom',
  redfish_sea: 'bottom',
  white_sturgeon: 'bottom',
  redtail_catfish: 'bottom',
  pufferfish: 'bottom',
};

export function getFishDepthZone(fish: FishSpecies): 'surface' | 'mid' | 'bottom' {
  if (FISH_DEPTH_PREF[fish.id]) return FISH_DEPTH_PREF[fish.id];
  if (FISH_BEHAVIOR[fish.id]) return FISH_BEHAVIOR[fish.id].zone;
  if (fish.shape === 'eel' || fish.shape === 'flat' || fish.shape === 'carp') return 'bottom';
  if (fish.shape === 'slim') return 'surface';
  return 'mid';
}

export function getFishBehavior(fish: FishSpecies): FishBehavior {
  if (FISH_BEHAVIOR[fish.id]) return FISH_BEHAVIOR[fish.id];
  const zone = getFishDepthZone(fish);
  if (zone === 'bottom') return { speedRange: [3, 11], zone: 'bottom' };
  if (zone === 'surface') return { speedRange: [16, 26], zone: 'surface' };
  return { speedRange: [9, 19], zone: 'mid' };
}

/**
 * Returns the exact filtered fish list that will bite on the given water, rod kind, bait, and depth zone!
 * Used BOTH by rollFishCatch (so fish strictly follow depth+bait!) and the HUD preview.
 */
export function getStructuredFishPool(
  water: WaterBody,
  rodKind: 'float' | 'spinning',
  baitId: string,
  depthZone: 'surface' | 'mid' | 'bottom',
): FishSpecies[] {
  // Secret 1,000,000 coin lure: ONLY secret sea monsters bite!
  if (baitId === 'wobbler_secret_leviathan') {
    return [...SECRET_SEA_GIANTS];
  }

  const basePool = getEligibleFishForWater(water);
  const bait = BAIT_BY_ID[baitId];
  const targetSet = bait?.targetFishIds?.length ? new Set(bait.targetFishIds) : null;

  let pool = basePool;
  if (rodKind === 'spinning') {
    const predators = pool.filter(
      (f) =>
        PREDATOR_IDS.has(f.id) ||
        f.shape === 'pike' ||
        f.shape === 'shark' ||
        f.strength >= 3.2 ||
        f.minDepth >= 10,
    );
    if (predators.length > 0) pool = predators;
  }

  // Strictly prioritize fish that live at the selected depth layer!
  const depthMatches = pool.filter((f) => getFishDepthZone(f) === depthZone);
  if (depthMatches.length > 0) {
    pool = depthMatches;
  }

  // On float rods, further narrow by bait preference when available at this depth so each bait+depth feels predictable!
  if (rodKind === 'float' && targetSet) {
    const baitAndDepth = pool.filter((f) => targetSet.has(f.id));
    if (baitAndDepth.length > 0) {
      pool = baitAndDepth;
    }
  }

  return pool;
}

export function getTargetFishPreview(
  water: WaterBody,
  rodKind: 'float' | 'spinning',
  baitId: string,
  depthZone: 'surface' | 'mid' | 'bottom',
): string[] {
  return getStructuredFishPool(water, rodKind, baitId, depthZone)
    .slice(0, 4)
    .map((f) => f.name);
}

export function rollFishCatch(
  water: WaterBody,
  timeOfDay: number,
  rodId: string,
  baitId: string,
  retrieveSpeed = 12,
  lureDepthZone: 'surface' | 'mid' | 'bottom' = 'mid',
  didTwitch = false,
  depthRatio = 0.55,
  shoreDistanceRatio = 0.1,
  weather: WeatherKind = 'clear',
): { species: FishSpecies; caught: CaughtFish } {
  const country = COUNTRY_BY_ID[water.countryId];
  const sig = new Set(country?.signatureFishIds || []);
  const rod = ROD_BY_ID[rodId] || ROD_BY_ID['rod_bamboo'];
  const bait = BAIT_BY_ID[baitId] || BAIT_BY_ID['bait_worm'];
  const timePhase = getTimePhase(timeOfDay);
  const weatherRarityBoost = getWeatherRarityBoost(weather);

  // Smooth offshore progression: the farther you sail from shore, the rarer & bigger the fish!
  const offshore = Math.max(0, Math.min(1, shoreDistanceRatio));

  let pool = getStructuredFishPool(water, rod.kind, bait.id, lureDepthZone);
  if (pool.length === 0) pool = getEligibleFishForWater(water);

  const targetSet = bait.targetFishIds?.length ? new Set(bait.targetFishIds) : null;
  const fallbackTargets =
    !targetSet && (bait.kind === 'spoon' || bait.kind === 'wobbler' || bait.kind === 'spinner')
      ? LURE_TARGET_FISH[bait.kind]
      : null;

  const weights = pool.map((f) => {
    // Natural ecological abundance + gradual offshore rarity curve (farther from shore => rarer fish!)
    let w =
      f.rarity === 'common'
        ? 44 * (1 - offshore * 0.58)
        : f.rarity === 'uncommon'
          ? 28 * (1 - offshore * 0.25)
          : f.rarity === 'rare'
            ? 14 * (0.72 + offshore * 1.45) * weatherRarityBoost
            : f.rarity === 'epic'
              ? 5.5 * (0.48 + offshore * 2.55) * weatherRarityBoost
              : f.rarity === 'legendary'
                ? 1.8 * (0.35 + offshore * 3.8) * weatherRarityBoost
                : (bait.id === 'wobbler_secret_leviathan'
                    ? 100
                    : water.type === 'ocean'
                      ? 1.25
                      : water.type === 'sea'
                        ? 0.55
                        : 0.0) * (0.25 + offshore * 4.5) * weatherRarityBoost;

    // 1. Specific lure / bait fish preference
    if (targetSet && targetSet.has(f.id)) {
      w *= 2.85;
    } else if (fallbackTargets && fallbackTargets.has(f.id)) {
      w *= 2.2;
    }

    // 2. Physical spinning speed (1..30) & depth layer matching!
    if (rod.kind === 'spinning') {
      const beh = getFishBehavior(f);
      const [sMin, sMax] = beh.speedRange;
      if (retrieveSpeed >= sMin && retrieveSpeed <= sMax) {
        w *= 3.4;
      } else {
        const dist = retrieveSpeed < sMin ? sMin - retrieveSpeed : retrieveSpeed - sMax;
        w *= dist <= 3 ? 1.2 : dist <= 6 ? 0.55 : 0.22;
      }

      if (beh.zone === lureDepthZone) {
        w *= 1.85;
      } else {
        w *= 0.62;
      }

      if (didTwitch && AMBUSH_PREDATORS.has(f.id)) {
        w *= 1.65;
      }
    }

    // 3. Natural water & time ecology
    if (sig.has(f.id)) w *= 1.25;
    if (f.waterTypes.includes(water.type)) w *= 1.2;
    if (f.timePref === timePhase) w *= 1.35;
    else if (f.timePref !== 'any') w *= 0.72;
    return Math.max(0.15, w);
  });

  const total = weights.reduce((a, b) => a + b, 0);
  let pick = Math.random() * total;
  let chosen = pool[0];
  for (let i = 0; i < pool.length; i++) {
    pick -= weights[i];
    if (pick <= 0) {
      chosen = pool[i];
      break;
    }
  }

  // Farther offshore & deeper water noticeably increase fish weight!
  const clampedDepth = Math.max(0.15, Math.min(1, depthRatio));
  const weightExp = Math.max(0.55, 1.95 - clampedDepth * 0.72 - offshore * 0.75 - (water.difficulty - 1) * 0.04);
  const r = Math.pow(Math.random(), weightExp);
  const sizeFloor = 0.04 + offshore * 0.24;
  const rawWeight = chosen.baseWeightKg + (chosen.maxWeightKg - chosen.baseWeightKg) * Math.min(1, r * (1 - sizeFloor) + sizeFloor);
  const weightKg = Number(Math.max(0.1, rawWeight).toFixed(2));
  const sizeRatio = weightKg / Math.max(0.2, chosen.maxWeightKg);
  const lengthCm = Math.round(
    (chosen.shape === 'eel' || chosen.shape === 'pike' ? 28 : 16) +
      Math.pow(sizeRatio, 0.45) * (chosen.shape === 'shark' ? 145 : chosen.shape === 'pike' ? 92 : 48),
  );
  const weightFactor = 0.72 + sizeRatio * 1.15;
  const priceMult = water.priceMult || 1.0;
  const value = Math.max(
    4,
    Math.round(chosen.baseValue * RARITY_META[chosen.rarity].mult * 0.36 * weightFactor * priceMult),
  );

  const caught: CaughtFish = {
    uid: `f_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    speciesId: chosen.id,
    weightKg,
    lengthCm,
    value,
    waterId: water.id,
    countryId: water.countryId,
    caughtAt: Date.now(),
    isRecord: false,
  };

  return { species: chosen, caught };
}
