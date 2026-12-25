import { FishSpecies } from '../game/types';

export function PixelFishIcon({
  species,
  size = 48,
  silhouette = false,
  className = '',
}: {
  species: FishSpecies;
  size?: number;
  silhouette?: boolean;
  className?: string;
}) {
  const main = silhouette ? '#2d2620' : species.primaryColor;
  const dark = silhouette ? '#211c17' : species.secondaryColor;
  const belly = silhouette ? '#2d2620' : species.bellyColor;
  const fin = silhouette ? '#211c17' : species.finColor;
  const eye = silhouette ? '#42382f' : '#14110f';
  const outline = silhouette ? '#171310' : '#1a1410';

  const bodyPath = (() => {
    switch (species.shape) {
      case 'round':
        return { x: 8, y: 5, w: 14, h: 10, tail: 'M2,4 L8,10 L2,16 Z' };
      case 'pike':
        return { x: 6, y: 7, w: 18, h: 6, tail: 'M1,5 L6,10 L1,15 Z' };
      case 'flat':
        return { x: 7, y: 4, w: 15, h: 12, tail: 'M2,7 L7,10 L2,13 Z' };
      case 'eel':
        return { x: 5, y: 8, w: 19, h: 5, tail: 'M1,8 L5,10 L1,12 Z' };
      case 'carp':
        return { x: 7, y: 5, w: 16, h: 10, tail: 'M1,4 L7,10 L1,16 Z' };
      case 'shark':
        return { x: 6, y: 6, w: 18, h: 8, tail: 'M1,3 L6,10 L2,16 Z' };
      default:
        return { x: 7, y: 6, w: 16, h: 8, tail: 'M2,5 L7,10 L2,15 Z' };
    }
  })();

  return (
    <svg
      width={size}
      height={Math.round(size * 0.72)}
      viewBox="0 0 28 20"
      className={className}
      style={{ shapeRendering: 'crispEdges' }}
      aria-label={silhouette ? 'Неизвестная рыба' : species.name}
    >
      {/* Crisp dark outline */}
      <path d={bodyPath.tail} fill={outline} stroke={outline} strokeWidth="1.2" />
      <rect x={bodyPath.x - 1} y={bodyPath.y - 1} width={bodyPath.w + 2} height={bodyPath.h + 2} fill={outline} />
      {/* Tail & fins */}
      <path d={bodyPath.tail} fill={fin} />
      <rect x={bodyPath.x + 3} y={bodyPath.y - 3} width={Math.max(4, bodyPath.w - 8)} height={2} fill={fin} />
      <rect x={bodyPath.x + 3} y={bodyPath.y + bodyPath.h + 1} width={4} height={2} fill={fin} />
      {/* Body */}
      <rect x={bodyPath.x} y={bodyPath.y} width={bodyPath.w} height={bodyPath.h} fill={main} />
      <rect x={bodyPath.x + 1} y={bodyPath.y} width={bodyPath.w - 2} height={Math.max(2, Math.floor(bodyPath.h * 0.38))} fill={dark} />
      <rect
        x={bodyPath.x + 1}
        y={bodyPath.y + bodyPath.h - Math.max(2, Math.floor(bodyPath.h * 0.3))}
        width={bodyPath.w - 3}
        height={Math.max(2, Math.floor(bodyPath.h * 0.3))}
        fill={belly}
      />
      {/* Eye */}
      <rect x={bodyPath.x + bodyPath.w - 4} y={bodyPath.y + 2} width={2} height={2} fill={eye} />
      {!silhouette && <rect x={bodyPath.x + bodyPath.w - 3} y={bodyPath.y + 2} width={1} height={1} fill="#fff" />}
    </svg>
  );
}
