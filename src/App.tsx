import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Axe,
  CloudLightning,
  CloudRain,
  Coins,
  Compass,
  DoorOpen,
  Droplets,
  Eye,
  Fish,
  Flame,
  Hammer,
  Heart,
  Home,
  Maximize,
  Minimize,
  Moon,
  PawPrint,
  Pickaxe,
  RotateCcw,
  Settings,
  Smile,
  Snowflake,
  Sparkles,
  Sun,
  Trees,
  Utensils,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import { CampModal } from './components/CampModal';
import { HouseModal } from './components/HouseModal';
import { InventoryDrawer } from './components/InventoryDrawer';
import { PixelFishIcon } from './components/PixelFishIcon';
import { SonarMinimap } from './components/SonarMinimap';
import { TouchControls } from './components/TouchControls';
import { WorldAtlasModal } from './components/WorldAtlasModal';
import { COUNTRIES, COUNTRY_BY_ID, WATER_BY_ID, WATERS } from './game/atlasData';
import { audio } from './game/audio';
import { CROP_BY_ID, PET_BY_ID, TROPHY_TIERS, WEATHER_LABELS } from './game/campData';
import {
  AUGER_BY_ID,
  AXE_BY_ID,
  BAIT_BY_ID,
  BAITS,
  BOAT_BY_ID,
  FISH_SPECIES,
  LINE_BY_ID,
  PICKAXE_BY_ID,
  RARITY_META,
  REEL_BY_ID,
  ROD_BY_ID,
  STONE_BY_ID,
  STONE_ITEMS,
} from './game/catalogData';
import { QuietWatersEngine } from './game/engine';
import {
  INFINITE_COINS,
  createInitialSave,
  exportSaveToJson,
  formatGameClock,
  getTimeLabel,
  loadSave,
  parseImportedSave,
  persistSave,
} from './game/saveAndFish';
import {
  FOOD_BY_ID,
  HOUSE_FLOORS_META,
  HouseBoolKey,
} from './game/survivalData';
import {
  ActiveModal,
  CaughtFish,
  FishSpecies,
  GraphicsQuality,
  HudSnapshot,
  SaveData,
  WaterBody,
  WeatherKind,
} from './game/types';

type GameState = 'TITLE_MENU' | 'PLAYING';

const INITIAL_HUD: HudSnapshot = {
  day: 1,
  timeOfDay: 0.34,
  weather: 'clear',
  fishingPhase: 'idle',
  castPower: 0,
  tension: 0,
  fishProgress: 0,
  fishPulling: false,
  hookedFishName: null,
  nearSpot: 'none',
  hintText: '',
  wormsCooldownSec: 0,
  isSpinning: false,
  activeLureKind: null,
  retrieveSpeed: 14,
  retrieveProgress: 0,
  retrieveStyle: 'none',
  lureDepthM: 0.5,
  depthZone: 'surface',
  activeLureSpeedRange: null,
  floatDepthM: 1.2,
  floatDepthZone: 'mid',
  floatMaxDepthM: 5,
  targetFishPreview: [],
  rodLoad: 0,
  reelLoad: 0,
  lineLoad: 0,
  weakestPart: 'line',
  hookedWeightKg: null,
  overloaded: false,
  inBoat: false,
  hasBoat: false,
  boatName: null,
  canDisembark: false,
  shoreDistanceM: 0,
  waterZoneLabel: 'Прибрежье',
  mapWaterType: 'pond',
  currentDepthM: 1.5,
  toolMode: 'rod',
  season: 'summer',
  onIce: false,
  nearIceHole: false,
  isDrilling: false,
  drillProgress: 0,
  wood: 0,
  stonesTotal: 0,
  boatPullDanger: 0,
  drowningActive: false,
  drowningProgress: 0,
  drowningText: '',
  seaDevilDevourActive: false,
  seaDevilDevourProgress: 0,
  seaDevilDevourText: '',
  houseStage: 0,
  houseFloors: 1,
  currentHouseFloor: 1,
  houseHasBed: false,
  insideHouse: false,
  houseSceneState: 'none',
  nearHouseSpot: 'none',
  elevatorState: 'idle',
  elevatorCabinFloor: 1,
  elevatorTargetFloor: 1,
  houseMood: 'warm',
  fireplaceLit: true,
  vinylPlaying: false,
  isNightDanger: false,
  beastActive: false,
  playerHp: 100,
  hunger: 100,
  thirst: 100,
  energy: 100,
  joy: 90,
  isSittingOnSofa: false,
  isSprinting: false,
  telescopeBuffActive: false,
  pierDistanceM: 0,
  pierDirX: 0,
  pierDirY: 0,
  activePetId: null,
  stormFlash: 0,
};

const DEPTH_ZONE_LABELS = {
  surface: 'Поверхность',
  mid: 'Толща',
  bottom: 'У дна',
} as const;

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<QuietWatersEngine | null>(null);
  const saveRef = useRef<SaveData>(loadSave());

  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const [save, setSave] = useState<SaveData>(saveRef.current);
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [modal, setModal] = useState<ActiveModal>(null);
  const [lastCatch, setLastCatch] = useState<{ species: FishSpecies; caught: CaughtFish } | null>(null);
  const [beastAlert, setBeastAlert] = useState<string | null>(null);
  const [isTouchDevice, setIsTouchDevice] = useState(false);
  const [isPortraitMobile, setIsPortraitMobile] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [cameraMode, setCameraMode] = useState<'first_person' | 'third_person'>('first_person');
  const [showLocationInfo, setShowLocationInfo] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [saveFileStatus, setSaveFileStatus] = useState<string | null>(null);
  const importInputRef = useRef<HTMLInputElement | null>(null);
  const catchTimerRef = useRef<number | null>(null);
  const beastTimerRef = useRef<number | null>(null);
  const fadeDivRef = useRef<HTMLDivElement | null>(null);
  const fadeTextRef = useRef<HTMLDivElement | null>(null);

  const commitSave = useCallback((updater: (prev: SaveData) => SaveData) => {
    setSave((prev) => {
      const next = { ...updater(prev), coins: INFINITE_COINS };
      saveRef.current = next;
      persistSave(next);
      engineRef.current?.syncSave(next);
      return next;
    });
  }, []);

  const currentWater = useMemo(
    () => WATER_BY_ID[save.currentWaterId] || WATERS[0],
    [save.currentWaterId],
  );
  const currentCountry = useMemo(
    () => COUNTRY_BY_ID[currentWater.countryId] || COUNTRIES[0],
    [currentWater.countryId],
  );

  const lockLandscape = useCallback(async () => {
    try {
      const orientation = screen.orientation as ScreenOrientation & {
        lock?: (mode: string) => Promise<void>;
      };
      await orientation?.lock?.('landscape');
    } catch {
      // Orientation lock requires fullscreen or APK manifest support
    }
  }, []);

  useEffect(() => {
    const check = () => {
      const touch = window.matchMedia('(pointer: coarse)').matches || window.innerWidth < 768;
      setIsTouchDevice(touch);
      setIsPortraitMobile(touch && window.innerHeight > window.innerWidth);
    };
    check();
    window.addEventListener('resize', check);
    window.addEventListener('orientationchange', check);
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    onFsChange();
    document.addEventListener('fullscreenchange', onFsChange);
    return () => {
      window.removeEventListener('resize', check);
      window.removeEventListener('orientationchange', check);
      document.removeEventListener('fullscreenchange', onFsChange);
    };
  }, []);

  // Crash-proof mobile save flush on app background, tab switch, or abrupt exit
  useEffect(() => {
    const flush = () => {
      persistSave(saveRef.current);
    };
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') flush();
    };
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', flush);
    window.addEventListener('beforeunload', flush);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', flush);
      window.removeEventListener('beforeunload', flush);
      flush();
    };
  }, []);

  const handleExportSaveFile = useCallback(() => {
    audio.playClick();
    try {
      const json = exportSaveToJson(saveRef.current);
      const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'quiet-waters-save.json';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setSaveFileStatus('Файл сохранения выгружен (quiet-waters-save.json)');
    } catch {
      setSaveFileStatus('Не удалось выгрузить файл в этом браузере.');
    }
  }, []);

  const handleImportSaveFile = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const parsed = parseImportedSave(String(reader.result || ''));
      if (!parsed) {
        setSaveFileStatus('Файл повреждён или не от игры «Тихие Воды».');
        return;
      }
      audio.playCoin();
      saveRef.current = parsed;
      persistSave(parsed);
      setSave(parsed);
      engineRef.current?.syncSave(parsed);
      const w = WATER_BY_ID[parsed.currentWaterId] || WATERS[0];
      const c = COUNTRY_BY_ID[w.countryId] || COUNTRIES[0];
      engineRef.current?.loadLocation(w, c, parsed);
      const totalCaught = Object.values(parsed.codex).reduce((sum, entry) => sum + (entry?.count || 0), 0);
      setSaveFileStatus(`Загружено: ${parsed.coins} мон., улов ${totalCaught} шт.`);
    };
    reader.onerror = () => {
      setSaveFileStatus('Ошибка чтения файла сохранения.');
    };
    reader.readAsText(file);
  }, []);

  const toggleFullscreen = useCallback(async () => {
    audio.playClick();
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen?.();
        await lockLandscape();
      } else {
        await document.exitFullscreen?.();
      }
    } catch {
      // Ignore if fullscreen API is unsupported in WebView
    }
  }, [lockLandscape]);

  const handleJoystickVector = useCallback((x: number, y: number) => {
    engineRef.current?.setVirtualVector(x, y);
  }, []);

  const handleTouchAction = useCallback((pressed: boolean) => {
    engineRef.current?.setVirtualInput('action', pressed);
  }, []);

  const handleTouchSprint = useCallback((active: boolean) => {
    engineRef.current?.setVirtualSprint(active);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    audio.setEnabled(saveRef.current.soundEnabled);

    const engine = new QuietWatersEngine(
      canvas,
      {
      onHudUpdate: (snapshot) => setHud(snapshot),
      onFishCaught: (species, caught) => {
        setLastCatch({ species, caught });
        if (catchTimerRef.current) window.clearTimeout(catchTimerRef.current);
        catchTimerRef.current = window.setTimeout(() => setLastCatch(null), 5500);

        commitSave((prev) => {
          const prevEntry = prev.codex[species.id];
          const bestWeightKg = Math.max(prevEntry?.bestWeightKg || 0, caught.weightKg);
          const bestLengthCm = Math.max(prevEntry?.bestLengthCm || 0, caught.lengthCm);
          const xpGain =
            species.rarity === 'secret'
              ? 400
              : species.rarity === 'legendary'
                ? 120
                : species.rarity === 'epic'
                  ? 55
                  : species.rarity === 'rare'
                    ? 28
                    : species.rarity === 'uncommon'
                      ? 14
                      : 8;
          return {
            ...prev,
            xp: prev.xp + xpGain,
            keepnet: [caught, ...prev.keepnet],
            codex: {
              ...prev.codex,
              [species.id]: {
                count: (prevEntry?.count || 0) + 1,
                bestWeightKg,
                bestLengthCm,
                firstWaterId: prevEntry?.firstWaterId || caught.waterId,
                lastCaughtAt: Date.now(),
              },
            },
            waterCatches: {
              ...prev.waterCatches,
              [caught.waterId]: (prev.waterCatches[caught.waterId] || 0) + 1,
            },
          };
        });
      },
      onFishEscaped: () => {},
      onLineSnap: (lineId) => {
        commitSave((prev) => {
          const nextQty = Math.max(0, (prev.lines[lineId] || 0) - 1);
          const nextLines = { ...prev.lines, [lineId]: nextQty };
          return {
            ...prev,
            lines: nextLines,
            equippedLineId: nextQty > 0 ? lineId : null,
          };
        });
      },
      onRodBreak: (rodId) => {
        commitSave((prev) => {
          const nextOwned = prev.ownedRodIds.filter((id) => id !== rodId);
          return {
            ...prev,
            ownedRodIds: nextOwned,
            equippedRodId: nextOwned[0] || '',
          };
        });
      },
      onReelBreak: (reelId) => {
        commitSave((prev) => {
          const nextOwned = prev.ownedReelIds.filter((id) => id !== reelId);
          return {
            ...prev,
            ownedReelIds: nextOwned,
            equippedReelId: nextOwned[0] || '',
          };
        });
      },
      onBaitConsumed: (baitId) => {
        commitSave((prev) => {
          const spec = BAIT_BY_ID[baitId];
          if (spec?.reusable) return prev;
          const nextCount = Math.max(0, (prev.baits[baitId] || 0) - 1);
          const nextBaits = { ...prev.baits, [baitId]: nextCount };
          let nextEquipped = prev.equippedBaitId;
          if (nextCount <= 0 && prev.equippedBaitId === baitId) {
            const fallback = Object.entries(nextBaits).find(([, qty]) => qty > 0);
            nextEquipped = fallback ? fallback[0] : 'bait_worm';
          }
          return {
            ...prev,
            baits: nextBaits,
            equippedBaitId: nextEquipped,
          };
        });
      },
      onDigWorms: () => {
        commitSave((prev) => ({
          ...prev,
          baits: { ...prev.baits, bait_worm: (prev.baits.bait_worm || 0) + 8 },
          equippedBaitId:
            prev.equippedRodId &&
            ROD_BY_ID[prev.equippedRodId]?.kind === 'float' &&
            (prev.baits[prev.equippedBaitId] || 0) <= 0
              ? 'bait_worm'
              : prev.equippedBaitId,
        }));
      },
      onChopWood: (amount) => {
        commitSave((prev) => ({
          ...prev,
          wood: (prev.wood || 0) + amount,
        }));
      },
      onStoneMined: (drops) => {
        commitSave((prev) => {
          const nextStones = { ...(prev.stones || {}) };
          for (const [k, v] of Object.entries(drops)) {
            if (v && v > 0) nextStones[k] = (nextStones[k] || 0) + v;
          }
          return { ...prev, stones: nextStones };
        });
      },
      onDrownedReset: () => {
        const fresh = createInitialSave();
        saveRef.current = fresh;
        persistSave(fresh);
        setSave(fresh);
        const w = WATER_BY_ID[fresh.currentWaterId] || WATERS[0];
        const c = COUNTRY_BY_ID[w.countryId] || COUNTRIES[0];
        engineRef.current?.loadLocation(w, c, fresh);
        setLastCatch(null);
        setModal(null);
        setBeastAlert('Чудовище утянуло вас под воду... Всё начинается сначала · День 1.');
        if (beastTimerRef.current) window.clearTimeout(beastTimerRef.current);
        beastTimerRef.current = window.setTimeout(() => setBeastAlert(null), 6500);
      },
      onOpenMarket: () => setModal('market'),
      onOpenTackle: () => setModal('tackle'),
      onOpenAtlas: () => setModal('atlas'),
      onOpenHouse: () => setModal('house'),
      onBeastAttack: () => {
        let lostCoins = 0;
        let lostFish = false;
        commitSave((prev) => {
          lostCoins = Math.min(30, Math.round(prev.coins * 0.15));
          lostFish = prev.keepnet.length > 0;
          return {
            ...prev,
            coins: Math.max(0, prev.coins - lostCoins),
            keepnet: lostFish ? prev.keepnet.slice(1) : prev.keepnet,
          };
        });
        const penalty =
          lostCoins > 0 && lostFish
            ? `Потеряно ${lostCoins} монет и 1 рыба из садка.`
            : lostCoins > 0
              ? `Потеряно ${lostCoins} монет.`
              : lostFish
                ? 'Потеряна 1 рыба из садка.'
                : 'Вы очнулись у пирса.';
        setBeastAlert(`Ночью напали волки! ${penalty} Спите в доме, чтобы защититься.`);
        if (beastTimerRef.current) window.clearTimeout(beastTimerRef.current);
        beastTimerRef.current = window.setTimeout(() => setBeastAlert(null), 7000);
      },
      onSeaDevilAttack: () => {
        let lostCoins = 0;
        let hadFish = false;
        commitSave((prev) => {
          lostCoins = Math.round(prev.coins * 0.2);
          hadFish = prev.keepnet.length > 0;
          return {
            ...prev,
            coins: Math.max(0, prev.coins - lostCoins),
            ownedRodIds: [],
            equippedRodId: '',
            ownedReelIds: [],
            equippedReelId: '',
            lines: {},
            equippedLineId: null,
            keepnet: [],
          };
        });
        const extras = [
          lostCoins > 0 ? `−${lostCoins} монет` : '',
          hadFish ? 'улов потерян' : '',
        ]
          .filter(Boolean)
          .join(', ');
        setBeastAlert(
          `Ночью на лодку выпрыгнул Морской чёрт! Вы очнулись на берегу без снастей${extras ? ` (${extras})` : ''}.`,
        );
        if (beastTimerRef.current) window.clearTimeout(beastTimerRef.current);
        beastTimerRef.current = window.setTimeout(() => setBeastAlert(null), 14000);
      },
      onTimeSave: (day, timeOfDay) => {
        commitSave((prev) => ({ ...prev, day, timeOfDay }));
      },
      onSurvivalSave: (hunger, thirst, energy, joy) => {
        commitSave((prev) => ({ ...prev, hunger, thirst, energy, joy }));
      },
      onSleepComplete: () => {
        commitSave((prev) => ({ ...prev, day: prev.day + 1, timeOfDay: 0.27, energy: 100 }));
      },
      onTransitionFade: (alpha, caption) => {
        if (fadeDivRef.current) {
          fadeDivRef.current.style.opacity = String(alpha);
          fadeDivRef.current.style.display = alpha > 0.01 ? 'flex' : 'none';
        }
        if (fadeTextRef.current) {
          fadeTextRef.current.textContent = caption;
        }
      },
      },
      saveRef.current.graphicsQuality || 'low',
    );

    engineRef.current = engine;
    const initWater = WATER_BY_ID[saveRef.current.currentWaterId] || WATERS[0];
    const initCountry = COUNTRY_BY_ID[initWater.countryId] || COUNTRIES[0];
    engine.resize(window.innerWidth, window.innerHeight);
    engine.loadLocation(initWater, initCountry, saveRef.current);
    engine.setTitleMode(true);
    engine.start();

    const onResize = () => engine.resize(window.innerWidth, window.innerHeight);
    window.addEventListener('resize', onResize);

    return () => {
      window.removeEventListener('resize', onResize);
      if (catchTimerRef.current) window.clearTimeout(catchTimerRef.current);
      if (beastTimerRef.current) window.clearTimeout(beastTimerRef.current);
      engine.destroy();
      engineRef.current = null;
    };
  }, [commitSave]);

  useEffect(() => {
    engineRef.current?.setPaused(modal !== null);
    if (modal === null && gameState === 'PLAYING') {
      engineRef.current?.requestPointerLock();
    }
  }, [modal, gameState]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (gameState !== 'PLAYING') return;
      if (e.code === 'Escape') {
        setModal(null);
        return;
      }
      if (modal) return;
      if (e.code === 'KeyI' || e.code === 'Tab') {
        e.preventDefault();
        audio.playClick();
        setModal('keepnet');
      } else if (e.code === 'KeyV' || e.key.toLowerCase() === 'v' || e.key.toLowerCase() === 'м') {
        window.setTimeout(() => {
          const m = engineRef.current?.getCameraMode();
          if (m) setCameraMode(m);
        }, 0);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [gameState, modal]);

  const handleStartGame = () => {
    audio.unlock();
    audio.playClick();
    setGameState('PLAYING');
    engineRef.current?.setTitleMode(false);
    engineRef.current?.requestPointerLock();
    void lockLandscape();
  };

  const handleTravel = (water: WaterBody, unlockCost: number) => {
    if (save.coins < unlockCost) return;
    audio.playCoin();
    const country = COUNTRY_BY_ID[water.countryId];
    if (!country) return;

    let nextSave!: SaveData;
    commitSave((prev) => {
      nextSave = {
        ...prev,
        coins: prev.coins - unlockCost,
        currentWaterId: water.id,
        unlockedCountryIds: prev.unlockedCountryIds.includes(water.countryId)
          ? prev.unlockedCountryIds
          : [...prev.unlockedCountryIds, water.countryId],
        unlockedWaterIds: prev.unlockedWaterIds.includes(water.id)
          ? prev.unlockedWaterIds
          : [...prev.unlockedWaterIds, water.id],
        visitedWaterIds: prev.visitedWaterIds.includes(water.id)
          ? prev.visitedWaterIds
          : [...prev.visitedWaterIds, water.id],
      };
      return nextSave;
    });

    engineRef.current?.loadLocation(water, country, nextSave || saveRef.current);
    setModal(null);
    if (gameState === 'TITLE_MENU') {
      setGameState('PLAYING');
      engineRef.current?.setTitleMode(false);
    }
  };

  const handleReleaseFish = (uid: string) => {
    audio.playSplash(0.45);
    commitSave((prev) => ({
      ...prev,
      keepnet: prev.keepnet.filter((f) => f.uid !== uid),
    }));
  };

  const handleSellFish = (uid: string) => {
    audio.playCoin();
    commitSave((prev) => {
      const fish = prev.keepnet.find((f) => f.uid === uid);
      if (!fish) return prev;
      return {
        ...prev,
        coins: prev.coins + fish.value,
        keepnet: prev.keepnet.filter((f) => f.uid !== uid),
      };
    });
  };

  const handleSellAllFish = () => {
    if (save.keepnet.length === 0) return;
    audio.playCoin();
    commitSave((prev) => {
      const sum = prev.keepnet.reduce((a, f) => a + f.value, 0);
      return { ...prev, coins: prev.coins + sum, keepnet: [] };
    });
  };

  const handleSellStone = (stoneId: string) => {
    const spec = STONE_BY_ID[stoneId];
    if (!spec) return;
    audio.playCoin();
    commitSave((prev) => {
      const cur = { ...(prev.stones || {}) };
      const qty = cur[stoneId] || 0;
      if (qty <= 0) return prev;
      delete cur[stoneId];
      return {
        ...prev,
        coins: prev.coins >= INFINITE_COINS ? INFINITE_COINS : prev.coins + qty * spec.sellPrice,
        stones: cur,
      };
    });
  };

  const handleSellAllStones = () => {
    audio.playCoin();
    commitSave((prev) => {
      const cur = prev.stones || {};
      const sum = STONE_ITEMS.reduce((acc, st) => acc + (cur[st.id] || 0) * st.sellPrice, 0);
      if (sum <= 0) return prev;
      return {
        ...prev,
        coins: prev.coins >= INFINITE_COINS ? INFINITE_COINS : prev.coins + sum,
        stones: {},
      };
    });
  };

  const pickCompatibleBaitForRod = (prev: SaveData, rodId: string): string => {
    const rod = ROD_BY_ID[rodId];
    if (!rod) return prev.equippedBaitId;
    const current = BAIT_BY_ID[prev.equippedBaitId];
    const currentOk =
      current &&
      (rod.kind === 'float'
        ? current.kind === 'bait' && (prev.baits[current.id] || 0) > 0
        : current.kind !== 'bait' && prev.ownedLureIds.includes(current.id));
    if (currentOk) return prev.equippedBaitId;

    const match = BAITS.find((b) =>
      rod.kind === 'float'
        ? b.kind === 'bait' && (prev.baits[b.id] || 0) > 0
        : b.kind !== 'bait' && prev.ownedLureIds.includes(b.id),
    );
    return match ? match.id : prev.equippedBaitId;
  };

  const handleEquipRod = (rodId: string) => {
    audio.playClick();
    commitSave((prev) => ({
      ...prev,
      equippedRodId: rodId,
      equippedBaitId: pickCompatibleBaitForRod(prev, rodId),
    }));
  };

  const handleBuyRod = (rodId: string) => {
    const rod = ROD_BY_ID[rodId];
    if (!rod || save.ownedRodIds.includes(rodId) || save.coins < rod.price) return;
    audio.playCoin();
    commitSave((prev) => ({
      ...prev,
      coins: prev.coins - rod.price,
      ownedRodIds: [...prev.ownedRodIds, rodId],
      equippedRodId: rodId,
      equippedBaitId: pickCompatibleBaitForRod(prev, rodId),
    }));
  };

  const handleBuyReel = (reelId: string) => {
    const reel = REEL_BY_ID[reelId];
    if (!reel || save.ownedReelIds.includes(reelId) || save.coins < reel.price) return;
    audio.playCoin();
    commitSave((prev) => ({
      ...prev,
      coins: prev.coins - reel.price,
      ownedReelIds: [...prev.ownedReelIds, reelId],
      equippedReelId: reelId,
    }));
  };

  const handleBuyLine = (lineId: string) => {
    const line = LINE_BY_ID[lineId];
    if (!line || save.coins < line.price) return;
    audio.playCoin();
    commitSave((prev) => ({
      ...prev,
      coins: prev.coins - line.price,
      lines: { ...prev.lines, [lineId]: (prev.lines[lineId] || 0) + 1 },
      equippedLineId: lineId,
    }));
  };

  const handleBuyBoat = (boatId: string) => {
    const boat = BOAT_BY_ID[boatId];
    if (!boat || save.ownedBoatIds.includes(boatId) || save.coins < boat.price) return;
    audio.playCoin();
    commitSave((prev) => ({
      ...prev,
      coins: prev.coins - boat.price,
      ownedBoatIds: [...prev.ownedBoatIds, boatId],
      equippedBoatId: boatId,
    }));
  };

  const handleBuyAxe = (axeId: string) => {
    const axe = AXE_BY_ID[axeId];
    const owned = save.ownedAxeIds || ['axe_basic'];
    if (!axe || owned.includes(axeId) || save.coins < axe.price) return;
    audio.playCoin();
    commitSave((prev) => ({
      ...prev,
      coins: prev.coins - axe.price,
      ownedAxeIds: Array.from(new Set(['axe_basic', ...(prev.ownedAxeIds || ['axe_basic']), axeId])),
      equippedAxeId: axeId,
    }));
  };

  const handleBuyPickaxe = (pickaxeId: string) => {
    const pick = PICKAXE_BY_ID[pickaxeId];
    const owned = save.ownedPickaxeIds || ['pick_iron'];
    if (!pick || owned.includes(pickaxeId) || save.coins < pick.price) return;
    audio.playCoin();
    commitSave((prev) => ({
      ...prev,
      coins: prev.coins >= INFINITE_COINS ? INFINITE_COINS : prev.coins - pick.price,
      ownedPickaxeIds: Array.from(new Set(['pick_iron', ...(prev.ownedPickaxeIds || ['pick_iron']), pickaxeId])),
      equippedPickaxeId: pickaxeId,
    }));
  };

  const handleBuyAuger = (augerId: string) => {
    const auger = AUGER_BY_ID[augerId];
    const owned = save.ownedAugerIds || [];
    if (!auger || owned.includes(augerId) || save.coins < auger.price) return;
    audio.playCoin();
    commitSave((prev) => ({
      ...prev,
      coins: prev.coins >= INFINITE_COINS ? INFINITE_COINS : prev.coins - auger.price,
      ownedAugerIds: Array.from(new Set([...(prev.ownedAugerIds || []), augerId])),
      equippedAugerId: augerId,
    }));
  };

  const handleBuyBaitOrLure = (baitId: string) => {
    const bait = BAIT_BY_ID[baitId];
    if (!bait || save.coins < bait.pricePerPack) return;
    if (bait.reusable && save.ownedLureIds.includes(baitId)) return;
    audio.playCoin();
    commitSave((prev) => {
      const rod = ROD_BY_ID[prev.equippedRodId];
      const matchesRod =
        rod && (rod.kind === 'float' ? bait.kind === 'bait' : bait.kind !== 'bait');
      if (bait.reusable) {
        return {
          ...prev,
          coins: prev.coins - bait.pricePerPack,
          ownedLureIds: [...prev.ownedLureIds, baitId],
          equippedBaitId: matchesRod ? baitId : prev.equippedBaitId,
        };
      }
      return {
        ...prev,
        coins: prev.coins - bait.pricePerPack,
        baits: { ...prev.baits, [baitId]: (prev.baits[baitId] || 0) + bait.packSize },
        equippedBaitId: matchesRod ? baitId : prev.equippedBaitId,
      };
    });
  };

  const handleGrantEmergencyLine = () => {
    audio.playClick();
    commitSave((prev) => {
      const totalLines = Object.values(prev.lines).reduce((s, n) => s + Math.max(0, n), 0);
      if (totalLines > 0 || prev.keepnet.length > 0 || prev.coins >= 14) return prev;
      return {
        ...prev,
        lines: { ...prev.lines, line_nylon_18: 1 },
        equippedLineId: 'line_nylon_18',
      };
    });
  };

  const handleGrantEmergencyRod = () => {
    audio.playClick();
    commitSave((prev) => {
      if (prev.ownedRodIds.length > 0 || prev.keepnet.length > 0 || prev.coins >= 45) return prev;
      return {
        ...prev,
        ownedRodIds: ['rod_bamboo'],
        equippedRodId: 'rod_bamboo',
        equippedBaitId: pickCompatibleBaitForRod(prev, 'rod_bamboo'),
      };
    });
  };

  const handleGrantEmergencyReel = () => {
    audio.playClick();
    commitSave((prev) => {
      if (prev.ownedReelIds.length > 0 || prev.keepnet.length > 0 || prev.coins >= 45) return prev;
      return {
        ...prev,
        ownedReelIds: ['reel_basic'],
        equippedReelId: 'reel_basic',
      };
    });
  };

  const handleGrantStarterKit = () => {
    audio.playCatch('uncommon');
    commitSave((prev) => {
      const nextRods = prev.ownedRodIds.includes('rod_bamboo')
        ? prev.ownedRodIds
        : [...prev.ownedRodIds, 'rod_bamboo'];
      const nextReels = prev.ownedReelIds.includes('reel_basic')
        ? prev.ownedReelIds
        : [...prev.ownedReelIds, 'reel_basic'];
      const nextLines = {
        ...prev.lines,
        line_nylon_18: Math.max(1, prev.lines.line_nylon_18 || 0),
      };
      const nextBaits = {
        ...prev.baits,
        bait_worm: Math.max(10, prev.baits.bait_worm || 0),
      };
      return {
        ...prev,
        ownedRodIds: nextRods,
        equippedRodId: prev.equippedRodId || 'rod_bamboo',
        ownedReelIds: nextReels,
        equippedReelId: prev.equippedReelId || 'reel_basic',
        lines: nextLines,
        equippedLineId: prev.equippedLineId || 'line_nylon_18',
        baits: nextBaits,
        equippedBaitId: 'bait_worm',
      };
    });
    setBeastAlert(null);
  };

  const handleBuildHouseStage = (nextStage: 1 | 2, cost: number, useCoins = false) => {
    if (save.house.stage >= nextStage) return;
    if (useCoins ? save.coins < cost : save.wood < cost) return;
    audio.playCatch(nextStage === 2 ? 'rare' : 'uncommon');
    commitSave((prev) => ({
      ...prev,
      wood: useCoins ? prev.wood : prev.wood - cost,
      coins: useCoins ? prev.coins - cost : prev.coins,
      house: { ...prev.house, stage: nextStage, floors: Math.max(1, prev.house.floors ?? 1) },
    }));
  };

  const handleBuildFloor = (nextFloor: number, useCoins: boolean) => {
    const meta = HOUSE_FLOORS_META[nextFloor - 1];
    if (!meta || nextFloor < 2 || nextFloor > 10 || save.house.stage < 2 || (save.house.floors ?? 1) >= nextFloor) return;
    if (useCoins ? save.coins < meta.buildCostCoins : save.wood < meta.buildCostWood) return;
    audio.playCatch('rare');
    commitSave((prev) => ({
      ...prev,
      wood: useCoins ? prev.wood : prev.wood - meta.buildCostWood,
      coins: useCoins ? prev.coins - meta.buildCostCoins : prev.coins,
      house: { ...prev.house, floors: nextFloor },
    }));
  };

  const handleCraftFurniture = (key: HouseBoolKey, costWood: number, costCoins: number, useCoins: boolean) => {
    if (save.house.stage < 2 || save.house[key]) return;
    if (useCoins ? save.coins < costCoins : save.wood < costWood) return;
    audio.playCoin();
    commitSave((prev) => ({
      ...prev,
      wood: useCoins ? prev.wood : prev.wood - costWood,
      coins: useCoins ? prev.coins - costCoins : prev.coins,
      house: { ...prev.house, [key]: true },
    }));
  };

  const handleCookFish = (recipe: 'fried_fish' | 'fish_soup' | 'royal_soup') => {
    commitSave((prev) => {
      if (recipe === 'fried_fish') {
        if (prev.keepnet.length < 1) return prev;
        audio.playCatch('uncommon');
        return {
          ...prev,
          keepnet: prev.keepnet.slice(1),
          foodBag: { ...prev.foodBag, fried_fish: (prev.foodBag.fried_fish || 0) + 1 },
        };
      }
      if (recipe === 'fish_soup') {
        if (prev.keepnet.length < 2) return prev;
        audio.playCatch('rare');
        return {
          ...prev,
          keepnet: prev.keepnet.slice(2),
          foodBag: { ...prev.foodBag, fish_soup: (prev.foodBag.fish_soup || 0) + 1 },
        };
      }
      const rareIdx = prev.keepnet.findIndex((f) => f.weightKg >= 4.0);
      if (rareIdx === -1) return prev;
      audio.playCatch('epic');
      const nextNet = [...prev.keepnet];
      nextNet.splice(rareIdx, 1);
      return {
        ...prev,
        keepnet: nextNet,
        foodBag: { ...prev.foodBag, royal_soup: (prev.foodBag.royal_soup || 0) + 1 },
      };
    });
  };

  const handleConsumeFood = (foodId: string) => {
    const spec = FOOD_BY_ID[foodId];
    if (!spec || (save.foodBag?.[foodId] || 0) <= 0) return;
    audio.playClick();
    commitSave((prev) => ({
      ...prev,
      foodBag: { ...prev.foodBag, [foodId]: Math.max(0, (prev.foodBag[foodId] || 0) - 1) },
    }));
    const animKind = foodId.includes('soup')
      ? 'eat_soup'
      : foodId.includes('tea')
        ? 'tea'
        : foodId.includes('juice') || foodId.includes('berry')
          ? 'juice'
          : foodId.includes('water')
            ? 'water'
            : 'eat_fish';
    setModal(null);
    engineRef.current?.startConsumeAnimation(animKind, spec.name, {
      hunger: spec.hunger,
      thirst: spec.thirst,
      energy: spec.energy,
      hp: spec.hp,
    });
  };

  const handleBuyFood = (foodId: string, price: number) => {
    if (save.coins < price) return;
    audio.playCoin();
    commitSave((prev) => ({
      ...prev,
      coins: prev.coins - price,
      foodBag: { ...prev.foodBag, [foodId]: (prev.foodBag[foodId] || 0) + 1 },
    }));
  };

  const handleDrinkFree = (kind: 'water' | 'tea' | 'juice') => {
    audio.playClick();
    setModal(null);
    if (kind === 'water') {
      engineRef.current?.startConsumeAnimation('water', 'Стакан чистой воды', { thirst: 50, energy: 10, hp: 5 });
    } else if (kind === 'tea') {
      engineRef.current?.startConsumeAnimation('tea', 'Горячий чай из самовара', { hunger: 5, thirst: 45, energy: 35, hp: 10, joy: 6 });
    } else {
      engineRef.current?.startConsumeAnimation('juice', 'Свежий сок', { hunger: 12, thirst: 80, energy: 40, hp: 15, joy: 10 });
    }
  };

  const handleCraftBait = (kind: 'worm' | 'corn' | 'spoon') => {
    audio.playCatch('uncommon');
    commitSave((prev) => {
      if (kind === 'worm' && prev.wood >= 2) {
        return {
          ...prev,
          wood: prev.wood - 2,
          baits: { ...prev.baits, bait_worm: (prev.baits.bait_worm || 0) + 12 },
        };
      }
      if (kind === 'corn' && prev.coins >= 120) {
        return {
          ...prev,
          coins: prev.coins - 120,
          baits: { ...prev.baits, bait_corn: (prev.baits.bait_corn || 0) + 15 },
        };
      }
      if (kind === 'spoon' && prev.coins >= 800) {
        const spoonId = 'spoon_atom';
        return {
          ...prev,
          coins: prev.coins - 800,
          ownedLureIds: prev.ownedLureIds.includes(spoonId) ? prev.ownedLureIds : [...prev.ownedLureIds, spoonId],
        };
      }
      return prev;
    });
  };

  const handleUseSauna = () => {
    audio.playCatch('rare');
    engineRef.current?.restoreSurvival(0, -5, 100, 100);
  };

  const handleTrainGym = () => {
    if ((save.fitnessLevel || 0) >= 5) return;
    audio.playCatch('uncommon');
    engineRef.current?.restoreSurvival(-5, -10, -15, 0);
    commitSave((prev) => ({
      ...prev,
      fitnessLevel: Math.min(5, (prev.fitnessLevel || 0) + 1),
    }));
  };

  const handleUseTelescope = () => {
    audio.playCatch('rare');
    commitSave((prev) => ({
      ...prev,
      telescopeBuffUntil: Date.now() + 10 * 60 * 1000,
    }));
  };

  const handleSleepAtHouse = () => {
    setModal(null);
    engineRef.current?.startSleepInBed();
  };

  const toggleSound = () => {
    const next = !save.soundEnabled;
    audio.setEnabled(next);
    if (next) audio.playClick();
    commitSave((prev) => ({ ...prev, soundEnabled: next }));
  };

  const cycleWeather = () => {
    audio.playClick();
    const order: WeatherKind[] = ['clear', 'mist', 'rain', 'storm', 'snow', 'petals'];
    const next = order[(order.indexOf(hud.weather) + 1) % order.length];
    engineRef.current?.setWeather(next);
  };

  const handlePlantCrop = (plotIndex: number, cropId: string) => {
    const crop = CROP_BY_ID[cropId];
    if (!crop) return;
    audio.playClick();
    const now = Date.now();
    commitSave((prev) => {
      const plots = prev.farmPlots
        ? [...prev.farmPlots]
        : Array.from({ length: 6 }, (_, index) => ({ index, cropId: null, plantedAt: 0, readyAt: 0 }));
      plots[plotIndex] = {
        index: plotIndex,
        cropId,
        plantedAt: now,
        readyAt: now + crop.growSec * 1000,
      };
      return {
        ...prev,
        coins: prev.coins >= INFINITE_COINS ? INFINITE_COINS : Math.max(0, prev.coins - crop.seedCost),
        farmPlots: plots,
      };
    });
  };

  const handleHarvestCrop = (plotIndex: number) => {
    const plots = saveRef.current.farmPlots || [];
    const plot = plots[plotIndex];
    if (!plot?.cropId || Date.now() < plot.readyAt) return;
    const crop = CROP_BY_ID[plot.cropId];
    if (!crop) return;
    audio.playHarvest();
    commitSave((prev) => {
      const nextPlots = [...(prev.farmPlots || [])];
      nextPlots[plotIndex] = { index: plotIndex, cropId: null, plantedAt: 0, readyAt: 0 };
      const nextBaits = { ...prev.baits };
      const nextFood = { ...(prev.foodBag || {}) };
      if (crop.rewardBaitId && crop.rewardBaitQty) {
        nextBaits[crop.rewardBaitId] = (nextBaits[crop.rewardBaitId] || 0) + crop.rewardBaitQty;
      }
      if (crop.rewardFoodId && crop.rewardFoodQty) {
        nextFood[crop.rewardFoodId] = (nextFood[crop.rewardFoodId] || 0) + crop.rewardFoodQty;
      }
      return {
        ...prev,
        farmPlots: nextPlots,
        baits: nextBaits,
        foodBag: nextFood,
        wood: prev.wood + (crop.rewardWood || 0),
        xp: prev.xp + 18,
      };
    });
  };

  const handleCookFishAtCamp = (fishUid: string) => {
    const fish = saveRef.current.keepnet.find((f) => f.uid === fishUid);
    if (!fish) return;
    audio.playSizzle();
    const hGain = Math.min(85, Math.round(24 + fish.weightKg * 5));
    const eGain = Math.min(60, Math.round(16 + fish.weightKg * 3));
    const jGain = Math.min(40, Math.round(12 + fish.weightKg * 2));
    engineRef.current?.restoreSurvival(hGain, 10, eGain, jGain);
    commitSave((prev) => ({
      ...prev,
      keepnet: prev.keepnet.filter((f) => f.uid !== fishUid),
    }));
  };

  const handleAdoptPet = (petId: string) => {
    const pet = PET_BY_ID[petId];
    if (!pet) return;
    audio.playHarvest();
    commitSave((prev) => ({
      ...prev,
      ownedPetIds: Array.from(new Set([...(prev.ownedPetIds || []), petId])),
      activePetId: petId,
      coins: prev.coins >= INFINITE_COINS ? INFINITE_COINS : Math.max(0, prev.coins - pet.price),
    }));
  };

  const handleEquipPet = (petId: string | null) => {
    audio.playClick();
    commitSave((prev) => ({ ...prev, activePetId: petId }));
  };

  const handleClaimTrophy = (waterId: string, tierId: 'bronze' | 'silver' | 'gold') => {
    const tier = TROPHY_TIERS.find((t) => t.id === tierId);
    if (!tier) return;
    const key = `${waterId}:${tierId}`;
    audio.playHarvest();
    commitSave((prev) => {
      if ((prev.claimedTrophies || []).includes(key)) return prev;
      return {
        ...prev,
        claimedTrophies: [...(prev.claimedTrophies || []), key],
        xp: prev.xp + tier.rewardXp,
        baits: { ...prev.baits, bait_worm: (prev.baits.bait_worm || 0) + tier.rewardBait },
      };
    });
  };

  const handleResetSave = () => {
    const fresh = createInitialSave();
    saveRef.current = fresh;
    persistSave(fresh);
    setSave(fresh);
    const w = WATER_BY_ID[fresh.currentWaterId] || WATERS[0];
    const c = COUNTRY_BY_ID[w.countryId] || COUNTRIES[0];
    engineRef.current?.loadLocation(w, c, fresh);
    setConfirmReset(false);
    setLastCatch(null);
    setModal(null);
  };

  const activeRod = save.equippedRodId ? ROD_BY_ID[save.equippedRodId] || null : null;
  const activeReel = save.equippedReelId ? REEL_BY_ID[save.equippedReelId] || null : null;
  const activeLine =
    save.equippedLineId && (save.lines[save.equippedLineId] || 0) > 0
      ? LINE_BY_ID[save.equippedLineId] || null
      : null;
  const activeBait = BAIT_BY_ID[save.equippedBaitId] || null;
  const baitCompatible =
    activeRod !== null &&
    activeBait !== null &&
    (activeRod.kind === 'float'
      ? activeBait.kind === 'bait' && (save.baits[activeBait.id] || 0) > 0
      : activeBait.kind !== 'bait' && save.ownedLureIds.includes(activeBait.id));
  const activeBaitQty = activeBait && !activeBait.reusable ? save.baits[activeBait.id] || 0 : 0;
  const showTouch =
    gameState === 'PLAYING' &&
    modal === null &&
    (save.showTouchControls === true || (save.showTouchControls === null && isTouchDevice));
  const totalLineSpools = Object.values(save.lines).reduce((s, n) => s + Math.max(0, n), 0);
  const isGearSoftlocked =
    save.keepnet.length === 0 &&
    save.coins < 100 &&
    (save.ownedRodIds.length === 0 || save.ownedReelIds.length === 0 || totalLineSpools === 0);
  const pierAngleDeg = Math.round((Math.atan2(hud.pierDirY, hud.pierDirX) * 180) / Math.PI);

  return (
    <div className="relative w-full h-[100dvh] overflow-hidden bg-[#0e151d]">
      <canvas
        ref={canvasRef}
        className="block w-full h-full cursor-crosshair touch-none"
      />

      {/* Zero-rerender cabin entry / sleep fade overlay */}
      <div
        ref={fadeDivRef}
        style={{ display: 'none', opacity: 0 }}
        className="fixed inset-0 z-40 items-center justify-center bg-[#090d16] pointer-events-none"
      >
        <div
          ref={fadeTextRef}
          className="font-pixel text-2xl sm:text-3xl text-[#f5e3be] tracking-wide px-6 text-center"
        />
      </div>

      {/* ================= TITLE SCREEN ================= */}
      {gameState === 'TITLE_MENU' && (
        <div className="fixed inset-0 z-30 flex flex-col items-center justify-between py-12 px-5 safe-top safe-bottom safe-x pointer-events-none">
          <div className="mt-6 text-center max-w-xl px-5 py-4 bg-[#1c1612]/80 border-2 border-[#75583d]">
            <h1 className="font-pixel text-4xl sm:text-6xl font-bold tracking-wide text-[#f7e7c0]">
              Тихие Воды 3D
            </h1>
            <p className="mt-2 text-xs sm:text-sm text-[#d9ccb8]">
              От 1-го лица · Shift-Lock активен
            </p>
            <p className="mt-1.5 text-[11px] text-[#b5a38e]">
              {COUNTRIES.length} стран · {WATERS.length} водоёмов · {FISH_SPECIES.length} видов рыб
            </p>
          </div>

          <div className="flex flex-col items-center gap-2.5 mb-4 pointer-events-auto">
            <button
              onClick={handleStartGame}
              className="pixel-btn px-10 py-3.5 text-lg font-pixel font-semibold tracking-wider bg-[#d99d43] hover:bg-[#e8ab4f] text-[#1c140a] border-[#fae099] cursor-pointer"
            >
              Играть
            </button>
          </div>
        </div>
      )}

      {/* ================= ACTIVE HUD ================= */}
      {gameState === 'PLAYING' && (
        <>
          {/* Compact Top Bar */}
          <div className="fixed inset-x-0 top-0 z-20 flex items-start justify-between gap-1.5 p-1.5 sm:p-2.5 safe-top safe-x pointer-events-none">
            <div className="relative flex flex-col items-start gap-1 pointer-events-auto min-w-0 max-w-[74vw]">
              <div className="pixel-panel px-2 py-1 sm:px-2.5 sm:py-1.5 flex items-center gap-x-2 text-[10px] sm:text-xs">
                <button
                  onClick={() => {
                    audio.playClick();
                    setShowLocationInfo((v) => !v);
                  }}
                  className="font-pixel text-[11px] sm:text-sm text-[#f7e7c0] hover:text-white leading-none truncate max-w-[115px] sm:max-w-[200px] cursor-pointer"
                  title="Подробнее о водоёме"
                >
                  {currentWater.name}
                </button>

                <span className="text-[#4a3a2d]">|</span>

                <span className="text-[#e3d7c5] font-mono-num whitespace-nowrap">
                  {formatGameClock(hud.timeOfDay)}
                </span>

                <button
                  onClick={cycleWeather}
                  className="text-[#cfc3b2] hover:text-white inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                  title={`Погода: ${WEATHER_LABELS[hud.weather]} (нажмите для смены)`}
                  aria-label="Сменить погоду"
                >
                  {hud.weather === 'storm' ? (
                    <CloudLightning className="w-3.5 h-3.5 text-cyan-300" />
                  ) : hud.weather === 'rain' ? (
                    <CloudRain className="w-3.5 h-3.5 text-[#7ec8f2]" />
                  ) : hud.weather === 'snow' || hud.weather === 'petals' ? (
                    <Sparkles className="w-3.5 h-3.5 text-[#ffc9de]" />
                  ) : getTimeLabel(hud.timeOfDay) === 'Ночь' ? (
                    <Moon className="w-3.5 h-3.5 text-[#b5c9f5]" />
                  ) : (
                    <Sun className="w-3.5 h-3.5 text-[#f5d27a]" />
                  )}
                  <span className="hidden md:inline text-[11px]">{WEATHER_LABELS[hud.weather]}</span>
                </button>

                <span className="inline-flex items-center gap-0.5 font-mono-num text-[#f5d27a] font-bold whitespace-nowrap" title="Бесконечные монеты">
                  <Coins className="w-3 h-3" />
                  {save.coins >= INFINITE_COINS ? '∞' : save.coins.toLocaleString('ru-RU')}
                </span>

                <span className="inline-flex items-center gap-0.5 font-mono-num text-[#d6be96] whitespace-nowrap" title="Брёвна для дома и мебели">
                  <Trees className="w-3 h-3 text-[#8ad198]" />
                  {save.wood}
                </span>

                {hud.pierDistanceM > 18 && (
                  <span
                    className="inline-flex items-center gap-0.5 font-mono-num text-[#8be8ff] pl-1 border-l border-[#4a3a2d] whitespace-nowrap"
                    title="Направление к пирсу и дому"
                  >
                    <Compass className="w-3 h-3" />
                    <span
                      className="inline-block leading-none font-bold"
                      style={{ transform: `rotate(${pierAngleDeg}deg)` }}
                    >
                      →
                    </span>
                    <span>{hud.pierDistanceM}м</span>
                  </span>
                )}
              </div>

              {/* Compact Survival Bars: Hunger / Thirst / Energy */}
              <div className="pixel-panel px-2 py-0.5 flex items-center gap-2 text-[9px] sm:text-[10px]">
                <span className="inline-flex items-center gap-1" title="Голод">
                  <Utensils className={`w-2.5 h-2.5 ${hud.hunger < 25 ? 'text-[#ff6b5e]' : 'text-[#f0a854]'}`} />
                  <span className="w-8 sm:w-10 h-1.5 bg-[#14100d] border border-[#4a3a2d] overflow-hidden inline-block">
                    <span
                      className={`block h-full ${hud.hunger < 25 ? 'bg-[#e05846]' : 'bg-[#e3a849]'}`}
                      style={{ width: `${hud.hunger}%` }}
                    />
                  </span>
                </span>
                <span className="inline-flex items-center gap-1" title="Жажда">
                  <Droplets className={`w-2.5 h-2.5 ${hud.thirst < 25 ? 'text-[#ff6b5e]' : 'text-[#69c8f5]'}`} />
                  <span className="w-8 sm:w-10 h-1.5 bg-[#14100d] border border-[#4a3a2d] overflow-hidden inline-block">
                    <span
                      className={`block h-full ${hud.thirst < 25 ? 'bg-[#e05846]' : 'bg-[#5ab9f5]'}`}
                      style={{ width: `${hud.thirst}%` }}
                    />
                  </span>
                </span>
                <span className="inline-flex items-center gap-1" title="Бодрость (бег — Shift)">
                  <Zap className={`w-2.5 h-2.5 ${hud.energy < 20 ? 'text-[#ff6b5e]' : 'text-[#7be09c]'}`} />
                  <span className="w-8 sm:w-10 h-1.5 bg-[#14100d] border border-[#4a3a2d] overflow-hidden inline-block">
                    <span
                      className={`block h-full ${hud.energy < 20 ? 'bg-[#e05846]' : 'bg-[#68c987]'}`}
                      style={{ width: `${hud.energy}%` }}
                    />
                  </span>
                </span>
                <span className="inline-flex items-center gap-1" title="Радость (отдых на 5 этаже)">
                  <Smile className={`w-2.5 h-2.5 ${hud.joy < 25 ? 'text-[#ff6b5e]' : 'text-[#fae38a]'}`} />
                  <span className="w-8 sm:w-10 h-1.5 bg-[#14100d] border border-[#4a3a2d] overflow-hidden inline-block">
                    <span
                      className={`block h-full ${hud.joy < 25 ? 'bg-[#e05846]' : 'bg-[#f5cf5e]'}`}
                      style={{ width: `${hud.joy}%` }}
                    />
                  </span>
                </span>
                {hud.telescopeBuffActive && (
                  <span className="text-[#d5a8ff] font-bold" title="Бонус телескопа на клёв активен">★</span>
                )}
              </div>

              {showLocationInfo && (
                <div className="pixel-panel px-2.5 py-1.5 text-[10px] sm:text-[11px] text-[#d9ccb8] space-y-0.5 max-w-[260px]">
                  <div className="font-semibold text-[#f7e7c0]">
                    {currentCountry.name} · {currentWater.name}
                  </div>
                  <div className="text-[#b5a38e]">
                    {currentWater.city} ({currentWater.regionNote})
                  </div>
                  <div className="font-mono-num text-[#cfc3b2]">
                    День {hud.day} ({getTimeLabel(hud.timeOfDay)}) · {currentWater.depthMeters} м · цена ×{currentWater.priceMult.toFixed(2)}
                  </div>
                </div>
              )}
              {!modal && (
                <div className="pt-0.5 pointer-events-auto flex items-start gap-2">
                  <SonarMinimap engineRef={engineRef} insideHouse={hud.insideHouse} />
                  {hud.activePetId && PET_BY_ID[hud.activePetId] && (
                    <div
                      className="hidden sm:flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-950/75 backdrop-blur-md border border-emerald-400/30 text-[10px] text-emerald-200"
                      title={PET_BY_ID[hud.activePetId].bonusLabel}
                    >
                      <PawPrint className="w-3 h-3" />
                      <span>{PET_BY_ID[hud.activePetId].name.split(' ')[0]}</span>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Compact Top Controls */}
            <div className="flex items-center gap-1 pointer-events-auto shrink-0">
              <button
                onClick={() => {
                  audio.playClick();
                  const next = engineRef.current?.cycleSeason();
                  if (next) commitSave((prev) => ({ ...prev, season: next }));
                }}
                className={`pixel-btn px-2 py-1.5 sm:px-2.5 sm:py-2 text-[10px] sm:text-xs font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                  hud.season === 'winter'
                    ? 'bg-sky-500/30 hover:bg-sky-500/40 text-sky-100 border-sky-300/60'
                    : hud.season === 'spring'
                      ? 'bg-emerald-500/25 hover:bg-emerald-500/35 text-emerald-100 border-emerald-300/50'
                      : hud.season === 'autumn'
                        ? 'bg-orange-500/25 hover:bg-orange-500/35 text-orange-100 border-orange-300/50'
                        : 'bg-amber-500/20 hover:bg-amber-500/30 text-amber-100 border-amber-300/45'
                }`}
                title="Сменить время года (Весна / Лето / Осень / Зима)"
              >
                {hud.season === 'winter' ? (
                  <Snowflake className="w-3.5 h-3.5 text-sky-200" />
                ) : hud.season === 'spring' ? (
                  <Droplets className="w-3.5 h-3.5 text-emerald-200" />
                ) : (
                  <Sun className={`w-3.5 h-3.5 ${hud.season === 'autumn' ? 'text-orange-200' : 'text-amber-200'}`} />
                )}
                <span>
                  {hud.season === 'winter'
                    ? 'Зима'
                    : hud.season === 'spring'
                      ? 'Весна'
                      : hud.season === 'autumn'
                        ? 'Осень'
                        : 'Лето'}
                </span>
              </button>
              <button
                onClick={() => {
                  audio.playClick();
                  setModal('camp');
                }}
                className="pixel-btn px-2 py-1.5 sm:px-2.5 sm:py-2 text-[10px] sm:text-xs font-semibold bg-amber-500/25 hover:bg-amber-500/35 text-amber-100 border-amber-400/50 inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                title="Грядка: огород, костёр, питомцы и кубки"
              >
                <Flame className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-300" />
                <span>Грядка</span>
              </button>
              <button
                onClick={() => {
                  audio.playClick();
                  const next = engineRef.current?.toggleCameraMode();
                  if (next) setCameraMode(next);
                }}
                className="pixel-btn px-1.5 py-1.5 sm:px-2 sm:py-2 text-[#f2ead8] inline-flex items-center gap-1 cursor-pointer text-[10px] sm:text-xs font-mono-num"
                aria-label="Сменить вид камеры"
                title="Вид камеры: 1-е / 3-е лицо (V)"
              >
                <Eye className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#f5d27a]" />
                <span>{cameraMode === 'first_person' ? '1л' : '3л'}</span>
              </button>
              <button
                onClick={() => {
                  audio.playClick();
                  setModal('keepnet');
                }}
                className="pixel-btn px-2 py-1.5 sm:px-2.5 sm:py-2 text-[11px] sm:text-xs font-medium text-[#f2ead8] inline-flex items-center gap-1 cursor-pointer"
                title="Садок и снасти (I)"
              >
                <Fish className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                <span className="hidden md:inline">Садок</span>
                {save.keepnet.length > 0 && (
                  <span className="font-mono-num text-[10px] sm:text-[11px] text-[#f5d27a]">{save.keepnet.length}</span>
                )}
              </button>
              <button
                onClick={toggleSound}
                className="pixel-btn p-1.5 sm:p-2 bg-[#261f1a] hover:bg-[#382d25] text-[#e3d7c5] cursor-pointer"
                aria-label={save.soundEnabled ? 'Выключить звук' : 'Включить звук'}
              >
                {save.soundEnabled ? <Volume2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" /> : <VolumeX className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#9c8b78]" />}
              </button>
              <button
                onClick={toggleFullscreen}
                className="pixel-btn p-1.5 sm:p-2 bg-[#261f1a] hover:bg-[#382d25] text-[#e3d7c5] cursor-pointer"
                aria-label={isFullscreen ? 'Выйти из полноэкранного режима' : 'Полный экран'}
                title={isFullscreen ? 'Выйти из полноэкранного режима' : 'Полный экран'}
              >
                {isFullscreen ? <Minimize className="w-3.5 h-3.5 sm:w-4 sm:h-4" /> : <Maximize className="w-3.5 h-3.5 sm:w-4 sm:h-4" />}
              </button>
              <button
                onClick={() => {
                  audio.playClick();
                  setModal('settings');
                }}
                className="pixel-btn p-1.5 sm:p-2 bg-[#261f1a] hover:bg-[#382d25] text-[#e3d7c5] cursor-pointer"
                aria-label="Настройки"
              >
                <Settings className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </button>
            </div>
          </div>

          {/* First-person subtle center aim crosshair */}
          {!modal && cameraMode === 'first_person' && (
            <div className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-10 pointer-events-none">
              <div className="w-1.5 h-1.5 rounded-full bg-white/60 ring-1 ring-black/45" />
            </div>
          )}

          {/* Always-visible compact action/warning notice toast (mobile + desktop) */}
          {!modal && hud.hintText && (
            <div
              className={`fixed left-1/2 -translate-x-1/2 z-20 pointer-events-none max-w-[88vw] ${
                hud.isNightDanger || hud.playerHp < 100
                  ? 'top-[6.25rem] sm:top-[7.25rem]'
                  : 'top-12 sm:top-14'
              }`}
            >
              <div className="px-3 py-1 bg-[#1c1612]/92 border-2 border-[#d99d43]/80 text-[11px] sm:text-xs text-[#fff1d4] font-medium text-center shadow-sm">
                {hud.hintText}
              </div>
            </div>
          )}

          {/* Night Beast Danger & HP Badge */}
          {!modal && (hud.isNightDanger || hud.playerHp < 100) && (
            <div className="fixed left-1/2 -translate-x-1/2 top-16 sm:top-20 z-20 pointer-events-none">
              <div
                className={`px-3 py-1.5 border-2 flex items-center gap-2.5 text-xs font-medium ${
                  hud.beastActive
                    ? 'bg-[#3d1714]/95 border-[#ff7066] text-[#ffd9d6]'
                    : hud.isNightDanger
                      ? 'bg-[#2a1d19]/90 border-[#d68c5e] text-[#ffdcb8]'
                      : 'bg-[#1c1713]/90 border-[#594636] text-[#f2ead8]'
                }`}
              >
                <span className="inline-flex items-center gap-1 font-mono-num font-bold">
                  <Heart className="w-3.5 h-3.5 text-[#ff6b5e]" />
                  {hud.playerHp}%
                </span>
                {hud.isNightDanger && (
                  <span>
                    {hud.inBoat
                      ? hud.beastActive
                        ? 'Морской чёрт рядом! Срочно на берег!'
                        : 'Ночь на воде — опасность! Плывите к берегу!'
                      : hud.beastActive
                        ? 'Волки рядом! Бегите в дом!'
                        : hud.houseStage === 2 && hud.houseHasBed
                          ? 'Ночь — ложитесь спать в доме!'
                          : 'Ночь — выходят волки! Постройте дом'}
                  </span>
                )}
              </div>
            </div>
          )}

          {/* Wolf / Sea Devil aftermath banner + friendly free starter float kit button */}
          {beastAlert && !modal && (
            <div className="fixed left-1/2 -translate-x-1/2 top-28 z-30 max-w-[92vw] w-[440px] pointer-events-auto">
              <div className="p-3 bg-[#3d1714]/95 border-2 border-[#ff7066] text-xs text-[#ffe2df] space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <span className="leading-relaxed">{beastAlert}</span>
                  <button
                    onClick={() => setBeastAlert(null)}
                    className="p-0.5 hover:text-white cursor-pointer shrink-0"
                    aria-label="Закрыть предупреждение"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                {isGearSoftlocked && (
                  <button
                    onClick={handleGrantStarterKit}
                    className="pixel-btn w-full py-1.5 text-xs font-semibold bg-[#3d7349] hover:bg-[#488756] text-white border-[#9be8b0] cursor-pointer"
                  >
                    Получить бесплатную поплавочку и наживку
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Storm Lightning Screen Flash */}
          {hud.stormFlash > 0.04 && (
            <div
              className="fixed inset-0 z-10 pointer-events-none bg-sky-100"
              style={{ opacity: hud.stormFlash * 0.34 }}
            />
          )}

          {/* Compact Fishing Power / Spinning Retrieve / Fight 3-Part Load Meter (shrunk cleanly on phones!) */}
          {(hud.fishingPhase === 'charging' ||
            hud.fishingPhase === 'retrieving' ||
            hud.fishingPhase === 'fighting') && (
            <div className="fixed left-1/2 -translate-x-1/2 bottom-[3.1rem] sm:bottom-24 z-20 w-[min(calc(100vw-180px),232px)] sm:w-[min(86vw,340px)] pointer-events-none">
              <div className="pixel-panel px-2 py-1.5 sm:px-3.5 sm:py-2.5 space-y-1 sm:space-y-2 rounded-xl">
                {hud.fishingPhase === 'charging' && (
                  <div>
                    <div className="flex justify-between text-[9.5px] sm:text-xs mb-0.5 sm:mb-1">
                      <span className="text-amber-300 font-medium">Заброс</span>
                      <span className="font-mono-num text-white">{Math.round(hud.castPower * 100)}%</span>
                    </div>
                    <div className="h-1.5 sm:h-2.5 rounded-full bg-slate-950/90 border border-white/10 overflow-hidden">
                      <div
                        className="h-full bg-amber-400"
                        style={{ width: `${Math.round(hud.castPower * 100)}%` }}
                      />
                    </div>
                  </div>
                )}

                {hud.fishingPhase === 'retrieving' && (
                  <>
                    <div className="flex items-center justify-between gap-1.5 text-[9.5px] sm:text-xs">
                      <span
                        className={`font-semibold truncate ${
                          hud.retrieveStyle === 'twitch'
                            ? 'text-emerald-300'
                            : hud.retrieveStyle === 'surface'
                              ? 'text-sky-300'
                              : hud.retrieveStyle === 'bottom'
                                ? 'text-amber-300'
                                : hud.retrieveStyle === 'steady'
                                  ? 'text-cyan-300'
                                  : 'text-slate-300'
                        }`}
                      >
                        {hud.retrieveStyle === 'twitch'
                          ? 'Твичинг'
                          : hud.retrieveStyle === 'surface'
                            ? 'Поверхн.'
                            : hud.retrieveStyle === 'bottom'
                              ? 'У дна'
                              : hud.retrieveStyle === 'steady'
                                ? 'Равном.'
                                : hud.retrieveStyle === 'pause'
                                  ? 'Стоп'
                                  : 'Проводка'}
                      </span>
                      <span className="font-mono-num text-[9px] sm:text-[11px] text-amber-300 shrink-0">
                        {hud.retrieveSpeed}/30
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[8.5px] sm:text-[10px] text-slate-300 font-mono-num">
                      <span>{hud.lureDepthM.toFixed(1)} м · {DEPTH_ZONE_LABELS[hud.depthZone]}</span>
                      {hud.activeLureSpeedRange && (
                        <span className="hidden sm:inline">
                          Раб.: {hud.activeLureSpeedRange[0]}–{hud.activeLureSpeedRange[1]}
                        </span>
                      )}
                    </div>
                    <div className="h-1.5 sm:h-2 rounded-full bg-slate-950/90 border border-white/10 overflow-hidden">
                      <div
                        className="h-full bg-sky-400"
                        style={{ width: `${Math.round((1 - hud.retrieveProgress) * 100)}%` }}
                      />
                    </div>
                  </>
                )}

                {hud.fishingPhase === 'fighting' && (
                  <>
                    <div className="flex items-center justify-between gap-1.5 text-[9.5px] sm:text-xs">
                      <span className={`font-semibold truncate ${hud.overloaded ? 'text-rose-400' : 'text-white'}`}>
                        {hud.overloaded
                          ? `Перегруз! ${hud.hookedWeightKg ? `${hud.hookedWeightKg}кг` : ''}`
                          : hud.fishPulling
                            ? 'Рывок!'
                            : 'Тянем'}
                      </span>
                      <span className="font-mono-num text-slate-200">
                        {Math.round(hud.fishProgress * 100)}%
                      </span>
                    </div>
                    <div className="h-1.5 sm:h-2 rounded-full bg-slate-950/90 border border-white/10 overflow-hidden">
                      <div
                        className="h-full bg-emerald-400"
                        style={{ width: `${Math.round(hud.fishProgress * 100)}%` }}
                      />
                    </div>
                    <div>
                      <div className="flex justify-between text-[8.5px] sm:text-[10px] text-slate-300 mb-0.5">
                        <span className="truncate">
                          Натяж. ({hud.weakestPart === 'line' ? 'лес.' : hud.weakestPart === 'rod' ? 'уд.' : 'кат.'})
                        </span>
                        <span className="font-mono-num">{Math.round(hud.tension * 100)}%</span>
                      </div>
                      <div className="h-1.5 sm:h-2 rounded-full bg-slate-950/90 border border-white/10 overflow-hidden">
                        <div
                          className={`h-full ${
                            hud.tension > 0.78
                              ? 'bg-rose-500'
                              : hud.tension > 0.5
                                ? 'bg-amber-400'
                                : 'bg-sky-400'
                          }`}
                          style={{ width: `${Math.round(hud.tension * 100)}%` }}
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-1.5 pt-1 border-t border-white/10">
                      {(
                        [
                          { id: 'rod', label: 'Удил.', full: 'Удилище', val: hud.rodLoad },
                          { id: 'reel', label: 'Кат.', full: 'Катушка', val: hud.reelLoad },
                          { id: 'line', label: 'Лес.', full: 'Леска', val: hud.lineLoad },
                        ] as const
                      ).map((part) => {
                        const rawPct = Math.round(part.val * 100);
                        const barPct = Math.min(100, rawPct);
                        const isWeak = hud.weakestPart === part.id;
                        return (
                          <div key={part.id}>
                            <div
                              className={`flex justify-between text-[8.5px] sm:text-[10px] mb-0.5 ${
                                rawPct > 115
                                  ? 'text-rose-400 font-bold'
                                  : isWeak
                                    ? 'text-amber-300 font-semibold'
                                    : 'text-slate-400'
                              }`}
                            >
                              <span className="sm:hidden">{part.label}</span>
                              <span className="hidden sm:inline">{part.full}</span>
                              <span className="font-mono-num">{rawPct}%</span>
                            </div>
                            <div className="h-1 sm:h-1.5 rounded-full bg-slate-950/90 overflow-hidden">
                              <div
                                className={`h-full ${
                                  part.val >= 0.95
                                    ? 'bg-rose-500'
                                    : part.val >= 0.65
                                      ? 'bg-amber-400'
                                      : 'bg-emerald-400'
                                }`}
                                style={{ width: `${barPct}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </>
                )}
              </div>
            </div>
          )}

          {/* Catch Card — NO INSTANT SELL! Always goes to Keepnet */}
          {lastCatch && !modal && (
            <div
              className={`fixed right-2 sm:right-3 top-11 sm:top-14 z-20 w-[216px] sm:w-72 max-w-[calc(100vw-16px)] pixel-panel p-2 sm:p-3 safe-x ${
                lastCatch.species.rarity === 'secret'
                  ? 'border-[#ff5ea8]! shadow-[0_0_24px_rgba(244,63,94,0.45)]'
                  : ''
              }`}
            >
              <div className="flex items-start gap-2 sm:gap-3">
                <div className="bg-[#14100d] border-2 border-[#4a3a2d] p-1 sm:p-2 shrink-0 flex items-center justify-center">
                  <PixelFishIcon species={lastCatch.species} size={36} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-[10px] sm:text-[11px] font-medium truncate" style={{ color: RARITY_META[lastCatch.species.rarity].color }}>
                    {lastCatch.species.rarity === 'secret' ? '★ ' : ''}
                    {RARITY_META[lastCatch.species.rarity].label}
                    {lastCatch.caught.isRecord ? ' · Рекорд' : ''}
                  </div>
                  <div className="font-pixel text-xs sm:text-base text-white leading-tight mt-0.5 truncate">
                    {lastCatch.species.name}
                  </div>
                  <div className="text-[10px] sm:text-xs font-mono-num text-[#d9ccb8] mt-0.5">
                    {lastCatch.caught.weightKg} кг · {lastCatch.caught.lengthCm} см
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-1.5 mt-2">
                <button
                  onClick={() => {
                    setLastCatch(null);
                    setModal('keepnet');
                  }}
                  className="pixel-btn flex-1 py-1 text-[10px] sm:text-xs font-semibold bg-[#382d23] hover:bg-[#4a3b2e] text-[#f5d27a] cursor-pointer whitespace-nowrap"
                >
                  В садок
                </button>
                <button
                  onClick={() => setLastCatch(null)}
                  className="pixel-btn flex-1 py-1 text-[10px] sm:text-xs font-medium bg-[#261f1a] hover:bg-[#332a23] text-[#cfc3b2] cursor-pointer whitespace-nowrap"
                >
                  Закрыть
                </button>
              </div>
            </div>
          )}

          {/* Mobile touch controls (free-floating analog joystick + sprint + cast button) */}
          {showTouch && (
            <TouchControls
              fishingPhase={hud.fishingPhase}
              toolMode={hud.toolMode}
              insideHouse={hud.insideHouse}
              isSprinting={hud.isSprinting}
              onVector={handleJoystickVector}
              onAction={handleTouchAction}
              onSprint={handleTouchSprint}
            />
          )}

          {/* Compact bottom bar */}
          <div className="fixed inset-x-0 bottom-0 z-20 flex flex-col items-center gap-1 p-1.5 sm:p-2 safe-bottom safe-x pointer-events-none">
            {/* Always-accessible House Interior controls — animated 3D elevator! */}
            {!modal && hud.insideHouse && hud.elevatorState === 'idle' && (
              <div className="pixel-panel px-2 py-1.5 flex flex-wrap items-center justify-center gap-1 pointer-events-auto text-[10px] sm:text-xs max-w-[96vw]">
                <button
                  onClick={() => engineRef.current?.exitHouse()}
                  className="px-2.5 py-1 bg-[#6e3b2e] hover:bg-[#854738] text-[#ffece3] border border-[#e39b81] cursor-pointer font-semibold inline-flex items-center gap-1 whitespace-nowrap"
                >
                  <DoorOpen className="w-3.5 h-3.5" />
                  Выйти
                </button>
                <span className="px-2 py-1 border-x border-[#4a3a2d] font-mono-num font-bold text-[#fae3a0] whitespace-nowrap">
                  Этаж {hud.currentHouseFloor}/{hud.houseFloors}
                </span>
                {hud.nearHouseSpot === 'elevator' && (
                  <button
                    onClick={() => engineRef.current?.callElevator()}
                    className="px-2.5 py-1 bg-[#8a6024] hover:bg-[#a6752c] text-[#fff4d6] border border-[#f5d27a] cursor-pointer font-semibold whitespace-nowrap"
                  >
                    Вызвать лифт
                  </button>
                )}
                <button
                  onClick={() => engineRef.current?.cycleHouseMood()}
                  className="px-2.5 py-1 bg-[#403428] hover:bg-[#524334] text-[#fae3a0] border border-[#b59457] cursor-pointer font-medium whitespace-nowrap"
                >
                  Свет: {hud.houseMood === 'warm' ? 'Уютный' : hud.houseMood === 'day' ? 'Дневной' : hud.houseMood === 'evening' ? 'Вечерний' : 'Праздник'}
                </button>
                {hud.currentHouseFloor === 1 && (
                  <button
                    onClick={() => engineRef.current?.toggleHouseFireplace()}
                    className={`px-2.5 py-1 border cursor-pointer font-medium whitespace-nowrap ${
                      hud.fireplaceLit
                        ? 'bg-[#7d3b1e] hover:bg-[#964826] text-[#ffe9cc] border-[#f09e54]'
                        : 'bg-[#2a2420] hover:bg-[#38302a] text-[#cfc3b2] border-[#6b5d50]'
                    }`}
                  >
                    {hud.fireplaceLit ? 'Камин: горит' : 'Зажечь камин'}
                  </button>
                )}
                {hud.currentHouseFloor === 3 && (
                  <button
                    onClick={() => engineRef.current?.feedAquarium()}
                    className="px-2.5 py-1 bg-[#1e5c75] hover:bg-[#277594] text-[#dcf7ff] border border-[#72d2f5] cursor-pointer font-medium whitespace-nowrap"
                  >
                    Покормить рыб
                  </button>
                )}
                {hud.currentHouseFloor === 5 && (
                  <button
                    onClick={() => engineRef.current?.toggleHouseVinyl()}
                    className={`px-2.5 py-1 border cursor-pointer font-medium whitespace-nowrap ${
                      hud.vinylPlaying
                        ? 'bg-[#6b2f4d] hover:bg-[#823a5e] text-[#ffe3ef] border-[#ff8fb8]'
                        : 'bg-[#2c2538] hover:bg-[#3b314a] text-[#e6d9fa] border-[#967cc2]'
                    }`}
                  >
                    {hud.vinylPlaying ? 'Пластинка: играет' : 'Включить винил'}
                  </button>
                )}
                {hud.currentHouseFloor === 5 && (hud.nearHouseSpot === 'chill_sofa' || hud.isSittingOnSofa) && (
                  <button
                    onClick={() => engineRef.current?.toggleSitOnSofa()}
                    className="px-2.5 py-1 bg-[#5a3b73] hover:bg-[#6e498c] text-[#f4e6ff] border border-[#d5a8ff] cursor-pointer font-semibold whitespace-nowrap"
                  >
                    {hud.isSittingOnSofa ? 'Встать' : 'Сесть отдохнуть'}
                  </button>
                )}
                {hud.currentHouseFloor === 1 && hud.houseHasBed && (
                  <button
                    onClick={() => engineRef.current?.startSleepInBed()}
                    className={`px-2.5 py-1 text-white border cursor-pointer font-semibold inline-flex items-center gap-1 whitespace-nowrap ${
                      hud.nearHouseSpot === 'bed' || hud.isNightDanger
                        ? 'bg-[#2c5e91] border-[#8ec5ff]'
                        : 'bg-[#2a4559] border-[#75a5cc]'
                    }`}
                  >
                    <Moon className="w-3.5 h-3.5" />
                    Спать
                  </button>
                )}
                <button
                  onClick={() => setModal('house')}
                  className="px-2.5 py-1 bg-[#2f4d36] hover:bg-[#3b6144] text-[#e6ffec] border border-[#78bd86] cursor-pointer font-medium inline-flex items-center gap-1 whitespace-nowrap"
                >
                  <Hammer className="w-3.5 h-3.5" />
                  {hud.currentHouseFloor === 2
                    ? 'Кухня'
                    : hud.currentHouseFloor === 3
                      ? 'Крафт'
                      : hud.currentHouseFloor === 4
                        ? 'Баня / Зал'
                        : hud.currentHouseFloor === 5
                          ? 'Чилл-зона'
                          : hud.currentHouseFloor === 6
                            ? 'Трофеи'
                            : hud.currentHouseFloor === 7
                              ? 'Кузня'
                              : hud.currentHouseFloor === 8
                                ? 'Оранжерея'
                                : hud.currentHouseFloor === 9
                                  ? 'Музей / Кино'
                                  : hud.currentHouseFloor === 10
                                    ? 'Крыша'
                                    : 'Этажи'}
                </button>
              </div>
            )}

            {/* Animated elevator status pill while calling / entering / riding / exiting */}
            {!modal &&
              hud.insideHouse &&
              hud.elevatorState !== 'idle' &&
              hud.elevatorState !== 'selecting' && (
                <div className="pixel-panel px-3 py-1.5 border-[#d9a84e] text-[11px] sm:text-xs font-semibold text-[#fae3a0] pointer-events-none flex items-center gap-2">
                  <span className="font-mono-num px-1.5 py-0.5 bg-[#1a130c] border border-[#a87b32] text-[#ffd873]">
                    {hud.elevatorCabinFloor}
                  </span>
                  <span>
                    {hud.elevatorState === 'calling'
                      ? 'Лифт едет к вам...'
                      : hud.elevatorState === 'entering'
                        ? 'Входим в кабину...'
                        : hud.elevatorState === 'riding'
                          ? `Едем на ${hud.elevatorTargetFloor}-й этаж...`
                          : 'Двери открываются — выходим...'}
                  </span>
                </div>
              )}

            {/* Brass & dark-glass Elevator Cabin Floor Selector Panel */}
            {!modal && hud.insideHouse && hud.elevatorState === 'selecting' && (
              <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/55 backdrop-blur-sm p-3 pointer-events-auto">
                <div className="w-full max-w-[300px] rounded-2xl bg-slate-950/92 border border-amber-400/40 shadow-2xl p-4 space-y-3 text-slate-100">
                  <div className="flex items-center justify-between border-b border-white/10 pb-2">
                    <div>
                      <div className="font-semibold text-base text-amber-300 tracking-wide">Лифт</div>
                      <div className="text-[10px] text-slate-400">Выберите нужный этаж (1–10)</div>
                    </div>
                    <div className="px-2.5 py-1 rounded-lg bg-slate-900 border border-amber-400/45 font-mono-num text-lg font-bold text-amber-300">
                      {hud.elevatorCabinFloor}
                    </div>
                  </div>
                  <div className="space-y-1.5 max-h-[55vh] overflow-y-auto pr-1 pixel-scroll">
                    {[10, 9, 8, 7, 6, 5, 4, 3, 2, 1].map((fl) => {
                      const meta = HOUSE_FLOORS_META[fl - 1];
                      const built = fl <= hud.houseFloors;
                      const isHere = fl === hud.currentHouseFloor;
                      return (
                        <button
                          key={fl}
                          disabled={!built}
                          onClick={() => engineRef.current?.selectElevatorFloor(fl)}
                          className={`w-full px-3 py-2 rounded-xl border flex items-center justify-between gap-2 text-left transition-colors ${
                            isHere
                              ? 'bg-amber-500/20 border-amber-400/60 text-amber-100 cursor-pointer'
                              : built
                                ? 'bg-slate-900/80 hover:bg-slate-800 border-white/10 text-slate-200 cursor-pointer'
                                : 'bg-slate-950/60 border-white/5 text-slate-500 opacity-60 cursor-not-allowed'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span
                              className={`w-6 h-6 shrink-0 flex items-center justify-center font-mono-num font-bold text-xs border ${
                                isHere
                                  ? 'bg-[#f5c84c] text-[#1f150a] border-[#fff0b3]'
                                  : built
                                    ? 'bg-[#1e150e] text-[#f5d27a] border-[#a87b32]'
                                    : 'bg-[#140e0a] text-[#6b5a49] border-[#3d2e20]'
                              }`}
                            >
                              {fl}
                            </span>
                            <span className="text-xs font-medium truncate">
                              {meta.shortTitle.replace(/^\d+ эт · /, '')}
                            </span>
                          </div>
                          <span className="text-[10px] shrink-0 font-mono-num">
                            {isHere ? 'Вы здесь' : built ? 'Ехать →' : 'Не построен'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  <button
                    onClick={() => engineRef.current?.cancelElevator()}
                    className="w-full py-2 text-xs font-semibold bg-[#4d2c22] hover:bg-[#663a2d] border-2 border-[#c9876e] text-[#ffeae0] cursor-pointer"
                  >
                    Выйти из лифта
                  </button>
                </div>
              </div>
            )}

            {/* Contextual boat / house / tree button (compact single pill) */}
            {!modal && !hud.insideHouse && (hud.inBoat || hud.nearSpot === 'boat') && hud.fishingPhase === 'idle' && (
              <div className="pixel-panel px-2 py-1 flex items-center gap-1.5 pointer-events-auto text-[10px] sm:text-[11px] max-w-[94vw]">
                {hud.inBoat && (
                  <span className="text-[#8be8ff] font-mono-num whitespace-nowrap truncate">
                    {hud.currentDepthM.toFixed(1)} м · {hud.shoreDistanceM} м
                    <span className="hidden md:inline"> ({hud.waterZoneLabel})</span>
                  </span>
                )}
                <button
                  onClick={() => engineRef.current?.toggleBoat()}
                  disabled={hud.inBoat && !hud.canDisembark}
                  className="px-2 py-0.5 bg-[#254d5e] hover:bg-[#316378] disabled:opacity-45 disabled:cursor-not-allowed text-[#e8fbff] border border-[#75d5f0] cursor-pointer font-medium whitespace-nowrap shrink-0"
                >
                  {hud.inBoat ? 'На берег' : 'В лодку'}
                </button>
              </div>
            )}

            {!modal && !hud.insideHouse && hud.fishingPhase === 'idle' && hud.nearSpot === 'house' && !hud.inBoat && (
              <div className="pixel-panel px-2 py-1 pointer-events-auto text-[10px] sm:text-[11px]">
                <button
                  onClick={() => {
                    if (hud.houseStage >= 1) engineRef.current?.enterHouse();
                    else setModal('house');
                  }}
                  className="px-2.5 py-1 bg-[#4d3720] hover:bg-[#614528] text-[#fae6b9] border border-[#e3b354] cursor-pointer font-medium inline-flex items-center gap-1 whitespace-nowrap"
                >
                  <Home className="w-3.5 h-3.5" />
                  {hud.houseStage === 0 ? 'Строить дом' : hud.houseStage === 1 ? 'Войти / Достроить' : 'Войти в дом'}
                </button>
              </div>
            )}

            {!modal && !hud.insideHouse && hud.fishingPhase === 'idle' && hud.nearSpot === 'market' && !hud.inBoat && (
              <div className="pixel-panel px-2 py-1 pointer-events-auto text-[10px] sm:text-[11px]">
                <button
                  onClick={() => setModal('market')}
                  className="px-2.5 py-1 bg-[#633229] hover:bg-[#7a3f34] text-[#ffe9d6] border border-[#e08b63] cursor-pointer font-medium whitespace-nowrap"
                >
                  Открыть рынок
                </button>
              </div>
            )}

            {!modal && !hud.insideHouse && hud.fishingPhase === 'idle' && hud.nearSpot === 'tackle' && !hud.inBoat && (
              <div className="pixel-panel px-2 py-1 pointer-events-auto text-[10px] sm:text-[11px]">
                <button
                  onClick={() => setModal('tackle')}
                  className="px-2.5 py-1 bg-[#294d3b] hover:bg-[#35634c] text-[#e3ffef] border border-[#78bd86] cursor-pointer font-medium whitespace-nowrap"
                >
                  Магазин снастей
                </button>
              </div>
            )}

            {!modal && !hud.insideHouse && hud.fishingPhase === 'idle' && hud.nearSpot === 'atlas' && !hud.inBoat && (
              <div className="pixel-panel px-2 py-1 pointer-events-auto text-[10px] sm:text-[11px]">
                <button
                  onClick={() => setModal('atlas')}
                  className="px-2.5 py-1 bg-[#25445e] hover:bg-[#305778] text-[#e6f5ff] border border-[#75b6f0] cursor-pointer font-medium whitespace-nowrap"
                >
                  Карта мира
                </button>
              </div>
            )}

            {!modal && !hud.insideHouse && hud.fishingPhase === 'idle' && hud.nearSpot === 'worms' && !hud.inBoat && (
              <div className="pixel-panel px-2 py-1 pointer-events-auto text-[10px] sm:text-[11px]">
                <button
                  onClick={() => engineRef.current?.triggerWormDig()}
                  disabled={hud.wormsCooldownSec > 0}
                  className="px-2.5 py-1 bg-[#4a3625] hover:bg-[#5e4530] disabled:opacity-45 text-[#fae6b9] border border-[#c99b63] cursor-pointer font-medium whitespace-nowrap"
                >
                  {hud.wormsCooldownSec > 0 ? `Черви (${hud.wormsCooldownSec}с)` : 'Копать червей'}
                </button>
              </div>
            )}

            {!modal && !hud.insideHouse && hud.fishingPhase === 'idle' && hud.nearSpot === 'tree' && !hud.inBoat && (
              <div className="pixel-panel px-2 py-1 pointer-events-auto text-[10px] sm:text-[11px]">
                <button
                  onClick={() => engineRef.current?.triggerChop()}
                  className="px-2.5 py-1 bg-[#4a3723] hover:bg-[#5e462c] text-[#f7dfb2] border border-[#d6a46f] cursor-pointer font-medium inline-flex items-center gap-1 whitespace-nowrap"
                >
                  <Axe className="w-3.5 h-3.5" />
                  Срубить
                </button>
              </div>
            )}

            {!modal && !hud.insideHouse && hud.fishingPhase === 'idle' && hud.nearSpot === 'rock' && !hud.inBoat && (
              <div className="pixel-panel px-2 py-1 pointer-events-auto text-[10px] sm:text-[11px]">
                <button
                  onClick={() => engineRef.current?.triggerMine()}
                  className="px-2.5 py-1 bg-amber-800 hover:bg-amber-700 text-amber-100 border border-amber-400 cursor-pointer font-medium inline-flex items-center gap-1 whitespace-nowrap"
                >
                  <Pickaxe className="w-3.5 h-3.5" />
                  Рубить скалу [F]
                </button>
              </div>
            )}

            {/* Single-row compact controls bar */}
            <div className="w-full flex items-center justify-between gap-1.5">
              <div className="flex items-center gap-1 pointer-events-auto min-w-0">
                {/* Tool mode switcher: Rod / Axe / Pickaxe / Auger */}
                <div className="pixel-panel p-0.5 flex items-center gap-0.5 shrink-0">
                  <button
                    onClick={() => engineRef.current?.setToolMode('rod')}
                    className={`px-1.5 py-1 text-[10px] sm:text-[11px] font-medium cursor-pointer inline-flex items-center gap-1 ${
                      hud.toolMode === 'rod'
                        ? 'bg-[#365c3e] text-[#e6ffeb] border border-[#78bd86]'
                        : 'text-[#cfc3b2] hover:bg-[#332920] border border-transparent'
                    }`}
                    title="Взять удочку (1)"
                  >
                    <Fish className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                    <span className="hidden md:inline">Удочка</span>
                  </button>
                  <button
                    onClick={() => engineRef.current?.setToolMode('axe')}
                    className={`px-1.5 py-1 text-[10px] sm:text-[11px] font-medium cursor-pointer inline-flex items-center gap-1 ${
                      hud.toolMode === 'axe'
                        ? 'bg-[#6b4827] text-[#ffefd4] border border-[#e3b354]'
                        : 'text-[#cfc3b2] hover:bg-[#332920] border border-transparent'
                    }`}
                    title="Взять топор (2)"
                  >
                    <Axe className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                    <span className="hidden md:inline">Топор</span>
                  </button>
                  <button
                    onClick={() => engineRef.current?.setToolMode('pickaxe')}
                    className={`px-1.5 py-1 text-[10px] sm:text-[11px] font-medium cursor-pointer inline-flex items-center gap-1 ${
                      hud.toolMode === 'pickaxe'
                        ? 'bg-amber-700/80 text-amber-100 border border-amber-300'
                        : 'text-[#cfc3b2] hover:bg-[#332920] border border-transparent'
                    }`}
                    title="Взять кирку (3)"
                  >
                    <Pickaxe className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                    <span className="hidden md:inline">Кирка</span>
                  </button>
                  {(hud.season === 'winter' || (save.ownedAugerIds?.length || 0) > 0) && (
                    <button
                      onClick={() => engineRef.current?.setToolMode('auger')}
                      className={`px-1.5 py-1 text-[10px] sm:text-[11px] font-medium cursor-pointer inline-flex items-center gap-1 ${
                        hud.toolMode === 'auger'
                          ? 'bg-sky-700/80 text-sky-100 border border-sky-300'
                          : 'text-[#cfc3b2] hover:bg-[#332920] border border-transparent'
                      }`}
                      title="Взять ледобур"
                    >
                      <Snowflake className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                      <span className="hidden md:inline">Бур</span>
                    </button>
                  )}
                </div>
                {hud.season === 'winter' && hud.onIce && !hud.nearIceHole && (
                  <button
                    onClick={() => engineRef.current?.drillHoleNow()}
                    disabled={hud.isDrilling}
                    className="pixel-btn px-2.5 py-1 text-[10px] sm:text-xs font-semibold bg-sky-500/85 hover:bg-sky-400 text-slate-950 border-sky-200 inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                  >
                    <Snowflake className="w-3 h-3" />
                    <span>{hud.isDrilling ? `Бурение ${Math.round(hud.drillProgress * 100)}%` : 'Бурить лунку'}</span>
                  </button>
                )}

                {/* Compact gear summary button */}
                <button
                  onClick={() => {
                    audio.playClick();
                    setModal('keepnet');
                  }}
                  className="pixel-panel px-2 py-1 flex items-center gap-x-1.5 text-[10px] sm:text-[11px] cursor-pointer hover:brightness-110 min-w-0"
                  title="Открыть садок и сменить снасти (I)"
                >
                  {activeRod ? (
                    <span className="inline-flex items-center gap-1 truncate max-w-[95px] sm:max-w-[150px]">
                      <span className="w-2 h-2 shrink-0 border border-black/50" style={{ backgroundColor: activeRod.color }} />
                      <span className="text-[#f2ead8] font-medium truncate">{activeRod.name}</span>
                    </span>
                  ) : (
                    <span className="text-[#ff7c6e] font-semibold whitespace-nowrap">Нет удочки</span>
                  )}
                  <span className="text-[#594636] hidden lg:inline">·</span>
                  <span className={`hidden lg:inline whitespace-nowrap ${activeReel ? 'text-[#c7b8a3]' : 'text-[#ff7c6e] font-semibold'}`}>
                    {activeReel ? activeReel.name : 'Нет катушки'}
                  </span>
                  <span className="text-[#594636]">·</span>
                  <span className={`font-mono-num whitespace-nowrap ${activeLine ? 'text-[#d9e8f5]' : 'text-[#ff7c6e] font-semibold'}`}>
                    {activeLine ? `${activeLine.diameterMm}мм` : 'Нет'}
                  </span>
                  <span className="text-[#594636]">·</span>
                  {activeRod && baitCompatible && activeBait ? (
                    <span className="inline-flex items-center gap-1 whitespace-nowrap">
                      <span className="w-2 h-2 shrink-0 border border-black/50" style={{ backgroundColor: activeBait.color }} />
                      <span className="hidden md:inline text-[#d9ccb8]">{activeBait.name}</span>
                      <span className={`font-mono-num font-bold ${!activeBait.reusable && activeBaitQty <= 3 ? 'text-[#f28c79]' : 'text-[#f5d27a]'}`}>
                        {activeBait.reusable ? '∞' : activeBaitQty}
                      </span>
                    </span>
                  ) : (
                    <span className="text-[#f0a875] font-medium whitespace-nowrap">!</span>
                  )}
                </button>
              </div>

              {/* Compact inline depth / retrieve speed slider */}
              {hud.isSpinning && hud.toolMode === 'rod' && !modal && (
                <div className="pixel-panel px-1.5 py-0.5 sm:px-2 sm:py-1 flex items-center gap-1.5 pointer-events-auto text-[10px] sm:text-[11px] shrink-0">
                  <button
                    onClick={() => engineRef.current?.setRetrieveSpeed(hud.retrieveSpeed - 1)}
                    className="w-5 h-5 flex items-center justify-center bg-[#261f1a] hover:bg-[#382d25] text-[#f2ead8] border border-[#4d3d2f] cursor-pointer font-mono-num"
                    aria-label="Уменьшить скорость"
                  >
                    −
                  </button>
                  <input
                    type="range"
                    min={1}
                    max={30}
                    step={1}
                    value={hud.retrieveSpeed}
                    onChange={(e) => engineRef.current?.setRetrieveSpeed(Number(e.target.value))}
                    className="w-16 sm:w-24 md:w-32 accent-[#d99d43] cursor-pointer"
                    aria-label="Скорость проводки от 1 до 30"
                  />
                  <button
                    onClick={() => engineRef.current?.setRetrieveSpeed(hud.retrieveSpeed + 1)}
                    className="w-5 h-5 flex items-center justify-center bg-[#261f1a] hover:bg-[#382d25] text-[#f2ead8] border border-[#4d3d2f] cursor-pointer font-mono-num"
                    aria-label="Увеличить скорость"
                  >
                    +
                  </button>
                  <span
                    className={`font-mono-num font-bold whitespace-nowrap ${
                      hud.activeLureSpeedRange &&
                      hud.retrieveSpeed >= hud.activeLureSpeedRange[0] &&
                      hud.retrieveSpeed <= hud.activeLureSpeedRange[1]
                        ? 'text-[#7ef0a6]'
                        : 'text-[#f5d27a]'
                    }`}
                  >
                    {hud.retrieveSpeed}/30
                  </span>
                  {hud.targetFishPreview.length > 0 && (
                    <span className="hidden xl:inline text-[10px] text-[#9be8b0] pl-1.5 border-l border-[#4d3d2f] truncate max-w-[200px]">
                      {hud.targetFishPreview.join(', ')}
                    </span>
                  )}
                </div>
              )}

              {!hud.isSpinning && activeRod && hud.toolMode === 'rod' && !modal && (
                <div className="pixel-panel px-1.5 py-0.5 sm:px-2 sm:py-1 flex items-center gap-1.5 pointer-events-auto text-[10px] sm:text-[11px] shrink-0">
                  <button
                    onClick={() => engineRef.current?.setFloatDepth(hud.floatDepthM - 0.2)}
                    className="w-5 h-5 flex items-center justify-center bg-[#261f1a] hover:bg-[#382d25] text-[#f2ead8] border border-[#4d3d2f] cursor-pointer font-mono-num"
                    aria-label="Уменьшить глубину"
                  >
                    −
                  </button>
                  <input
                    type="range"
                    min={0.3}
                    max={hud.floatMaxDepthM}
                    step={0.1}
                    value={hud.floatDepthM}
                    onChange={(e) => engineRef.current?.setFloatDepth(Number(e.target.value))}
                    className="w-16 sm:w-24 md:w-28 accent-[#69b8f5] cursor-pointer"
                    aria-label="Глубина поплавка"
                  />
                  <button
                    onClick={() => engineRef.current?.setFloatDepth(hud.floatDepthM + 0.2)}
                    className="w-5 h-5 flex items-center justify-center bg-[#261f1a] hover:bg-[#382d25] text-[#f2ead8] border border-[#4d3d2f] cursor-pointer font-mono-num"
                    aria-label="Увеличить глубину"
                  >
                    +
                  </button>
                  <span className="font-mono-num font-bold text-[#8be8ff] whitespace-nowrap">
                    {hud.floatDepthM.toFixed(1)}м
                  </span>
                  <span className="hidden lg:inline text-[10px] text-[#cfc3b2] whitespace-nowrap">
                    {DEPTH_ZONE_LABELS[hud.floatDepthZone]}
                  </span>
                </div>
              )}
            </div>
          </div>
        </>
      )}

      {/* Portrait mode rotate prompt for mobile browsers */}
      {isPortraitMobile && (
        <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center gap-3 bg-[#0e151d]/95 p-6 text-center text-[#f2ead8]">
          <RotateCcw className="w-10 h-10 text-[#f5d27a]" />
          <div className="font-pixel text-xl text-[#f7e7c0]">Поверните экран</div>
          <p className="text-xs text-[#b5a38e] max-w-xs">
            Игра «Тихие Воды» работает только в горизонтальном режиме.
          </p>
        </div>
      )}

      {/* ================= MODALS ================= */}
      {modal === 'atlas' && (
        <WorldAtlasModal
          save={save}
          onClose={() => setModal(null)}
          onTravel={handleTravel}
        />
      )}

      {(modal === 'keepnet' || modal === 'market' || modal === 'tackle' || modal === 'codex') && (
        <InventoryDrawer
          tab={modal}
          save={save}
          onSwitchTab={(t) => setModal(t)}
          onClose={() => setModal(null)}
          onReleaseFish={handleReleaseFish}
          onSellFish={handleSellFish}
          onSellAllFish={handleSellAllFish}
          onSellStone={handleSellStone}
          onSellAllStones={handleSellAllStones}
          onEquipRod={handleEquipRod}
          onEquipReel={(reelId) => {
            audio.playClick();
            commitSave((prev) => ({ ...prev, equippedReelId: reelId }));
          }}
          onEquipLine={(lineId) => {
            audio.playClick();
            commitSave((prev) => ({ ...prev, equippedLineId: lineId }));
          }}
          onEquipBait={(baitId) => {
            audio.playClick();
            commitSave((prev) => ({ ...prev, equippedBaitId: baitId }));
          }}
          onEquipBoat={(boatId) => {
            audio.playClick();
            commitSave((prev) => ({ ...prev, equippedBoatId: boatId }));
          }}
          onEquipAxe={(axeId) => {
            audio.playClick();
            commitSave((prev) => ({ ...prev, equippedAxeId: axeId }));
          }}
          onEquipPickaxe={(pickaxeId) => {
            audio.playClick();
            commitSave((prev) => ({ ...prev, equippedPickaxeId: pickaxeId }));
          }}
          onEquipAuger={(augerId) => {
            audio.playClick();
            commitSave((prev) => ({ ...prev, equippedAugerId: augerId }));
          }}
          onBuyRod={handleBuyRod}
          onBuyReel={handleBuyReel}
          onBuyLine={handleBuyLine}
          onBuyBaitOrLure={handleBuyBaitOrLure}
          onBuyBoat={handleBuyBoat}
          onBuyAxe={handleBuyAxe}
          onBuyPickaxe={handleBuyPickaxe}
          onBuyAuger={handleBuyAuger}
          onGrantEmergencyLine={handleGrantEmergencyLine}
          onGrantEmergencyRod={handleGrantEmergencyRod}
          onGrantEmergencyReel={handleGrantEmergencyReel}
          onGrantStarterKit={handleGrantStarterKit}
        />
      )}

      {/* Urgent Boat-Pull Warning Bar (when giant fish drags the boat toward underwater!) */}
      {!hud.drowningActive && hud.inBoat && hud.fishingPhase === 'fighting' && hud.boatPullDanger > 0.04 && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-40 w-[92vw] max-w-md pointer-events-auto">
          <div className="p-3 rounded-xl bg-red-950/92 border-2 border-red-400 shadow-[0_0_30px_rgba(239,68,68,0.55)] space-y-2">
            <div className="flex items-center justify-between gap-2 text-xs font-bold text-red-100">
              <span className="animate-pulse">⚠ МОНСТР ТЯНЕТ ЛОДКУ ПОД ВОДУ!</span>
              <span className="font-mono-num">{Math.round(hud.boatPullDanger * 100)}%</span>
            </div>
            <div className="w-full h-3 rounded-full bg-slate-950 overflow-hidden border border-red-400/50">
              <div
                className="h-full bg-gradient-to-r from-amber-500 via-red-500 to-rose-600 transition-all duration-75"
                style={{ width: `${Math.min(100, hud.boatPullDanger * 100)}%` }}
              />
            </div>
            <button
              onClick={() => engineRef.current?.cutLineEscape()}
              className="w-full py-1.5 rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs font-bold border border-red-300 cursor-pointer"
            >
              ОБРЕЗАТЬ ЛЕСКУ И СПАСТИСЬ [Q]
            </button>
          </div>
        </div>
      )}

      {/* Full-Screen Underwater Drowning Transition Overlay -> Day 1 Reset */}
      {hud.drowningActive && (
        <div
          className="fixed inset-0 z-50 flex flex-col items-center justify-center pointer-events-auto px-6 text-center transition-colors"
          style={{
            background: `radial-gradient(circle at 50% 35%, rgba(6, 78, 117, ${0.35 + hud.drowningProgress * 0.55}) 0%, rgba(2, 12, 24, ${0.55 + hud.drowningProgress * 0.45}) 72%, rgba(0, 0, 0, ${0.65 + hud.drowningProgress * 0.35}) 100%)`,
          }}
        >
          <div className="max-w-md space-y-4">
            <div className="font-pixel text-2xl sm:text-3xl text-sky-200 drop-shadow-[0_4px_16px_rgba(0,0,0,0.9)]">
              {hud.drowningText || 'Вас утягивает под воду...'}
            </div>
            <div className="w-full h-2.5 rounded-full bg-sky-950/80 overflow-hidden border border-sky-400/40">
              <div
                className="h-full bg-gradient-to-r from-sky-400 via-cyan-300 to-blue-900"
                style={{ width: `${Math.min(100, hud.drowningProgress * 100)}%` }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Full-Screen Sea Devil Leap & Devour Bite Overlay */}
      {hud.seaDevilDevourActive && (
        <div
          className="fixed inset-0 z-50 flex flex-col items-center justify-center pointer-events-auto px-6 text-center overflow-hidden"
          style={{
            background:
              hud.seaDevilDevourProgress < 0.62
                ? `radial-gradient(circle at 50% 50%, rgba(16, 185, 210, ${0.08 + hud.seaDevilDevourProgress * 0.22}) 0%, rgba(4, 18, 28, ${0.22 + hud.seaDevilDevourProgress * 0.42}) 68%, rgba(0, 0, 0, ${0.45 + hud.seaDevilDevourProgress * 0.35}) 100%)`
                : `radial-gradient(circle at 50% 50%, rgba(136, 19, 36, ${Math.max(0.15, 0.92 - (hud.seaDevilDevourProgress - 0.62) * 1.9)}) 0%, rgba(28, 3, 8, 0.96) 55%, rgba(0, 0, 0, 1) 100%)`,
          }}
        >
          {/* Closing upper & lower fang silhouettes right at the bite moment */}
          {hud.seaDevilDevourProgress >= 0.48 && (
            <>
              <div
                className="fixed left-0 right-0 top-0 pointer-events-none flex justify-around"
                style={{
                  transform: `translateY(${hud.seaDevilDevourProgress < 0.62 ? (0.62 - hud.seaDevilDevourProgress) * -280 : 0}%)`,
                }}
              >
                {Array.from({ length: 7 }).map((_, i) => (
                  <div
                    key={`ut-${i}`}
                    style={{
                      width: 0,
                      height: 0,
                      borderLeft: '28px solid transparent',
                      borderRight: '28px solid transparent',
                      borderTop: `${i % 2 === 0 ? 150 : 95}px solid rgba(226, 245, 250, 0.88)`,
                    }}
                  />
                ))}
              </div>
              <div
                className="fixed left-0 right-0 bottom-0 pointer-events-none flex justify-around items-end"
                style={{
                  transform: `translateY(${hud.seaDevilDevourProgress < 0.62 ? (0.62 - hud.seaDevilDevourProgress) * 280 : 0}%)`,
                }}
              >
                {Array.from({ length: 7 }).map((_, i) => (
                  <div
                    key={`lt-${i}`}
                    style={{
                      width: 0,
                      height: 0,
                      borderLeft: '30px solid transparent',
                      borderRight: '30px solid transparent',
                      borderBottom: `${i % 2 === 1 ? 165 : 105}px solid rgba(226, 245, 250, 0.88)`,
                    }}
                  />
                ))}
              </div>
            </>
          )}
          <div className="relative z-10 max-w-md space-y-3">
            <div
              className={`font-pixel text-2xl sm:text-3xl drop-shadow-[0_4px_20px_rgba(0,0,0,0.95)] ${
                hud.seaDevilDevourProgress >= 0.62 ? 'text-red-400' : 'text-cyan-200'
              }`}
            >
              {hud.seaDevilDevourText || 'МОРСКОЙ ЧЁРТ АТАКУЕТ!'}
            </div>
          </div>
        </div>
      )}

      {modal === 'house' && (
        <HouseModal
          save={save}
          initialFloor={hud.insideHouse ? hud.currentHouseFloor : 1}
          currentHouseFloor={hud.currentHouseFloor}
          isNightDanger={hud.isNightDanger}
          insideHouse={hud.insideHouse}
          onClose={() => setModal(null)}
          onBuildStage={handleBuildHouseStage}
          onBuildFloor={handleBuildFloor}
          onCraftFurniture={handleCraftFurniture}
          onSleep={handleSleepAtHouse}
          onEnterHouse={() => {
            setModal(null);
            engineRef.current?.enterHouse();
          }}
          onGoToFloor={(fl) => engineRef.current?.goToHouseFloor(fl)}
          onCookFish={handleCookFish}
          onConsumeFood={handleConsumeFood}
          onBuyFood={handleBuyFood}
          onDrinkFree={handleDrinkFree}
          onCraftBait={handleCraftBait}
          onUseSauna={handleUseSauna}
          onTrainGym={handleTrainGym}
          onUseTelescope={handleUseTelescope}
          onForgeHammer={() => engineRef.current?.triggerForgeHammer()}
          onLaunchFireworks={() => engineRef.current?.triggerFireworks()}
          onSonarPing={() => engineRef.current?.triggerSonarPing()}
        />
      )}

      {modal === 'camp' && (
        <CampModal
          save={save}
          onClose={() => setModal(null)}
          onPlantCrop={handlePlantCrop}
          onHarvestCrop={handleHarvestCrop}
          onCookFish={handleCookFishAtCamp}
          onAdoptPet={handleAdoptPet}
          onEquipPet={handleEquipPet}
          onClaimTrophy={handleClaimTrophy}
        />
      )}

      {modal === 'settings' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-2 sm:p-4 overflow-y-auto">
          <div className="pixel-panel w-full max-w-md max-h-[92vh] overflow-y-auto p-4 sm:p-5 space-y-4 text-[#f2ead8]">
            <div className="flex items-center justify-between border-b-2 border-[#473729] pb-2.5">
              <h2 className="font-pixel text-lg sm:text-xl text-[#f5d27a]">Настройки</h2>
              <button
                onClick={() => {
                  setConfirmReset(false);
                  setSaveFileStatus(null);
                  setModal(null);
                }}
                className="pixel-btn p-1.5 bg-[#382d25] hover:bg-[#4a3b30] cursor-pointer"
                aria-label="Закрыть настройки"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <div className="text-xs text-[#b5a38e] mb-2">Время суток</div>
              <div className="grid grid-cols-4 gap-1.5">
                {[
                  ['Утро', 0.27],
                  ['День', 0.5],
                  ['Закат', 0.75],
                  ['Ночь', 0.94],
                ].map(([label, tod]) => (
                  <button
                    key={label as string}
                    onClick={() => {
                      audio.playClick();
                      engineRef.current?.setTimeOfDay(tod as number);
                    }}
                    className="pixel-btn py-1.5 text-xs bg-[#2e241d] hover:bg-[#42352a] cursor-pointer"
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="text-xs text-[#b5a38e] mb-2">Погода на водоёме</div>
              <div className="flex flex-wrap gap-1.5">
                {(['clear', 'mist', 'rain', 'storm', 'snow', 'petals'] as WeatherKind[]).map((w) => (
                  <button
                    key={w}
                    onClick={() => {
                      audio.playClick();
                      engineRef.current?.setWeather(w);
                    }}
                    className={`px-2.5 py-1.5 text-xs border-2 cursor-pointer ${
                      hud.weather === w
                        ? 'bg-[#d99d43] text-[#1c140a] border-[#f7cf7c]'
                        : 'bg-[#2e241d] text-[#d6c9b8] border-[#524030]'
                    }`}
                  >
                    {WEATHER_LABELS[w]}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="text-xs text-[#b5a38e] mb-1.5">Качество графики (FPS)</div>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { label: 'Низкий', val: 'low' },
                    { label: 'Средний', val: 'medium' },
                    { label: 'Высокий', val: 'high' },
                  ] as { label: string; val: GraphicsQuality }[]
                ).map((opt) => (
                  <button
                    key={opt.val}
                    onClick={() => {
                      audio.playClick();
                      commitSave((prev) => ({ ...prev, graphicsQuality: opt.val }));
                      engineRef.current?.setGraphicsQuality(opt.val);
                    }}
                    className={`py-1.5 text-xs border-2 cursor-pointer font-medium ${
                      (save.graphicsQuality || 'low') === opt.val
                        ? 'bg-[#d99d43] text-[#1c140a] border-[#f7cf7c]'
                        : 'bg-[#2e241d] text-[#d6c9b8] border-[#524030]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              <div className="text-[10px] text-[#9c8b78] mt-1">
                Для бюджетных смартфонов (Galaxy A32, Realme C61/C63) рекомендуется «Низкий» или «Средний».
              </div>
            </div>

            <div>
              <div className="text-xs text-[#b5a38e] mb-2">Экранные кнопки (телефон / APK)</div>
              <div className="grid grid-cols-3 gap-1.5">
                {[
                  { label: 'Авто', val: null },
                  { label: 'Вкл', val: true },
                  { label: 'Выкл', val: false },
                ].map((opt) => (
                  <button
                    key={opt.label}
                    onClick={() => {
                      audio.playClick();
                      commitSave((prev) => ({ ...prev, showTouchControls: opt.val }));
                    }}
                    className={`py-1.5 text-xs border-2 cursor-pointer ${
                      save.showTouchControls === opt.val
                        ? 'bg-[#3d7349] text-white border-[#8ad198]'
                        : 'bg-[#2e241d] text-[#d6c9b8] border-[#524030]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-2.5 border-t-2 border-[#473729] space-y-2">
              <div className="text-xs text-[#b5a38e]">Файл сохранения (защита от вылетов)</div>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  onClick={handleExportSaveFile}
                  className="pixel-btn py-1.5 text-xs font-medium bg-[#254d5e] hover:bg-[#316378] text-[#e8fbff] border-[#75d5f0] cursor-pointer"
                >
                  Сохранить файл
                </button>
                <button
                  onClick={() => importInputRef.current?.click()}
                  className="pixel-btn py-1.5 text-xs font-medium bg-[#2e4736] hover:bg-[#3a5c45] text-[#e3ffef] border-[#78bd86] cursor-pointer"
                >
                  Загрузить файл
                </button>
                <input
                  ref={importInputRef}
                  type="file"
                  accept="application/json,.json"
                  onChange={handleImportSaveFile}
                  className="hidden"
                />
              </div>
              {saveFileStatus && (
                <div className="text-[11px] text-[#f5d27a] leading-snug">{saveFileStatus}</div>
              )}
            </div>

            <div className="pt-3 border-t-2 border-[#473729] flex items-center justify-between gap-3">
              <div className="text-[11px] text-[#9c8b78]">
                Автосохранение каждые 4 сек + резервная копия.
              </div>
              {!confirmReset ? (
                <button
                  onClick={() => setConfirmReset(true)}
                  className="px-3 py-1.5 text-xs text-[#ff9f8f] border-2 border-[#6e3832] bg-[#2e1a18] hover:bg-[#422320] cursor-pointer whitespace-nowrap"
                >
                  Сброс прогресса
                </button>
              ) : (
                <button
                  onClick={handleResetSave}
                  className="px-3 py-1.5 text-xs font-semibold text-white bg-[#b83f33] hover:bg-[#d14a3d] border-2 border-[#ff9f8f] cursor-pointer whitespace-nowrap"
                >
                  Точно сбросить?
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
