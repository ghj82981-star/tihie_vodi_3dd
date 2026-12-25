import { useEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronUp, Radar } from 'lucide-react';
import { QuietWatersEngine } from '../game/engine';
import { GroundTile } from '../game/types';

interface Props {
  engineRef: React.RefObject<QuietWatersEngine | null>;
  insideHouse: boolean;
}

export function SonarMinimap({ engineRef, insideHouse }: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [collapsed, setCollapsed] = useState(false);
  const [depthLabel, setDepthLabel] = useState('0.0 м');

  useEffect(() => {
    if (collapsed || insideHouse) return;
    const id = window.setInterval(() => {
      const snap = engineRef.current?.getSonarSnapshot();
      const canvas = canvasRef.current;
      if (!snap || !canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const size = canvas.width;
      const half = size / 2;
      const viewRadiusTiles = snap.waterType === 'sea' ? 42 : 28;
      const scale = half / viewRadiusTiles;

      setDepthLabel(`${snap.depthM.toFixed(1)} м`);

      ctx.clearRect(0, 0, size, size);
      // Dark glass background
      ctx.fillStyle = '#07131e';
      ctx.fillRect(0, 0, size, size);

      // Clip to radar circle
      ctx.save();
      ctx.beginPath();
      ctx.arc(half, half, half - 2, 0, Math.PI * 2);
      ctx.clip();

      // Draw coarse sampled terrain/water depth tiles around player
      const step = snap.waterType === 'sea' ? 2 : 1;
      const px = snap.px;
      const py = snap.py;
      const x0 = Math.max(0, Math.floor(px - viewRadiusTiles));
      const x1 = Math.min(snap.cols - 1, Math.ceil(px + viewRadiusTiles));
      const y0 = Math.max(0, Math.floor(py - viewRadiusTiles));
      const y1 = Math.min(snap.rows - 1, Math.ceil(py + viewRadiusTiles));

      for (let ty = y0; ty <= y1; ty += step) {
        const sy = half + (ty - py) * scale;
        const rowOff = ty * snap.cols;
        for (let tx = x0; tx <= x1; tx += step) {
          const sx = half + (tx - px) * scale;
          const t = snap.tiles[rowOff + tx] as GroundTile;
          if (t === GroundTile.WATER_DEEP) ctx.fillStyle = '#0c436b';
          else if (t === GroundTile.WATER_MID) ctx.fillStyle = '#146694';
          else if (t === GroundTile.WATER_SHALLOW) ctx.fillStyle = '#2591b8';
          else if (t === GroundTile.PIER_PLANK || t === GroundTile.PIER_EDGE || t === GroundTile.BRIDGE_POST)
            ctx.fillStyle = '#c99b63';
          else if (t === GroundTile.SAND) ctx.fillStyle = '#73654b';
          else ctx.fillStyle = '#20362a';
          ctx.fillRect(sx, sy, Math.ceil(scale * step) + 0.5, Math.ceil(scale * step) + 0.5);
        }
      }

      // Subtle concentric sonar rings
      ctx.strokeStyle = 'rgba(110, 220, 255, 0.16)';
      ctx.lineWidth = 1;
      for (const r of [half * 0.34, half * 0.66]) {
        ctx.beginPath();
        ctx.arc(half, half, r, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Moving sonar sweep line
      const sweepA = (Date.now() * 0.0019) % (Math.PI * 2);
      ctx.strokeStyle = 'rgba(120, 240, 255, 0.35)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(half, half);
      ctx.lineTo(half + Math.cos(sweepA) * (half - 2), half + Math.sin(sweepA) * (half - 2));
      ctx.stroke();

      // Pier home marker
      const pierDx = (snap.pierX - px) * scale;
      const pierDy = (snap.pierY - py) * scale;
      const pDist = Math.hypot(pierDx, pierDy);
      const pmx = pDist > half - 7 ? half + (pierDx / pDist) * (half - 7) : half + pierDx;
      const pmy = pDist > half - 7 ? half + (pierDy / pDist) * (half - 7) : half + pierDy;
      ctx.fillStyle = '#f5c84c';
      ctx.beginPath();
      ctx.arc(pmx, pmy, 3.2, 0, Math.PI * 2);
      ctx.fill();

      // Moving fish blips
      for (const b of snap.fishBlips) {
        const bx = half + (b.x - px) * scale;
        const by = half + (b.y - py) * scale;
        if (Math.hypot(bx - half, by - half) > half - 5) continue;
        ctx.fillStyle = 'rgba(104, 245, 198, 0.9)';
        ctx.beginPath();
        ctx.arc(bx, by, b.size, 0, Math.PI * 2);
        ctx.fill();
      }

      // Player heading arrow (center)
      ctx.save();
      ctx.translate(half, half);
      ctx.rotate(-snap.playerYaw);
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#07131e';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(0, -6);
      ctx.lineTo(4.2, 4.5);
      ctx.lineTo(0, 2.2);
      ctx.lineTo(-4.2, 4.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      ctx.restore();
    }, 160);
    return () => window.clearInterval(id);
  }, [collapsed, insideHouse, engineRef]);

  if (insideHouse) return null;

  return (
    <div className="pointer-events-auto flex flex-col items-start gap-1">
      <button
        onClick={() => setCollapsed((v) => !v)}
        className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-slate-950/75 backdrop-blur-md border border-white/15 text-[10px] font-medium text-sky-200 hover:bg-slate-900/90 cursor-pointer shadow-lg"
      >
        <Radar className="w-3 h-3 text-cyan-300" />
        <span className="font-mono-num">{depthLabel}</span>
        {collapsed ? <ChevronDown className="w-3 h-3 opacity-70" /> : <ChevronUp className="w-3 h-3 opacity-70" />}
      </button>
      {!collapsed && (
        <div
          onClick={() => setCollapsed(true)}
          className="relative rounded-full p-1 bg-slate-950/75 backdrop-blur-md border border-cyan-300/30 shadow-2xl cursor-pointer"
          title="Эхолот глубин (нажмите, чтобы свернуть)"
        >
          <canvas
            ref={canvasRef}
            width={112}
            height={112}
            className="w-[84px] h-[84px] sm:w-[112px] sm:h-[112px] rounded-full block"
          />
          <span className="absolute bottom-1.5 left-1/2 -translate-x-1/2 px-1.5 py-[1px] rounded-full bg-slate-950/80 text-[8.5px] font-mono-num text-cyan-200/90 border border-white/10 pointer-events-none">
            СОН
          </span>
        </div>
      )}
    </div>
  );
}
