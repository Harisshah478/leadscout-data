interface Series {
  data: number[];
  color: string;
  fill?: boolean;
}

interface LineChartProps {
  series: Series[];
  labels: string[];
  fmt?: (v: number) => string;
  label: string;
}

/** Multi-series SVG line chart shared by the admin overview. */
export function LineChart({
  series,
  labels,
  fmt = (v) => String(Math.round(v)),
  label,
}: LineChartProps) {
  const W = 640;
  const H = 220;
  const pl = 44;
  const pr = 12;
  const pt = 12;
  const pb = 26;
  const max = Math.max(1, ...series.flatMap((s) => s.data)) * 1.1;
  const count = labels.length;
  const x = (i: number) => pl + (i * (W - pl - pr)) / (count - 1);
  const y = (v: number) => pt + (H - pt - pb) * (1 - v / max);
  const grid = Array.from({ length: 5 }, (_, i) => {
    const v = (max * i) / 4;
    return (
      <g key={i}>
        <line x1={pl} x2={W - pr} y1={y(v)} y2={y(v)} />
        <text x={pl - 6} y={y(v) + 4} textAnchor="end">
          {fmt(v)}
        </text>
      </g>
    );
  });
  const step = Math.ceil(count / 7);
  const xlabels = labels.map((l, j) =>
    j % step === 0 || j === count - 1 ? (
      <text
        key={j}
        x={x(j)}
        y={H - 6}
        textAnchor={j === count - 1 ? "end" : j === 0 ? "start" : "middle"}
      >
        {l}
      </text>
    ) : null,
  );

  return (
    <svg
      className="chart"
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="none"
      role="img"
      aria-label={label}
    >
      <g className="grid">{grid}</g>
      {xlabels}
      {series.map((s, si) => {
        const d = s.data
          .map((v, j) => `${j ? "L" : "M"}${x(j).toFixed(1)} ${y(v).toFixed(1)}`)
          .join(" ");
        return (
          <g key={si}>
            {s.fill && (
              <path
                d={`${d} L${x(count - 1)} ${y(0)} L${x(0)} ${y(0)}Z`}
                fill={s.color}
                opacity=".1"
              />
            )}
            <path
              d={d}
              fill="none"
              stroke={s.color}
              strokeWidth="2.2"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          </g>
        );
      })}
    </svg>
  );
}
