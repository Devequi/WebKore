import { CardGrid } from "../../components/ui/CardGrid.jsx";
import { ChevronDown } from "lucide-react";
import { normalizeModality, getTeamCriteria } from "../../../shared/criteria.js";
import { criteriaFor, positionRankings } from "../../../shared/evaluations.js";
import { GoalkeeperSummary } from "../evaluations/PositionEvaluation.jsx";
import { TeamEvolutionChart } from "./components/TeamEvolutionChart.jsx";
import { KpiCard } from "../../components/ui/KpiCard.jsx";
import { EmptyState } from "../../components/ui/EmptyState.jsx";
import { CollapsiblePanel } from "../../components/ui/CollapsiblePanel.jsx";
import { formatDate, percent, trainingCoverage } from "../../utils/formatters.js";
import { getApprovedAthletes, getTeamStats, getTeamTrainings } from "../../app/state/selectors.js";
import { getTrainingHighlight } from "./model/athleteHighlights.js";
import { positionMeasurements, teamPerformance } from "./model/teamPerformance.js";
import { scoreLabel } from "./model/athletePerformance.js";
import { getLastTrainingStats } from "./model/lastTraining.js";
import { AverageRankings } from "./components/AverageRankings.jsx";
import "./CoachDashboard.css";

const roles = [
  { id: "OUTFIELD", label: "Linha" },
  { id: "GOALKEEPER", label: "Goleiros" }
];

const numberLabel = (value) => value.toLocaleString("pt-BR", { maximumFractionDigits: 1 });

function ScoreRows({ athletes }) {
  return <ol className="team-home__score-list">
    {athletes.map((athlete) => <li key={athlete.id}>
      <div className="last-training__athlete"><span>{athlete.name}</span>
        {athlete.roleLabel && <small>{athlete.roleLabel}</small>}
      </div>
      <div className="last-training__score"><strong>{scoreLabel(athlete.score)}</strong>
        <span aria-hidden="true"><i style={{ width: `${athlete.score * 10}%` }} /></span>
      </div>
    </li>)}
  </ol>;
}

function LastTraining({ training, highlights, onOpenTraining }) {
  const stats = getLastTrainingStats(training);
  return <CollapsiblePanel collapseMode="mobile" title="Último treino" className="last-training-panel" actions={training && onOpenTraining &&
    <button className="team-home__training-link" type="button" onClick={() => onOpenTraining(training.id)}>
      Ver treino
    </button>}>
    {training ? <>
      <div className="team-home__session">
        <strong>{training.type || training.title}</strong>
        {training.title && training.type && training.title !== training.type && <span>{training.title}</span>}
        <time dateTime={training.date}>{formatDate(training.date)}</time>
      </div>
      <dl className="team-home__session-stats">
        <div><dt>Presença</dt><dd data-full={stats.presenceAverage === 100 || undefined}>{stats.presenceAverage === null ? "—" : percent(stats.presenceAverage)}</dd></div>
        <div><dt>Participantes</dt><dd>{stats.recordCount ? `${stats.presentCount}/${stats.recordCount}` : "—"}</dd></div>
        <div><dt>Média geral</dt><dd className={stats.averageScore === null ? "last-training__unrated" : "last-training__average"}>
          {stats.averageScore === null ? "Não avaliado" : scoreLabel(stats.averageScore)}
        </dd></div>
      </dl>
      {highlights.length > 0 && <div className="team-home__highlights">
        <h3>Destaques do treino</h3>
        <ScoreRows athletes={highlights} />
      </div>}
      {training.description && <details className="team-home__details">
        <summary>Descrição do treino<ChevronDown size={15} aria-hidden="true" /></summary>
        <p>{training.description}</p>
      </details>}
    </> : <p className="empty-content">Nenhum treino registrado.</p>}
  </CollapsiblePanel>;
}

function CriterionHighlights({ performance }) {
  const { best, improvement, hasComparableEvaluations } = performance;
  if (!best) return null;
  return <details className="team-home__details">
    <summary>Destaques dos critérios</summary>
    <dl className="team-home__criterion-list">
      <div><dt>Melhor critério</dt><dd>{best.name} <strong>{scoreLabel(best.average)}</strong></dd></div>
      <div><dt>Maior evolução</dt><dd>{improvement
        ? <>{improvement.name} <strong>+{numberLabel(improvement.change)} pts</strong></>
        : hasComparableEvaluations ? "Sem crescimento" : "Dados insuficientes"}</dd></div>
    </dl>
  </details>;
}

function PerformancePanel({ title, performance, role, records, team }) {
  const measurements = role ? positionMeasurements(records, role, criteriaFor(team, role, "QUANTITATIVE") || []) : [];
  const Panel = role ? CollapsiblePanel : "section";
  const panelProps = role ? { title, collapseMode: "mobile" } : {};
  return <Panel {...panelProps} className={`panel team-home__performance${role === "GOALKEEPER" ? " team-home__keeper" : ""}`}>
    {!role && <h2>{title}</h2>}
    <CardGrid className="team-home__metrics" layout="primary">
      <KpiCard label="Média" value={Number.isFinite(performance.averageScore) ? scoreLabel(performance.averageScore) : "—"} />
      <KpiCard label="Avaliações" value={performance.evaluationCount} />
    </CardGrid>
    {role === "GOALKEEPER" && <GoalkeeperSummary records={records} compact />}
    {measurements.length > 0 && <details className="team-home__details" open={role === "OUTFIELD"}>
      <summary>Medidas do perfil</summary>
      <CardGrid className="team-home__metrics" layout="metrics">{measurements.map(({ id, label, value, validTrainings, totalTrainings }) =>
        <KpiCard key={id} label={label} value={value === null ? "Sem dados" : numberLabel(value)}
          detail={trainingCoverage(validTrainings, totalTrainings)} />)}</CardGrid>
    </details>}
    <CriterionHighlights performance={performance} />
  </Panel>;
}

export function TeamHome({ state, team, onOpenTraining }) {
  if (!team) return <EmptyState title="Nenhuma equipe selecionada" text="Selecione uma equipe para visualizar os dados." />;

  const stats = getTeamStats(state, team.id);
  const trainings = getTeamTrainings(state, team.id);
  const performance = teamPerformance(trainings, team.id);
  const futsal = normalizeModality(team.modality) === "Futsal";
  const athletes = getApprovedAthletes(state, team.id);
  const last = stats.lastTraining;
  const records = futsal ? trainings.flatMap((training) => Object.values(training.athletes || {})
    .map((record) => ({ ...record, trainingId: training.id }))) : [];
  const positionViews = futsal ? roles.map((role) => {
    const scoped = teamPerformance(trainings, team.id, role.id);
    const configured = criteriaFor(team, role.id, "QUALITATIVE").map((item) => item.name);
    return { ...role, performance: scoped, criteria: [...new Set([...configured, ...scoped.criteria])] };
  }) : [];
  const views = [{
    id: "overall",
    label: "Visão geral",
    performance,
    criteria: futsal ? [] : [...new Set([...getTeamCriteria(team, "qualitative"), ...performance.criteria])]
  }, ...positionViews];
  const sessionRankings = futsal && last ? positionRankings(athletes, [last], 1) : null;
  const highlight = futsal ? null : getTrainingHighlight(last, athletes);
  const highlights = sessionRankings ? roles.flatMap(({ id, label }) => {
    const leader = sessionRankings[id][0];
    return leader ? [{ ...leader, id, roleLabel: id === "GOALKEEPER" ? "Goleiro" : label }] : [];
  }) : highlight ? [{ ...highlight, roleLabel: last.athletes[highlight.id]?.position || highlight.position }] : [];
  const rankings = futsal ? stats.rankings ?? positionRankings(athletes, trainings) : null;

  return <div className="page-stack coach-experience team-home">
    <CardGrid className="team-home__kpis" columns={4} label="Resumo da equipe">
      <KpiCard label="Atletas" value={stats.athletesCount} />
      <KpiCard label="Treinos" value={stats.trainingsCount} />
      <KpiCard label="Presença média" value={performance.presenceAverage === null ? "—" : percent(performance.presenceAverage)} />
      <KpiCard label="Desempenho médio" value={scoreLabel(performance.averageScore)} />
    </CardGrid>
    <div className="team-home__grid">
      <TeamEvolutionChart key={team.id} views={views} />
      <LastTraining key={team.id} training={last} highlights={highlights} onOpenTraining={onOpenTraining} />
    </div>
    {futsal ? <div className="team-home__role-grid">
      {positionViews.map(({ id, label, performance: scoped }) => <PerformancePanel key={id}
        title={`Desempenho — ${label}`} performance={scoped} role={id} records={records} team={team} />)}
    </div> : <PerformancePanel title="Desempenho da equipe" performance={performance} />}
    <AverageRankings key={team.id} rankings={rankings} lastRankings={sessionRankings} athletes={athletes} trainings={trainings} />
  </div>;
}
