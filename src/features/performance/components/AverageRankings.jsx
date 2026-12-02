import { SearchInput, Pagination } from "../../../components/ui/ListControls.jsx";
import { usePaginatedList } from "../../../hooks/usePaginatedList.js";
import { useId, useState } from "react";
import { ChevronDown, Info } from "lucide-react";
import { getTrainingRanking } from "../model/athleteHighlights.js";
import { calculateTeamRanking } from "../../../../shared/evaluations.js";
import { Avatar } from "../../../components/ui/Avatar.jsx";
import { filterEvolution } from "../model/athletePerformance.js";
import { useTodayDate } from "../../../hooks/useTodayDate.js";

const TOP_COUNT = 3;
const formatScore = new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 2 });
const explanation = "A pontuação do ranking considera a média de desempenho e a quantidade de avaliações, reduzindo a influência de resultados obtidos em amostras pequenas.";
const futsalGroups = [
  { id: "OUTFIELD", title: "Jogadores de linha" },
  { id: "GOALKEEPER", title: "Goleiros" }
];

function RankingCategory({ title, athletes, latest, expanded }) {
  const titleId = useId();
  const ranked = athletes.map((athlete, index) => ({ ...athlete, rank: latest || athlete.adjustedScore != null ? index + 1 : null }));
  const list = usePaginatedList(ranked);
  const full = expanded || Boolean(list.query);
  const shown = full ? list.items : ranked.slice(0, TOP_COUNT);

  return <article aria-labelledby={titleId}>
    <h3 id={titleId}>{title}</h3>
    {!!athletes.length && <SearchInput list={list} label={"Buscar em " + title.toLowerCase()} />}
    {shown.length ? <ol className="team-home__ranking-list" role="list">
      {shown.map((athlete) => <li key={athlete.id}>
        <span className="team-home__ranking-position">{athlete.rank ? `${athlete.rank}º` : "—"}</span>
        <Avatar user={athlete} />
        <div className="team-home__ranking-athlete"><span>{athlete.name}</span>
          {!latest && <small>Média {athlete.score === null ? "—" : formatScore.format(athlete.score)} · {athlete.evaluationCount} {athlete.evaluationCount === 1 ? "avaliação" : "avaliações"}</small>}
          {!athlete.rank && <small>Avaliações insuficientes para classificação</small>}
        </div>
        {athlete.rank && <strong>{!latest && <small>Ajustada</small>}{formatScore.format(latest ? athlete.score : athlete.adjustedScore)}</strong>}
      </li>)}
    </ol> : !list.query && <p className="empty-content">{latest ? "Nenhuma avaliação válida no último treino." : "Ainda não há avaliações suficientes."}</p>}
    {full && <Pagination list={list} />}
  </article>;
}

export function AverageRankings({ team, rankings, lastRankings, athletes, trainings }) {
  const [period, setPeriod] = useState("history");
  const [expanded, setExpanded] = useState(false);
  const titleId = useId();
  const gridId = useId();
  const latest = period === "latest";
  const today = useTodayDate();
  const grouped = Boolean(rankings.OUTFIELD);
  const history = period === "history" || latest ? rankings : calculateTeamRanking(team, athletes, filterEvolution(trainings, period, today));
  const result = latest ? (grouped ? lastRankings : { TEAM: getTrainingRanking(trainings[0], athletes) }) : history;
  const categories = grouped ? [...futsalGroups] : [{ id: "TEAM", title: "Atletas da equipe" }];
  if (result?.insufficient?.UNASSIGNED?.length) categories.push({ id: "UNASSIGNED", title: "Sem posição definida" });
  const groups = categories.map(group => ({ ...group, athletes: [...(result?.[group.id] ?? []), ...(result?.insufficient?.[group.id] ?? [])] }));

  return <section className="panel best-athlete-panel" aria-labelledby={titleId}>
    <div className="team-home__ranking-heading">
      <h2 id={titleId}>Ranking de atletas</h2>
      {!latest && <details className="ranking-info"><summary aria-label="Como a pontuação é calculada" title={explanation}><Info size={16} /></summary><p>{explanation}</p></details>}
      <label>Período do ranking
        <select value={period} onChange={(event) => { setPeriod(event.target.value); setExpanded(false); }}>
          <option value="history">Histórico completo</option>
          <option value="30">Últimos 30 dias</option>
          <option value="90">Últimos 90 dias</option>
          <option value="latest" disabled={!trainings.length}>Último treino</option>
        </select>
      </label>
    </div>
    <div id={gridId} className={`team-home__ranking-grid${grouped ? " team-home__ranking-grid--split" : ""}`}>
      {groups.map(({ id, ...group }) => <RankingCategory key={id + period} {...group} latest={latest} expanded={expanded} />)}
    </div>
    {groups.some((group) => group.athletes.length > TOP_COUNT) && <button type="button" className="team-home__ranking-toggle"
      aria-expanded={expanded} aria-controls={gridId} onClick={() => setExpanded((current) => !current)}>
      {expanded ? "Recolher ranking" : "Ver ranking completo"} <ChevronDown size={16} aria-hidden="true" />
    </button>}
  </section>;
}
