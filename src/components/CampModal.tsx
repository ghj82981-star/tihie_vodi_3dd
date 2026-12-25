import { useEffect, useState } from 'react';
import { Flame, PawPrint, Sprout, Trophy, X, Check } from 'lucide-react';
import { WATER_BY_ID, WATERS } from '../game/atlasData';
import { CROPS, CROP_BY_ID, PETS, TROPHY_TIERS } from '../game/campData';
import { FISH_BY_ID } from '../game/catalogData';
import { CaughtFish, SaveData } from '../game/types';
import { CAMP_MEDIA, PetPortrait } from './RealisticItemArt';

type CampTab = 'farm' | 'campfire' | 'pets' | 'records';

interface Props {
  save: SaveData;
  onClose: () => void;
  onPlantCrop: (plotIndex: number, cropId: string) => void;
  onHarvestCrop: (plotIndex: number) => void;
  onCookFish: (fishUid: string) => void;
  onAdoptPet: (petId: string) => void;
  onEquipPet: (petId: string | null) => void;
  onClaimTrophy: (waterId: string, tierId: 'bronze' | 'silver' | 'gold') => void;
}

export function CampModal({
  save,
  onClose,
  onPlantCrop,
  onHarvestCrop,
  onCookFish,
  onAdoptPet,
  onEquipPet,
  onClaimTrophy,
}: Props) {
  const [tab, setTab] = useState<CampTab>('farm');
  const [selectedCropId, setSelectedCropId] = useState<string>(CROPS[0].id);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(id);
  }, []);

  const plots = save.farmPlots || Array.from({ length: 6 }, (_, index) => ({ index, cropId: null, plantedAt: 0, readyAt: 0 }));
  const ownedPets = save.ownedPetIds || [];
  const claimedTrophies = save.claimedTrophies || [];

  const totalCaught = Object.values(save.waterCatches || {}).reduce((a, b) => a + b, 0);
  const codexEntries = Object.entries(save.codex || {})
    .map(([id, rec]) => ({ id, fish: FISH_BY_ID[id], ...rec }))
    .filter((e) => e.fish)
    .sort((a, b) => b.bestWeightKg - a.bestWeightKg)
    .slice(0, 12);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-2 sm:p-4">
      <div className="w-full max-w-4xl max-h-[90vh] flex flex-col rounded-2xl bg-slate-950/92 border border-white/15 shadow-2xl overflow-hidden text-slate-100">
        {/* Header */}
        <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-white/10 bg-slate-900/70">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-8 h-8 rounded-xl bg-amber-500/20 border border-amber-400/35 flex items-center justify-center shrink-0">
              <Flame className="w-4 h-4 text-amber-300" />
            </span>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-semibold text-white truncate">Грядка и угодья</h2>
              <p className="text-[11px] text-slate-400 truncate">Огород, костёр, питомцы и кубки по водоёмам</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-xl bg-white/5 hover:bg-white/15 border border-white/10 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4 text-slate-300" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex items-center gap-1.5 px-3 sm:px-4 py-2 border-b border-white/10 bg-slate-900/40 overflow-x-auto">
          {(
            [
              { id: 'farm', label: 'Огород', icon: Sprout },
              { id: 'campfire', label: `Костёр (${save.keepnet.length})`, icon: Flame },
              { id: 'pets', label: `Питомцы (${ownedPets.length}/${PETS.length})`, icon: PawPrint },
              { id: 'records', label: `Рекорды (${totalCaught})`, icon: Trophy },
            ] as const
          ).map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap cursor-pointer transition-all border ${
                tab === id
                  ? 'bg-amber-500/20 text-amber-200 border-amber-400/45 shadow-sm'
                  : 'bg-white/5 text-slate-300 border-white/10 hover:bg-white/10'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {label}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-4">
          {tab === 'farm' && (
            <>
              <div className="space-y-2">
                <div className="text-xs font-medium text-slate-300">Выберите культуру для посадки:</div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {CROPS.map((c) => {
                    const active = selectedCropId === c.id;
                    const cropImg =
                      c.id === 'crop_corn'
                        ? CAMP_MEDIA.sweetCorn
                        : c.id === 'crop_worms' || c.id === 'crop_maggot'
                          ? CAMP_MEDIA.earthworms
                          : null;
                    return (
                      <button
                        key={c.id}
                        onClick={() => setSelectedCropId(c.id)}
                        className={`text-left p-2 rounded-xl border cursor-pointer transition-all overflow-hidden ${
                          active
                            ? 'bg-emerald-500/18 border-emerald-400/55 text-white shadow-lg'
                            : 'bg-slate-900/75 border-white/10 text-slate-300 hover:bg-slate-800/80'
                        }`}
                      >
                        <div className="relative w-full h-16 rounded-lg overflow-hidden mb-2 border border-white/10 bg-slate-950">
                          {cropImg ? (
                            <img
                              src={cropImg}
                              alt={c.name}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div
                              className="w-full h-full flex items-center justify-center"
                              style={{
                                background: `radial-gradient(circle at 35% 30%, ${c.color}99 0%, #0f172a 85%)`,
                              }}
                            >
                              <Sprout className="w-7 h-7 text-white/85 drop-shadow" />
                            </div>
                          )}
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold truncate">{c.name}</span>
                        </div>
                        <div className="text-[10px] text-slate-400 mt-0.5 line-clamp-2">{c.desc}</div>
                        <div className="text-[10px] text-amber-300/90 mt-1 font-mono-num">
                          Рост: {c.growSec} с · Семена: {c.seedCost} м.
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {plots.map((plot) => {
                  const crop = plot.cropId ? CROP_BY_ID[plot.cropId] : null;
                  const totalMs = crop ? Math.max(1000, plot.readyAt - plot.plantedAt) : 1;
                  const remMs = crop ? Math.max(0, plot.readyAt - now) : 0;
                  const pct = crop ? Math.min(100, Math.round(((totalMs - remMs) / totalMs) * 100)) : 0;
                  const ready = Boolean(crop && remMs <= 0);
                  return (
                    <div
                      key={plot.index}
                      className="p-3 rounded-xl bg-slate-900/80 border border-white/10 flex flex-col justify-between gap-2.5"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-medium text-slate-400">Грядка #{plot.index + 1}</span>
                        {crop && (
                          <span className="text-[10px] font-mono-num text-emerald-300">
                            {ready ? 'Готово!' : `${Math.ceil(remMs / 1000)} с`}
                          </span>
                        )}
                      </div>
                      {crop ? (
                        <>
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="w-3.5 h-3.5 rounded-full shrink-0" style={{ backgroundColor: crop.color }} />
                              <span className="text-xs font-semibold text-white truncate">{crop.name}</span>
                            </div>
                            <div className="h-2 rounded-full bg-slate-800 mt-2 overflow-hidden">
                              <div
                                className={`h-full transition-all ${ready ? 'bg-emerald-400' : 'bg-amber-400'}`}
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>
                          <button
                            disabled={!ready}
                            onClick={() => onHarvestCrop(plot.index)}
                            className={`w-full py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                              ready
                                ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                                : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                            }`}
                          >
                            {ready ? 'Собрать урожай' : 'Созревает...'}
                          </button>
                        </>
                      ) : (
                        <>
                          <div className="text-[11px] text-slate-400 py-2">Пустая плодородная грядка</div>
                          <button
                            onClick={() => onPlantCrop(plot.index, selectedCropId)}
                            className="w-full py-1.5 rounded-lg text-xs font-semibold bg-amber-500/85 hover:bg-amber-400 text-slate-950 cursor-pointer"
                          >
                            Посадить
                          </button>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {tab === 'campfire' && (
            <div className="space-y-3">
              <div className="relative w-full h-36 sm:h-44 rounded-2xl overflow-hidden border border-amber-400/30 shadow-xl">
                <img
                  src={CAMP_MEDIA.campfireFish}
                  alt="Костёр у озера — готовка рыбы"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/35 to-transparent flex flex-col justify-end p-3.5 sm:p-4">
                  <div className="text-sm sm:text-base font-semibold text-white">Готовка на углях</div>
                  <div className="text-[11px] sm:text-xs text-amber-100/90">
                    Пожарьте свежий улов из садка на решётке — восстанавливает сытость, бодрость и радость!
                  </div>
                </div>
              </div>
              {save.keepnet.length === 0 ? (
                <div className="text-center py-10 text-sm text-slate-400">
                  В садке пока пусто. Поймайте рыбу, чтобы приготовить её на костре.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {save.keepnet.slice(0, 30).map((f: CaughtFish) => {
                    const sp = FISH_BY_ID[f.speciesId];
                    const hGain = Math.min(85, Math.round(24 + f.weightKg * 5));
                    const eGain = Math.min(60, Math.round(16 + f.weightKg * 3));
                    const jGain = Math.min(40, Math.round(12 + f.weightKg * 2));
                    return (
                      <div
                        key={f.uid}
                        className="p-3 rounded-xl bg-slate-900/80 border border-white/10 flex flex-col justify-between gap-2"
                      >
                        <div>
                          <div className="text-xs font-semibold text-white truncate">{sp?.name || f.speciesId}</div>
                          <div className="text-[11px] font-mono-num text-slate-400 mt-0.5">
                            {f.weightKg.toFixed(2)} кг · +{hGain} сыт. · +{eGain} бодр. · +{jGain} рад.
                          </div>
                        </div>
                        <button
                          onClick={() => onCookFish(f.uid)}
                          className="w-full py-1.5 rounded-lg text-xs font-semibold bg-orange-500/85 hover:bg-orange-400 text-slate-950 cursor-pointer flex items-center justify-center gap-1.5"
                        >
                          <Flame className="w-3.5 h-3.5" />
                          Пожарить на костре
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {tab === 'pets' && (
            <div className="space-y-3">
              <div className="relative w-full h-36 sm:h-44 rounded-2xl overflow-hidden border border-emerald-400/25 shadow-xl">
                <img
                  src={CAMP_MEDIA.fishingPets}
                  alt="Питомцы на пирсе"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover object-center"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/25 to-transparent flex flex-col justify-end p-3.5 sm:p-4">
                  <div className="text-sm sm:text-base font-semibold text-white">Верные помощники</div>
                  <div className="text-[11px] sm:text-xs text-emerald-100/90">
                    Пёс защищает от ночного зверя, кот поднимает радость, а выдра ускоряет клёв на +18%.
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {PETS.map((pet) => {
                  const owned = ownedPets.includes(pet.id);
                  const active = save.activePetId === pet.id;
                  return (
                    <div
                      key={pet.id}
                      className={`p-3 rounded-2xl border flex flex-col justify-between gap-3 ${
                        active
                          ? 'bg-emerald-500/12 border-emerald-400/45 shadow-lg'
                          : 'bg-slate-900/80 border-white/10'
                      }`}
                    >
                      <div className="space-y-2.5">
                        <div className="relative">
                          <PetPortrait petId={pet.id} />
                          {active && (
                            <span className="absolute top-2 right-2 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/90 text-slate-950 flex items-center gap-1 shadow">
                              <Check className="w-3 h-3" /> Рядом
                            </span>
                          )}
                        </div>
                        <div>
                          <h3 className="text-sm font-semibold text-white">{pet.name}</h3>
                          <div className="text-[11px] text-amber-300/90 mt-0.5">{pet.kind}</div>
                          <p className="text-xs text-slate-300 mt-1.5 leading-snug">{pet.desc}</p>
                          <div className="mt-2 px-2.5 py-1.5 rounded-lg bg-white/5 border border-white/10 text-[11px] text-cyan-200 font-medium">
                            {pet.bonusLabel}
                          </div>
                        </div>
                      </div>
                      {owned ? (
                        <button
                          onClick={() => onEquipPet(active ? null : pet.id)}
                          className={`w-full py-2 rounded-xl text-xs font-semibold cursor-pointer ${
                            active
                              ? 'bg-slate-800 hover:bg-slate-700 text-slate-200'
                              : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                          }`}
                        >
                          {active ? 'Оставить в лагере' : 'Взять с собой'}
                        </button>
                      ) : (
                        <button
                          onClick={() => onAdoptPet(pet.id)}
                          className="w-full py-2 rounded-xl text-xs font-semibold bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer"
                        >
                          Приютить · {pet.price} м.
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'records' && (
            <div className="space-y-4">
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-400 mb-2">
                  Турнирные кубки по водоёмам
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {WATERS.slice(0, 14).map((w) => {
                    const count = save.waterCatches?.[w.id] || 0;
                    const waterObj = WATER_BY_ID[w.id] || w;
                    return (
                      <div
                        key={w.id}
                        className="p-3 rounded-xl bg-slate-900/80 border border-white/10 space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-white truncate">{waterObj.name}</span>
                          <span className="text-[11px] font-mono-num text-cyan-300 shrink-0">{count} шт</span>
                        </div>
                        <div className="grid grid-cols-3 gap-1.5">
                          {TROPHY_TIERS.map((tier) => {
                            const key = `${w.id}:${tier.id}`;
                            const claimed = claimedTrophies.includes(key);
                            const canClaim = count >= tier.target && !claimed;
                            return (
                              <button
                                key={tier.id}
                                disabled={!canClaim}
                                onClick={() => onClaimTrophy(w.id, tier.id)}
                                className={`px-1.5 py-1.5 rounded-lg text-[10px] font-medium border flex flex-col items-center gap-0.5 ${
                                  claimed
                                    ? 'bg-emerald-500/15 border-emerald-400/35 text-emerald-300 cursor-default'
                                    : canClaim
                                      ? 'bg-amber-500/25 border-amber-400/60 text-amber-200 hover:bg-amber-500/35 cursor-pointer'
                                      : 'bg-slate-800/70 border-white/5 text-slate-500 cursor-not-allowed'
                                }`}
                              >
                                <Trophy className="w-3 h-3" style={{ color: claimed || canClaim ? tier.color : '#64748b' }} />
                                <span className="font-mono-num">{claimed ? 'Взят' : `${count}/${tier.target}`}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {codexEntries.length > 0 && (
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-400 mb-2">
                    Личные рекорды (топ-12)
                  </h3>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {codexEntries.map((e) => (
                      <div key={e.id} className="p-2.5 rounded-xl bg-slate-900/70 border border-white/10">
                        <div className="text-xs font-semibold text-white truncate">{e.fish.name}</div>
                        <div className="text-[11px] font-mono-num text-amber-300 mt-0.5">
                          Рекорд: {e.bestWeightKg.toFixed(2)} кг
                        </div>
                        <div className="text-[10px] text-slate-400 font-mono-num">Поймано: {e.count}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
