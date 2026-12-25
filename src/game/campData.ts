import { WeatherKind } from './types';

export interface CropDef {
  id: string;
  name: string;
  growSec: number;
  seedCost: number;
  rewardBaitId?: string;
  rewardBaitQty?: number;
  rewardFoodId?: string;
  rewardFoodQty?: number;
  rewardWood?: number;
  color: string;
  desc: string;
}

export const CROPS: CropDef[] = [
  {
    id: 'crop_corn',
    name: 'Сладкая кукуруза',
    growSec: 35,
    seedCost: 15,
    rewardBaitId: 'bait_corn',
    rewardBaitQty: 6,
    color: '#f2c94c',
    desc: 'Даёт 6 шт наживки «Кукуруза» на карпа и карася.',
  },
  {
    id: 'crop_worms',
    name: 'Компост с червями',
    growSec: 25,
    seedCost: 10,
    rewardBaitId: 'bait_worm',
    rewardBaitQty: 10,
    color: '#9c6b45',
    desc: 'Даёт 10 свежих дождевых червей прямо у дома.',
  },
  {
    id: 'crop_maggot',
    name: 'Натуральная прикормка',
    growSec: 40,
    seedCost: 22,
    rewardBaitId: 'bait_maggot',
    rewardBaitQty: 8,
    color: '#e6dcc8',
    desc: 'Даёт 8 опарышей для быстрой поклёвки белой рыбы.',
  },
  {
    id: 'crop_berries',
    name: 'Лесная малина',
    growSec: 45,
    seedCost: 25,
    rewardFoodId: 'sandwich',
    rewardFoodQty: 2,
    color: '#e05a70',
    desc: 'Урожай восстанавливает сытость и радость в походе.',
  },
  {
    id: 'crop_mint',
    name: 'Перечная мята',
    growSec: 30,
    seedCost: 18,
    rewardFoodId: 'water_bottle',
    rewardFoodQty: 2,
    color: '#5ec98f',
    desc: 'Освежающий травяной сбор — пополняет запас воды.',
  },
  {
    id: 'crop_pine',
    name: 'Саженец сосны',
    growSec: 60,
    seedCost: 30,
    rewardWood: 6,
    color: '#4e8a52',
    desc: 'Быстро растущая древесина: даёт 6 брёвен при сборе.',
  },
];

export const CROP_BY_ID: Record<string, CropDef> = Object.fromEntries(CROPS.map((c) => [c.id, c]));

export interface PetDef {
  id: string;
  name: string;
  kind: string;
  price: number;
  color: string;
  bonusLabel: string;
  desc: string;
}

export const PETS: PetDef[] = [
  {
    id: 'pet_dog',
    name: 'Пёс «Дружок»',
    kind: 'Верный сторож',
    price: 450,
    color: '#d4954c',
    bonusLabel: 'Защита ночью: −45% урона зверя',
    desc: 'Охраняет берег от ночного зверя и поддерживает высокий настрой хозяина.',
  },
  {
    id: 'pet_cat',
    name: 'Кот «Мурзик»',
    kind: 'Береговой охотник',
    price: 520,
    color: '#8f9ba6',
    bonusLabel: 'Радость растёт быстрее на берегу',
    desc: 'Мурчит у костра, отпугивает скуку и иногда приносит наживку.',
  },
  {
    id: 'pet_otter',
    name: 'Выдра «Бусинка»',
    kind: 'Речной помощник',
    price: 780,
    color: '#6b4e37',
    bonusLabel: 'Клёв быстрее на +18%',
    desc: 'Подгоняет рыбу ближе к поплавку и блёснам на всех водоёмах.',
  },
];

export const PET_BY_ID: Record<string, PetDef> = Object.fromEntries(PETS.map((p) => [p.id, p]));

export const TROPHY_TIERS = [
  { id: 'bronze', label: 'Бронзовый кубок', target: 5, rewardXp: 100, rewardBait: 8, color: '#cd7f32' },
  { id: 'silver', label: 'Серебряный кубок', target: 15, rewardXp: 260, rewardBait: 15, color: '#c0cbd6' },
  { id: 'gold', label: 'Золотой кубок', target: 30, rewardXp: 550, rewardBait: 25, color: '#f5c84c' },
] as const;

export const WEATHER_LABELS: Record<WeatherKind, string> = {
  clear: 'Ясно',
  rain: 'Дождь',
  snow: 'Снег',
  mist: 'Туман',
  petals: 'Цветение',
  storm: 'Шторм',
};

export function getWeatherBiteMult(weather: WeatherKind): number {
  switch (weather) {
    case 'storm':
      return 1.48;
    case 'rain':
      return 1.3;
    case 'mist':
      return 1.15;
    case 'petals':
      return 1.18;
    case 'snow':
      return 1.05;
    default:
      return 1.0;
  }
}

export function getWeatherRarityBoost(weather: WeatherKind): number {
  switch (weather) {
    case 'storm':
      return 1.6;
    case 'mist':
      return 1.3;
    case 'rain':
      return 1.22;
    case 'snow':
      return 1.2;
    default:
      return 1.0;
  }
}
