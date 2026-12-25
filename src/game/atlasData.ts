import { BiomePalette, Country, RegionId, TreeStyle, WaterBody, WaterLayout, WaterType, WeatherKind } from './types';
import { EXTRA_FISH_SPECIES } from './extraFishData';
import { SEA_FISH_SPECIES } from './seaFishData';

export const REGION_LABELS: Record<RegionId, string> = {
  europe: 'Европа',
  asia: 'Азия',
  north_america: 'Сев. Америка',
  south_america: 'Юж. Америка',
  africa: 'Африка',
  oceania: 'Океания',
};

export const WATER_TYPE_LABELS: Record<WaterType, string> = {
  lake: 'Озеро',
  river: 'Река',
  fjord: 'Фьорд',
  pond: 'Пруд',
  lagoon: 'Лагуна',
  oasis: 'Оазис',
  spring: 'Источник',
  cenote: 'Сенот',
  marsh: 'Болото',
  bay: 'Бухта',
  sea: 'Море',
  ocean: 'Океан',
};

const PALETTES = {
  birch: {
    skyDayTop: '#5b8fb8',
    skyDayBot: '#cbe1ea',
    skySunsetTop: '#5a436e',
    skySunsetBot: '#e89b6b',
    skyNightTop: '#0d1826',
    skyNightBot: '#21354a',
    mountainFar: '#6b8ea3',
    mountainNear: '#4c6d7a',
    grass: '#5d9149',
    grassDark: '#416b34',
    soil: '#704f36',
    soilDark: '#4f3624',
    stone: '#6f7c87',
    stoneDark: '#4d5863',
    sand: '#ccb88b',
    waterTop: '#3e8fb0',
    waterDeep: '#183f59',
    treeTrunk: '#d9d4c7',
    treeLeaf: '#6da34d',
    treeLeafAlt: '#8cc25d',
    accent: '#f0b95b',
  },
  nordic: {
    skyDayTop: '#4e799e',
    skyDayBot: '#bcd4e3',
    skySunsetTop: '#38466e',
    skySunsetBot: '#d98f8c',
    skyNightTop: '#0a1421',
    skyNightBot: '#183342',
    mountainFar: '#627d91',
    mountainNear: '#3e5466',
    grass: '#4c7554',
    grassDark: '#33523a',
    soil: '#5e4b3c',
    soilDark: '#403227',
    stone: '#6a7580',
    stoneDark: '#48525c',
    sand: '#b5b0a2',
    waterTop: '#307496',
    waterDeep: '#122f47',
    treeTrunk: '#5e422e',
    treeLeaf: '#305742',
    treeLeafAlt: '#437356',
    accent: '#6ae8b8',
    aurora: true,
  },
  sakura: {
    skyDayTop: '#719dc7',
    skyDayBot: '#e3d8e6',
    skySunsetTop: '#6e4c73',
    skySunsetBot: '#f5a69d',
    skyNightTop: '#13162b',
    skyNightBot: '#2c2c4d',
    mountainFar: '#8a93ab',
    mountainNear: '#5e627d',
    grass: '#699958',
    grassDark: '#476e3c',
    soil: '#6e503d',
    soilDark: '#4d3629',
    stone: '#737985',
    stoneDark: '#4f545e',
    sand: '#d4c3a5',
    waterTop: '#3e8fa8',
    waterDeep: '#1b4059',
    treeTrunk: '#5c4134',
    treeLeaf: '#f2a4be',
    treeLeafAlt: '#ffcbd9',
    accent: '#ff96b8',
  },
  autumn: {
    skyDayTop: '#5685ad',
    skyDayBot: '#d6dde3',
    skySunsetTop: '#663c48',
    skySunsetBot: '#eb8d57',
    skyNightTop: '#101524',
    skyNightBot: '#283147',
    mountainFar: '#6e7e94',
    mountainNear: '#475666',
    grass: '#708245',
    grassDark: '#4e5c2e',
    soil: '#6e4a31',
    soilDark: '#4a3120',
    stone: '#6e737a',
    stoneDark: '#4a4e54',
    sand: '#c9b389',
    waterTop: '#387e9c',
    waterDeep: '#16394d',
    treeTrunk: '#593d2b',
    treeLeaf: '#c96838',
    treeLeafAlt: '#e69f45',
    accent: '#f2a65a',
  },
  amazon: {
    skyDayTop: '#4e91a8',
    skyDayBot: '#c9e6d9',
    skySunsetTop: '#4f3e61',
    skySunsetBot: '#f09c65',
    skyNightTop: '#0b1c1f',
    skyNightBot: '#183838',
    mountainFar: '#4c7a6b',
    mountainNear: '#2e5747',
    grass: '#3f8a4b',
    grassDark: '#296133',
    soil: '#63432c',
    soilDark: '#422c1d',
    stone: '#616e66',
    stoneDark: '#404a44',
    sand: '#d4be8c',
    waterTop: '#2e8c82',
    waterDeep: '#11403e',
    treeTrunk: '#5e432b',
    treeLeaf: '#2c7a42',
    treeLeafAlt: '#4da851',
    accent: '#7bf09b',
  },
  desert: {
    skyDayTop: '#5697c9',
    skyDayBot: '#f2dfb8',
    skySunsetTop: '#7d4152',
    skySunsetBot: '#f5a55b',
    skyNightTop: '#14172b',
    skyNightBot: '#2e2b45',
    mountainFar: '#b8956e',
    mountainNear: '#8f6c4a',
    grass: '#9c9e58',
    grassDark: '#73753d',
    soil: '#9e754a',
    soilDark: '#705131',
    stone: '#8f7d67',
    stoneDark: '#665745',
    sand: '#e3c78f',
    waterTop: '#2c93a8',
    waterDeep: '#124659',
    treeTrunk: '#597d42',
    treeLeaf: '#4c8044',
    treeLeafAlt: '#70ab57',
    accent: '#ffd06b',
  },
  geyser: {
    skyDayTop: '#4c6f8c',
    skyDayBot: '#c7dce8',
    skySunsetTop: '#423659',
    skySunsetBot: '#e38d6b',
    skyNightTop: '#070f1a',
    skyNightBot: '#142c3d',
    mountainFar: '#4c5966',
    mountainNear: '#2f3840',
    grass: '#5e7850',
    grassDark: '#3f5235',
    soil: '#403b38',
    soilDark: '#292523',
    stone: '#484d54',
    stoneDark: '#2c3036',
    sand: '#6b6761',
    waterTop: '#2c8fa3',
    waterDeep: '#0d3142',
    treeTrunk: '#4d4138',
    treeLeaf: '#3b6149',
    treeLeafAlt: '#588263',
    accent: '#78f5cf',
    aurora: true,
  },
  alpine: {
    skyDayTop: '#3e84bd',
    skyDayBot: '#cce6f2',
    skySunsetTop: '#4c4678',
    skySunsetBot: '#f0a17d',
    skyNightTop: '#0b1626',
    skyNightBot: '#1c3852',
    mountainFar: '#708fa8',
    mountainNear: '#445e70',
    grass: '#4c8f4f',
    grassDark: '#326336',
    soil: '#634d39',
    soilDark: '#423326',
    stone: '#6e7c85',
    stoneDark: '#4c565e',
    sand: '#ccc2a9',
    waterTop: '#2a9fb5',
    waterDeep: '#0f475c',
    treeTrunk: '#594230',
    treeLeaf: '#326e48',
    treeLeafAlt: '#4f9465',
    accent: '#7be3f0',
  },
  tropical: {
    skyDayTop: '#3f8eb8',
    skyDayBot: '#c7ebe4',
    skySunsetTop: '#633c5c',
    skySunsetBot: '#f59f67',
    skyNightTop: '#091821',
    skyNightBot: '#16363d',
    mountainFar: '#548279',
    mountainNear: '#335c55',
    grass: '#3d914e',
    grassDark: '#266134',
    soil: '#735036',
    soilDark: '#4d3524',
    stone: '#787d73',
    stoneDark: '#52574f',
    sand: '#e3d2a6',
    waterTop: '#24a39e',
    waterDeep: '#0e474d',
    treeTrunk: '#664a32',
    treeLeaf: '#2f8c49',
    treeLeafAlt: '#56b560',
    accent: '#ffe066',
  },
  ocean: {
    skyDayTop: '#2b6cb0',
    skyDayBot: '#bfe4f5',
    skySunsetTop: '#3e3d75',
    skySunsetBot: '#f0976e',
    skyNightTop: '#060f1c',
    skyNightBot: '#142d4a',
    mountainFar: '#4c7596',
    mountainNear: '#2f4e69',
    grass: '#4c8256',
    grassDark: '#315738',
    soil: '#735a42',
    soilDark: '#4d3b2a',
    stone: '#667580',
    stoneDark: '#434f59',
    sand: '#dbcba4',
    waterTop: '#1678a6',
    waterDeep: '#092e4a',
    treeTrunk: '#5e4733',
    treeLeaf: '#306e4e',
    treeLeafAlt: '#4f9972',
    accent: '#5ce1ff',
  },
} satisfies Record<string, BiomePalette>;

interface WaterSeed {
  id: string;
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
  weatherBias: WeatherKind;
}

interface CountrySeed {
  id: string;
  code: string;
  name: string;
  region: RegionId;
  treeStyle: TreeStyle;
  defaultWeather: WeatherKind;
  palette: keyof typeof PALETTES;
  travelCost: number;
  flavor: string;
  signatureFishIds: string[];
  waters: WaterSeed[];
}

type ExtraWaterDef = [
  name: string,
  city: string,
  regionNote: string,
  type: WaterType,
  layout: WaterLayout,
  depthMeters: number,
  tempC: number,
  salinity: 'fresh' | 'brackish' | 'salt',
  clarity: 'crystal' | 'clear' | 'murky',
  difficulty: 1 | 2 | 3 | 4 | 5,
  unlockCost: number,
  priceMult: number,
  fishIds: string[],
  description: string,
  trophyTargetKg: number,
  weatherBias: WeatherKind,
];

function buildExtras(prefix: string, startIdx: number, baseSeed: number, defs: ExtraWaterDef[]): WaterSeed[] {
  return defs.map((d, i) => ({
    id: `${prefix}_${startIdx + i}`,
    name: d[0],
    city: d[1],
    regionNote: d[2],
    type: d[3],
    layout: d[4],
    seed: baseSeed + i * 197 + startIdx * 31,
    depthMeters: d[5],
    tempC: d[6],
    salinity: d[7],
    clarity: d[8],
    difficulty: d[9],
    unlockCost: d[10],
    priceMult: d[11],
    fishIds: d[12],
    description: d[13],
    trophyTargetKg: d[14],
    weatherBias: d[15],
  }));
}

const COUNTRY_SEEDS: CountrySeed[] = [
  // ==================== 1. РОССИЯ (20 водоёмов) ====================
  {
    id: 'ru',
    code: 'RU',
    name: 'Россия',
    region: 'europe',
    treeStyle: 'birch',
    defaultWeather: 'clear',
    palette: 'birch',
    travelCost: 0,
    flavor: 'Берёзовые берега, необъятные реки от Волги до Амура и ледяные сибирские глубины.',
    signatureFishIds: ['omul', 'grayling', 'taimen', 'legend_baikal_pearl'],
    waters: [
      {
        id: 'ru_1',
        name: 'Тихий пруд у деревни',
        city: 'д. Сосновка',
        regionNote: 'Смоленская обл. · Центральная Россия',
        layout: 'west_bank',
        type: 'pond',
        seed: 1011,
        depthMeters: 4,
        tempC: 17,
        salinity: 'fresh',
        clarity: 'clear',
        difficulty: 1,
        unlockCost: 0,
        priceMult: 0.78,
        fishIds: ['crucian', 'roach', 'bleak', 'goby', 'perch'],
        description: 'Домашний пруд со спокойным клёвом — здесь начинается путь рыболова.',
        trophyTargetKg: 2.5,
        weatherBias: 'clear',
      },
      {
        id: 'ru_2',
        name: 'Озеро Селигер',
        city: 'г. Осташков',
        regionNote: 'Тверская обл. · Северо-Запад',
        layout: 'peninsula',
        type: 'lake',
        seed: 2029,
        depthMeters: 14,
        tempC: 15,
        salinity: 'fresh',
        clarity: 'clear',
        difficulty: 2,
        unlockCost: 165,
        priceMult: 1.0,
        fishIds: ['bream', 'tench', 'carp_common', 'pike', 'perch'],
        description: 'Широкое озеро с кувшинками и первой зубастой щукой под спиннинг.',
        trophyTargetKg: 12.5,
        weatherBias: 'mist',
      },
      {
        id: 'ru_3',
        name: 'Река Волга (Астрахань)',
        city: 'г. Астрахань',
        regionNote: 'Дельта Волги · Юг России',
        layout: 'delta_bridge',
        type: 'river',
        seed: 3041,
        depthMeters: 18,
        tempC: 21,
        salinity: 'fresh',
        clarity: 'murky',
        difficulty: 3,
        unlockCost: 480,
        priceMult: 1.28,
        fishIds: ['zander', 'catfish_small', 'catfish_wels', 'sturgeon', 'pike'],
        description: 'Мощное течение с глубокими ямами, сомами, судаком и осетром.',
        trophyTargetKg: 58,
        weatherBias: 'clear',
      },
      {
        id: 'ru_4',
        name: 'Озеро Байкал',
        city: 'п. Листвянка',
        regionNote: 'Иркутская обл. · Восточная Сибирь',
        layout: 'north_pier',
        type: 'lake',
        seed: 4073,
        depthMeters: 42,
        tempC: 7,
        salinity: 'fresh',
        clarity: 'crystal',
        difficulty: 4,
        unlockCost: 1120,
        priceMult: 1.66,
        fishIds: ['omul', 'grayling', 'taimen', 'char_arctic', 'legend_baikal_pearl'],
        description: 'База на южном берегу, а хрустальный Байкал уходит далеко на север.',
        trophyTargetKg: 98,
        weatherBias: 'snow',
      },
      ...buildExtras('ru', 5, 11400, [
        ['Мельничный пруд', 'с. Гжель', 'Московская обл.', 'pond', 'south_pier', 5, 18, 'fresh', 'clear', 1, 95, 0.85, ['crucian', 'roach', 'tench', 'bleak', 'chub'], 'Заросший кувшинками пруд у старой мельницы.', 3.2, 'clear'],
        ['Озеро Неро', 'г. Ростов Великий', 'Ярославская обл.', 'lake', 'east_bank', 7, 17, 'fresh', 'murky', 1, 140, 0.92, ['crucian', 'bream', 'perch', 'pike', 'ide'], 'Древнее мелководное озеро у стен кремля.', 6.5, 'mist'],
        ['Река Ока (Серпухов)', 'г. Серпухов', 'Московская обл.', 'river', 'west_bank', 12, 18, 'fresh', 'clear', 2, 240, 1.06, ['bream', 'zander', 'pike', 'catfish_small', 'roach', 'chub', 'ide', 'asp'], 'Песчаные перекаты и глубокие судаковые бровки.', 15, 'clear'],
        ['Псковское озеро', 'г. Псков', 'Псковская обл.', 'lake', 'twin_coves', 11, 16, 'fresh', 'clear', 2, 290, 1.12, ['bream', 'perch', 'pike', 'tench', 'carp_common', 'burbot'], 'Свежий ветер с заливов и стайный лещ.', 14, 'rain'],
        ['Ладожское озеро', 'г. Приозерск', 'Ленинградская обл.', 'lake', 'island_cove', 26, 12, 'fresh', 'clear', 3, 420, 1.24, ['pike', 'zander', 'salmon_atlantic', 'grayling', 'perch', 'burbot', 'asp'], 'Огромное северное море среди гранитных шхер.', 22, 'mist'],
        ['Онежское озеро', 'г. Петрозаводск', 'Карелия', 'lake', 'peninsula', 32, 11, 'fresh', 'crystal', 3, 520, 1.32, ['salmon_atlantic', 'trout_brown', 'grayling', 'pike', 'char_arctic', 'burbot'], 'Чистейшая вода Карелии и дикий лосось.', 24, 'mist'],
        ['Река Дон (Вёшенская)', 'ст. Вёшенская', 'Ростовская обл.', 'river', 'east_bank', 15, 22, 'fresh', 'murky', 3, 590, 1.36, ['carp_common', 'catfish_wels', 'zander', 'bream', 'sturgeon', 'sazan', 'asp', 'sterlet'], 'Широкий степной Дон со старыми корягами.', 48, 'clear'],
        ['Волгоградское вдхр.', 'г. Камышин', 'Волгоградская обл.', 'lake', 'north_pier', 24, 21, 'fresh', 'clear', 3, 660, 1.4, ['zander', 'pike', 'catfish_wels', 'carp_common', 'bream', 'sazan', 'asp'], 'Настоящее волжское раздолье для лодочной ловли.', 52, 'clear'],
        ['Река Кама', 'г. Пермь', 'Пермский край', 'river', 'delta_bridge', 17, 15, 'fresh', 'clear', 3, 740, 1.46, ['pike', 'zander', 'grayling', 'taimen', 'catfish_small', 'sterlet', 'ide', 'burbot'], 'Могучая уральская река с резкими перепадами глубин.', 36, 'rain'],
        ['Телецкое озеро', 'с. Артыбаш', 'Республика Алтай', 'lake', 'south_pier', 38, 9, 'fresh', 'crystal', 4, 880, 1.54, ['grayling', 'taimen', 'trout_brown', 'omul', 'char_arctic', 'nelma'], 'Алтайская жемчужина в окружении таёжных хребтов.', 42, 'mist'],
        ['Река Енисей', 'г. Енисейск', 'Красноярский край', 'river', 'west_bank', 28, 10, 'fresh', 'crystal', 4, 980, 1.6, ['taimen', 'sturgeon', 'grayling', 'omul', 'pike', 'nelma', 'sterlet'], 'Холодная могучая река, где ходит царь-рыба таймень.', 72, 'mist'],
        ['Река Лена', 'г. Якутск', 'Якутия', 'river', 'delta_bridge', 25, 11, 'fresh', 'clear', 4, 1240, 1.72, ['sturgeon', 'taimen', 'omul', 'char_arctic', 'pike', 'nelma'], 'Бескрайние протоки среди суровой северной тайги.', 78, 'snow'],
        ['Река Обь (Ханты)', 'г. Ханты-Мансийск', 'ХМАО', 'river', 'east_bank', 22, 13, 'fresh', 'murky', 4, 1360, 1.78, ['sturgeon', 'pike', 'zander', 'catfish_wels', 'omul', 'sterlet', 'nelma'], 'Слияние Оби и Иртыша — богатейшие рыбные ямы.', 64, 'rain'],
        ['Река Амур', 'г. Хабаровск', 'Дальний Восток', 'river', 'delta_bridge', 24, 18, 'fresh', 'murky', 4, 1520, 1.88, ['taimen', 'sturgeon', 'catfish_wels', 'carp_common', 'pike', 'sazan'], 'Широчайший поток с трофейными хищниками Азии.', 84, 'clear'],
        ['Бухта Камчатки', 'г. Петропавловск', 'Камчатский край', 'bay', 'twin_coves', 34, 7, 'salt', 'crystal', 5, 1860, 2.08, ['salmon_king', 'char_arctic', 'halibut', 'cod', 'trout_rainbow', 'pollock'], 'Вулканические берега и ход гигантской чавычи.', 75, 'mist'],
        ['Шантарская лагуна', 'п. Чумикан', 'Хабаровский край', 'lagoon', 'island_cove', 40, 5, 'salt', 'crystal', 5, 2240, 2.28, ['halibut', 'salmon_king', 'cod', 'sturgeon', 'nelma', 'legend_aurora_salmon'], 'Суровый край Охотского моря для самых смелых рыбаков.', 92, 'snow'],
      ]),
    ],
  },

  // ==================== 2. НОРВЕГИЯ (16 водоёмов) ====================
  {
    id: 'no',
    code: 'NO',
    name: 'Норвегия',
    region: 'europe',
    treeStyle: 'pine',
    defaultWeather: 'mist',
    palette: 'nordic',
    travelCost: 340,
    flavor: 'Хвойные скалы, северное сияние и солёные воды глубочайших фьордов.',
    signatureFishIds: ['cod', 'halibut', 'salmon_atlantic', 'legend_aurora_salmon'],
    waters: [
      {
        id: 'no_1',
        name: 'Река Альта',
        city: 'г. Альта',
        regionNote: 'Финнмарк · Крайний Север',
        layout: 'east_bank',
        type: 'river',
        seed: 5113,
        depthMeters: 12,
        tempC: 8,
        salinity: 'fresh',
        clarity: 'crystal',
        difficulty: 3,
        unlockCost: 0,
        priceMult: 1.38,
        fishIds: ['trout_brown', 'trout_rainbow', 'salmon_atlantic', 'char_arctic'],
        description: 'Ледяная лососёвая река с каменистым берегом — рай для воблеров и вертушек.',
        trophyTargetKg: 18,
        weatherBias: 'mist',
      },
      {
        id: 'no_2',
        name: 'Лофотенская бухта',
        city: 'г. Свольвер',
        regionNote: 'Нурланн · Заполярье',
        layout: 'twin_coves',
        type: 'bay',
        seed: 6197,
        depthMeters: 24,
        tempC: 5,
        salinity: 'salt',
        clarity: 'crystal',
        difficulty: 4,
        unlockCost: 560,
        priceMult: 1.82,
        fishIds: ['sardine', 'mackerel', 'cod', 'tuna_yellow'],
        description: 'Рыбацкий мыс посреди холодной морской бухты со скумбрией и треской.',
        trophyTargetKg: 42,
        weatherBias: 'rain',
      },
      {
        id: 'no_3',
        name: 'Гейрангер-фьорд',
        city: 'п. Гейрангер',
        regionNote: 'Мёре-ог-Ромсдал · Западные фьорды',
        layout: 'north_pier',
        type: 'fjord',
        seed: 7219,
        depthMeters: 38,
        tempC: 6,
        salinity: 'salt',
        clarity: 'crystal',
        difficulty: 5,
        unlockCost: 1350,
        priceMult: 2.28,
        fishIds: ['halibut', 'swordfish', 'lantern_fish', 'legend_aurora_salmon'],
        description: 'Суровый северный фьорд с пристанью на скалах и морскими гигантами.',
        trophyTargetKg: 82,
        weatherBias: 'snow',
      },
      ...buildExtras('no', 4, 21400, [
        ['Озеро Мьёса', 'г. Лиллехаммер', 'Иннландет', 'lake', 'south_pier', 26, 9, 'fresh', 'crystal', 2, 210, 1.24, ['trout_brown', 'perch', 'pike', 'grayling'], 'Крупнейшее озеро Норвегии с холодной форелью.', 16, 'clear'],
        ['Река Гломма', 'г. Эльверум', 'Восточная Норвегия', 'river', 'west_bank', 14, 10, 'fresh', 'clear', 2, 280, 1.3, ['grayling', 'trout_brown', 'pike', 'perch'], 'Быстрые перекаты для лёгкого спиннинга.', 12, 'mist'],
        ['Река Намсен', 'п. Грунг', 'Трёнделаг', 'river', 'delta_bridge', 16, 9, 'fresh', 'crystal', 3, 390, 1.44, ['salmon_atlantic', 'trout_brown', 'char_arctic', 'trout_rainbow'], 'Знаменитая королева лососёвых рек.', 24, 'rain'],
        ['Тронхеймс-фьорд', 'г. Тронхейм', 'Трёнделаг', 'fjord', 'peninsula', 32, 7, 'salt', 'clear', 3, 490, 1.54, ['cod', 'mackerel', 'sardine', 'trout_brown', 'pollock', 'redfish_sea'], 'Широкий залив с богатой треской и скумбрией.', 28, 'rain'],
        ['Согне-фьорд', 'п. Флом', 'Вестланн', 'fjord', 'east_bank', 44, 6, 'salt', 'crystal', 4, 720, 1.72, ['cod', 'halibut', 'mackerel', 'lantern_fish', 'wolffish', 'redfish_sea'], 'Один из самых глубоких фьордов мира.', 56, 'mist'],
        ['Хардангер-фьорд', 'г. Одда', 'Вестланн', 'fjord', 'twin_coves', 36, 8, 'salt', 'crystal', 4, 860, 1.84, ['cod', 'mackerel', 'salmon_atlantic', 'halibut', 'pollock'], 'Зеркальная вода между заснеженными скалами.', 48, 'clear'],
        ['Люсе-фьорд', 'п. Форсанн', 'Ругаланн', 'fjord', 'north_pier', 38, 7, 'salt', 'crystal', 4, 980, 1.9, ['cod', 'halibut', 'tuna_yellow', 'lantern_fish', 'wolffish'], 'Отвесные гранитные стены и глубокие ямы.', 64, 'mist'],
        ['Залив Бергена', 'г. Берген', 'Вестланн', 'bay', 'island_cove', 28, 8, 'salt', 'clear', 4, 1140, 1.98, ['mackerel', 'cod', 'sardine', 'halibut', 'tuna_yellow', 'pollock', 'redfish_sea'], 'Островная гавань у старых деревянных верфей.', 54, 'rain'],
        ['Фьорд Тромсё', 'г. Тромсё', 'Тромс', 'fjord', 'south_pier', 40, 4, 'salt', 'crystal', 5, 1480, 2.18, ['cod', 'halibut', 'char_arctic', 'salmon_king', 'lantern_fish', 'wolffish'], 'Полярные воды под танцем северного сияния.', 78, 'snow'],
        ['Бухта Нарвика', 'г. Нарвик', 'Нурланн', 'bay', 'west_bank', 34, 4, 'salt', 'crystal', 5, 1690, 2.3, ['halibut', 'cod', 'swordfish', 'tuna_yellow', 'wolffish', 'redfish_sea'], 'Снежные вершины и трофейный палтус на глубине.', 86, 'snow'],
        ['Остров Сенья', 'п. Грюллефьорд', 'Тромс', 'lagoon', 'island_cove', 42, 3, 'salt', 'crystal', 5, 1980, 2.44, ['halibut', 'cod', 'swordfish', 'wolffish', 'legend_aurora_salmon'], 'Открытый океан у северных скал Сеньи.', 95, 'mist'],
        ['Мыс Нордкап', 'г. Хоннингсвог', 'Финнмарк', 'bay', 'north_pier', 48, 2, 'salt', 'crystal', 5, 2450, 2.68, ['halibut', 'swordfish', 'cod', 'lantern_fish', 'redfish_sea', 'legend_aurora_salmon'], 'Край Европы — здесь ловится сама легенда Севера.', 112, 'snow'],
        ['Шпицбергенская бухта', 'г. Лонгйир', 'Арктика', 'fjord', 'twin_coves', 45, 1, 'salt', 'crystal', 5, 2890, 2.92, ['char_arctic', 'halibut', 'cod', 'swordfish', 'wolffish', 'legend_aurora_salmon'], 'Ледяная арктическая пустыня и огромные трофеи.', 120, 'snow'],
      ]),
    ],
  },

  // ==================== 3. ЯПОНИЯ (16 водоёмов) ====================
  {
    id: 'jp',
    code: 'JP',
    name: 'Япония',
    region: 'asia',
    treeStyle: 'sakura',
    defaultWeather: 'petals',
    palette: 'sakura',
    travelCost: 620,
    flavor: 'Лепестки сакуры над водой, горячие источники и коралловые лагуны Окинавы.',
    signatureFishIds: ['koi_red', 'volcanic_koi', 'napoleon_wrasse', 'legend_golden_dragon'],
    waters: [
      {
        id: 'jp_1',
        name: 'Пруд Киото с кои',
        city: 'г. Киото',
        regionNote: 'Арасияма · Кансай',
        layout: 'south_pier',
        type: 'pond',
        seed: 8311,
        depthMeters: 5,
        tempC: 19,
        salinity: 'fresh',
        clarity: 'crystal',
        difficulty: 2,
        unlockCost: 0,
        priceMult: 1.48,
        fishIds: ['koi_red', 'bluegill', 'volcanic_koi', 'legend_golden_dragon'],
        description: 'Тихий садовый пруд среди цветущей сакуры и редких карпов кои.',
        trophyTargetKg: 48,
        weatherBias: 'petals',
      },
      {
        id: 'jp_2',
        name: 'Источник Хаконэ',
        city: 'п. Хаконэ',
        regionNote: 'Канагава · У горы Фудзи',
        layout: 'peninsula',
        type: 'spring',
        seed: 9437,
        depthMeters: 9,
        tempC: 34,
        salinity: 'fresh',
        clarity: 'crystal',
        difficulty: 3,
        unlockCost: 760,
        priceMult: 1.9,
        fishIds: ['cave_tetra', 'crystal_axolotl', 'volcanic_koi', 'bass_largemouth', 'legend_sun_oasis'],
        description: 'Тёплый минеральный источник к востоку от деревянного мостка.',
        trophyTargetKg: 26,
        weatherBias: 'mist',
      },
      {
        id: 'jp_3',
        name: 'Бухта Окинавы',
        city: 'г. Наха',
        regionNote: 'Окинава · Южные острова',
        layout: 'island_cove',
        type: 'lagoon',
        seed: 9973,
        depthMeters: 22,
        tempC: 25,
        salinity: 'salt',
        clarity: 'crystal',
        difficulty: 5,
        unlockCost: 1780,
        priceMult: 2.68,
        fishIds: ['clownfish', 'mahi_mahi', 'napoleon_wrasse', 'barramundi', 'legend_mirage_marlin'],
        description: 'Тропический остров посреди самой дорогой бирюзовой лагуны.',
        trophyTargetKg: 145,
        weatherBias: 'clear',
      },
      ...buildExtras('jp', 4, 31400, [
        ['Озеро Бива', 'г. Оцу', 'Сига · Кансай', 'lake', 'west_bank', 22, 18, 'fresh', 'clear', 2, 240, 1.56, ['bass_largemouth', 'bluegill', 'carp_common', 'koi_red'], 'Древнейшее озеро Японии, богатое бассом и кои.', 14, 'petals'],
        ['Озеро Кавагути', 'п. Фудзикавагутико', 'Яманаси', 'lake', 'north_pier', 16, 15, 'fresh', 'crystal', 2, 340, 1.64, ['bass_largemouth', 'trout_rainbow', 'koi_red', 'crucian'], 'Отражение горы Фудзи прямо в зеркале воды.', 12, 'petals'],
        ['Река Камо', 'г. Киото', 'Кансай', 'river', 'east_bank', 7, 17, 'fresh', 'crystal', 2, 420, 1.68, ['koi_red', 'trout_rainbow', 'bluegill', 'roach', 'ayu'], 'Прозрачная городская река под аллеями сакуры.', 11, 'petals'],
        ['Пруды Нары', 'г. Нара', 'Кансай', 'pond', 'twin_coves', 6, 19, 'fresh', 'clear', 2, 480, 1.72, ['koi_red', 'carp_common', 'tench', 'crucian', 'ayu'], 'Спокойная вода у древних деревянных храмов.', 16, 'petals'],
        ['Река Симанто', 'г. Симанто', 'Сикоку', 'river', 'delta_bridge', 14, 18, 'fresh', 'crystal', 3, 680, 1.84, ['trout_brown', 'bass_largemouth', 'eel_electric', 'koi_red', 'ayu'], 'Последняя чистая река Японии без плотин.', 20, 'clear'],
        ['Озеро Тоя', 'п. Тояко', 'Хоккайдо', 'lake', 'island_cove', 32, 11, 'fresh', 'crystal', 3, 860, 1.94, ['salmon_king', 'trout_rainbow', 'char_arctic', 'volcanic_koi'], 'Вулканическая кальдера с островом в центре.', 34, 'mist'],
        ['Залив Суруга', 'г. Сидзуока', 'Тюбу', 'bay', 'south_pier', 38, 17, 'salt', 'crystal', 4, 1120, 2.1, ['tuna_yellow', 'mackerel', 'sardine', 'lantern_fish', 'pufferfish', 'yellowtail'], 'Резкий глубокий свал в океанскую впадину.', 64, 'clear'],
        ['Бухта Идзу', 'г. Симода', 'Сидзуока', 'bay', 'peninsula', 26, 20, 'salt', 'crystal', 4, 1280, 2.2, ['mahi_mahi', 'clownfish', 'mackerel', 'napoleon_wrasse', 'pufferfish', 'yellowtail'], 'Скалистые бухты и прозрачный бирюзовый прибой.', 42, 'petals'],
        ['Озеро Акан', 'г. Кусиро', 'Хоккайдо', 'lake', 'east_bank', 24, 9, 'fresh', 'crystal', 4, 1460, 2.28, ['char_arctic', 'salmon_king', 'trout_brown', 'volcanic_koi'], 'Северная жемчужина Хоккайдо в густых туманах.', 38, 'mist'],
        ['Лагуна Исигаки', 'г. Исигаки', 'Окинава', 'lagoon', 'twin_coves', 20, 26, 'salt', 'crystal', 4, 1640, 2.48, ['clownfish', 'napoleon_wrasse', 'mahi_mahi', 'barramundi', 'lionfish'], 'Коралловый рай с яркими рифовыми трофеями.', 56, 'clear'],
        ['Залив Кагосима', 'г. Кагосима', 'Кюсю', 'bay', 'west_bank', 34, 22, 'salt', 'clear', 5, 1960, 2.6, ['tuna_yellow', 'mahi_mahi', 'swordfish', 'napoleon_wrasse', 'yellowtail', 'pufferfish'], 'Вид на вулкан Сакурадзима и стайный тунец.', 88, 'mist'],
        ['Пролив Мияко', 'г. Миякодзима', 'Окинава', 'lagoon', 'island_cove', 30, 26, 'salt', 'crystal', 5, 2280, 2.82, ['mahi_mahi', 'swordfish', 'tuna_yellow', 'barracuda', 'legend_mirage_marlin'], 'Открытое течение для охоты за марлином.', 128, 'clear'],
        ['Впадина Бонин', 'о. Огасавара', 'Токио · Океан', 'bay', 'north_pier', 46, 24, 'salt', 'crystal', 5, 2950, 3.05, ['swordfish', 'tuna_yellow', 'napoleon_wrasse', 'yellowtail', 'legend_golden_dragon', 'legend_mirage_marlin'], 'Дальние океанские острова и легендарный улов.', 165, 'clear'],
      ]),
    ],
  },

  // ==================== 4. КАНАДА (16 водоёмов) ====================
  {
    id: 'ca',
    code: 'CA',
    name: 'Канада',
    region: 'north_america',
    treeStyle: 'autumn',
    defaultWeather: 'clear',
    palette: 'autumn',
    travelCost: 460,
    flavor: 'Осенние кленовые леса, бирюзовые озёра Скалистых гор и могучие реки лосося.',
    signatureFishIds: ['salmon_king', 'trout_rainbow', 'bass_largemouth', 'sturgeon'],
    waters: buildExtras('ca', 1, 41400, [
      ['Озеро Мускока', 'г. Брейсбридж', 'Онтарио', 'lake', 'south_pier', 16, 15, 'fresh', 'clear', 2, 0, 1.18, ['bass_largemouth', 'perch', 'pike', 'bluegill'], 'Золотая осень и тихие заливы для басса.', 12, 'clear'],
      ['Река Оттава', 'г. Оттава', 'Онтарио', 'river', 'west_bank', 18, 16, 'fresh', 'clear', 2, 180, 1.25, ['pike', 'zander', 'bass_largemouth', 'catfish_small', 'muskellunge'], 'Широкий лесной поток с отличной щукой.', 18, 'clear'],
      ['Озеро Симко', 'г. Барри', 'Онтарио', 'lake', 'peninsula', 22, 13, 'fresh', 'clear', 2, 260, 1.32, ['perch', 'pike', 'trout_rainbow', 'bream', 'burbot'], 'Классическое канадское озеро с окунем.', 14, 'mist'],
      ['Озеро Онтарио', 'г. Кингстон', 'Онтарио', 'lake', 'twin_coves', 34, 12, 'fresh', 'clear', 3, 390, 1.46, ['salmon_king', 'trout_rainbow', 'pike', 'bass_largemouth', 'muskellunge'], 'Настоящее пресноводное море с лососем.', 28, 'rain'],
      ['Река Св. Лаврентия', 'г. Квебек', 'Квебек', 'river', 'delta_bridge', 28, 14, 'brackish', 'clear', 3, 520, 1.56, ['sturgeon', 'pike', 'zander', 'salmon_atlantic', 'muskellunge'], 'Величественный пролив и крупный осётр.', 46, 'mist'],
      ['Озеро Луиза', 'п. Банф', 'Альберта', 'lake', 'north_pier', 26, 7, 'fresh', 'crystal', 3, 640, 1.66, ['trout_rainbow', 'trout_brown', 'char_arctic', 'grayling'], 'Ледниковая бирюза среди снежных пиков.', 19, 'snow'],
      ['Озеро Морейн', 'п. Лейк-Луиз', 'Альберта', 'lake', 'east_bank', 28, 6, 'fresh', 'crystal', 3, 760, 1.74, ['trout_brown', 'char_arctic', 'grayling', 'salmon_atlantic'], 'Высокогорная чаша среди десяти вершин.', 22, 'mist'],
      ['Река Фрейзер', 'г. Ванкувер', 'Брит. Колумбия', 'river', 'delta_bridge', 32, 11, 'brackish', 'murky', 4, 960, 1.9, ['sturgeon', 'white_sturgeon', 'salmon_king', 'trout_rainbow', 'barramundi'], 'Река знаменитых белых осетров-гигантов.', 105, 'rain'],
      ['Озеро Виннипег', 'г. Гимли', 'Манитоба', 'lake', 'south_pier', 18, 13, 'fresh', 'murky', 4, 1120, 1.98, ['zander', 'pike', 'catfish_wels', 'carp_common', 'muskellunge'], 'Просторные волны и трофейный судак.', 44, 'rain'],
      ['Залив Фанди', 'г. Сент-Джон', 'Нью-Брансуик', 'bay', 'twin_coves', 30, 9, 'salt', 'clear', 4, 1340, 2.12, ['cod', 'mackerel', 'salmon_atlantic', 'halibut', 'pollock', 'wolffish'], 'Рекордные океанские приливы и треска.', 52, 'mist'],
      ['Остров Принца Эдуарда', 'г. Шарлоттаун', 'Атлантика', 'bay', 'island_cove', 24, 12, 'salt', 'crystal', 4, 1520, 2.24, ['mackerel', 'cod', 'tuna_yellow', 'sardine', 'redfish_sea'], 'Красные утёсы и стайная морская рыба.', 48, 'clear'],
      ['Река Юкон', 'г. Уайтхорс', 'Юкон', 'river', 'west_bank', 26, 7, 'fresh', 'crystal', 4, 1740, 2.38, ['salmon_king', 'grayling', 'pike', 'char_arctic', 'nelma'], 'Дикий северный край и мощная чавыча.', 45, 'mist'],
      ['Большое Невольничье', 'г. Йеллоунайф', 'Сев.-Зап. тер.', 'lake', 'north_pier', 44, 5, 'fresh', 'crystal', 5, 2060, 2.54, ['pike', 'char_arctic', 'grayling', 'taimen', 'nelma', 'burbot'], 'Огромная северная глубина и гигантская щука.', 62, 'snow'],
      ['Большое Медвежье', 'п. Делине', 'Сев.-Зап. тер.', 'lake', 'island_cove', 46, 3, 'fresh', 'crystal', 5, 2380, 2.72, ['char_arctic', 'trout_brown', 'grayling', 'nelma', 'legend_aurora_salmon'], 'Ледяное озеро за полярным кругом.', 78, 'snow'],
      ['Фьорд Сагеней', 'п. Тадуссак', 'Квебек', 'fjord', 'east_bank', 42, 6, 'salt', 'crystal', 5, 2680, 2.86, ['halibut', 'cod', 'salmon_atlantic', 'lantern_fish', 'wolffish'], 'Глубокий тёмный фьорд и северный палтус.', 86, 'mist'],
      ['Пролив Хайда-Гуай', 'п. Куин-Шарлотт', 'Брит. Колумбия', 'lagoon', 'island_cove', 40, 8, 'salt', 'crystal', 5, 3120, 3.12, ['salmon_king', 'halibut', 'swordfish', 'tuna_yellow', 'white_sturgeon', 'legend_aurora_salmon'], 'Дикие острова Тихого океана на краю света.', 115, 'rain'],
    ]),
  },

  // ==================== 5. БРАЗИЛИЯ (16 водоёмов) ====================
  {
    id: 'br',
    code: 'BR',
    name: 'Бразилия',
    region: 'south_america',
    treeStyle: 'palm',
    defaultWeather: 'clear',
    palette: 'amazon',
    travelCost: 780,
    flavor: 'Изумрудные джунгли Амазонки, влажные болота Пантанала и тёплые океанские бухты.',
    signatureFishIds: ['piranha', 'dorado_river', 'arapaima', 'legend_emerald_leviathan'],
    waters: buildExtras('br', 1, 51400, [
      ['Болото Пантанала', 'г. Корумба', 'Мату-Гросу', 'marsh', 'west_bank', 8, 27, 'fresh', 'murky', 3, 0, 1.56, ['piranha', 'tilapia', 'catfish_small', 'dorado_river', 'peacock_bass'], 'Знойные затоны с зубастыми пираньями.', 14, 'clear'],
      ['Озеро Жануари', 'г. Манаус', 'Амазонас', 'lake', 'island_cove', 12, 28, 'fresh', 'murky', 3, 280, 1.66, ['piranha', 'eel_electric', 'tilapia', 'catfish_small', 'peacock_bass'], 'Гигантские кувшинки среди дикой сельвы.', 18, 'rain'],
      ['Река Риу-Негру', 'г. Манаус', 'Амазонас', 'river', 'east_bank', 22, 28, 'fresh', 'murky', 3, 420, 1.78, ['piranha', 'dorado_river', 'eel_electric', 'catfish_wels', 'peacock_bass', 'redtail_catfish'], 'Тёмная как чай вода и резвые хищники.', 34, 'rain'],
      ['Река Парана', 'г. Фос-ду-Игуасу', 'Парана', 'river', 'delta_bridge', 24, 24, 'fresh', 'clear', 3, 560, 1.88, ['dorado_river', 'catfish_wels', 'carp_common', 'piranha', 'redtail_catfish'], 'Золотой дорадо в бурлящих струях реки.', 38, 'clear'],
      ['Старица Тапажос', 'г. Сантарен', 'Пара', 'river', 'west_bank', 18, 27, 'fresh', 'crystal', 4, 760, 2.0, ['dorado_river', 'arapaima', 'piranha', 'barramundi', 'peacock_bass'], 'Белоснежный песок и чистейшая речная вода.', 68, 'clear'],
      ['Сенот Бонито', 'г. Бонито', 'Мату-Гросу-ду-Сул', 'cenote', 'south_pier', 16, 23, 'fresh', 'crystal', 4, 920, 2.12, ['cave_tetra', 'crystal_axolotl', 'dorado_river', 'legend_star_cenote'], 'Светящийся карстовый провал в джунглях.', 26, 'mist'],
      ['Река Шингу', 'г. Алтамира', 'Пара', 'river', 'peninsula', 20, 27, 'fresh', 'clear', 4, 1140, 2.22, ['dorado_river', 'eel_electric', 'arapaima', 'tigerfish', 'peacock_bass'], 'Каменистые пороги и сильнейшие речные бойцы.', 76, 'clear'],
      ['Дельта Амазонки', 'г. Белен', 'Пара', 'river', 'delta_bridge', 28, 27, 'brackish', 'murky', 4, 1380, 2.38, ['arapaima', 'catfish_wels', 'barramundi', 'eel_electric', 'redtail_catfish'], 'Гигантская река, где вода пахнет океаном.', 112, 'rain'],
      ['Лагуна Патус', 'г. Порту-Алегри', 'Риу-Гранди', 'lagoon', 'north_pier', 14, 21, 'brackish', 'clear', 3, 1520, 2.42, ['barramundi', 'carp_common', 'tilapia', 'mackerel'], 'Просторная южная лагуна у тёплого ветра.', 34, 'clear'],
      ['Бухта Парати', 'г. Парати', 'Рио-де-Жанейро', 'bay', 'twin_coves', 22, 24, 'salt', 'crystal', 4, 1740, 2.58, ['mahi_mahi', 'clownfish', 'napoleon_wrasse', 'mackerel', 'barracuda'], 'Колониальная гавань среди зелёных холмов.', 46, 'clear'],
      ['Архипелаг Ильябела', 'г. Ильябела', 'Сан-Паулу', 'bay', 'island_cove', 28, 24, 'salt', 'crystal', 4, 1960, 2.7, ['mahi_mahi', 'tuna_yellow', 'napoleon_wrasse', 'barramundi', 'barracuda'], 'Тропический остров и стайный дорадо.', 62, 'clear'],
      ['Затон Мадейра', 'г. Порту-Велью', 'Рондония', 'marsh', 'east_bank', 18, 28, 'fresh', 'murky', 5, 2240, 2.86, ['arapaima', 'piranha', 'eel_electric', 'catfish_wels', 'redtail_catfish', 'legend_emerald_leviathan'], 'Здесь обитают настоящие чешуйчатые гиганты.', 140, 'rain'],
      ['Глубокая Амазонка', 'г. Икитос', 'Верхняя Амазония', 'river', 'delta_bridge', 32, 28, 'fresh', 'murky', 5, 2560, 3.02, ['arapaima', 'dorado_river', 'eel_electric', 'redtail_catfish', 'legend_emerald_leviathan'], 'Легендарный изумрудный левиафан в диких водах.', 165, 'rain'],
      ['Лагуна Натал', 'г. Натал', 'Атлантика', 'lagoon', 'south_pier', 26, 26, 'salt', 'crystal', 5, 2790, 3.12, ['mahi_mahi', 'tuna_yellow', 'swordfish', 'napoleon_wrasse', 'barracuda'], 'Солнечные дюны и океанские хищники.', 94, 'clear'],
      ['Бухта Бузиос', 'г. Бузиос', 'Рио-де-Жанейро', 'bay', 'peninsula', 32, 24, 'salt', 'crystal', 5, 3120, 3.24, ['swordfish', 'tuna_yellow', 'mahi_mahi', 'barracuda', 'legend_mirage_marlin'], 'Синий океан с охотой на быстрого марлина.', 138, 'clear'],
      ['Фернанду-ди-Норонья', 'о. Норонья', 'Атлантика', 'lagoon', 'island_cove', 42, 26, 'salt', 'crystal', 5, 3680, 3.55, ['swordfish', 'tuna_yellow', 'napoleon_wrasse', 'mahi_mahi', 'barracuda', 'legend_mirage_marlin'], 'Затерянный архипелаг мировых рекордов.', 175, 'clear'],
    ]),
  },

  // ==================== 6. ЕГИПЕТ (16 водоёмов) ====================
  {
    id: 'eg',
    code: 'EG',
    name: 'Египет',
    region: 'africa',
    treeStyle: 'cactus',
    defaultWeather: 'clear',
    palette: 'desert',
    travelCost: 920,
    flavor: 'Золотые дюны, древний Нил, пустынные оазисы и коралловые глубины Красного моря.',
    signatureFishIds: ['nile_perch', 'tigerfish', 'desert_pupfish', 'legend_sun_oasis'],
    waters: buildExtras('eg', 1, 61400, [
      ['Оазис Сива', 'г. Сива', 'Ливийская пустыня', 'oasis', 'south_pier', 7, 26, 'fresh', 'crystal', 2, 0, 1.48, ['desert_pupfish', 'tilapia', 'carp_common', 'bluegill'], 'Изумрудный источник среди бесконечных барханов.', 10, 'clear'],
      ['Оазис Файюм', 'г. Эль-Файюм', 'Средний Египет', 'oasis', 'west_bank', 10, 25, 'fresh', 'clear', 2, 220, 1.56, ['tilapia', 'carp_common', 'catfish_small', 'desert_pupfish'], 'Древнее солёно-пресное озеро у садов.', 15, 'clear'],
      ['Река Нил (Луксор)', 'г. Луксор', 'Верхний Египет', 'river', 'east_bank', 18, 26, 'fresh', 'murky', 3, 420, 1.72, ['tilapia', 'nile_perch', 'catfish_small', 'tigerfish'], 'Спокойные воды мимо древних каменных храмов.', 42, 'clear'],
      ['Озеро Насер', 'г. Асуан', 'Нубия', 'lake', 'north_pier', 30, 27, 'fresh', 'clear', 4, 680, 1.94, ['nile_perch', 'tigerfish', 'tilapia', 'catfish_wels'], 'Знаменитое водохранилище нильского окуня.', 88, 'clear'],
      ['Оазис Бахария', 'п. Бавити', 'Западная пустыня', 'oasis', 'island_cove', 9, 28, 'fresh', 'crystal', 3, 820, 2.02, ['desert_pupfish', 'cave_tetra', 'tilapia', 'legend_sun_oasis'], 'Горячий ключ под ярким звёздным небом.', 18, 'clear'],
      ['Дельта Нила', 'г. Розетта', 'Средиземноморье', 'river', 'delta_bridge', 16, 23, 'brackish', 'murky', 3, 960, 2.1, ['barramundi', 'tilapia', 'mackerel', 'catfish_wels'], 'Место встречи великого Нила с морем.', 48, 'clear'],
      ['Оазис Дахла', 'г. Мут', 'Пустыня', 'spring', 'peninsula', 11, 30, 'fresh', 'crystal', 3, 1120, 2.18, ['desert_pupfish', 'crystal_axolotl', 'tilapia', 'legend_sun_oasis'], 'Тёплая пустынная вода и редкие виды.', 22, 'clear'],
      ['Асуанский затон', 'г. Асуан', 'Южный Египет', 'river', 'west_bank', 24, 27, 'fresh', 'clear', 4, 1340, 2.34, ['nile_perch', 'tigerfish', 'eel_electric', 'catfish_wels'], 'Гранитные пороги и мощная тигровая рыба.', 74, 'clear'],
      ['Лагуна Эль-Гуна', 'г. Эль-Гуна', 'Красное море', 'lagoon', 'twin_coves', 16, 26, 'salt', 'crystal', 4, 1580, 2.48, ['clownfish', 'mackerel', 'barramundi', 'napoleon_wrasse', 'lionfish'], 'Тёплая бирюзовая лагуна среди кораллов.', 44, 'clear'],
      ['Бухта Хургады', 'г. Хургада', 'Красное море', 'bay', 'east_bank', 28, 25, 'salt', 'crystal', 4, 1790, 2.6, ['napoleon_wrasse', 'mahi_mahi', 'clownfish', 'tuna_yellow', 'lionfish', 'barracuda'], 'Ослепительно чистая вода и рифовые гиганты.', 68, 'clear'],
      ['Залив Шарм-эль-Шейх', 'г. Шарм', 'Синай', 'bay', 'island_cove', 34, 26, 'salt', 'crystal', 4, 2060, 2.76, ['napoleon_wrasse', 'tuna_yellow', 'mahi_mahi', 'swordfish', 'barracuda', 'lionfish'], 'Коралловая стена, уходящая прямо в бездну.', 92, 'clear'],
      ['Лагуна Дахаба', 'г. Дахаб', 'Синай', 'lagoon', 'north_pier', 38, 25, 'salt', 'crystal', 5, 2380, 2.94, ['swordfish', 'tuna_yellow', 'lantern_fish', 'napoleon_wrasse', 'barracuda'], 'Глубокая синяя дыра Красного моря.', 112, 'clear'],
      ['Бухта Марса-Алам', 'г. Марса-Алам', 'Красное море', 'bay', 'south_pier', 32, 26, 'salt', 'crystal', 5, 2640, 3.08, ['mahi_mahi', 'tuna_yellow', 'barramundi', 'swordfish', 'barracuda', 'lionfish'], 'Дикие южные рифы вдали от городов.', 124, 'clear'],
      ['Нубийское море', 'г. Абу-Симбел', 'Южный Египет', 'lake', 'island_cove', 36, 28, 'fresh', 'clear', 5, 2940, 3.2, ['nile_perch', 'tigerfish', 'arapaima', 'legend_sun_oasis'], 'Солнечный рай для охоты за гигантским окунем.', 135, 'clear'],
      ['Мыс Рас-Мохаммед', 'п. Синай', 'Красное море', 'lagoon', 'peninsula', 44, 26, 'salt', 'crystal', 5, 3380, 3.4, ['swordfish', 'tuna_yellow', 'napoleon_wrasse', 'barracuda', 'legend_mirage_marlin'], 'Сильные течения двух заливов и трофейный марлин.', 158, 'clear'],
      ['Коралловая бездна', 'о. Забаргад', 'Южное Красное море', 'bay', 'twin_coves', 48, 27, 'salt', 'crystal', 5, 3960, 3.75, ['swordfish', 'tuna_yellow', 'napoleon_wrasse', 'mahi_mahi', 'barracuda', 'lionfish', 'legend_mirage_marlin', 'legend_star_cenote'], 'Финальная экспедиция к сокровищам южных глубин.', 182, 'clear'],
    ]),
  },

  // ==================== 7. ИСЛАНДИЯ (16 водоёмов) ====================
  {
    id: 'is',
    code: 'IS',
    name: 'Исландия',
    region: 'europe',
    treeStyle: 'pine',
    defaultWeather: 'mist',
    palette: 'geyser',
    travelCost: 0,
    flavor: 'Чёрный базальт, ледниковые реки, горячие источники и северное сияние над фьордами.',
    signatureFishIds: ['is_char_land', 'is_salmon_laxa', 'is_brown_trout_is', 'is_porbeagle'],
    waters: buildExtras('is', 1, 71400, [
      ['Озеро Тингвадлаватн', 'г. Сельфосс', 'Юго-Запад', 'lake', 'west_bank', 28, 7, 'fresh', 'crystal', 3, 0, 2.0, ['is_char_land', 'is_brown_trout_is', 'trout_brown'], 'Кристальный разлом между континентами.', 14, 'mist'],
      ['Река Лакса', 'п. Хусавик', 'Север', 'river', 'east_bank', 12, 9, 'fresh', 'crystal', 3, 200, 2.05, ['is_salmon_laxa', 'is_char_land', 'salmon_atlantic'], 'Стремительный лососёвый поток среди мхов.', 18, 'clear'],
      ['Источник Гейсир', 'п. Хёйкадалюр', 'Долина гейзеров', 'spring', 'south_pier', 10, 14, 'fresh', 'crystal', 3, 350, 2.1, ['is_char_land', 'is_brown_trout_is', 'grayling'], 'Тёплый пар над прозрачным ключом.', 12, 'mist'],
      ['Озеро Миватн', 'п. Рейкьяхлид', 'Север', 'lake', 'island_cove', 14, 8, 'fresh', 'clear', 3, 500, 2.15, ['is_char_land', 'is_brown_trout_is', 'trout_rainbow'], 'Вулканическое озеро с островками лавы.', 16, 'clear'],
      ['Фьорд Боргарфьорд', 'г. Боргарнес', 'Запад', 'fjord', 'peninsula', 32, 6, 'brackish', 'clear', 3, 650, 2.2, ['is_cod_arctic', 'is_haddock_is', 'is_salmon_laxa', 'is_lumpfish'], 'Узкий пролив с мощным приливом.', 24, 'mist'],
      ['Река Хвита', 'п. Флудир', 'Юг', 'river', 'delta_bridge', 16, 7, 'fresh', 'clear', 4, 800, 2.26, ['is_salmon_laxa', 'is_brown_trout_is', 'char_arctic'], 'Белоснежная ледниковая вода и пороги.', 20, 'rain'],
      ['Бухта Рейкьявика', 'г. Рейкьявик', 'Факсафлоуи', 'bay', 'north_pier', 38, 6, 'salt', 'clear', 4, 950, 2.32, ['is_cod_arctic', 'is_haddock_is', 'is_redfish_giant', 'is_lumpfish'], 'Холодные субарктические банки у столицы.', 32, 'mist'],
      ['Фьорд Исафьорд', 'г. Исафьорд', 'Вестфирдир', 'fjord', 'twin_coves', 48, 5, 'salt', 'crystal', 4, 1100, 2.38, ['is_cod_arctic', 'is_wolffish_spot', 'is_blue_ling', 'is_redfish_giant'], 'Отвесные чёрные скалы и глубокая синь.', 46, 'snow'],
      ['Фьорд Эйяфьорд', 'г. Акюрейри', 'Север', 'fjord', 'west_bank', 56, 4, 'salt', 'clear', 4, 1250, 2.44, ['is_cod_arctic', 'is_wolffish_spot', 'is_greenland_halibut', 'is_skate_grey'], 'Длиннейший северный фьорд подо льдом пиков.', 58, 'snow'],
      ['Озеро Лагарфльоут', 'г. Эгильсстадир', 'Восток', 'lake', 'east_bank', 34, 6, 'fresh', 'murky', 4, 1400, 2.5, ['is_brown_trout_is', 'is_char_land', 'is_salmon_laxa'], 'Мутная гладь, о которой слагают легенды.', 28, 'mist'],
      ['Залив Снайфедльснес', 'п. Стиккисхоульмюр', 'Запад', 'bay', 'island_cove', 42, 6, 'salt', 'clear', 4, 1550, 2.56, ['is_wolffish_spot', 'is_redfish_giant', 'is_blue_ling', 'halibut'], 'Тёмные скалы у подножия древнего ледника.', 52, 'rain'],
      ['Фьорд Сейдисфьорд', 'г. Сейдисфьорд', 'Восток', 'fjord', 'south_pier', 52, 5, 'salt', 'crystal', 4, 1700, 2.62, ['is_blue_ling', 'is_greenland_halibut', 'is_cod_arctic', 'is_redfish_giant'], 'Тихое зеркало под разноцветными домиками.', 60, 'mist'],
      ['Река Тьоурса', 'п. Хелла', 'Юг', 'river', 'peninsula', 22, 8, 'fresh', 'clear', 4, 1850, 2.68, ['is_salmon_laxa', 'is_char_land', 'is_brown_trout_is'], 'Самая полноводная река острова вулканов.', 26, 'clear'],
      ['Бухта Вик', 'п. Вик', 'Южное побережье', 'bay', 'east_bank', 46, 7, 'salt', 'clear', 5, 2000, 2.74, ['is_skate_grey', 'is_wolffish_spot', 'is_greenland_halibut', 'is_porbeagle'], 'Чёрный вулканический песок и океанский накат.', 85, 'rain'],
      ['Свал Вестманнаэйяр', 'о. Хеймаэй', 'Юг', 'bay', 'island_cove', 64, 6, 'salt', 'crystal', 5, 2200, 2.8, ['is_greenland_halibut', 'is_skate_grey', 'is_blue_ling', 'is_porbeagle'], 'Глубокие тропы сельдевой акулы и палтуса.', 110, 'mist'],
      ['Пролив Денмарк', 'п. Исафьорд', 'Арктика', 'fjord', 'north_pier', 76, 3, 'salt', 'clear', 5, 2450, 2.9, ['is_porbeagle', 'is_greenland_halibut', 'is_skate_grey', 'is_wolffish_spot', 'is_redfish_giant'], 'Граница Полярного круга — царство северных гигантов.', 135, 'snow'],
    ]),
  },

  // ==================== 8. НОВАЯ ЗЕЛАНДИЯ (16 водоёмов) ====================
  {
    id: 'nz',
    code: 'NZ',
    name: 'Новая Зеландия',
    region: 'oceania',
    treeStyle: 'pine',
    defaultWeather: 'clear',
    palette: 'alpine',
    travelCost: 0,
    flavor: 'Изумрудные озёра, кристальные форелевые реки, Милфорд-Саунд и лакедры Тасманова моря.',
    signatureFishIds: ['nz_brown_trout', 'nz_rainbow_taupo', 'nz_kingfish', 'nz_striped_marlin'],
    waters: buildExtras('nz', 1, 81400, [
      ['Озеро Таупо', 'г. Таупо', 'Северный остров', 'lake', 'west_bank', 28, 15, 'fresh', 'crystal', 3, 0, 2.7, ['nz_rainbow_taupo', 'nz_brown_trout', 'nz_longfin_eel'], 'Гигантская вулканическая кальдера бирюзовой воды.', 14, 'clear'],
      ['Река Тонгариро', 'г. Туранги', 'Северный остров', 'river', 'east_bank', 12, 13, 'fresh', 'crystal', 3, 200, 2.75, ['nz_rainbow_taupo', 'nz_brown_trout', 'trout_rainbow'], 'Мировая столица ловли радужной форели.', 12, 'clear'],
      ['Озеро Роторуа', 'г. Роторуа', 'Залив Пленти', 'lake', 'south_pier', 16, 16, 'fresh', 'clear', 3, 350, 2.8, ['nz_rainbow_taupo', 'nz_brown_trout', 'nz_longfin_eel'], 'Тёплое озеро в облаках геотермального пара.', 15, 'mist'],
      ['Озеро Вакатипу', 'г. Куинстаун', 'Южный остров', 'lake', 'peninsula', 42, 12, 'fresh', 'crystal', 3, 500, 2.85, ['nz_brown_trout', 'nz_salmon_chinook', 'nz_rainbow_taupo'], 'Окружено заснеженными альпийскими вершинами.', 18, 'clear'],
      ['Река Матаура', 'г. Гор', 'Отаго', 'river', 'delta_bridge', 10, 13, 'fresh', 'crystal', 3, 650, 2.9, ['nz_brown_trout', 'nz_longfin_eel', 'grayling'], 'Знаменитая прозрачная река хитрой форели.', 14, 'clear'],
      ['Озеро Текапо', 'п. Текапо', 'Кентербери', 'lake', 'island_cove', 32, 10, 'fresh', 'crystal', 4, 800, 2.96, ['nz_salmon_chinook', 'nz_rainbow_taupo', 'nz_brown_trout'], 'Невероятная молочно-бирюзовая ледниковая вода.', 20, 'clear'],
      ['Бухта Островов', 'г. Паихиа', 'Нортленд', 'bay', 'twin_coves', 28, 19, 'salt', 'crystal', 4, 950, 3.02, ['nz_snapper', 'nz_kahawai', 'nz_trevally_nz', 'nz_kingfish'], 'Тёплый рай из ста сорока четырёх островов.', 38, 'clear'],
      ['Пролив Хаураки', 'г. Окленд', 'Северный остров', 'bay', 'north_pier', 34, 18, 'salt', 'clear', 4, 1100, 3.08, ['nz_snapper', 'nz_kahawai', 'nz_john_dory', 'nz_kingfish'], 'Охота за розовым снаппером и лакедрой.', 42, 'clear'],
      ['Фьорд Милфорд-Саунд', 'п. Милфорд', 'Фьордленд', 'fjord', 'west_bank', 56, 12, 'salt', 'crystal', 4, 1250, 3.14, ['nz_blue_cod', 'nz_groper_hapuku', 'nz_john_dory', 'nz_kingfish'], 'Шумящие водопады падают прямо в тёмный залив.', 58, 'rain'],
      ['Фьорд Даутфул', 'п. Манапоури', 'Фьордленд', 'fjord', 'east_bank', 62, 11, 'salt', 'clear', 4, 1400, 3.2, ['nz_groper_hapuku', 'nz_blue_cod', 'nz_snapper', 'nz_kingfish'], 'Дикий безлюдный фьорд с отвесными скалами.', 64, 'mist'],
      ['Река Ракаиа', 'г. Крайстчёрч', 'Кентербери', 'river', 'delta_bridge', 18, 12, 'brackish', 'clear', 4, 1550, 3.26, ['nz_salmon_chinook', 'nz_kahawai', 'nz_brown_trout'], 'Широкое устье могучей чавычи.', 26, 'clear'],
      ['Остров Уайт-Айленд', 'г. Факатане', 'Залив Пленти', 'bay', 'island_cove', 48, 19, 'salt', 'crystal', 5, 1700, 3.34, ['nz_kingfish', 'nz_groper_hapuku', 'nz_snapper', 'nz_trevally_nz'], 'Вулканические банки гигантской лакедры.', 72, 'clear'],
      ['Мыс Кейп-Реинга', 'п. Кайтаиа', 'Крайний Север', 'bay', 'peninsula', 44, 20, 'salt', 'crystal', 5, 1850, 3.42, ['nz_kingfish', 'nz_snapper', 'nz_john_dory', 'nz_striped_marlin'], 'Слияние Тасманова моря и Тихого океана.', 96, 'clear'],
      ['Пролив Кука', 'г. Веллингтон', 'Центр', 'bay', 'south_pier', 52, 14, 'salt', 'clear', 5, 2000, 3.5, ['nz_groper_hapuku', 'nz_blue_cod', 'nz_kingfish', 'nz_snapper'], 'Сильные течения и могучий каменный окунь.', 76, 'rain'],
      ['Банка Сри-Кингс', 'о. Три-Кингс', 'Нортленд', 'bay', 'twin_coves', 66, 20, 'salt', 'crystal', 5, 2200, 3.6, ['nz_striped_marlin', 'nz_kingfish', 'nz_groper_hapuku', 'nz_snapper'], 'Легендарный риф мировых рекордов по лакедре.', 128, 'clear'],
      ['Бездна Тасмана', 'о. Северный', 'Океан', 'bay', 'north_pier', 78, 19, 'salt', 'crystal', 5, 2450, 3.72, ['nz_striped_marlin', 'nz_kingfish', 'nz_groper_hapuku', 'tuna_yellow'], 'Открытый простор для охоты за марлином.', 160, 'clear'],
    ]),
  },

  // ==================== 9. МЕКСИКА (16 водоёмов) ====================
  {
    id: 'mx',
    code: 'MX',
    name: 'Мексика',
    region: 'north_america',
    treeStyle: 'cactus',
    defaultWeather: 'clear',
    palette: 'desert',
    travelCost: 0,
    flavor: 'Затопленные сеноты Юкатана, тёплые озёра с бассами, Карибские лагуны и голубой марлин Кабо.',
    signatureFishIds: ['mx_roosterfish', 'mx_tarpon', 'mx_blind_bro', 'mx_blue_marlin_mx'],
    waters: buildExtras('mx', 1, 91400, [
      ['Озеро Бакалар', 'г. Четумаль', 'Юкатан', 'lake', 'west_bank', 18, 27, 'fresh', 'crystal', 3, 0, 3.4, ['mx_cichlid_maya', 'mx_bass_guerro', 'tilapia'], 'Лагуна семи оттенков бирюзы.', 12, 'clear'],
      ['Сенот Ик-Киль', 'п. Писте', 'Юкатан', 'cenote', 'south_pier', 26, 24, 'fresh', 'crystal', 3, 200, 3.46, ['mx_blind_bro', 'mx_cichlid_maya', 'cave_tetra'], 'Светящийся колодец среди лиан и солнца.', 10, 'clear'],
      ['Озеро Эль-Сальто', 'г. Масатлан', 'Синалоа', 'lake', 'east_bank', 24, 26, 'fresh', 'clear', 4, 350, 3.52, ['mx_bass_guerro', 'mx_cichlid_maya', 'catfish_small'], 'Мекка трофейного большеротого окуня.', 14, 'clear'],
      ['Лагуна Бока-дель-Рио', 'г. Веракрус', 'Мексиканский залив', 'lagoon', 'delta_bridge', 16, 27, 'brackish', 'clear', 4, 500, 3.58, ['mx_snook', 'mx_tarpon', 'mx_bonefish'], 'Серебристые тарпоны в тёплом устье.', 42, 'clear'],
      ['Сенот Дос-Охос', 'г. Тулум', 'Кинтана-Роо', 'cenote', 'island_cove', 22, 24, 'fresh', 'crystal', 4, 650, 3.64, ['mx_blind_bro', 'mx_cichlid_maya', 'crystal_axolotl'], 'Два голубых глаза подземных рек.', 12, 'mist'],
      ['Лагуна Эспириту-Санто', 'п. Пунта-Альен', 'Карибы', 'lagoon', 'peninsula', 12, 28, 'salt', 'crystal', 4, 800, 3.7, ['mx_bonefish', 'mx_permit', 'mx_snook', 'mx_tarpon'], 'Белоснежные мелководья с альбулой и пермитом.', 34, 'clear'],
      ['Залив Косумель', 'о. Косумель', 'Карибское море', 'bay', 'twin_coves', 34, 27, 'salt', 'crystal', 4, 950, 3.78, ['mx_permit', 'mx_cubera', 'mx_wahoo', 'barracuda'], 'Отвесные коралловые стены и течение.', 56, 'clear'],
      ['Бухта Хольбош', 'о. Хольбош', 'Юкатан', 'lagoon', 'north_pier', 14, 28, 'salt', 'crystal', 4, 1100, 3.84, ['mx_tarpon', 'mx_snook', 'mx_bonefish', 'mx_permit'], 'Миграционные тропы гигантских тарпонов.', 64, 'clear'],
      ['Залив Икстапа', 'г. Сиуатанехо', 'Тихий океан', 'bay', 'west_bank', 28, 28, 'salt', 'crystal', 4, 1250, 3.92, ['mx_roosterfish', 'mx_cubera', 'mx_wahoo', 'mahi_mahi'], 'Рай для ловли рыбы-петуха на поппер.', 54, 'clear'],
      ['Бухта Пуэрто-Вальярта', 'г. Пуэрто-Вальярта', 'Халиско', 'bay', 'east_bank', 38, 27, 'salt', 'crystal', 5, 1400, 4.0, ['mx_roosterfish', 'mx_cubera', 'mx_yellowfin_cortez', 'mahi_mahi'], 'Крупный желтопёрый тунец у скал Бандерас.', 78, 'clear'],
      ['Остров Седрос', 'о. Седрос', 'Нижняя Калифорния', 'bay', 'island_cove', 42, 20, 'salt', 'crystal', 5, 1550, 4.08, ['mx_yellowfin_cortez', 'mx_wahoo', 'mx_roosterfish', 'nz_kingfish'], 'Легендарные скалы и сильные хищники.', 68, 'clear'],
      ['Лагуна Магдалена', 'г. Ла-Пас', 'Нижняя Калифорния', 'lagoon', 'south_pier', 18, 24, 'salt', 'crystal', 4, 1700, 4.14, ['mx_snook', 'mx_roosterfish', 'mx_cubera', 'mx_bonefish'], 'Дикие мангровые каналы полуострова.', 48, 'clear'],
      ['Море Кортеса', 'г. Ла-Пас', 'Нижняя Калифорния', 'bay', 'peninsula', 52, 26, 'salt', 'crystal', 5, 1850, 4.22, ['mx_yellowfin_cortez', 'mx_roosterfish', 'mx_wahoo', 'swordfish'], 'Аквариум мира по версии Кусто.', 94, 'clear'],
      ['Риф Эль-Банко', 'г. Нуэво-Вальярта', 'Тихий океан', 'bay', 'north_pier', 58, 27, 'salt', 'crystal', 5, 2000, 4.3, ['mx_yellowfin_cortez', 'mx_cubera', 'mx_wahoo', 'mx_blue_marlin_mx'], 'Подводный вулкан, полный крупного тунца.', 128, 'clear'],
      ['Мыс Кабо-Сан-Лукас', 'г. Кабо', 'Нижняя Калифорния', 'bay', 'twin_coves', 64, 26, 'salt', 'crystal', 5, 2200, 4.4, ['mx_blue_marlin_mx', 'mx_roosterfish', 'mx_yellowfin_cortez', 'eg_sailfish'], 'Гранитная арка на краю океанского свала.', 175, 'clear'],
      ['Космическая бездна Кабо', 'г. Сан-Хосе', 'Тихий океан', 'bay', 'east_bank', 82, 26, 'salt', 'crystal', 5, 2450, 4.52, ['mx_blue_marlin_mx', 'mx_yellowfin_cortez', 'mx_wahoo', 'swordfish', 'eg_sailfish'], 'Охота на великого голубого марлина!', 210, 'clear'],
    ]),
  },

  // ==================== 10. ТАИЛАНД (16 водоёмов) ====================
  {
    id: 'th',
    code: 'TH',
    name: 'Таиланд',
    region: 'asia',
    treeStyle: 'palm',
    defaultWeather: 'clear',
    palette: 'tropical',
    travelCost: 0,
    flavor: 'Изумрудные джунгли, священный Меконг, карстовые лагуны и величайшие пресноводные гиганты планеты.',
    signatureFishIds: ['th_mekong_cat', 'th_siamese_carp', 'th_giant_snakehead', 'th_giant_stingray'],
    waters: buildExtras('th', 1, 101400, [
      ['Болото Чиангмай', 'г. Чиангмай', 'Север', 'marsh', 'west_bank', 8, 28, 'fresh', 'murky', 3, 0, 4.1, ['th_climbing_perch', 'th_hampala', 'th_featherback'], 'Тёплые заросшие затоны у рисовых террас.', 14, 'clear'],
      ['Пруд Лотосов', 'г. Аюттхая', 'Центр', 'pond', 'south_pier', 10, 29, 'fresh', 'clear', 3, 200, 4.16, ['th_siamese_carp', 'th_featherback', 'th_climbing_perch'], 'Спокойная вода среди розовых лотосов.', 28, 'clear'],
      ['Река Пай', 'г. Мэхонгсон', 'Север', 'river', 'east_bank', 12, 24, 'fresh', 'crystal', 4, 350, 4.24, ['th_golden_mahseer', 'th_hampala', 'th_julien_carp'], 'Горная река сквозь туманные бамбуковые леса.', 22, 'mist'],
      ['Озеро Као-Лаем', 'г. Канчанабури', 'Запад', 'lake', 'island_cove', 24, 28, 'fresh', 'clear', 4, 500, 4.32, ['th_giant_snakehead', 'th_hampala', 'th_featherback', 'th_golden_mahseer'], 'Затопленные джунгли — логово свирепого томана.', 28, 'rain'],
      ['Озеро Чео-Лан', 'п. Кхао-Сок', 'Юг', 'lake', 'peninsula', 36, 28, 'fresh', 'crystal', 4, 650, 4.4, ['th_giant_snakehead', 'th_hampala', 'th_asian_arowana', 'th_julien_carp'], 'Отвесные известняковые башни над изумрудом.', 32, 'mist'],
      ['Река Квай', 'г. Канчанабури', 'Запад', 'river', 'delta_bridge', 18, 27, 'fresh', 'clear', 4, 800, 4.48, ['th_golden_mahseer', 'th_julien_carp', 'th_chao_phraya'], 'Глубокие зелёные плёсы под высокими утёсами.', 38, 'clear'],
      ['Лагуна Краби', 'г. Краби', 'Андаманское море', 'lagoon', 'twin_coves', 16, 29, 'brackish', 'crystal', 4, 950, 4.56, ['th_barramundi_th', 'mx_snook', 'barracuda'], 'Мангровые проходы у подножия красных скал.', 34, 'clear'],
      ['Озеро Бунг-Самран', 'г. Бангкок', 'Центр', 'lake', 'north_pier', 22, 30, 'fresh', 'murky', 5, 1100, 4.66, ['th_mekong_cat', 'th_siamese_carp', 'th_chao_phraya', 'th_asian_arowana'], 'Всемирно известное озеро монстров Меконга!', 140, 'clear'],
      ['Река Чаупхрая', 'г. Бангкок', 'Центр', 'river', 'west_bank', 28, 29, 'brackish', 'murky', 5, 1250, 4.74, ['th_chao_phraya', 'th_giant_stingray', 'th_barramundi_th', 'th_mekong_cat'], 'Великая река, хранящая гигантских скатов.', 135, 'rain'],
      ['Пруд Гильямс', 'г. Краби', 'Юг', 'lake', 'south_pier', 20, 29, 'fresh', 'clear', 5, 1400, 4.82, ['th_siamese_carp', 'th_asian_arowana', 'th_mekong_cat', 'arapaima'], 'Элитный трофейный водоём с редчайшими гигантами.', 120, 'clear'],
      ['Бухта Пханг-Нга', 'г. Пхукет', 'Андаманское море', 'bay', 'island_cove', 24, 29, 'salt', 'crystal', 4, 1550, 4.9, ['th_barramundi_th', 'eg_gt', 'mahi_mahi', 'barracuda'], 'Скалистые острова посреди изумрудного залива.', 56, 'clear'],
      ['Лагуна Пхи-Пхи', 'о. Пхи-Пхи', 'Андаманское море', 'lagoon', 'twin_coves', 32, 29, 'salt', 'crystal', 5, 1700, 4.98, ['eg_gt', 'eg_bluefin_trevally', 'eg_coral_trout', 'eg_sailfish'], 'Коралловый рай кристальных лагун.', 68, 'clear'],
      ['Река Банг-Паконг', 'г. Чаченгсау', 'Восток', 'river', 'delta_bridge', 26, 29, 'brackish', 'murky', 5, 1850, 5.08, ['th_giant_stingray', 'th_barramundi_th', 'th_chao_phraya'], 'Главное место обитания древних речных скатов.', 165, 'rain'],
      ['Средний Меконг', 'г. Нонгкхай', 'Исан', 'river', 'east_bank', 34, 28, 'fresh', 'murky', 5, 2000, 5.18, ['th_mekong_cat', 'th_julien_carp', 'th_giant_stingray', 'th_siamese_carp'], 'Могучий поток, кормящий легенд Азии.', 185, 'rain'],
      ['Симиланские рифы', 'о. Симилан', 'Андаманское море', 'bay', 'peninsula', 48, 28, 'salt', 'crystal', 5, 2200, 5.28, ['eg_gt', 'eg_dogtooth', 'eg_sailfish', 'swordfish', 'tuna_yellow'], 'Дикие гранитные валуны и океанские титаны.', 140, 'clear'],
      ['Глубокий Меконг', 'г. Убонратчатхани', 'Восток', 'river', 'north_pier', 44, 28, 'fresh', 'murky', 5, 2450, 5.45, ['th_mekong_cat', 'th_giant_stingray', 'th_siamese_carp', 'th_giant_snakehead', 'th_asian_arowana', 'th_chao_phraya'], 'Финальное испытание среди пресноводных гигантов планеты.', 195, 'rain'],
    ]),
  },

  // ==================== 11. ВЕЛИКИЕ МОРЯ (12 огромных финальных морей, ×5 больше пруда!) ====================
  {
    id: 'sea_world',
    code: 'SW',
    name: 'Великие моря',
    region: 'oceania',
    treeStyle: 'palm',
    defaultWeather: 'clear',
    palette: 'ocean',
    travelCost: 0,
    flavor: 'Бескрайние открытые моря в 5 раз больше пруда у деревни: от Балтики и Баренцева до Саргассова и Марианской бездны!',
    signatureFishIds: ['as_great_white', 'oj_pacific_bluefin', 'sa_blue_marlin_bermuda', 'ma_oarfish'],
    waters: buildExtras('sea', 1, 204000, [
      ['Балтийское море', 'г. Калининград', 'Янтарный берег', 'sea', 'south_pier', 48, 12, 'brackish', 'clear', 4, 0, 7.2, ['sb_sprat', 'sb_flounder_baltic', 'sb_garfish_baltic', 'sb_sea_trout_baltic', 'sb_twaite_shad', 'sb_fourbeard_rockling'], 'Огромное янтарное море с песчаными дюнами и дикой балтийской кумжей.', 14, 'mist'],
      ['Чёрное море', 'г. Сочи', 'Кавказское побережье', 'sea', 'south_pier', 68, 18, 'salt', 'clear', 4, 0, 7.5, ['sb_scad_black', 'sb_red_mullet', 'sb_bluefish_black', 'sb_turbot_black', 'sb_spiny_dogfish', 'sb_bonito_black', 'sb_common_stingray', 'sb_beluga_black'], 'Просторы южного моря с калканом, луфарём, катраном и белугой.', 95, 'clear'],
      ['Баренцево море', 'п. Териберка', 'Заполярье', 'sea', 'island_cove', 96, 3, 'salt', 'crystal', 5, 0, 7.8, ['ba_arctic_cod_big', 'ba_spotted_wolf', 'ba_atlantic_halibut', 'ba_red_hake_north', 'ba_salmon_barents', 'ba_greenland_shark', 'ba_capelin'], 'Суровое ледяное море китов, палтуса и полярной акулы!', 185, 'snow'],
      ['Охотское море', 'о. Сахалин', 'Дальний Восток', 'sea', 'north_pier', 105, 6, 'salt', 'clear', 5, 0, 8.2, ['oj_sockeye_sea', 'oj_coho_sea', 'oj_giant_pacific_salmon', 'oj_pacific_halibut', 'oj_kamchatka_flounder', 'oj_atka_mackerel', 'oj_pacific_cod_big'], 'Бескрайний северный океан трофейной чавычи и тихоокеанского палтуса.', 190, 'mist'],
      ['Японское море', 'г. Владивосток', 'Приморье', 'sea', 'south_pier', 92, 14, 'salt', 'crystal', 5, 0, 8.5, ['oj_yellowtail_jp', 'oj_japanese_amberjack', 'oj_red_seabream_jp', 'oj_japanese_seabass', 'oj_kinki_rockfish', 'oj_pacific_bluefin'], 'Прозрачные просторы залива Петра Великого — лакедра и голубой тунец!', 220, 'clear'],
      ['Средиземное море', 'о. Крит', 'Вост. Средиземноморье', 'sea', 'island_cove', 110, 21, 'salt', 'crystal', 5, 0, 8.9, ['md_gilthead_bream', 'md_dentex', 'md_dusky_grouper', 'md_amberjack_med', 'md_swordfish_med', 'md_bluefin_med', 'md_spearfish_med'], 'Лазурный простор греческих островов с амберджеком и меч-рыбой.', 240, 'clear'],
      ['Красное море', 'г. Хургада', 'Аравийский разлом', 'sea', 'south_pier', 120, 26, 'salt', 'crystal', 5, 0, 9.3, ['rs_clown_trigger', 'rs_titan_trigger', 'rs_blacktip_reef', 'rs_giant_moray', 'rs_bohar_snapper', 'rs_silvertip_shark', 'rs_manta_reef'], 'Бесконечный сапфировый риф, манты и серебропёрые акулы.', 210, 'clear'],
      ['Норвежское море', 'Лофотенский свал', 'Северная Атлантика', 'sea', 'island_cove', 140, 6, 'salt', 'crystal', 5, 0, 9.8, ['nn_saithe_monster', 'nn_monkfish', 'nn_congereel', 'nn_turbot_north', 'nn_opah_north', 'nn_blue_shark_ns', 'ba_atlantic_halibut'], 'Великий океанский свал Лофотен — рай морских гигантов!', 250, 'rain'],
      ['Карибское море', 'Каймановы о-ва', 'Вест-Индия', 'sea', 'island_cove', 148, 27, 'salt', 'crystal', 5, 0, 10.4, ['cg_red_snapper', 'cg_black_grouper', 'cg_goliath_grouper', 'cg_king_mackerel', 'cg_sailfish_atl', 'cg_tiger_shark_cg', 'cg_eagle_ray_cg'], 'Бирюзовая бездна с групером-голиафом и парусником.', 265, 'clear'],
      ['Коралловое море', 'Барьерный риф', 'Квинсленд', 'sea', 'north_pier', 156, 26, 'salt', 'crystal', 5, 0, 11.1, ['cs_black_marlin', 'cs_coral_trout_gbr', 'cs_maori_wrasse', 'cs_hammerhead_great', 'cs_giant_gt_gbr', 'cs_longtail_tuna', 'as_great_white'], 'Царство чёрного марлина, рыбы-молота и большой белой акулы!', 320, 'clear'],
      ['Саргассово море', 'Бермудские банки', 'Атлантика', 'sea', 'island_cove', 178, 24, 'salt', 'crystal', 5, 0, 12.0, ['sa_bigeye_tuna', 'sa_mahi_gold', 'sa_wahoo_atl', 'sa_mola_mola', 'sa_mako_shortfin', 'sa_blue_marlin_bermuda', 'sa_sword_bermuda'], 'Таинственный океан без берегов — мако, рыба-луна и марлин Бермуд!', 380, 'mist'],
      ['Марианская бездна', 'Жёлоб Челленджер', 'Тихий океан', 'sea', 'island_cove', 240, 10, 'salt', 'crystal', 5, 0, 13.5, ['ma_oarfish', 'ma_goblin_shark', 'ma_frilled_shark', 'ma_coelacanth', 'ma_megamouth', 'ma_snailfish_mariana', 'ma_angler_deep', 'as_whale_shark'], 'Финальное море планеты: древние легенды и монстры глубин!', 450, 'mist'],
    ]),
  },

  // ==================== 12. ВЕЛИКИЕ ОКЕАНЫ (5 гигантских океанов, ×3 больше морей!) ====================
  {
    id: 'ocean_world',
    code: 'OC',
    name: 'Великие океаны',
    region: 'oceania',
    treeStyle: 'palm',
    defaultWeather: 'storm',
    palette: 'ocean',
    travelCost: 0,
    flavor: 'Бескрайние мировые океаны в 3 раза больше морей! Только здесь можно охотиться на гигантских китов, акул и тунцов от 400 до 5 000 кг.',
    signatureFishIds: ['secret_blue_whale', 'secret_whale_shark', 'secret_great_white', 'secret_bluefin_tuna'],
    waters: buildExtras('ocean', 1, 205000, [
      ['Атлантический океан', 'Срединно-Атлантический хребет', 'Открытый океан', 'ocean', 'island_cove', 420, 16, 'salt', 'crystal', 5, 0, 16.0, ['sa_blue_marlin_bermuda', 'sa_mako_shortfin', 'sa_sword_bermuda', 'sa_bigeye_tuna', 'sa_mola_mola', 'secret_bluefin_tuna', 'secret_black_marlin', 'secret_great_white', 'secret_blue_whale'], 'Необозримые просторы Атлантики — в 3 раза больше морей!', 600, 'storm'],
      ['Тихий океан', 'Гавайский разлом', 'Открытый океан', 'ocean', 'island_cove', 560, 23, 'salt', 'crystal', 5, 0, 18.0, ['ps_blue_marlin_pac', 'cs_black_marlin', 'ma_oarfish', 'ma_megamouth', 'as_whale_shark', 'secret_tiger_shark', 'secret_manta_ray', 'secret_whale_shark', 'secret_blue_whale'], 'Величайший океан Земли с китовыми акулами и марлинами.', 950, 'clear'],
      ['Индийский океан', 'Атолл Маврикий', 'Открытый океан', 'ocean', 'island_cove', 490, 26, 'salt', 'crystal', 5, 0, 17.5, ['eg_sailfish', 'eg_gt', 'rs_manta_reef', 'as_southern_bluefin', 'secret_black_marlin', 'secret_tiger_shark', 'secret_manta_ray', 'secret_whale_shark'], 'Тёплая сапфировая бездна гигантских мант и тигровых акул.', 720, 'clear'],
      ['Северный Ледовитый океан', 'Арктический шельф', 'Заполярье', 'ocean', 'island_cove', 380, 1, 'salt', 'crystal', 5, 0, 19.0, ['ba_greenland_shark', 'ba_atlantic_halibut', 'ba_spotted_wolf', 'nn_opah_north', 'secret_greenland_shark', 'secret_colossal_squid', 'secret_blue_whale'], 'Ледяной гигант — родина гренландской акулы и полярного кита.', 880, 'snow'],
      ['Южный океан', 'Пролив Дрейка', 'Антарктика', 'ocean', 'island_cove', 640, 2, 'salt', 'crystal', 5, 0, 22.0, ['as_great_white', 'as_southern_mola', 'as_oarfish_giant', 'as_southern_bluefin', 'secret_colossal_squid', 'secret_mola_mola', 'secret_great_white', 'secret_blue_whale'], 'Ревущие широты планеты — финальное испытание для снастей на 5 000 кг!', 1500, 'storm'],
    ]),
  },
];

const COUNTRY_ORDER = ['ru', 'no', 'is', 'ca', 'jp', 'nz', 'mx', 'th', 'br', 'eg', 'sea_world', 'ocean_world'] as const;

const COUNTRY_PRICE_TIERS: Record<string, { costs: number[]; multRange: [number, number] }> = {
  ru: {
    costs: [0, 85, 130, 185, 250, 325, 410, 505, 610, 725, 850, 985, 1130, 1285, 1450, 1625, 1810, 2005, 2210, 2425],
    multRange: [0.72, 1.45],
  },
  no: {
    costs: [2750, 3000, 3260, 3530, 3810, 4100, 4400, 4710, 5030, 5360, 5700, 6050, 6410, 6780, 7160, 7550],
    multRange: [1.5, 2.02],
  },
  is: {
    costs: [8050, 8550, 9070, 9610, 10170, 10750, 11350, 11970, 12610, 13270, 13950, 14650, 15370, 16110, 16870, 17650],
    multRange: [2.08, 2.58],
  },
  ca: {
    costs: [18600, 19450, 20350, 21300, 22300, 23350, 24450, 25600, 26800, 28050, 29350, 30700, 32100, 33550, 35050, 36600],
    multRange: [2.64, 3.16],
  },
  jp: {
    costs: [38500, 40100, 41750, 43450, 45200, 47000, 48850, 50750, 52700, 54700, 56750, 58850, 61000, 63200, 65450, 67750],
    multRange: [3.22, 3.74],
  },
  nz: {
    costs: [71000, 73800, 76700, 79700, 82800, 86000, 89300, 92700, 96200, 99800, 103500, 107300, 111200, 115200, 119300, 123500],
    multRange: [3.8, 4.32],
  },
  mx: {
    costs: [129000, 133500, 138200, 143100, 148200, 153500, 159000, 164700, 170600, 176700, 183000, 189500, 196200, 203100, 210200, 217500],
    multRange: [4.38, 4.92],
  },
  th: {
    costs: [226000, 233500, 241200, 249100, 257200, 265500, 274000, 282700, 291600, 300700, 310000, 319500, 329200, 339100, 349200, 359500],
    multRange: [4.98, 5.55],
  },
  br: {
    costs: [374000, 386000, 398500, 411500, 425000, 439000, 453500, 468500, 484000, 500000, 516500, 533500, 551000, 569000, 587500, 606500],
    multRange: [5.62, 6.24],
  },
  eg: {
    costs: [630000, 650000, 671000, 693000, 716000, 740000, 765000, 791000, 818000, 846000, 875000, 905000, 936000, 968000, 1001000, 1035000],
    multRange: [6.32, 7.15],
  },
  sea_world: {
    costs: [1100000, 1250000, 1450000, 1700000, 2000000, 2400000, 2900000, 3500000, 4200000, 5100000, 6200000, 7800000],
    multRange: [7.4, 13.5],
  },
  ocean_world: {
    costs: [0, 0, 0, 0, 0],
    multRange: [16.0, 24.0],
  },
};

const ORDERED_COUNTRY_SEEDS: CountrySeed[] = [...COUNTRY_SEEDS].sort(
  (a, b) =>
    COUNTRY_ORDER.indexOf(a.id as (typeof COUNTRY_ORDER)[number]) -
    COUNTRY_ORDER.indexOf(b.id as (typeof COUNTRY_ORDER)[number]),
);

export const COUNTRIES: Country[] = ORDERED_COUNTRY_SEEDS.map((c) => ({
  id: c.id,
  code: c.code,
  name: c.name,
  region: c.region,
  treeStyle: c.treeStyle,
  defaultWeather: c.defaultWeather,
  palette: PALETTES[c.palette],
  travelCost: 0,
  flavor: c.flavor,
  signatureFishIds: c.signatureFishIds,
}));

export const WATERS: WaterBody[] = ORDERED_COUNTRY_SEEDS.flatMap((c) => {
  const tier = COUNTRY_PRICE_TIERS[c.id];
  const baseId = `${c.id}_1`;
  const sorted = [...c.waters].sort((a, b) => {
    if (a.id === baseId) return -1;
    if (b.id === baseId) return 1;
    if (a.difficulty !== b.difficulty) return a.difficulty - b.difficulty;
    return a.unlockCost - b.unlockCost;
  });
  const denom = Math.max(1, sorted.length - 1);
  return sorted.map((w, idx) => {
    const t = idx / denom;
    const priceMult = tier
      ? Number((tier.multRange[0] + (tier.multRange[1] - tier.multRange[0]) * t).toFixed(2))
      : w.priceMult;
    const unlockCost = tier ? (tier.costs[idx] ?? tier.costs[tier.costs.length - 1]) : w.unlockCost;

    // Enrich water body with compatible real-world species (including 300 new sea species!)
    const fishSet = new Set<string>(w.fishIds);
    const pool =
      c.id === 'sea_world' || c.id === 'ocean_world'
        ? [...SEA_FISH_SPECIES, ...EXTRA_FISH_SPECIES]
        : [...EXTRA_FISH_SPECIES, ...SEA_FISH_SPECIES];
    const matches = pool.filter((f) => {
      if (c.id === 'sea_world' || c.id === 'ocean_world') {
        const salOk = f.salinity.includes(w.salinity);
        const tempOk = w.tempC >= f.minTemp - 6 && w.tempC <= f.maxTemp + 6;
        return salOk && f.waterTypes.includes('sea') && tempOk;
      }
      if (c.id === 'no') return f.id.startsWith('no_') || f.id.startsWith('nn_');
      if (c.id === 'ru') return f.id.startsWith('ru_');
      if (c.id === 'jp') return f.id.startsWith('jp_') || f.id.startsWith('oj_');
      if (c.id === 'ca') return f.id.startsWith('ca_');
      if (c.id === 'br') return f.id.startsWith('br_');
      if (c.id === 'eg') return f.id.startsWith('eg_') || f.id.startsWith('rs_');
      if (c.id === 'is') return f.id.startsWith('is_') || f.id.startsWith('no_') || f.id.startsWith('ba_');
      if (c.id === 'nz') return f.id.startsWith('nz_') || f.id.startsWith('as_');
      if (c.id === 'mx') return f.id.startsWith('mx_') || f.id.startsWith('cg_');
      if (c.id === 'th') return f.id.startsWith('th_') || f.id.startsWith('ep_');
      return false;
    }).filter((f) => {
      const salOk = f.salinity.includes(w.salinity);
      const typeOk = f.waterTypes.includes(w.type);
      const tempOk = w.tempC >= f.minTemp - 4 && w.tempC <= f.maxTemp + 4;
      if (c.id === 'sea_world' || c.id === 'ocean_world') return true;
      // On Norwegian & Icelandic fjords/bays, pack huge authentic marine diversity!
      if ((c.id === 'no' || c.id === 'is') && (w.salinity === 'salt' || w.salinity === 'brackish')) {
        return salOk;
      }
      return salOk && (typeOk || tempOk);
    });

    // Deterministically pick a rich variety per water (up to 72 extra species in the grand oceans!)
    const cap = c.id === 'ocean_world' ? 72 : c.id === 'sea_world' ? 64 : c.id === 'no' || c.id === 'is' ? 48 : 24;
    const stride = Math.max(1, (idx % 3) + 1);
    for (let k = 0; k < matches.length && fishSet.size < w.fishIds.length + cap; k++) {
      const f = matches[(k * stride + idx * 3) % matches.length];
      fishSet.add(f.id);
    }

    return {
      ...w,
      countryId: c.id,
      fishIds: Array.from(fishSet),
      unlockCost,
      priceMult,
      hasCave: false,
    };
  });
});

export const COUNTRY_BY_ID: Record<string, Country> = Object.fromEntries(
  COUNTRIES.map((c) => [c.id, c]),
);

export const WATER_BY_ID: Record<string, WaterBody> = Object.fromEntries(
  WATERS.map((w) => [w.id, w]),
);

export const WATERS_BY_COUNTRY: Record<string, WaterBody[]> = {};
for (const w of WATERS) {
  if (!WATERS_BY_COUNTRY[w.countryId]) WATERS_BY_COUNTRY[w.countryId] = [];
  WATERS_BY_COUNTRY[w.countryId].push(w);
}
