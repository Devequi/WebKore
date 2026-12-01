import { CardGrid } from "../../components/ui/CardGrid.jsx";
import { GoalkeeperSummary, OutfieldSummary } from "../evaluations/PositionEvaluation.jsx";
import { evaluationRole } from "../../../shared/evaluations.js";
import { Activity, CalendarDays, ChevronDown, Pencil, Save, Trash2, Trophy } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { useTodayDate } from "../../hooks/useTodayDate.js";
import { formatAge } from "../../../shared/birthDate.js";
import { TrainingHistory } from "../training/TrainingHistory.jsx";
import { athletePerformance, scoreLabel } from "../performance/model/athletePerformance.js";
import { AthleteDashboard } from "../performance/components/IndividualDashboard.jsx";
import { Avatar } from "../../components/ui/Avatar.jsx";
import { Button } from "../../components/ui/Button.jsx";
import { useConfirmation } from "../../components/ui/ConfirmDialog.jsx";
import { PositionField } from "./PositionField.jsx";
import { LinkManagedAthlete, ManagedAthleteForm } from "./ManagedAthleteForm.jsx";
import { positionError } from "../../../shared/positions.js";
import { KpiCard } from "../../components/ui/KpiCard.jsx";
import { EmptyState } from "../../components/ui/EmptyState.jsx";
import { percent } from "../../utils/formatters.js";
import { runUiAction } from "../../utils/runUiAction.js";
import { getRecentPerformanceChange } from "../performance/model/recentPerformance.js";
import { byName } from "../../utils/pagination.js";
import { usePaginatedList } from "../../hooks/usePaginatedList.js";
import { SearchInput, Pagination } from "../../components/ui/ListControls.jsx";
import "./AthletesPage.css";

import {
  getApprovedAthletes,
  getAthleteStats,
  getAthleteTrainings
} from "../../app/state/selectors.js";

function AthleteProfile({ athlete, team, stats, averageScore, today, actions, headingRef, onRemove, removing }) {
  const [draft, setDraft] = useState(null);
  const [pending, setPending] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const editorId = useId();
  const editButton = useRef(null);
  const numberField = useRef(null);
  const editing = draft !== null;

  useEffect(() => {
    if (editing) numberField.current?.focus();
  }, [editing]);

  function closeEditor() {
    setDraft(null);
    editButton.current?.focus();
  }

  async function save(event) {
    event.preventDefault();
    if (pending) return;
    const { position, ...patch } = draft;
    if (position !== (athlete.position ?? "")) {
      if (positionError(team.modality, position)) return;
      patch.position = position;
    }
    setPending(true);
    setFeedback(null);
    await runUiAction(
      () => actions.updateAthlete({ athleteId: athlete.id, teamId: team.id, patch }),
      (error) => setFeedback({ type: "error", text: error.message || "Não foi possível atualizar o atleta." }),
      () => {
        closeEditor();
        setFeedback({ type: "success", text: "Atleta atualizado." });
      }
    );
    setPending(false);
  }

  return <section className="panel athlete-profile-panel">
    <div className="athlete-profile-header">
      <Avatar name={athlete.name} photo={athlete.photo} size="lg" />
      <div className="athlete-profile-identity">
        <h2 ref={headingRef} tabIndex={-1}>{athlete.name}</h2>
        <p>{[athlete.position || "Posição não informada", formatAge(athlete.birthDate, today),
          athlete.number != null && athlete.number !== "" ? `Camisa ${athlete.number}` : "Sem número"].filter(Boolean).join(" · ")}</p>
      </div>
      <Button ref={editButton} type="button" variant="ghost" icon={Pencil} className="athlete-profile-edit"
        aria-expanded={editing} aria-controls={editorId} aria-disabled={pending}
        onClick={() => {
          if (pending) return;
          setFeedback(null);
          if (editing) closeEditor();
          else setDraft({ number: athlete.number ?? "", position: athlete.position ?? "",
            ...(athlete.isManaged ? { name: athlete.name, birthDate: athlete.birthDate } : {}) });
        }}>Editar atleta</Button>
    </div>
    <CardGrid className="kpi-grid athlete-kpis roster-athlete-summary" label="Resumo do atleta">
      <KpiCard icon={Activity} label="Presença" value={percent(stats.presenceAverage)} />
      <KpiCard icon={CalendarDays} label="Treinos" value={stats.trainingsCount} />
      <KpiCard icon={Trophy} label="Desempenho" value={scoreLabel(averageScore)} />
    </CardGrid>
    <div id={editorId} hidden={!editing}>
      {editing && <form className="athlete-editor" onSubmit={save} aria-label="Editar atleta" aria-busy={pending}>
        <fieldset className="athlete-profile-fields" disabled={pending}>
          <div className="athlete-editor__fields">
            {athlete.isManaged && <>
              <label>Nome completo<input required maxLength={191} value={draft.name}
                onChange={event => setDraft({ ...draft, name: event.target.value })} /></label>
              <label>Data de nascimento<input type="date" required value={draft.birthDate}
                onChange={event => setDraft({ ...draft, birthDate: event.target.value })} /></label>
            </>}
            <label>Número da camisa
              <input ref={numberField} inputMode="numeric" value={draft.number}
                onChange={(event) => setDraft({ ...draft, number: event.target.value })} />
            </label>
            <PositionField modality={team.modality} value={draft.position} originalValue={athlete.position ?? ""}
              onChange={(event) => setDraft({ ...draft, position: event.target.value })} />
          </div>
          <div className="athlete-editor__actions">
            <Button icon={Save} type="submit">Salvar</Button>
            <Button type="button" variant="ghost" onClick={() => { setFeedback(null); closeEditor(); }}>Cancelar</Button>
            <Button icon={Trash2} type="button" variant="danger" disabled={removing} onClick={() => onRemove(athlete)}>Remover</Button>
          </div>
        </fieldset>
      </form>}
    </div>
    {feedback && <p className={`form-feedback form-feedback--${feedback.type}`} role="status">{feedback.text}</p>}
  </section>;
}

export function AthletesPage({
  actions,
  onSelectAthlete,
  selectedAthleteId,
  state,
  team
}) {
  const today = useTodayDate();
  const atletas = team ? getApprovedAthletes(state, team.id) : [];
  const list = usePaginatedList(atletas, { compare: byName });
  const { confirmAction, confirmation } = useConfirmation();
  const lock = useRef(false);
  const selectedRef = useRef(selectedAthleteId);
  useEffect(() => { selectedRef.current = selectedAthleteId; }, [selectedAthleteId]);
  const [removing, setRemoving] = useState(false);
  const [removeError, setRemoveError] = useState("");
  async function remove(athlete) {
    if (lock.current) return;
    lock.current = true;
    try {
      if (!await confirmAction({ title: "Remover atleta?", label: "Remover atleta",
        description: athlete.name + " perderá o acesso à equipe " + team.name + ". O histórico de treinos e avaliações será preservado." })) return;
      setRemoving(true);
      setRemoveError("");
      setRemoved(false);
      await actions.removeAthlete({ athleteId: athlete.id, teamId: team.id });
      setRemoved(true);
      if (selectedRef.current === athlete.id) onSelectAthlete("", "Atleta removido da equipe.");
    } catch (error) { setRemoveError(error.message || "Não foi possível remover o atleta."); }
    finally { setRemoving(false); lock.current = false; }
  }
  const [rosterOpen, setRosterOpen] = useState(false);
  const [removed, setRemoved] = useState(false);
  const rosterId = useId();
  const rosterToggle = useRef(null);
  const profileHeading = useRef(null);
  useEffect(() => {
    setRosterOpen(false);
    setRemoved(false);
  }, [team?.id]);

  const atletaSelecionado =
    atletas.find(
      (atleta) => atleta.id === selectedAthleteId
    );

  if (!team) {
    return (
      <div className="page-stack">
        <EmptyState title="Nenhuma equipe selecionada" text="Selecione uma equipe para visualizar os atletas." />
      </div>
    );
  }

  if (!atletas.length) {
    return (
      <div className="page-stack">
        {removed && <p className="form-feedback form-feedback--success" role="status">Atleta removido da equipe.</p>}
        <EmptyState title="Nenhum atleta aprovado" text="Os atletas aprovados para esta equipe aparecerão aqui." />
        <ManagedAthleteForm key={team.id} team={team} actions={actions} />
      </div>
    );
  }

  const role = evaluationRole(team.modality, atletaSelecionado?.position);
  const treinos = getAthleteTrainings(state, team.id, atletaSelecionado?.id);
  const stats = getAthleteStats(state, team.id, atletaSelecionado?.id);
  const performance = athletePerformance(treinos, atletaSelecionado?.id);
  const records = treinos.map((training) => training.athletes[atletaSelecionado?.id]);
  const selectionKey = `${team.id}:${atletaSelecionado?.id}`;

  function selectAthlete(id) {
    setRemoved(false);
    onSelectAthlete(id);
    setRosterOpen(false);
    if (rosterToggle.current?.getClientRects().length) {
      requestAnimationFrame(() => profileHeading.current?.focus());
    }
  }

  return (
    <div className="dashboard-grid athletes-layout" data-selected={Boolean(atletaSelecionado)}>
      {confirmation}
      <section className="panel roster-panel" data-expanded={!atletaSelecionado || rosterOpen}>
        <div className="section-heading">
          <div>
            <h2>Elenco</h2>
            {!atletaSelecionado && <span className="sidebar-visually-hidden">Selecione um atleta</span>}
            <p className="roster-count">{list.query ? list.total + " de " : ""}{atletas.length} {atletas.length === 1 ? "atleta" : "atletas"}</p>
          </div>
          {atletaSelecionado && <Button ref={rosterToggle} type="button" icon={ChevronDown} variant="ghost" className="roster-panel__toggle"
            aria-controls={rosterId} aria-expanded={rosterOpen} onClick={() => setRosterOpen(!rosterOpen)}>
            Selecionar atleta
          </Button>}
        </div>

        {removeError && <p role="alert">{removeError}</p>}
        <ManagedAthleteForm key={team.id} team={team} actions={actions} />
        {removed && <p role="status">Atleta removido da equipe.</p>}
        <div id={rosterId} className="roster-panel__content">
          <SearchInput list={list} label="Buscar atleta pelo nome" />
          <div className="athlete-list">{list.items.map((atleta) => {
            const change = getRecentPerformanceChange(state.trainings, atleta, team);
            const trend = change === null ? "insuficiente" : change > 0 ? "positiva" : change < 0 ? "negativa" : "estável";
            const delta = change === null ? "—" : change.toLocaleString("pt-BR", { signDisplay: "exceptZero", maximumFractionDigits: 2 });
            const selected = atleta.id === atletaSelecionado?.id;
            const statsAtleta = getAthleteStats(state, team.id, atleta.id);
            const identity = [atleta.number != null ? `#${atleta.number}` : null, atleta.position,
              formatAge(atleta.birthDate, today)].filter(Boolean).join(" · ");

            return <div className="roster-row" key={atleta.id}><button type="button" className={selected ? "athlete-card athlete-card--active" : "athlete-card"}
              aria-pressed={selected} onClick={() => selectAthlete(atleta.id)}>
              <Avatar name={atleta.name} photo={atleta.photo} />
              <div className="athlete-card__identity"><strong title={atleta.name}>{atleta.name}</strong>{atleta.isManaged && <small className="athlete-badge">Sem conta</small>}<span title={identity}>{identity}</span></div>
              <small>{percent(statsAtleta.presenceAverage)}</small>
              <span className="roster-trend" data-trend={trend} aria-label={"Evolução recente " + trend + " " + delta}>{delta}</span>
            </button>
            <button type="button" className="roster-remove" disabled={removing} aria-label={"Remover " + atleta.name}
              onClick={() => remove(atleta)}><Trash2 size={16} aria-hidden="true" /></button></div>;
          })}</div>
          <Pagination list={list} showTotal={false} />
        </div>
      </section>

      {atletaSelecionado ? <section className="page-stack athlete-detail-stack">
        {atletaSelecionado.isManaged && <LinkManagedAthlete key={`link:${selectionKey}`} athlete={atletaSelecionado} team={team} actions={actions} onLinked={selectAthlete} />}
        <AthleteProfile key={selectionKey} athlete={atletaSelecionado} team={team} stats={stats} today={today}
          actions={actions} averageScore={performance.averageScore} headingRef={profileHeading} onRemove={remove} removing={removing} />

        <AthleteDashboard key={`evolution:${selectionKey}:${atletaSelecionado.position}`}
          trainings={treinos} athlete={atletaSelecionado} team={team} />

        {role === "GOALKEEPER" && <GoalkeeperSummary key={`statistics:${selectionKey}`} records={records} initialOpen={false} />}
        {role === "OUTFIELD" && <OutfieldSummary key={`statistics:${selectionKey}`} team={team} records={records} initialOpen={false} />}

        <TrainingHistory key={`history:${selectionKey}`} trainings={treinos} athleteId={atletaSelecionado?.id}
          recentLimit={3} showAllLabel="Ver todos os treinos" />
      </section> : null}
    </div>
  );
}
