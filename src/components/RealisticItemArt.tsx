import earthwormsImg from '../assets/images/real_earthworms_1798107293583.jpg';
import sweetCornImg from '../assets/images/real_sweet_corn_1798107292711.jpg';
import wobblerImg from '../assets/images/real_wobbler_lure_1798107293245.jpg';
import rodReelImg from '../assets/images/real_fishing_rod_reel_1798107294424.jpg';
import rodBambooImg from '../assets/images/rod_bamboo_classic_1798107511182.jpg';
import rodCarbonImg from '../assets/images/rod_carbon_sport_1798107511514.jpg';
import rodCobaltImg from '../assets/images/rod_cobalt_sea_1798107511706.jpg';
import rodCrimsonImg from '../assets/images/rod_crimson_magma_1798107510895.jpg';
import rodGoldImg from '../assets/images/rod_gold_poseidon_1798107513626.jpg';
import rodArcticImg from '../assets/images/rod_arctic_titanium_1798107514007.jpg';
import campfireFishImg from '../assets/images/real_campfire_fish_1798107293493.jpg';
import fishingPetsImg from '../assets/images/real_fishing_pets_1798107294048.jpg';
import reelsGridImg from '../assets/images/shop_reels_grid_1798108227126.jpg';
import linesGridImg from '../assets/images/shop_lines_grid_1798108229126.jpg';
import luresGridImg from '../assets/images/shop_lures_grid_1798108229444.jpg';
import baitsSeaGridImg from '../assets/images/shop_baits_sea_grid_1798108231758.jpg';
import baitsMoreGridImg from '../assets/images/shop_baits_more_grid_1798108231847.jpg';
import axesBoatsGridImg from '../assets/images/shop_axes_boats_grid_1798108230826.jpg';

// Strict category-pure standalone rod photos ONLY (NO combined rod+reel image!)
const ALL_ROD_PHOTOS = [
  rodBambooImg,
  rodCarbonImg,
  rodCobaltImg,
  rodCrimsonImg,
  rodArcticImg,
  rodGoldImg,
];

type Quad = 'tl' | 'tr' | 'bl' | 'br';

// Aspect-ratio-safe SVG viewBoxes cropping out outer frame margins & inner grid dividers cleanly
const QUAD_VIEWBOX: Record<Quad, string> = {
  tl: '32 32 448 448',
  tr: '520 32 448 448',
  bl: '32 520 448 448',
  br: '520 520 448 448',
};

function GridPhoto({
  src,
  quad,
  alt,
  className = '',
}: {
  src: string;
  quad: Quad;
  alt: string;
  className?: string;
}) {
  return (
    <svg
      viewBox={QUAD_VIEWBOX[quad]}
      preserveAspectRatio="xMidYMid slice"
      role="img"
      aria-label={alt}
      className={`w-full h-full block transition-transform duration-300 group-hover:scale-105 ${className}`}
    >
      <image href={src} x="0" y="0" width="1000" height="1000" />
    </svg>
  );
}

function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function pickRodPhoto(id: string, name: string, seaGrade: boolean): string {
  const s = `${id} ${name}`.toLowerCase();
  if (/ocean_float|поплав/.test(s) && seaGrade) {
    const oceanFloatPool = [rodGoldImg, rodCobaltImg, rodArcticImg];
    return oceanFloatPool[hashString(id) % oceanFloatPool.length];
  }
  if (/bamboo|бамбук|классик|ореш|дерев|удочка|поплав/.test(s)) {
    return rodBambooImg;
  }
  if (/poseidon|посейдон|leviathan|левиафан|gold|золот|царь|император|apex|king|max|5000/.test(s)) {
    return rodGoldImg;
  }
  if (/arctic|арктик|север|баренц|фьорд|лед|ice|nord|viking|викинг|abyss|палтус|глуб|мариан/.test(s)) {
    return rodArcticImg;
  }
  if (/megalodon|мегалодон|kraken|кракен|магм|jerk|джерк|амазон|пирань|volcan|красн|акула|red|blood|хищ/.test(s)) {
    return rodCrimsonImg;
  }
  if (seaGrade || /sea|ocean|океан|мор|коралл|атолл|тунец|марлин|балт|сардин|пелаг|gt|salt|титан/.test(s)) {
    const seaPool = [rodCobaltImg, rodArcticImg, rodGoldImg, rodCrimsonImg];
    return seaPool[hashString(id) % seaPool.length];
  }
  if (/carbon|карбон|спорт|ультр|ul|emerald|щук|форел|судак|спин/.test(s)) {
    const sportPool = [rodCarbonImg, rodCrimsonImg, rodArcticImg, rodCobaltImg];
    return sportPool[hashString(id) % sportPool.length];
  }
  return ALL_ROD_PHOTOS[hashString(id) % ALL_ROD_PHOTOS.length];
}

function pickReelQuad(id: string, name: string): Quad {
  const s = `${id} ${name}`.toLowerCase();
  if (/ocean|океан|левиафан|атлант|кракен|марлин|посейдон|апекс|омега|кабо|50w|80w|130w|200w|300w|5000w|барабан|лебёдк|биг-гейм/.test(s)) {
    return 'br'; // Massive obsidian & 24k gold trolling drum reel
  }
  if (/sea|мор|баренц|балт|сахалин|риф|фьорд|каспий|пассат|муссон|тунец|циклон|вальк|нептун|акула|cobalt|blue|salt/.test(s)) {
    return 'bl'; // Cobalt-blue offshore saltwater spinning reel
  }
  if (/carbon|карбон|спорт|спин|ягуар|быстр|ультр|emerald|зеле|pro|titan|титан|магм/.test(s)) {
    return 'tr'; // Matte-black & emerald carbon high-speed reel
  }
  const quads: Quad[] = ['tl', 'tr', 'bl', 'br'];
  return quads[hashString(id) % 3]; // Bronze, emerald, cobalt for freshwater variety
}

function pickLineQuad(id: string, name: string): Quad {
  const s = `${id} ${name}`.toLowerCase();
  if (/ocean|океан|кевлар|титан|арматур|кракен|акула|посейдон|трос|800|1500|2600|3800|5000|steel|titan|armor/.test(s)) {
    return 'br'; // Black & titanium deep-sea armored braided cable
  }
  if (/fluoro|флюр|gold|золот|amber|янтар|лидер|leader|carp|карп/.test(s)) {
    return 'bl'; // Warm amber-gold fluorocarbon spool
  }
  if (/braid|плет|pe|шнур|дайнем|dynema|green|emerald|зел/.test(s)) {
    return 'tr'; // Vibrant emerald braided PE line spool
  }
  if (/nylon|нейлон|mono|моно|прозрач|crystal|basic|класс/.test(s)) {
    return 'tl'; // Crystal clear nylon monofilament spool
  }
  const quads: Quad[] = ['tl', 'tr', 'bl', 'br'];
  return quads[hashString(id) % quads.length];
}

type BaitPhoto =
  | { kind: 'single'; src: string; alt: string }
  | { kind: 'grid'; src: string; quad: Quad; alt: string };

function pickBaitPhoto(id: string, name: string): BaitPhoto {
  const s = `${id} ${name}`.toLowerCase();
  if (/fish_head|голов/.test(s)) {
    return { kind: 'grid', src: baitsSeaGridImg, quad: 'tl', alt: 'Голова рыбы' };
  }
  if (/squid|кальмар|octopus|осьминог/.test(s)) {
    return { kind: 'grid', src: baitsSeaGridImg, quad: 'bl', alt: 'Кальмар' };
  }
  if (/shrimp|кревет|лангуст|lobster/.test(s)) {
    return { kind: 'grid', src: baitsSeaGridImg, quad: 'tr', alt: 'Креветка' };
  }
  if (/sardine|сардин|mackerel|макрел|anchovy|анчоус|flying_fish|летуч|tuna_belly|тунц|живец|minnow|chum|привад/.test(s)) {
    return { kind: 'grid', src: baitsSeaGridImg, quad: 'br', alt: 'Морской живец' };
  }
  if (/mussel|миди|устриц|clam|ракуш/.test(s)) {
    return { kind: 'grid', src: baitsMoreGridImg, quad: 'tl', alt: 'Мидии' };
  }
  if (/crab|краб|рак/.test(s)) {
    return { kind: 'grid', src: baitsMoreGridImg, quad: 'tr', alt: 'Мясо краба' };
  }
  if (/boil|бойл|pellet|пеллет|cheese|сыр|dough|тест|bread|хлеб|манк|перлов/.test(s)) {
    return { kind: 'grid', src: baitsMoreGridImg, quad: 'bl', alt: 'Бойлы и пеллетс' };
  }
  if (/roe|икр|caviar|berry|ягод|малин|bloodworm|мотыл/.test(s)) {
    return { kind: 'grid', src: baitsMoreGridImg, quad: 'br', alt: 'Икра' };
  }
  if (/corn|кукур|pea|горох|oat|овсян|potato|картош|herb|мята|трав|seed|зерн|пшен/.test(s)) {
    return { kind: 'single', src: sweetCornImg, alt: 'Кукуруза' };
  }
  if (/worm|черв|maggot|опар|sandworm|пескожил|leech|пияв|cricket|сверч|beetle|жук|fly|мух/.test(s)) {
    return { kind: 'single', src: earthwormsImg, alt: 'Черви' };
  }
  // Hash remaining baits across all 10 photorealistic bait photos so adjacent items stand apart
  const pool: BaitPhoto[] = [
    { kind: 'single', src: earthwormsImg, alt: name },
    { kind: 'single', src: sweetCornImg, alt: name },
    { kind: 'grid', src: baitsSeaGridImg, quad: 'tl', alt: name },
    { kind: 'grid', src: baitsSeaGridImg, quad: 'tr', alt: name },
    { kind: 'grid', src: baitsSeaGridImg, quad: 'bl', alt: name },
    { kind: 'grid', src: baitsSeaGridImg, quad: 'br', alt: name },
    { kind: 'grid', src: baitsMoreGridImg, quad: 'tl', alt: name },
    { kind: 'grid', src: baitsMoreGridImg, quad: 'tr', alt: name },
    { kind: 'grid', src: baitsMoreGridImg, quad: 'bl', alt: name },
    { kind: 'grid', src: baitsMoreGridImg, quad: 'br', alt: name },
  ];
  return pool[hashString(id) % pool.length];
}

export const CAMP_MEDIA = {
  campfireFish: campfireFishImg,
  fishingPets: fishingPetsImg,
  earthworms: earthwormsImg,
  sweetCorn: sweetCornImg,
  wobbler: wobblerImg,
  rodReel: rodReelImg,
} as const;

type GearKind = 'bait' | 'wobbler' | 'spoon' | 'spinner' | 'rod' | 'reel' | 'line' | 'boat' | 'axe' | 'pickaxe' | 'auger';

interface GearThumbProps {
  kind: GearKind;
  id?: string;
  name?: string;
  color: string;
  accentColor?: string;
  seaGrade?: boolean;
  className?: string;
}

export function GearThumb({
  kind,
  id = '',
  name = '',
  color,
  accentColor = '#d9a84e',
  seaGrade = false,
  className = '',
}: GearThumbProps) {
  const isSecretLure = id === 'wobbler_secret_leviathan';
  const baseClass = `relative w-full h-24 sm:h-28 rounded-lg overflow-hidden border ${
    isSecretLure ? 'border-[#ff5ea8]/80 shadow-[0_0_16px_rgba(244,63,94,0.45)]' : 'border-white/10'
  } bg-slate-950/90 ${className}`;

  if (kind === 'bait') {
    const photo = pickBaitPhoto(id, name);
    return (
      <div className={baseClass}>
        {photo.kind === 'single' ? (
          <img
            src={photo.src}
            alt={name || photo.alt}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-center transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <GridPhoto src={photo.src} quad={photo.quad} alt={name || photo.alt} />
        )}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background: `linear-gradient(180deg, rgba(2,6,23,0.06) 0%, rgba(2,6,23,0.68) 100%), radial-gradient(circle at 85% 15%, ${color}38 0%, transparent 55%)`,
          }}
        />
        <span
          className="absolute top-1.5 right-1.5 w-3 h-3 rounded-full border border-white/40 shadow"
          style={{ backgroundColor: color }}
        />
      </div>
    );
  }

  if (kind === 'wobbler' || kind === 'spoon' || kind === 'spinner') {
    const useAltWobbler = kind === 'wobbler' && !isSecretLure && hashString(id) % 2 === 1;
    const quad: Quad = isSecretLure
      ? 'br'
      : kind === 'spoon'
        ? 'tl'
        : kind === 'spinner'
          ? 'tr'
          : 'bl';

    return (
      <div className={baseClass}>
        {useAltWobbler ? (
          <img
            src={wobblerImg}
            alt={name || 'Воблер'}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-center transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <GridPhoto src={luresGridImg} quad={quad} alt={name || 'Приманка'} />
        )}
        {!isSecretLure && (
          <div
            className="absolute inset-0 pointer-events-none mix-blend-color opacity-40"
            style={{ backgroundColor: color }}
          />
        )}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background: isSecretLure
              ? 'linear-gradient(180deg, rgba(244,63,94,0.12) 0%, rgba(2,6,23,0.62) 100%)'
              : 'linear-gradient(180deg, rgba(2,6,23,0.06) 0%, rgba(2,6,23,0.70) 100%)',
          }}
        />
        {isSecretLure ? (
          <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded text-[9px] font-bold bg-[#ff2f8b] text-white shadow">
            СЕКРЕТ
          </span>
        ) : (
          <span
            className="absolute top-1.5 right-1.5 w-3 h-3 rounded-full border border-white/40 shadow"
            style={{ backgroundColor: color }}
          />
        )}
      </div>
    );
  }

  if (kind === 'rod') {
    const src = pickRodPhoto(id, name, seaGrade);
    return (
      <div className={baseClass}>
        <img
          src={src}
          alt={name || 'Удилище'}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover object-center scale-[1.03] transition-transform duration-300 group-hover:scale-110"
        />
        <div
          className="absolute inset-0 pointer-events-none mix-blend-soft-light opacity-50"
          style={{ backgroundColor: color }}
        />
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background: seaGrade
              ? 'linear-gradient(180deg, rgba(6,78,115,0.08) 0%, rgba(2,6,23,0.72) 100%)'
              : 'linear-gradient(180deg, rgba(2,6,23,0.08) 0%, rgba(2,6,23,0.68) 100%)',
          }}
        />
        <div
          className="absolute bottom-0 left-0 right-0 h-1.5"
          style={{ background: `linear-gradient(90deg, ${color}, ${accentColor})` }}
        />
      </div>
    );
  }

  if (kind === 'reel') {
    const quad = pickReelQuad(id, name);
    return (
      <div className={baseClass}>
        <GridPhoto src={reelsGridImg} quad={quad} alt={name || 'Катушка'} />
        <div
          className="absolute inset-0 pointer-events-none mix-blend-soft-light opacity-35"
          style={{ backgroundColor: color }}
        />
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background: `linear-gradient(180deg, rgba(2,6,23,0.06) 0%, rgba(2,6,23,0.72) 100%)`,
          }}
        />
        <div
          className="absolute bottom-0 left-0 right-0 h-1.5"
          style={{ background: `linear-gradient(90deg, ${accentColor}, ${color})` }}
        />
      </div>
    );
  }

  if (kind === 'line') {
    const quad = pickLineQuad(id, name);
    return (
      <div className={baseClass}>
        <GridPhoto src={linesGridImg} quad={quad} alt={name || 'Леска'} />
        <div
          className="absolute inset-0 pointer-events-none mix-blend-soft-light opacity-40"
          style={{ backgroundColor: color }}
        />
        <div className="absolute inset-0 pointer-events-none bg-gradient-to-t from-slate-950/72 via-transparent to-slate-950/10" />
        <span
          className="absolute top-1.5 right-1.5 w-3 h-3 rounded-full border border-white/40 shadow"
          style={{ backgroundColor: color }}
        />
      </div>
    );
  }

  if (kind === 'axe') {
    const s = `${id} ${name}`.toLowerCase();
    const isLegendaryAxe = /legend|titan|gold|золот|титан|алмаз|diamond|obsidian|бог|левиафан|дракон|apex|max|5|6|7|8|9|10/.test(s);
    return (
      <div className={baseClass}>
        <GridPhoto
          src={axesBoatsGridImg}
          quad={isLegendaryAxe ? 'tr' : 'tl'}
          alt={name || 'Топор'}
        />
        <div
          className="absolute inset-0 pointer-events-none mix-blend-soft-light opacity-40"
          style={{ backgroundColor: color }}
        />
        <div className="absolute inset-0 pointer-events-none bg-gradient-to-t from-slate-950/70 via-transparent to-slate-950/10" />
        <div
          className="absolute bottom-0 left-0 right-0 h-1"
          style={{ background: `linear-gradient(90deg, ${accentColor}, ${color})` }}
        />
      </div>
    );
  }

  if (kind === 'pickaxe') {
    return (
      <div
        className={`${baseClass} flex items-center justify-center`}
        style={{
          background: 'radial-gradient(circle at 50% 35%, #2e2a3a 0%, #141219 72%, #08070a 100%)',
        }}
      >
        <svg viewBox="0 0 180 100" className="w-full h-full p-2 drop-shadow-[0_8px_12px_rgba(0,0,0,0.85)]">
          <defs>
            <linearGradient id={`pick_${id}`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor={accentColor} />
              <stop offset="50%" stopColor={color} />
              <stop offset="100%" stopColor={accentColor} />
            </linearGradient>
          </defs>
          {/* Handle */}
          <rect x="84" y="24" width="12" height="68" rx="4" transform="rotate(-14 90 56)" fill="#6e472c" stroke="#2c1a0f" strokeWidth="1.5" />
          {/* Curved giant pickaxe head */}
          <path
            d="M32 42 Q88 8 148 38 L138 48 Q88 26 42 50 Z"
            fill={`url(#pick_${id})`}
            stroke="#f8fafc"
            strokeWidth="1.2"
          />
          <rect x="78" y="20" width="22" height="18" rx="3" transform="rotate(-14 89 29)" fill="#334155" stroke={color} strokeWidth="1.5" />
        </svg>
        <div
          className="absolute bottom-0 left-0 right-0 h-1"
          style={{ background: `linear-gradient(90deg, ${accentColor}, ${color})` }}
        />
      </div>
    );
  }

  if (kind === 'auger') {
    return (
      <div
        className={`${baseClass} flex items-center justify-center`}
        style={{
          background: 'radial-gradient(circle at 50% 30%, #1e3a5f 0%, #091321 75%, #020617 100%)',
        }}
      >
        <svg viewBox="0 0 180 100" className="w-full h-full p-1.5 drop-shadow-[0_8px_12px_rgba(0,0,0,0.8)]">
          <defs>
            <linearGradient id={`aug_${id}`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#e2e8f0" />
              <stop offset="45%" stopColor={color} />
              <stop offset="100%" stopColor={accentColor} />
            </linearGradient>
          </defs>
          {/* Ice shavings */}
          <ellipse cx="90" cy="86" rx="46" ry="8" fill="#bae6fd" fillOpacity="0.28" />
          <ellipse cx="90" cy="86" rx="30" ry="4.5" fill="#0c4a6e" fillOpacity="0.7" />
          {/* Handle crossbar */}
          <rect x="46" y="13" width="88" height="9" rx="4" fill="#334155" stroke="#94a3b8" strokeWidth="1.2" />
          <rect x="38" y="10" width="22" height="15" rx="4" fill={accentColor} />
          <rect x="120" y="10" width="22" height="15" rx="4" fill={accentColor} />
          {/* Central steel shaft */}
          <rect x="85" y="20" width="10" height="66" rx="2" fill="#cbd5e1" />
          {/* Spiral auger blades */}
          <path
            d="M72 34 C90 29, 108 38, 108 42 C90 47, 72 44, 72 34 Z M70 49 C90 44, 110 53, 110 57 C90 62, 70 59, 70 49 Z M68 64 C90 59, 112 68, 112 72 C90 77, 68 74, 68 64 Z"
            fill={`url(#aug_${id})`}
            stroke="#f8fafc"
            strokeOpacity="0.45"
            strokeWidth="1"
          />
          {/* Cutting head */}
          <polygon points="72,82 90,93 108,82 90,78" fill="#e2e8f0" stroke="#38bdf8" strokeWidth="1.2" />
        </svg>
        <div
          className="absolute bottom-0 left-0 right-0 h-1"
          style={{ background: `linear-gradient(90deg, ${color}, ${accentColor})` }}
        />
      </div>
    );
  }

  // boat
  const s = `${id} ${name}`.toLowerCase();
  const isMotorBoat = /motor|мотор|катер|cruiser|яхт|лайнер|океан|экспед|скор|jet|shark|marlin|poseidon|левиафан|titan/.test(s);
  return (
    <div className={baseClass}>
      <GridPhoto
        src={axesBoatsGridImg}
        quad={isMotorBoat ? 'br' : 'bl'}
        alt={name || 'Лодка'}
      />
      <div
        className="absolute inset-0 pointer-events-none mix-blend-soft-light opacity-35"
        style={{ backgroundColor: color }}
      />
      <div className="absolute inset-0 pointer-events-none bg-gradient-to-t from-slate-950/72 via-transparent to-slate-950/10" />
      <div
        className="absolute bottom-0 left-0 right-0 h-1"
        style={{ background: `linear-gradient(90deg, ${color}, ${accentColor})` }}
      />
    </div>
  );
}

export function PetPortrait({ petId }: { petId: string }) {
  // Dog sits on left, tabby cat in center, river otter on right in real_fishing_pets
  const pos =
    petId === 'pet_dog'
      ? 'object-[27%_40%] scale-[1.95]'
      : petId === 'pet_cat'
        ? 'object-[50%_58%] scale-[2.4]'
        : 'object-[73%_56%] scale-[2.1]';

  return (
    <div className="relative w-full h-36 rounded-xl overflow-hidden border border-white/15 bg-slate-950">
      <img
        src={fishingPetsImg}
        alt={petId === 'pet_dog' ? 'Пёс' : petId === 'pet_cat' ? 'Кот' : 'Выдра'}
        referrerPolicy="no-referrer"
        className={`w-full h-full object-cover transition-transform duration-300 ${pos}`}
      />
      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-transparent to-transparent pointer-events-none" />
    </div>
  );
}
