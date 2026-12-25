import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { audio } from './audio';
import { getWeatherBiteMult } from './campData';
import { AUGER_BY_ID, AXE_BY_ID, BAIT_BY_ID, BOAT_BY_ID, FISH_BY_ID, LINE_BY_ID, PICKAXE_BY_ID, REEL_BY_ID, ROD_BY_ID } from './catalogData';
import { getTargetFishPreview, rollFishCatch } from './saveAndFish';
import {
  BigRockRecord,
  BoatRig,
  BuiltWorld,
  FirstPersonRig,
  HOUSE_WALK_X,
  HOUSE_WALK_Z,
  HouseInteriorRig,
  HouseMoodMode,
  LureRig,
  PlayerRig,
  SeaDevilAnimRefs,
  TreeInstanceRecord,
  WORLD_UNIT,
  WolfAnimRefs,
  buildBeastRig,
  buildBoatRig,
  buildFirstPersonRig,
  buildHouseInterior3D,
  buildLureRig,
  buildPlayerRig,
  buildSeaDevilRig,
  buildWorld3D,
  createWorldLabelSprite,
  detectSoftwareGl,
  getWalkSurfaceY,
} from './threeSceneBuilder';
import {
  TILE,
  TopDownWorld,
  WorldProp,
  generateTopDownWorld,
  isWalkableTile,
  isWaterTile,
} from './topDownWorld';
import {
  BaitSpec,
  BoatSpec,
  CaughtFish,
  Country,
  DepthZone,
  FishSpecies,
  FishingPhase,
  GraphicsQuality,
  GroundTile,
  HudSnapshot,
  IceAugerSpec,
  LineSpec,
  PickaxeSpec,
  ReelSpec,
  RetrieveStyle,
  RodSpec,
  SaveData,
  Season,
  StoneKind,
  WaterBody,
  WeatherKind,
} from './types';

export interface EngineCallbacks {
  onHudUpdate: (hud: HudSnapshot) => void;
  onFishCaught: (species: FishSpecies, caught: CaughtFish) => void;
  onFishEscaped: (reason: string) => void;
  onLineSnap: (lineId: string) => void;
  onRodBreak: (rodId: string) => void;
  onReelBreak: (reelId: string) => void;
  onBaitConsumed: (baitId: string) => void;
  onDigWorms: () => void;
  onChopWood: (amount: number) => void;
  onStoneMined: (drops: Partial<Record<StoneKind, number>>) => void;
  onDrownedReset: () => void;
  onOpenMarket: () => void;
  onOpenTackle: () => void;
  onOpenAtlas: () => void;
  onOpenHouse: () => void;
  onBeastAttack: () => void;
  onSeaDevilAttack: () => void;
  onTimeSave: (day: number, timeOfDay: number) => void;
  onSurvivalSave: (hunger: number, thirst: number, energy: number, joy: number) => void;
  onSleepComplete: () => void;
  onTransitionFade: (alpha: number, caption: string) => void;
}

interface Ripple3D {
  mesh: THREE.Mesh;
  age: number;
  maxAge: number;
  baseScale: number;
}

interface Drop3D {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  age: number;
  maxAge: number;
}

interface BeastEntity {
  mesh: THREE.Group;
  wx: number;
  wy: number;
  hitCd: number;
}

const _v3a = new THREE.Vector3();
const _v3b = new THREE.Vector3();
const _v3c = new THREE.Vector3();
const _v3d = new THREE.Vector3();
const _camTarget = new THREE.Vector3();
const _camDesired = new THREE.Vector3();
const _dummy = new THREE.Object3D();
const _skyDay = new THREE.Color();
const _skySunset = new THREE.Color();
const _skyNight = new THREE.Color();
const _skyOut = new THREE.Color();
const _skyStorm = new THREE.Color(0x1f2d3a);
const _skyLightning = new THREE.Color(0xdbefff);
const _skyRain = new THREE.Color(0x526575);
const _sunColor = new THREE.Color();
const _hemiSky = new THREE.Color();
const _hemiGround = new THREE.Color();
const _waterPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

const LINE_SEGMENTS = 18;

export class QuietWatersEngine {
  private canvas: HTMLCanvasElement;
  private callbacks: EngineCallbacks;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private sunLight: THREE.DirectionalLight;
  private rimLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private fog: THREE.FogExp2;
  private isSoftwareGl: boolean;
  private maxAnisotropy: number;
  private graphicsQuality: GraphicsQuality;
  private pCountMax: number;
  private atmoTimer = 0;
  private lastLureKey = '';

  private builtWorld: BuiltWorld | null = null;
  private playerRig: PlayerRig;
  private fpRig: FirstPersonRig;
  private boatRig: BoatRig;
  private houseInterior: HouseInteriorRig;
  private lureRig: LureRig;
  private spinIdleTimer = 0;
  private isPointerLocked = false;
  private fishingLine: THREE.Line;
  private linePositions: Float32Array;
  private jumpFishMesh: THREE.Mesh;
  private seaDevilMesh: THREE.Group;
  private weatherPoints: THREE.Points;
  private weatherGeo: THREE.BufferGeometry;
  private weatherMat: THREE.PointsMaterial;
  private weatherPositions: Float32Array;
  private rippleGeo: THREE.RingGeometry;
  private rippleMat: THREE.MeshBasicMaterial;
  private dropGeo: THREE.BoxGeometry;
  private splashMat: THREE.MeshBasicMaterial;
  private chipMat: THREE.MeshBasicMaterial;
  private raycaster = new THREE.Raycaster();
  private ndc = new THREE.Vector2();

  private ripples: Ripple3D[] = [];
  private drops: Drop3D[] = [];
  private beasts: BeastEntity[] = [];
  private shakingTrees = new Map<TreeInstanceRecord, number>();
  private jumpFish: { x: number; y: number; sx: number; sy: number; t: number } | null = null;

  private rafId = 0;
  private lastTime = 0;
  private elapsed = 0;
  private hudTimer = 0;
  private timeSaveTimer = 0;
  private ambientSplashTimer = 3.5;
  private reelTickTimer = 0;
  private destroyed = false;

  private world!: TopDownWorld;
  private water!: WaterBody;
  private country!: Country;
  private save!: SaveData;

  private titleMode = true;
  private paused = false;
  private day = 1;
  private timeOfDay = 0.34;
  private weather: WeatherKind = 'clear';
  private season: Season = 'summer';
  private toolMode: 'rod' | 'axe' | 'pickaxe' | 'auger' = 'rod';
  private iceHoles: { x: number; y: number; r: number; mesh: THREE.Group }[] = [];
  private isDrilling = false;
  private drillTimer = 0;
  private drillDuration = 2.0;
  private drillSoundTimer = 0;
  private isBudgetAndroid = false;
  private cameraMode: 'first_person' | 'third_person' = 'first_person';
  private lastHouseStage = -1;
  private lastBuiltFloors = 1;
  private currentHouseFloor = 1;

  // Physics position (world px) + velocity for smooth weighty movement
  private px = 0;
  private py = 0;
  private vx = 0;
  private vy = 0;
  private playerYaw = Math.PI;
  private walkAnim = 0;
  private moving = false;
  private chopAnimTimer = 0;
  private axeCooldownTimer = 0;
  private mineAnimTimer = 0;
  private pickaxeCooldownTimer = 0;
  private nearSpot: HudSnapshot['nearSpot'] = 'none';
  private nearTreeRef: WorldProp | null = null;
  private nearTreeIsBig = false;
  private nearRockRef: BigRockRecord | null = null;
  private shakingRocks: Map<BigRockRecord, number> = new Map();
  private boatPullDanger = 0;
  private drowningActive = false;
  private drowningTimer = 0;
  private drowningText = '';
  private wormCooldown = 0;
  private playerHp = 100;
  private hunger = 100;
  private thirst = 100;
  private energy = 100;
  private joy = 90;
  private isSittingOnSofa = false;
  private consumeGroup: THREE.Group | null = null;
  private consumeVariants: Record<'water' | 'tea' | 'juice' | 'eat_fish' | 'eat_soup', THREE.Group> | null = null;
  private consumeAnim: {
    kind: 'water' | 'tea' | 'juice' | 'eat_fish' | 'eat_soup';
    label: string;
    timer: number;
    duration: number;
    sip1Played: boolean;
    sip2Played: boolean;
    savedPitch: number;
    restore: { hunger: number; thirst: number; energy: number; hp: number; joy: number };
  } | null = null;
  private isSprinting = false;
  private virtualSprint = false;
  private survivalSaveTimer = 0;
  private starveNoticeTimer = 0;
  private boundaryNoticeTimer = 0;
  private beastSpawnTimer = 4;
  private stormTimer = 9;
  private stormFlash = 0;
  private weatherCycleTimer = 110;

  // Boat physics
  private inBoat = false;
  private boatX = 0;
  private boatY = 0;
  private boatVx = 0;
  private boatVy = 0;
  private boatYaw = Math.PI;
  private boatWakeTimer = 0;
  private canDisembark = false;

  // Input & camera look
  private keys = new Set<string>();
  private virtualInput = { left: false, right: false, up: false, down: false, action: false };
  private virtualVecX = 0;
  private virtualVecY = 0;
  private cameraYaw = 0.0; // radians (0 = looking toward -Z)
  private cameraPitch = -0.14; // slightly downward in 1st person so water & rod sit nicely in frame
  private cameraDist = 13.5;
  private camOrbitPointerId: number | null = null;
  private camOrbitLastX = 0;
  private camOrbitLastY = 0;
  private camOrbitStartX = 0;
  private camOrbitStartY = 0;
  private camOrbitMoved = false;
  private aimX = 0;
  private aimY = 1;
  private hasManualWaterAim = false;
  private manualAimX = 0;
  private manualAimY = 0;
  private lmbDown = false;

  // Fishing state machine
  private fishingPhase: FishingPhase = 'idle';
  private castPower = 0;
  private castDir = 1;
  private castFlightT = 0;
  private bobStartX = 0;
  private bobStartY = 0;
  private bobTargetX = 0;
  private bobTargetY = 0;
  private bobX = 0;
  private bobY = 0;
  private bobDip = 0;
  private waitTimer = 0;
  private nibbleCount = 0;
  private biteWindow = 0;
  private resultTimer = 0;
  private tension = 0;
  private fishProgress = 0;
  private fishPulling = false;
  private surgeTimer = 0;
  private hookedSpecies: FishSpecies | null = null;
  private hookedCatch: CaughtFish | null = null;
  private rodLoad = 0;
  private reelLoad = 0;
  private lineLoad = 0;
  private weakestPart: 'line' | 'rod' | 'reel' = 'line';
  private retrieveSpeed = 12;
  private retrieveProgress = 1;
  private retrieveStyle: RetrieveStyle = 'none';
  private lureDepthM = 1.2;
  private floatDepthM = 1.2;
  private didTwitchThisCast = false;

  // Notice banner (shown on BOTH mobile & desktop!)
  private noticeText = '';
  private noticeTimer = 0;

  // Sea devil leap & devour cinematic state
  private seaDevilAttackTimer = 0;
  private seaDevilCooldown = 0;
  private seaDevilActive = false;
  private seaDevilDevourActive = false;
  private seaDevilDevourTimer = 0;
  private seaDevilDevourBiteFired = false;
  private seaDevilDevourText = '';
  private seaDevilOriginX = 0;
  private seaDevilOriginZ = 0;
  private seaDevilTargetX = 0;
  private seaDevilTargetZ = 0;
  private seaDevilBaseY = 1.6;
  private seaDevilAngle = 0;

  // Expressive fishing & tool animation state
  private castWhipTimer = 0;
  private castWhipPower = 0.6;
  private twitchKickTimer = 0;
  private reelCrankAngle = 0;

  // 3D House Interior & Sleep Animation State
  private houseSceneState: 'none' | 'entering' | 'inside' | 'sleeping' | 'waking' | 'exiting' = 'none';
  private houseAnimT = 0;
  private houseSavedFade = 0;
  private housePosX = 0;
  private housePosZ = 5.4;
  private nearHouseSpot: 'none' | 'bed' | 'door' | 'workbench' | 'fireplace' | 'clock' | 'chest' | 'elevator' | 'chill_sofa' | 'aquarium' | 'vinyl' | 'forge_hammer' | 'sonar_table' | 'fireworks' | 'station' = 'none';
  private elevatorState: 'idle' | 'calling' | 'entering' | 'selecting' | 'riding' | 'exiting' = 'idle';
  private elevatorTimer = 0;
  private elevatorCabinFloor = 1;
  private elevatorTargetFloor = 1;
  private elevatorDoorOpen = 0;
  private elevatorStartFloor = 1;
  private houseMood: HouseMoodMode = 'warm';
  private fireplaceLit = true;
  private vinylPlaying = false;
  private aquariumFeedTimer = 0;
  private savedOutdoorYaw = 0;
  private isAndroid = false;
  private isMobileGpu = false;
  private appHidden = false;
  private adaptiveDprScale = 1.0;
  private fpsSampleSum = 0;
  private fpsSampleCount = 0;
  private shadowFrameCounter = 0;
  private moteFrameCounter = 0;
  private lastAppliedPixelRatio = 0;
  private envLoaded = false;

  constructor(canvas: HTMLCanvasElement, callbacks: EngineCallbacks, initialQuality: GraphicsQuality = 'medium') {
    this.canvas = canvas;
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareGl();
    this.graphicsQuality = initialQuality;
    const ua = typeof navigator !== 'undefined' ? navigator.userAgent || '' : '';
    const nav = typeof navigator !== 'undefined' ? (navigator as Navigator & { deviceMemory?: number }) : undefined;
    const devMem = nav?.deviceMemory ?? 8;
    const hwCores = typeof navigator !== 'undefined' ? navigator.hardwareConcurrency ?? 8 : 8;
    this.isAndroid = /Android|SM-|Samsung|Realme|RMX|Redmi|POCO|OPPO|CPH|vivo|TECNO|Infinix|itel|Moto|Nokia|HONOR|HUAWEI/i.test(ua);
    this.isMobileGpu =
      this.isAndroid ||
      /iPhone|iPad|iPod|Mobile/i.test(ua) ||
      Boolean(typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches);
    this.isBudgetAndroid = this.isAndroid && (devMem <= 4 || hwCores <= 6 || this.graphicsQuality === 'low');

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: !this.isSoftwareGl && !this.isMobileGpu && this.graphicsQuality === 'high',
      powerPreference: 'high-performance',
      alpha: false,
      stencil: false,
      preserveDrawingBuffer: false,
      failIfMajorPerformanceCaveat: false,
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.22;
    this.renderer.shadowMap.enabled = !this.isSoftwareGl && this.graphicsQuality !== 'low';
    this.renderer.shadowMap.autoUpdate = false;
    this.renderer.shadowMap.needsUpdate = true;
    this.renderer.shadowMap.type =
      this.graphicsQuality === 'high' ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
    this.maxAnisotropy = Math.min(this.isMobileGpu ? 2 : 4, this.renderer.capabilities.getMaxAnisotropy() || 1);

    this.scene = new THREE.Scene();
    this.fog = new THREE.FogExp2(0x88b4d4, 0.0085);
    this.scene.fog = this.fog;
    this.scene.background = new THREE.Color(0x88b4d4);

    // Skip expensive PMREM environment cubemap on software GL / low-end mobile (huge startup & VRAM savings!)
    if (!this.isSoftwareGl && !(this.isMobileGpu && this.graphicsQuality === 'low')) {
      const pmrem = new THREE.PMREMGenerator(this.renderer);
      this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      pmrem.dispose();
      this.envLoaded = true;
    }

    const w = Math.max(1, canvas.clientWidth || window.innerWidth);
    const h = Math.max(1, canvas.clientHeight || window.innerHeight);
    this.camera = new THREE.PerspectiveCamera(68, w / h, 0.36, 520);
    this.scene.add(this.camera);

    // Attach First-Person rod/axe viewmodel directly to the camera!
    this.fpRig = buildFirstPersonRig();
    this.camera.add(this.fpRig.group);
    this.initConsumePropRig();

    this.hemiLight = new THREE.HemisphereLight(0x9ad0ff, 0x3d5236, 0.98);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xffefd2, 2.25);
    this.sunLight.position.set(28, 36, 22);
    this.sunLight.castShadow = !this.isSoftwareGl;
    if (!this.isSoftwareGl) {
      const shRes = this.isMobileGpu ? 512 : window.innerWidth < 960 ? 1024 : 2048;
      this.sunLight.shadow.mapSize.set(shRes, shRes);
      const d = 28;
      this.sunLight.shadow.camera.left = -d;
      this.sunLight.shadow.camera.right = d;
      this.sunLight.shadow.camera.top = d;
      this.sunLight.shadow.camera.bottom = -d;
      this.sunLight.shadow.camera.near = 2;
      this.sunLight.shadow.camera.far = 105;
      this.sunLight.shadow.bias = -0.0004;
      this.sunLight.shadow.normalBias = 0.025;
    }
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    // Subtle cool sky bounce / rim light opposite the sun for dimensional foliage & buildings
    this.rimLight = new THREE.DirectionalLight(0x9bc7ff, 0.42);
    this.rimLight.position.set(-24, 18, -22);
    this.scene.add(this.rimLight);

    this.playerRig = buildPlayerRig(this.isSoftwareGl);
    this.scene.add(this.playerRig.group);

    this.boatRig = buildBoatRig(this.isSoftwareGl);
    this.scene.add(this.boatRig.group);

    this.houseInterior = buildHouseInterior3D(this.isSoftwareGl, this.maxAnisotropy);
    this.scene.add(this.houseInterior.group);

    // 3D Bobber / Spinning Lure Rig (wobbler, spinner, spoon, float)
    this.lureRig = buildLureRig();
    this.lureRig.group.visible = false;
    this.scene.add(this.lureRig.group);

    // Dynamic 3D Fishing Line
    this.linePositions = new Float32Array((LINE_SEGMENTS + 1) * 3);
    const lineGeo = new THREE.BufferGeometry();
    lineGeo.setAttribute('position', new THREE.BufferAttribute(this.linePositions, 3));
    this.fishingLine = new THREE.Line(
      lineGeo,
      new THREE.LineBasicMaterial({ color: 0xeaf4ff, transparent: true, opacity: 0.88 }),
    );
    this.fishingLine.visible = false;
    this.fishingLine.frustumCulled = false;
    this.scene.add(this.fishingLine);

    this.jumpFishMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.24, 0.72),
      new THREE.MeshStandardMaterial({ color: 0x6ea8d6, roughness: 0.28, metalness: 0.35 }),
    );
    this.jumpFishMesh.visible = false;
    this.scene.add(this.jumpFishMesh);

    this.seaDevilMesh = buildSeaDevilRig();
    this.seaDevilMesh.visible = false;
    this.scene.add(this.seaDevilMesh);

    this.rippleGeo = new THREE.RingGeometry(0.32, 0.48, 20);
    this.rippleGeo.rotateX(-Math.PI / 2);
    this.rippleMat = new THREE.MeshBasicMaterial({
      color: 0xe8f7ff,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    this.dropGeo = new THREE.BoxGeometry(0.14, 0.14, 0.14);
    this.splashMat = new THREE.MeshBasicMaterial({ color: 0xdff6ff });
    this.chipMat = new THREE.MeshBasicMaterial({ color: 0xc99259 });

    this.pCountMax = this.isSoftwareGl ? 100 : 210;
    this.weatherPositions = new Float32Array(this.pCountMax * 3);
    for (let i = 0; i < this.pCountMax; i++) {
      this.weatherPositions[i * 3] = (Math.random() - 0.5) * 44;
      this.weatherPositions[i * 3 + 1] = Math.random() * 18;
      this.weatherPositions[i * 3 + 2] = (Math.random() - 0.5) * 44;
    }
    this.weatherGeo = new THREE.BufferGeometry();
    this.weatherGeo.setAttribute('position', new THREE.BufferAttribute(this.weatherPositions, 3));
    this.weatherMat = new THREE.PointsMaterial({
      color: 0xcce8ff,
      size: 0.22,
      transparent: true,
      opacity: 0.75,
      depthWrite: false,
    });
    this.weatherPoints = new THREE.Points(this.weatherGeo, this.weatherMat);
    this.weatherPoints.frustumCulled = false;
    this.weatherPoints.visible = false;
    this.scene.add(this.weatherPoints);

    this.applyRendererQuality(w, h);
    this.bindEvents();
  }

  private getTargetPixelRatio(w: number): number {
    if (this.isSoftwareGl) return 1;
    const dpr = window.devicePixelRatio || 1;
    let base: number;
    if (this.graphicsQuality === 'low') {
      base = Math.min(dpr, this.isAndroid ? 0.78 : w * dpr > 1280 ? 0.78 : 0.9);
    } else if (this.graphicsQuality === 'medium') {
      base = Math.min(dpr, this.isAndroid ? 0.95 : 1.0);
    } else {
      base = Math.min(dpr, this.isAndroid ? 1.25 : w < 960 ? 1.35 : 2.0);
    }
    if (this.isMobileGpu) {
      return Math.max(0.56, base * this.adaptiveDprScale);
    }
    return base;
  }

  private applyRendererQuality(width?: number, height?: number) {
    const w = Math.max(1, width ?? (this.canvas.clientWidth || window.innerWidth));
    const h = Math.max(1, height ?? (this.canvas.clientHeight || window.innerHeight));
    const q = this.graphicsQuality;

    const targetPr = this.getTargetPixelRatio(w);
    this.renderer.setPixelRatio(targetPr);
    this.lastAppliedPixelRatio = targetPr;
    this.renderer.setSize(w, h, false);

    const shadowsOn = !this.isSoftwareGl && q !== 'low';
    this.renderer.shadowMap.enabled = shadowsOn;
    this.renderer.shadowMap.needsUpdate = shadowsOn;
    this.renderer.shadowMap.type = q === 'high' && !this.isMobileGpu ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
    this.sunLight.castShadow = shadowsOn && this.houseSceneState === 'none';
    if (shadowsOn) {
      const shRes = q === 'medium' || this.isMobileGpu ? 512 : w < 960 ? 1024 : 2048;
      if (this.sunLight.shadow.mapSize.x !== shRes || this.sunLight.shadow.mapSize.y !== shRes) {
        this.sunLight.shadow.mapSize.set(shRes, shRes);
        this.sunLight.shadow.map?.dispose();
        this.sunLight.shadow.map = null;
      }
    }

    // Lazily create environment reflection only when upgraded off low on mobile
    if (!this.envLoaded && !this.isSoftwareGl && !(this.isMobileGpu && q === 'low')) {
      const pmrem = new THREE.PMREMGenerator(this.renderer);
      this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      pmrem.dispose();
      this.envLoaded = true;
    } else if (this.envLoaded && this.isMobileGpu && q === 'low' && this.scene.environment) {
      this.scene.environment.dispose();
      this.scene.environment = null;
      this.envLoaded = false;
    }

    this.camera.aspect = w / h;
    // Always keep far plane safely beyond the 220m camera-centered sky dome and giant 5x sea horizons!
    this.camera.far = this.isMobileGpu && q === 'low' ? 620 : 780;
    this.camera.updateProjectionMatrix();

    this.rimLight.visible = q !== 'low';

    const drawCount = q === 'low' ? (this.isAndroid ? 42 : 60) : q === 'medium' ? 105 : this.pCountMax;
    this.weatherGeo.setDrawRange(0, Math.min(drawCount, this.pCountMax));
  }

  setGraphicsQuality(q: GraphicsQuality) {
    if (this.graphicsQuality === q) return;
    this.graphicsQuality = q;
    this.adaptiveDprScale = 1.0;
    this.fpsSampleSum = 0;
    this.fpsSampleCount = 0;
    this.applyRendererQuality();
    if (this.water && this.country && this.save) {
      const wasInside = this.houseSceneState === 'inside';
      const savedPosX = this.housePosX;
      const savedPosZ = this.housePosZ;
      const savedYaw = this.cameraYaw;
      const savedPitch = this.cameraPitch;
      this.loadLocation(this.water, this.country, this.save);
      if (wasInside && this.builtWorld) {
        this.houseSceneState = 'inside';
        this.positionHouseInteriorAtWorld();
        this.houseInterior.group.visible = true;
        this.builtWorld.root.visible = true;
        this.builtWorld.houseGroup.visible = false;
        this.housePosX = savedPosX;
        this.housePosZ = savedPosZ;
        this.cameraYaw = savedYaw;
        this.cameraPitch = savedPitch;
        this.syncRodAppearance();
        this.emitHud();
      }
    }
    const label = q === 'low' ? 'Низкое' : q === 'medium' ? 'Среднее' : 'Высокое';
    this.showNotice(`Качество графики: ${label}`, 2.0);
  }

  private showNotice(text: string, duration = 2.6) {
    this.noticeText = text;
    this.noticeTimer = duration;
    this.emitHud();
  }

  toggleCameraMode(): 'first_person' | 'third_person' {
    this.cameraMode = this.cameraMode === 'first_person' ? 'third_person' : 'first_person';
    if (this.cameraMode === 'first_person') {
      this.camera.fov = 68;
      this.cameraPitch = -0.14;
      this.showNotice('Вид от 1-го лица', 1.8);
    } else {
      this.camera.fov = 52;
      this.cameraPitch = 0.54;
      this.showNotice('Вид от 3-го лица', 1.8);
    }
    this.camera.updateProjectionMatrix();
    this.syncRodAppearance();
    return this.cameraMode;
  }

  getCameraMode(): 'first_person' | 'third_person' {
    return this.cameraMode;
  }

  private bindEvents() {
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    this.canvas.addEventListener('pointerdown', this.handlePointerDown);
    window.addEventListener('pointermove', this.handlePointerMove);
    window.addEventListener('pointerup', this.handlePointerUp);
    window.addEventListener('pointercancel', this.handlePointerUp);
    window.addEventListener('mousemove', this.handleMouseMove);
    document.addEventListener('pointerlockchange', this.handlePointerLockChange);
    document.addEventListener('visibilitychange', this.handleVisibilityChange);
    this.canvas.addEventListener('contextmenu', this.handleContextMenu);
    this.canvas.addEventListener('webglcontextlost', this.handleContextLost, false);
    this.canvas.addEventListener('webglcontextrestored', this.handleContextRestored, false);
  }

  private handleVisibilityChange = () => {
    this.appHidden = document.visibilityState === 'hidden';
    if (!this.appHidden) {
      this.lastTime = performance.now();
    }
  };

  private handleContextLost = (e: Event) => {
    e.preventDefault();
    this.appHidden = true;
  };

  private handleContextRestored = () => {
    this.appHidden = false;
    this.lastTime = performance.now();
    this.renderer.shadowMap.needsUpdate = true;
  };

  requestPointerLock() {
    if (this.paused || this.titleMode || this.destroyed) return;
    if (typeof window !== 'undefined' && 'ontouchstart' in window && navigator.maxTouchPoints > 0 && window.matchMedia?.('(pointer: coarse)').matches) {
      return;
    }
    if (document.pointerLockElement === this.canvas) return;
    try {
      const req = this.canvas.requestPointerLock as unknown as (() => Promise<void> | void) | undefined;
      if (typeof req === 'function') {
        const res = req.call(this.canvas);
        if (res && typeof res.catch === 'function') res.catch(() => {});
      }
    } catch {
      // Ignore browser/iframe restrictions on pointer lock
    }
  }

  private handlePointerLockChange = () => {
    this.isPointerLocked = document.pointerLockElement === this.canvas;
  };

  private handleMouseMove = (e: MouseEvent) => {
    if (this.paused || this.titleMode) return;
    if (document.pointerLockElement !== this.canvas) return;
    this.cameraYaw -= e.movementX * 0.0028;
    if (this.cameraMode === 'first_person') {
      this.cameraPitch = Math.max(-0.78, Math.min(0.62, this.cameraPitch - e.movementY * 0.0024));
    } else {
      this.cameraPitch = Math.max(0.24, Math.min(1.05, this.cameraPitch + e.movementY * 0.0022));
    }
  };

  private handleContextMenu = (e: MouseEvent) => e.preventDefault();

  private handleKeyDown = (e: KeyboardEvent) => {
    if (this.paused || this.titleMode) return;
    if (e.code === 'ArrowUp' || e.code === 'ArrowDown' || e.code === 'ArrowLeft' || e.code === 'ArrowRight') {
      e.preventDefault();
    }
    this.keys.add(e.code);

    const k = e.key.toLowerCase();
    if (this.houseSceneState === 'inside' && this.elevatorState === 'selecting') {
      const m = e.code.match(/^Digit([1-5])$/);
      if (m) {
        this.selectElevatorFloor(Number(m[1]));
        return;
      }
      if (e.code === 'Escape' || e.code === 'KeyE' || k === 'e' || k === 'у') {
        this.cancelElevator();
        return;
      }
    }
    if (e.code === 'Digit1') this.setToolMode('rod');
    else if (e.code === 'Digit2') this.setToolMode('axe');
    else if (e.code === 'Digit3') this.setToolMode('pickaxe');
    else if (e.code === 'KeyV' || k === 'v' || k === 'м') this.toggleCameraMode();
    else if (e.code === 'KeyB' || k === 'b' || k === 'и') this.toggleBoat();
    else if (e.code === 'KeyF' || k === 'f' || k === 'а') {
      if (this.toolMode === 'pickaxe' || this.nearSpot === 'rock') this.triggerMine();
      else this.triggerChop();
    }
    else if (e.code === 'KeyE' || k === 'e' || k === 'у') this.handleInteract();
    else if (e.code === 'KeyQ' || k === 'q' || k === 'й') {
      if (this.fishingPhase === 'fighting' && this.inBoat && this.boatPullDanger > 0.08) {
        this.cutLineEscape();
      } else {
        this.setRetrieveSpeed(this.retrieveSpeed - 2);
      }
    }
    else if (e.code === 'KeyR' || k === 'r' || k === 'к') this.setRetrieveSpeed(this.retrieveSpeed + 2);
  };

  private handleKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
  };

  private handlePointerDown = (e: PointerEvent) => {
    if (this.paused || this.titleMode) return;

    const isTouch = e.pointerType === 'touch';
    if (!isTouch) {
      if (document.pointerLockElement !== this.canvas) {
        this.requestPointerLock();
      }
      if (e.button === 2 || e.button === 1) return;

      // Always aim straight through the center crosshair when using Shift-Lock / mouse
      const aimed = this.isPointerLocked ? this.raycastWaterCenter() : this.raycastWater(e.clientX, e.clientY);
      if (aimed) {
        this.hasManualWaterAim = true;
        this.manualAimX = aimed.wx;
        this.manualAimY = aimed.wy;
      } else {
        this.hasManualWaterAim = false;
      }

      if (
        this.fishingPhase === 'waiting' ||
        this.fishingPhase === 'retrieving' ||
        this.fishingPhase === 'bite' ||
        this.fishingPhase === 'fighting' ||
        (this.fishingPhase === 'idle' && this.toolMode === 'rod')
      ) {
        this.lmbDown = true;
        this.camOrbitMoved = false;
        this.onFishingPress(true);
      } else if (this.fishingPhase === 'idle' && this.toolMode === 'axe') {
        this.triggerChop();
      } else if (this.fishingPhase === 'idle' && this.toolMode === 'pickaxe') {
        this.triggerMine();
      }
      return;
    }

    // Touch swipe-to-look ONLY (mobile): casting/chopping happens strictly via dedicated button
    this.camOrbitPointerId = e.pointerId;
    this.camOrbitLastX = e.clientX;
    this.camOrbitLastY = e.clientY;
    this.camOrbitStartX = e.clientX;
    this.camOrbitStartY = e.clientY;
    this.camOrbitMoved = false;
  };

  private handlePointerMove = (e: PointerEvent) => {
    if (e.pointerType !== 'touch') return;
    if (this.camOrbitPointerId !== e.pointerId) return;
    const dx = e.clientX - this.camOrbitLastX;
    const dy = e.clientY - this.camOrbitLastY;
    this.camOrbitLastX = e.clientX;
    this.camOrbitLastY = e.clientY;
    const totalMoved = Math.hypot(e.clientX - this.camOrbitStartX, e.clientY - this.camOrbitStartY);
    if (totalMoved > 2) {
      this.camOrbitMoved = true;
      this.cameraYaw -= dx * 0.0068;
      if (this.cameraMode === 'first_person') {
        this.cameraPitch = Math.max(-0.78, Math.min(0.62, this.cameraPitch - dy * 0.0054));
      } else {
        this.cameraPitch = Math.max(0.24, Math.min(1.05, this.cameraPitch + dy * 0.0046));
      }
    }
  };

  private handlePointerUp = (e: PointerEvent) => {
    if (this.camOrbitPointerId === e.pointerId) {
      this.camOrbitPointerId = null;
    }
    if (e.pointerType === 'touch' || e.button !== 0) return;
    if (this.lmbDown) {
      this.lmbDown = false;
      this.onFishingRelease();
    }
  };

  private raycastWaterCenter(): { wx: number; wy: number } | null {
    this.ndc.set(0, 0);
    this.raycaster.setFromCamera(this.ndc, this.camera);
    if (!this.raycaster.ray.intersectPlane(_waterPlane, _v3a)) return null;
    const wx = _v3a.x / WORLD_UNIT;
    const wy = _v3a.z / WORLD_UNIT;
    if (!isWaterTile(this.getTile(wx / TILE, wy / TILE))) return null;
    return { wx, wy };
  }

  private raycastWater(clientX: number, clientY: number): { wx: number; wy: number } | null {
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    this.ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.ndc, this.camera);
    if (!this.raycaster.ray.intersectPlane(_waterPlane, _v3a)) return null;
    const wx = _v3a.x / WORLD_UNIT;
    const wy = _v3a.z / WORLD_UNIT;
    if (!isWaterTile(this.getTile(wx / TILE, wy / TILE))) return null;
    return { wx, wy };
  }

  private handleInteract() {
    if (this.houseSceneState === 'inside') {
      if (this.elevatorState === 'selecting') {
        this.cancelElevator();
        return;
      }
      if (this.elevatorState !== 'idle') return;
      if (this.isSittingOnSofa) {
        this.isSittingOnSofa = false;
        this.showNotice('Вы встали с дивана', 1.4);
        this.emitHud();
        return;
      }
      if (this.nearHouseSpot === 'door') {
        this.exitHouse();
      } else if (this.nearHouseSpot === 'elevator') {
        this.callElevator();
      } else if (this.nearHouseSpot === 'chill_sofa') {
        this.toggleSitOnSofa();
      } else if (this.nearHouseSpot === 'fireplace') {
        this.toggleHouseFireplace();
      } else if (this.nearHouseSpot === 'aquarium') {
        this.feedAquarium();
      } else if (this.nearHouseSpot === 'vinyl') {
        this.toggleHouseVinyl();
      } else if (this.nearHouseSpot === 'clock') {
        const hrs = Math.floor((((this.timeOfDay % 1) + 1) % 1) * 24);
        const mins = Math.floor(((((this.timeOfDay % 1) + 1) % 1) * 24 - hrs) * 60);
        this.showNotice(`Часы: ${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')} · День ${this.day}`, 2.4);
      } else if (this.nearHouseSpot === 'bed') {
        if (this.save.house?.hasBed) this.startSleepInBed();
        else this.showNotice('Сначала смастерите кровать на верстаке!', 2.2);
      } else if (this.nearHouseSpot === 'forge_hammer') {
        this.triggerForgeHammer();
      } else if (this.nearHouseSpot === 'sonar_table') {
        this.triggerSonarPing();
      } else if (this.nearHouseSpot === 'fireworks') {
        this.triggerFireworks();
      } else if (this.nearHouseSpot === 'workbench' || this.nearHouseSpot === 'chest' || this.nearHouseSpot === 'station') {
        this.callbacks.onOpenHouse();
      } else {
        this.showNotice('Подойдите к лифту, камину, кровати, дивану или двери', 2.0);
      }
      return;
    }
    if (this.houseSceneState !== 'none') return;

    if (this.nearSpot === 'market') this.callbacks.onOpenMarket();
    else if (this.nearSpot === 'tackle') this.callbacks.onOpenTackle();
    else if (this.nearSpot === 'atlas') this.callbacks.onOpenAtlas();
    else if (this.nearSpot === 'house') {
      if ((this.save.house?.stage ?? 0) >= 1) this.enterHouse();
      else this.callbacks.onOpenHouse();
    } else if (this.nearSpot === 'worms') this.triggerWormDig();
    else if (this.nearSpot === 'boat') this.toggleBoat();
    else if (this.nearSpot === 'tree') this.triggerChop();
    else if (this.nearSpot === 'rock') this.triggerMine();
    else {
      this.showNotice('Подойдите ближе к дому, магазину, рынку или дереву', 2.0);
    }
  }

  private positionHouseInteriorAtWorld(floorOverride?: number) {
    const hx = this.world.houseZone.x * WORLD_UNIT;
    const hz = this.world.houseZone.y * WORLD_UNIT;
    const groundY = getWalkSurfaceY(this.world, this.world.houseZone.x, this.world.houseZone.y);
    const f = floorOverride ?? this.currentHouseFloor;
    const fy = groundY + 0.35 + (f - 1) * 3.1;
    this.houseInterior.origin.set(hx, fy, hz);
    this.houseInterior.group.position.set(hx, fy, hz);
  }

  enterHouse() {
    if (this.houseSceneState !== 'none') return;
    if ((this.save.house?.stage ?? 0) < 1) {
      this.callbacks.onOpenHouse();
      return;
    }
    this.resetFishing();
    this.inBoat = false;
    this.savedOutdoorYaw = this.cameraYaw;
    this.currentHouseFloor = 1;
    this.houseInterior.setActiveFloor(1);
    this.positionHouseInteriorAtWorld(1);
    this.houseSceneState = 'entering';
    this.houseAnimT = 0;
    this.syncHouseInteriorState();
    audio.playClick();
    this.emitHud();
  }

  callElevator() {
    if (this.houseSceneState !== 'inside' || this.elevatorState !== 'idle') return;
    const maxF = Math.max(1, Math.min(10, this.save.house?.floors ?? 1));
    if (maxF < 2) {
      this.showNotice('Сначала постройте 2-й этаж, чтобы запустить лифт!', 2.2);
      return;
    }
    this.isSittingOnSofa = false;
    this.elevatorStartFloor = this.elevatorCabinFloor;
    this.elevatorTargetFloor = this.currentHouseFloor;
    this.elevatorState = 'calling';
    this.elevatorTimer = 0;
    this.houseInterior.elevatorCallMat.emissive.setHex(0x64ff9e);
    audio.playClick();
    this.showNotice(
      this.elevatorCabinFloor === this.currentHouseFloor
        ? 'Лифт открывает двери…'
        : `Вызываем лифт (${this.elevatorCabinFloor} → ${this.currentHouseFloor})…`,
      1.8,
    );
    this.emitHud();
  }

  selectElevatorFloor(floor: number) {
    if (this.houseSceneState !== 'inside' || this.elevatorState !== 'selecting') return;
    const maxF = Math.max(1, Math.min(10, this.save.house?.floors ?? 1));
    const target = Math.max(1, Math.min(10, Math.floor(floor)));
    if (target > maxF) {
      this.showNotice(`Сначала постройте ${target}-й этаж!`, 2.0);
      return;
    }
    if (target === this.currentHouseFloor) {
      this.cancelElevator();
      return;
    }
    this.elevatorStartFloor = this.currentHouseFloor;
    this.elevatorTargetFloor = target;
    this.elevatorState = 'riding';
    this.elevatorTimer = 0;
    audio.playClick();
    const names = [
      '', 'Гостиная', 'Кухня', 'Мастерская', 'Баня и зал', 'Чилл-зона',
      'Трофейный зал', 'Кузня', 'Оранжерея', 'Морской музей', 'Крыша',
    ];
    this.showNotice(`Лифт едет: ${this.currentHouseFloor} → ${target} эт. (${names[target]})`, 2.0);
    this.emitHud();
  }

  triggerForgeHammer() {
    this.houseInterior.triggerForgeHammer();
    audio.playStoneHit(true);
    this.showNotice('Молот обрушился на раскалённый слиток!', 2.2);
  }

  triggerFireworks() {
    this.houseInterior.triggerFireworks();
    audio.playCatch('legendary');
    this.joy = Math.min(100, this.joy + 28);
    this.callbacks.onSurvivalSave(Math.round(this.hunger), Math.round(this.thirst), Math.round(this.energy), Math.round(this.joy));
    this.showNotice('Праздничный салют над крышей особняка!', 2.6);
    this.emitHud();
  }

  triggerSonarPing() {
    this.houseInterior.triggerSonarPing();
    audio.playClick();
    this.showNotice('Импульс гидролокатора отправлен! (+клёв)', 2.2);
    this.emitHud();
  }

  cancelElevator() {
    if (this.houseSceneState !== 'inside' || this.elevatorState !== 'selecting') return;
    this.elevatorTargetFloor = this.currentHouseFloor;
    this.elevatorState = 'exiting';
    this.elevatorTimer = 0;
    audio.playClick();
    this.emitHud();
  }

  climbHouseStairs(delta: 1 | -1) {
    // Route legacy call straight through elevator
    void delta;
    this.callElevator();
  }

  toggleSitOnSofa() {
    if (this.houseSceneState !== 'inside' || this.currentHouseFloor !== 5) return;
    this.isSittingOnSofa = !this.isSittingOnSofa;
    if (this.isSittingOnSofa) {
      this.housePosX = this.houseInterior.sofaPos.x;
      this.housePosZ = this.houseInterior.sofaPos.z - 0.12;
      this.cameraYaw = 0; // Look gently north through the panoramic glass windows!
      this.cameraPitch = 0.04;
      audio.playClick();
      this.showNotice('Отдых на диване — Радость и бодрость растут…', 2.4);
    } else {
      this.housePosZ = this.houseInterior.sofaPos.z - 0.95;
      this.showNotice('Вы встали с дивана', 1.4);
    }
    this.emitHud();
  }

  goToHouseFloor(floor: number) {
    if (this.elevatorState === 'selecting') {
      this.selectElevatorFloor(floor);
    } else if (this.elevatorState === 'idle') {
      this.callElevator();
    }
  }

  setHouseMood(mode: HouseMoodMode) {
    this.houseMood = mode;
    this.houseInterior.setMoodLight(mode);
    audio.playClick();
    const labels: Record<HouseMoodMode, string> = {
      warm: 'Свет: Уютный',
      day: 'Свет: Дневной',
      evening: 'Свет: Вечерний',
      party: 'Свет: Праздничный',
    };
    this.showNotice(labels[mode], 1.8);
    this.emitHud();
  }

  cycleHouseMood() {
    const order: HouseMoodMode[] = ['warm', 'day', 'evening', 'party'];
    this.setHouseMood(order[(order.indexOf(this.houseMood) + 1) % order.length]);
  }

  toggleHouseFireplace() {
    this.fireplaceLit = !this.fireplaceLit;
    this.houseInterior.setFireplaceLit(this.fireplaceLit);
    audio.playClick();
    this.showNotice(this.fireplaceLit ? 'Камин разгорелся — тепло!' : 'Камин погашен', 1.8);
    this.emitHud();
  }

  toggleHouseVinyl() {
    this.vinylPlaying = !this.vinylPlaying;
    audio.playClick();
    this.showNotice(this.vinylPlaying ? 'Пластинка крутится — уютный джаз!' : 'Проигрыватель остановлен', 2.0);
    this.emitHud();
  }

  feedAquarium() {
    this.aquariumFeedTimer = 8.0;
    this.joy = Math.min(100, this.joy + 14);
    this.callbacks.onSurvivalSave(Math.round(this.hunger), Math.round(this.thirst), Math.round(this.energy), Math.round(this.joy));
    audio.playCatch('common');
    this.showNotice('Рыбки в аквариуме накормлены! +14 Радость', 2.2);
    this.emitHud();
  }

  restoreSurvival(dHunger: number, dThirst: number, dEnergy: number, dHp = 0, dJoy = 0) {
    this.hunger = Math.max(0, Math.min(100, this.hunger + dHunger));
    this.thirst = Math.max(0, Math.min(100, this.thirst + dThirst));
    this.energy = Math.max(0, Math.min(100, this.energy + dEnergy));
    if (dJoy) this.joy = Math.max(0, Math.min(100, this.joy + dJoy));
    if (dHp) this.playerHp = Math.max(1, Math.min(100, this.playerHp + dHp));
    this.callbacks.onSurvivalSave(Math.round(this.hunger), Math.round(this.thirst), Math.round(this.energy), Math.round(this.joy));
    this.emitHud();
  }

  private initConsumePropRig() {
    const root = new THREE.Group();
    root.visible = false;
    root.position.set(0.08, -0.18, -0.62);

    const glassMat = new THREE.MeshStandardMaterial({
      color: 0xe6f7ff,
      roughness: 0.06,
      metalness: 0.12,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    });
    const ceramicMat = new THREE.MeshStandardMaterial({ color: 0xf7f2e8, roughness: 0.25, metalness: 0.04 });
    const metalMat = new THREE.MeshStandardMaterial({ color: 0xd9e0e6, roughness: 0.22, metalness: 0.9 });
    const handMat = new THREE.MeshStandardMaterial({ color: 0xe2b494, roughness: 0.72 });

    // Subtle forearm/hand silhouette gripping glass or utensil
    const makeHand = (x: number, y: number, z: number) => {
      const h = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 8), handMat);
      h.scale.set(1.15, 0.85, 0.9);
      h.position.set(x, y, z);
      return h;
    };

    // 1. Water glass (faceted clear glass + shrinking turquoise water cylinder)
    const waterG = new THREE.Group();
    const wGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.046, 0.15, 10, 1, true), glassMat);
    const wBase = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.046, 0.016, 10), glassMat);
    wBase.position.y = -0.067;
    const wRim = new THREE.Mesh(new THREE.TorusGeometry(0.056, 0.004, 6, 12), glassMat);
    wRim.rotation.x = Math.PI / 2;
    wRim.position.y = 0.075;
    const wLiqGeo = new THREE.CylinderGeometry(0.05, 0.042, 0.115, 10);
    wLiqGeo.translate(0, 0.0575, 0);
    const wLiq = new THREE.Mesh(wLiqGeo, new THREE.MeshBasicMaterial({ color: 0x54ccf7, transparent: true, opacity: 0.72 }));
    wLiq.position.y = -0.058;
    waterG.userData.liquid = wLiq;
    waterG.add(wLiq, wGlass, wBase, wRim, makeHand(0.058, -0.01, 0.02));

    // 2. Porcelain teacup + saucer + amber tea
    const teaG = new THREE.Group();
    const saucer = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.06, 0.014, 12), ceramicMat);
    saucer.position.y = -0.058;
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.038, 0.088, 12), ceramicMat);
    cup.position.y = -0.008;
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.007, 6, 10, Math.PI * 1.15), ceramicMat);
    handle.position.set(0.055, -0.006, 0);
    handle.rotation.z = -Math.PI * 0.58;
    const teaGeo = new THREE.CylinderGeometry(0.048, 0.038, 0.068, 10);
    teaGeo.translate(0, 0.034, 0);
    const teaLiq = new THREE.Mesh(teaGeo, new THREE.MeshBasicMaterial({ color: 0xb85b18 }));
    teaLiq.position.y = -0.038;
    teaG.userData.liquid = teaLiq;
    teaG.add(saucer, cup, handle, teaLiq, makeHand(0.085, -0.012, 0.02));

    // 3. Tall juice glass + lime slice + angled straw
    const juiceG = new THREE.Group();
    const jGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.042, 0.175, 10, 1, true), glassMat);
    const jGeo = new THREE.CylinderGeometry(0.047, 0.038, 0.14, 10);
    jGeo.translate(0, 0.07, 0);
    const jLiq = new THREE.Mesh(jGeo, new THREE.MeshBasicMaterial({ color: 0xff8c2b, transparent: true, opacity: 0.9 }));
    jLiq.position.y = -0.078;
    const lime = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.009, 10), new THREE.MeshBasicMaterial({ color: 0x73d943 }));
    lime.position.set(-0.048, 0.086, 0.01);
    lime.rotation.z = Math.PI / 2.6;
    const straw = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.23, 6), new THREE.MeshBasicMaterial({ color: 0xff4d6d }));
    straw.position.set(-0.015, 0.04, 0);
    straw.rotation.z = 0.22;
    juiceG.userData.liquid = jLiq;
    juiceG.add(jLiq, jGlass, lime, straw, makeHand(0.056, -0.015, 0.02));

    // 4. Ceramic plate with seared fish fillet + lemon + moving metallic fork
    const fishG = new THREE.Group();
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.105, 0.022, 16), ceramicMat);
    plate.position.set(-0.06, -0.08, 0);
    const fishFood = new THREE.Group();
    const fillet = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 8), new THREE.MeshStandardMaterial({ color: 0xd98a3b, roughness: 0.55 }));
    fillet.scale.set(1.4, 0.36, 0.78);
    fillet.position.set(-0.06, -0.052, 0);
    const herb = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 6), new THREE.MeshBasicMaterial({ color: 0x4bbf58 }));
    herb.position.set(-0.04, -0.032, 0.018);
    const lemon = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.01, 8), new THREE.MeshBasicMaterial({ color: 0xffe44d }));
    lemon.position.set(-0.125, -0.058, 0.025);
    fishFood.add(fillet, herb, lemon);
    const forkGroup = new THREE.Group();
    const forkStem = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.008, 0.16), metalMat);
    const forkHead = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.006, 0.035), metalMat);
    forkHead.position.z = -0.085;
    const bitePiece = new THREE.Mesh(new THREE.SphereGeometry(0.016, 6, 6), new THREE.MeshStandardMaterial({ color: 0xe39b48, roughness: 0.55 }));
    bitePiece.position.set(0, 0.008, -0.09);
    forkGroup.add(forkStem, forkHead, bitePiece, makeHand(0.015, 0.0, 0.075));
    forkGroup.position.set(0.02, -0.01, 0.04);
    fishG.userData.food = fishFood;
    fishG.userData.utensil = forkGroup;
    fishG.add(plate, fishFood, forkGroup);

    // 5. Steaming soup bowl + golden broth + moving spoon
    const soupG = new THREE.Group();
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.068, 0.085, 14), ceramicMat);
    bowl.position.set(-0.05, -0.065, 0);
    const brothGeo = new THREE.CylinderGeometry(0.102, 0.098, 0.012, 12);
    const broth = new THREE.Mesh(brothGeo, new THREE.MeshBasicMaterial({ color: 0xe8a738 }));
    broth.position.set(-0.05, -0.032, 0);
    const spoonGroup = new THREE.Group();
    const spStem = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.007, 0.16), metalMat);
    const spCup = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 6), metalMat);
    spCup.scale.set(0.95, 0.42, 1.3);
    spCup.position.z = -0.085;
    const spBroth = new THREE.Mesh(new THREE.SphereGeometry(0.014, 6, 6), new THREE.MeshBasicMaterial({ color: 0xf2b949 }));
    spBroth.scale.set(0.9, 0.38, 1.15);
    spBroth.position.set(0, 0.006, -0.085);
    spoonGroup.add(spStem, spCup, spBroth, makeHand(0.015, 0.0, 0.075));
    spoonGroup.position.set(0.025, -0.005, 0.04);
    soupG.userData.liquid = broth;
    soupG.userData.utensil = spoonGroup;
    soupG.add(bowl, broth, spoonGroup);

    root.add(waterG, teaG, juiceG, fishG, soupG);
    this.camera.add(root);
    this.consumeGroup = root;
    this.consumeVariants = { water: waterG, tea: teaG, juice: juiceG, eat_fish: fishG, eat_soup: soupG };
  }

  startConsumeAnimation(
    kind: 'water' | 'tea' | 'juice' | 'eat_fish' | 'eat_soup',
    label: string,
    restore: { hunger?: number; thirst?: number; energy?: number; hp?: number; joy?: number },
  ) {
    if (this.houseSceneState !== 'inside') {
      // Fallback outdoors: apply immediately
      this.restoreSurvival(restore.hunger || 0, restore.thirst || 0, restore.energy || 0, restore.hp || 0, restore.joy || 0);
      this.showNotice(label, 2.0);
      return;
    }
    this.isSittingOnSofa = false;
    this.consumeAnim = {
      kind,
      label,
      timer: 0,
      duration: 2.95,
      sip1Played: false,
      sip2Played: false,
      savedPitch: this.cameraPitch,
      restore: {
        hunger: restore.hunger || 0,
        thirst: restore.thirst || 0,
        energy: restore.energy || 0,
        hp: restore.hp || 0,
        joy: restore.joy || 0,
      },
    };
    if (this.consumeGroup && this.consumeVariants) {
      this.consumeGroup.visible = true;
      for (const k of Object.keys(this.consumeVariants) as (keyof typeof this.consumeVariants)[]) {
        this.consumeVariants[k].visible = k === kind;
      }
      const v = this.consumeVariants[kind];
      if (v.userData.liquid) v.userData.liquid.scale.y = 1;
      if (v.userData.food) v.userData.food.scale.setScalar(1);
    }
    audio.playClick();
    this.showNotice(label, 2.4);
  }

  setVirtualSprint(active: boolean) {
    this.virtualSprint = active;
  }

  exitHouse() {
    if (this.houseSceneState !== 'inside') return;
    this.houseSceneState = 'exiting';
    this.houseAnimT = 0;
    audio.playClick();
    this.emitHud();
  }

  startSleepInBed() {
    if (this.houseSceneState === 'none') {
      if ((this.save.house?.stage ?? 0) >= 2 && this.save.house?.hasBed) {
        this.resetFishing();
        this.inBoat = false;
        this.syncHouseInteriorState();
        this.currentHouseFloor = 1;
        this.houseInterior.setActiveFloor(1);
        this.positionHouseInteriorAtWorld(1);
        this.houseInterior.group.visible = true;
        if (this.builtWorld) {
          this.builtWorld.root.visible = true;
          this.builtWorld.houseGroup.visible = false;
        }
        this.housePosX = -2.8;
        this.housePosZ = -2.8;
        this.cameraYaw = Math.PI * 0.35;
        this.houseSceneState = 'sleeping';
        this.houseAnimT = 0;
        this.syncRodAppearance();
        this.emitHud();
      }
      return;
    }
    if (this.houseSceneState !== 'inside' || !this.save.house?.hasBed) return;
    this.houseSceneState = 'sleeping';
    this.houseAnimT = 0;
    this.emitHud();
  }

  private syncHouseInteriorState() {
    const trophyColors = Object.entries(this.save.codex || {})
      .sort((a, b) => b[1].bestWeightKg - a[1].bestWeightKg)
      .slice(0, 4)
      .map(([spId]) => FISH_BY_ID[spId]?.primaryColor || '#6ea8d6');
    this.houseInterior.syncHouseState(this.save.house, trophyColors, this.isNightDangerTime());
  }

  private setFade(alpha: number, caption = '') {
    const clamped = Math.max(0, Math.min(1, alpha));
    if (Math.abs(clamped - this.houseSavedFade) > 0.008 || (clamped === 0 && this.houseSavedFade !== 0) || caption) {
      this.houseSavedFade = clamped;
      this.callbacks.onTransitionFade(clamped, caption);
    }
  }

  loadLocation(water: WaterBody, country: Country, save: SaveData) {
    this.water = water;
    this.country = country;
    this.save = save;
    this.day = save.day || 1;
    this.timeOfDay = save.timeOfDay ?? 0.34;
    this.hunger = typeof save.hunger === 'number' ? save.hunger : 100;
    this.thirst = typeof save.thirst === 'number' ? save.thirst : 100;
    this.energy = typeof save.energy === 'number' ? save.energy : 100;
    this.joy = typeof save.joy === 'number' ? save.joy : 90;
    this.isSittingOnSofa = false;
    this.hasManualWaterAim = false;
    this.season = save.season || 'summer';
    this.weather =
      this.season === 'winter'
        ? 'snow'
        : this.season === 'spring'
          ? 'mist'
          : water.weatherBias || country.defaultWeather || 'clear';

    if (this.builtWorld) {
      this.scene.remove(this.builtWorld.root);
      this.builtWorld.dispose();
      this.builtWorld = null;
    }
    this.clearDynamicEntities();
    this.clearIceHoles();

    this.world = generateTopDownWorld(water);
    this.builtWorld = buildWorld3D(
      this.world,
      this.country,
      this.water,
      this.maxAnisotropy,
      this.isSoftwareGl,
      save.house,
      this.graphicsQuality,
      this.season,
    );
    this.scene.add(this.builtWorld.root);
    this.lastHouseStage = save.house?.stage ?? 0;

    this.px = this.world.spawnX;
    this.py = this.world.spawnY;
    this.vx = 0;
    this.vy = 0;
    this.boatX = this.world.boatDockX;
    this.boatY = this.world.boatDockY;
    this.boatVx = 0;
    this.boatVy = 0;
    this.inBoat = false;
    this.resetFishing();
    this.floatDepthM = Math.min(water.depthMeters, Math.max(0.6, water.depthMeters * 0.35));

    // Face out toward the water center cleanly
    const toWaterX = this.world.waterCenterX - this.px;
    const toWaterZ = this.world.waterCenterY - this.py;
    this.playerYaw = Math.atan2(toWaterX, toWaterZ);
    this.boatYaw = this.playerYaw;
    this.cameraYaw = Math.atan2(-toWaterX, -toWaterZ);
    this.cameraPitch = this.cameraMode === 'first_person' ? -0.14 : 0.54;

    this.syncBoatAppearance();
    this.syncRodAppearance();
    this.applyWeatherStyle();
    this.updateHouseVisuals();
    this.updateAtmosphere();
    this.updateTransforms(0);
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }
    this.emitHud();
  }

  private clearDynamicEntities() {
    for (const r of this.ripples) this.scene.remove(r.mesh);
    this.ripples = [];
    for (const d of this.drops) this.scene.remove(d.mesh);
    this.drops = [];
    for (const b of this.beasts) this.scene.remove(b.mesh);
    this.beasts = [];
    this.shakingTrees.clear();
    this.seaDevilMesh.visible = false;
    this.seaDevilActive = false;
    this.seaDevilDevourActive = false;
    this.seaDevilDevourTimer = 0;
    this.seaDevilDevourBiteFired = false;
    this.jumpFish = null;
    this.jumpFishMesh.visible = false;
  }

  syncSave(save: SaveData) {
    this.save = save;
    this.syncBoatAppearance();
    this.syncRodAppearance();
    this.updateHouseVisuals();
    this.emitHud();
  }

  private syncBoatAppearance() {
    const has = this.hasBoat();
    this.boatRig.group.visible = has && this.season !== 'winter';
    if (has) this.boatRig.applySpec(this.getBoat());
  }

  private syncRodAppearance() {
    const rod = this.getRod();
    const inside = this.houseSceneState !== 'none' && this.houseSceneState !== 'entering' && this.houseSceneState !== 'exiting';
    const isFp = this.cameraMode === 'first_person' && !this.titleMode;
    this.playerRig.group.visible = !isFp && !inside;
    this.fpRig.group.visible = isFp && !inside;

    this.playerRig.updateRodColor(rod.color);
    this.fpRig.updateRodColor(rod.color);
    const axe = this.getAxe();
    this.playerRig.updateAxeAppearance(axe.color, axe.handleColor);
    this.fpRig.updateAxeAppearance(axe.color, axe.handleColor);
    const pick = this.getPickaxe();
    this.playerRig.updatePickaxeAppearance(pick.color, pick.handleColor);
    this.fpRig.updatePickaxeAppearance(pick.color, pick.handleColor);

    const showAxe = this.toolMode === 'axe' && !this.inBoat && !inside;
    const showPick = this.toolMode === 'pickaxe' && !this.inBoat && !inside;
    const showRod = this.toolMode === 'rod' && this.hasEquippedRod() && !inside;
    this.playerRig.rodGroup.visible = showRod;
    this.playerRig.axeGroup.visible = showAxe;
    this.playerRig.pickaxeGroup.visible = showPick;
    this.fpRig.rodGroup.visible = showRod;
    this.fpRig.axeGroup.visible = showAxe;
    this.fpRig.pickaxeGroup.visible = showPick;
    this.syncLureAppearance();
    if (this.save?.house) {
      this.syncHouseInteriorState();
    }
  }

  private syncLureAppearance() {
    const rod = this.getRod();
    const bait = this.getActiveBait();
    const lureKind =
      rod.kind === 'spinning'
        ? bait?.kind === 'wobbler' || bait?.kind === 'spinner' || bait?.kind === 'spoon'
          ? bait.kind
          : 'spoon'
        : 'bait';
    const color = rod.kind === 'spinning' ? bait?.color || '#d4b257' : bait?.color || '#e6453a';
    const key = `${lureKind}|${color}`;
    if (key === this.lastLureKey) return;
    this.lastLureKey = key;
    this.lureRig.updateKind(lureKind, color);
  }

  private updateHouseVisuals() {
    if (!this.builtWorld) return;
    const st = this.save?.house?.stage ?? 0;
    const floors = Math.max(1, Math.min(10, this.save?.house?.floors ?? 1));
    const floorH = 2.55;
    this.builtWorld.houseStage0.visible = st === 0;
    this.builtWorld.houseStage1.visible = st === 1;
    this.builtWorld.houseStage2.visible = st === 2;
    for (let i = 0; i < this.builtWorld.houseExtraFloors.length; i++) {
      this.builtWorld.houseExtraFloors[i].visible = st === 2 && floors >= i + 2;
    }
    this.builtWorld.houseBalcony.visible = st === 2 && floors >= 5;
    this.builtWorld.houseBalcony.position.y = 3.55 + Math.max(3, floors - 2) * floorH;
    this.builtWorld.houseRoofGroup.position.y = 3.55 + (floors - 1) * floorH;
    this.builtWorld.chimneyPos.y = this.builtWorld.houseGroup.position.y + 6.7 + (floors - 1) * floorH;
    for (const puff of this.builtWorld.smokePuffs) {
      puff.visible = st === 2;
    }
    // Keep solid exterior house collider synced as the 2x mansion is constructed!
    this.builtWorld.houseCollider.r = st === 0 ? 32 : 76;
    this.houseInterior.syncStairs(floors);
    if (st !== this.lastHouseStage || floors !== this.lastBuiltFloors) {
      this.lastHouseStage = st;
      this.lastBuiltFloors = floors;
      this.builtWorld.houseGroup.remove(this.builtWorld.houseLabel);
      const oldMat = this.builtWorld.houseLabel.material as THREE.SpriteMaterial;
      oldMat.map?.dispose();
      oldMat.dispose();
      const text =
        st === 0
          ? 'СТРОЙКА ДОМА'
          : st === 1
            ? 'ДОСТРОИТЬ ДОМ'
            : floors > 1
              ? `МОЙ ДОМ (${floors} эт.)`
              : 'МОЙ ДОМ';
      this.builtWorld.houseLabel = createWorldLabelSprite(text, '#f5d27a');
      this.builtWorld.houseLabel.position.set(0, 7.1 + (floors - 1) * floorH, 0);
      this.builtWorld.houseLabel.scale.set(4.8, 1.15, 1);
      this.builtWorld.houseGroup.add(this.builtWorld.houseLabel);
    }
  }

  setTitleMode(active: boolean) {
    this.titleMode = active;
    this.syncRodAppearance();
  }

  setPaused(paused: boolean) {
    this.paused = paused;
    if (paused) {
      this.lmbDown = false;
      this.keys.clear();
      this.virtualInput = { left: false, right: false, up: false, down: false, action: false };
      this.virtualVecX = 0;
      this.virtualVecY = 0;
      this.vx = 0;
      this.vy = 0;
      if (document.pointerLockElement === this.canvas) {
        try {
          document.exitPointerLock?.();
        } catch {
          // ignore
        }
      }
    }
  }

  setWeather(weather: WeatherKind) {
    this.weather = weather;
    this.applyWeatherStyle();
    this.emitHud();
  }

  private applyWeatherStyle() {
    const active = this.weather !== 'clear';
    this.weatherPoints.visible = active || this.isNightDangerTime();
    if (this.weather === 'rain') {
      this.weatherMat.color.setHex(0xb8dcff);
      this.weatherMat.size = 0.2;
      this.weatherMat.opacity = 0.72;
    } else if (this.weather === 'storm') {
      this.weatherMat.color.setHex(0x9bc7f0);
      this.weatherMat.size = 0.28;
      this.weatherMat.opacity = 0.88;
    } else if (this.weather === 'snow') {
      this.weatherMat.color.setHex(0xffffff);
      this.weatherMat.size = 0.28;
      this.weatherMat.opacity = 0.85;
    } else if (this.weather === 'petals') {
      this.weatherMat.color.setHex(0xffc4da);
      this.weatherMat.size = 0.3;
      this.weatherMat.opacity = 0.9;
    } else if (this.weather === 'mist') {
      this.weatherMat.color.setHex(0xd6e6f0);
      this.weatherMat.size = 0.45;
      this.weatherMat.opacity = 0.28;
    } else {
      this.weatherMat.color.setHex(0xffe67a);
      this.weatherMat.size = 0.26;
      this.weatherMat.opacity = 0.88;
    }
  }

  setTimeOfDay(tod: number) {
    this.timeOfDay = ((tod % 1) + 1) % 1;
    this.callbacks.onTimeSave(this.day, this.timeOfDay);
    this.applyWeatherStyle();
    this.updateAtmosphere();
    this.emitHud();
  }

  setRetrieveSpeed(speed: number) {
    this.retrieveSpeed = Math.max(1, Math.min(30, Math.round(speed)));
    this.emitHud();
  }

  setFloatDepth(depthM: number) {
    const maxD = Math.max(1.5, this.water?.depthMeters || 6);
    this.floatDepthM = Math.max(0.3, Math.min(maxD, Number(depthM.toFixed(1))));
    this.emitHud();
  }

  setToolMode(mode: 'rod' | 'axe' | 'pickaxe' | 'auger') {
    if (this.fishingPhase !== 'idle' || this.toolMode === mode || this.drowningActive) return;
    if (mode === 'auger' && !this.hasEquippedAuger()) {
      this.showNotice('Купите ледобур в магазине снастей!', 2.6);
      return;
    }
    this.toolMode = mode;
    this.isDrilling = false;
    this.drillTimer = 0;
    audio.playClick();
    this.syncRodAppearance();
    this.showNotice(
      mode === 'axe'
        ? 'Топор в руках'
        : mode === 'pickaxe'
          ? 'Кирка в руках — рубите гигантские скалы!'
          : mode === 'auger'
            ? 'Ледобур в руках — выходите на лёд!'
            : 'Удочка в руках',
      1.9,
    );
    this.emitHud();
  }

  private clearIceHoles() {
    for (const h of this.iceHoles) {
      this.scene.remove(h.mesh);
    }
    this.iceHoles = [];
    this.isDrilling = false;
    this.drillTimer = 0;
  }

  private findNearestIceHole(wx: number, wy: number, maxDist = 42) {
    let best: (typeof this.iceHoles)[number] | null = null;
    let bestD = maxDist;
    for (const h of this.iceHoles) {
      const d = Math.hypot(wx - h.x, wy - h.y);
      if (d < bestD) {
        bestD = d;
        best = h;
      }
    }
    return best;
  }

  private hasEquippedAuger(): boolean {
    const id = this.save?.equippedAugerId;
    return Boolean(id && AUGER_BY_ID[id] && this.save?.ownedAugerIds?.includes(id));
  }

  private getAuger(): IceAugerSpec | null {
    const id = this.save?.equippedAugerId;
    if (id && AUGER_BY_ID[id] && this.save?.ownedAugerIds?.includes(id)) return AUGER_BY_ID[id];
    return null;
  }

  setSeason(next: Season) {
    if (this.season === next) return;
    this.season = next;
    if (this.save) this.save.season = next;
    if (next === 'winter' && this.inBoat) {
      const land = this.findNearestLand(this.boatX, this.boatY);
      this.inBoat = false;
      if (land) {
        this.px = land.x;
        this.py = land.y;
      }
    }
    if (this.water && this.country && this.save) {
      const savedPx = this.px;
      const savedPy = this.py;
      const savedYaw = this.cameraYaw;
      this.resetFishing();
      this.loadLocation(this.water, this.country, this.save);
      if (this.canStandAt(savedPx, savedPy)) {
        this.px = savedPx;
        this.py = savedPy;
      }
      this.cameraYaw = savedYaw;
    }
    const labels: Record<Season, string> = {
      spring: 'Весна! Снег тает, кругом лужи',
      summer: 'Лето — тёплая пора рыбалки',
      autumn: 'Осень — золотая пора трофеев',
      winter: 'Зима! Вода замёрзла — ходите по льду и бурите лунки!',
    };
    this.showNotice(labels[next], 3.2);
    this.emitHud();
  }

  cycleSeason(): Season {
    const order: Season[] = ['spring', 'summer', 'autumn', 'winter'];
    const idx = order.indexOf(this.season);
    const next = order[(idx + 1) % order.length];
    this.setSeason(next);
    return next;
  }

  drillHoleNow() {
    if (this.paused || this.titleMode || this.houseSceneState !== 'none') return;
    if (this.season !== 'winter') {
      this.showNotice('Бурить лунку можно только зимой на льду!', 2.4);
      return;
    }
    const auger = this.getAuger();
    if (!auger) {
      this.showNotice('Сначала купите ледобур в магазине!', 2.6);
      return;
    }
    if (!isWaterTile(this.getTile(this.px / TILE, this.py / TILE))) {
      this.showNotice('Выйдите на замёрзший лёд, чтобы пробурить лунку!', 2.4);
      return;
    }
    if (this.findNearestIceHole(this.px, this.py, 24)) {
      this.showNotice('Здесь уже есть готовая лунка — берите удочку!', 2.0);
      return;
    }
    if (this.isDrilling) return;
    this.isDrilling = true;
    this.drillTimer = 0;
    this.drillDuration = auger.drillSec;
    this.drillSoundTimer = 0;
    this.toolMode = 'auger';
    this.syncRodAppearance();
    audio.playIceDrill();
    this.emitHud();
  }

  private spawnIceHoleMesh(wx: number, wy: number, radius: number): THREE.Group {
    const g = new THREE.Group();
    const holeGeo = new THREE.CircleGeometry(radius, 18);
    holeGeo.rotateX(-Math.PI / 2);
    const holeMat = new THREE.MeshBasicMaterial({ color: 0x062038 });
    const hole = new THREE.Mesh(holeGeo, holeMat);
    hole.position.y = 0.08;
    g.add(hole);

    const rimGeo = new THREE.RingGeometry(radius * 0.96, radius * 1.48, 18);
    rimGeo.rotateX(-Math.PI / 2);
    const rimMat = new THREE.MeshBasicMaterial({ color: 0xf1f5f9, transparent: true, opacity: 0.92 });
    const rim = new THREE.Mesh(rimGeo, rimMat);
    rim.position.y = 0.09;
    g.add(rim);

    g.position.set(wx * WORLD_UNIT, 0, wy * WORLD_UNIT);
    return g;
  }

  sleepAtHouse() {
    this.day += 1;
    this.timeOfDay = 0.27;
    for (const b of this.beasts) this.scene.remove(b.mesh);
    this.beasts = [];
    this.playerHp = 100;
    this.regrowStumps();
    this.resetFishing();
    this.callbacks.onTimeSave(this.day, this.timeOfDay);
    audio.playCatch('uncommon');
    this.updateAtmosphere();
    this.showNotice(`Утро дня ${this.day} — вы выспались!`, 3.2);
  }

  private regrowStumps() {
    if (!this.builtWorld || !this.builtWorld.treeTrunkMesh || !this.builtWorld.treeCanopyMesh || !this.builtWorld.treeStumpMesh) return;
    const style = this.country.treeStyle;
    let dirty = false;
    for (const rec of this.builtWorld.treeRecords) {
      if (!rec.chopped) continue;
      rec.chopped = false;
      rec.prop.stump = false;
      rec.hp = rec.maxHp;
      rec.prop.chopsLeft = rec.maxHp;
      rec.prop.solid = true;
      const tHalfH = style === 'bamboo' ? 1.9 : style === 'cactus' ? 1.4 : style === 'baobab' ? 1.55 : 1.15;
      _dummy.position.set(rec.x, rec.y + tHalfH * rec.baseScale - 0.12, rec.z);
      _dummy.rotation.set(0, rec.rotY, 0);
      _dummy.scale.setScalar(rec.baseScale);
      _dummy.updateMatrix();
      this.builtWorld.treeTrunkMesh.setMatrixAt(rec.trunkIndex, _dummy.matrix);

      const cY = style === 'pine' ? 3.15 : style === 'cypress' ? 2.8 : style === 'palm' ? 2.45 : style === 'bamboo' ? 3.5 : style === 'cactus' ? 1.75 : 2.95;
      _dummy.position.set(rec.x, rec.y + cY * rec.baseScale, rec.z);
      _dummy.rotation.set(0, rec.rotY, 0);
      _dummy.scale.setScalar(rec.baseScale);
      _dummy.updateMatrix();
      this.builtWorld.treeCanopyMesh.setMatrixAt(rec.canopyIndex, _dummy.matrix);

      _dummy.position.set(rec.x, -100, rec.z);
      _dummy.scale.set(0.001, 0.001, 0.001);
      _dummy.updateMatrix();
      this.builtWorld.treeStumpMesh.setMatrixAt(rec.stumpIndex, _dummy.matrix);
      dirty = true;
    }
    if (dirty) {
      this.builtWorld.treeTrunkMesh.instanceMatrix.needsUpdate = true;
      this.builtWorld.treeCanopyMesh.instanceMatrix.needsUpdate = true;
      this.builtWorld.treeStumpMesh.instanceMatrix.needsUpdate = true;
    }
  }

  triggerChop(explicitTree?: WorldProp) {
    if (this.inBoat || this.fishingPhase !== 'idle' || this.paused || this.titleMode || !this.builtWorld) return;
    if (this.axeCooldownTimer > 0) return;
    let targetRec: TreeInstanceRecord | null = null;
    let bestD = 58;
    for (const rec of this.builtWorld.treeRecords) {
      if (rec.chopped) continue;
      if (explicitTree && rec.prop === explicitTree) {
        targetRec = rec;
        break;
      }
      const d = Math.hypot(rec.prop.x - this.px, rec.prop.y - this.py);
      if (d < bestD) {
        bestD = d;
        targetRec = rec;
      }
    }
    if (!targetRec) {
      this.showNotice('Подойдите ближе к дереву', 1.8);
      return;
    }

    const axe = this.getAxe();
    const dx = targetRec.prop.x - this.px;
    const dy = targetRec.prop.y - this.py;
    this.playerYaw = Math.atan2(dx, dy);
    this.axeCooldownTimer = axe.cooldownSec;
    this.chopAnimTimer = Math.min(0.28, axe.cooldownSec * 0.72);
    this.energy = Math.max(0, this.energy - 1.2);
    this.thirst = Math.max(0, this.thirst - 0.15);
    this.shakingTrees.set(targetRec, 0.22);

    targetRec.hp = Math.max(0, targetRec.hp - axe.damage);
    targetRec.prop.chopsLeft = Math.max(0, Math.ceil(targetRec.hp / Math.max(1, axe.damage)));
    audio.playDig();
    this.spawnDrops(targetRec.x, targetRec.y + (targetRec.isBig ? 1.5 : 1.1), targetRec.z, targetRec.isBig ? 9 : 6, this.chipMat);

    if (targetRec.hp <= 0) {
      targetRec.chopped = true;
      targetRec.prop.stump = true;
      targetRec.prop.solid = false;
      if (this.builtWorld.treeTrunkMesh && this.builtWorld.treeCanopyMesh && this.builtWorld.treeStumpMesh) {
        _dummy.position.set(targetRec.x, -100, targetRec.z);
        _dummy.scale.set(0.001, 0.001, 0.001);
        _dummy.updateMatrix();
        this.builtWorld.treeTrunkMesh.setMatrixAt(targetRec.trunkIndex, _dummy.matrix);
        this.builtWorld.treeCanopyMesh.setMatrixAt(targetRec.canopyIndex, _dummy.matrix);

        _dummy.position.set(targetRec.x, targetRec.y + 0.22, targetRec.z);
        _dummy.rotation.set(0, targetRec.rotY, 0);
        _dummy.scale.setScalar(targetRec.baseScale);
        _dummy.updateMatrix();
        this.builtWorld.treeStumpMesh.setMatrixAt(targetRec.stumpIndex, _dummy.matrix);

        this.builtWorld.treeTrunkMesh.instanceMatrix.needsUpdate = true;
        this.builtWorld.treeCanopyMesh.instanceMatrix.needsUpdate = true;
        this.builtWorld.treeStumpMesh.instanceMatrix.needsUpdate = true;
      }
      const gain = targetRec.isBig
        ? 10 + Math.floor(Math.random() * 5)
        : 3 + Math.floor(Math.random() * 2);
      this.spawnDrops(targetRec.x, targetRec.y + (targetRec.isBig ? 1.7 : 1.2), targetRec.z, targetRec.isBig ? 22 : 12, this.chipMat);
      this.callbacks.onChopWood(gain);
      this.showNotice(
        targetRec.isBig ? `Большое дерево! +${gain} брёвен` : `+${gain} брёвен`,
        2.2,
      );
    } else {
      this.showNotice(
        `${targetRec.isBig ? 'Большое дерево' : 'Дерево'}: ${Math.round(targetRec.hp)}/${targetRec.maxHp} HP (−${axe.damage})`,
        1.1,
      );
    }
  }

  private getPickaxe(): PickaxeSpec {
    const id = this.save?.equippedPickaxeId || 'pick_iron';
    return PICKAXE_BY_ID[id] || PICKAXE_BY_ID['pick_iron'];
  }

  triggerMine() {
    if (this.inBoat || this.fishingPhase !== 'idle' || this.paused || this.titleMode || this.drowningActive || !this.builtWorld) return;
    if (this.pickaxeCooldownTimer > 0) return;
    let target: BigRockRecord | null = null;
    let bestD = 78;
    for (const r of this.builtWorld.bigRockRecords) {
      if (r.broken) continue;
      const d = Math.hypot(r.x - this.px, r.y - this.py);
      if (d < bestD) {
        bestD = d;
        target = r;
      }
    }
    if (!target) {
      this.showNotice('Подойдите ближе к гигантской скале с кристаллами', 2.0);
      return;
    }
    const pick = this.getPickaxe();
    this.playerYaw = Math.atan2(target.x - this.px, target.y - this.py);
    this.pickaxeCooldownTimer = pick.cooldownSec;
    this.mineAnimTimer = Math.min(0.28, pick.cooldownSec * 0.72);
    this.energy = Math.max(0, this.energy - 1.8);
    this.thirst = Math.max(0, this.thirst - 0.25);
    this.shakingRocks.set(target, 0.24);

    target.hp = Math.max(0, target.hp - pick.damage);
    const hpRatio = Math.max(0.32, target.hp / Math.max(1, target.maxHp));
    target.mesh.scale.setScalar(target.baseScale * (0.62 + hpRatio * 0.38));

    const chipDrops = target.tier === 'crystal' ? 11 : 8;
    this.spawnDrops(target.wx, target.wy + 1.4, target.wz, chipDrops, this.chipMat);

    if (target.hp <= 0) {
      target.broken = true;
      target.mesh.visible = false;
      audio.playStoneHit(true);
      this.spawnDrops(target.wx, target.wy + 1.8, target.wz, 22, this.splashMat);

      const y = pick.stoneYield;
      const drops: Partial<Record<StoneKind, number>> = {
        granite: (target.tier === 'granite' ? 4 : 2) * y,
      };
      if (target.tier === 'basalt' || target.tier === 'crystal') {
        drops.basalt = (target.tier === 'crystal' ? 3 : 2) * y;
      } else if (Math.random() < 0.65) {
        drops.basalt = Math.max(1, Math.floor(y * 0.8));
      }
      if (target.tier === 'crystal') {
        drops.quartz = 2 * y;
        drops.amber = Math.max(1, Math.floor(y * 0.9));
        drops.crystal = Math.max(1, Math.ceil(y * 0.6));
      } else if (target.tier === 'basalt') {
        if (Math.random() < 0.75) drops.quartz = Math.max(1, Math.floor(y * 0.8));
        if (Math.random() < 0.42) drops.amber = 1;
      } else if (Math.random() < 0.38) {
        drops.quartz = 1;
      }

      const summary = Object.entries(drops)
        .filter(([, n]) => (n || 0) > 0)
        .map(([k, n]) => {
          const nm =
            k === 'granite'
              ? 'гранит'
              : k === 'basalt'
                ? 'базальт'
                : k === 'quartz'
                  ? 'кварц'
                  : k === 'amber'
                    ? 'янтарь'
                    : 'кристалл';
          return `+${n} ${nm}`;
        })
        .join(', ');
      this.callbacks.onStoneMined(drops);
      this.showNotice(`Скала расколота! ${summary}`, 3.0);
    } else {
      audio.playStoneHit(false);
      const tName = target.tier === 'crystal' ? 'Кристальная скала' : target.tier === 'basalt' ? 'Базальтовая глыба' : 'Гранитная скала';
      this.showNotice(`${tName}: ${Math.round(target.hp)}/${target.maxHp} HP (−${pick.damage})`, 1.2);
    }
    this.emitHud();
  }

  cutLineEscape() {
    if (this.fishingPhase !== 'fighting' || this.drowningActive) return;
    audio.playEscape();
    this.boatPullDanger = 0;
    this.escapeFish('Вы обрезали леску и спасли лодку!');
    this.emitHud();
  }

  private startDrowningAnimation() {
    if (this.drowningActive) return;
    this.drowningActive = true;
    this.drowningTimer = 0;
    this.drowningText = 'Чудовище перевернуло лодку!';
    this.lmbDown = false;
    this.fishingPhase = 'idle';
    this.lureRig.group.visible = false;
    this.fishingLine.visible = false;
    this.playerRig.updateRodBend(0);
    this.fpRig.updateRodBend(0);
    audio.playDrown();
    this.spawnDrops(this.boatX * WORLD_UNIT, 0.4, this.boatY * WORLD_UNIT, 24, this.splashMat);
    this.emitHud();
  }

  toggleBoat() {
    if (this.season === 'winter') {
      this.showNotice('Зимой вода подо льдом — выходите пешком и бурите лунку!', 2.6);
      return;
    }
    if (!this.hasBoat()) {
      this.showNotice('Нет лодки! Купите в магазине снастей', 2.4);
      return;
    }
    if (this.fishingPhase !== 'idle' || this.paused || this.titleMode) return;
    if (this.inBoat) {
      const land = this.findNearestLand(this.boatX, this.boatY);
      if (!land) {
        this.showNotice('Подплывите ближе к берегу!', 2.0);
        return;
      }
      this.inBoat = false;
      this.px = land.x;
      this.py = land.y;
      this.vx = 0;
      this.vy = 0;
      audio.playClick();
      this.syncRodAppearance();
      this.showNotice('Вы вышли на берег', 1.6);
    } else {
      const d = Math.hypot(this.px - this.boatX, this.py - this.boatY);
      if (d > 82) {
        this.showNotice('Подойдите ближе к лодке', 1.8);
        return;
      }
      this.inBoat = true;
      this.px = this.boatX;
      this.py = this.boatY;
      this.vx = 0;
      this.vy = 0;
      this.toolMode = 'rod';
      audio.playSplash(0.5);
      this.syncRodAppearance();
      this.showNotice(`Вы в лодке: ${this.getBoat().name}`, 1.8);
    }
  }

  triggerWormDig() {
    if (this.wormCooldown > 0) {
      this.showNotice(`Подождите ${Math.ceil(this.wormCooldown)} с`, 1.4);
      return;
    }
    this.wormCooldown = 18;
    audio.playDig();
    this.callbacks.onDigWorms();
    this.showNotice('+8 червей!', 2.2);
  }

  setVirtualInput(key: 'left' | 'right' | 'up' | 'down' | 'action', pressed: boolean) {
    const prev = this.virtualInput.action;
    this.virtualInput[key] = pressed;
    if (key === 'action') {
      if (pressed && !prev) {
        this.lmbDown = true;
        this.hasManualWaterAim = false;
        this.onFishingPress(false);
      } else if (!pressed && prev) {
        this.lmbDown = false;
        this.onFishingRelease();
      }
    }
  }

  setVirtualVector(x: number, y: number) {
    const len = Math.hypot(x, y);
    if (len > 1) {
      this.virtualVecX = x / len;
      this.virtualVecY = y / len;
    } else {
      this.virtualVecX = x;
      this.virtualVecY = y;
    }
  }

  resize(width: number, height: number) {
    this.applyRendererQuality(width, height);
  }

  start() {
    if (this.rafId) return;
    this.lastTime = performance.now();
    this.scheduleNext();
  }

  destroy() {
    this.destroyed = true;
    window.cancelAnimationFrame(this.rafId);
    window.clearTimeout(this.rafId);
    this.rafId = 0;

    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    this.canvas.removeEventListener('pointerdown', this.handlePointerDown);
    window.removeEventListener('pointermove', this.handlePointerMove);
    window.removeEventListener('pointerup', this.handlePointerUp);
    window.removeEventListener('pointercancel', this.handlePointerUp);
    window.removeEventListener('mousemove', this.handleMouseMove);
    document.removeEventListener('pointerlockchange', this.handlePointerLockChange);
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);
    this.canvas.removeEventListener('contextmenu', this.handleContextMenu);
    this.canvas.removeEventListener('webglcontextlost', this.handleContextLost);
    this.canvas.removeEventListener('webglcontextrestored', this.handleContextRestored);

    if (this.builtWorld) {
      this.scene.remove(this.builtWorld.root);
      this.builtWorld.dispose();
    }
    this.clearDynamicEntities();
    this.rippleGeo.dispose();
    this.rippleMat.dispose();
    this.dropGeo.dispose();
    this.splashMat.dispose();
    this.chipMat.dispose();
    this.weatherGeo.dispose();
    this.weatherMat.dispose();
    this.fishingLine.geometry.dispose();
    this.renderer.dispose();
  }

  private scheduleNext() {
    if (this.destroyed) return;
    if (this.isSoftwareGl) this.afterDraw(() => this.tick());
    else this.rafId = window.requestAnimationFrame(() => this.tick());
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || !gl.fenceSync) {
      this.rafId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.destroyed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) this.rafId = window.setTimeout(poll, 5);
      else {
        if (sync) gl.deleteSync(sync);
        this.rafId = window.setTimeout(cb, 80);
      }
    };
    this.rafId = window.setTimeout(poll, 5);
  }

  private tick() {
    if (this.destroyed) return;
    if (this.appHidden) {
      this.rafId = window.setTimeout(() => this.tick(), 250);
      return;
    }
    const now = performance.now();
    const rawMs = Math.max(1, now - this.lastTime);
    const dt = Math.min(0.05, Math.max(0.001, rawMs / 1000));
    this.lastTime = now;
    this.elapsed += dt;

    // Universal adaptive DPR governor for ALL Samsung, Realme, Redmi, POCO, OPPO, vivo, TECNO, Infinix phones
    if (this.isMobileGpu && !this.paused && !this.titleMode && rawMs < 220) {
      this.fpsSampleSum += rawMs;
      this.fpsSampleCount += 1;
      const sampleTarget = this.isBudgetAndroid ? 32 : 44;
      if (this.fpsSampleCount >= sampleTarget) {
        const avgMs = this.fpsSampleSum / this.fpsSampleCount;
        this.fpsSampleSum = 0;
        this.fpsSampleCount = 0;
        if (avgMs > 19.5 && this.adaptiveDprScale > 0.56) {
          this.adaptiveDprScale = Math.max(0.56, this.adaptiveDprScale - (avgMs > 28 ? 0.11 : 0.06));
          const nextPr = this.getTargetPixelRatio(this.canvas.clientWidth || window.innerWidth);
          if (Math.abs(nextPr - this.lastAppliedPixelRatio) > 0.025) {
            this.lastAppliedPixelRatio = nextPr;
            this.renderer.setPixelRatio(nextPr);
          }
        } else if (avgMs < 15.2 && this.adaptiveDprScale < 1.0) {
          this.adaptiveDprScale = Math.min(1.0, this.adaptiveDprScale + 0.035);
          const nextPr = this.getTargetPixelRatio(this.canvas.clientWidth || window.innerWidth);
          if (Math.abs(nextPr - this.lastAppliedPixelRatio) > 0.025) {
            this.lastAppliedPixelRatio = nextPr;
            this.renderer.setPixelRatio(nextPr);
          }
        }
      }
    }

    // Throttle shadow map rebuilds across all Android devices (skip completely indoors!)
    const shadowsEnabled = this.renderer.shadowMap.enabled && this.houseSceneState === 'none';
    this.sunLight.castShadow = shadowsEnabled;
    if (shadowsEnabled) {
      const shadowMod = this.isBudgetAndroid ? 8 : this.isMobileGpu ? 6 : 2;
      this.shadowFrameCounter = (this.shadowFrameCounter + 1) % shadowMod;
      if (this.shadowFrameCounter === 0) {
        this.renderer.shadowMap.needsUpdate = true;
      }
    }

    if (!this.paused && this.builtWorld) {
      this.update(dt);
    }
    this.renderer.render(this.scene, this.camera);
    this.scheduleNext();
  }

  private update(dt: number) {
    if (this.wormCooldown > 0) this.wormCooldown = Math.max(0, this.wormCooldown - dt);
    if (this.chopAnimTimer > 0) this.chopAnimTimer = Math.max(0, this.chopAnimTimer - dt);
    if (this.axeCooldownTimer > 0) this.axeCooldownTimer = Math.max(0, this.axeCooldownTimer - dt);
    if (this.mineAnimTimer > 0) this.mineAnimTimer = Math.max(0, this.mineAnimTimer - dt);
    if (this.pickaxeCooldownTimer > 0) this.pickaxeCooldownTimer = Math.max(0, this.pickaxeCooldownTimer - dt);
    if (this.shakingRocks.size > 0) {
      for (const [rec, tLeft] of this.shakingRocks) {
        const nextT = tLeft - dt;
        if (nextT <= 0) {
          rec.mesh.rotation.z = 0;
          this.shakingRocks.delete(rec);
        } else {
          rec.mesh.rotation.z = Math.sin(nextT * 46) * 0.06;
          this.shakingRocks.set(rec, nextT);
        }
      }
    }
    if (this.castWhipTimer > 0) this.castWhipTimer = Math.max(0, this.castWhipTimer - dt);
    if (this.twitchKickTimer > 0) this.twitchKickTimer = Math.max(0, this.twitchKickTimer - dt);
    if (this.noticeTimer > 0) {
      this.noticeTimer = Math.max(0, this.noticeTimer - dt);
      if (this.noticeTimer === 0) this.noticeText = '';
    }

    // Full dramatic 3D capsize & underwater drowning animation -> full Day 1 reset!
    if (this.drowningActive) {
      this.drowningTimer += dt;
      const p = Math.min(1, this.drowningTimer / 3.6);
      const bx3 = this.boatX * WORLD_UNIT;
      const bz3 = this.boatY * WORLD_UNIT;
      // Boat capsizes and sinks into the abyss
      this.boatRig.group.position.set(bx3, -Math.pow(p, 1.4) * 2.4, bz3);
      this.boatRig.group.rotation.z = THREE.MathUtils.lerp(0.35, 2.2, Math.min(1, p * 1.45));
      this.boatRig.group.rotation.x = THREE.MathUtils.lerp(0.25, -0.55, p);

      // Camera plunges deep underwater looking up toward the fading surface!
      const camY = THREE.MathUtils.lerp(1.15, -4.6, Math.pow(p, 1.08));
      const wobbleX = Math.sin(this.drowningTimer * 5.2) * (1 - p * 0.5) * 0.45;
      const wobbleZ = Math.cos(this.drowningTimer * 4.1) * (1 - p * 0.5) * 0.35;
      this.camera.position.set(bx3 + wobbleX, camY, bz3 + wobbleZ);
      this.camera.lookAt(bx3 + Math.sin(this.drowningTimer * 1.8) * 1.6, camY + 3.2, bz3 - 2.0);
      this.camera.updateMatrixWorld();

      // Deep ocean teal-black underwater fog!
      this.fog.color.setHex(p < 0.35 ? 0x0b4b6e : 0x02121f);
      this.fog.density = THREE.MathUtils.lerp(0.03, 0.22, p);
      (this.scene.background as THREE.Color).copy(this.fog.color);

      if (Math.random() < 0.35) {
        this.spawnDrops(bx3 + (Math.random() - 0.5) * 2.4, camY - 0.2, bz3 + (Math.random() - 0.5) * 2.4, 2, this.splashMat);
      }

      if (p < 0.38) this.drowningText = 'Чудовище перевернуло лодку!';
      else if (p < 0.78) this.drowningText = 'Вас утягивает на глубину...';
      else this.drowningText = 'Всё начинается сначала · День 1';

      this.updateFX(dt);
      this.emitHud();

      if (p >= 1) {
        this.drowningActive = false;
        this.drowningTimer = 0;
        this.boatPullDanger = 0;
        this.inBoat = false;
        this.boatRig.group.rotation.set(0, this.boatYaw, 0);
        this.fog.density = 0.0085;
        this.callbacks.onDrownedReset();
      }
      return;
    }

    // Full terrifying 3D Sea Devil leap-out-of-water & devour cinematic animation!
    if (this.seaDevilDevourActive) {
      this.seaDevilDevourTimer += dt;
      const dur = 2.65;
      const p = Math.min(1, this.seaDevilDevourTimer / dur);
      const sdRefs = this.seaDevilMesh.userData.seaDevilRefs as SeaDevilAnimRefs | undefined;

      const bx3 = this.seaDevilTargetX;
      const bz3 = this.seaDevilTargetZ;
      const camBaseY = this.seaDevilBaseY;

      // Phase 1 (0..0.46): Giant breach arc out of dark water toward boat
      // Phase 2 (0.46..0.72): Explosive lunge straight into camera lens + jaws slam shut!
      // Phase 3 (0.72..1.0): Abyssal darkness swallow -> wake up on shore
      let mx = this.seaDevilOriginX;
      let my = -1.6;
      let mz = this.seaDevilOriginZ;

      if (p < 0.46) {
        const k = p / 0.46;
        const ease = 1 - Math.pow(1 - k, 2);
        mx = THREE.MathUtils.lerp(this.seaDevilOriginX, THREE.MathUtils.lerp(this.seaDevilOriginX, bx3, 0.56), ease);
        mz = THREE.MathUtils.lerp(this.seaDevilOriginZ, THREE.MathUtils.lerp(this.seaDevilOriginZ, bz3, 0.56), ease);
        my = -1.8 + Math.sin(k * Math.PI * 0.78) * 4.15;
        this.seaDevilDevourText = 'МОРСКОЙ ЧЁРТ ВЫПРЫГИВАЕТ ИЗ БЕЗДНЫ!';
      } else {
        const k = Math.min(1, (p - 0.46) / 0.26);
        const startX = THREE.MathUtils.lerp(this.seaDevilOriginX, bx3, 0.56);
        const startZ = THREE.MathUtils.lerp(this.seaDevilOriginZ, bz3, 0.56);
        const startY = -1.8 + Math.sin(0.78 * Math.PI) * 4.15;
        // Stop just in front of the lens so giant jaws swallow the entire screen
        const fx = Math.sin(this.seaDevilAngle);
        const fz = Math.cos(this.seaDevilAngle);
        mx = THREE.MathUtils.lerp(startX, bx3 + fx * 0.95, Math.pow(k, 1.35));
        mz = THREE.MathUtils.lerp(startZ, bz3 + fz * 0.95, Math.pow(k, 1.35));
        my = THREE.MathUtils.lerp(startY, camBaseY - 0.08, k);
        this.seaDevilDevourText = p < 0.64 ? 'БЕРЕГИТЕСЬ! ЧЕЛЮСТИ!' : 'МОРСКОЙ ЧЁРТ ПОГЛОТИЛ ВАС!';
      }

      if (p >= 0.62 && !this.seaDevilDevourBiteFired) {
        this.seaDevilDevourBiteFired = true;
        audio.playAnglerAttack('bite');
      }

      this.seaDevilMesh.visible = true;
      this.seaDevilMesh.position.set(mx, my, mz);
      this.seaDevilMesh.scale.setScalar(p < 0.46 ? 1.15 + p * 0.35 : 1.31 + (p - 0.46) * 0.7);
      this.seaDevilMesh.lookAt(bx3, camBaseY, bz3);

      // Animate articulated jaws, bioluminescent lure, pectoral fins & tail fin
      if (sdRefs) {
        const targetJaw = p < 0.58 ? THREE.MathUtils.lerp(0.28, 0.78, Math.min(1, p / 0.35)) : -0.36;
        sdRefs.jawGroup.rotation.x = THREE.MathUtils.lerp(sdRefs.jawGroup.rotation.x, targetJaw, Math.min(1, dt * 18));
        sdRefs.tailGroup.rotation.y = Math.sin(this.seaDevilDevourTimer * 22) * 0.42;
        sdRefs.finL.rotation.y = Math.sin(this.seaDevilDevourTimer * 16) * 0.35;
        sdRefs.finR.rotation.y = -Math.sin(this.seaDevilDevourTimer * 16) * 0.35;
        sdRefs.lureGroup.rotation.z = Math.sin(this.seaDevilDevourTimer * 14) * 0.16;
        const pulse = 1.0 + Math.sin(this.seaDevilDevourTimer * 26) * 0.25;
        sdRefs.lureBulb.scale.setScalar(pulse);
        sdRefs.glowHalo.scale.setScalar(pulse * 1.25);
        sdRefs.glowHalo.lookAt(bx3, camBaseY, bz3);
      }

      // Dramatic water splashes during breach
      if (p < 0.42 && Math.random() < 0.7) {
        this.spawnDrops(this.seaDevilOriginX + (Math.random() - 0.5) * 2.4, 0.2, this.seaDevilOriginZ + (Math.random() - 0.5) * 2.4, 3, this.splashMat);
      }

      // Camera shakes violently and stares straight into the leaping beast!
      const shakeAmp = p < 0.46 ? 0.08 + p * 0.14 : p < 0.76 ? 0.36 : 0.1 * (1 - p);
      const sx = (Math.random() - 0.5) * shakeAmp;
      const sy = (Math.random() - 0.5) * shakeAmp;
      this.camera.position.set(bx3 + sx, camBaseY + sy - Math.max(0, p - 0.65) * 0.35, bz3);
      this.camera.lookAt(mx, my + 0.12, mz);
      this.camera.updateMatrixWorld();

      // Boat rocks violently when monster breaches next to it
      this.boatRig.group.rotation.z = Math.sin(this.seaDevilDevourTimer * 18) * (0.14 + p * 0.22);
      this.boatRig.group.rotation.x = Math.cos(this.seaDevilDevourTimer * 14) * (0.08 + p * 0.16);

      // Fog snaps from stormy dark ocean to blood-black stomach void on bite
      if (p < 0.62) {
        this.fog.color.setHex(0x071a29);
        this.fog.density = THREE.MathUtils.lerp(0.012, 0.036, p);
      } else {
        this.fog.color.setHex(0x160206);
        this.fog.density = THREE.MathUtils.lerp(0.05, 0.34, Math.min(1, (p - 0.62) / 0.28));
      }
      (this.scene.background as THREE.Color).copy(this.fog.color);

      this.updateFX(dt);
      this.emitHud();

      if (p >= 1) {
        this.seaDevilDevourActive = false;
        this.seaDevilDevourTimer = 0;
        this.seaDevilDevourBiteFired = false;
        this.seaDevilActive = false;
        this.seaDevilMesh.visible = false;
        this.seaDevilMesh.scale.setScalar(1);
        this.seaDevilAttackTimer = 0;
        this.seaDevilCooldown = 14;
        this.inBoat = false;
        this.px = this.world.spawnX;
        this.py = this.world.spawnY;
        this.boatX = this.world.boatDockX;
        this.boatY = this.world.boatDockY;
        this.boatRig.group.rotation.set(0, this.boatYaw, 0);
        this.fog.density = 0.0085;
        this.updateAtmosphere();
        this.resetFishing();
        this.callbacks.onSeaDevilAttack();
        this.emitHud();
      }
      return;
    }

    if (!this.titleMode && this.houseSceneState !== 'sleeping' && this.houseSceneState !== 'waking') {
      const rate = this.isNightDangerTime() ? 1 / 170 : 1 / 460;
      this.timeOfDay = (this.timeOfDay + dt * rate) % 1;
      if (this.timeOfDay < 0.001 && dt > 0) this.day += 1;
      // Passive hunger, thirst & gentle joy drain while awake
      this.hunger = Math.max(0, this.hunger - dt * 0.14);
      this.thirst = Math.max(0, this.thirst - dt * 0.21);
      if (!this.isSittingOnSofa) {
        const harshMood = this.hunger < 30 || this.thirst < 30 || this.energy < 20;
        const catCalm = this.save?.activePetId === 'pet_cat' && !this.inBoat ? -0.14 : 0;
        const joyDelta = (harshMood ? 0.55 : 0.08) + catCalm;
        this.joy = Math.max(0, Math.min(100, this.joy - dt * joyDelta));
      }
      if (this.boundaryNoticeTimer > 0) this.boundaryNoticeTimer = Math.max(0, this.boundaryNoticeTimer - dt);

      // Storm lightning flash decay, thunder sound & dynamic weather cycling
      if (this.stormFlash > 0) this.stormFlash = Math.max(0, this.stormFlash - dt * 2.8);
      if (this.weather === 'storm' && this.houseSceneState === 'none') {
        this.stormTimer -= dt;
        if (this.stormTimer <= 0) {
          this.stormTimer = 7 + Math.random() * 9;
          this.stormFlash = 0.85;
          audio.playThunder();
        }
      }
      if (this.water && (this.water.type === 'sea' || this.water.type === 'ocean' || this.water.type === 'lake')) {
        this.weatherCycleTimer -= dt;
        if (this.weatherCycleTimer <= 0) {
          this.weatherCycleTimer = 95 + Math.random() * 45;
          const r = Math.random();
          if ((this.water.type === 'sea' || this.water.type === 'ocean') && r < (this.water.type === 'ocean' ? 0.42 : 0.32)) {
            this.weather = 'storm';
            this.showNotice('Надвигается шторм! Редкая рыба клюёт чаще', 3.5);
          } else if (r < 0.52) {
            this.weather = 'rain';
          } else if (r < 0.68) {
            this.weather = 'mist';
          } else {
            this.weather = this.water.weatherBias || 'clear';
          }
          this.applyWeatherStyle();
        }
      }

      if (this.hunger <= 0 || this.thirst <= 0) {
        // Real starvation / dehydration damage all the way to 0 HP!
        const drainRate = (this.hunger <= 0 ? 1.4 : 0) + (this.thirst <= 0 ? 1.4 : 0);
        this.playerHp = Math.max(0, this.playerHp - dt * drainRate);
        this.starveNoticeTimer -= dt;
        if (this.starveNoticeTimer <= 0) {
          this.starveNoticeTimer = 8.5;
          this.showNotice(
            this.thirst <= 0
              ? 'Критическая жажда! Вы теряете здоровье!'
              : 'Сильный голод! Вы теряете здоровье!',
            3.0,
          );
        }
        if (this.playerHp <= 0) {
          this.handleStarvationFaint();
        }
      }
      this.timeSaveTimer += dt;
      if (this.timeSaveTimer >= 4) {
        this.timeSaveTimer = 0;
        this.callbacks.onTimeSave(this.day, this.timeOfDay);
      }
      this.survivalSaveTimer += dt;
      if (this.survivalSaveTimer >= 3.5) {
        this.survivalSaveTimer = 0;
        this.callbacks.onSurvivalSave(Math.round(this.hunger), Math.round(this.thirst), Math.round(this.energy), Math.round(this.joy));
      }
    }

    // Handle 3D House Interior / Walk-in / Sleep / Exit animations (outdoor sky/water stay LIVE outside real windows!)
    if (this.houseSceneState !== 'none') {
      if (this.builtWorld) {
        this.builtWorld.waterUniforms.uTime.value = this.elapsed;
        this.builtWorld.skyUniforms.uTime.value = this.elapsed;
        this.builtWorld.cloudsGroup.rotation.y += dt * 0.006;
      }
      this.updateHouseScene(dt);
      this.hudTimer += dt;
      const houseHudInterval = this.isMobileGpu ? 0.12 : 0.09;
      if (this.hudTimer >= houseHudInterval) {
        this.hudTimer = 0;
        this.emitHud();
      }
      return;
    }

    if (this.builtWorld) {
      this.builtWorld.waterUniforms.uTime.value = this.elapsed;
      this.builtWorld.skyUniforms.uTime.value = this.elapsed;
      this.builtWorld.cloudsGroup.rotation.y += dt * 0.006;

      // Circling shore birds flapping above the water
      const wcx = this.world.waterCenterX * WORLD_UNIT;
      const wcz = this.world.waterCenterY * WORLD_UNIT;
      for (const b of this.builtWorld.birdsGroup.children) {
        const d = b.userData;
        d.angle += dt * d.speed;
        b.position.set(wcx + Math.cos(d.angle) * d.radius, d.height + Math.sin(this.elapsed * 1.1 + d.flapOffset) * 0.8, wcz + Math.sin(d.angle) * d.radius);
        b.rotation.y = -d.angle;
        const flap = Math.sin(this.elapsed * 6.5 + d.flapOffset) * 0.42;
        d.wL.rotation.z = flap;
        d.wR.rotation.z = -flap;
      }

      for (let i = 0; i < this.builtWorld.campfireFlames.length; i++) {
        const fl = this.builtWorld.campfireFlames[i];
        fl.scale.set(1, 0.85 + Math.sin(this.elapsed * (11 + i * 3)) * 0.22, 1);
      }
      if (this.builtWorld.campfireLight) {
        this.builtWorld.campfireLight.intensity = 7.5 + Math.sin(this.elapsed * 13) * 1.4;
      }

      // Animate floating ambient fireflies / golden pollen sun-motes (throttled upload on mobile)
      if (this.builtWorld.ambientMotes.visible) {
        this.moteFrameCounter = (this.moteFrameCounter + 1) & 1;
        if (!this.isMobileGpu || this.moteFrameCounter === 0) {
          const moteAttr = this.builtWorld.ambientMotes.geometry.attributes.position as THREE.BufferAttribute;
          const base = this.builtWorld.ambientMoteBase;
          const count = moteAttr.count;
          for (let i = 0; i < count; i++) {
            const bx = base[i * 3];
            const by = base[i * 3 + 1];
            const bz = base[i * 3 + 2];
            const p = i * 0.73;
            moteAttr.setXYZ(
              i,
              bx + Math.sin(this.elapsed * 0.48 + p) * 1.15,
              by + Math.sin(this.elapsed * 0.92 + p * 1.7) * 0.55,
              bz + Math.cos(this.elapsed * 0.44 + p * 1.2) * 1.15,
            );
          }
          moteAttr.needsUpdate = true;
        }
      }

      // Occasional distant jumping fish ripples so the lake feels alive
      this.ambientSplashTimer -= dt;
      if (this.ambientSplashTimer <= 0) {
        this.ambientSplashTimer = 2.6 + Math.random() * 3.8;
        const a = Math.random() * Math.PI * 2;
        const r = 45 + Math.random() * 190;
        const rx = this.world.waterCenterX + Math.cos(a) * r;
        const ry = this.world.waterCenterY + Math.sin(a) * r;
        const tx = Math.floor(rx / TILE);
        const ty = Math.floor(ry / TILE);
        if (tx >= 1 && tx < this.world.cols - 1 && ty >= 1 && ty < this.world.rows - 1) {
          if (isWaterTile(this.world.tiles[ty * this.world.cols + tx])) {
            this.spawnRipple(rx, ry, 1.35 + Math.random() * 0.7);
          }
        }
      }

      // Rising chimney smoke on finished house
      if (this.save.house?.stage === 2) {
        for (let i = 0; i < this.builtWorld.smokePuffs.length; i++) {
          const puff = this.builtWorld.smokePuffs[i];
          const phase = (this.elapsed * 0.35 + i * 0.25) % 1;
          puff.position.set(
            this.builtWorld.chimneyPos.x + Math.sin(phase * 6 + i) * 0.35 + phase * 1.2,
            this.builtWorld.chimneyPos.y + phase * 4.2,
            this.builtWorld.chimneyPos.z + Math.cos(phase * 5 + i) * 0.2,
          );
          puff.scale.setScalar(0.6 + phase * 1.45);
        }
      }
    }

    if (!this.titleMode) {
      this.updatePlayer(dt);
      if (this.isDrilling) {
        this.drillTimer += dt;
        this.drillSoundTimer -= dt;
        if (this.drillSoundTimer <= 0) {
          this.drillSoundTimer = 0.4;
          audio.playIceDrill();
          this.spawnDrops(this.px * WORLD_UNIT, 0.25, this.py * WORLD_UNIT, 5, this.splashMat);
        }
        if (this.drillTimer >= this.drillDuration) {
          this.isDrilling = false;
          this.drillTimer = 0;
          const auger = this.getAuger();
          const holeR = auger?.holeRadius || 0.72;
          const mesh = this.spawnIceHoleMesh(this.px, this.py, holeR);
          this.scene.add(mesh);
          this.iceHoles.push({ x: this.px, y: this.py, r: holeR * TILE, mesh });
          this.spawnDrops(this.px * WORLD_UNIT, 0.4, this.py * WORLD_UNIT, 14, this.splashMat);
          audio.playSplash(0.65);
          this.toolMode = 'rod';
          this.syncRodAppearance();
          this.showNotice('Лунка готова! Берите удочку и ловите со льда!', 2.6);
          this.emitHud();
        }
      }
      this.updateFishing(dt);
      this.updateNightThreats(dt);
    }

    this.updateFX(dt);
    this.atmoTimer += dt;
    if (this.atmoTimer >= 0.15) {
      this.atmoTimer = 0;
      this.updateAtmosphere();
    }
    this.updateTransforms(dt);
    this.updateCamera(dt);

    this.hudTimer += dt;
    const hudInterval =
      this.fishingPhase === 'fighting' ? 0.06 : this.isMobileGpu ? 0.12 : 0.09;
    if (this.hudTimer >= hudInterval) {
      this.hudTimer = 0;
      this.emitHud();
    }
  }

  private updateHouseScene(dt: number) {
    // Flicker brick fireplace flames & clock ONLY when standing on Floor 1
    if (this.currentHouseFloor === 1) {
      if (this.fireplaceLit) {
        for (let i = 0; i < this.houseInterior.stoveFlames.length; i++) {
          const f = this.houseInterior.stoveFlames[i];
          f.scale.set(1, 0.8 + Math.sin(this.elapsed * (12 + i * 3.5)) * 0.28, 1);
        }
        if (this.houseInterior.fireLight && this.save.house?.hasStove) {
          this.houseInterior.fireLight.intensity = 17.5 + Math.sin(this.elapsed * 14) * 2.4;
        }
      }
      // Live grandfather clock hands + swinging brass pendulum!
      this.houseInterior.updateClockDisplay(this.timeOfDay);
      this.houseInterior.clockPendulum.rotation.z = Math.sin(this.elapsed * 2.6) * 0.14;
    }
    // Spinning vinyl record on Floor 5
    if (this.vinylPlaying && this.currentHouseFloor === 5) {
      this.houseInterior.vinylDisk.rotation.y += dt * 3.2;
    }
    // Ultra-realistic 3D Reef Aquarium fish (tail wagging), swaying kelp & multi-column bubbles on Floor 3!
    if (this.aquariumFeedTimer > 0) this.aquariumFeedTimer = Math.max(0, this.aquariumFeedTimer - dt);
    if (this.currentHouseFloor === 3 && this.save.house?.hasAquarium) {
      const swimBoost = this.aquariumFeedTimer > 0 ? 2.15 : 1.0;
      const fishes = this.houseInterior.aquariumFish;
      for (let i = 0; i < fishes.length; i++) {
        const af = fishes[i];
        const spd = (af.userData.speed as number) || (0.42 + i * 0.05);
        const yBase = (af.userData.yBase as number) || 1.9;
        const zLane = (af.userData.zLane as number) || 0;
        const phase = this.elapsed * spd * swimBoost + i * 1.45;
        af.position.x = Math.sin(phase) * 2.52;
        af.position.y = yBase + Math.sin(this.elapsed * 1.35 + i * 0.9) * 0.14;
        af.position.z = zLane + Math.cos(phase * 0.7) * 0.16;
        af.rotation.y = Math.cos(phase) >= 0 ? 0 : Math.PI;
        const tail = af.userData.tail as THREE.Object3D | undefined;
        if (tail) {
          tail.rotation.y = Math.sin(this.elapsed * (8.5 + spd * 8) * swimBoost + i * 1.7) * 0.36;
        }
      }
      const plants = this.houseInterior.aquariumPlants;
      for (let i = 0; i < plants.length; i++) {
        const pl = plants[i];
        const ph = (pl.userData.phase as number) || i;
        pl.rotation.z = Math.sin(this.elapsed * 1.55 + ph) * 0.16;
        pl.rotation.x = Math.cos(this.elapsed * 1.15 + ph * 0.7) * 0.08;
      }
      const bubbles = this.houseInterior.aquariumBubbles;
      for (let i = 0; i < bubbles.length; i++) {
        const b = bubbles[i];
        const bx = (b.userData.baseX as number) ?? b.position.x;
        b.position.y += dt * (0.42 + (i % 4) * 0.14);
        b.position.x = bx + Math.sin(this.elapsed * 3.2 + i) * 0.08;
        if (b.position.y > 2.9) b.position.y = 1.28;
      }
    }
    if (this.currentHouseFloor >= 6) {
      this.houseInterior.updateUpperFloors(this.currentHouseFloor, this.elapsed, dt);
    }

    const ox = this.houseInterior.origin.x;
    const oy = this.houseInterior.origin.y;
    const oz = this.houseInterior.origin.z;

    if (this.houseSceneState === 'entering') {
      this.houseAnimT += dt;
      // Phase 1 (0..0.55s): outside door swings open & camera glides toward doorway
      // Phase 2 (0.55..0.95s): fade to black, swap to interior
      // Phase 3 (0.95..1.4s): fade in inside cozy cabin
      if (this.builtWorld) {
        this.builtWorld.houseDoorPivot.rotation.y = -Math.min(1, this.houseAnimT / 0.5) * 1.45;
      }
      if (this.houseAnimT < 0.75) {
        const f = Math.max(0, (this.houseAnimT - 0.3) / 0.45);
        this.setFade(f, 'Заходите в дом...');
        const hx3 = this.world.houseZone.x * WORLD_UNIT;
        const hz3 = this.world.houseZone.y * WORLD_UNIT + 5.8;
        this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, hx3, 6, dt);
        this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, hz3 - f * 1.4, 6, dt);
        this.camera.lookAt(hx3, getWalkSurfaceY(this.world, this.world.houseZone.x, this.world.houseZone.y) + 1.8, hz3 - 3.0);
      } else {
        if (!this.houseInterior.group.visible) {
          this.positionHouseInteriorAtWorld(this.currentHouseFloor);
          this.houseInterior.group.visible = true;
          if (this.builtWorld) {
            this.builtWorld.root.visible = true;
            this.builtWorld.houseGroup.visible = false;
          }
          this.housePosX = 0;
          this.housePosZ = 5.4;
          this.cameraYaw = 0;
          this.cameraPitch = -0.06;
          this.syncHouseInteriorState();
          this.syncRodAppearance();
        }
        const fOut = Math.max(0, 1 - (this.houseAnimT - 0.75) / 0.45);
        this.setFade(fOut, '');
        this.camera.position.set(ox + this.housePosX, oy + 1.72, oz + this.housePosZ);
        this.camera.lookAt(ox, oy + 1.55, oz - 3.0);
        if (this.houseAnimT >= 1.25) {
          this.houseSceneState = 'inside';
          this.setFade(0, '');
          this.showNotice(
            this.save.house?.hasBed ? 'Добро пожаловать в ваш особняк! [E] — взаимодействие' : 'Подойдите к верстаку [E], чтобы обустроить дом',
            2.6,
          );
          this.emitHud();
        }
      }
      return;
    }

    if (this.houseSceneState === 'exiting') {
      this.houseAnimT += dt;
      const swing = Math.min(1, this.houseAnimT / 0.45) * 1.45;
      this.houseInterior.doorPivot.rotation.y = swing;
      this.houseInterior.doorPivotR.rotation.y = -swing;
      if (this.houseAnimT < 0.65) {
        this.setFade(Math.max(0, (this.houseAnimT - 0.2) / 0.45), 'Выходите на улицу...');
        this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, oz + 6.4, 6, dt);
      } else {
        if (this.houseInterior.group.visible) {
          this.houseInterior.group.visible = false;
          this.houseInterior.doorPivot.rotation.y = 0;
          this.houseInterior.doorPivotR.rotation.y = 0;
          if (this.builtWorld) {
            this.builtWorld.root.visible = true;
            this.builtWorld.houseGroup.visible = true;
            this.builtWorld.houseDoorPivot.rotation.y = 0;
          }
          this.px = this.world.houseZone.x;
          this.py = this.world.houseZone.y + 88;
          this.cameraYaw = this.savedOutdoorYaw;
          this.houseSceneState = 'none';
          this.syncRodAppearance();
        }
        this.setFade(0, '');
        this.emitHud();
      }
      return;
    }

    if (this.houseSceneState === 'sleeping') {
      this.houseAnimT += dt;
      const bedWorldX = ox + this.houseInterior.bedPos.x;
      const bedWorldZ = oz + this.houseInterior.bedPos.z;
      // Smooth lie-down onto pillow animation!
      const p = Math.min(1, this.houseAnimT / 1.1);
      const ease = 1 - Math.pow(1 - p, 3);
      this.camera.position.set(
        THREE.MathUtils.lerp(ox + this.housePosX, bedWorldX - 0.55, ease),
        oy + THREE.MathUtils.lerp(1.62, 0.88, ease),
        THREE.MathUtils.lerp(oz + this.housePosZ, bedWorldZ + 0.05, ease),
      );
      this.camera.rotation.order = 'YXZ';
      this.camera.rotation.set(ease * 0.55, THREE.MathUtils.lerp(this.cameraYaw, -Math.PI * 0.35, ease), ease * 0.88);
      if (this.houseAnimT > 0.7) {
        this.setFade(Math.min(1, (this.houseAnimT - 0.7) / 0.9), 'Сладкий сон до рассвета...');
      }
      if (this.houseAnimT >= 2.2) {
        // Complete night sleep: advance day, restore HP & energy, regrow trees!
        this.day += 1;
        this.timeOfDay = 0.27; // bright 06:30 morning
        this.playerHp = 100;
        this.energy = 100;
        this.hunger = Math.max(45, this.hunger - 12);
        this.thirst = Math.max(40, this.thirst - 15);
        this.joy = Math.min(100, this.joy + 18);
        this.callbacks.onSurvivalSave(Math.round(this.hunger), Math.round(this.thirst), Math.round(this.energy), Math.round(this.joy));
        for (const b of this.beasts) this.scene.remove(b.mesh);
        this.beasts = [];
        this.seaDevilActive = false;
        this.seaDevilDevourActive = false;
        this.seaDevilMesh.visible = false;
        this.regrowStumps();
        this.updateAtmosphere();
        this.callbacks.onSleepComplete();
        audio.playCatch('uncommon');
        this.syncHouseInteriorState();
        this.houseSceneState = 'waking';
        this.houseAnimT = 0;
        this.emitHud();
      }
      return;
    }

    if (this.houseSceneState === 'waking') {
      this.houseAnimT += dt;
      const p = Math.min(1, this.houseAnimT / 1.1);
      const ease = 1 - Math.pow(1 - p, 3);
      this.housePosX = -3.2;
      this.housePosZ = -2.4;
      const bedWorldX = ox + this.houseInterior.bedPos.x;
      const bedWorldZ = oz + this.houseInterior.bedPos.z;
      this.camera.position.set(
        THREE.MathUtils.lerp(bedWorldX - 0.55, ox + this.housePosX, ease),
        oy + THREE.MathUtils.lerp(0.88, 1.62, ease),
        THREE.MathUtils.lerp(bedWorldZ + 0.05, oz + this.housePosZ, ease),
      );
      this.camera.rotation.order = 'YXZ';
      this.camera.rotation.set((1 - ease) * 0.55 - ease * 0.05, Math.PI * 0.75, (1 - ease) * 0.88);
      this.setFade(Math.max(0, 1 - this.houseAnimT / 0.85), this.houseAnimT < 0.75 ? 'Утро! День ' + this.day : '');
      if (this.houseAnimT >= 1.2) {
        this.camera.rotation.set(0, 0, 0);
        this.cameraYaw = Math.PI * 0.75;
        this.cameraPitch = -0.05;
        this.houseSceneState = 'inside';
        this.setFade(0, '');
        this.showNotice(`Доброе утро! День ${this.day} — здоровье 100%`, 2.6);
        this.emitHud();
      }
      return;
    }

    // Normal walking inside the cozy 3D cabin (`houseSceneState === 'inside'`)
    const left = this.keys.has('KeyA') || this.keys.has('ArrowLeft') || this.virtualInput.left;
    const right = this.keys.has('KeyD') || this.keys.has('ArrowRight') || this.virtualInput.right;
    const up = this.keys.has('KeyW') || this.keys.has('ArrowUp') || this.virtualInput.up;
    const down = this.keys.has('KeyS') || this.keys.has('ArrowDown') || this.virtualInput.down;

    let sx = (right ? 1 : 0) - (left ? 1 : 0) + this.virtualVecX;
    let sy = (down ? 1 : 0) - (up ? 1 : 0) + this.virtualVecY;
    const len = Math.hypot(sx, sy);
    if (len > 1) {
      sx /= len;
      sy /= len;
    }
    const cosY = Math.cos(this.cameraYaw);
    const sinY = Math.sin(this.cameraYaw);
    const wantSprint = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.virtualSprint;
    this.isSprinting = wantSprint && len > 0.05 && this.energy > 4 && this.hunger > 0 && this.thirst > 0;
    const fitMult = 1 + (this.save.fitnessLevel || 0) * 0.14;
    if (this.isSprinting) {
      this.energy = Math.max(0, this.energy - (9 / fitMult) * dt);
    } else if (len <= 0.05) {
      this.energy = Math.min(100, this.energy + 4.5 * dt);
    }
    if (this.isSittingOnSofa && len > 0.12) {
      this.isSittingOnSofa = false;
    }

    if (this.isSittingOnSofa && this.currentHouseFloor === 5) {
      // Relaxing peacefully on the 5th-floor chill sofa restores Joy, Energy & a bit of HP!
      this.joy = Math.min(100, this.joy + 12 * dt);
      this.energy = Math.min(100, this.energy + 14 * dt);
      if (this.hunger > 0 && this.thirst > 0) this.playerHp = Math.min(100, this.playerHp + 2.5 * dt);
      this.moving = false;
      this.isSprinting = false;
      const breath = Math.sin(this.elapsed * 1.4) * 0.015;
      this.camera.position.set(ox + this.houseInterior.sofaPos.x, oy + 1.15 + breath, oz + this.houseInterior.sofaPos.z - 0.12);
      _v3d.set(
        this.camera.position.x - Math.sin(this.cameraYaw) * Math.cos(this.cameraPitch) * 10,
        this.camera.position.y + Math.sin(this.cameraPitch) * 10,
        this.camera.position.z - Math.cos(this.cameraYaw) * Math.cos(this.cameraPitch) * 10,
      );
      this.camera.lookAt(_v3d);
      this.camera.updateMatrixWorld();
      this.nearHouseSpot = 'chill_sofa';
      return;
    }

    // First-person sit-down drinking / eating 3D animation!
    if (this.consumeAnim) {
      const anim = this.consumeAnim;
      anim.timer += dt;
      const t = Math.min(1, anim.timer / anim.duration);
      const isDrink = anim.kind === 'water' || anim.kind === 'tea' || anim.kind === 'juice';
      // Smooth sit-down curve: 0->0.18 sit, 0.18->0.82 seated sipping/eating, 0.82->1 stand up
      const sitEase = t < 0.18
        ? (t / 0.18) * (t / 0.18) * (3 - 2 * (t / 0.18))
        : t > 0.82
          ? 1 - ((t - 0.82) / 0.18) * ((t - 0.82) / 0.18) * (3 - 2 * ((t - 0.82) / 0.18))
          : 1;
      const camY = THREE.MathUtils.lerp(1.6, 1.12, sitEase);
      const pitch = THREE.MathUtils.lerp(anim.savedPitch, isDrink ? -0.06 : -0.22, sitEase);
      this.cameraPitch = pitch;
      this.camera.position.set(ox + this.housePosX, oy + camY + Math.sin(this.elapsed * 2.1) * 0.008, oz + this.housePosZ);
      _v3d.set(
        this.camera.position.x - Math.sin(this.cameraYaw) * Math.cos(pitch) * 10,
        this.camera.position.y + Math.sin(pitch) * 10,
        this.camera.position.z - Math.cos(this.cameraYaw) * Math.cos(pitch) * 10,
      );
      this.camera.lookAt(_v3d);
      this.camera.updateMatrixWorld();

      if (this.consumeGroup && this.consumeVariants) {
        const variant = this.consumeVariants[anim.kind];
        // Two rhythmic sip/bite peaks across t in [0.18..0.82]
        const subT = Math.max(0, Math.min(1, (t - 0.18) / 0.64));
        const actionWave = Math.sin(subT * Math.PI * 2);
        const sipLift = Math.max(0, actionWave); // 0..1 twice!

        if (subT > 0.22 && !anim.sip1Played) {
          anim.sip1Played = true;
          audio.playClick();
        }
        if (subT > 0.72 && !anim.sip2Played) {
          anim.sip2Played = true;
          audio.playClick();
        }

        if (isDrink) {
          this.consumeGroup.position.set(
            THREE.MathUtils.lerp(0.18, 0.03, sipLift),
            THREE.MathUtils.lerp(-0.34, -0.14, sitEase) + sipLift * 0.11,
            THREE.MathUtils.lerp(-0.74, -0.58, sitEase) + sipLift * 0.08,
          );
          this.consumeGroup.rotation.set(sipLift * 0.56, -0.12, sipLift * 0.08);
          if (variant.userData.liquid) {
            const fill = Math.max(0.14, 1 - subT * 0.85);
            variant.userData.liquid.scale.y = fill;
          }
        } else {
          this.consumeGroup.position.set(
            0.04,
            THREE.MathUtils.lerp(-0.36, -0.16, sitEase),
            THREE.MathUtils.lerp(-0.72, -0.60, sitEase),
          );
          this.consumeGroup.rotation.set(0.08, 0.04, 0);
          const utensil = variant.userData.utensil as THREE.Object3D | undefined;
          if (utensil) {
            // Scoop down into dish then lift smoothly toward mouth!
            const scoopLift = sipLift;
            utensil.position.set(
              THREE.MathUtils.lerp(0.015, -0.02, scoopLift),
              THREE.MathUtils.lerp(-0.028, 0.105, scoopLift),
              THREE.MathUtils.lerp(0.02, 0.11, scoopLift),
            );
            utensil.rotation.set(THREE.MathUtils.lerp(-0.38, 0.18, scoopLift), 0, 0);
          }
          if (variant.userData.food) {
            const left = Math.max(0.32, 1 - subT * 0.65);
            variant.userData.food.scale.set(left, left, left);
          }
          if (variant.userData.liquid) {
            variant.userData.liquid.position.y = THREE.MathUtils.lerp(-0.032, -0.056, subT);
          }
        }
      }

      if (t >= 1) {
        if (this.consumeGroup) {
          this.consumeGroup.visible = false;
          this.consumeGroup.rotation.set(0, 0, 0);
        }
        this.cameraPitch = anim.savedPitch;
        this.restoreSurvival(anim.restore.hunger, anim.restore.thirst, anim.restore.energy, anim.restore.hp, anim.restore.joy);
        this.showNotice(`Готово: ${anim.label}`, 2.0);
        this.consumeAnim = null;
      }
      return;
    }

    const speed = this.isSprinting ? 5.1 : 3.2;
    const nx = this.housePosX + (sx * cosY + sy * sinY) * speed * dt;
    const nz = this.housePosZ + (-sx * sinY + sy * cosY) * speed * dt;
    const resolved = this.resolveHouseCollisions(nx, nz);
    this.housePosX = resolved.x;
    this.housePosZ = resolved.z;
    this.moving = len > 0.05;
    if (this.moving) this.walkAnim += dt * (this.isSprinting ? 13 : 9);

    const bob = this.moving ? Math.abs(Math.sin(this.walkAnim)) * 0.055 : Math.sin(this.elapsed * 1.8) * 0.012;
    this.camera.position.set(ox + this.housePosX, oy + 1.6 + bob, oz + this.housePosZ);
    _v3d.set(
      this.camera.position.x - Math.sin(this.cameraYaw) * Math.cos(this.cameraPitch) * 10,
      this.camera.position.y + Math.sin(this.cameraPitch) * 10,
      this.camera.position.z - Math.cos(this.cameraYaw) * Math.cos(this.cameraPitch) * 10,
    );
    this.camera.lookAt(_v3d);
    this.camera.updateMatrixWorld();

    // --- Full Animated 3D Elevator Sequence (call -> doors open -> walk in -> close -> select -> ride -> open -> exit!) ---
    if (this.elevatorState !== 'idle') {
      this.elevatorTimer += dt;
      const eZ = oz + this.houseInterior.elevatorPos.z;
      const cabinX = ox - 9.45;
      const landX = ox - 6.35;

      if (this.elevatorState === 'calling') {
        const diff = Math.abs(this.currentHouseFloor - this.elevatorStartFloor);
        const travelDur = diff === 0 ? 0.12 : Math.min(1.45, 0.45 + diff * 0.28);
        const totalDur = travelDur + 0.55;
        if (this.elevatorTimer < travelDur) {
          const prog = Math.min(1, this.elevatorTimer / travelDur);
          const floatF = THREE.MathUtils.lerp(this.elevatorStartFloor, this.currentHouseFloor, prog);
          const dispF = Math.round(floatF);
          this.elevatorCabinFloor = dispF;
          this.houseInterior.setElevatorDisplay(dispF, this.currentHouseFloor > this.elevatorStartFloor ? 'up' : 'down');
          this.houseInterior.setElevatorDial(floatF);
          this.houseInterior.setElevatorDoors(0);
        } else {
          this.elevatorCabinFloor = this.currentHouseFloor;
          this.houseInterior.setElevatorDisplay(this.currentHouseFloor, 'none');
          this.houseInterior.setElevatorDial(this.currentHouseFloor);
          const dOpen = Math.min(1, (this.elevatorTimer - travelDur) / 0.5);
          this.elevatorDoorOpen = dOpen;
          this.houseInterior.setElevatorDoors(dOpen);
        }
        // Smoothly turn camera toward the brass elevator doors
        const p = Math.min(1, this.elevatorTimer / 0.45);
        this.cameraYaw = THREE.MathUtils.lerp(this.cameraYaw, Math.PI / 2, Math.min(1, dt * 6));
        this.cameraPitch = THREE.MathUtils.lerp(this.cameraPitch, -0.02, Math.min(1, dt * 6));
        this.camera.position.set(
          THREE.MathUtils.lerp(ox + this.housePosX, ox - 6.4, p * 0.7),
          oy + 1.72,
          THREE.MathUtils.lerp(oz + this.housePosZ, eZ, p * 0.7),
        );
        _v3d.set(cabinX, oy + 1.48, eZ);
        this.camera.lookAt(_v3d);
        this.camera.updateMatrixWorld();

        if (this.elevatorTimer >= totalDur) {
          audio.playClick();
          this.elevatorState = 'entering';
          this.elevatorTimer = 0;
          this.emitHud();
        }
        return;
      }

      if (this.elevatorState === 'entering') {
        const walkDur = 0.85;
        const closeDur = 0.55;
        if (this.elevatorTimer <= walkDur) {
          const t = Math.min(1, this.elevatorTimer / walkDur);
          const ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
          const cx = THREE.MathUtils.lerp(ox - 6.4, cabinX, ease);
          const bob = Math.sin(t * Math.PI * 3) * 0.04;
          this.camera.position.set(cx, oy + 1.6 + bob, eZ);
          // Turn around inside cabin to face the doors (+X!)
          const lookAngle = ease * Math.PI;
          _v3d.set(cx - Math.cos(lookAngle) * 4, oy + 1.5, eZ + Math.sin(lookAngle) * 1.6);
          this.camera.lookAt(_v3d);
          this.houseInterior.setElevatorDoors(1);
        } else {
          const closeT = Math.min(1, (this.elevatorTimer - walkDur) / closeDur);
          this.elevatorDoorOpen = 1 - closeT;
          this.houseInterior.setElevatorDoors(this.elevatorDoorOpen);
          this.camera.position.set(cabinX, oy + 1.6, eZ);
          _v3d.set(ox, oy + 1.5, eZ);
          this.camera.lookAt(_v3d);
        }
        this.camera.updateMatrixWorld();
        if (this.elevatorTimer >= walkDur + closeDur) {
          this.elevatorState = 'selecting';
          this.elevatorTimer = 0;
          this.houseInterior.elevatorCallMat.emissive.setHex(0xffc642);
          this.emitHud();
        }
        return;
      }

      if (this.elevatorState === 'selecting') {
        // Gentle idle breathing inside cozy lit elevator cabin while player picks floor 1..10
        const breath = Math.sin(this.elapsed * 1.8) * 0.012;
        this.camera.position.set(cabinX, oy + 1.6 + breath, eZ);
        _v3d.set(ox, oy + 1.48, eZ);
        this.camera.lookAt(_v3d);
        this.camera.updateMatrixWorld();
        this.nearHouseSpot = 'elevator';
        return;
      }

      if (this.elevatorState === 'riding') {
        const diff = Math.abs(this.elevatorTargetFloor - this.elevatorStartFloor);
        const rideDur = Math.min(2.6, Math.max(1.0, diff * 0.65));
        const prog = Math.min(1, this.elevatorTimer / rideDur);
        const goingUp = this.elevatorTargetFloor > this.elevatorStartFloor;
        const floatF = THREE.MathUtils.lerp(this.elevatorStartFloor, this.elevatorTargetFloor, prog);
        const dispF = Math.round(floatF);
        this.elevatorCabinFloor = dispF;
        this.positionHouseInteriorAtWorld(floatF);
        const rideOy = this.houseInterior.origin.y;
        this.houseInterior.setElevatorDisplay(dispF, goingUp ? 'up' : 'down');
        this.houseInterior.setElevatorDial(floatF);
        // Subtle tactile elevator rumble + vertical inertia!
        const rumble = Math.sin(this.elapsed * 32) * 0.008;
        const accel = Math.sin(prog * Math.PI) * (goingUp ? -0.045 : 0.045);
        this.camera.position.set(cabinX + rumble, rideOy + 1.6 + accel + rumble * 0.7, eZ);
        _v3d.set(ox, rideOy + 1.5, eZ);
        this.camera.lookAt(_v3d);
        this.camera.updateMatrixWorld();
        if (this.elevatorTimer >= rideDur) {
          this.currentHouseFloor = this.elevatorTargetFloor;
          this.elevatorCabinFloor = this.elevatorTargetFloor;
          this.positionHouseInteriorAtWorld(this.elevatorTargetFloor);
          this.houseInterior.setActiveFloor(this.elevatorTargetFloor);
          this.houseInterior.setElevatorDisplay(this.elevatorTargetFloor, 'none');
          this.houseInterior.setElevatorDial(this.elevatorTargetFloor);
          audio.playCatch('common');
          this.elevatorState = 'exiting';
          this.elevatorTimer = 0;
          this.emitHud();
        }
        return;
      }

      if (this.elevatorState === 'exiting') {
        const openDur = 0.52;
        const walkDur = 0.85;
        const closeDur = 0.42;
        if (this.elevatorTimer <= openDur) {
          const t = Math.min(1, this.elevatorTimer / openDur);
          this.elevatorDoorOpen = t;
          this.houseInterior.setElevatorDoors(t);
          this.camera.position.set(cabinX, oy + 1.6, eZ);
          _v3d.set(ox, oy + 1.5, eZ);
          this.camera.lookAt(_v3d);
        } else if (this.elevatorTimer <= openDur + walkDur) {
          const t = Math.min(1, (this.elevatorTimer - openDur) / walkDur);
          const ease = 1 - Math.pow(1 - t, 3);
          const cx = THREE.MathUtils.lerp(cabinX, landX, ease);
          const bob = Math.sin(t * Math.PI * 2.5) * 0.04;
          this.camera.position.set(cx, oy + 1.6 + bob, eZ);
          _v3d.set(ox + 2.0, oy + 1.5, eZ);
          this.camera.lookAt(_v3d);
          this.houseInterior.setElevatorDoors(1);
        } else {
          const t = Math.min(1, (this.elevatorTimer - openDur - walkDur) / closeDur);
          this.elevatorDoorOpen = 1 - t;
          this.houseInterior.setElevatorDoors(this.elevatorDoorOpen);
          this.camera.position.set(landX, oy + 1.6, eZ);
          _v3d.set(ox + 2.0, oy + 1.5, eZ);
          this.camera.lookAt(_v3d);
        }
        this.camera.updateMatrixWorld();

        if (this.elevatorTimer >= openDur + walkDur + closeDur) {
          this.housePosX = -6.35;
          this.housePosZ = this.houseInterior.elevatorPos.z;
          this.cameraYaw = -Math.PI / 2; // Facing East into the newly reached floor!
          this.cameraPitch = -0.05;
          this.elevatorState = 'idle';
          this.elevatorTimer = 0;
          this.houseInterior.setElevatorDoors(0);
          const names = [
            '', 'Гостиная', 'Кухня', 'Мастерская', 'Баня и зал', 'Чилл-зона',
            'Трофейный зал', 'Кузня', 'Оранжерея', 'Морской музей', 'Крыша',
          ];
          this.showNotice(`${this.currentHouseFloor} этаж — ${names[this.currentHouseFloor]}`, 2.0);
          this.emitHud();
        }
        return;
      }
    }

    // Update interactive proximity inside the 2x mansion across all 5 floors
    const dElev = Math.hypot(this.housePosX - this.houseInterior.elevatorPos.x, this.housePosZ - this.houseInterior.elevatorPos.z);
    if (dElev < 2.6) {
      this.nearHouseSpot = 'elevator';
    } else if (this.currentHouseFloor === 1) {
      const dBed = Math.hypot(this.housePosX - this.houseInterior.bedPos.x, this.housePosZ - this.houseInterior.bedPos.z);
      const dDoor = Math.hypot(this.housePosX - this.houseInterior.doorPos.x, this.housePosZ - this.houseInterior.doorPos.z);
      const dWb = Math.hypot(this.housePosX - this.houseInterior.workbenchPos.x, this.housePosZ - this.houseInterior.workbenchPos.z);
      const dFp = Math.hypot(this.housePosX - this.houseInterior.fireplacePos.x, this.housePosZ - this.houseInterior.fireplacePos.z);
      const dClk = Math.hypot(this.housePosX - this.houseInterior.clockPos.x, this.housePosZ - this.houseInterior.clockPos.z);
      const dCh = Math.hypot(this.housePosX - this.houseInterior.chestPos.x, this.housePosZ - this.houseInterior.chestPos.z);
      if (this.save.house?.hasBed && dBed < 2.9) this.nearHouseSpot = 'bed';
      else if (dDoor < 2.5) this.nearHouseSpot = 'door';
      else if (this.save.house?.hasStove && dFp < 2.9) this.nearHouseSpot = 'fireplace';
      else if (dClk < 2.2) this.nearHouseSpot = 'clock';
      else if (this.save.house?.hasChest && dCh < 2.4) this.nearHouseSpot = 'chest';
      else if (dWb < 2.7) this.nearHouseSpot = 'workbench';
      else this.nearHouseSpot = 'none';
    } else if (this.currentHouseFloor === 3) {
      const dAq = Math.hypot(this.housePosX - this.houseInterior.aquariumPos.x, this.housePosZ - this.houseInterior.aquariumPos.z);
      if (this.save.house?.hasAquarium && dAq < 3.6) this.nearHouseSpot = 'aquarium';
      else this.nearHouseSpot = 'station';
    } else if (this.currentHouseFloor === 5) {
      const dSofa = Math.hypot(this.housePosX - this.houseInterior.sofaPos.x, this.housePosZ - this.houseInterior.sofaPos.z);
      const dVinyl = Math.hypot(this.housePosX - this.houseInterior.vinylPos.x, this.housePosZ - this.houseInterior.vinylPos.z);
      if (dSofa < 3.2) this.nearHouseSpot = 'chill_sofa';
      else if (dVinyl < 2.4) this.nearHouseSpot = 'vinyl';
      else this.nearHouseSpot = 'station';
    } else if (this.currentHouseFloor === 7) {
      const dHammer = Math.hypot(this.housePosX - 0.2, this.housePosZ - (-4.0));
      if (this.save.house?.hasPowerHammer && dHammer < 3.0) this.nearHouseSpot = 'forge_hammer';
      else this.nearHouseSpot = 'station';
    } else if (this.currentHouseFloor === 9) {
      const dSonar = Math.hypot(this.housePosX - (-3.4), this.housePosZ - 2.2);
      if (this.save.house?.hasSonarTable && dSonar < 2.9) this.nearHouseSpot = 'sonar_table';
      else this.nearHouseSpot = 'station';
    } else if (this.currentHouseFloor === 10) {
      const dFw = Math.hypot(this.housePosX - 4.5, this.housePosZ - 3.6);
      if (this.save.house?.hasFireworkLauncher && dFw < 2.9) this.nearHouseSpot = 'fireworks';
      else this.nearHouseSpot = 'station';
    } else {
      this.nearHouseSpot = 'station';
    }
  }

  /**
   * Solid axis-aligned furniture & wall collision resolver for all 5 2x-sized house floors.
   */
  private resolveHouseCollisions(rawX: number, rawZ: number): { x: number; z: number } {
    const r = 0.42;
    let x = Math.max(-HOUSE_WALK_X, Math.min(HOUSE_WALK_X, rawX));
    let z = Math.max(-HOUSE_WALK_Z, Math.min(HOUSE_WALK_Z, rawZ));

    const pushBox = (cx: number, cz: number, hw: number, hd: number) => {
      const ex = hw + r;
      const ez = hd + r;
      const dx = x - cx;
      const dz = z - cz;
      if (Math.abs(dx) < ex && Math.abs(dz) < ez) {
        const ox = ex - Math.abs(dx);
        const oz = ez - Math.abs(dz);
        if (ox < oz) x += dx >= 0 ? ox : -ox;
        else z += dz >= 0 ? oz : -oz;
      }
    };

    const pushCircle = (cx: number, cz: number, rad: number) => {
      const minD = rad + r;
      const dx = x - cx;
      const dz = z - cz;
      const d = Math.hypot(dx, dz);
      if (d < minD) {
        if (d > 0.001) {
          x = cx + (dx / d) * minD;
          z = cz + (dz / d) * minD;
        } else {
          x = cx + minD;
        }
      }
    };

    const h = this.save.house;
    const fl = this.currentHouseFloor;

    if (fl === 1) {
      pushBox(6.8, 1.4, 0.78, 1.6); // Workbench
      pushBox(-4.2, 6.65, 0.5, 0.35); // Grandfather clock
      if (h?.hasBed) pushBox(-5.6, -4.3, 1.65, 1.35);
      if (h?.hasTable) pushBox(0.2, -1.2, 1.95, 1.35);
      if (h?.hasChest) pushBox(6.6, 5.4, 0.75, 1.15);
      if (h?.hasStove) pushBox(5.6, -6.25, 1.75, 1.0);
      pushBox(4.5, -2.55, 1.4, 0.65); // Chesterfield sofa
    } else if (fl === 2) {
      pushBox(-0.4, -6.2, 5.9, 0.7); // North marble counter
      pushBox(-2.2, -1.6, 2.55, 0.92); // Kitchen island
      if (h?.hasDiningSet) pushBox(1.2, 2.2, 2.85, 1.35);
      if (h?.hasCupboard) pushBox(7.6, -1.0, 0.7, 2.15);
    } else if (fl === 3) {
      if (h?.hasMasterBench) pushBox(-5.2, -5.6, 1.95, 0.72);
      if (h?.hasRodRack) pushBox(7.4, -2.2, 0.52, 2.15);
      if (h?.hasAnvil) pushBox(-3.2, 3.8, 0.62, 0.4);
      if (h?.hasAquarium) pushBox(0.4, -5.85, 3.35, 0.78);
      if (h?.hasTrophyCase) pushBox(4.5, 4.2, 1.95, 0.58);
    } else if (fl === 4) {
      if (h?.hasSauna) pushBox(-5.2, -5.3, 2.35, 1.35);
      if (h?.hasHotTub) pushCircle(3.8, -3.6, 2.65);
      if (h?.hasTreadmill) pushBox(-2.2, 3.6, 0.66, 1.42);
      if (h?.hasLoungeChair) pushBox(2.6, 3.2, 0.85, 1.35);
      if (h?.hasBookshelf) pushBox(7.6, 2.2, 0.48, 2.25);
    } else if (fl === 5) {
      pushBox(0.3, 1.6, 2.95, 0.72); // Main velvet sofa
      pushBox(-1.98, 0.05, 0.68, 1.25); // Sofa L wing left
      pushBox(2.58, 0.05, 0.68, 1.25); // Sofa L wing right
      pushBox(0.3, -1.35, 1.35, 0.72); // Coffee table
      pushBox(6.2, 3.6, 0.7, 1.15); // Vinyl console
      if (h?.hasTelescope) pushCircle(-3.4, -4.4, 0.75);
      if (h?.hasJuiceBar) pushBox(5.4, -2.0, 1.0, 2.2);
      if (h?.hasRadio) pushBox(-6.4, -3.5, 0.65, 0.45);
    } else if (fl === 6) {
      if (h?.hasTrophyPedestals) {
        pushCircle(-3.4, -3.5, 0.85);
        pushCircle(0, -3.5, 0.85);
        pushCircle(3.4, -3.5, 0.85);
      }
    } else if (fl === 7) {
      if (h?.hasForgeFurnace) pushBox(-4.2, -5.2, 1.75, 1.05);
      if (h?.hasPowerHammer) pushBox(0.2, -4.2, 0.95, 0.72);
      if (h?.hasGemCutter) pushBox(4.6, -4.2, 1.4, 0.8);
      if (h?.hasCoolingTank) pushCircle(-4.2, 2.2, 1.05);
      if (h?.hasStoneShelf) pushBox(4.2, 2.4, 1.95, 0.48);
    } else if (fl === 8) {
      if (h?.hasIndoorWaterfall) pushCircle(0, -3.5, 3.15);
      if (h?.hasFlowerBeds) {
        pushBox(-3.4, 1.2, 1.35, 0.65);
        pushBox(3.4, 1.2, 1.35, 0.65);
      }
      if (h?.hasTeaGazebo) pushCircle(0, 3.6, 0.92);
    } else if (fl === 9) {
      if (h?.hasAbyssTank) pushBox(-1.6, -5.2, 3.55, 0.88);
      if (h?.hasSonarTable) pushCircle(-3.4, 2.2, 1.28);
    } else if (fl === 10) {
      if (h?.hasBigTelescope) pushCircle(3.8, -3.8, 0.96);
      if (h?.hasSkyJacuzzi) pushCircle(1.2, 3.6, 1.78);
      if (h?.hasWeatherRadar) pushCircle(5.8, 0.2, 0.6);
      if (h?.hasBeaconTower) pushCircle(-5.8, -5.2, 0.48);
    }

    x = Math.max(-HOUSE_WALK_X, Math.min(HOUSE_WALK_X, x));
    z = Math.max(-HOUSE_WALK_Z, Math.min(HOUSE_WALK_Z, z));
    return { x, z };
  }

  private handleStarvationFaint() {
    this.isSittingOnSofa = false;
    this.resetFishing();
    this.inBoat = false;
    this.playerHp = 60;
    this.hunger = 35;
    this.thirst = 35;
    this.energy = 50;
    this.joy = Math.max(20, this.joy - 15);
    this.px = this.world.spawnX;
    this.py = this.world.spawnY;
    this.vx = 0;
    this.vy = 0;
    if (this.houseSceneState === 'inside') {
      this.housePosX = 0;
      this.housePosZ = 2.0;
    }
    this.callbacks.onSurvivalSave(Math.round(this.hunger), Math.round(this.thirst), Math.round(this.energy), Math.round(this.joy));
    audio.playEscape();
    this.showNotice('Вы потеряли сознание от голода/жажды! Вас спасли и вернули на берег', 4.5);
    this.emitHud();
  }

  private isNightDangerTime(): boolean {
    return this.timeOfDay >= 0.86 || this.timeOfDay < 0.18;
  }

  private getTile(tx: number, ty: number): GroundTile {
    if (!this.world) return GroundTile.GRASS;
    const cx = Math.max(0, Math.min(this.world.cols - 1, Math.floor(tx)));
    const cy = Math.max(0, Math.min(this.world.rows - 1, Math.floor(ty)));
    return this.world.tiles[cy * this.world.cols + cx] as GroundTile;
  }

  private canStandAt(wx: number, wy: number): boolean {
    const b = this.getWorldBoundsRect(false);
    if (wx < b.minX || wy < b.minY || wx > b.maxX || wy > b.maxY) {
      return false;
    }
    const pad = 6;
    for (const [x, y] of [
      [wx - pad, wy - pad],
      [wx + pad, wy - pad],
      [wx - pad, wy + pad],
      [wx + pad, wy + pad],
    ]) {
      const tile = this.getTile(x / TILE, y / TILE);
      if (this.season === 'winter') {
        if (tile === GroundTile.BRIDGE_POST) return false;
      } else if (!isWalkableTile(tile)) {
        return false;
      }
    }
    if (this.builtWorld) {
      for (const col of this.builtWorld.colliders) {
        if (Math.hypot(wx - col.x, wy - col.y) < col.r) return false;
      }
      // Solid tree trunk collision
      for (const rec of this.builtWorld.treeRecords) {
        if (rec.chopped) continue;
        if (Math.hypot(wx - rec.prop.x, wy - rec.prop.y) < (rec.isBig ? 22 : 15)) return false;
      }
      // Solid giant mineable rock collision
      for (const rock of this.builtWorld.bigRockRecords) {
        if (rock.broken) continue;
        if (Math.hypot(wx - rock.x, wy - rock.y) < rock.radius) return false;
      }
    }
    return true;
  }

  private resolveSolidPushOut() {
    if (!this.builtWorld) return;
    for (const col of this.builtWorld.colliders) {
      const dx = this.px - col.x;
      const dy = this.py - col.y;
      const d = Math.hypot(dx, dy);
      if (d < col.r) {
        const nx = d > 0.001 ? dx / d : 1;
        const ny = d > 0.001 ? dy / d : 0;
        const tx = col.x + nx * (col.r + 1.5);
        const ty = col.y + ny * (col.r + 1.5);
        if (isWalkableTile(this.getTile(tx / TILE, ty / TILE))) {
          const b = this.getWorldBoundsRect(false);
          this.px = THREE.MathUtils.clamp(tx, b.minX, b.maxX);
          this.py = THREE.MathUtils.clamp(ty, b.minY, b.maxY);
        }
      }
    }
  }

  private getWorldBoundsRect(_isBoat: boolean) {
    // Exact crisp axis-aligned rectangle boundary reaching all the way to the expanded sea edges!
    const marginTiles = 1.5;
    const minX = marginTiles * TILE;
    const minY = marginTiles * TILE;
    const maxX = (this.world.cols - marginTiles) * TILE;
    const maxY = (this.world.rows - marginTiles) * TILE;
    return { minX, minY, maxX, maxY };
  }

  private canBoatFloatAt(wx: number, wy: number): boolean {
    const b = this.getWorldBoundsRect(true);
    if (wx < b.minX || wx > b.maxX || wy < b.minY || wy > b.maxY) {
      return false;
    }
    const pad = 6; // symmetric square hull check so N/S/E/W borders feel identical
    for (const [x, y] of [
      [wx - pad, wy - pad],
      [wx + pad, wy - pad],
      [wx - pad, wy + pad],
      [wx + pad, wy + pad],
    ]) {
      if (!isWaterTile(this.getTile(x / TILE, y / TILE))) return false;
    }
    return true;
  }

  private updatePlayer(dt: number) {
    const left = this.keys.has('KeyA') || this.keys.has('ArrowLeft') || this.virtualInput.left;
    const right = this.keys.has('KeyD') || this.keys.has('ArrowRight') || this.virtualInput.right;
    const up = this.keys.has('KeyW') || this.keys.has('ArrowUp') || this.virtualInput.up;
    const down = this.keys.has('KeyS') || this.keys.has('ArrowDown') || this.virtualInput.down;

    let sx = (right ? 1 : 0) - (left ? 1 : 0) + this.virtualVecX;
    let sy = (down ? 1 : 0) - (up ? 1 : 0) + this.virtualVecY;
    const rawLen = Math.hypot(sx, sy);
    if (rawLen > 1) {
      sx /= rawLen;
      sy /= rawLen;
    }

    const cosY = Math.cos(this.cameraYaw);
    const sinY = Math.sin(this.cameraYaw);
    const ix = sx * cosY + sy * sinY;
    const iy = -sx * sinY + sy * cosY;

    const canMove = this.fishingPhase === 'idle';

    if (this.inBoat) {
      const boat = this.getBoat();
      const seaBoost = this.water.type === 'ocean' ? 1.95 : this.water.type === 'sea' ? 1.45 : 1.0;
      const targetVx = canMove && rawLen > 0.04 ? ix * boat.speed * seaBoost : 0;
      const targetVy = canMove && rawLen > 0.04 ? iy * boat.speed * seaBoost : 0;
      this.boatVx = THREE.MathUtils.damp(this.boatVx, targetVx, 3.8, dt);
      this.boatVy = THREE.MathUtils.damp(this.boatVy, targetVy, 3.8, dt);

      const drift = this.water.type === 'river' && canMove ? 10 / boat.stability : 0;
      const nx = this.boatX + this.boatVx * dt;
      const ny = this.boatY + (this.boatVy + drift) * dt;
      const b = this.getWorldBoundsRect(true);
      const hitBoundary =
        nx <= b.minX || nx >= b.maxX || ny <= b.minY || ny >= b.maxY;
      const clampedX = THREE.MathUtils.clamp(nx, b.minX, b.maxX);
      const clampedY = THREE.MathUtils.clamp(ny, b.minY, b.maxY);
      if (this.canBoatFloatAt(clampedX, this.boatY)) this.boatX = clampedX;
      else this.boatVx = 0;
      if (this.canBoatFloatAt(this.boatX, clampedY)) this.boatY = clampedY;
      else this.boatVy = 0;
      if (hitBoundary && this.boundaryNoticeTimer <= 0) {
        this.boundaryNoticeTimer = 3.0;
        this.showNotice(
          this.water.type === 'ocean'
            ? 'Граница открытого океана — дальше хода нет'
            : this.water.type === 'sea'
              ? 'Граница открытого моря — дальше хода нет'
              : 'Граница водоёма',
          2.0,
        );
      }

      const spd = Math.hypot(this.boatVx, this.boatVy);
      this.moving = spd > 6;
      if (this.moving) {
        this.hasManualWaterAim = false;
        this.boatYaw = this.dampAngle(this.boatYaw, Math.atan2(this.boatVx, this.boatVy), 5, dt);
        this.boatWakeTimer -= dt;
        if (this.boatWakeTimer <= 0) {
          this.boatWakeTimer = boat.engineKind === 'motor' || boat.engineKind === 'cruiser' ? 0.1 : 0.2;
          this.spawnRipple(this.boatX, this.boatY, boat.engineKind === 'cruiser' ? 1.4 : 0.95);
        }
      }
      this.px = this.boatX;
      this.py = this.boatY;
      this.canDisembark = this.findNearestLand(this.boatX, this.boatY) !== null;
      this.nearSpot = 'none';
      return;
    }

    // Smooth acceleration & friction walking physics + Shift sprint & fatigue!
    const wantSprint = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.virtualSprint;
    const hasNeeds = this.hunger > 0 && this.thirst > 0;
    const canSprint = canMove && rawLen > 0.08 && wantSprint && this.energy > 4 && hasNeeds;
    this.isSprinting = canSprint;
    const fitMult = 1 + (this.save.fitnessLevel || 0) * 0.14;
    if (canSprint) {
      this.energy = Math.max(0, this.energy - (11 / fitMult) * dt);
      this.thirst = Math.max(0, this.thirst - 0.45 * dt);
      this.hunger = Math.max(0, this.hunger - 0.22 * dt);
    } else if (rawLen <= 0.04) {
      const rec = hasNeeds ? 4.2 : 1.0;
      this.energy = Math.min(100, this.energy + rec * dt);
    } else {
      const rec = hasNeeds ? 1.0 : 0.2;
      this.energy = Math.min(100, this.energy + rec * dt);
    }
    const baseSpeed = hasNeeds ? 82 : 56;
    const walkSpeed = canSprint ? baseSpeed * 1.65 : baseSpeed;
    const targetVx = canMove && rawLen > 0.04 ? ix * walkSpeed : 0;
    const targetVy = canMove && rawLen > 0.04 ? iy * walkSpeed : 0;
    this.vx = THREE.MathUtils.damp(this.vx, targetVx, 11, dt);
    this.vy = THREE.MathUtils.damp(this.vy, targetVy, 11, dt);

    const nx = this.px + this.vx * dt;
    const ny = this.py + this.vy * dt;
    if (this.canStandAt(nx, this.py)) this.px = nx;
    else this.vx = 0;
    if (this.canStandAt(this.px, ny)) this.py = ny;
    else this.vy = 0;
    this.resolveSolidPushOut();

    const spd = Math.hypot(this.vx, this.vy);
    this.moving = spd > 6;
    if (this.moving) {
      this.hasManualWaterAim = false;
      this.playerYaw = this.dampAngle(this.playerYaw, Math.atan2(this.vx, this.vy), 12, dt);
      this.walkAnim += dt * (6.5 + (spd / 82) * 4.5);
    }

    // Generous interactive zone detection so E & touch buttons always trigger cleanly!
    const candidates: { id: HudSnapshot['nearSpot']; d: number; r: number }[] = [
      { id: 'house', d: Math.hypot(this.px - this.world.houseZone.x, this.py - this.world.houseZone.y), r: Math.max(this.world.houseZone.r, 92) },
      { id: 'market', d: Math.hypot(this.px - this.world.marketZone.x, this.py - this.world.marketZone.y), r: Math.max(this.world.marketZone.r, 82) },
      { id: 'tackle', d: Math.hypot(this.px - this.world.tackleZone.x, this.py - this.world.tackleZone.y), r: Math.max(this.world.tackleZone.r, 102) },
      { id: 'atlas', d: Math.hypot(this.px - this.world.atlasZone.x, this.py - this.world.atlasZone.y), r: Math.max(this.world.atlasZone.r, 74) },
      { id: 'worms', d: Math.hypot(this.px - this.world.wormZone.x, this.py - this.world.wormZone.y), r: Math.max(this.world.wormZone.r, 70) },
    ];
    if (this.hasBoat()) {
      candidates.push({ id: 'boat', d: Math.hypot(this.px - this.boatX, this.py - this.boatY), r: 80 });
    }
    let bestSpot: HudSnapshot['nearSpot'] = 'none';
    let bestD = Infinity;
    for (const c of candidates) {
      if (c.d <= c.r && c.d < bestD) {
        bestD = c.d;
        bestSpot = c.id;
      }
    }
    let nearTree: WorldProp | null = null;
    let nearBig = false;
    if (this.builtWorld) {
      let bestTD = 52;
      for (const rec of this.builtWorld.treeRecords) {
        if (rec.chopped) continue;
        const d = Math.hypot(rec.prop.x - this.px, rec.prop.y - this.py);
        if (d < bestTD) {
          bestTD = d;
          nearTree = rec.prop;
          nearBig = rec.isBig;
        }
      }
    }
    this.nearTreeRef = nearTree;
    this.nearTreeIsBig = nearBig;
    let nearRock: BigRockRecord | null = null;
    if (this.builtWorld) {
      let bestRD = 78;
      for (const r of this.builtWorld.bigRockRecords) {
        if (r.broken) continue;
        const d = Math.hypot(r.x - this.px, r.y - this.py);
        if (d < bestRD) {
          bestRD = d;
          nearRock = r;
        }
      }
    }
    this.nearRockRef = nearRock;
    if (bestSpot === 'none' && nearRock && (this.toolMode === 'pickaxe' || !nearTree)) bestSpot = 'rock';
    else if (bestSpot === 'none' && nearTree) bestSpot = 'tree';
    this.nearSpot = bestSpot;
  }

  private dampAngle(current: number, target: number, lambda: number, dt: number): number {
    let diff = ((target - current + Math.PI) % (Math.PI * 2)) - Math.PI;
    if (diff < -Math.PI) diff += Math.PI * 2;
    return current + diff * (1 - Math.exp(-lambda * dt));
  }

  // --- Gear helpers ---
  private hasEquippedRod(): boolean {
    return Boolean(this.save?.equippedRodId && ROD_BY_ID[this.save.equippedRodId] && this.save.ownedRodIds.includes(this.save.equippedRodId));
  }
  private getRod(): RodSpec {
    return ROD_BY_ID[this.save?.equippedRodId] || ROD_BY_ID['rod_bamboo'];
  }
  private getAxe() {
    return AXE_BY_ID[this.save?.equippedAxeId || 'axe_basic'] || AXE_BY_ID['axe_basic'];
  }
  private hasEquippedReel(): boolean {
    return Boolean(this.save?.equippedReelId && REEL_BY_ID[this.save.equippedReelId] && this.save.ownedReelIds.includes(this.save.equippedReelId));
  }
  private getReel(): ReelSpec {
    return REEL_BY_ID[this.save?.equippedReelId] || REEL_BY_ID['reel_basic'];
  }
  private getActiveLine(): LineSpec | null {
    const id = this.save?.equippedLineId;
    if (!id || (this.save.lines[id] || 0) <= 0) return null;
    return LINE_BY_ID[id] || null;
  }
  private getActiveBait(): BaitSpec | null {
    const b = BAIT_BY_ID[this.save?.equippedBaitId];
    if (!b) return null;
    const rod = this.getRod();
    if (rod.kind === 'float') return b.kind === 'bait' && (this.save.baits[b.id] || 0) > 0 ? b : null;
    return b.kind !== 'bait' && this.save.ownedLureIds.includes(b.id) ? b : null;
  }
  private hasBoat(): boolean {
    const id = this.save?.equippedBoatId;
    return Boolean(id && BOAT_BY_ID[id] && this.save?.ownedBoatIds?.includes(id));
  }
  private getBoat(): BoatSpec {
    return BOAT_BY_ID[this.save?.equippedBoatId] || BOAT_BY_ID['boat_raft'];
  }

  // --- Fishing Physics & Explicit Missing-Gear Notices ---
  private onFishingPress(fromPointer: boolean) {
    if (this.toolMode === 'axe') {
      this.triggerChop();
      return;
    }
    if (this.toolMode === 'pickaxe') {
      this.triggerMine();
      return;
    }
    if (this.toolMode === 'auger') {
      this.drillHoleNow();
      return;
    }
    if (this.fishingPhase === 'idle') {
      if (!this.hasEquippedRod()) {
        this.showNotice('Нет удилища! Купите в магазине снастей', 3.0);
        audio.playEscape();
        return;
      }
      if (!this.hasEquippedReel()) {
        this.showNotice('Нет катушки! Купите в магазине снастей', 3.0);
        audio.playEscape();
        return;
      }
      if (!this.getActiveLine()) {
        this.showNotice('Нет лески! Купите в магазине снастей', 3.0);
        audio.playEscape();
        return;
      }
      if (!this.getActiveBait()) {
        const rod = this.getRod();
        this.showNotice(
          rod.kind === 'spinning'
            ? 'Нужна блесна или воблер! Выберите в садке или купите'
            : 'Нет наживки! Купите в магазине или накопайте червей',
          3.2,
        );
        audio.playEscape();
        return;
      }
      this.computeAimDirection();
      this.fishingPhase = 'charging';
      this.castPower = 0.25;
      this.castDir = 1;
      this.emitHud();
    } else if (this.fishingPhase === 'waiting' || this.fishingPhase === 'nibble') {
      this.resetFishing();
    } else if (this.fishingPhase === 'retrieving') {
      this.didTwitchThisCast = true;
      this.twitchKickTimer = 0.24;
    } else if (this.fishingPhase === 'bite') {
      this.hookFish();
    }
  }

  private onFishingRelease() {
    if (this.fishingPhase === 'charging') {
      this.launchCast();
    }
  }

  private computeAimDirection() {
    // Only honor click-point aim in third-person when within reasonable range; NEVER pull a boat cast 300m back to shore!
    if (this.cameraMode === 'third_person' && this.hasManualWaterAim) {
      const dx = this.manualAimX - this.px;
      const dy = this.manualAimY - this.py;
      const len = Math.hypot(dx, dy);
      if (len > 4 && len < 180) {
        this.aimX = dx / len;
        this.aimY = dy / len;
        this.playerYaw = Math.atan2(this.aimX, this.aimY);
        return;
      }
      this.hasManualWaterAim = false;
    }
    // Cast strictly along current camera look direction in 1st person (or forward in 3rd)
    let fx = -Math.sin(this.cameraYaw);
    let fy = -Math.cos(this.cameraYaw);
    if (this.cameraMode === 'third_person') {
      fx = Math.sin(this.playerYaw);
      fy = Math.cos(this.playerYaw);
    }
    const probeX = this.px + fx * 64;
    const probeY = this.py + fy * 64;
    if (!this.inBoat && !isWaterTile(this.getTile(probeX / TILE, probeY / TILE))) {
      const wx = this.world.waterCenterX - this.px;
      const wy = this.world.waterCenterY - this.py;
      const wl = Math.hypot(wx, wy) || 1;
      fx = wx / wl;
      fy = wy / wl;
    }
    this.aimX = fx;
    this.aimY = fy;
    this.playerYaw = Math.atan2(fx, fy);
  }

  private launchCast() {
    if (this.season === 'winter') {
      const hole = this.findNearestIceHole(this.px, this.py, 54);
      if (!hole) {
        this.showNotice('Толстый лёд! Пробурите лунку буром или подойдите к готовой', 2.8);
        return;
      }
      this.bobStartX = this.px;
      this.bobStartY = this.py;
      this.bobTargetX = hole.x;
      this.bobTargetY = hole.y;
      this.bobX = this.px;
      this.bobY = this.py;
      this.castFlightT = 0.65; // Quick crisp drop straight into the ice hole!
      this.didTwitchThisCast = false;
      this.spinIdleTimer = 0;
      this.castWhipPower = 0.4;
      this.castWhipTimer = 0.25;
      this.syncLureAppearance();
      this.fishingPhase = 'casting';
      audio.playCast();
      this.emitHud();
      return;
    }
    const rod = this.getRod();
    const dist = (48 + this.castPower * 104) * Math.min(1.45, rod.castPower);
    const tx = Math.max(TILE, Math.min((this.world.cols - 2) * TILE, this.px + this.aimX * dist));
    const ty = Math.max(TILE, Math.min((this.world.rows - 2) * TILE, this.py + this.aimY * dist));

    this.bobStartX = this.px;
    this.bobStartY = this.py;
    this.bobTargetX = tx;
    this.bobTargetY = ty;
    this.bobX = this.px;
    this.bobY = this.py;
    this.castFlightT = 0;
    this.didTwitchThisCast = false;
    this.spinIdleTimer = 0;
    this.castWhipPower = this.castPower;
    this.castWhipTimer = 0.42;
    this.syncLureAppearance();
    this.fishingPhase = 'casting';
    audio.playCast();
    this.emitHud();
  }

  private updateFishing(dt: number) {
    if (this.fishingPhase === 'charging') {
      this.castPower += this.castDir * dt * 1.15;
      if (this.castPower >= 1) {
        this.castPower = 1;
        this.castDir = -1;
      } else if (this.castPower <= 0.15) {
        this.castPower = 0.15;
        this.castDir = 1;
      }
      return;
    }

    if (this.fishingPhase === 'casting') {
      this.castFlightT += dt * 1.8;
      const t = Math.min(1, this.castFlightT);
      this.bobX = this.bobStartX + (this.bobTargetX - this.bobStartX) * t;
      this.bobY = this.bobStartY + (this.bobTargetY - this.bobStartY) * t;
      if (t >= 1) {
        if (!isWaterTile(this.getTile(this.bobX / TILE, this.bobY / TILE))) {
          this.showNotice('Бросайте в воду!', 2.0);
          this.resetFishing();
          return;
        }
        this.spawnRipple(this.bobX, this.bobY, 1.35);
        this.spawnDrops(this.bobX * WORLD_UNIT, 0.25, this.bobY * WORLD_UNIT, 8, this.splashMat);
        audio.playSplash(0.55);
        const rod = this.getRod();
        const bait = this.getActiveBait();
        if (rod.kind === 'spinning') {
          this.fishingPhase = 'retrieving';
          this.retrieveProgress = 1;
          this.lureDepthM = Math.min(this.water.depthMeters, Math.max(0.5, this.water.depthMeters * 0.45));
          const wMult = getWeatherBiteMult(this.weather) * (this.save?.activePetId === 'pet_otter' ? 1.18 : 1.0);
          this.waitTimer = (1.4 + Math.random() * 1.8) / wMult;
        } else {
          this.fishingPhase = 'waiting';
          this.nibbleCount = 0;
          const bMult = (bait?.biteSpeedMult || 1) * getWeatherBiteMult(this.weather) * (this.save?.activePetId === 'pet_otter' ? 1.18 : 1.0);
          this.waitTimer = (2.1 + Math.random() * 2.8) / bMult;
        }
        this.emitHud();
      }
      return;
    }

    if (this.fishingPhase === 'waiting') {
      this.bobDip = Math.sin(this.elapsed * 3.5) * 0.03;
      this.waitTimer -= dt;
      if (this.waitTimer <= 0) {
        if (this.nibbleCount < 1 && Math.random() < 0.65) {
          this.nibbleCount += 1;
          this.fishingPhase = 'nibble';
          this.waitTimer = 0.55 + Math.random() * 0.5;
          this.spawnRipple(this.bobX, this.bobY, 0.85);
          audio.playSplash(0.28);
        } else {
          this.fishingPhase = 'bite';
          this.biteWindow = 2.6;
          this.spawnRipple(this.bobX, this.bobY, 1.5);
          audio.playBiteAlert();
          this.showNotice('КЛЮЁТ! Подсекайте!', 2.2);
        }
        this.emitHud();
      }
      return;
    }

    if (this.fishingPhase === 'nibble') {
      this.bobDip = -0.09 + Math.sin(this.elapsed * 18) * 0.05;
      this.waitTimer -= dt;
      if (this.waitTimer <= 0) {
        this.fishingPhase = 'bite';
        this.biteWindow = 2.5;
        this.spawnRipple(this.bobX, this.bobY, 1.45);
        audio.playBiteAlert();
        this.showNotice('КЛЮЁТ! Подсекайте!', 2.2);
        this.emitHud();
      }
      return;
    }

    if (this.fishingPhase === 'retrieving') {
      const reel = this.getReel();
      const speedNorm = this.retrieveSpeed / 30;
      const activelyReeling = this.lmbDown;
      if (activelyReeling) {
        this.spinIdleTimer = 0;
        const moveBack = (0.08 + speedNorm * 0.24) * (reel.speedMult || 1);
        this.retrieveProgress -= moveBack * dt;
        this.retrieveStyle = this.retrieveSpeed > 22 ? 'surface' : this.retrieveSpeed < 7 ? 'bottom' : 'steady';
        this.bobX = this.px + (this.bobTargetX - this.px) * Math.max(0, this.retrieveProgress);
        this.bobY = this.py + (this.bobTargetY - this.py) * Math.max(0, this.retrieveProgress);
        const maxD = this.water.depthMeters;
        this.lureDepthM = Math.max(0.4, Math.min(maxD, maxD * (1 - speedNorm * 0.78)));
        this.waitTimer -= dt * (1.2 + speedNorm * 0.6);
        this.reelTickTimer -= dt;
        if (this.reelTickTimer <= 0) {
          this.reelTickTimer = 0.22 - speedNorm * 0.1;
          audio.playReelTick(0.18 + speedNorm * 0.2);
        }
        if (Math.random() < 0.08) this.spawnRipple(this.bobX, this.bobY, 0.55);

        // Animate active spinning lure
        const spinRate = 8 + speedNorm * 14;
        this.lureRig.spinnerBlade.rotation.z += dt * spinRate * 2.2;
        this.lureRig.spoonMesh.rotation.y = Math.sin(this.elapsed * spinRate) * 0.55;
        this.lureRig.wobblerGroup.rotation.y = Math.sin(this.elapsed * (spinRate * 0.85)) * 0.28;
        this.lureRig.wobblerGroup.rotation.z = Math.sin(this.elapsed * (spinRate * 1.1)) * 0.12;
      } else {
        // Spinning rule: no fish may bite while the lure sits still!
        this.retrieveStyle = 'pause';
        this.lureDepthM = Math.min(this.water.depthMeters, this.lureDepthM + dt * 0.55);
        this.spinIdleTimer += dt;
        if (this.spinIdleTimer >= 1.6) {
          this.spinIdleTimer = -2.2;
          this.showNotice('Тяните катушку (ЛКМ)! На стоячую приманку не клюёт', 2.4);
        }
        this.lureRig.wobblerGroup.rotation.y *= 0.9;
        this.lureRig.wobblerGroup.rotation.z *= 0.9;
        this.lureRig.spoonMesh.rotation.y *= 0.9;
      }

      if (this.retrieveProgress <= 0.08) {
        this.resetFishing();
        return;
      }
      if (activelyReeling && this.waitTimer <= 0) {
        this.fishingPhase = 'bite';
        this.biteWindow = 2.4;
        this.spawnRipple(this.bobX, this.bobY, 1.5);
        audio.playBiteAlert();
        this.showNotice('ПОКЛЁВКА! Подсекайте!', 2.2);
        this.emitHud();
      }
      return;
    }

    if (this.fishingPhase === 'bite') {
      this.bobDip = -0.22 + Math.sin(this.elapsed * 26) * 0.06;
      this.biteWindow -= dt;
      if (this.biteWindow <= 0) {
        this.showNotice('Упустили поклёвку', 1.5);
        this.resetFishing();
      }
      return;
    }

    if (this.fishingPhase === 'fighting') {
      const rod = this.getRod();
      const reel = this.getReel();
      const line = this.getActiveLine();
      const lineRes = line?.tensionResistance || 1.0;

      this.surgeTimer -= dt;
      if (this.surgeTimer <= 0) {
        this.fishPulling = !this.fishPulling;
        this.surgeTimer = this.fishPulling ? 0.65 + Math.random() * 0.95 : 1.0 + Math.random() * 1.1;
      }

      const maxLoad = Math.max(this.rodLoad, this.reelLoad, this.lineLoad);
      const overload = Math.max(0, maxLoad - 0.85);
      // Normalized resistance so high-tier gear does NOT kill overload tension (fixes 500kg fish vs 460kg drag!)
      const resist = THREE.MathUtils.clamp(Math.sqrt(Math.max(0.4, lineRes * rod.control * 0.22)), 0.72, 1.45);
      if (this.lmbDown) {
        // Underpowered tackle struggles hard to gain ground against heavy fish
        const reelEff = (0.28 + Math.min(1.6, reel.reelPower * 0.36)) / Math.max(0.75, Math.pow(maxLoad, 1.15));
        const pullGain = this.fishPulling
          ? maxLoad > 1.0
            ? -overload * 0.22 // Fish actually rips line off an overloaded reel!
            : reelEff * 0.14
          : reelEff * 0.72;
        this.fishProgress += pullGain * dt;

        // Tension spikes rapidly on fish surges & sharply amplifies with overload
        const surgeTension = this.fishPulling
          ? (0.46 + maxLoad * 0.58 + overload * 1.65) / resist
          : (0.14 + maxLoad * 0.22 + overload * 0.55) / resist;
        this.tension += surgeTension * dt;

        this.reelTickTimer -= dt;
        if (this.reelTickTimer <= 0) {
          this.reelTickTimer = Math.max(0.055, 0.14 - maxLoad * 0.045);
          audio.playReelTick(this.tension);
        }
      } else {
        // When letting off the reel: even idle drag feels real strain if the fish exceeds drag limit!
        if (this.fishPulling && maxLoad > 1.05) {
          this.tension += overload * 0.62 * dt;
        } else {
          this.tension -= (this.fishPulling ? 0.24 : 0.48) * dt;
        }
        this.fishProgress -= (this.fishPulling ? 0.14 + overload * 0.26 : 0.028) * dt;
      }

      this.tension = Math.max(0, Math.min(1.05, this.tension));
      this.bobX = this.px + (this.bobTargetX - this.px) * Math.max(0.05, 1 - this.fishProgress * 0.88);
      this.bobY = this.py + (this.bobTargetY - this.py) * Math.max(0.05, 1 - this.fishProgress * 0.88);
      if (Math.random() < (this.fishPulling ? 0.2 : 0.07)) {
        this.spawnRipple(this.bobX, this.bobY, this.fishPulling ? 1.25 : 0.7);
      }

      if (this.lmbDown) {
        this.energy = Math.max(0, this.energy - 1.6 * dt);
        this.thirst = Math.max(0, this.thirst - 0.3 * dt);
      }

      // Dramatic Giant Fish BOAT-PULL mechanic! Huge/overloaded fish physically tow & tip the boat underwater!
      if (this.inBoat) {
        const fishW = this.hookedCatch?.weightKg || 0;
        const isMonsterPull = maxLoad >= 0.85 || fishW >= 80;
        if (isMonsterPull && (this.tension >= 0.68 || maxLoad >= 1.12)) {
          const prevDanger = this.boatPullDanger;
          const pullRate =
            (maxLoad >= 1.15 ? 0.25 : 0.13) * (this.fishPulling ? 1.4 : 0.72) +
            Math.max(0, this.tension - 0.8) * 0.35;
          this.boatPullDanger = Math.min(1.0, this.boatPullDanger + pullRate * dt);

          // Physically tow the boat across the water toward the monster!
          const dx = this.bobTargetX - this.px;
          const dy = this.bobTargetY - this.py;
          const dist = Math.hypot(dx, dy);
          if (dist > 14) {
            const towSpd = (36 + this.boatPullDanger * 85) * (this.fishPulling ? 1.35 : 0.8);
            const nx = this.px + (dx / dist) * towSpd * dt;
            const ny = this.py + (dy / dist) * towSpd * dt;
            if (isWaterTile(this.getTile(nx / TILE, ny / TILE))) {
              this.px = nx;
              this.py = ny;
              this.boatX = nx;
              this.boatY = ny;
            }
          }
          if (Math.random() < 0.28) {
            this.spawnDrops(this.boatX * WORLD_UNIT, 0.2, this.boatY * WORLD_UNIT, 2, this.splashMat);
          }
          if (prevDanger < 0.18 && this.boatPullDanger >= 0.18) {
            this.showNotice('⚠️ МОНСТР ТЯНЕТ ЛОДКУ! [Q] — обрезать леску!', 2.6);
          }
        } else {
          this.boatPullDanger = Math.max(0, this.boatPullDanger - dt * 0.2);
        }

        if (this.boatPullDanger >= 1.0) {
          this.startDrowningAnimation();
          return;
        }
      } else {
        this.boatPullDanger = 0;
      }

      if (this.tension >= 1.0) {
        // If rod/line gives out while a monster is already dragging the boat down -> capsize & drown!
        if (this.inBoat && (this.boatPullDanger >= 0.55 || maxLoad >= 1.15)) {
          this.startDrowningAnimation();
          return;
        }
        // Whichever part took the highest relative pull/load ALWAYS breaks at 100% tension!
        if (this.weakestPart === 'line') this.snapLine();
        else if (this.weakestPart === 'rod') this.breakRod();
        else this.breakReel();
        return;
      }
      if (this.fishProgress <= 0) {
        this.escapeFish('Рыба ушла!');
        return;
      }
      if (this.fishProgress >= 1) this.finishCatch();
      return;
    }

    if (this.fishingPhase === 'caught' || this.fishingPhase === 'escaped') {
      this.resultTimer -= dt;
      if (this.resultTimer <= 0) this.resetFishing();
    }
  }

  private computeLoads(weightKg: number, strength: number) {
    const rod = this.getRod();
    const reel = this.getReel();
    const line = this.getActiveLine();
    const lineKg = line?.strengthKg || 3.5;
    const reelMaxKg = reel.maxDragKg ?? reel.reelPower * 6.5;
    this.rodLoad = Math.max(0, weightKg / Math.max(1, rod.maxFishKg));
    this.reelLoad = Math.max(0, (weightKg * 0.88 + strength * 0.55) / Math.max(2, reelMaxKg));
    this.lineLoad = Math.max(0, weightKg / Math.max(0.8, lineKg));
    this.weakestPart =
      this.lineLoad >= this.rodLoad && this.lineLoad >= this.reelLoad ? 'line' : this.rodLoad >= this.reelLoad ? 'rod' : 'reel';
  }

  private hookFish() {
    const bait = this.getActiveBait();
    const castTile = this.getTile(this.bobX / TILE, this.bobY / TILE);
    const depthRatio = castTile === GroundTile.WATER_DEEP ? 1.0 : castTile === GroundTile.WATER_MID ? 0.62 : 0.25;
    const rod = this.getRod();
    const targetDepthM = rod.kind === 'spinning' ? this.lureDepthM : this.floatDepthM;
    const shoreInfo = this.getShoreDistanceAtWorld(this.bobX, this.bobY);
    const telescopeActive = Date.now() < (this.save.telescopeBuffUntil ?? 0);
    const effectiveShoreRatio = telescopeActive ? Math.min(1, shoreInfo.ratio + 0.18) : shoreInfo.ratio;

    const roll = rollFishCatch(
      this.water,
      this.timeOfDay,
      this.save.equippedRodId,
      bait?.id || 'bait_worm',
      this.retrieveSpeed,
      this.getDepthZoneFromDepth(targetDepthM),
      this.didTwitchThisCast,
      depthRatio,
      effectiveShoreRatio,
      this.weather,
    );
    const best = this.save.codex[roll.species.id]?.bestWeightKg || 0;
    roll.caught.isRecord = roll.caught.weightKg > best;

    this.hookedSpecies = roll.species;
    this.hookedCatch = roll.caught;
    this.computeLoads(roll.caught.weightKg, roll.species.strength);
    const maxLoad = Math.max(this.rodLoad, this.reelLoad, this.lineLoad);

    this.fishingPhase = 'fighting';
    this.tension = Math.min(0.62, 0.12 + maxLoad * 0.16);
    this.fishProgress = 0.24;
    this.fishPulling = maxLoad > 1.6;
    this.surgeTimer = 0.8 + Math.random() * 0.9;
    this.spawnRipple(this.bobX, this.bobY, 1.8);
    this.spawnDrops(this.bobX * WORLD_UNIT, 0.3, this.bobY * WORLD_UNIT, 10, this.splashMat);
    audio.playSplash(0.9);
    if (maxLoad > 1.35) this.showNotice(`Снасть перегружена! (${roll.caught.weightKg} кг)`, 2.4);
    this.emitHud();
  }

  private finishCatch() {
    if (!this.hookedSpecies || !this.hookedCatch) {
      this.resetFishing();
      return;
    }
    const bait = this.getActiveBait();
    if (bait && !bait.reusable) this.callbacks.onBaitConsumed(bait.id);

    const sp = this.hookedSpecies;
    const caught = this.hookedCatch;
    this.jumpFish = { x: this.bobX, y: this.bobY, sx: this.bobX, sy: this.bobY, t: 0 };
    (this.jumpFishMesh.material as THREE.MeshStandardMaterial).color.set(sp.primaryColor);
    this.spawnDrops(this.bobX * WORLD_UNIT, 0.35, this.bobY * WORLD_UNIT, 14, this.splashMat);
    audio.playCatch(sp.rarity);
    this.fishingPhase = 'caught';
    this.resultTimer = 0.65;
    this.joy = Math.min(100, this.joy + 6);
    this.callbacks.onFishCaught(sp, caught);
    this.showNotice(`Поймано: ${sp.name} (${caught.weightKg} кг)`, 2.6);
  }

  private snapLine() {
    const activeLine = this.getActiveLine();
    audio.playEscape();
    this.fishingPhase = 'escaped';
    this.resultTimer = 0.7;
    if (activeLine) this.callbacks.onLineSnap(activeLine.id);
    this.callbacks.onFishEscaped('Леска порвалась!');
    this.showNotice(`Леска порвалась от натяжения (${Math.round(this.lineLoad * 100)}%)! Купите новую`, 3.4);
  }

  private breakRod() {
    const rod = this.getRod();
    audio.playEscape();
    this.fishingPhase = 'escaped';
    this.resultTimer = 0.8;
    if (this.hasEquippedRod()) this.callbacks.onRodBreak(rod.id);
    this.callbacks.onFishEscaped('Удилище сломалось!');
    this.showNotice(`Сломалось удилище: ${rod.name} (${Math.round(this.rodLoad * 100)}%)! Купите новое`, 3.6);
  }

  private breakReel() {
    const reel = this.getReel();
    audio.playEscape();
    this.fishingPhase = 'escaped';
    this.resultTimer = 0.8;
    if (this.hasEquippedReel()) this.callbacks.onReelBreak(reel.id);
    this.callbacks.onFishEscaped('Катушка сломалась!');
    this.showNotice(`Сломалась катушка: ${reel.name} (${Math.round(this.reelLoad * 100)}%)! Купите новую`, 3.6);
  }

  private escapeFish(reason: string) {
    audio.playEscape();
    this.fishingPhase = 'escaped';
    this.resultTimer = 0.55;
    this.callbacks.onFishEscaped(reason);
    this.showNotice(reason, 2.2);
  }

  private resetFishing() {
    this.fishingPhase = 'idle';
    this.tension = 0;
    this.fishProgress = 0;
    this.fishPulling = false;
    this.hookedSpecies = null;
    this.hookedCatch = null;
    this.bobDip = 0;
    this.spinIdleTimer = 0;
    this.boatPullDanger = 0;
    this.lureRig.group.visible = false;
    this.fishingLine.visible = false;
    this.playerRig.updateRodBend(0);
    this.fpRig.updateRodBend(0);
  }

  private updateNightThreats(dt: number) {
    if (this.seaDevilCooldown > 0) this.seaDevilCooldown = Math.max(0, this.seaDevilCooldown - dt);
    const danger = this.isNightDangerTime();

    if (this.inBoat && danger) {
      if (this.seaDevilCooldown <= 0 && !this.seaDevilActive && !this.seaDevilDevourActive) {
        const prevT = this.seaDevilAttackTimer;
        this.seaDevilAttackTimer += dt;
        const bx3 = this.px * WORLD_UNIT;
        const bz3 = this.py * WORLD_UNIT;

        if (prevT < 1.8 && this.seaDevilAttackTimer >= 1.8) {
          this.showNotice('Опасность! В темноте под лодкой сверкает огонёк Морского чёрта — срочно на берег!', 3.6);
          this.spawnRipple(this.px, this.py, 2.2);
          audio.playSplash(0.55);
        }

        // Stalking phase: eerie glowing cyan lure circles just beneath the black waves!
        if (this.seaDevilAttackTimer >= 1.8 && this.seaDevilAttackTimer < 5.2) {
          const orbitT = (this.seaDevilAttackTimer - 1.8) * 1.65;
          const dist = THREE.MathUtils.lerp(7.8, 5.2, (this.seaDevilAttackTimer - 1.8) / 3.4);
          this.seaDevilMesh.visible = true;
          this.seaDevilMesh.scale.setScalar(1.0);
          this.seaDevilMesh.position.set(
            bx3 + Math.cos(orbitT) * dist,
            -1.08 + Math.sin(this.elapsed * 5.2) * 0.14,
            bz3 + Math.sin(orbitT) * dist,
          );
          this.seaDevilMesh.lookAt(bx3, 0.2, bz3);
          const sdRefs = this.seaDevilMesh.userData.seaDevilRefs as SeaDevilAnimRefs | undefined;
          if (sdRefs) {
            sdRefs.tailGroup.rotation.y = Math.sin(this.elapsed * 9) * 0.28;
            sdRefs.lureGroup.rotation.z = Math.sin(this.elapsed * 6) * 0.12;
            sdRefs.glowHalo.lookAt(this.camera.position);
          }
          if (Math.random() < dt * 2.2) {
            this.spawnRipple(this.seaDevilMesh.position.x / WORLD_UNIT, this.seaDevilMesh.position.z / WORLD_UNIT, 1.3);
          }
        }

        if (this.seaDevilAttackTimer >= 5.2) {
          // Launch the dramatic leap-and-devour cinematic straight in front of the player's camera!
          this.camera.getWorldDirection(_v3a);
          _v3a.y = 0;
          if (_v3a.lengthSq() < 0.001) _v3a.set(0, 0, -1);
          _v3a.normalize();
          const leapDist = 8.4;
          this.seaDevilOriginX = bx3 + _v3a.x * leapDist;
          this.seaDevilOriginZ = bz3 + _v3a.z * leapDist;
          this.seaDevilTargetX = bx3;
          this.seaDevilTargetZ = bz3;
          this.seaDevilBaseY = Math.max(1.45, this.camera.position.y);
          this.seaDevilAngle = Math.atan2(_v3a.x, _v3a.z);
          this.seaDevilActive = true;
          this.seaDevilDevourActive = true;
          this.seaDevilDevourTimer = 0;
          this.seaDevilDevourBiteFired = false;
          this.seaDevilDevourText = 'МОРСКОЙ ЧЁРТ ВЫПРЫГИВАЕТ ИЗ БЕЗДНЫ!';
          this.seaDevilMesh.visible = true;
          this.seaDevilMesh.position.set(this.seaDevilOriginX, -1.8, this.seaDevilOriginZ);
          this.spawnRipple(this.seaDevilOriginX / WORLD_UNIT, this.seaDevilOriginZ / WORLD_UNIT, 3.2);
          this.spawnDrops(this.seaDevilOriginX, 0.2, this.seaDevilOriginZ, 18, this.splashMat);
          audio.playAnglerAttack('leap');
        }
      }
      return;
    } else if (!this.seaDevilDevourActive) {
      this.seaDevilAttackTimer = 0;
      this.seaDevilActive = false;
      this.seaDevilMesh.visible = false;
    }

    if (!danger) {
      if (this.beasts.length > 0) {
        for (const b of this.beasts) this.scene.remove(b.mesh);
        this.beasts = [];
      }
      this.playerHp = Math.min(100, this.playerHp + dt * 6);
      return;
    }

    this.beastSpawnTimer -= dt;
    if (this.beastSpawnTimer <= 0 && this.beasts.length < 2) {
      this.beastSpawnTimer = 6.5;
      const a = Math.random() * Math.PI * 2;
      const bx = this.px + Math.cos(a) * 190;
      const by = this.py + Math.sin(a) * 190;
      if (this.canStandAt(bx, by)) {
        const mesh = buildBeastRig();
        this.scene.add(mesh);
        this.beasts.push({ mesh, wx: bx, wy: by, hitCd: 0 });
        audio.playWolfGrowl(false);
      }
    }

    for (let i = this.beasts.length - 1; i >= 0; i--) {
      const b = this.beasts[i];
      if (b.hitCd > 0) b.hitCd -= dt;
      const dx = this.px - b.wx;
      const dy = this.py - b.wy;
      const d = Math.hypot(dx, dy) || 1;
      const lungeSpeed = d < 42 ? 78 : 58;
      b.wx += (dx / d) * lungeSpeed * dt;
      b.wy += (dy / d) * lungeSpeed * dt;

      const groundY = getWalkSurfaceY(this.world, b.wx, b.wy);
      const refs = b.mesh.userData.wolfRefs as WolfAnimRefs | undefined;
      if (refs) {
        refs.phase += dt * (d < 42 ? 14.5 : 10.5);
        const s = Math.sin(refs.phase);
        const c = Math.cos(refs.phase);
        // Realistic galloping stride (front/back bound + subtle spine bounce & pitch)
        refs.legFL.rotation.x = s * 0.62;
        refs.legFR.rotation.x = Math.sin(refs.phase + 0.55) * 0.62;
        refs.legBL.rotation.x = -s * 0.58;
        refs.legBR.rotation.x = -Math.sin(refs.phase + 0.55) * 0.58;
        refs.bodyGroup.position.y = 0.72 + Math.abs(s) * 0.085;
        refs.bodyGroup.rotation.x = c * 0.075;
        refs.headGroup.rotation.x = -c * 0.055 + (d < 50 ? 0.14 : 0);
        // Snarling open jaw when chasing close, wider when biting
        refs.jawGroup.rotation.x = d < 55 ? 0.22 + Math.max(0, Math.sin(refs.phase * 1.4)) * 0.26 : 0.08;
        refs.tailGroup.rotation.y = Math.sin(refs.phase * 0.8) * 0.28;
        refs.tailGroup.rotation.x = -0.45 + Math.cos(refs.phase) * 0.09;
      }

      b.mesh.position.set(b.wx * WORLD_UNIT, groundY, b.wy * WORLD_UNIT);
      b.mesh.rotation.y = Math.atan2(dx, dy);
      if (d < 20 && b.hitCd <= 0) {
        const hasDog = this.save?.activePetId === 'pet_dog';
        b.hitCd = hasDog ? 2.2 : 1.6;
        this.playerHp -= hasDog ? 13 : 24;
        if (refs) refs.jawGroup.rotation.x = 0.56;
        audio.playWolfGrowl(true);
        if (this.playerHp <= 0) {
          this.playerHp = 100;
          this.px = this.world.spawnX;
          this.py = this.world.spawnY;
          for (const bb of this.beasts) this.scene.remove(bb.mesh);
          this.beasts = [];
          this.callbacks.onBeastAttack();
          this.emitHud();
          return;
        }
      }
    }
  }

  private spawnRipple(wx: number, wy: number, scale = 1.0) {
    if (this.ripples.length > 26) return;
    const mesh = new THREE.Mesh(this.rippleGeo, this.rippleMat);
    mesh.position.set(wx * WORLD_UNIT, 0.05, wy * WORLD_UNIT);
    mesh.scale.setScalar(scale * 0.4);
    this.scene.add(mesh);
    this.ripples.push({ mesh, age: 0, maxAge: 1.05, baseScale: scale });
  }

  private spawnDrops(x3: number, y3: number, z3: number, count: number, mat: THREE.MeshBasicMaterial) {
    for (let i = 0; i < count && this.drops.length < 70; i++) {
      const mesh = new THREE.Mesh(this.dropGeo, mat);
      mesh.position.set(x3, y3, z3);
      this.scene.add(mesh);
      this.drops.push({
        mesh,
        vx: (Math.random() - 0.5) * 4.5,
        vy: 2.8 + Math.random() * 3.5,
        vz: (Math.random() - 0.5) * 4.5,
        age: 0,
        maxAge: 0.45 + Math.random() * 0.25,
      });
    }
  }

  private updateFX(dt: number) {
    for (let i = this.ripples.length - 1; i >= 0; i--) {
      const r = this.ripples[i];
      r.age += dt;
      if (r.age >= r.maxAge) {
        this.scene.remove(r.mesh);
        this.ripples.splice(i, 1);
      } else {
        r.mesh.scale.setScalar(r.baseScale * (0.45 + (r.age / r.maxAge) * 2.2));
      }
    }
    for (let i = this.drops.length - 1; i >= 0; i--) {
      const d = this.drops[i];
      d.age += dt;
      if (d.age >= d.maxAge) {
        this.scene.remove(d.mesh);
        this.drops.splice(i, 1);
      } else {
        d.vy -= 11 * dt;
        d.mesh.position.x += d.vx * dt;
        d.mesh.position.y += d.vy * dt;
        d.mesh.position.z += d.vz * dt;
        d.mesh.scale.setScalar(Math.max(0.05, 1 - d.age / d.maxAge));
      }
    }
    if (this.jumpFish) {
      this.jumpFish.t += dt * 1.9;
      if (this.jumpFish.t >= 1) {
        this.jumpFish = null;
        this.jumpFishMesh.visible = false;
      } else {
        const t = this.jumpFish.t;
        const wx = this.jumpFish.sx + (this.px - this.jumpFish.sx) * t;
        const wy = this.jumpFish.sy + (this.py - this.jumpFish.sy) * t;
        this.jumpFishMesh.visible = true;
        this.jumpFishMesh.position.set(wx * WORLD_UNIT, 0.25 + Math.sin(t * Math.PI) * 3.1, wy * WORLD_UNIT);
        this.jumpFishMesh.rotation.y += dt * 8;
        this.jumpFishMesh.rotation.x = Math.cos(t * Math.PI) * -0.9;
      }
    }

    if (this.shakingTrees.size > 0 && this.builtWorld?.treeCanopyMesh) {
      let dirty = false;
      const style = this.country.treeStyle;
      const cY = style === 'pine' ? 3.15 : style === 'cypress' ? 2.8 : style === 'palm' ? 2.45 : style === 'bamboo' ? 3.5 : style === 'cactus' ? 1.75 : 2.95;
      for (const [rec, t] of this.shakingTrees) {
        const next = t - dt;
        if (rec.chopped || next <= 0) {
          this.shakingTrees.delete(rec);
          if (!rec.chopped) {
            _dummy.position.set(rec.x, rec.y + cY * rec.baseScale, rec.z);
            _dummy.rotation.set(0, rec.rotY, 0);
            _dummy.scale.setScalar(rec.baseScale);
            _dummy.updateMatrix();
            this.builtWorld.treeCanopyMesh.setMatrixAt(rec.canopyIndex, _dummy.matrix);
            dirty = true;
          }
        } else {
          this.shakingTrees.set(rec, next);
          const wobble = Math.sin(next * 55) * 0.14;
          _dummy.position.set(rec.x + wobble, rec.y + cY * rec.baseScale, rec.z);
          _dummy.rotation.set(0, rec.rotY, wobble * 0.6);
          _dummy.scale.setScalar(rec.baseScale);
          _dummy.updateMatrix();
          this.builtWorld.treeCanopyMesh.setMatrixAt(rec.canopyIndex, _dummy.matrix);
          dirty = true;
        }
      }
      if (dirty) this.builtWorld.treeCanopyMesh.instanceMatrix.needsUpdate = true;
    }

    if (this.weatherPoints.visible) {
      const px3 = this.px * WORLD_UNIT;
      const pz3 = this.py * WORLD_UNIT;
      const pos = this.weatherGeo.attributes.position as THREE.BufferAttribute;
      const fall = this.weather === 'storm' ? 25 : this.weather === 'rain' ? 18 : this.weather === 'snow' ? 3.2 : this.weather === 'petals' ? 2.0 : 0.0;
      const activeCount = Math.min(pos.count, this.weatherGeo.drawRange.count || pos.count);
      for (let i = 0; i < activeCount; i++) {
        let x = this.weatherPositions[i * 3];
        let y = this.weatherPositions[i * 3 + 1];
        let z = this.weatherPositions[i * 3 + 2];
        if (fall > 0) {
          y -= fall * dt;
          x += (this.weather === 'storm' ? -7.5 : this.weather === 'petals' ? Math.sin(this.elapsed * 2 + i) * 1.4 : this.weather === 'rain' ? -1.8 : 0.5) * dt;
          if (y < 0) y = 16;
        } else {
          x += Math.sin(this.elapsed * 0.8 + i) * 0.6 * dt;
          y += Math.cos(this.elapsed * 1.2 + i * 2) * 0.35 * dt;
          if (y < 0.8) y = 1.0;
          if (y > 6) y = 5.5;
        }
        if (x < -22) x += 44;
        if (x > 22) x -= 44;
        if (z < -22) z += 44;
        if (z > 22) z -= 44;
        this.weatherPositions[i * 3] = x;
        this.weatherPositions[i * 3 + 1] = y;
        this.weatherPositions[i * 3 + 2] = z;
        pos.setXYZ(i, px3 + x, y, pz3 + z);
      }
      pos.needsUpdate = true;
    }
  }

  private updateAtmosphere() {
    const pal = this.country.palette;
    _skyDay.set(pal.skyDayBot);
    _skySunset.set(pal.skySunsetBot);
    _skyNight.set(pal.skyNightBot);

    const t = this.timeOfDay;
    if (t >= 0.25 && t < 0.68) {
      _skyOut.copy(_skyDay);
      this.sunLight.intensity = 1.85;
      _sunColor.setHex(0xfff1d6);
      this.hemiLight.intensity = 0.86;
      _hemiSky.setHex(0xaed4ff);
      _hemiGround.setHex(0x4b5c3d);
    } else if (t >= 0.68 && t < 0.85) {
      const f = (t - 0.68) / 0.17;
      _skyOut.copy(_skyDay).lerp(_skySunset, f);
      this.sunLight.intensity = THREE.MathUtils.lerp(1.85, 1.05, f);
      _sunColor.setHex(0xffb470);
      this.hemiLight.intensity = THREE.MathUtils.lerp(0.86, 0.52, f);
      _hemiSky.setHex(0xffc99e);
      _hemiGround.setHex(0x3a2e2c);
    } else if (t >= 0.85 || t < 0.18) {
      _skyOut.copy(_skyNight);
      this.sunLight.intensity = 0.44;
      _sunColor.setHex(0x7ca2db);
      this.hemiLight.intensity = 0.38;
      _hemiSky.setHex(0x38507d);
      _hemiGround.setHex(0x141d26);
    } else {
      const f = (t - 0.18) / 0.07;
      _skyOut.copy(_skyNight).lerp(_skyDay, f);
      this.sunLight.intensity = THREE.MathUtils.lerp(0.44, 1.85, f);
      _sunColor.setHex(0xffd9a8);
      this.hemiLight.intensity = THREE.MathUtils.lerp(0.38, 0.86, f);
      _hemiSky.setHex(0x9bc4f2);
      _hemiGround.setHex(0x3d4d38);
    }

    if (this.weather === 'storm') {
      _skyOut.lerp(_skyStorm, 0.62);
      this.sunLight.intensity *= 0.42;
      this.hemiLight.intensity *= 0.55;
      this.fog.density = 0.019;
      if (this.stormFlash > 0) {
        _skyOut.lerp(_skyLightning, this.stormFlash * 0.55);
        this.hemiLight.intensity += this.stormFlash * 1.1;
      }
    } else if (this.weather === 'rain' || this.weather === 'mist') {
      _skyOut.lerp(_skyRain, 0.35);
      this.fog.density = this.weather === 'mist' ? 0.017 : 0.0125;
    } else {
      this.fog.density = 0.0085;
    }

    (this.scene.background as THREE.Color).copy(_skyOut);
    this.fog.color.copy(_skyOut);
    this.sunLight.color.copy(_sunColor);
    this.hemiLight.color.copy(_hemiSky);
    this.hemiLight.groundColor.copy(_hemiGround);

    if (this.builtWorld && this.houseSceneState === 'none') {
      const sunAngle = (t - 0.25) * Math.PI * 2;
      const cx = this.world.cols / 2;
      const cz = this.world.rows / 2;
      const skyR = Math.max(this.world.cols, this.world.rows) * 0.55;
      const sunX = Math.cos(sunAngle) * skyR;
      const sunY = Math.max(12, Math.sin(sunAngle) * 58 + 18);
      const sunZ = -skyR * 0.45;
      this.builtWorld.skyDisc.position.set(cx + sunX, sunY, cz + sunZ);
      const isNight = this.isNightDangerTime();
      (this.builtWorld.skyDisc.material as THREE.MeshBasicMaterial).color.setHex(
        isNight ? 0xdbe8ff : 0xfff0c2,
      );

      // Update sky dome gradient, clouds, stars, northern lights & water sky-reflection
      _v3b.set(sunX, sunY, sunZ).normalize();
      const skyU = this.builtWorld.skyUniforms;
      const topHex = isNight ? pal.skyNightTop : t >= 0.68 && t < 0.85 ? pal.skySunsetTop : pal.skyDayTop;
      const nightFactor = isNight ? 1.0 : t >= 0.68 && t < 0.85 ? (t - 0.68) / 0.17 : 0.0;
      skyU.uHorizonColor.value.copy(_skyOut);
      skyU.uTopColor.value.set(topHex);
      skyU.uNightFactor.value = nightFactor;
      skyU.uSunDir.value.copy(_v3b);
      skyU.uSunColor.value.copy(_sunColor);

      this.builtWorld.sunGlow.material.color.set(isNight ? 0x9ec0ff : _sunColor.getHex());
      this.builtWorld.sunGlow.material.opacity = isNight ? 0.45 : 0.72;
      this.builtWorld.sunGlow.scale.setScalar(isNight ? 24 : 34);

      // Tint clouds softly by sun/sunset/night so they blend naturally into the sky
      const isSunset = t >= 0.68 && t < 0.85;
      this.builtWorld.cloudMat.color.setHex(
        isNight ? 0x26324d : isSunset ? 0xffc6a3 : 0xf4f9ff,
      );
      this.builtWorld.cloudMat.opacity = isNight ? 0.36 : 0.68;

      // Dynamic golden glow on shore & pier lanterns (brighter at dusk/night!)
      const lBoost = 0.25 + nightFactor * 1.1;
      for (const lg of this.builtWorld.lanternGlows) {
        (lg.material as THREE.SpriteMaterial).opacity = Math.min(0.92, 0.18 + nightFactor * 0.72);
        const sc = 1.9 + nightFactor * 1.45;
        lg.scale.set(sc, sc, 1);
      }
      for (const ll of this.builtWorld.lanternLights) {
        ll.intensity = 2.0 + nightFactor * 14.0;
      }

      // Warm amber fireflies at dusk/night, subtle sunlit pollen motes by day
      const moteMat = this.builtWorld.ambientMotes.material as THREE.PointsMaterial;
      moteMat.color.setHex(nightFactor > 0.35 ? 0xd9ff73 : 0xfff0b0);
      moteMat.opacity = Math.min(0.92, 0.28 + nightFactor * 0.65);
      moteMat.size = 0.68 + nightFactor * 0.45;
      this.rimLight.intensity = 0.24 + (1 - nightFactor) * 0.28 * lBoost;

      const wu = this.builtWorld.waterUniforms;
      wu.uSunDir.value.copy(_v3b);
      wu.uSunColor.value.copy(_sunColor);
      wu.uHorizonColor.value.copy(_skyOut);
      wu.uSkyTopColor.value.set(topHex);
      wu.uFogColor.value.copy(_skyOut);
      wu.uFogDensity.value = this.fog.density;
    }
  }

  private updateTransforms(_dt: number) {
    const px3 = this.px * WORLD_UNIT;
    const pz3 = this.py * WORLD_UNIT;
    const py3 = this.inBoat ? 0.56 + Math.sin(this.elapsed * 2.5) * 0.045 : getWalkSurfaceY(this.world, this.px, this.py);

    this.playerRig.group.position.set(px3, py3, pz3);
    this.playerRig.group.rotation.y = this.playerYaw;
    this.playerRig.shadowPlane.visible = !this.inBoat;

    const swing = this.moving && !this.inBoat ? Math.sin(this.walkAnim) * 0.55 : 0;
    this.playerRig.leftLeg.rotation.x = swing;
    this.playerRig.rightLeg.rotation.x = -swing;

    // Animate BOTH 3rd-person rig and 1st-person viewmodel with rich expressive kinematics!
    const bobWalkX = this.moving && !this.inBoat ? Math.sin(this.walkAnim * 0.5) * 0.022 : Math.sin(this.elapsed * 1.4) * 0.004;
    const bobWalkY = this.moving && !this.inBoat ? Math.abs(Math.cos(this.walkAnim)) * 0.022 : Math.sin(this.elapsed * 1.9) * 0.006;
    this.fpRig.group.position.set(bobWalkX, -bobWalkY, 0);

    // Reset lateral rod sway smoothly toward resting hand posture
    this.fpRig.rodGroup.rotation.y = THREE.MathUtils.damp(this.fpRig.rodGroup.rotation.y, -0.14, 12, 0.016);
    this.fpRig.rodGroup.rotation.z = THREE.MathUtils.damp(this.fpRig.rodGroup.rotation.z, 0.05, 12, 0.016);

    if (this.chopAnimTimer > 0) {
      const p = 1 - this.chopAnimTimer / 0.28;
      const swingA = p < 0.35 ? -Math.sin((p / 0.35) * (Math.PI / 2)) * 0.65 : Math.sin(((p - 0.35) / 0.65) * Math.PI) * 1.45 - 0.2;
      this.playerRig.rightArm.rotation.x = -swingA * 1.1;
      this.fpRig.axeGroup.rotation.x = 0.24 - swingA * 0.95;
      this.fpRig.axeGroup.rotation.z = -0.08 + swingA * 0.25;
    } else if (this.mineAnimTimer > 0) {
      const p = 1 - this.mineAnimTimer / 0.28;
      const swingP = p < 0.38 ? -Math.sin((p / 0.38) * (Math.PI / 2)) * 0.8 : Math.sin(((p - 0.38) / 0.62) * Math.PI) * 1.6 - 0.22;
      this.playerRig.rightArm.rotation.x = -swingP * 1.15;
      this.fpRig.pickaxeGroup.rotation.x = 0.24 - swingP * 1.05;
      this.fpRig.pickaxeGroup.rotation.z = -0.08 + swingP * 0.22;
    } else if (this.castWhipTimer > 0) {
      // Dynamic forward rod whip & overshoot harmonic rebound on cast release!
      const p = 1 - this.castWhipTimer / 0.42;
      const whip = p < 0.38
        ? THREE.MathUtils.lerp(-0.46 * this.castWhipPower, 0.78, p / 0.38)
        : Math.cos(((p - 0.38) / 0.62) * Math.PI * 1.8) * 0.48 * Math.pow(1 - p, 1.3);
      this.playerRig.rightArm.rotation.x = whip * 1.1;
      this.playerRig.updateRodBend(whip * 0.72);
      this.fpRig.updateRodBend(whip * 0.92, Math.sin(p * Math.PI) * 0.14);
      this.fpRig.rodGroup.rotation.z = 0.05 - whip * 0.1;
    } else if (this.fishingPhase === 'charging') {
      // Smooth wind-up anticipation pulling rod back & flexed with stored energy
      const wind = this.castPower;
      this.playerRig.rightArm.rotation.x = -wind * 1.05;
      this.playerRig.updateRodBend(-0.22 * wind);
      this.fpRig.updateRodBend(-0.38 * wind, -wind * 0.08);
      this.fpRig.rodGroup.rotation.y = -0.14 - wind * 0.16;
      this.fpRig.rodGroup.rotation.z = 0.05 - wind * 0.12;
      this.fpRig.axeGroup.rotation.x = 0.24;
    } else if (this.fishingPhase === 'retrieving') {
      if (this.lmbDown) {
        const spinRate = 7.5 + (this.retrieveSpeed / 30) * 16;
        this.reelCrankAngle += 0.016 * spinRate;
        this.fpRig.reelCrankPivot.rotation.x = this.reelCrankAngle;
        this.fpRig.reelRotorPivot.rotation.z = -this.reelCrankAngle * 1.6;
        const pulse = Math.sin(this.reelCrankAngle) * 0.048;
        const side = Math.cos(this.reelCrankAngle) * 0.032;
        this.playerRig.rightArm.rotation.x = -0.14 + pulse;
        this.playerRig.updateRodBend(0.16 + pulse);
        this.fpRig.updateRodBend(0.18 + pulse, side * 1.4);
        this.fpRig.rodGroup.rotation.y = -0.14 + side;
      } else {
        this.playerRig.rightArm.rotation.x = -0.06;
        this.playerRig.updateRodBend(0.06);
        this.fpRig.updateRodBend(0.07);
      }
      if (this.twitchKickTimer > 0) {
        const kick = Math.sin((this.twitchKickTimer / 0.24) * Math.PI);
        this.fpRig.rodGroup.rotation.y -= kick * 0.26;
        this.fpRig.updateRodBend(0.32 * kick, -kick * 0.42);
      }
    } else if (this.fishingPhase === 'fighting') {
      const surgeShake = this.fishPulling ? Math.sin(this.elapsed * 30) * 0.072 : Math.sin(this.elapsed * 9) * 0.018;
      const lateralPull = this.fishPulling ? Math.sin(this.elapsed * 5.2) * 0.34 : Math.sin(this.elapsed * 2.1) * 0.12;
      const bend = Math.min(1.08, 0.3 + this.tension * 0.8 + surgeShake);
      if (this.lmbDown && !this.fishPulling) {
        this.reelCrankAngle += 0.016 * 14;
        this.fpRig.reelCrankPivot.rotation.x = this.reelCrankAngle;
        this.fpRig.reelRotorPivot.rotation.z = -this.reelCrankAngle * 1.6;
      }
      this.playerRig.rightArm.rotation.x = -0.25 + surgeShake;
      this.playerRig.updateRodBend(bend);
      this.fpRig.updateRodBend(bend, lateralPull);
      this.fpRig.rodGroup.rotation.z = 0.05 + surgeShake * 0.32;
      this.fpRig.axeGroup.rotation.x = 0.24;
    } else if (this.fishingPhase === 'bite') {
      const shake = Math.sin(this.elapsed * 32) * 0.11;
      this.playerRig.rightArm.rotation.x = shake;
      this.playerRig.updateRodBend(0.4 + shake);
      this.fpRig.updateRodBend(0.42 + shake, Math.cos(this.elapsed * 24) * 0.18);
    } else {
      const idleWave = Math.sin(this.elapsed * 1.6) * 0.02;
      this.playerRig.rightArm.rotation.x = 0;
      this.playerRig.updateRodBend(idleWave);
      this.fpRig.updateRodBend(idleWave, Math.sin(this.elapsed * 1.1) * 0.025);
      this.fpRig.axeGroup.rotation.x = 0.24;
      this.fpRig.axeGroup.rotation.z = -0.08;
      this.fpRig.pickaxeGroup.rotation.x = 0.24;
      this.fpRig.pickaxeGroup.rotation.z = -0.08;
    }

    if (this.boatRig.group.visible && !this.drowningActive) {
      const bx3 = this.boatX * WORLD_UNIT;
      const bz3 = this.boatY * WORLD_UNIT;
      const stormWave = this.weather === 'storm' ? 2.4 : 1.0;
      const pull = this.inBoat ? this.boatPullDanger : 0;
      const sinkY = -pull * 0.42;
      const violentShake = pull > 0.05 ? Math.sin(this.elapsed * 18) * pull * 0.14 : 0;
      const bob = (Math.sin(bx3 * 0.62 + this.elapsed * (1.55 * (this.weather === 'storm' ? 1.4 : 1))) * 0.05 + Math.cos(bz3 * 0.54 - this.elapsed * 1.25) * 0.04) * stormWave + sinkY;
      const pitch = (Math.cos(bx3 * 0.62 + this.elapsed * 1.55) * 0.028 * stormWave) + (this.inBoat && this.moving ? -0.022 : 0) + pull * 0.22;
      const roll = Math.sin(bz3 * 0.54 - this.elapsed * 1.25) * 0.042 * stormWave + violentShake + pull * 0.26;
      this.boatRig.group.position.set(bx3, bob, bz3);
      this.boatRig.group.rotation.y = this.boatYaw;
      this.boatRig.group.rotation.x = pitch;
      this.boatRig.group.rotation.z = roll;
      if (this.inBoat && this.moving) {
        const oarSwing = Math.sin(this.elapsed * 6.2) * 0.38;
        this.boatRig.oarLeft.rotation.y = oarSwing;
        this.boatRig.oarRight.rotation.y = -oarSwing;
      }
    }

    this.sunLight.position.set(px3 + 24, 34, pz3 + 18);
    this.sunLight.target.position.set(px3, 0, pz3);

    if (this.builtWorld) {
      const ring = this.builtWorld.promptRing;
      let rx = 0;
      let rz = 0;
      let show = false;
      if (this.nearSpot === 'market') { rx = this.world.marketZone.x; rz = this.world.marketZone.y; show = true; }
      else if (this.nearSpot === 'tackle') { rx = this.world.tackleZone.x; rz = this.world.tackleZone.y; show = true; }
      else if (this.nearSpot === 'atlas') { rx = this.world.atlasZone.x; rz = this.world.atlasZone.y; show = true; }
      else if (this.nearSpot === 'worms') { rx = this.world.wormZone.x; rz = this.world.wormZone.y; show = true; }
      else if (this.nearSpot === 'house') { rx = this.world.houseZone.x; rz = this.world.houseZone.y; show = true; }
      else if (this.nearSpot === 'tree' && this.nearTreeRef) { rx = this.nearTreeRef.x; rz = this.nearTreeRef.y; show = true; }
      else if (this.nearSpot === 'rock' && this.nearRockRef) { rx = this.nearRockRef.x; rz = this.nearRockRef.y; show = true; }
      ring.visible = show && !this.titleMode && this.fishingPhase === 'idle';
      if (ring.visible) {
        ring.position.set(rx * WORLD_UNIT, getWalkSurfaceY(this.world, rx, rz) + 0.08, rz * WORLD_UNIT);
      }
    }
  }

  private updateCamera(dt: number) {
    if (this.titleMode) {
      const cx = this.world.waterCenterX * WORLD_UNIT;
      const cz = this.world.waterCenterY * WORLD_UNIT;
      const angle = this.elapsed * 0.14;
      this.camera.position.set(cx + Math.cos(angle) * 28, 12.5, cz + Math.sin(angle) * 28);
      this.camera.lookAt(this.px * WORLD_UNIT, 1.0, this.py * WORLD_UNIT);
      this.updateFishingLine();
      return;
    }

    const px3 = this.px * WORLD_UNIT;
    const pz3 = this.py * WORLD_UNIT;
    const groundY = this.inBoat ? 0.56 + Math.sin(this.elapsed * 2.5) * 0.045 : getWalkSurfaceY(this.world, this.px, this.py);

    if (this.cameraMode === 'first_person') {
      const headBob = this.moving && !this.inBoat ? Math.abs(Math.sin(this.walkAnim)) * 0.06 : 0;
      const eyeY = groundY + (this.inBoat ? 1.15 : 1.56) + headBob;
      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, px3, 18, dt);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, eyeY, 14, dt);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, pz3, 18, dt);

      // Look direction from yaw + pitch
      _v3d.set(
        this.camera.position.x - Math.sin(this.cameraYaw) * Math.cos(this.cameraPitch) * 10,
        this.camera.position.y + Math.sin(this.cameraPitch) * 10,
        this.camera.position.z - Math.cos(this.cameraYaw) * Math.cos(this.cameraPitch) * 10,
      );
      this.camera.lookAt(_v3d);
      this.camera.updateMatrixWorld();
    } else {
      const targetDist = this.inBoat ? this.cameraDist + 3.5 : this.cameraDist;
      const horiz = Math.cos(this.cameraPitch) * targetDist;
      const vert = Math.sin(this.cameraPitch) * targetDist;
      _camDesired.set(px3 + Math.sin(this.cameraYaw) * horiz, vert + groundY + 0.6, pz3 + Math.cos(this.cameraYaw) * horiz);
      _camTarget.set(px3, groundY + 1.15, pz3);
      if (this.fishingPhase === 'waiting' || this.fishingPhase === 'retrieving' || this.fishingPhase === 'bite' || this.fishingPhase === 'fighting') {
        _camTarget.x = THREE.MathUtils.lerp(px3, this.bobX * WORLD_UNIT, 0.35);
        _camTarget.z = THREE.MathUtils.lerp(pz3, this.bobY * WORLD_UNIT, 0.35);
      }
      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, _camDesired.x, 7.5, dt);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, _camDesired.y, 7.5, dt);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, _camDesired.z, 7.5, dt);
      this.camera.lookAt(_camTarget);
      this.camera.updateMatrixWorld();
    }

    // Keep sky dome always centered on the camera so it can NEVER clip at map edges!
    if (this.builtWorld) {
      this.builtWorld.skyDome.position.copy(this.camera.position);
    }

    this.updateFishingLine();
  }

  private updateFishingLine() {
    const lineVisible =
      this.fishingPhase === 'casting' ||
      this.fishingPhase === 'waiting' ||
      this.fishingPhase === 'nibble' ||
      this.fishingPhase === 'retrieving' ||
      this.fishingPhase === 'bite' ||
      this.fishingPhase === 'fighting';

    this.lureRig.group.visible = lineVisible;
    this.fishingLine.visible = lineVisible;
    if (!lineVisible) return;

    const isSpinning = this.getRod().kind === 'spinning';

    const bx3 = this.bobX * WORLD_UNIT;
    const bz3 = this.bobY * WORLD_UNIT;
    let by3 = isSpinning ? 0.03 + Math.sin(this.elapsed * 5.2) * 0.025 + this.bobDip * 0.5 : 0.06 + this.bobDip;
    if (this.fishingPhase === 'casting') {
      by3 = 1.0 + Math.sin(Math.min(1, this.castFlightT) * Math.PI) * 3.8;
    }
    this.lureRig.group.position.set(bx3, by3, bz3);
    if (isSpinning) {
      this.lureRig.group.lookAt(this.px * WORLD_UNIT, by3, this.py * WORLD_UNIT);
    } else {
      this.lureRig.group.rotation.set(0, 0, 0);
    }
    const biteGlow = this.fishingPhase === 'bite' ? 2.2 : 0.25;
    this.lureRig.floatTopMat.emissiveIntensity = biteGlow;
    this.lureRig.wobblerBodyMat.emissiveIntensity = this.fishingPhase === 'bite' ? 1.6 : 0.18;
    this.lureRig.spoonMat.emissiveIntensity = this.fishingPhase === 'bite' ? 1.8 : 0.22;
    this.lureRig.spinnerBladeMat.emissiveIntensity = this.fishingPhase === 'bite' ? 1.8 : 0.22;

    if (this.cameraMode === 'first_person' && !this.titleMode) {
      this.camera.updateMatrixWorld();
      this.fpRig.rodTipAnchor.updateWorldMatrix(true, false);
      this.fpRig.rodTipAnchor.getWorldPosition(_v3a);
    } else {
      this.playerRig.group.updateMatrixWorld();
      _v3a.copy(this.playerRig.rodTipLocal);
      this.playerRig.rodGroup.localToWorld(_v3a);
    }
    _v3b.set(bx3, by3 + 0.08, bz3);

    const linePos = this.fishingLine.geometry.attributes.position as THREE.BufferAttribute;
    const sag = this.fishingPhase === 'fighting' ? 0.02 : this.fishingPhase === 'casting' ? 0.25 : 0.45;
    for (let i = 0; i <= LINE_SEGMENTS; i++) {
      const t = i / LINE_SEGMENTS;
      _v3c.lerpVectors(_v3a, _v3b, t);
      _v3c.y -= Math.sin(t * Math.PI) * sag;
      linePos.setXYZ(i, _v3c.x, _v3c.y, _v3c.z);
    }
    linePos.needsUpdate = true;
  }

  private getDepthZoneFromDepth(depthM: number): DepthZone {
    const maxD = Math.max(2, this.water?.depthMeters || 6);
    const ratio = depthM / maxD;
    if (depthM <= 1.2 || ratio <= 0.25) return 'surface';
    if (ratio >= 0.68) return 'bottom';
    return 'mid';
  }

  private getShoreDistanceAtWorld(wx: number, wy: number): { distM: number; ratio: number; label: string } {
    if (!this.world || !this.world.shoreDist) return { distM: 0, ratio: 0, label: 'Прибрежье' };
    const tx = Math.max(0, Math.min(this.world.cols - 1, Math.floor(wx / TILE)));
    const ty = Math.max(0, Math.min(this.world.rows - 1, Math.floor(wy / TILE)));
    const tiles = this.world.shoreDist[ty * this.world.cols + tx] || 0;
    const clampedTiles = tiles >= 254 ? 0 : tiles;
    const ratio = Math.max(0, Math.min(1, clampedTiles / Math.max(1, this.world.maxShoreDist || 1)));
    const distM = Math.round(clampedTiles * 2);
    const label = ratio < 0.22 ? 'Прибрежье' : ratio < 0.52 ? 'Средняя вода' : ratio < 0.8 ? 'Дальний свал' : 'Открытая глубина';
    return { distM, ratio, label };
  }

  private getDepthAtWorld(wx: number, wy: number): number {
    const t = this.getTile(wx / TILE, wy / TILE);
    const maxD = Math.max(2, this.water?.depthMeters || 6);
    if (t === GroundTile.WATER_DEEP) return maxD;
    if (t === GroundTile.WATER_MID) return maxD * 0.62;
    if (t === GroundTile.WATER_SHALLOW) return Math.max(1.2, maxD * 0.28);
    return 1.0;
  }

  private findNearestLand(wx: number, wy: number): { x: number; y: number } | null {
    let best: { x: number; y: number } | null = null;
    let bestDist = 64;
    const baseTx = Math.floor(wx / TILE);
    const baseTy = Math.floor(wy / TILE);
    for (let dy = -4; dy <= 4; dy++) {
      for (let dx = -4; dx <= 4; dx++) {
        const tx = baseTx + dx;
        const ty = baseTy + dy;
        if (tx < 1 || tx >= this.world.cols - 1 || ty < 1 || ty >= this.world.rows - 1) continue;
        if (!isWalkableTile(this.getTile(tx, ty))) continue;
        const lx = (tx + 0.5) * TILE;
        const ly = (ty + 0.5) * TILE;
        if (!this.canStandAt(lx, ly)) continue;
        const d = Math.hypot(lx - wx, ly - wy);
        if (d < bestDist) {
          bestDist = d;
          best = { x: lx, y: ly };
        }
      }
    }
    return best;
  }

  private emitHud() {
    if (!this.world || !this.water || !this.save) return;
    const rod = this.getRod();
    const bait = this.getActiveBait();
    const isSpinning = rod.kind === 'spinning';
    const previewZone = isSpinning
      ? this.getDepthZoneFromDepth(this.lureDepthM)
      : this.getDepthZoneFromDepth(this.floatDepthM);
    const targetFishPreview =
      this.hasEquippedRod() && bait
        ? getTargetFishPreview(this.water, rod.kind, bait.id, previewZone)
        : [];
    const shore = this.getShoreDistanceAtWorld(this.px, this.py);
    const pdx = this.world.spawnX - this.px;
    const pdy = this.world.spawnY - this.py;
    const pierDistM = Math.round(Math.hypot(pdx, pdy) / 8);

    const hint = this.noticeText
      ? this.noticeText
      : this.houseSceneState === 'inside'
        ? this.elevatorState === 'calling'
          ? `Вызов лифта (${this.elevatorCabinFloor} → ${this.currentHouseFloor})…`
          : this.elevatorState === 'entering'
            ? 'Заходим в лифт…'
            : this.elevatorState === 'selecting'
              ? 'Выберите этаж (1–10)'
              : this.elevatorState === 'riding'
                ? `Едем: этаж ${this.elevatorCabinFloor}…`
                : this.elevatorState === 'exiting'
                  ? 'Выходим из лифта…'
                  : this.isSittingOnSofa
                    ? 'Вы отдыхаете (+Радость) · E или движение — встать'
                    : this.nearHouseSpot === 'elevator'
                      ? 'Вызвать лифт [E]'
                      : this.nearHouseSpot === 'chill_sofa'
                        ? 'Сесть отдохнуть (+Радость) [E]'
                        : this.nearHouseSpot === 'bed'
                          ? 'Лечь спать [E]'
                          : this.nearHouseSpot === 'door'
                            ? 'Выйти на улицу [E]'
                            : this.nearHouseSpot === 'fireplace'
                              ? this.fireplaceLit ? 'Погасить камин [E]' : 'Зажечь камин [E]'
                              : this.nearHouseSpot === 'clock'
                                ? 'Посмотреть время [E]'
                                : this.nearHouseSpot === 'chest'
                                  ? 'Открыть сундук и обустройство [E]'
                                  : this.nearHouseSpot === 'aquarium'
                                    ? 'Покормить рыб (+Радость) [E]'
                                    : this.nearHouseSpot === 'vinyl'
                                      ? this.vinylPlaying ? 'Остановить пластинку [E]' : 'Включить винил [E]'
                                      : this.nearHouseSpot === 'forge_hammer'
                                        ? 'Ударить молотом [E]'
                                        : this.nearHouseSpot === 'sonar_table'
                                          ? 'Запустить сонар [E]'
                                          : this.nearHouseSpot === 'fireworks'
                                            ? 'Запустить салют [E]'
                                            : this.nearHouseSpot === 'workbench'
                                              ? 'Улучшить дом [E]'
                                              : this.nearHouseSpot === 'station'
                                                ? this.currentHouseFloor === 2
                                                  ? 'Кухня и столовая [E]'
                                                  : this.currentHouseFloor === 3
                                                    ? 'Мастерская и крафт [E]'
                                                    : this.currentHouseFloor === 4
                                                      ? 'Баня и спортзал [E]'
                                                      : this.currentHouseFloor === 5
                                                        ? 'Чилл-зона и обсерватория [E]'
                                                        : this.currentHouseFloor === 6
                                                          ? 'Зал трофеев [E]'
                                                          : this.currentHouseFloor === 7
                                                            ? 'Кузня и камнерезня [E]'
                                                            : this.currentHouseFloor === 8
                                                              ? 'Оранжерея и водопад [E]'
                                                              : this.currentHouseFloor === 9
                                                                ? 'Морской музей и кинозал [E]'
                                                                : 'Крыша и обсерватория [E]'
                                                : ''
        : this.nearSpot === 'market'
          ? 'Рынок [E]'
          : this.nearSpot === 'tackle'
            ? 'Снасти [E]'
            : this.nearSpot === 'atlas'
              ? 'Карта мира [E]'
              : this.nearSpot === 'house'
                ? (this.save.house?.stage ?? 0) >= 1
                  ? 'Войти в дом [E]'
                  : 'Построить дом [E]'
                : this.nearSpot === 'worms'
                  ? 'Черви [E]'
                  : this.nearSpot === 'boat'
                    ? 'Лодка [B]'
                    : this.nearSpot === 'tree'
                      ? (this.nearTreeIsBig ? 'Большое дерево [F]' : 'Дерево [F]')
                      : this.nearSpot === 'rock'
                        ? 'Гигантская скала [F]'
                        : '';

    const stonesTotal = Object.values(this.save.stones || {}).reduce((s, n) => s + (n || 0), 0);

    this.callbacks.onHudUpdate({
      day: this.day,
      timeOfDay: this.timeOfDay,
      weather: this.weather,
      fishingPhase: this.fishingPhase,
      castPower: this.castPower,
      tension: this.tension,
      fishProgress: this.fishProgress,
      fishPulling: this.fishPulling,
      hookedFishName: this.hookedSpecies?.name || null,
      nearSpot: this.nearSpot,
      hintText: hint,
      wormsCooldownSec: Math.ceil(this.wormCooldown),
      isSpinning,
      activeLureKind: bait?.kind || null,
      retrieveSpeed: this.retrieveSpeed,
      retrieveProgress: this.retrieveProgress,
      retrieveStyle: this.retrieveStyle,
      lureDepthM: this.lureDepthM,
      depthZone: this.getDepthZoneFromDepth(this.lureDepthM),
      activeLureSpeedRange: bait?.idealSpeed || null,
      floatDepthM: this.floatDepthM,
      floatDepthZone: this.getDepthZoneFromDepth(this.floatDepthM),
      floatMaxDepthM: Math.max(1.5, this.water.depthMeters || 6),
      targetFishPreview,
      rodLoad: this.rodLoad,
      reelLoad: this.reelLoad,
      lineLoad: this.lineLoad,
      weakestPart: this.weakestPart,
      hookedWeightKg: this.hookedCatch?.weightKg || null,
      overloaded: Math.max(this.rodLoad, this.reelLoad, this.lineLoad) > 1.05,
      inBoat: this.inBoat,
      hasBoat: this.hasBoat(),
      boatName: this.hasBoat() ? this.getBoat().name : null,
      canDisembark: this.canDisembark,
      shoreDistanceM: shore.distM,
      waterZoneLabel: shore.label,
      mapWaterType: this.water.type,
      currentDepthM: this.getDepthAtWorld(this.px, this.py),
      toolMode: this.toolMode,
      season: this.season,
      onIce: this.season === 'winter' && isWaterTile(this.getTile(this.px / TILE, this.py / TILE)),
      nearIceHole: Boolean(this.findNearestIceHole(this.px, this.py, 54)),
      isDrilling: this.isDrilling,
      drillProgress: this.isDrilling ? Math.min(1, this.drillTimer / Math.max(0.1, this.drillDuration)) : 0,
      wood: this.save.wood || 0,
      stonesTotal,
      boatPullDanger: this.boatPullDanger,
      drowningActive: this.drowningActive,
      drowningProgress: this.drowningActive ? Math.min(1, this.drowningTimer / 3.6) : 0,
      drowningText: this.drowningText,
      seaDevilDevourActive: this.seaDevilDevourActive,
      seaDevilDevourProgress: this.seaDevilDevourActive ? Math.min(1, this.seaDevilDevourTimer / 2.65) : 0,
      seaDevilDevourText: this.seaDevilDevourText,
      houseStage: this.save.house?.stage ?? 0,
      houseFloors: Math.max(1, Math.min(10, this.save.house?.floors ?? 1)),
      currentHouseFloor: this.currentHouseFloor,
      houseHasBed: Boolean(this.save.house?.hasBed),
      insideHouse: this.houseSceneState === 'inside',
      houseSceneState: this.houseSceneState,
      nearHouseSpot: this.nearHouseSpot,
      elevatorState: this.elevatorState,
      elevatorCabinFloor: this.elevatorCabinFloor,
      elevatorTargetFloor: this.elevatorTargetFloor,
      houseMood: this.houseMood,
      fireplaceLit: this.fireplaceLit,
      vinylPlaying: this.vinylPlaying,
      isNightDanger: this.isNightDangerTime(),
      beastActive: this.beasts.length > 0 || this.seaDevilActive,
      playerHp: Math.max(0, Math.round(this.playerHp)),
      hunger: Math.round(this.hunger),
      thirst: Math.round(this.thirst),
      energy: Math.round(this.energy),
      joy: Math.round(this.joy),
      isSittingOnSofa: this.isSittingOnSofa,
      isSprinting: this.isSprinting,
      telescopeBuffActive: Date.now() < (this.save.telescopeBuffUntil ?? 0),
      pierDistanceM: pierDistM,
      pierDirX: pierDistM > 0 ? pdx / (Math.hypot(pdx, pdy) || 1) : 0,
      pierDirY: pierDistM > 0 ? pdy / (Math.hypot(pdx, pdy) || 1) : 0,
      activePetId: this.save.activePetId || null,
      stormFlash: Number(this.stormFlash.toFixed(2)),
    });
  }

  getSonarSnapshot(): {
    cols: number;
    rows: number;
    tiles: Uint8Array;
    px: number;
    py: number;
    playerYaw: number;
    pierX: number;
    pierY: number;
    depthM: number;
    waterType: string;
    fishBlips: { x: number; y: number; size: number }[];
  } | null {
    if (!this.world || !this.water) return null;
    const tx = this.px / TILE;
    const ty = this.py / TILE;
    const t = this.elapsed;
    const blips: { x: number; y: number; size: number }[] = [];
    // Deterministic gentle cruising fish shoal blips inside nearby water tiles
    for (let i = 0; i < 9; i++) {
      const a = i * 0.72 + t * (0.28 + (i % 3) * 0.09);
      const rad = 5 + (i % 4) * 5.2 + Math.sin(t * 0.6 + i) * 1.8;
      const fx = Math.max(2, Math.min(this.world.cols - 3, tx + Math.cos(a) * rad));
      const fy = Math.max(2, Math.min(this.world.rows - 3, ty + Math.sin(a) * rad));
      const tile = this.world.tiles[Math.floor(fy) * this.world.cols + Math.floor(fx)] as GroundTile;
      if (isWaterTile(tile)) {
        blips.push({
          x: fx,
          y: fy,
          size: tile === GroundTile.WATER_DEEP ? 3.2 : 2.1,
        });
      }
    }
    return {
      cols: this.world.cols,
      rows: this.world.rows,
      tiles: this.world.tiles,
      px: tx,
      py: ty,
      playerYaw: this.cameraYaw,
      pierX: this.world.spawnX / TILE,
      pierY: this.world.spawnY / TILE,
      depthM: this.getDepthAtWorld(this.px, this.py),
      waterType: this.water.type,
      fishBlips: blips,
    };
  }
}
