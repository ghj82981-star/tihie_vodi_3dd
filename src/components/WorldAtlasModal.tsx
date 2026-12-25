import { useMemo, useState } from 'react';
import { Compass, Lock, MapPin, Search, X } from 'lucide-react';
import { COUNTRIES, WATER_TYPE_LABELS, WATERS, WATERS_BY_COUNTRY } from '../game/atlasData';
import { FISH_BY_ID, RARITY_META } from '../game/catalogData';
import { SaveData, WaterBody, WaterLayout, WaterType } from '../game/types';

const LAYOUT_LABELS: Record<WaterLayout, string> = {
  south_pier: 'южный пирс',
  north_pier: 'северный берег',
  west_bank: 'западный берег',
  east_bank: 'восточный берег',
  island_cove: 'остров в бухте',
  peninsula: 'полуостров',
  twin_coves: 'две бухты',
  delta_bridge: 'мост в дельте',
};

interface Props {
  save: SaveData;
  onClose: () => void;
  onTravel: (water: WaterBody, unlockCost: number) => void;
}

export function WorldAtlasModal({ save, onClose, onTravel }: Props) {
  const [selectedCountryId, setSelectedCountryId] = useState<string>(
    COUNTRIES.some((c) => c.id === save.currentWaterId.split('_')[0])
      ? save.currentWaterId.split('_')[0]
      : COUNTRIES[0].id,
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [onlyUnlocked, setOnlyUnlocked] = useState(false);
  const [typeFilter, setTypeFilter] = useState<'all' | WaterType>('all');

  const activeCountry =
    COUNTRIES.find((c) => c.id === selectedCountryId) || COUNTRIES[0];
  const countryWaters = WATERS_BY_COUNTRY[activeCountry.id] || [];

  const availableTypes = useMemo(() => {
    const set = new Set<WaterType>();
    for (const w of countryWaters) set.add(w.type);
    return Array.from(set);
  }, [countryWaters]);

  const filteredWaters = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return countryWaters.filter((w) => {
      if (onlyUnlocked && !save.unlockedWaterIds.includes(w.id)) return false;
      if (typeFilter !== 'all' && w.type !== typeFilter) return false;
      if (q) {
        const hay = `${w.name} ${w.city} ${w.regionNote} ${WATER_TYPE_LABELS[w.type]}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [countryWaters, onlyUnlocked, typeFilter, searchQuery, save.unlockedWaterIds]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-3 sm:p-6">
      <div className="pixel-panel w-full max-w-5xl max-h-[88vh] flex flex-col overflow-hidden text-[#f2ead8]">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 border-b-2 border-[#473729] px-4 py-3 sm:px-5 bg-[#29211b]">
          <div className="min-w-0">
            <h2 className="font-pixel text-xl sm:text-2xl tracking-wide text-[#f5d27a] leading-tight">
              Карта водоёмов
            </h2>
            <p className="text-xs text-[#b5a38e] mt-0.5">
              Открыто: {save.unlockedCountryIds.length}/{COUNTRIES.length} стран ·{' '}
              {save.unlockedWaterIds.length}/{WATERS.length} водоёмов · Монеты:{' '}
              <span className="font-mono-num text-[#f5d27a]">{save.coins}</span>
            </p>
          </div>
          <button
            onClick={onClose}
            className="pixel-btn p-2 bg-[#382d25] hover:bg-[#4a3b30] text-[#f2ead8] cursor-pointer shrink-0"
            aria-label="Закрыть карту"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Two-column body */}
        <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-[260px_1fr] overflow-hidden">
          <div className="border-b-2 md:border-b-0 md:border-r-2 border-[#473729] overflow-y-auto pixel-scroll bg-[#171310]">
            {COUNTRIES.map((c) => {
              const isUnlocked = save.unlockedCountryIds.includes(c.id);
              const isActive = activeCountry.id === c.id;
              const list = WATERS_BY_COUNTRY[c.id] || [];
              const visitedCount = list.filter((w) => save.visitedWaterIds.includes(w.id)).length;
              const minEntryCost = list.length > 0 ? Math.min(...list.map((w) => w.unlockCost)) : c.travelCost;

              return (
                <button
                  key={c.id}
                  onClick={() => {
                    setSelectedCountryId(c.id);
                    setTypeFilter('all');
                  }}
                  className={`w-full text-left px-4 py-3.5 flex items-center gap-3 border-b border-[#29211b] cursor-pointer transition-colors ${
                    isActive ? 'bg-[#332920] text-[#fff6e0]' : 'hover:bg-[#241c17] text-[#cfc3b2]'
                  }`}
                >
                  <div
                    className="w-9 h-9 shrink-0 flex items-center justify-center font-mono-num text-xs font-bold border-2 border-black/40"
                    style={{
                      background: `linear-gradient(135deg, ${c.palette.grass} 0%, ${c.palette.waterTop} 100%)`,
                    }}
                  >
                    <span className="drop-shadow-[0_1px_1px_rgba(0,0,0,0.95)] text-white">
                      {c.code}
                    </span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold truncate">{c.name}</span>
                      {!isUnlocked && <Lock className="w-3.5 h-3.5 text-[#9c8b78] shrink-0" />}
                    </div>
                    <div className="text-[11px] text-[#9c8b78] mt-0.5 font-mono-num">
                      {visitedCount}/{list.length} водоёмов
                      {!isUnlocked ? ` · от ${minEntryCost.toLocaleString('ru-RU')}` : ''}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="overflow-y-auto pixel-scroll p-4 sm:p-5 bg-[#1f1915]">
            <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b-2 border-[#3b2f25]">
              <div>
                <h3 className="font-pixel text-xl text-white">{activeCountry.name}</h3>
                <p className="text-sm text-[#cfc3b2] mt-1 max-w-xl">{activeCountry.flavor}</p>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                {[
                  activeCountry.palette.grass,
                  activeCountry.palette.sand,
                  activeCountry.palette.waterTop,
                  activeCountry.palette.treeLeaf,
                ].map((swatch, idx) => (
                  <div
                    key={idx}
                    className="w-5 h-5 border-2 border-black/40"
                    style={{ backgroundColor: swatch }}
                  />
                ))}
              </div>
            </div>

            {/* Compact search & filter bar for 100 waters */}
            <div className="flex flex-wrap items-center gap-2 mt-4">
              <div className="relative flex-1 min-w-[180px] max-w-xs">
                <Search className="w-3.5 h-3.5 text-[#9c8b78] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Поиск водоёма или города..."
                  className="w-full pl-8 pr-3 py-1.5 text-xs bg-[#171310] border-2 border-[#423428] focus:border-[#d99d43] outline-none text-[#f2ead8] placeholder:text-[#786858]"
                />
              </div>
              <button
                onClick={() => setOnlyUnlocked((v) => !v)}
                className={`px-2.5 py-1.5 text-xs border-2 cursor-pointer whitespace-nowrap ${
                  onlyUnlocked
                    ? 'bg-[#365c3e] text-[#e6ffeb] border-[#78bd86]'
                    : 'bg-[#171310] text-[#cfc3b2] border-[#423428] hover:bg-[#241c17]'
                }`}
              >
                Открытые
              </button>
              <button
                onClick={() => setTypeFilter('all')}
                className={`px-2.5 py-1.5 text-xs border-2 cursor-pointer whitespace-nowrap ${
                  typeFilter === 'all'
                    ? 'bg-[#d99d43] text-[#1c140a] border-[#fae099] font-semibold'
                    : 'bg-[#171310] text-[#cfc3b2] border-[#423428] hover:bg-[#241c17]'
                }`}
              >
                Все ({countryWaters.length})
              </button>
              {availableTypes.map((wt) => (
                <button
                  key={wt}
                  onClick={() => setTypeFilter(wt)}
                  className={`px-2.5 py-1.5 text-xs border-2 cursor-pointer whitespace-nowrap ${
                    typeFilter === wt
                      ? 'bg-[#d99d43] text-[#1c140a] border-[#fae099] font-semibold'
                      : 'bg-[#171310] text-[#cfc3b2] border-[#423428] hover:bg-[#241c17]'
                  }`}
                >
                  {WATER_TYPE_LABELS[wt]}
                </button>
              ))}
            </div>

            {filteredWaters.length === 0 ? (
              <div className="mt-4 p-8 text-center text-sm text-[#9c8b78] border-2 border-dashed border-[#423428]">
                По этому фильтру водоёмов не найдено.
              </div>
            ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5 mt-4">
              {filteredWaters.map((w) => {
                const countryUnlocked = save.unlockedCountryIds.includes(w.countryId);
                const waterUnlocked = save.unlockedWaterIds.includes(w.id);
                const isCurrent = save.currentWaterId === w.id;
                const catches = save.waterCatches[w.id] || 0;
                const totalCost =
                  (countryUnlocked ? 0 : activeCountry.travelCost) +
                  (waterUnlocked ? 0 : w.unlockCost);
                const canAfford = save.coins >= totalCost;
                const priceColor =
                  w.priceMult >= 1.8
                    ? '#f7c548'
                    : w.priceMult >= 1.25
                      ? '#78d49a'
                      : '#d6c9b8';

                return (
                  <div
                    key={w.id}
                    className={`p-4 border-2 flex flex-col justify-between gap-3 ${
                      isCurrent
                        ? 'bg-[#332920] border-[#d99d43]'
                        : 'bg-[#171310] border-[#423428]'
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h4 className="font-semibold text-sm text-[#f5efe2] leading-snug">
                          {w.name}
                        </h4>
                        <span className="text-[11px] text-[#ad9b86] whitespace-nowrap shrink-0">
                          {WATER_TYPE_LABELS[w.type]}
                        </span>
                      </div>
                      <div className="text-[11px] text-[#e6c47a] mt-0.5 flex flex-wrap items-center gap-x-1.5">
                        <MapPin className="w-3 h-3 shrink-0" />
                        <span>{w.city}</span>
                        <span className="text-[#6e5d4d]">·</span>
                        <span className="text-[#b8a590]">{w.regionNote}</span>
                        <span className="text-[#6e5d4d]">·</span>
                        <span className="text-[#8fb4cf]">{LAYOUT_LABELS[w.layout]}</span>
                      </div>
                      <p className="text-xs text-[#9c8b78] mt-1 leading-relaxed">
                        {w.description}
                      </p>
                      <div className="text-[11px] text-[#c7b8a3] mt-2 font-mono-num flex flex-wrap gap-x-2.5 gap-y-1">
                        <span>{w.depthMeters} м</span>
                        <span>{w.tempC}°C</span>
                        <span>
                          {w.salinity === 'fresh'
                            ? 'пресная'
                            : w.salinity === 'salt'
                              ? 'морская'
                              : 'солоноватая'}
                        </span>
                        <span style={{ color: priceColor }}>
                          цена рыбы ×{w.priceMult.toFixed(2)}
                        </span>
                        <span>улов: {catches}</span>
                      </div>

                      {/* Unique fish preview */}
                      <div className="mt-2.5 pt-2 border-t border-[#2c231c]">
                        <div className="text-[10px] text-[#8e7d6b] mb-1">
                          Местная рыба ({w.fishIds.length} видов):
                        </div>
                        <div className="text-[11px] leading-snug text-[#d6c9b8]">
                          {w.fishIds.map((fid, i) => {
                            const sp = FISH_BY_ID[fid];
                            if (!sp) return null;
                            const known = Boolean(save.codex[fid]);
                            const color = known ? RARITY_META[sp.rarity].color : '#6e5e4f';
                            return (
                              <span key={fid}>
                                <span style={{ color }}>
                                  {known ? sp.name : 'Неизвестная рыба'}
                                </span>
                                {i < w.fishIds.length - 1 ? ', ' : ''}
                              </span>
                            );
                          })}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#332920]">
                      <span className="text-[11px] text-[#a3917c]">
                        Сложность {'★'.repeat(w.difficulty)}
                        {'☆'.repeat(5 - w.difficulty)}
                      </span>
                      {isCurrent ? (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-[#f5d27a]">
                          <MapPin className="w-3.5 h-3.5" /> Вы здесь
                        </span>
                      ) : (
                        <button
                          onClick={() => onTravel(w, totalCost)}
                          disabled={totalCost > 0 && !canAfford}
                          className={`pixel-btn px-3 py-1.5 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap disabled:opacity-45 disabled:cursor-not-allowed ${
                            totalCost === 0
                              ? 'bg-[#3d7349] hover:bg-[#488756] text-white border-[#8ad198]'
                              : 'bg-[#c98f38] hover:bg-[#de9f40] text-[#1c140a] border-[#f5d27a]'
                          }`}
                        >
                          <Compass className="w-3.5 h-3.5" />
                          {totalCost === 0 ? 'Отправиться' : `Открыть · ${totalCost.toLocaleString('ru-RU')}`}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
