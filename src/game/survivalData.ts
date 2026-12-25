import { HouseState } from './types';

export interface FoodItemSpec {
  id: string;
  name: string;
  hunger: number;
  thirst: number;
  energy: number;
  hp: number;
  buyPrice?: number;
  color: string;
  desc: string;
}

export const FOOD_ITEMS: FoodItemSpec[] = [
  {
    id: 'water_bottle',
    name: 'Вода',
    hunger: 0,
    thirst: 42,
    energy: 10,
    hp: 4,
    buyPrice: 25,
    color: '#6ec8f5',
    desc: 'Чистая питьевая вода. Быстро снимает жажду.',
  },
  {
    id: 'tea_thermos',
    name: 'Горячий чай',
    hunger: 5,
    thirst: 36,
    energy: 28,
    hp: 8,
    buyPrice: 45,
    color: '#d99a4e',
    desc: 'Травяной чай из самовара. Бодрит и утоляет жажду.',
  },
  {
    id: 'sandwich',
    name: 'Бутерброд',
    hunger: 32,
    thirst: -4,
    energy: 14,
    hp: 6,
    buyPrice: 40,
    color: '#d4b377',
    desc: 'Простой перекус для берега.',
  },
  {
    id: 'fried_fish',
    name: 'Жареная рыба',
    hunger: 55,
    thirst: -5,
    energy: 26,
    hp: 15,
    color: '#d98a3c',
    desc: 'Сытная жареная рыбка с хрустящей корочкой.',
  },
  {
    id: 'fish_soup',
    name: 'Рыбацкая уха',
    hunger: 65,
    thirst: 35,
    energy: 38,
    hp: 24,
    color: '#f0b85e',
    desc: 'Горячая ароматная уха — снимает и голод, и жажду.',
  },
  {
    id: 'royal_soup',
    name: 'Царская уха',
    hunger: 100,
    thirst: 60,
    energy: 70,
    hp: 50,
    color: '#f7d56c',
    desc: 'Из редкой рыбы! Полностью насыщает и восстанавливает силы.',
  },
  {
    id: 'berry_smoothie',
    name: 'Сок-коктейль',
    hunger: 12,
    thirst: 70,
    energy: 35,
    hp: 15,
    color: '#f07898',
    desc: 'Освежающий напиток из бара на 5-м этаже.',
  },
  {
    id: 'coffee_thermos',
    name: 'Термос с кофе',
    hunger: 4,
    thirst: 32,
    energy: 52,
    hp: 6,
    buyPrice: 65,
    color: '#6b4528',
    desc: 'Крепкий зерновой кофе — мгновенно прогоняет усталость.',
  },
  {
    id: 'kvass_bottle',
    name: 'Домашний квас',
    hunger: 10,
    thirst: 54,
    energy: 22,
    hp: 8,
    buyPrice: 48,
    color: '#a8692c',
    desc: 'Прохладный хлебный квас отлично освежает в жару.',
  },
  {
    id: 'apple_juice',
    name: 'Яблочный сок',
    hunger: 8,
    thirst: 48,
    energy: 18,
    hp: 10,
    buyPrice: 38,
    color: '#e8b95a',
    desc: 'Натуральный сладкий сок из деревенского сада.',
  },
  {
    id: 'cocoa_thermos',
    name: 'Горячее какао',
    hunger: 16,
    thirst: 38,
    energy: 40,
    hp: 14,
    buyPrice: 75,
    color: '#8f5238',
    desc: 'Согревает в холодный дождь или на северном фьорде.',
  },
  {
    id: 'pastries',
    name: 'Сдобная булочка',
    hunger: 28,
    thirst: -6,
    energy: 20,
    hp: 8,
    buyPrice: 35,
    color: '#e3b268',
    desc: 'Мягкая выпечка с корицей для быстрого перекуса.',
  },
  {
    id: 'cheese_pie',
    name: 'Сырный пирог',
    hunger: 48,
    thirst: -8,
    energy: 26,
    hp: 14,
    buyPrice: 82,
    color: '#f0c85e',
    desc: 'Горячий сытный пирог из печи с тягучим сыром.',
  },
  {
    id: 'berry_pie',
    name: 'Ягодный пирог',
    hunger: 40,
    thirst: 12,
    energy: 36,
    hp: 18,
    buyPrice: 95,
    color: '#c95b7a',
    desc: 'Домашний пирог с лесными ягодами — поднимает силы.',
  },
  {
    id: 'energy_bar',
    name: 'Энерго-батончик',
    hunger: 26,
    thirst: -4,
    energy: 60,
    hp: 10,
    buyPrice: 90,
    color: '#c97d3c',
    desc: 'Орехи и мёд дают мощный заряд бодрости для бега.',
  },
  {
    id: 'fish_jerky',
    name: 'Вяленая рыбка',
    hunger: 38,
    thirst: -14,
    energy: 24,
    hp: 12,
    buyPrice: 68,
    color: '#b88c58',
    desc: 'Долго хранится в сумке, но потом захочется пить.',
  },
  {
    id: 'meat_broth',
    name: 'Крепкий бульон',
    hunger: 52,
    thirst: 44,
    energy: 38,
    hp: 26,
    buyPrice: 115,
    color: '#d9a44e',
    desc: 'Горячий навар быстро возвращает здоровье после холода.',
  },
  {
    id: 'grilled_trout',
    name: 'Форель на углях',
    hunger: 74,
    thirst: 6,
    energy: 44,
    hp: 28,
    buyPrice: 155,
    color: '#e89566',
    desc: 'Нежное филе с лимоном и дымком от костра.',
  },
  {
    id: 'smoked_salmon',
    name: 'Копчёный лосось',
    hunger: 82,
    thirst: -6,
    energy: 50,
    hp: 32,
    buyPrice: 195,
    color: '#e87854',
    desc: 'Деликатес северных рыболовов — насыщает надолго.',
  },
  {
    id: 'shrimp_skewer',
    name: 'Шашлычок из креветок',
    hunger: 62,
    thirst: 8,
    energy: 46,
    hp: 24,
    buyPrice: 175,
    color: '#ff9678',
    desc: 'Сочная морская закуска с пряными травами.',
  },
  {
    id: 'caviar_toast',
    name: 'Тост с икрой',
    hunger: 68,
    thirst: 14,
    energy: 65,
    hp: 40,
    buyPrice: 280,
    color: '#f26b38',
    desc: 'Царский рыбацкий завтрак с огромным запасом сил.',
  },
];

export const FOOD_BY_ID: Record<string, FoodItemSpec> = Object.fromEntries(
  FOOD_ITEMS.map((f) => [f.id, f]),
);

export type HouseBoolKey = keyof Omit<HouseState, 'stage' | 'floors'>;

export interface HouseFurnitureSpec {
  key: HouseBoolKey;
  floor: number;
  label: string;
  costWood: number;
  costCoins: number;
  desc: string;
}

export interface HouseFloorMeta {
  floor: number;
  title: string;
  shortTitle: string;
  buildCostWood: number;
  buildCostCoins: number;
  desc: string;
  accent: string;
}

export const HOUSE_FLOORS_META: HouseFloorMeta[] = [
  {
    floor: 1,
    title: '1 этаж — Гостиная и спальня',
    shortTitle: '1 эт · Спальня',
    buildCostWood: 0,
    buildCostCoins: 0,
    desc: 'Уютная изба с кроватью для сна, печкой, сундуком и стеной трофеев.',
    accent: '#e3b354',
  },
  {
    floor: 2,
    title: '2 этаж — Кухня и столовая',
    shortTitle: '2 эт · Кухня',
    buildCostWood: 16,
    buildCostCoins: 15000,
    desc: 'Готовьте пойманную рыбу в жареную рыбу и уху, пейте воду и чай из самовара.',
    accent: '#f09c5a',
  },
  {
    floor: 3,
    title: '3 этаж — Мастерская и музей',
    shortTitle: '3 эт · Мастерская',
    buildCostWood: 22,
    buildCostCoins: 40000,
    desc: 'Крафтите приманки и наживки, любуйтесь живым аквариумом и витриной трофеев.',
    accent: '#6ec8f5',
  },
  {
    floor: 4,
    title: '4 этаж — Баня, СПА и спортзал',
    shortTitle: '4 эт · СПА и зал',
    buildCostWood: 28,
    buildCostCoins: 85000,
    desc: 'Парилка и купель восстанавливают бодрость, а тренажёр снижает усталость от бега.',
    accent: '#78d99c',
  },
  {
    floor: 5,
    title: '5 этаж — Пентхаус и обсерватория',
    shortTitle: '5 эт · Пентхаус',
    buildCostWood: 36,
    buildCostCoins: 150000,
    desc: 'Панорамные окна, телескоп (+бонус к редкой рыбе), сок-бар и золотая люстра.',
    accent: '#d5a8ff',
  },
  {
    floor: 6,
    title: '6 этаж — Трофейный зал',
    shortTitle: '6 эт · Трофеи',
    buildCostWood: 42,
    buildCostCoins: 240000,
    desc: 'Вращающиеся подиумы с золотыми рыбами, самоцветами и подвижными прожекторами.',
    accent: '#ffd86b',
  },
  {
    floor: 7,
    title: '7 этаж — Кузня и камнерезня',
    shortTitle: '7 эт · Кузня',
    buildCostWood: 48,
    buildCostCoins: 360000,
    desc: 'Живой горн, механический молот и алмазный камнерез для переработки камней.',
    accent: '#ff8248',
  },
  {
    floor: 8,
    title: '8 этаж — Оранжерея и водопад',
    shortTitle: '8 эт · Оранжерея',
    buildCostWood: 54,
    buildCostCoins: 520000,
    desc: 'Тропический сад под стеклом с живым водопадом, пальмами и порхающими бабочками.',
    accent: '#5ce6a0',
  },
  {
    floor: 9,
    title: '9 этаж — Морской музей и кинозал',
    shortTitle: '9 эт · Кино и музей',
    buildCostWood: 62,
    buildCostCoins: 740000,
    desc: 'Огромный глубоководный аквариум с Морским чёртом, радар и живой кинопроектор.',
    accent: '#4cd6ff',
  },
  {
    floor: 10,
    title: '10 этаж — Крыша и обсерватория',
    shortTitle: '10 эт · Крыша',
    buildCostWood: 72,
    buildCostCoins: 1000000,
    desc: 'Вертолётная площадка, маяк, радар, джакузи, большой телескоп и салюты!',
    accent: '#ff8ce0',
  },
];

export const HOUSE_FURNITURE: HouseFurnitureSpec[] = [
  // Floor 1
  { key: 'hasBed', floor: 1, label: 'Кровать', costWood: 8, costCoins: 2500, desc: 'Сон до утра (06:30), восстановление HP и бодрости.' },
  { key: 'hasTable', floor: 1, label: 'Стол и стулья', costWood: 6, costCoins: 1800, desc: 'Дубовый стол у окна.' },
  { key: 'hasChest', floor: 1, label: 'Сундук', costWood: 5, costCoins: 1500, desc: 'Крепкий сундук для снастей.' },
  { key: 'hasStove', floor: 1, label: 'Печка', costWood: 10, costCoins: 3500, desc: 'Кирпичная печь с тёплым дымком из трубы.' },
  { key: 'hasLamp', floor: 1, label: 'Ковёр и лампа', costWood: 4, costCoins: 1200, desc: 'Уютный свет разгоняет ночную тьму.' },

  // Floor 2: Kitchen
  { key: 'hasKitchenStove', floor: 2, label: 'Кухонная плита', costWood: 10, costCoins: 8000, desc: 'Позволяет жарить рыбу и варить наваристую уху.' },
  { key: 'hasSink', floor: 2, label: 'Раковина и фильтр', costWood: 6, costCoins: 5500, desc: 'Бесплатная чистая вода — утоляет жажду.' },
  { key: 'hasFridge', floor: 2, label: 'Холодильник', costWood: 8, costCoins: 12000, desc: 'Хранит запас еды и напитков.' },
  { key: 'hasSamovar', floor: 2, label: 'Самовар', costWood: 5, costCoins: 6500, desc: 'Заваривает горячий чай (+жажда и +бодрость).' },
  { key: 'hasDiningSet', floor: 2, label: 'Обеденный стол', costWood: 9, costCoins: 7000, desc: 'Большой стол для семейных ужинов.' },
  { key: 'hasCupboard', floor: 2, label: 'Буфет с посудой', costWood: 7, costCoins: 5000, desc: 'Полки с тарелками, банками и хлебом.' },

  // Floor 3: Workshop & Museum
  { key: 'hasMasterBench', floor: 3, label: 'Верстак мастера', costWood: 12, costCoins: 18000, desc: 'Открывает крафт червей, кукурузы и блёсен.' },
  { key: 'hasRodRack', floor: 3, label: 'Стеллаж снастей', costWood: 8, costCoins: 14000, desc: 'Красивая стойка для коллекции удилищ.' },
  { key: 'hasAnvil', floor: 3, label: 'Наковальня и точило', costWood: 10, costCoins: 22000, desc: 'Отливка металлических блёсен и крючков.' },
  { key: 'hasAquarium', floor: 3, label: 'Живой аквариум', costWood: 14, costCoins: 35000, desc: 'Подсвеченный аквариум с плавающей рыбой.' },
  { key: 'hasTrophyCase', floor: 3, label: 'Витрина трофеев', costWood: 9, costCoins: 16000, desc: 'Экспозиция лучших уловов.' },
  { key: 'hasBlueprints', floor: 3, label: 'Доска чертежей', costWood: 5, costCoins: 9000, desc: 'Схемы редких приманок и воблеров.' },

  // Floor 4: SPA, Sauna & Gym
  { key: 'hasSauna', floor: 4, label: 'Кедровая баня', costWood: 16, costCoins: 42000, desc: 'Парная полностью снимает усталость и лечит.' },
  { key: 'hasHotTub', floor: 4, label: 'Тёплая купель', costWood: 14, costCoins: 48000, desc: 'Бирюзовая ванна для глубокого отдыха.' },
  { key: 'hasTreadmill', floor: 4, label: 'Тренажёр', costWood: 10, costCoins: 32000, desc: 'Тренировки повышают выносливость (до 5 ур.).' },
  { key: 'hasLoungeChair', floor: 4, label: 'Кресло отдыха', costWood: 7, costCoins: 15000, desc: 'Мягкое кресло для перерыва после рыбалки.' },
  { key: 'hasAromaLamp', floor: 4, label: 'Аромалампа', costWood: 4, costCoins: 11000, desc: 'Уютное свечение и спокойный пар.' },
  { key: 'hasBookshelf', floor: 4, label: 'Книжная полка', costWood: 8, costCoins: 16000, desc: 'Энциклопедия рыбака и журналы.' },

  // Floor 5: Observatory Penthouse
  { key: 'hasTelescope', floor: 5, label: 'Телескоп', costWood: 12, costCoins: 75000, desc: 'Наблюдение за небом и погодой (+бодрость и бонус на клёв!).' },
  { key: 'hasBarometer', floor: 5, label: 'Барометр', costWood: 6, costCoins: 28000, desc: 'Точно определяет давление и жор рыбы.' },
  { key: 'hasPanoramaSofa', floor: 5, label: 'Панорамный диван', costWood: 14, costCoins: 45000, desc: 'Роскошный диван с видом на озеро.' },
  { key: 'hasJuiceBar', floor: 5, label: 'Сок-бар', costWood: 12, costCoins: 55000, desc: 'Готовит освежающие коктейли от жажды.' },
  { key: 'hasRadio', floor: 5, label: 'Ретро-радиола', costWood: 6, costCoins: 24000, desc: 'Создаёт атмосферу пентхауса.' },
  { key: 'hasChandelier', floor: 5, label: 'Золотая люстра', costWood: 10, costCoins: 62000, desc: 'Яркий торжественный свет под куполом.' },

  // Floor 6: Trophy Hall
  { key: 'hasTrophyPedestals', floor: 6, label: 'Мраморные подиумы', costWood: 14, costCoins: 60000, desc: 'Три высоких подиума с подсветкой.' },
  { key: 'hasGoldenFish', floor: 6, label: 'Золотые рыбы-трофеи', costWood: 10, costCoins: 85000, desc: 'Вращающиеся статуи легендарных уловов.' },
  { key: 'hasGemDisplay', floor: 6, label: 'Парящие самоцветы', costWood: 8, costCoins: 70000, desc: 'Левитирующие кристаллы, янтарь и кварц.' },
  { key: 'hasPhotoWall', floor: 6, label: 'Стена рекордов', costWood: 9, costCoins: 45000, desc: 'Галерея фотографий и кубков.' },
  { key: 'hasSpotlightRig', floor: 6, label: 'Прожекторы зала', costWood: 11, costCoins: 55000, desc: 'Движущиеся золотые лучи света.' },
  { key: 'hasVelvetRope', floor: 6, label: 'Бархатные канаты', costWood: 6, costCoins: 35000, desc: 'Королевское ограждение коллекции.' },

  // Floor 7: Forge & Stoneworks
  { key: 'hasForgeFurnace', floor: 7, label: 'Плавильный горн', costWood: 16, costCoins: 110000, desc: 'Пылающая печь с живым огнём и лавой.' },
  { key: 'hasPowerHammer', floor: 7, label: 'Механический молот', costWood: 14, costCoins: 130000, desc: 'Ритмично бьёт по раскалённому слитку.' },
  { key: 'hasGemCutter', floor: 7, label: 'Камнерезный станок', costWood: 12, costCoins: 95000, desc: 'Вращающийся алмазный диск для камней.' },
  { key: 'hasCoolingTank', floor: 7, label: 'Бак закалки', costWood: 8, costCoins: 52000, desc: 'Бурлящая вода и поднимающийся пар.' },
  { key: 'hasStoneShelf', floor: 7, label: 'Склад самоцветов', costWood: 10, costCoins: 48000, desc: 'Полки со слитками, гранитом и кристаллами.' },
  { key: 'hasToolWall', floor: 7, label: 'Стойка кузнеца', costWood: 7, costCoins: 42000, desc: 'Щипцы, кирки и кувалды на стене.' },

  // Floor 8: Greenhouse & Waterfall
  { key: 'hasIndoorWaterfall', floor: 8, label: 'Живой водопад', costWood: 18, costCoins: 160000, desc: 'Бегущий поток воды и туманный бассейн.' },
  { key: 'hasPalmGrove', floor: 8, label: 'Тропические пальмы', costWood: 14, costCoins: 115000, desc: 'Покачивающиеся пальмы и кусты.' },
  { key: 'hasFlowerBeds', floor: 8, label: 'Светящиеся клумбы', costWood: 10, costCoins: 82000, desc: 'Яркие цветы и ароматный сад.' },
  { key: 'hasGlassDome', floor: 8, label: 'Зелёный купол', costWood: 12, costCoins: 125000, desc: 'Подсветка и стеклянные арки оранжереи.' },
  { key: 'hasButterflyLanterns', floor: 8, label: 'Бабочки и фонари', costWood: 8, costCoins: 95000, desc: 'Живые светящиеся бабочки кружат над садом.' },
  { key: 'hasTeaGazebo', floor: 8, label: 'Чайная беседка', costWood: 12, costCoins: 98000, desc: 'Отдых под шум воды (+энергия и HP).' },

  // Floor 9: Ocean Museum & Cinema
  { key: 'hasAbyssTank', floor: 9, label: 'Аквариум бездны', costWood: 22, costCoins: 240000, desc: 'Огромный резервуар с Морским чёртом и медузами.' },
  { key: 'hasCinemaProjector', floor: 9, label: 'Кинопроектор и экран', costWood: 16, costCoins: 190000, desc: 'Анимированный фильм об океане и луч света.' },
  { key: 'hasLeatherRecliners', floor: 9, label: 'Кино-кресла VIP', costWood: 12, costCoins: 120000, desc: 'Мягкие ряды кресел для просмотра.' },
  { key: 'hasSonarTable', floor: 9, label: 'Голографический радар', costWood: 14, costCoins: 175000, desc: 'Вращающийся эхолот глубин (+бонус клёва).' },
  { key: 'hasSubmarineModel', floor: 9, label: 'Модель батискафа', costWood: 10, costCoins: 135000, desc: 'Макет глубоководного аппарата.' },
  { key: 'hasCoralArch', floor: 9, label: 'Коралловая арка', costWood: 9, costCoins: 88000, desc: 'Подсвеченная арка на входе в зал.' },

  // Floor 10: Rooftop Observatory & Helipad
  { key: 'hasHelipad', floor: 10, label: 'Вертолётная площадка', costWood: 20, costCoins: 280000, desc: 'Светящийся круг «H» с мигающими огнями.' },
  { key: 'hasBigTelescope', floor: 10, label: 'Главный телескоп', costWood: 16, costCoins: 250000, desc: 'Медленно вращается и усиливает клёв редких рыб.' },
  { key: 'hasFireworkLauncher', floor: 10, label: 'Салютная установка', costWood: 14, costCoins: 220000, desc: 'Запускает яркие 3D-фейерверки в небе!' },
  { key: 'hasBeaconTower', floor: 10, label: 'Золотой маяк', costWood: 12, costCoins: 195000, desc: 'Вращающийся луч виден над всем озером.' },
  { key: 'hasSkyJacuzzi', floor: 10, label: 'Небесное джакузи', costWood: 18, costCoins: 240000, desc: 'Бурлящая ванна под звёздами (+HP, энергия, радость).' },
  { key: 'hasWeatherRadar', floor: 10, label: 'Метеорадар', costWood: 12, costCoins: 175000, desc: 'Вращающаяся спутниковая антенна.' },
];
