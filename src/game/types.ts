export type RegionId =
  | 'europe'
  | 'asia'
  | 'north_america'
  | 'south_america'
  | 'africa'
  | 'oceania';

export type WaterType =
  | 'lake'
  | 'river'
  | 'fjord'
  | 'pond'
  | 'lagoon'
  | 'oasis'
  | 'spring'
  | 'cenote'
  | 'marsh'
  | 'bay'
  | 'sea'
  | 'ocean';

export type TreeStyle =
  | 'pine'
  | 'birch'
  | 'sakura'
  | 'palm'
  | 'bamboo'
  | 'willow'
  | 'baobab'
  | 'cypress'
  | 'cactus'
  | 'autumn';

export type WeatherKind = 'clear' | 'rain' | 'snow' | 'mist' | 'petals' | 'storm';
export type Season = 'spring' | 'summer' | 'autumn' | 'winter';

export interface BiomePalette {
  skyDayTop: string;
  skyDayBot: string;
  skySunsetTop: string;
  skySunsetBot: string;
  skyNightTop: string;
  skyNightBot: string;
  mountainFar: string;
  mountainNear: string;
  grass: string;
  grassDark: string;
  soil: string;
  soilDark: string;
  stone: string;
  stoneDark: string;
  sand: string;
  waterTop: string;
  waterDeep: string;
  treeTrunk: string;
  treeLeaf: string;
  treeLeafAlt: string;
  accent: string;
  aurora?: boolean;
}

export interface Country {
  id: string;
  code: string;
  name: string;
  region: RegionId;
  treeStyle: TreeStyle;
  defaultWeather: WeatherKind;
  palette: BiomePalette;
  travelCost: number;
  flavor: string;
  signatureFishIds: string[];
}

export type WaterLayout =
  | 'south_pier'
  | 'north_pier'
  | 'west_bank'
  | 'east_bank'
  | 'island_cove'
  | 'peninsula'
  | 'twin_coves'
  | 'delta_bridge';

export interface WaterBody {
  id: string;
  countryId: string;
  name: string;
  city: string;
  regionNote: string;
  layout: WaterLayout;
  type: WaterType;
  seed: number;
  depthMeters: number;
  tempC: number;
  salinity: 'fresh' | 'brackish' | 'salt';
  clarity: 'crystal' | 'clear' | 'murky';
  difficulty: 1 | 2 | 3 | 4 | 5;
  unlockCost: number;
  priceMult: number;
  fishIds: string[];
  description: string;
  trophyTargetKg: number;
  hasCave: boolean;
  weatherBias: WeatherKind;
}

export type FishRarity = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary' | 'secret';
export type FishTimePref = 'any' | 'day' | 'dusk' | 'night';
export type FishShape = 'slim' | 'round' | 'pike' | 'flat' | 'eel' | 'carp' | 'shark';

export interface FishSpecies {
  id: string;
  name: string;
  latin: string;
  rarity: FishRarity;
  baseWeightKg: number;
  maxWeightKg: number;
  baseValue: number;
  strength: number;
  shape: FishShape;
  primaryColor: string;
  secondaryColor: string;
  bellyColor: string;
  finColor: string;
  salinity: ('fresh' | 'brackish' | 'salt')[];
  waterTypes: WaterType[];
  regions?: RegionId[];
  timePref: FishTimePref;
  minTemp: number;
  maxTemp: number;
  minDepth: number;
  description: string;
}

export interface CaughtFish {
  uid: string;
  speciesId: string;
  weightKg: number;
  lengthCm: number;
  value: number;
  waterId: string;
  countryId: string;
  caughtAt: number;
  isRecord: boolean;
}

export enum GroundTile {
  GRASS = 0,
  GRASS_ALT = 1,
  PATH = 2,
  SAND = 3,
  WATER_SHALLOW = 4,
  WATER_MID = 5,
  WATER_DEEP = 6,
  PIER_PLANK = 7,
  PIER_EDGE = 8,
  BRIDGE_POST = 9,
}

export type RodKind = 'float' | 'spinning';

export interface RodSpec {
  id: string;
  name: string;
  kind: RodKind;
  castPower: number;
  control: number;
  maxFishKg: number;
  luckBonus: number;
  seaGrade?: boolean;
  action?: 'slow' | 'medium' | 'fast' | 'extra_fast';
  testLabel?: string;
  price: number;
  color: string;
  accentColor: string;
  description: string;
}

export interface ReelSpec {
  id: string;
  name: string;
  reelPower: number;
  dragControl: number;
  maxDragKg?: number;
  gearRatio?: string;
  speedMult?: number;
  price: number;
  color: string;
  description: string;
}

export interface BoatSpec {
  id: string;
  name: string;
  speed: number; // world px/s
  stability: number; // reduces drift/shake from big fish fights
  depthAccess: 'all' | 'shallow_mid';
  engineKind: 'paddle' | 'oars' | 'motor' | 'cruiser';
  hullColor: string;
  trimColor: string;
  price: number;
  description: string;
}

export interface AxeSpec {
  id: string;
  name: string;
  damage: number;
  cooldownSec: number;
  price: number;
  color: string;
  handleColor: string;
  description: string;
}

export interface PickaxeSpec {
  id: string;
  name: string;
  damage: number;
  cooldownSec: number;
  stoneYield: number;
  price: number;
  color: string;
  handleColor: string;
  description: string;
}

export type StoneKind = 'granite' | 'basalt' | 'quartz' | 'amber' | 'crystal';

export interface StoneItemSpec {
  id: StoneKind;
  name: string;
  sellPrice: number;
  color: string;
  accent: string;
  description: string;
}

export interface IceAugerSpec {
  id: string;
  name: string;
  drillSec: number;
  holeRadius: number;
  price: number;
  color: string;
  accentColor: string;
  description: string;
}

export interface LineSpec {
  id: string;
  name: string;
  material?: 'nylon' | 'mono' | 'fluoro' | 'braid';
  diameterMm: string;
  strengthKg: number;
  tensionResistance: number;
  price: number;
  color: string;
  description: string;
}

export type LureKind = 'bait' | 'spoon' | 'wobbler' | 'spinner';
export type DepthZone = 'surface' | 'mid' | 'bottom';

export interface BaitSpec {
  id: string;
  name: string;
  kind: LureKind;
  biteSpeedMult: number;
  rarityBonus: number;
  predatorBonus: number;
  idealSpeed?: [number, number]; // 1..30 physical retrieve speed range
  depthZone?: DepthZone;
  sinkRate?: number; // m/s while paused
  targetFishIds?: string[]; // specific fish species attracted to this lure
  pricePerPack: number;
  packSize: number; // for lures = 1 (reusable)
  reusable: boolean;
  color: string;
  description: string;
}

export type RetrieveStyle = 'none' | 'steady' | 'twitch' | 'pause' | 'surface' | 'bottom';

export type FishingPhase =
  | 'idle'
  | 'charging'
  | 'casting'
  | 'waiting'
  | 'retrieving'
  | 'nibble'
  | 'bite'
  | 'fighting'
  | 'caught'
  | 'escaped';

export interface HudSnapshot {
  day: number;
  timeOfDay: number;
  weather: WeatherKind;
  fishingPhase: FishingPhase;
  castPower: number;
  tension: number;
  fishProgress: number;
  fishPulling: boolean;
  hookedFishName: string | null;
  nearSpot: 'none' | 'market' | 'tackle' | 'atlas' | 'worms' | 'boat' | 'house' | 'tree' | 'rock';
  hintText: string;
  wormsCooldownSec: number;
  isSpinning: boolean;
  activeLureKind: LureKind | null;
  retrieveSpeed: number; // 1..30 physical speed
  retrieveProgress: number; // 0 (at rod) .. 1 (far cast)
  retrieveStyle: RetrieveStyle;
  lureDepthM: number;
  depthZone: DepthZone;
  activeLureSpeedRange: [number, number] | null;
  floatDepthM: number;
  floatDepthZone: DepthZone;
  floatMaxDepthM: number;
  targetFishPreview: string[];
  rodLoad: number;
  reelLoad: number;
  lineLoad: number;
  weakestPart: 'line' | 'rod' | 'reel';
  hookedWeightKg: number | null;
  overloaded: boolean;
  inBoat: boolean;
  hasBoat: boolean;
  boatName: string | null;
  canDisembark: boolean;
  shoreDistanceM: number;
  waterZoneLabel: string;
  mapWaterType: WaterType;
  currentDepthM: number;
  toolMode: 'rod' | 'axe' | 'pickaxe' | 'auger';
  season: Season;
  onIce: boolean;
  nearIceHole: boolean;
  isDrilling: boolean;
  drillProgress: number;
  wood: number;
  stonesTotal: number;
  boatPullDanger: number;
  drowningActive: boolean;
  drowningProgress: number;
  drowningText: string;
  seaDevilDevourActive: boolean;
  seaDevilDevourProgress: number;
  seaDevilDevourText: string;
  houseStage: 0 | 1 | 2;
  houseFloors: number;
  currentHouseFloor: number;
  houseHasBed: boolean;
  insideHouse: boolean;
  houseSceneState: 'none' | 'entering' | 'inside' | 'sleeping' | 'waking' | 'exiting';
  nearHouseSpot: 'none' | 'bed' | 'door' | 'workbench' | 'fireplace' | 'clock' | 'chest' | 'elevator' | 'chill_sofa' | 'aquarium' | 'vinyl' | 'forge_hammer' | 'sonar_table' | 'fireworks' | 'station';
  elevatorState: 'idle' | 'calling' | 'entering' | 'selecting' | 'riding' | 'exiting';
  elevatorCabinFloor: number;
  elevatorTargetFloor: number;
  houseMood: 'warm' | 'day' | 'evening' | 'party';
  fireplaceLit: boolean;
  vinylPlaying: boolean;
  isNightDanger: boolean;
  beastActive: boolean;
  playerHp: number;
  hunger: number;
  thirst: number;
  energy: number;
  joy: number;
  isSittingOnSofa: boolean;
  isSprinting: boolean;
  telescopeBuffActive: boolean;
  pierDistanceM: number;
  pierDirX: number;
  pierDirY: number;
  activePetId: string | null;
  stormFlash: number;
}

export interface HouseState {
  stage: 0 | 1 | 2; // 0 = empty plot, 1 = frame/walls, 2 = finished shelter (supports up to 10 floors!)
  floors?: number; // 1..10 built floors
  hasBed: boolean;
  hasTable: boolean;
  hasChest: boolean;
  hasStove: boolean;
  hasLamp: boolean;
  // Floor 2: Kitchen
  hasKitchenStove?: boolean;
  hasFridge?: boolean;
  hasSink?: boolean;
  hasDiningSet?: boolean;
  hasSamovar?: boolean;
  hasCupboard?: boolean;
  // Floor 3: Workshop & Trophy Museum
  hasMasterBench?: boolean;
  hasRodRack?: boolean;
  hasAnvil?: boolean;
  hasAquarium?: boolean;
  hasTrophyCase?: boolean;
  hasBlueprints?: boolean;
  // Floor 4: SPA, Sauna & Gym
  hasSauna?: boolean;
  hasHotTub?: boolean;
  hasTreadmill?: boolean;
  hasLoungeChair?: boolean;
  hasAromaLamp?: boolean;
  hasBookshelf?: boolean;
  // Floor 5: Panoramic Observatory Penthouse
  hasTelescope?: boolean;
  hasBarometer?: boolean;
  hasPanoramaSofa?: boolean;
  hasJuiceBar?: boolean;
  hasRadio?: boolean;
  hasChandelier?: boolean;
  // Floor 6: Trophy Hall
  hasTrophyPedestals?: boolean;
  hasGoldenFish?: boolean;
  hasGemDisplay?: boolean;
  hasPhotoWall?: boolean;
  hasSpotlightRig?: boolean;
  hasVelvetRope?: boolean;
  // Floor 7: Forge & Stoneworks
  hasForgeFurnace?: boolean;
  hasPowerHammer?: boolean;
  hasGemCutter?: boolean;
  hasCoolingTank?: boolean;
  hasStoneShelf?: boolean;
  hasToolWall?: boolean;
  // Floor 8: Greenhouse & Indoor Waterfall
  hasIndoorWaterfall?: boolean;
  hasPalmGrove?: boolean;
  hasFlowerBeds?: boolean;
  hasGlassDome?: boolean;
  hasButterflyLanterns?: boolean;
  hasTeaGazebo?: boolean;
  // Floor 9: Abyssal Ocean Museum & Cinema
  hasAbyssTank?: boolean;
  hasCinemaProjector?: boolean;
  hasLeatherRecliners?: boolean;
  hasSonarTable?: boolean;
  hasSubmarineModel?: boolean;
  hasCoralArch?: boolean;
  // Floor 10: Rooftop Observatory & Helipad
  hasHelipad?: boolean;
  hasBigTelescope?: boolean;
  hasFireworkLauncher?: boolean;
  hasBeaconTower?: boolean;
  hasSkyJacuzzi?: boolean;
  hasWeatherRadar?: boolean;
}

export interface CodexEntry {
  count: number;
  bestWeightKg: number;
  bestLengthCm: number;
  firstWaterId: string;
  lastCaughtAt: number;
}

export type GraphicsQuality = 'low' | 'medium' | 'high';

export interface SaveData {
  version: number;
  coins: number;
  xp: number;
  day: number;
  timeOfDay: number;
  currentWaterId: string;
  unlockedCountryIds: string[];
  unlockedWaterIds: string[];
  visitedWaterIds: string[];
  ownedRodIds: string[];
  equippedRodId: string;
  ownedReelIds: string[];
  equippedReelId: string;
  lines: Record<string, number>;
  equippedLineId: string | null;
  ownedLureIds: string[];
  ownedBoatIds: string[];
  equippedBoatId: string;
  wood: number;
  hasAxe: boolean;
  ownedAxeIds?: string[];
  equippedAxeId?: string;
  ownedPickaxeIds?: string[];
  equippedPickaxeId?: string;
  stones?: Record<string, number>;
  season?: Season;
  ownedAugerIds?: string[];
  equippedAugerId?: string;
  farmPlots?: FarmPlot[];
  ownedPetIds?: string[];
  activePetId?: string | null;
  claimedTrophies?: string[];
  house: HouseState;
  baits: Record<string, number>;
  equippedBaitId: string;
  keepnet: CaughtFish[];
  codex: Record<string, CodexEntry>;
  waterCatches: Record<string, number>;
  soundEnabled: boolean;
  showTouchControls: boolean | null;
  graphicsQuality?: GraphicsQuality;
  hunger: number;
  thirst: number;
  energy: number;
  joy?: number;
  foodBag: Record<string, number>;
  fitnessLevel: number;
  telescopeBuffUntil?: number;
  testGrant100m?: boolean;
}

export interface FarmPlot {
  index: number;
  cropId: string | null;
  plantedAt: number; // epoch ms
  readyAt: number; // epoch ms
}

export type ActiveModal = null | 'atlas' | 'keepnet' | 'market' | 'tackle' | 'codex' | 'settings' | 'house' | 'camp';
