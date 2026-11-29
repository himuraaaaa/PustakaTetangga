import { useState } from 'react';

export interface TrustMetricAxis {
  key: 'punctuality' | 'book_care' | 'community';
  label: string;
  score: number;
  detail: string;
}

interface TrustRadarChartProps {
  metrics: TrustMetricAxis[];
}

const CX = 180;
const CY = 158;
const MAX_R = 98;
const LEVELS = [25, 50, 75, 100];
const ANGLES = [
  -Math.PI / 2,
  -Math.PI / 2 + (2 * Math.PI) / 3,
  -Math.PI / 2 + (4 * Math.PI) / 3,
];

function polarToCartesian(cx: number, cy: number, radius: number, angleRad: number) {
  return {
    x: cx + radius * Math.cos(angleRad),
    y: cy + radius * Math.sin(angleRad),
  };
}

export function TrustRadarChart({ metrics }: TrustRadarChartProps) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const dataPoints = metrics.map((m, idx) => {
    const r = (Math.max(0, Math.min(100, m.score)) / 100) * MAX_R;
    return polarToCartesian(CX, CY, r, ANGLES[idx]);
  });

  const polygonPoints = dataPoints
    .map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`)
    .join(' ');

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-center rounded-md border border-[#E6E4DD] bg-[#FAF9F5] py-4 px-2">
        <svg
          viewBox="0 0 360 305"
          className="w-full max-w-[350px] h-auto overflow-visible"
          role="img"
          aria-label="Grafik penilaian pembaca: Ketepatan Waktu, Merawat Buku, dan Berbagi di Komunitas"
        >
          {LEVELS.map((lvl) => {
            const r = (lvl / 100) * MAX_R;
            const pts = ANGLES.map((a) => {
              const p = polarToCartesian(CX, CY, r, a);
              return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
            }).join(' ');
            const labelPos = polarToCartesian(CX, CY, r, ANGLES[0]);

            return (
              <g key={lvl}>
                <polygon
                  points={pts}
                  fill={lvl === 100 ? '#ffffff' : 'none'}
                  fillOpacity={lvl === 100 ? 0.85 : 0}
                  stroke="#DCDAD1"
                  strokeWidth={lvl === 100 ? 1.25 : 1}
                />
                <text
                  x={labelPos.x + 6}
                  y={labelPos.y + 4}
                  className="fill-zinc-400 font-mono text-[9px] tabular-nums"
                >
                  {lvl}
                </text>
              </g>
            );
          })}

          {ANGLES.map((angle, idx) => {
            const end = polarToCartesian(CX, CY, MAX_R, angle);
            return (
              <line
                key={metrics[idx]?.key ?? idx}
                x1={CX}
                y1={CY}
                x2={end.x}
                y2={end.y}
                stroke="#D4D2C8"
                strokeWidth={1}
                strokeDasharray="2 3"
              />
            );
          })}

          <polygon
            points={polygonPoints}
            fill="#1D4ED8"
            fillOpacity={0.14}
            stroke="#1D4ED8"
            strokeWidth={2}
            strokeLinejoin="round"
          />

          {dataPoints.map((pt, idx) => {
            const isHovered = hoveredIndex === idx;
            return (
              <g
                key={metrics[idx].key}
                onMouseEnter={() => setHoveredIndex(idx)}
                onMouseLeave={() => setHoveredIndex(null)}
                className="cursor-pointer"
              >
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={isHovered ? 6.5 : 4.5}
                  fill={isHovered ? '#E85D2A' : '#1D4ED8'}
                  stroke="#FAF9F5"
                  strokeWidth={2}
                />
              </g>
            );
          })}

          {metrics.map((m, idx) => {
            const labelRadius = MAX_R + 28;
            const pos = polarToCartesian(CX, CY, labelRadius, ANGLES[idx]);
            const textAnchor = idx === 0 ? 'middle' : idx === 1 ? 'start' : 'end';
            const dy = idx === 0 ? -6 : 6;
            const isHovered = hoveredIndex === idx;

            return (
              <g
                key={m.key}
                onMouseEnter={() => setHoveredIndex(idx)}
                onMouseLeave={() => setHoveredIndex(null)}
                className="cursor-pointer"
              >
                <text
                  x={pos.x}
                  y={pos.y + dy}
                  textAnchor={textAnchor}
                  className={`font-display text-[11px] font-bold transition-colors ${
                    isHovered ? 'fill-[#E85D2A]' : 'fill-zinc-900'
                  }`}
                >
                  {m.label}
                </text>
                <text
                  x={pos.x}
                  y={pos.y + dy + 14}
                  textAnchor={textAnchor}
                  className="fill-[#1D4ED8] font-mono text-[11px] font-semibold tabular-nums"
                >
                  {m.score}/100
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Unboxed hairline breakdown rows */}
      <div className="divide-y divide-[#E6E4DD] border-t border-[#E6E4DD]">
        {metrics.map((m, idx) => {
          const isHovered = hoveredIndex === idx;
          return (
            <div
              key={m.key}
              onMouseEnter={() => setHoveredIndex(idx)}
              onMouseLeave={() => setHoveredIndex(null)}
              className={`py-3 flex items-start justify-between gap-3 text-xs transition-colors ${
                isHovered ? 'bg-[#FAF9F5]' : ''
              }`}
            >
              <div className="space-y-0.5 min-w-0">
                <p className="font-semibold text-zinc-900">{m.label}</p>
                <p className="text-zinc-500">{m.detail}</p>
              </div>
              <span
                className={`font-mono font-bold tabular-nums shrink-0 ${
                  isHovered ? 'text-[#E85D2A]' : 'text-[#1D4ED8]'
                }`}
              >
                {m.score}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
