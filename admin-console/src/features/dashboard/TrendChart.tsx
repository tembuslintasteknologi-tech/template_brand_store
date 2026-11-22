import type { DailyPoint } from '../../types/api';
import { formatCurrency, formatDayShort, formatInteger } from '../../lib/format';

interface TrendChartProps {
  points: DailyPoint[];
  label: string;
}

const WIDTH = 720;
const HEIGHT = 240;
const PAD_X = 8;
const PAD_TOP = 12;
const PAD_BOTTOM = 28;

/**
 * A hand-drawn SVG line, not a chart library: the series is small, the console ships no extra
 * bundle weight, and the numbers stay readable for a screen reader through the table below.
 */
export function TrendChart({ points, label }: TrendChartProps) {
  if (points.length === 0) {
    return (
      <p className="py-10 text-center text-sm text-muted">Belum ada titik data pada rentang ini.</p>
    );
  }

  const max = Math.max(...points.map((point) => Math.max(0, point.revenue)), 0);
  const plotHeight = HEIGHT - PAD_TOP - PAD_BOTTOM;
  const step = points.length > 1 ? (WIDTH - PAD_X * 2) / (points.length - 1) : 0;

  const coordinates = points.map((point, index) => {
    const x = PAD_X + index * step;
    const ratio = max === 0 ? 0 : Math.max(0, point.revenue) / max;
    const y = PAD_TOP + plotHeight - ratio * plotHeight;
    return { x, y, point };
  });

  const line = coordinates.map((entry) => `${entry.x.toFixed(1)},${entry.y.toFixed(1)}`).join(' ');
  const baseline = PAD_TOP + plotHeight;
  const area = `${PAD_X},${baseline} ${line} ${(PAD_X + (points.length - 1) * step).toFixed(1)},${baseline}`;
  const first = points[0];
  const last = points[points.length - 1];
  const showDots = points.length <= 31;

  return (
    <div>
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        role="img"
        aria-label={label}
        className="h-auto w-full text-accent"
      >
        <title>{label}</title>
        <desc>
          Grafik garis pendapatan harian. Nilai tertinggi {formatCurrency(max)}. Tabel angka
          tersedia di bawah grafik.
        </desc>

        {[0, 0.5, 1].map((ratio) => {
          const y = PAD_TOP + plotHeight * (1 - ratio);
          return (
            <g key={ratio}>
              <line
                x1={PAD_X}
                x2={WIDTH - PAD_X}
                y1={y}
                y2={y}
                stroke="var(--color-line)"
                strokeWidth="1"
              />
              <text
                x={PAD_X}
                y={y - 5}
                fontSize="11"
                fill="var(--color-muted)"
                textAnchor="start"
              >
                {ratio === 0 ? 'Rp 0' : formatCurrency(max * ratio)}
              </text>
            </g>
          );
        })}

        {max > 0 && (
          <>
            <polygon points={area} fill="currentColor" opacity="0.12" />
            <polyline
              points={line}
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
            {showDots &&
              coordinates.map((entry) => (
                <circle
                  key={entry.point.date}
                  cx={entry.x}
                  cy={entry.y}
                  r="2.5"
                  fill="currentColor"
                >
                  <title>
                    {formatDayShort(entry.point.date)}: {formatCurrency(entry.point.revenue)} dari{' '}
                    {formatInteger(entry.point.orders)} pesanan
                  </title>
                </circle>
              ))}
          </>
        )}

        {max === 0 && (
          <text
            x={WIDTH / 2}
            y={PAD_TOP + plotHeight / 2}
            textAnchor="middle"
            fontSize="13"
            fill="var(--color-muted)"
          >
            Belum ada pendapatan pada rentang ini
          </text>
        )}

        {first && (
          <text x={PAD_X} y={HEIGHT - 8} fontSize="11" fill="var(--color-muted)">
            {formatDayShort(first.date)}
          </text>
        )}
        {last && points.length > 1 && (
          <text
            x={WIDTH - PAD_X}
            y={HEIGHT - 8}
            fontSize="11"
            fill="var(--color-muted)"
            textAnchor="end"
          >
            {formatDayShort(last.date)}
          </text>
        )}
      </svg>

      <details className="mt-3 rounded-control border border-line bg-canvas px-3 py-2">
        <summary className="cursor-pointer text-sm font-medium text-ink">
          Tabel angka harian
        </summary>
        <div className="mt-3 max-h-64 overflow-y-auto">
          <table className="w-full border-collapse text-sm">
            <caption className="sr-only">Angka pendapatan dan pesanan per hari</caption>
            <thead>
              <tr className="border-b border-line text-left">
                <th scope="col" className="py-1.5 pr-3 text-xs font-semibold text-muted uppercase">
                  Tanggal
                </th>
                <th scope="col" className="py-1.5 pr-3 text-right text-xs font-semibold text-muted uppercase">
                  Pesanan
                </th>
                <th scope="col" className="py-1.5 text-right text-xs font-semibold text-muted uppercase">
                  Pendapatan
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {points.map((point) => (
                <tr key={point.date}>
                  <td className="py-1.5 pr-3 text-ink">{formatDayShort(point.date)}</td>
                  <td className="py-1.5 pr-3 text-right text-ink tabular">
                    {formatInteger(point.orders)}
                  </td>
                  <td className="py-1.5 text-right text-ink tabular">
                    {formatCurrency(point.revenue)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}
