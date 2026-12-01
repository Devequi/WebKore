import { formatDate } from "../../../utils/formatters.js";
import { scoreLabel } from "../model/athletePerformance.js";

const signedPoints = value => Number.isFinite(value)
  ? value.toLocaleString("pt-BR", { signDisplay: "exceptZero", maximumFractionDigits: 2 }) + " pts" : "—";

export function TeamChartSummary({ evaluated, scoreKey }) {
  const scores = evaluated.map(point => point[scoreKey]);
  const latest = scores.at(-1);
  const best = scores.reduce((peak, score) => Math.max(peak, score), -Infinity);
  const metrics = [
    ["Média mais recente", scores.length ? scoreLabel(latest) : "—"],
    ["Variação no período", signedPoints(scores.length > 1 ? latest - scores[0] : null)],
    ["Melhor média", scores.length ? scoreLabel(best) : "—"],
    ["Treinos analisados", scores.length]
  ];
  return <dl className="team-chart__summary">{metrics.map(([label, value]) =>
    <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>;
}

export function TeamChartTooltip({ active, payload, profile }) {
  const entry = payload?.find(item => Number.isFinite(item.value));
  if (!active || !entry) return null;
  const point = entry.payload;
  return <div className="team-chart__tooltip">
    <header><strong>{formatDate(point.date)}</strong><span>{profile}</span></header>
    <dl>
      <div><dt>{entry.name}</dt><dd>{scoreLabel(entry.value)}</dd></div>
      {Number.isFinite(point.count) && <div><dt>Atletas avaliados</dt><dd>{point.count}</dd></div>}
      {Number.isFinite(point.delta) && <div><dt>Variação no treino</dt><dd>{signedPoints(point.delta)}</dd></div>}
    </dl>
  </div>;
}
