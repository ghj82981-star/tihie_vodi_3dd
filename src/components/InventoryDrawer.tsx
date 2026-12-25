import { useState } from 'react';
import { BookOpen, Check, Coins, Fish, Search, ShoppingBag, Store, X } from 'lucide-react';
import { COUNTRY_BY_ID, WATER_BY_ID } from '../game/atlasData';
import {
  AXES,
  BAITS,
  BOATS,
  FISH_BY_ID,
  FISH_SPECIES,
  ICE_AUGERS,
  LINES,
  PICKAXES,
  RARITY_META,
  REELS,
  RODS,
  STONE_ITEMS,
} from '../game/catalogData';
import { ActiveModal, BaitSpec, SaveData } from '../game/types';
import { PixelFishIcon } from './PixelFishIcon';
import { GearThumb } from './RealisticItemArt';

export type DrawerTab = Exclude<ActiveModal, null | 'atlas' | 'settings' | 'house' | 'camp'>;

type ShopCategory = 'rods' | 'reels' | 'lines' | 'baits' | 'spoons' | 'wobblers' | 'spinners' | 'boats' | 'axes' | 'pickaxes' | 'augers';

interface Props {
  tab: DrawerTab;
  save: SaveData;
  onSwitchTab: (tab: DrawerTab) => void;
  onClose: () => void;
  onReleaseFish: (uid: string) => void;
  onSellFish: (uid: string) => void;
  onSellAllFish: () => void;
  onSellStone: (stoneId: string) => void;
  onSellAllStones: () => void;
  onEquipRod: (rodId: string) => void;
  onEquipReel: (reelId: string) => void;
  onEquipLine: (lineId: string) => void;
  onEquipBait: (baitId: string) => void;
  onEquipBoat: (boatId: string) => void;
  onEquipAxe: (axeId: string) => void;
  onEquipPickaxe: (pickaxeId: string) => void;
  onEquipAuger: (augerId: string) => void;
  onBuyRod: (rodId: string) => void;
  onBuyReel: (reelId: string) => void;
  onBuyLine: (lineId: string) => void;
  onBuyBaitOrLure: (baitId: string) => void;
  onBuyBoat: (boatId: string) => void;
  onBuyAxe: (axeId: string) => void;
  onBuyPickaxe: (pickaxeId: string) => void;
  onBuyAuger: (augerId: string) => void;
  onGrantEmergencyLine: () => void;
  onGrantEmergencyRod: () => void;
  onGrantEmergencyReel: () => void;
  onGrantStarterKit: () => void;
}

const SHOP_CATEGORIES: { id: ShopCategory; label: string }[] = [
  { id: 'rods', label: 'Удилища' },
  { id: 'reels', label: 'Катушки' },
  { id: 'lines', label: 'Лески' },
  { id: 'baits', label: 'Наживки' },
  { id: 'spoons', label: 'Колебалки' },
  { id: 'wobblers', label: 'Воблеры' },
  { id: 'spinners', label: 'Вертушки' },
  { id: 'boats', label: 'Лодки' },
  { id: 'axes', label: 'Топоры' },
  { id: 'pickaxes', label: 'Кирки' },
  { id: 'augers', label: 'Ледобуры' },
];

const ACTION_LABELS: Record<'slow' | 'medium' | 'fast' | 'extra_fast', string> = {
  slow: 'Медленный',
  medium: 'Средний',
  fast: 'Быстрый',
  extra_fast: 'Сверхбыстрый',
};

const MATERIAL_LABELS: Record<'nylon' | 'mono' | 'fluoro' | 'braid', string> = {
  nylon: 'Капрон',
  mono: 'Монолеска',
  fluoro: 'Флюорокарбон',
  braid: 'Плетёнка',
};

const DEPTH_LABELS: Record<'surface' | 'mid' | 'bottom', string> = {
  surface: 'Поверхность',
  mid: 'Толща воды',
  bottom: 'У дна',
};

export function InventoryDrawer({
  tab,
  save,
  onSwitchTab,
  onClose,
  onReleaseFish,
  onSellFish,
  onSellAllFish,
  onSellStone,
  onSellAllStones,
  onEquipRod,
  onEquipReel,
  onEquipLine,
  onEquipBait,
  onEquipBoat,
  onEquipAxe,
  onEquipPickaxe,
  onEquipAuger,
  onBuyRod,
  onBuyReel,
  onBuyLine,
  onBuyBaitOrLure,
  onBuyBoat,
  onBuyAxe,
  onBuyPickaxe,
  onBuyAuger,
  onGrantEmergencyLine,
  onGrantEmergencyRod,
  onGrantEmergencyReel,
  onGrantStarterKit,
}: Props) {
  const [selectedFishUid, setSelectedFishUid] = useState<string | null>(null);
  const [shopCat, setShopCat] = useState<ShopCategory>('rods');
  const [rodFilter, setRodFilter] = useState<'all' | 'float' | 'spinning' | 'sea'>('all');
  const [reelHeavyOnly, setReelHeavyOnly] = useState(false);
  const [lineHeavyOnly, setLineHeavyOnly] = useState(false);
  const [shopQuery, setShopQuery] = useState('');

  const q = shopQuery.trim().toLowerCase();
  const matchesShop = (name: string, desc: string) =>
    !q || name.toLowerCase().includes(q) || desc.toLowerCase().includes(q);
  const totalShopItems = RODS.length + REELS.length + LINES.length + BAITS.length + BOATS.length + AXES.length + PICKAXES.length + ICE_AUGERS.length;

  const getCategoryCount = (id: ShopCategory) => {
    if (id === 'rods') return RODS.length;
    if (id === 'reels') return REELS.length;
    if (id === 'lines') return LINES.length;
    if (id === 'boats') return BOATS.length;
    if (id === 'axes') return AXES.length;
    if (id === 'pickaxes') return PICKAXES.length;
    if (id === 'augers') return ICE_AUGERS.length;
    if (id === 'baits') return BAITS.filter((b) => b.kind === 'bait').length;
    if (id === 'spoons') return BAITS.filter((b) => b.kind === 'spoon').length;
    if (id === 'wobblers') return BAITS.filter((b) => b.kind === 'wobbler').length;
    return BAITS.filter((b) => b.kind === 'spinner').length;
  };

  const totalWeightKg = save.keepnet.reduce((s, f) => s + f.weightKg, 0);
  const totalValue = save.keepnet.reduce((s, f) => s + f.value, 0);
  const discoveredCount = Object.keys(save.codex).length;
  const inspected = save.keepnet.find((f) => f.uid === selectedFishUid) || save.keepnet[0] || null;
  const inspectedSpecies = inspected ? FISH_BY_ID[inspected.speciesId] : null;

  const equippedRod = save.equippedRodId ? RODS.find((r) => r.id === save.equippedRodId) || null : null;
  const hasSpinningRod = save.ownedRodIds.some((id) => RODS.find((r) => r.id === id)?.kind === 'spinning');
  const totalLineSpools = Object.values(save.lines).reduce((s, n) => s + Math.max(0, n), 0);
  const missingCoreParts =
    (save.ownedRodIds.length === 0 ? 1 : 0) +
    (save.ownedReelIds.length === 0 ? 1 : 0) +
    (totalLineSpools === 0 ? 1 : 0);
  const needsStarterKit = missingCoreParts >= 2 && save.keepnet.length === 0 && save.coins < 100;
  const needsEmergencyLine = !needsStarterKit && totalLineSpools === 0 && save.keepnet.length === 0 && save.coins < 14;
  const needsEmergencyRod = !needsStarterKit && save.ownedRodIds.length === 0 && save.keepnet.length === 0 && save.coins < 45;
  const needsEmergencyReel = !needsStarterKit && save.ownedReelIds.length === 0 && save.keepnet.length === 0 && save.coins < 45;

  const isCompatible = (b: BaitSpec) =>
    equippedRod ? (equippedRod.kind === 'float' ? b.kind === 'bait' : b.kind !== 'bait') : true;

  const ownedBaitAndLureOptions = BAITS.filter((b) =>
    b.reusable ? save.ownedLureIds.includes(b.id) : (save.baits[b.id] || 0) > 0,
  );

  const renderHeaderTitle = () => {
    if (tab === 'market') {
      return (
        <div className="inline-flex items-center gap-2 font-pixel text-lg text-[#f5d27a]">
          <ShoppingBag className="w-5 h-5" />
          Рыбный рынок
        </div>
      );
    }
    if (tab === 'tackle') {
      return (
        <div className="inline-flex items-center gap-2 font-pixel text-lg text-[#9be8b0]">
          <Store className="w-5 h-5" />
          Магазин снастей
        </div>
      );
    }
    // Portable player bag: Keepnet + Codex only (Market/Tackle require walking to shore buildings!)
    return (
      <div className="flex items-center gap-1.5 flex-wrap">
        <button
          onClick={() => onSwitchTab('keepnet')}
          className={`px-3 py-1.5 text-xs sm:text-sm font-medium inline-flex items-center gap-1.5 border-2 cursor-pointer whitespace-nowrap transition-colors ${
            tab === 'keepnet'
              ? 'bg-[#d99d43] text-[#1c140a] border-[#f7cf7c]'
              : 'bg-[#332922] text-[#d9ccb8] border-[#594636] hover:bg-[#42352b]'
          }`}
        >
          <Fish className="w-4 h-4" />
          Садок и снасти
        </button>
        <button
          onClick={() => onSwitchTab('codex')}
          className={`px-3 py-1.5 text-xs sm:text-sm font-medium inline-flex items-center gap-1.5 border-2 cursor-pointer whitespace-nowrap transition-colors ${
            tab === 'codex'
              ? 'bg-[#d99d43] text-[#1c140a] border-[#f7cf7c]'
              : 'bg-[#332922] text-[#d9ccb8] border-[#594636] hover:bg-[#42352b]'
          }`}
        >
          <BookOpen className="w-4 h-4" />
          Энциклопедия
        </button>
      </div>
    );
  };

  const renderLureCard = (b: BaitSpec) => {
    const owned = b.reusable ? save.ownedLureIds.includes(b.id) : false;
    const equipped = save.equippedBaitId === b.id;
    const count = save.baits[b.id] || 0;
    const kindLabel =
      b.kind === 'spoon'
        ? 'Колебалка · спиннинг'
        : b.kind === 'wobbler'
          ? 'Воблер · спиннинг'
          : b.kind === 'spinner'
            ? 'Вертушка · спиннинг'
            : 'Наживка · поплавок';

    const targetNames = (b.targetFishIds || [])
      .map((id) => FISH_BY_ID[id]?.name)
      .filter((name): name is string => Boolean(name));

    return (
      <div
        key={b.id}
        className="group p-2.5 sm:p-3 rounded-xl bg-slate-900/80 border border-white/10 hover:border-white/25 flex flex-col justify-between gap-2.5 transition-colors shadow-lg"
      >
        <div className="space-y-2">
          <GearThumb
            kind={b.kind === 'wobbler' ? 'wobbler' : b.kind === 'spoon' ? 'spoon' : b.kind === 'spinner' ? 'spinner' : 'bait'}
            id={b.id}
            name={b.name}
            color={b.color}
            accentColor="#f5c84c"
          />
          <div>
            <div className="flex items-start justify-between gap-2">
              <span className="font-semibold text-sm text-white truncate">{b.name}</span>
              <span className="text-[10px] text-slate-300 bg-white/5 px-1.5 py-0.5 rounded-md border border-white/10 shrink-0">
                {b.reusable ? 'Многораз.' : `${b.packSize} шт`}
              </span>
            </div>
            <div className="text-[10px] text-sky-300 mt-0.5">
              {kindLabel}
              {b.depthZone && ` · ${DEPTH_LABELS[b.depthZone]}`}
            </div>
            <p className="text-xs text-slate-400 mt-1 leading-snug">{b.description}</p>
          <div className="text-[11px] font-mono-num text-[#d4c7b4] mt-1.5 space-y-0.5">
            {b.idealSpeed && (
              <div>
                Рабочая скорость: <span className="text-[#f5d27a]">{b.idealSpeed[0]}–{b.idealSpeed[1]}/30</span>
              </div>
            )}
            {!b.reusable && <div>В сумке: {count} шт</div>}
            {targetNames.length > 0 && (
              <div className="font-sans text-[10px] text-[#9be8b0] leading-snug">
                Привлекает: {targetNames.slice(0, 5).join(', ')}
                {targetNames.length > 5 ? ` +${targetNames.length - 5}` : ''}
              </div>
            )}
          </div>
          {b.kind !== 'bait' && !hasSpinningRod && (
            <div className="text-[10px] text-amber-300 mt-1">
              Для использования нужен спиннинг
            </div>
          )}
        </div>
        </div>

        {b.reusable && owned ? (
          <button
            onClick={() => onEquipBait(b.id)}
            className={`py-1.5 text-xs font-semibold border-2 cursor-pointer ${
              equipped
                ? 'bg-[#365c3e] border-[#78bd86] text-[#e6ffeb]'
                : 'bg-[#332920] hover:bg-[#42352a] border-[#594636] text-white'
            }`}
          >
            {equipped ? 'Установлено' : 'Поставить'}
          </button>
        ) : (
          <button
            disabled={save.coins < b.pricePerPack}
            onClick={() => onBuyBaitOrLure(b.id)}
            className="pixel-btn py-1.5 text-xs font-semibold bg-[#3d7349] hover:bg-[#488756] text-white border-[#78bd86] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed font-mono-num"
          >
            {b.reusable ? `Купить · ${b.pricePerPack}` : `+${b.packSize} шт · ${b.pricePerPack}`}
          </button>
        )}
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-3 sm:p-6">
      <div className="pixel-panel w-full max-w-6xl max-h-[90vh] flex flex-col overflow-hidden text-[#f2ead8]">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#473729] px-4 py-3 sm:px-5 bg-[#29211b]">
          {renderHeaderTitle()}

          <div className="flex items-center gap-3 ml-auto">
            <div className="inline-flex items-center gap-1.5 text-sm font-mono-num text-[#f7cf68] font-bold">
              <Coins className="w-4 h-4" />
              {save.coins}
            </div>
            <button
              onClick={onClose}
              className="pixel-btn p-1.5 bg-[#382d25] hover:bg-[#4a3b30] text-[#f2ead8] cursor-pointer"
              aria-label="Закрыть окно"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 min-h-0 overflow-y-auto pixel-scroll p-4 sm:p-5 bg-[#1c1713]">
          {/* ================= KEEPNET & GEAR (INSPECT ONLY — NO SELLING!) ================= */}
          {tab === 'keepnet' && (
            <div className="space-y-5">
              {/* Gear Loadout Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {/* Rods */}
                <div className="p-3 bg-[#261f1a] border-2 border-[#4a3a2d]">
                  <h3 className="text-xs font-semibold text-[#f5d27a] mb-2">Удилище</h3>
                  {save.ownedRodIds.length === 0 ? (
                    <div className="text-xs text-[#ff9b82] py-2 leading-relaxed">
                      Удилище сломалось! Дойдите до <b>Магазина снастей</b> справа от пирса, чтобы купить новое.
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      {RODS.filter((r) => save.ownedRodIds.includes(r.id)).map((r) => {
                        const eq = save.equippedRodId === r.id;
                        return (
                          <button
                            key={r.id}
                            onClick={() => onEquipRod(r.id)}
                            className={`w-full text-left px-2.5 py-2 flex items-center justify-between gap-2 border-2 cursor-pointer ${
                              eq
                                ? 'bg-[#382d23] border-[#d99d43] text-white'
                                : 'bg-[#1c1713] border-[#3d3025] text-[#cfc3b2] hover:bg-[#2b231c]'
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="text-xs font-medium truncate">
                                {r.name}{' '}
                                <span className="text-[10px] text-[#9ec7e8]">
                                  ({r.kind === 'spinning' ? 'спиннинг' : 'поплавок'})
                                </span>
                              </div>
                              <div className="text-[10px] text-[#ad9b86] font-mono-num">
                                до {r.maxFishKg} кг
                                {r.testLabel ? ` · тест ${r.testLabel}` : ''}
                                {r.action ? ` · строй: ${ACTION_LABELS[r.action]}` : ''}
                                {' · '}Контроль ×{r.control.toFixed(2)}
                              </div>
                            </div>
                            {eq && <Check className="w-4 h-4 text-[#f5d27a] shrink-0" />}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Reels */}
                <div className="p-3 bg-[#261f1a] border-2 border-[#4a3a2d]">
                  <h3 className="text-xs font-semibold text-[#f5d27a] mb-2">Катушка</h3>
                  {save.ownedReelIds.length === 0 ? (
                    <div className="text-xs text-[#ff9b82] py-2 leading-relaxed">
                      Катушка сломалась! Дойдите до <b>Магазина снастей</b> справа от пирса, чтобы купить новую.
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      {REELS.filter((r) => save.ownedReelIds.includes(r.id)).map((r) => {
                        const eq = save.equippedReelId === r.id;
                        return (
                          <button
                            key={r.id}
                            onClick={() => onEquipReel(r.id)}
                            className={`w-full text-left px-2.5 py-2 flex items-center justify-between gap-2 border-2 cursor-pointer ${
                              eq
                                ? 'bg-[#382d23] border-[#d99d43] text-white'
                                : 'bg-[#1c1713] border-[#3d3025] text-[#cfc3b2] hover:bg-[#2b231c]'
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="text-xs font-medium truncate">{r.name}</div>
                              <div className="text-[10px] text-[#ad9b86] font-mono-num">
                                {r.maxDragKg ? `Фрикцион до ${r.maxDragKg} кг · ` : ''}
                                Тяга ×{r.reelPower.toFixed(2)}
                                {r.gearRatio ? ` · ${r.gearRatio}` : ''}
                              </div>
                            </div>
                            {eq && <Check className="w-4 h-4 text-[#f5d27a] shrink-0" />}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Owned Boats */}
                <div className="p-3 bg-[#261f1a] border-2 border-[#4a3a2d] md:col-span-2">
                  <h3 className="text-xs font-semibold text-[#8be8ff] mb-2">
                    Лодка у пирса (сесть / выйти: клавиша B или E у воды)
                  </h3>
                  {save.ownedBoatIds.length === 0 ? (
                    <div className="text-xs text-[#b5a38e] py-1.5 leading-relaxed">
                      Лодки пока нет. Купите первую лодку в разделе <b>«Лодки»</b> в Магазине снастей — чем дальше вы отплывёте от берега, тем крупнее и реже будет рыба.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-1.5">
                      {BOATS.filter((b) => save.ownedBoatIds.includes(b.id)).map((b) => {
                        const eq = save.equippedBoatId === b.id;
                        return (
                          <button
                            key={b.id}
                            onClick={() => onEquipBoat(b.id)}
                            className={`text-left px-2.5 py-2 flex items-center justify-between gap-2 border-2 cursor-pointer ${
                              eq
                                ? 'bg-[#213842] border-[#75d5f0] text-white'
                                : 'bg-[#1c1713] border-[#3d3025] text-[#cfc3b2] hover:bg-[#2b231c]'
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="text-xs font-medium truncate">{b.name}</div>
                              <div className="text-[10px] text-[#9ec7e8] font-mono-num">
                                Ход: {b.speed} · Устойч. ×{b.stability.toFixed(2)}
                              </div>
                            </div>
                            {eq && <Check className="w-4 h-4 text-[#8be8ff] shrink-0" />}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Owned Axes */}
                <div className="p-3 bg-[#261f1a] border-2 border-[#4a3a2d] md:col-span-2">
                  <h3 className="text-xs font-semibold text-[#e6c67c] mb-2">
                    Топоры для рубки деревьев (клавиша F у дерева)
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-1.5">
                    {AXES.filter((a) => (save.ownedAxeIds || ['axe_basic']).includes(a.id)).map((a) => {
                      const eq = (save.equippedAxeId || 'axe_basic') === a.id;
                      return (
                        <button
                          key={a.id}
                          onClick={() => onEquipAxe(a.id)}
                          className={`text-left px-2.5 py-2 flex items-center justify-between gap-2 border-2 cursor-pointer ${
                            eq
                              ? 'bg-[#3b2f21] border-[#e6c67c] text-white'
                              : 'bg-[#1c1713] border-[#3d3025] text-[#cfc3b2] hover:bg-[#2b231c]'
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className="w-3.5 h-3.5 border border-black/60 shrink-0"
                              style={{ background: `linear-gradient(135deg, ${a.color} 55%, ${a.handleColor} 55%)` }}
                            />
                            <div className="min-w-0">
                              <div className="text-xs font-medium truncate">{a.name}</div>
                              <div className="text-[10px] text-[#e6c67c] font-mono-num">
                                Урон: {a.damage} · КД {a.cooldownSec.toFixed(2)}с
                              </div>
                            </div>
                          </div>
                          {eq && <Check className="w-4 h-4 text-[#f5d27a] shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Lines (consumable spools!) */}
                <div className="p-3 bg-[#261f1a] border-2 border-[#4a3a2d]">
                  <h3 className="text-xs font-semibold text-[#f5d27a] mb-2">Леска (расходная)</h3>
                  {totalLineSpools === 0 ? (
                    <div className="text-xs text-[#ff9b82] py-2 leading-relaxed">
                      Леска закончилась или оборвалась! Дойдите до <b>Магазина снастей</b> справа от пирса, чтобы купить новую катушку.
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      {LINES.filter((l) => (save.lines[l.id] || 0) > 0).map((l) => {
                        const eq = save.equippedLineId === l.id;
                        const qty = save.lines[l.id] || 0;
                        return (
                          <button
                            key={l.id}
                            onClick={() => onEquipLine(l.id)}
                            className={`w-full text-left px-2.5 py-2 flex items-center justify-between gap-2 border-2 cursor-pointer ${
                              eq
                                ? 'bg-[#382d23] border-[#d99d43] text-white'
                                : 'bg-[#1c1713] border-[#3d3025] text-[#cfc3b2] hover:bg-[#2b231c]'
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="text-xs font-medium truncate">{l.name}</div>
                              <div className="text-[10px] text-[#ad9b86] font-mono-num">
                                {l.material ? `${MATERIAL_LABELS[l.material]} · ` : ''}
                                {l.diameterMm} мм · до {l.strengthKg} кг
                              </div>
                            </div>
                            <span className="font-mono-num text-[11px] text-[#f5d27a] shrink-0">
                              {qty} шт
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Baits & Lures */}
                <div className="p-3 bg-[#261f1a] border-2 border-[#4a3a2d]">
                  <h3 className="text-xs font-semibold text-[#f5d27a] mb-2">
                    Наживка / Блесна{' '}
                    <span className="text-[10px] text-[#ad9b86] font-normal">
                      ({equippedRod ? (equippedRod.kind === 'spinning' ? 'нужна блесна' : 'нужна наживка') : 'нужно удилище'})
                    </span>
                  </h3>
                  {ownedBaitAndLureOptions.length === 0 ? (
                    <div className="text-xs text-[#ad9b86] py-2">
                      Пусто. Накопайте червей на грядке у хижины или купите приманки в Магазине снастей.
                    </div>
                  ) : (
                    <div className="space-y-1.5 max-h-48 overflow-y-auto pixel-scroll pr-1">
                      {ownedBaitAndLureOptions.map((b) => {
                        const eq = save.equippedBaitId === b.id;
                        const compat = isCompatible(b);
                        const qty = b.reusable ? '∞' : `${save.baits[b.id] || 0}`;
                        return (
                          <button
                            key={b.id}
                            onClick={() => onEquipBait(b.id)}
                            className={`w-full text-left px-2.5 py-2 flex items-center justify-between gap-2 border-2 cursor-pointer ${
                              eq
                                ? 'bg-[#382d23] border-[#d99d43] text-white'
                                : 'bg-[#1c1713] border-[#3d3025] text-[#cfc3b2] hover:bg-[#2b231c]'
                            } ${!compat ? 'opacity-55' : ''}`}
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <span
                                className="w-3 h-3 shrink-0 border border-black/50"
                                style={{ backgroundColor: b.color }}
                              />
                              <div className="min-w-0">
                                <div className="text-xs font-medium truncate">{b.name}</div>
                                <div className="text-[10px] text-[#ad9b86]">
                                  {compat ? (
                                    b.idealSpeed ? (
                                      <>
                                        Скор. {b.idealSpeed[0]}–{b.idealSpeed[1]}/30
                                        {b.depthZone ? ` · ${DEPTH_LABELS[b.depthZone]}` : ''}
                                      </>
                                    ) : b.targetFishIds && b.targetFishIds.length > 0 ? (
                                      `На: ${b.targetFishIds
                                        .slice(0, 3)
                                        .map((id) => FISH_BY_ID[id]?.name)
                                        .filter(Boolean)
                                        .join(', ')}`
                                    ) : (
                                      'Мирная рыба'
                                    )
                                  ) : b.kind === 'bait' ? (
                                    'Только для поплавка'
                                  ) : (
                                    'Только для спиннинга'
                                  )}
                                </div>
                              </div>
                            </div>
                            <span className="font-mono-num text-[11px] text-[#f5d27a] shrink-0">
                              {qty}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              {/* Keepnet Inspection */}
              <div>
                <div className="mb-3">
                  <h3 className="text-sm font-semibold text-[#f2ead8]">
                    Садок: {save.keepnet.length} шт · {totalWeightKg.toFixed(2)} кг
                  </h3>
                  <p className="text-[11px] text-[#a3917c]">
                    Здесь можно только осмотреть или отпустить улов. Чтобы продать рыбу, подойдите к Рынку на берегу.
                  </p>
                </div>

                {save.keepnet.length === 0 ? (
                  <div className="p-8 text-center text-sm text-[#9c8b78] border-2 border-dashed border-[#473729]">
                    Садок пока пуст. Забросьте удочку с пирса!
                  </div>
                ) : (
                  <div className="grid grid-cols-1 lg:grid-cols-[1fr_270px] gap-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 content-start">
                      {save.keepnet.map((f) => {
                        const sp = FISH_BY_ID[f.speciesId];
                        if (!sp) return null;
                        const meta = RARITY_META[sp.rarity];
                        const isSel = inspected?.uid === f.uid;
                        return (
                          <button
                            key={f.uid}
                            onClick={() => setSelectedFishUid(f.uid)}
                            className={`text-left p-2.5 border-2 flex items-center gap-3 cursor-pointer ${
                              isSel
                                ? 'bg-[#332920] border-[#d99d43]'
                                : 'bg-[#241d18] border-[#423428] hover:bg-[#2e251e]'
                            }`}
                          >
                            <PixelFishIcon species={sp} size={44} />
                            <div className="min-w-0 flex-1">
                              <div className="text-sm font-medium text-white truncate">{sp.name}</div>
                              <div className="text-[11px]" style={{ color: meta.color }}>
                                {meta.label} · <span className="font-mono-num">{f.weightKg} кг</span>
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    {inspected && inspectedSpecies && (
                      <div className="p-4 bg-[#261f1a] border-2 border-[#594636] space-y-3 h-fit">
                        <div className="flex justify-center py-3 bg-[#1a1511] border border-[#3d3025]">
                          <PixelFishIcon species={inspectedSpecies} size={96} />
                        </div>
                        <div>
                          <div
                            className="text-[11px]"
                            style={{ color: RARITY_META[inspectedSpecies.rarity].color }}
                          >
                            {RARITY_META[inspectedSpecies.rarity].label}
                            {inspected.isRecord ? ' · Рекорд' : ''}
                          </div>
                          <h4 className="font-pixel text-lg text-white leading-tight mt-0.5">
                            {inspectedSpecies.name}
                          </h4>
                          <div className="text-[11px] italic text-[#9c8b78]">
                            {inspectedSpecies.latin}
                          </div>
                        </div>
                        <p className="text-xs text-[#cfc3b2] leading-relaxed">
                          {inspectedSpecies.description}
                        </p>
                        <div className="text-xs space-y-1 pt-2 border-t border-[#3d3025] font-mono-num">
                          <div className="flex justify-between">
                            <span className="text-[#a3917c]">Вес</span>
                            <span>{inspected.weightKg} кг</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-[#a3917c]">Длина</span>
                            <span>{inspected.lengthCm} см</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-[#a3917c]">Водоём</span>
                            <span className="font-sans text-right truncate max-w-[140px]">
                              {WATER_BY_ID[inspected.waterId]?.name || 'Неизвестно'}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-[#a3917c]">Страна</span>
                            <span className="font-sans">
                              {COUNTRY_BY_ID[inspected.countryId]?.name || '—'}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-[#a3917c]">Оценка на рынке</span>
                            <span className="text-[#f5d27a]">~{inspected.value} монет</span>
                          </div>
                        </div>
                        <button
                          onClick={() => onReleaseFish(inspected.uid)}
                          className="w-full py-1.5 text-xs font-medium bg-[#2e241d] hover:bg-[#403228] border-2 border-[#594636] text-[#d6c9b8] cursor-pointer"
                        >
                          Отпустить в воду
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ================= FISH MARKET (SELL CATCH ONLY) ================= */}
          {tab === 'market' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#3d3025]">
                <div>
                  <h3 className="font-pixel text-base text-[#f5d27a]">Скупщик свежего улова</h3>
                  <p className="text-xs text-[#ad9b86]">
                    В садке: {save.keepnet.length} шт · {totalWeightKg.toFixed(2)} кг. За снастями, спиннингами и леской заходите в синий дом справа.
                  </p>
                </div>
                {save.keepnet.length > 0 && (
                  <button
                    onClick={onSellAllFish}
                    className="pixel-btn px-4 py-2 text-xs font-semibold bg-[#3d7349] hover:bg-[#488756] text-white border-[#78bd86] cursor-pointer font-mono-num"
                  >
                    Продать всё · +{totalValue}
                  </button>
                )}
              </div>

              {save.keepnet.length === 0 ? (
                <div className="p-10 text-center text-sm text-[#9c8b78] border-2 border-dashed border-[#473729]">
                  Садок пуст. Поймайте рыбу с пирса и возвращайтесь на Рынок!
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {save.keepnet.map((f) => {
                    const sp = FISH_BY_ID[f.speciesId];
                    if (!sp) return null;
                    return (
                      <div
                        key={f.uid}
                        className="p-3 bg-[#241d18] border-2 border-[#453629] flex flex-col gap-2.5"
                      >
                        <div className="flex items-center gap-3">
                          <PixelFishIcon species={sp} size={44} />
                          <div className="min-w-0">
                            <div className="text-sm font-medium text-white truncate">{sp.name}</div>
                            <div className="text-xs font-mono-num text-[#b5a38e]">
                              {f.weightKg} кг · {f.lengthCm} см
                            </div>
                          </div>
                        </div>
                        <button
                          onClick={() => onSellFish(f.uid)}
                          className="w-full py-1.5 text-xs font-semibold bg-[#366340] hover:bg-[#42784e] border border-[#6cb07a] text-white cursor-pointer font-mono-num"
                        >
                          Продать · +{f.value}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* ================= STONE & GEM BUYER (СКУПКА КАМНЕЙ) ================= */}
              {(() => {
                const stones = save.stones || {};
                const stoneEntries = STONE_ITEMS.filter((st) => (stones[st.id] || 0) > 0);
                const stonesTotalCount = stoneEntries.reduce((s, st) => s + (stones[st.id] || 0), 0);
                const stonesTotalVal = stoneEntries.reduce((s, st) => s + (stones[st.id] || 0) * st.sellPrice, 0);
                return (
                  <div className="pt-4 border-t border-[#3d3025] space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h3 className="font-pixel text-base text-[#cbd5e1]">Скупка камней и самоцветов</h3>
                        <p className="text-xs text-[#ad9b86]">
                          Добыто породы: {stonesTotalCount} шт. Рубите гигантские скалы киркой и сдавайте гранит, кварц, янтарь и кристаллы!
                        </p>
                      </div>
                      {stonesTotalCount > 0 && (
                        <button
                          onClick={onSellAllStones}
                          className="pixel-btn px-4 py-2 text-xs font-semibold bg-amber-600 hover:bg-amber-500 text-slate-950 border-amber-300 cursor-pointer font-mono-num"
                        >
                          Продать все камни · +{stonesTotalVal}
                        </button>
                      )}
                    </div>
                    {stoneEntries.length === 0 ? (
                      <div className="p-6 text-center text-xs text-[#9c8b78] border border-dashed border-[#473729]">
                        Камней пока нет. Возьмите кирку (клавиша 3), найдите гигантскую скалу с кристаллами и нарубите породу!
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                        {stoneEntries.map((st) => {
                          const qty = stones[st.id] || 0;
                          return (
                            <div key={st.id} className="p-3 bg-[#1d1c24] border border-slate-600/40 rounded-lg flex flex-col gap-2">
                              <div className="flex items-center gap-3">
                                <div
                                  className="w-10 h-10 rounded-lg border border-white/20 shrink-0 shadow-inner"
                                  style={{ background: `linear-gradient(135deg, ${st.color}, ${st.accent})` }}
                                />
                                <div className="min-w-0">
                                  <div className="text-sm font-semibold text-white truncate">{st.name}</div>
                                  <div className="text-xs font-mono-num text-amber-300">
                                    {qty} шт · по {st.sellPrice} монет
                                  </div>
                                </div>
                              </div>
                              <button
                                onClick={() => onSellStone(st.id)}
                                className="w-full py-1.5 text-xs font-semibold bg-amber-700/80 hover:bg-amber-600 border border-amber-400/60 text-white cursor-pointer font-mono-num rounded"
                              >
                                Продать всё ({qty}) · +{qty * st.sellPrice}
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>
          )}

          {/* ================= TACKLE SHOP (RODS, SPINNING, REELS, LINES, LURES) ================= */}
          {tab === 'tackle' && (
            <div className="space-y-4">
              {needsStarterKit && (
                <div className="p-4 bg-[#223326] border-2 border-[#78bd86] flex flex-wrap items-center justify-between gap-3">
                  <div className="text-xs text-[#e3ffea] leading-relaxed">
                    <b className="text-[#9be8b0]">Добро пожаловать на берег — держите помощь!</b>{' '}
                    Снасти пропали, садок пуст, а монет не хватает. Мастер бесплатно подарит полный стартовый набор:
                    бамбуковую поплавочку, катушку «Орешек», леску 0.18 мм и 10 червей.
                  </div>
                  <button
                    onClick={onGrantStarterKit}
                    className="pixel-btn px-4 py-2 text-xs font-semibold bg-[#3d7349] hover:bg-[#488756] text-white border-[#9be8b0] cursor-pointer whitespace-nowrap"
                  >
                    Взять бесплатную поплавочку
                  </button>
                </div>
              )}

              {needsEmergencyLine && (
                <div className="p-3.5 bg-[#33221c] border-2 border-[#e08b47] flex flex-wrap items-center justify-between gap-3">
                  <div className="text-xs text-[#ffd7b8] leading-snug">
                    <b>Кончилась леска и нет монет.</b> Мастер подарит одну запасную катушку «Капрон 0.18 мм», чтобы можно было продолжить ловлю.
                  </div>
                  <button
                    onClick={onGrantEmergencyLine}
                    className="pixel-btn px-3 py-1.5 text-xs font-semibold bg-[#c98f38] hover:bg-[#de9f40] text-[#1c140a] border-[#f5d27a] cursor-pointer whitespace-nowrap"
                  >
                    Взять леску
                  </button>
                </div>
              )}

              {needsEmergencyRod && (
                <div className="p-3.5 bg-[#33221c] border-2 border-[#e08b47] flex flex-wrap items-center justify-between gap-3">
                  <div className="text-xs text-[#ffd7b8] leading-snug">
                    <b>Удилище сломалось и нет монет.</b> Мастер одолжит простую бамбуковую удочку.
                  </div>
                  <button
                    onClick={onGrantEmergencyRod}
                    className="pixel-btn px-3 py-1.5 text-xs font-semibold bg-[#c98f38] hover:bg-[#de9f40] text-[#1c140a] border-[#f5d27a] cursor-pointer whitespace-nowrap"
                  >
                    Взять удочку
                  </button>
                </div>
              )}

              {needsEmergencyReel && (
                <div className="p-3.5 bg-[#33221c] border-2 border-[#e08b47] flex flex-wrap items-center justify-between gap-3">
                  <div className="text-xs text-[#ffd7b8] leading-snug">
                    <b>Катушка сломалась и нет монет.</b> Мастер одолжит простую базовую катушку.
                  </div>
                  <button
                    onClick={onGrantEmergencyReel}
                    className="pixel-btn px-3 py-1.5 text-xs font-semibold bg-[#c98f38] hover:bg-[#de9f40] text-[#1c140a] border-[#f5d27a] cursor-pointer whitespace-nowrap"
                  >
                    Взять катушку
                  </button>
                </div>
              )}

              {/* Category Tabs & Search */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div className="flex flex-wrap gap-1.5">
                  {SHOP_CATEGORIES.map((c) => (
                    <button
                      key={c.id}
                      onClick={() => setShopCat(c.id)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-medium border cursor-pointer whitespace-nowrap transition-all ${
                        shopCat === c.id
                          ? 'bg-emerald-500/20 text-emerald-200 border-emerald-400/50 shadow-sm'
                          : 'bg-slate-900/70 text-slate-300 border-white/10 hover:bg-slate-800/80'
                      }`}
                    >
                      {c.label} <span className="font-mono-num opacity-75">({getCategoryCount(c.id)})</span>
                    </button>
                  ))}
                </div>
                <div className="relative shrink-0 w-full sm:w-56">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={shopQuery}
                    onChange={(e) => setShopQuery(e.target.value)}
                    placeholder={`Поиск (${totalShopItems} товаров)...`}
                    className="w-full pl-8 pr-2.5 py-1.5 rounded-xl text-xs bg-slate-950/75 border border-white/15 focus:border-cyan-400/60 text-white placeholder:text-slate-500 outline-none"
                  />
                </div>
              </div>

              {/* Rods & Spinning Rods */}
              {shopCat === 'rods' && (
                <div className="space-y-3">
                  <div className="flex flex-wrap gap-1.5">
                    {(
                      [
                        { id: 'all', label: `Все (${RODS.length})` },
                        { id: 'float', label: `Поплавочные (${RODS.filter((r) => r.kind === 'float').length})` },
                        { id: 'spinning', label: `Спиннинги (${RODS.filter((r) => r.kind === 'spinning').length})` },
                        { id: 'sea', label: `Морские (${RODS.filter((r) => r.seaGrade).length})` },
                      ] as const
                    ).map((f) => (
                      <button
                        key={f.id}
                        onClick={() => setRodFilter(f.id)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] border cursor-pointer transition-colors ${
                          rodFilter === f.id
                            ? f.id === 'sea'
                              ? 'bg-cyan-500/25 text-cyan-200 border-cyan-400/60 font-semibold'
                              : 'bg-amber-500/25 text-amber-200 border-amber-400/60 font-semibold'
                            : 'bg-slate-900/70 text-slate-300 border-white/10 hover:bg-slate-800/80'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {RODS.filter(
                      (r) =>
                        (rodFilter === 'all' ||
                          (rodFilter === 'sea' ? Boolean(r.seaGrade) : r.kind === rodFilter)) &&
                        matchesShop(r.name, r.description),
                    ).map((r) => {
                      const owned = save.ownedRodIds.includes(r.id);
                      const equipped = save.equippedRodId === r.id;
                      return (
                        <div
                          key={r.id}
                          className={`group p-2.5 sm:p-3 rounded-xl border flex flex-col justify-between gap-3 transition-colors shadow-lg ${
                            r.seaGrade
                              ? 'bg-gradient-to-br from-slate-900/95 to-sky-950/65 border-cyan-400/30 hover:border-cyan-300/60'
                              : 'bg-slate-900/80 border-white/10 hover:border-white/25'
                          }`}
                        >
                          <div className="space-y-2">
                            <GearThumb
                              kind="rod"
                              id={r.id}
                              name={r.name}
                              color={r.color}
                              accentColor={r.accentColor}
                              seaGrade={Boolean(r.seaGrade)}
                            />
                            <div>
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-semibold text-sm text-white truncate">{r.name}</span>
                                {r.seaGrade && (
                                  <span className="px-1.5 py-0.5 rounded-md text-[9px] font-bold tracking-wide bg-cyan-500/20 text-cyan-300 border border-cyan-400/40 shrink-0">
                                    МОРСКОЕ
                                  </span>
                                )}
                              </div>
                              <div className="text-[10px] text-sky-300 mt-0.5">
                                {r.kind === 'spinning' ? 'Спиннинг · под блёсны' : 'Поплавочная · под наживки'}
                                {r.action ? ` · ${ACTION_LABELS[r.action]} строй` : ''}
                              </div>
                              <p className="text-xs text-slate-400 mt-1 leading-snug">{r.description}</p>
                            <div className="text-[11px] font-mono-num text-slate-300 mt-2 space-y-0.5">
                              <div>
                                До {r.maxFishKg} кг{r.testLabel ? ` · Тест ${r.testLabel}` : ''}
                              </div>
                              <div>
                                Дальность ×{r.castPower.toFixed(2)} · Контроль ×{r.control.toFixed(2)}
                              </div>
                            </div>
                          </div>
                          </div>
                          {owned ? (
                            <button
                              onClick={() => onEquipRod(r.id)}
                              className={`py-1.5 text-xs font-semibold border-2 cursor-pointer ${
                                equipped
                                  ? 'bg-[#365c3e] border-[#78bd86] text-[#e6ffeb]'
                                  : 'bg-[#332920] hover:bg-[#42352a] border-[#594636] text-white'
                              }`}
                            >
                              {equipped ? 'В руках' : 'Взять в руки'}
                            </button>
                          ) : (
                            <button
                              disabled={save.coins < r.price}
                              onClick={() => onBuyRod(r.id)}
                              className="pixel-btn py-1.5 text-xs font-semibold bg-[#c98f38] hover:bg-[#de9f40] text-[#1c140a] border-[#f5d27a] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed font-mono-num"
                            >
                              Купить · {r.price}
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Reels */}
              {shopCat === 'reels' && (
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      onClick={() => setReelHeavyOnly(false)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer ${
                        !reelHeavyOnly
                          ? 'bg-sky-500/25 border-sky-400 text-sky-100'
                          : 'bg-slate-900/70 border-white/10 text-slate-300 hover:bg-white/10'
                      }`}
                    >
                      Все ({REELS.length})
                    </button>
                    <button
                      onClick={() => setReelHeavyOnly(true)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer ${
                        reelHeavyOnly
                          ? 'bg-amber-500/25 border-amber-400 text-amber-100'
                          : 'bg-slate-900/70 border-white/10 text-slate-300 hover:bg-white/10'
                      }`}
                    >
                      Океан 600–6000 кг ({REELS.filter((r) => (r.maxDragKg || 0) >= 600).length})
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {[...REELS]
                      .sort((a, b) => (a.maxDragKg || 0) - (b.maxDragKg || 0))
                      .filter((r) => (!reelHeavyOnly || (r.maxDragKg || 0) >= 600) && matchesShop(r.name, r.description))
                      .map((r) => {
                    const owned = save.ownedReelIds.includes(r.id);
                    const equipped = save.equippedReelId === r.id;
                    return (
                      <div
                        key={r.id}
                        className="group p-2.5 sm:p-3 rounded-xl bg-slate-900/80 border border-white/10 hover:border-white/25 flex flex-col justify-between gap-3 transition-colors shadow-lg"
                      >
                        <div className="space-y-2">
                          <GearThumb kind="reel" id={r.id} name={r.name} color={r.color} accentColor="#d9a84e" />
                          <div>
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-semibold text-sm text-white truncate">{r.name}</span>
                            </div>
                            {r.gearRatio && (
                              <div className="text-[10px] text-sky-300 mt-0.5 font-mono-num">
                                Передаточное число {r.gearRatio}
                                {r.speedMult ? ` · Вымот ×${r.speedMult.toFixed(2)}` : ''}
                              </div>
                            )}
                            <p className="text-xs text-slate-400 mt-1 leading-snug">{r.description}</p>
                            <div className="text-[11px] font-mono-num text-slate-300 mt-2">
                              {r.maxDragKg ? `Фрикцион до ${r.maxDragKg} кг · ` : ''}
                              Тяга ×{r.reelPower.toFixed(2)}
                            </div>
                          </div>
                        </div>
                        {owned ? (
                          <button
                            onClick={() => onEquipReel(r.id)}
                            className={`py-1.5 text-xs font-semibold border-2 cursor-pointer ${
                              equipped
                                ? 'bg-[#365c3e] border-[#78bd86] text-[#e6ffeb]'
                                : 'bg-[#332920] hover:bg-[#42352a] border-[#594636] text-white'
                            }`}
                          >
                            {equipped ? 'Установлена' : 'Поставить'}
                          </button>
                        ) : (
                          <button
                            disabled={save.coins < r.price}
                            onClick={() => onBuyReel(r.id)}
                            className="pixel-btn py-1.5 text-xs font-semibold bg-[#c98f38] hover:bg-[#de9f40] text-[#1c140a] border-[#f5d27a] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed font-mono-num"
                          >
                            Купить · {r.price}
                          </button>
                        )}
                      </div>
                    );
                    })}
                  </div>
                </div>
              )}

              {/* Consumable Fishing Lines */}
              {shopCat === 'lines' && (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        onClick={() => setLineHeavyOnly(false)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer ${
                          !lineHeavyOnly
                            ? 'bg-sky-500/25 border-sky-400 text-sky-100'
                            : 'bg-slate-900/70 border-white/10 text-slate-300 hover:bg-white/10'
                        }`}
                      >
                        Все ({LINES.length})
                      </button>
                      <button
                        onClick={() => setLineHeavyOnly(true)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer ${
                          lineHeavyOnly
                            ? 'bg-amber-500/25 border-amber-400 text-amber-100'
                            : 'bg-slate-900/70 border-white/10 text-slate-300 hover:bg-white/10'
                        }`}
                      >
                        Океан 600–6000 кг ({LINES.filter((l) => l.strengthKg >= 600).length})
                      </button>
                    </div>
                    <p className="text-[11px] text-[#b5a38e]">
                      При обрыве леска тратится — держите запасную катушку в сумке.
                    </p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {[...LINES]
                      .sort((a, b) => a.strengthKg - b.strengthKg)
                      .filter((l) => (!lineHeavyOnly || l.strengthKg >= 600) && matchesShop(l.name, l.description))
                      .map((l) => {
                      const count = save.lines[l.id] || 0;
                      const equipped = save.equippedLineId === l.id;
                      return (
                        <div
                          key={l.id}
                          className="group p-2.5 sm:p-3 rounded-xl bg-slate-900/80 border border-white/10 hover:border-white/25 flex flex-col justify-between gap-2.5 transition-colors shadow-lg"
                        >
                          <div className="space-y-2">
                            <GearThumb kind="line" id={l.id} name={l.name} color={l.color} />
                            <div>
                              <span className="font-semibold text-sm text-white truncate block">{l.name}</span>
                              <div className="text-[10px] text-sky-300 mt-0.5">
                                {l.material ? MATERIAL_LABELS[l.material] : 'Леска'} · {l.diameterMm} мм
                              </div>
                              <p className="text-xs text-slate-400 mt-1 leading-snug">{l.description}</p>
                              <div className="text-[11px] font-mono-num text-slate-300 mt-1.5">
                                До {l.strengthKg} кг · В сумке: {count} шт
                                {equipped ? ' · Намотана' : ''}
                              </div>
                            </div>
                          </div>
                          <button
                            disabled={save.coins < l.price}
                            onClick={() => onBuyLine(l.id)}
                            className="pixel-btn py-1.5 text-xs font-semibold bg-[#3d7349] hover:bg-[#488756] text-white border-[#78bd86] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed font-mono-num"
                          >
                            +1 катушка · {l.price}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Baits */}
              {shopCat === 'baits' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {BAITS.filter((b) => b.kind === 'bait' && matchesShop(b.name, b.description)).map(renderLureCard)}
                </div>
              )}

              {/* Spoons */}
              {shopCat === 'spoons' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {BAITS.filter((b) => b.kind === 'spoon' && matchesShop(b.name, b.description)).map(renderLureCard)}
                </div>
              )}

              {/* Wobblers */}
              {shopCat === 'wobblers' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {BAITS.filter((b) => b.kind === 'wobbler' && matchesShop(b.name, b.description)).map(renderLureCard)}
                </div>
              )}

              {/* Spinners */}
              {shopCat === 'spinners' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {BAITS.filter((b) => b.kind === 'spinner' && matchesShop(b.name, b.description)).map(renderLureCard)}
                </div>
              )}

              {/* Boats */}
              {shopCat === 'boats' && (
                <div className="space-y-3">
                  <p className="text-xs text-[#b5a38e]">
                    Лодка позволяет свободно плавать по широким рекам, озёрам и фьордам и облавливать глубокие ямы, где держится крупная рыба.
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {BOATS.filter((b) => matchesShop(b.name, b.description)).map((b) => {
                      const owned = save.ownedBoatIds.includes(b.id);
                      const equipped = save.equippedBoatId === b.id;
                      const engineLabel =
                        b.engineKind === 'cruiser'
                          ? 'Катер с рубкой'
                          : b.engineKind === 'motor'
                            ? 'Подвесной мотор'
                            : b.engineKind === 'oars'
                              ? 'Длинные вёсла'
                              : 'Шест / гребок';
                      return (
                        <div
                          key={b.id}
                          className="group p-2.5 sm:p-3 rounded-xl bg-slate-900/80 border border-white/10 hover:border-white/25 flex flex-col justify-between gap-3 transition-colors shadow-lg"
                        >
                          <div className="space-y-2">
                            <GearThumb kind="boat" id={b.id} name={b.name} color={b.hullColor} />
                            <div>
                              <span className="font-semibold text-sm text-white truncate block">{b.name}</span>
                              <div className="text-[10px] text-cyan-300 mt-0.5">{engineLabel}</div>
                              <p className="text-xs text-slate-400 mt-1 leading-snug">{b.description}</p>
                              <div className="text-[11px] font-mono-num text-slate-300 mt-2">
                                Скорость: {b.speed} · Устойчивость: ×{b.stability.toFixed(2)}
                              </div>
                            </div>
                          </div>
                          {owned ? (
                            <button
                              onClick={() => onEquipBoat(b.id)}
                              className={`py-1.5 text-xs font-semibold border-2 cursor-pointer ${
                                equipped
                                  ? 'bg-[#214552] border-[#75d5f0] text-[#e6fbff]'
                                  : 'bg-[#332920] hover:bg-[#42352a] border-[#594636] text-white'
                              }`}
                            >
                              {equipped ? 'У пирса (активна)' : 'Поставить у пирса'}
                            </button>
                          ) : (
                            <button
                              disabled={save.coins < b.price}
                              onClick={() => onBuyBoat(b.id)}
                              className="pixel-btn py-1.5 text-xs font-semibold bg-[#c98f38] hover:bg-[#de9f40] text-[#1c140a] border-[#f5d27a] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed font-mono-num"
                            >
                              Купить · {b.price}
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Axes */}
              {shopCat === 'axes' && (
                <div className="space-y-3">
                  <p className="text-xs text-[#b5a38e]">
                    Обычные деревья имеют <b className="text-white">50 HP</b> (дают 3–4 бревна), а большие деревья — <b className="text-[#f5d27a]">120 HP</b> (дают 10–14 брёвен).
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {AXES.filter((a) => matchesShop(a.name, a.description)).map((a) => {
                      const ownedIds = save.ownedAxeIds || ['axe_basic'];
                      const owned = ownedIds.includes(a.id);
                      const equipped = (save.equippedAxeId || 'axe_basic') === a.id;
                      const hitsNormal = Math.ceil(50 / a.damage);
                      const hitsBig = Math.ceil(120 / a.damage);
                      return (
                        <div
                          key={a.id}
                          className="group p-2.5 sm:p-3 rounded-xl bg-slate-900/80 border border-white/10 hover:border-white/25 flex flex-col justify-between gap-3 transition-colors shadow-lg"
                        >
                          <div className="space-y-2">
                            <GearThumb kind="axe" id={a.id} name={a.name} color={a.color} accentColor={a.handleColor} />
                            <div>
                              <span className="font-semibold text-sm text-white truncate block">{a.name}</span>
                              <div className="text-[11px] font-mono-num text-amber-300 mt-0.5">
                                Урон: {a.damage} HP · КД: {a.cooldownSec.toFixed(2)}с
                              </div>
                              <p className="text-xs text-slate-400 mt-1 leading-snug">{a.description}</p>
                              <div className="text-[11px] font-mono-num text-slate-300 mt-2">
                                Обычное (50 HP): {hitsNormal} уд. · Большое (120 HP): {hitsBig} уд.
                              </div>
                            </div>
                          </div>
                          {owned ? (
                            <button
                              onClick={() => onEquipAxe(a.id)}
                              className={`py-1.5 text-xs font-semibold border-2 cursor-pointer ${
                                equipped
                                  ? 'bg-[#3b2f21] border-[#e6c67c] text-[#fff4d1]'
                                  : 'bg-[#332920] hover:bg-[#42352a] border-[#594636] text-white'
                              }`}
                            >
                              {equipped ? 'В руках (активен)' : 'Взять в руки'}
                            </button>
                          ) : (
                            <button
                              disabled={save.coins < a.price}
                              onClick={() => onBuyAxe(a.id)}
                              className="pixel-btn py-1.5 text-xs font-semibold bg-[#c98f38] hover:bg-[#de9f40] text-[#1c140a] border-[#f5d27a] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed font-mono-num"
                            >
                              Купить · {a.price}
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Giant Mining Pickaxes */}
              {shopCat === 'pickaxes' && (
                <div className="space-y-3">
                  <p className="text-xs text-amber-200">
                    Берите гигантскую кирку (клавиша 3), подходите к огромным скалам с кристаллами и рубите породу — потом продавайте камни и самоцветы у торговца!
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {PICKAXES.filter((p) => matchesShop(p.name, p.description)).map((p) => {
                      const ownedIds = save.ownedPickaxeIds || ['pick_iron'];
                      const owned = ownedIds.includes(p.id);
                      const equipped = (save.equippedPickaxeId || 'pick_iron') === p.id;
                      return (
                        <div
                          key={p.id}
                          className="group p-2.5 sm:p-3 rounded-xl bg-slate-900/80 border border-amber-400/20 hover:border-amber-300/45 flex flex-col justify-between gap-3 transition-colors shadow-lg"
                        >
                          <div className="space-y-2">
                            <GearThumb kind="pickaxe" id={p.id} name={p.name} color={p.color} accentColor={p.handleColor} />
                            <div>
                              <span className="font-semibold text-sm text-white truncate block">{p.name}</span>
                              <div className="text-[11px] font-mono-num text-amber-300 mt-0.5">
                                Урон: {p.damage} · Добыча: ×{p.stoneYield} · Темп: {p.cooldownSec.toFixed(2)}с
                              </div>
                              <p className="text-xs text-slate-400 mt-1 leading-snug">{p.description}</p>
                            </div>
                          </div>
                          {owned ? (
                            <button
                              onClick={() => onEquipPickaxe(p.id)}
                              className={`py-1.5 text-xs font-semibold border-2 cursor-pointer rounded-lg ${
                                equipped
                                  ? 'bg-amber-700/60 border-amber-300 text-white'
                                  : 'bg-slate-800 hover:bg-slate-700 border-white/15 text-slate-100'
                              }`}
                            >
                              {equipped ? 'Взята (активна)' : 'Взять кирку'}
                            </button>
                          ) : (
                            <button
                              disabled={save.coins < p.price}
                              onClick={() => onBuyPickaxe(p.id)}
                              className="pixel-btn py-1.5 text-xs font-semibold bg-amber-500 hover:bg-amber-400 text-slate-950 border-amber-200 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed font-mono-num"
                            >
                              Купить · {p.price}
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Ice Augers */}
              {shopCat === 'augers' && (
                <div className="space-y-3">
                  <p className="text-xs text-sky-200">
                    Зимой вода превращается в прочный лёд — выходите пешком, выбирайте ледобур, бурите лунку и ловите рыбу прямо из-под льда!
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {ICE_AUGERS.filter((a) => matchesShop(a.name, a.description)).map((a) => {
                      const ownedIds = save.ownedAugerIds || [];
                      const owned = ownedIds.includes(a.id);
                      const equipped = save.equippedAugerId === a.id;
                      return (
                        <div
                          key={a.id}
                          className="group p-2.5 sm:p-3 rounded-xl bg-slate-900/80 border border-sky-400/20 hover:border-sky-300/45 flex flex-col justify-between gap-3 transition-colors shadow-lg"
                        >
                          <div className="space-y-2">
                            <GearThumb kind="auger" id={a.id} name={a.name} color={a.color} accentColor={a.accentColor} />
                            <div>
                              <span className="font-semibold text-sm text-white truncate block">{a.name}</span>
                              <div className="text-[11px] font-mono-num text-sky-300 mt-0.5">
                                Бурение: {a.drillSec.toFixed(2)}с · Лунка: {Math.round(a.holeRadius * 200)} мм
                              </div>
                              <p className="text-xs text-slate-400 mt-1 leading-snug">{a.description}</p>
                            </div>
                          </div>
                          {owned ? (
                            <button
                              onClick={() => onEquipAuger(a.id)}
                              className={`py-1.5 text-xs font-semibold border-2 cursor-pointer rounded-lg ${
                                equipped
                                  ? 'bg-sky-700/60 border-sky-300 text-white'
                                  : 'bg-slate-800 hover:bg-slate-700 border-white/15 text-slate-100'
                              }`}
                            >
                              {equipped ? 'Выбран (активен)' : 'Взять бур'}
                            </button>
                          ) : (
                            <button
                              disabled={save.coins < a.price}
                              onClick={() => onBuyAuger(a.id)}
                              className="pixel-btn py-1.5 text-xs font-semibold bg-sky-500 hover:bg-sky-400 text-slate-950 border-sky-200 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed font-mono-num"
                            >
                              Купить · {a.price}
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ================= CODEX ================= */}
          {tab === 'codex' && (
            <div>
              <p className="text-xs text-[#b5a38e] mb-4">
                Открыто видов:{' '}
                <span className="font-mono-num text-[#f5d27a]">
                  {discoveredCount} / {FISH_SPECIES.length}
                </span>
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {FISH_SPECIES.map((sp) => {
                  const entry = save.codex[sp.id];
                  const meta = RARITY_META[sp.rarity];
                  const isSecret = sp.rarity === 'secret';
                  return (
                    <div
                      key={sp.id}
                      className={`p-3 rounded-xl border ${
                        isSecret
                          ? entry
                            ? 'bg-gradient-to-br from-rose-950/60 to-slate-900/90 border-rose-400/60 shadow-lg'
                            : 'bg-gradient-to-br from-slate-950 to-rose-950/35 border-rose-500/30'
                          : entry
                            ? 'bg-slate-900/80 border-white/15'
                            : 'bg-slate-950/60 border-white/5'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <PixelFishIcon species={sp} size={52} silhouette={!entry} />
                        <div className="min-w-0">
                          <div
                            className={`text-sm font-semibold truncate ${
                              entry ? 'text-white' : isSecret ? 'text-rose-300/85' : 'text-slate-500'
                            }`}
                          >
                            {entry ? sp.name : isSecret ? '??? Секретный гигант' : 'Неизвестный вид'}
                          </div>
                          <div
                            className="text-[11px] font-medium"
                            style={{ color: entry || isSecret ? meta.color : '#64748b' }}
                          >
                            {meta.label}
                            {isSecret && !entry ? ' · 400+ кг (моря)' : ''}
                          </div>
                        </div>
                      </div>
                      {entry ? (
                        <div className="mt-2 pt-2 border-t border-[#3b2f25] text-[11px] text-[#c7b8a3] space-y-0.5">
                          <p className="font-mono-num">
                            Рекорд: <span className="text-[#f5d27a]">{entry.bestWeightKg} кг</span> (
                            {entry.bestLengthCm} см) · Поймано: {entry.count}
                          </p>
                          <p className="text-[#a3917c] leading-snug">{sp.description}</p>
                        </div>
                      ) : (
                        <div className="mt-2 pt-2 border-t border-[#29211b] text-[11px] text-[#6e5e4f]">
                          Обитает в {sp.salinity.includes('salt') ? 'морских' : 'пресных'} водах (
                          {sp.minTemp}..{sp.maxTemp}°C)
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
