import { useState } from 'react';
import {
  Check,
  ChefHat,
  Coins,
  Droplets,
  Dumbbell,
  Eye,
  Flame,
  Hammer,
  Home,
  Moon,
  Sparkles,
  Trees,
  Utensils,
  X,
  Zap,
} from 'lucide-react';
import {
  FOOD_ITEMS,
  HOUSE_FLOORS_META,
  HOUSE_FURNITURE,
  HouseBoolKey,
} from '../game/survivalData';
import { SaveData } from '../game/types';

interface Props {
  save: SaveData;
  initialFloor?: number;
  currentHouseFloor?: number;
  isNightDanger: boolean;
  insideHouse: boolean;
  onClose: () => void;
  onBuildStage: (nextStage: 1 | 2, costWood: number, useCoins?: boolean) => void;
  onBuildFloor: (nextFloor: number, useCoins: boolean) => void;
  onCraftFurniture: (key: HouseBoolKey, costWood: number, costCoins: number, useCoins: boolean) => void;
  onSleep: () => void;
  onEnterHouse: () => void;
  onGoToFloor: (floor: number) => void;
  onCookFish: (recipe: 'fried_fish' | 'fish_soup' | 'royal_soup') => void;
  onConsumeFood: (foodId: string) => void;
  onBuyFood: (foodId: string, price: number) => void;
  onDrinkFree: (kind: 'water' | 'tea' | 'juice') => void;
  onCraftBait: (kind: 'worm' | 'corn' | 'spoon') => void;
  onUseSauna: () => void;
  onTrainGym: () => void;
  onUseTelescope: () => void;
  onForgeHammer?: () => void;
  onLaunchFireworks?: () => void;
  onSonarPing?: () => void;
}

export function HouseModal({
  save,
  initialFloor = 1,
  currentHouseFloor = 1,
  isNightDanger,
  insideHouse,
  onClose,
  onBuildStage,
  onBuildFloor,
  onCraftFurniture,
  onSleep,
  onEnterHouse,
  onGoToFloor,
  onCookFish,
  onConsumeFood,
  onBuyFood,
  onDrinkFree,
  onCraftBait,
  onUseSauna,
  onTrainGym,
  onUseTelescope,
  onForgeHammer,
  onLaunchFireworks,
  onSonarPing,
}: Props) {
  const { house, wood, coins } = save;
  const builtFloors = Math.max(1, Math.min(10, house.floors ?? 1));
  const isUpperFloorLocked = insideHouse && currentHouseFloor >= 2;
  const [rawTabFloor, setTabFloor] = useState<number>(Math.max(1, Math.min(10, initialFloor)));
  const tabFloor = isUpperFloorLocked ? currentHouseFloor : rawTabFloor;
  const showFloorTabs = house.stage === 2 && !isUpperFloorLocked;
  const floorMeta = HOUSE_FLOORS_META[tabFloor - 1];
  const floorItems = HOUSE_FURNITURE.filter((it) => it.floor === tabFloor);
  const stageCostWood = house.stage === 0 ? 12 : 10;
  const stageCostCoins = house.stage === 0 ? 4500 : 4000;
  const canSleep = house.stage === 2 && house.hasBed;
  const floorBuilt = house.stage === 2 && builtFloors >= tabFloor;
  const canBuildThisFloor = house.stage === 2 && tabFloor === builtFloors + 1;
  const isOnThisFloor = insideHouse && currentHouseFloor === tabFloor;
  const floorLockText = !insideHouse
    ? `Войдите в дом и поднимитесь на ${tabFloor}-й этаж`
    : `Вы сейчас на ${currentHouseFloor}-м этаже — поднимитесь на лифте на ${tabFloor}-й этаж`;
  const keepnetCount = save.keepnet.length;
  const hasRareFish = save.keepnet.some((f) => f.weightKg >= 4.0);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-2 sm:p-5">
      <div className="w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden rounded-2xl bg-slate-950/92 border border-white/15 shadow-2xl text-slate-100">
        {/* Header */}
        <div className="flex items-center justify-between gap-2 border-b border-white/10 px-3 py-2.5 sm:px-5 bg-slate-900/75">
          <div className="inline-flex items-center gap-2 font-semibold text-sm sm:text-lg text-amber-300 truncate">
            <Home className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
            <span>
              {house.stage < 2
                ? house.stage === 0
                  ? 'Участок под дом'
                  : 'Стройка 1-го этажа'
                : isUpperFloorLocked
                  ? `${currentHouseFloor}-й этаж · ${floorMeta.title}`
                  : `Мой дом · ${builtFloors}/10 эт.`}
            </span>
          </div>
          <div className="flex items-center gap-2.5 shrink-0 text-xs sm:text-sm font-mono-num font-bold">
            <span className="inline-flex items-center gap-1 text-amber-300">
              <Coins className="w-3.5 h-3.5" />
              {coins >= 999_999_999 ? '∞' : coins.toLocaleString('ru-RU')}
            </span>
            <span className="inline-flex items-center gap-1 text-emerald-300">
              <Trees className="w-3.5 h-3.5" />
              {wood}
            </span>
            <button
              onClick={onClose}
              className="p-1.5 rounded-xl bg-white/5 hover:bg-white/15 border border-white/10 text-slate-200 cursor-pointer"
              aria-label="Закрыть окно дома"
            >
              <X className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>
          </div>
        </div>

        {/* 10-Floor Tabs (2 compact rows on mobile & desktop, only shown outside or at Floor 1 build workbench!) */}
        {showFloorTabs && (
          <div className="grid grid-cols-5 border-b border-white/10 bg-slate-900/50 text-[10px] sm:text-xs">
            {HOUSE_FLOORS_META.map((fm) => {
              const isBuilt = builtFloors >= fm.floor;
              const isActive = tabFloor === fm.floor;
              return (
                <button
                  key={fm.floor}
                  onClick={() => setTabFloor(fm.floor)}
                  className={`py-1.5 px-1 border-r border-b border-white/5 cursor-pointer font-semibold truncate transition-colors ${
                    isActive
                      ? 'bg-amber-500/20 text-amber-200'
                      : isBuilt
                        ? 'text-slate-300 hover:bg-white/5'
                        : 'text-slate-500 hover:bg-white/5'
                  }`}
                >
                  {fm.floor} эт{isBuilt ? '' : ' 🔒'}
                </button>
              );
            })}
          </div>
        )}

        {/* Body */}
        <div className="flex-1 min-h-0 overflow-y-auto pixel-scroll p-3 sm:p-5 bg-slate-950/60 space-y-3.5">
          {/* Initial stage 0 -> 1 -> 2 builder */}
          {house.stage < 2 && (
            <div className="p-3.5 bg-[#241d18] border-2 border-[#594636] space-y-3">
              <div>
                <h3 className="text-sm font-semibold text-white">
                  {house.stage === 0 ? 'Этап 1: Возвести сруб' : 'Этап 2: Крыша и дверь'}
                </h3>
                <p className="text-xs text-[#ad9b86] mt-0.5">
                  Можно построить из брёвен (рубите деревья) или закупить стройматериалы за монеты. После постройки откроется 10 этажей!
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  disabled={wood < stageCostWood}
                  onClick={() => onBuildStage(house.stage === 0 ? 1 : 2, stageCostWood, false)}
                  className="pixel-btn px-3 py-1.5 text-xs font-semibold bg-[#3d7349] hover:bg-[#488756] text-white border-[#8ad198] cursor-pointer disabled:opacity-40 font-mono-num"
                >
                  Из брёвен · {stageCostWood}
                </button>
                <button
                  disabled={coins < stageCostCoins}
                  onClick={() => onBuildStage(house.stage === 0 ? 1 : 2, stageCostCoins, true)}
                  className="pixel-btn px-3 py-1.5 text-xs font-semibold bg-[#c98f38] hover:bg-[#de9f40] text-[#1c140a] border-[#f5d27a] cursor-pointer disabled:opacity-40 font-mono-num"
                >
                  За монеты · {stageCostCoins.toLocaleString('ru-RU')}
                </button>
                {house.stage === 1 && (
                  <button
                    onClick={onEnterHouse}
                    className="pixel-btn px-3 py-1.5 text-xs font-semibold bg-[#2c5e91] text-white border-[#8ec5ff] cursor-pointer"
                  >
                    Войти в сруб
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Floor header & enter/build actions */}
          {house.stage === 2 && (
            <div className="p-3 bg-[#241d18] border-2 border-[#594636] flex flex-wrap items-center justify-between gap-2.5">
              <div className="min-w-0 flex-1">
                <h3 className="text-sm font-semibold" style={{ color: floorMeta.accent }}>
                  {floorMeta.title}
                </h3>
                <p className="text-[11px] text-[#b5a38e] mt-0.5">{floorMeta.desc}</p>
              </div>
              <div className="flex flex-wrap gap-1.5 shrink-0">
                {floorBuilt ? (
                  insideHouse ? (
                    <span className="text-[11px] text-[#9be8b0] px-2 py-1 border border-[#4a6b52] bg-[#1f2c22]">
                      На лифте в доме
                    </span>
                  ) : (
                    <button
                      onClick={() => {
                        onEnterHouse();
                        onClose();
                      }}
                      className="pixel-btn px-3 py-1.5 text-xs font-semibold bg-[#3d7349] hover:bg-[#488756] text-white border-[#8ad198] cursor-pointer whitespace-nowrap"
                    >
                      Войти в дом (1 эт.)
                    </button>
                  )
                ) : canBuildThisFloor ? (
                  <>
                    <button
                      disabled={wood < floorMeta.buildCostWood}
                      onClick={() => onBuildFloor(tabFloor, false)}
                      className="pixel-btn px-3 py-1.5 text-xs font-semibold bg-[#3d7349] hover:bg-[#488756] text-white border-[#8ad198] cursor-pointer disabled:opacity-40 font-mono-num"
                    >
                      Построить · {floorMeta.buildCostWood} брёвен
                    </button>
                    <button
                      disabled={coins < floorMeta.buildCostCoins}
                      onClick={() => onBuildFloor(tabFloor, true)}
                      className="pixel-btn px-3 py-1.5 text-xs font-semibold bg-[#c98f38] hover:bg-[#de9f40] text-[#1c140a] border-[#f5d27a] cursor-pointer disabled:opacity-40 font-mono-num"
                    >
                      {floorMeta.buildCostCoins.toLocaleString('ru-RU')} монет
                    </button>
                  </>
                ) : (
                  <span className="text-[11px] text-[#9c8b78]">
                    Сначала постройте {tabFloor - 1}-й этаж
                  </span>
                )}
              </div>
            </div>
          )}

          {/* Clean single-line hint when viewing another floor solely to build/upgrade */}
          {floorBuilt && !isOnThisFloor && (
            <div className="px-3 py-2 rounded-lg bg-amber-950/60 border border-amber-500/40 text-xs font-medium text-amber-200">
              {floorLockText} · Здесь доступно только обустройство и улучшение дома.
            </div>
          )}

          {/* Floor-specific interactive stations — ONLY shown when physically on that floor! */}
          {isOnThisFloor && floorBuilt && tabFloor === 1 && canSleep && (
            <div className="p-3 bg-[#1f293d] border-2 border-[#82b1f5] flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs text-[#dceaff]">
                <div className="font-semibold inline-flex items-center gap-1.5">
                  <Moon className="w-3.5 h-3.5" />
                  {isNightDanger ? 'Ночь — снаружи волки!' : 'Кровать готова'}
                </div>
                <div className="text-[11px] text-[#b5c9f5]">Сон до 06:30 полностью восстанавливает бодрость и здоровье.</div>
              </div>
              <button
                disabled={!isOnThisFloor}
                onClick={onSleep}
                className="pixel-btn px-3.5 py-1.5 text-xs font-semibold bg-[#3d7349] text-white border-[#8ad198] cursor-pointer disabled:opacity-40"
              >
                Лечь спать
              </button>
            </div>
          )}

          {isOnThisFloor && floorBuilt && tabFloor === 2 && (
            <div className="p-3 bg-[#261b15] border-2 border-[#c98448] space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-semibold text-[#f5b97d] inline-flex items-center gap-1.5">
                  <ChefHat className="w-4 h-4" />
                  Кухня — готовка рыбы и еда (в садке: {keepnetCount} шт.)
                </div>
                {!isOnThisFloor && (
                  <span className="text-[10px] font-semibold text-amber-300 bg-amber-950/70 border border-amber-500/40 px-2 py-0.5 rounded">
                    {floorLockText}
                  </span>
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <button
                  disabled={!isOnThisFloor || !house.hasKitchenStove || keepnetCount < 1}
                  onClick={() => onCookFish('fried_fish')}
                  className="pixel-btn p-2 text-left bg-[#38271c] hover:bg-[#473224] disabled:opacity-40 cursor-pointer border-[#b87b44]"
                >
                  <div className="text-xs font-semibold text-white">Жареная рыба</div>
                  <div className="text-[10px] text-[#d6be96]">1 рыба → +55 голод</div>
                </button>
                <button
                  disabled={!isOnThisFloor || !house.hasKitchenStove || keepnetCount < 2}
                  onClick={() => onCookFish('fish_soup')}
                  className="pixel-btn p-2 text-left bg-[#38271c] hover:bg-[#473224] disabled:opacity-40 cursor-pointer border-[#d99d43]"
                >
                  <div className="text-xs font-semibold text-white">Рыбацкая уха</div>
                  <div className="text-[10px] text-[#d6be96]">2 рыбы → +65 голод, +35 жажда</div>
                </button>
                <button
                  disabled={!isOnThisFloor || !house.hasKitchenStove || !hasRareFish}
                  onClick={() => onCookFish('royal_soup')}
                  className="pixel-btn p-2 text-left bg-[#402e1a] hover:bg-[#523b21] disabled:opacity-40 cursor-pointer border-[#f7d56c]"
                >
                  <div className="text-xs font-semibold text-[#fae3a0]">Царская уха</div>
                  <div className="text-[10px] text-[#e6c993]">Рыба 4+ кг → максимум!</div>
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  disabled={!isOnThisFloor || !house.hasSink}
                  onClick={() => onDrinkFree('water')}
                  className="pixel-btn px-3 py-1.5 text-xs bg-[#1e4359] text-[#d6f4ff] border-[#6ec8f5] disabled:opacity-40 cursor-pointer inline-flex items-center gap-1"
                >
                  <Droplets className="w-3.5 h-3.5" />
                  Попить воды (бесплатно)
                </button>
                <button
                  disabled={!isOnThisFloor || !house.hasSamovar}
                  onClick={() => onDrinkFree('tea')}
                  className="pixel-btn px-3 py-1.5 text-xs bg-[#4d341c] text-[#ffe9c7] border-[#d99d43] disabled:opacity-40 cursor-pointer inline-flex items-center gap-1"
                >
                  <Flame className="w-3.5 h-3.5" />
                  Чай из самовара (+силы)
                </button>
              </div>
              {/* Quick fridge / bag eat & buy */}
              <div className="pt-2 border-t border-[#473326] space-y-1.5">
                <div className="text-[11px] text-[#c7b39e]">Запасы еды и напитков:</div>
                <div className="flex flex-wrap gap-1.5">
                  {FOOD_ITEMS.map((item) => {
                    const qty = save.foodBag?.[item.id] || 0;
                    return (
                      <div key={item.id} className="flex items-center gap-1 bg-[#1b1410] border border-[#4a372a] px-2 py-1 text-[10px]">
                        <Utensils className="w-3 h-3 shrink-0" style={{ color: item.color }} />
                        <span>{item.name}: <b>{qty}</b></span>
                        {qty > 0 && (
                          <button
                            disabled={!isOnThisFloor}
                            onClick={() => onConsumeFood(item.id)}
                            className="ml-1 px-1.5 py-0.5 bg-[#3d7349] text-white cursor-pointer disabled:opacity-40"
                          >
                            Съесть
                          </button>
                        )}
                        {item.buyPrice && (
                          <button
                            disabled={coins < item.buyPrice}
                            onClick={() => onBuyFood(item.id, item.buyPrice!)}
                            className="ml-0.5 px-1.5 py-0.5 bg-[#70512a] text-[#fae3a0] cursor-pointer disabled:opacity-40"
                          >
                            +{item.buyPrice}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {isOnThisFloor && floorBuilt && tabFloor === 3 && (
            <div className="p-3 bg-[#1a222b] border-2 border-[#6ec8f5] space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-semibold text-[#99dfff] inline-flex items-center gap-1.5">
                  <Hammer className="w-4 h-4" />
                  Мастерская — крафт наживок и блёсен
                </div>
                {!isOnThisFloor && (
                  <span className="text-[10px] font-semibold text-amber-300 bg-amber-950/70 border border-amber-500/40 px-2 py-0.5 rounded">
                    {floorLockText}
                  </span>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  disabled={!isOnThisFloor || !house.hasMasterBench || wood < 2}
                  onClick={() => onCraftBait('worm')}
                  className="pixel-btn px-3 py-1.5 text-xs bg-[#334452] text-white border-[#7ec8f2] disabled:opacity-40 cursor-pointer"
                >
                  Черви (+12) · 2 бревна
                </button>
                <button
                  disabled={!isOnThisFloor || !house.hasMasterBench || coins < 120}
                  onClick={() => onCraftBait('corn')}
                  className="pixel-btn px-3 py-1.5 text-xs bg-[#4a4221] text-[#fff2b8] border-[#e3c854] disabled:opacity-40 cursor-pointer"
                >
                  Кукуруза (+15) · 120 монет
                </button>
                <button
                  disabled={!isOnThisFloor || !house.hasAnvil || coins < 800}
                  onClick={() => onCraftBait('spoon')}
                  className="pixel-btn px-3 py-1.5 text-xs bg-[#3e3147] text-[#efd9ff] border-[#c492ed] disabled:opacity-40 cursor-pointer"
                >
                  Выковать блесну · 800 монет
                </button>
              </div>
              {!house.hasMasterBench && (
                <div className="text-[10px] text-[#9c8b78]">Поставьте «Верстак мастера» и «Наковальню», чтобы открыть крафт.</div>
              )}
            </div>
          )}

          {isOnThisFloor && floorBuilt && tabFloor === 4 && (
            <div className="p-3 bg-[#1a2923] border-2 border-[#78d99c] space-y-2">
              {!isOnThisFloor && (
                <div className="text-[10px] font-semibold text-amber-300 bg-amber-950/70 border border-amber-500/40 px-2 py-0.5 rounded w-fit">
                  {floorLockText}
                </div>
              )}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs text-[#d6ffe6] space-y-0.5">
                  <div className="font-semibold inline-flex items-center gap-1.5">
                    <Dumbbell className="w-4 h-4" />
                    Баня и спортзал · Выносливость ур. {save.fitnessLevel || 0}/5
                  </div>
                  <div className="text-[11px] text-[#9ed9b5]">Каждый уровень снижает усталость от бега (Shift)!</div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    disabled={!isOnThisFloor || (!house.hasSauna && !house.hasHotTub)}
                    onClick={onUseSauna}
                    className="pixel-btn px-3 py-1.5 text-xs bg-[#2c6652] text-white border-[#8ae8c2] disabled:opacity-40 cursor-pointer inline-flex items-center gap-1"
                  >
                    <Zap className="w-3.5 h-3.5" />
                    Парная / Купель (+100%)
                  </button>
                  <button
                    disabled={!isOnThisFloor || !house.hasTreadmill || (save.fitnessLevel || 0) >= 5}
                    onClick={onTrainGym}
                    className="pixel-btn px-3 py-1.5 text-xs bg-[#3d5e3a] text-[#e6ffeb] border-[#9be8b0] disabled:opacity-40 cursor-pointer"
                  >
                    {(save.fitnessLevel || 0) >= 5 ? 'Макс. форма!' : 'Тренировка (+выносливость)'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {isOnThisFloor && floorBuilt && tabFloor === 5 && (
            <div className="p-3 bg-[#241c33] border-2 border-[#c89eff] space-y-2">
              {!isOnThisFloor && (
                <div className="text-[10px] font-semibold text-amber-300 bg-amber-950/70 border border-amber-500/40 px-2 py-0.5 rounded w-fit">
                  {floorLockText}
                </div>
              )}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs text-[#efe3ff] space-y-0.5">
                  <div className="font-semibold inline-flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4" />
                    Чилл-зона и обсерватория
                  </div>
                  <div className="text-[11px] text-[#cbb3f0]">
                    Сядьте на диван у панорамных окон, чтобы отдохнуть и поднять Радость и бодрость. Телескоп даёт бонус на клёв!
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    disabled={!isOnThisFloor || !house.hasTelescope}
                    onClick={onUseTelescope}
                    className="pixel-btn px-3 py-1.5 text-xs bg-[#4d3573] text-white border-[#d5a8ff] disabled:opacity-40 cursor-pointer inline-flex items-center gap-1"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    Телескоп (+клёв)
                  </button>
                  <button
                    disabled={!isOnThisFloor || !house.hasJuiceBar}
                    onClick={() => onDrinkFree('juice')}
                    className="pixel-btn px-3 py-1.5 text-xs bg-[#6b2e4d] text-[#ffe3ef] border-[#ff8fb8] disabled:opacity-40 cursor-pointer inline-flex items-center gap-1"
                  >
                    <Droplets className="w-3.5 h-3.5" />
                    Сок-бар (+жажда)
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Floor 6: Trophy Hall interactive action */}
          {isOnThisFloor && floorBuilt && tabFloor === 6 && (
            <div className="p-3 bg-[#2e2416] border-2 border-[#ffd86b] flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs text-[#fff2c2]">
                <div className="font-semibold inline-flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4" />
                  Зал славы и рекордов
                </div>
                <div className="text-[11px] text-[#e0c684]">Золотые рыбы и самоцветы вращаются на подиумах под прожекторами.</div>
              </div>
              <button
                disabled={!house.hasGoldenFish && !house.hasGemDisplay}
                onClick={onUseSauna}
                className="pixel-btn px-3 py-1.5 text-xs bg-[#b5892e] text-white border-[#ffe89e] disabled:opacity-40 cursor-pointer"
              >
                Полюбоваться (+Настроение)
              </button>
            </div>
          )}

          {/* Floor 7: Forge & Stoneworks interactive action */}
          {isOnThisFloor && floorBuilt && tabFloor === 7 && (
            <div className="p-3 bg-[#2b1a14] border-2 border-[#ff8248] flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs text-[#ffe2d4]">
                <div className="font-semibold inline-flex items-center gap-1.5">
                  <Hammer className="w-4 h-4" />
                  Действующая кузня и камнерезня
                </div>
                <div className="text-[11px] text-[#e8a88b]">Запускайте удар механического молота и отливайте блёсны!</div>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  disabled={!house.hasPowerHammer}
                  onClick={() => {
                    onClose();
                    onForgeHammer?.();
                  }}
                  className="pixel-btn px-3 py-1.5 text-xs bg-[#b34d22] text-white border-[#ffaa80] disabled:opacity-40 cursor-pointer"
                >
                  Удар молота! (Анимация)
                </button>
                <button
                  disabled={!house.hasGemCutter}
                  onClick={() => {
                    onCraftBait('spoon');
                    onClose();
                    onForgeHammer?.();
                  }}
                  className="pixel-btn px-3 py-1.5 text-xs bg-[#4a5b6b] text-white border-[#a8d4ff] disabled:opacity-40 cursor-pointer"
                >
                  Выковать блесну
                </button>
              </div>
            </div>
          )}

          {/* Floor 8: Greenhouse & Waterfall interactive action */}
          {isOnThisFloor && floorBuilt && tabFloor === 8 && (
            <div className="p-3 bg-[#162b20] border-2 border-[#5ce6a0] flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs text-[#d6ffe8]">
                <div className="font-semibold inline-flex items-center gap-1.5">
                  <Droplets className="w-4 h-4" />
                  Оранжерея и живой водопад
                </div>
                <div className="text-[11px] text-[#9de6be]">Шум водопада и свежий воздух восстанавливают силы и здоровье.</div>
              </div>
              <button
                disabled={!house.hasIndoorWaterfall && !house.hasTeaGazebo}
                onClick={onUseSauna}
                className="pixel-btn px-3 py-1.5 text-xs bg-[#267a50] text-white border-[#82f5b8] disabled:opacity-40 cursor-pointer"
              >
                Отдохнуть у водопада (+HP)
              </button>
            </div>
          )}

          {/* Floor 9: Ocean Museum & Cinema interactive action */}
          {isOnThisFloor && floorBuilt && tabFloor === 9 && (
            <div className="p-3 bg-[#0e2030] border-2 border-[#4cd6ff] flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs text-[#d4f5ff]">
                <div className="font-semibold inline-flex items-center gap-1.5">
                  <Eye className="w-4 h-4" />
                  Музей глубин и кинозал
                </div>
                <div className="text-[11px] text-[#8fd4eb]">Наблюдайте за Морским чёртом в аквариуме и сканируйте глубины радаром.</div>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  disabled={!house.hasSonarTable}
                  onClick={() => {
                    onUseTelescope();
                    onSonarPing?.();
                    onClose();
                  }}
                  className="pixel-btn px-3 py-1.5 text-xs bg-[#17617a] text-white border-[#7ee2ff] disabled:opacity-40 cursor-pointer"
                >
                  Включить радар (+клёв)
                </button>
                <button
                  disabled={!house.hasCinemaProjector}
                  onClick={onUseSauna}
                  className="pixel-btn px-3 py-1.5 text-xs bg-[#3b2e66] text-white border-[#c3b3ff] disabled:opacity-40 cursor-pointer"
                >
                  Смотреть фильм (+Радость)
                </button>
              </div>
            </div>
          )}

          {/* Floor 10: Rooftop Observatory & Helipad interactive action */}
          {isOnThisFloor && floorBuilt && tabFloor === 10 && (
            <div className="p-3 bg-[#26162b] border-2 border-[#ff8ce0] flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs text-[#ffe3f8]">
                <div className="font-semibold inline-flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4" />
                  Вершина особняка · 10 этаж
                </div>
                <div className="text-[11px] text-[#e6b3d9]">Запускайте 3D-фейерверки, отдыхайте в джакузи и смотрите в главный телескоп!</div>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  disabled={!house.hasFireworkLauncher}
                  onClick={() => {
                    onClose();
                    onLaunchFireworks?.();
                  }}
                  className="pixel-btn px-3 py-1.5 text-xs bg-[#a82678] text-white border-[#ff9ee0] disabled:opacity-40 cursor-pointer"
                >
                  Запустить салют!
                </button>
                <button
                  disabled={!house.hasBigTelescope}
                  onClick={onUseTelescope}
                  className="pixel-btn px-3 py-1.5 text-xs bg-[#4d3573] text-white border-[#d5a8ff] disabled:opacity-40 cursor-pointer"
                >
                  Телескоп (+клёв)
                </button>
                <button
                  disabled={!house.hasSkyJacuzzi}
                  onClick={onUseSauna}
                  className="pixel-btn px-3 py-1.5 text-xs bg-[#1e6a80] text-white border-[#7deaff] disabled:opacity-40 cursor-pointer"
                >
                  Джакузи (+HP)
                </button>
              </div>
            </div>
          )}

          {/* Furniture list for selected floor */}
          {house.stage === 2 && (
            <div className="space-y-2">
              <div className="text-xs font-semibold text-[#f5d27a]">
                Обустройство {tabFloor}-го этажа ({floorItems.filter((i) => house[i.key]).length}/{floorItems.length})
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {floorItems.map((item) => {
                  const crafted = Boolean(house[item.key]);
                  return (
                    <div
                      key={item.key}
                      className={`p-2.5 border-2 flex flex-col justify-between gap-2 ${
                        crafted ? 'bg-[#222b23] border-[#5d8f66]' : 'bg-[#241d18] border-[#453629]'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 text-xs font-semibold text-white">
                          <span>{item.label}</span>
                          {crafted && <Check className="w-4 h-4 text-[#8ad198]" />}
                        </div>
                        <p className="text-[11px] text-[#ad9b86] mt-0.5 leading-snug">{item.desc}</p>
                      </div>
                      {crafted ? (
                        <div className="text-[10px] text-[#8ad198] font-medium">Установлено</div>
                      ) : !floorBuilt ? (
                        <div className="text-[10px] text-[#7d6f5e]">Сначала постройте {tabFloor}-й этаж</div>
                      ) : (
                        <div className="flex gap-1.5">
                          <button
                            disabled={wood < item.costWood}
                            onClick={() => onCraftFurniture(item.key, item.costWood, item.costCoins, false)}
                            className="pixel-btn flex-1 py-1 text-[10px] font-semibold bg-[#3d7349] text-white border-[#8ad198] cursor-pointer disabled:opacity-40 font-mono-num"
                          >
                            {item.costWood} брёвен
                          </button>
                          <button
                            disabled={coins < item.costCoins}
                            onClick={() => onCraftFurniture(item.key, item.costWood, item.costCoins, true)}
                            className="pixel-btn flex-1 py-1 text-[10px] font-semibold bg-[#c98f38] text-[#1c140a] border-[#f5d27a] cursor-pointer disabled:opacity-40 font-mono-num"
                          >
                            {item.costCoins.toLocaleString('ru-RU')} м.
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
