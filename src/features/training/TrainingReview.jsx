import { Pagination } from "../../components/ui/ListControls.jsx";
import { ReviewAthletePicker } from "./ReviewAthletePicker.jsx";
import { usePaginatedList } from "../../hooks/usePaginatedList.js";
import { byName } from "../../utils/pagination.js";
import { draftKey } from "./trainingDrafts.js";
import { useState, useRef } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "../../components/ui/Button.jsx";
import { MobileFormDetails } from "../../components/ui/MobileFormDetails.jsx";
import { evaluationRole, goalkeeperFields, recordScore, validateGoalkeeperStats, validateMeasurements } from "../../../shared/evaluations.js";
import { criterionKey, getTeamCriteria, normalizeModality } from "../../../shared/criteria.js";
import { evaluationDraft, evaluationProfile, measurementProfile, draftScore } from "../evaluations/evaluationDraft.js";
import { scoreLabel } from "../performance/model/athletePerformance.js";
import { formatDate } from "../../utils/formatters.js";
import { ReviewNumber } from "./ReviewNumber.jsx";
import "./TrainingReview.css";

const keeperNames = new Map(Object.entries(goalkeeperFields).map(([key, name]) => [criterionKey(name), key]));
keeperNames.set("defesas", "saves");
keeperNames.set("reposicoes certas", "accurateDistributions");

export function TrainingReview({ training, athletes, team, actions, store, entries, drafts = {} }) {
  const [selected, setSelected] = useState(null);
  const [pendingOnly, setPendingOnly] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);
  const selector = useRef(null);
  const participants = athletes.filter(athlete => training.athletes[athlete.id]);
  const list = usePaginatedList(participants, { compare: byName });
  function statusOf(person) {
    const record = training.athletes[person.id];
    if (record.present === false) return "Ausente";
    return recordScore(record) === null ? "Pendente" : "Avaliado";
  }
  const options = pendingOnly ? list.filtered.filter(person => statusOf(person) === "Pendente") : list.filtered;
  const index = Math.max(0, options.findIndex(person => person.id === selected));
  const athlete = options[index];
  const nextPending = [...options.slice(index + 1), ...options.slice(0, index)].find(person => statusOf(person) === "Pendente");
  const last = index >= options.length - 1;
  const evaluated = participants.filter(person => statusOf(person) === "Avaliado").length;
  const progress = <div className="review-progress"><span>{evaluated} de {participants.length} avaliados</span>
    <progress aria-label="Atletas avaliados" value={evaluated} max={participants.length || 1} />
    <span>{participants.length ? Math.round(evaluated / participants.length * 100) : 0}%</span></div>;
  const participantList = {
    ...list,
    setPage(page) {
      select(list.filtered[(page - 1) * list.size].id);
    }
  };
  if (!participants.length) return <p className="empty-content">Nenhum participante disponível.</p>;
  function renderReview(content) {
    return <div className="training-review">
      <section className="review-information" aria-label="Informações do treino">
        <h3>1. Informações do treino</h3><dl className="review-facts">
          <div><dt>Data</dt><dd>{formatDate(training.date)}</dd></div><div><dt>Tipo</dt><dd>{training.type}</dd></div>
          <div><dt>Equipe</dt><dd>{team.name}</dd></div><div><dt>Descrição</dt><dd>{training.description || "Sem descrição"}</dd></div>
        </dl>
      </section>
      <details className="review-roster"><summary>2. Participantes ({participants.length})</summary>
        <div className="review-roster-list">{list.items.map(person => <button type="button" key={person.id} disabled={saving}
          aria-pressed={person.id === athlete?.id} onClick={() => { select(person.id); selector.current?.focus(); }}>{person.name}</button>)}</div>
        <Pagination list={participantList} disabled={saving} />
      </details>
      <section className="review-individual" aria-label="Avaliação individual">
        <header className="review-header"><h3>3. Avaliação individual</h3>
          {progress}
        </header>
        <div className="review-toolbar">
          <div className="review-navigation">
            <button type="button" disabled={saving || index === 0} aria-label="Atleta anterior" onClick={() => select(options[index-1].id)}><ChevronLeft /></button>
            <ReviewAthletePicker options={options} athlete={athlete} records={training.athletes} getStatus={statusOf}
              onSelect={select} inputRef={selector} disabled={saving || !options.length} />
            <button type="button" disabled={saving || last} aria-label="Próximo atleta" onClick={() => select(options[index+1].id)}><ChevronRight /></button>
          </div>
          <label className="review-checkbox"><input type="checkbox" checked={pendingOnly} disabled={saving}
            onChange={event => { setPendingOnly(event.target.checked); setMessage(null); }} />Somente pendentes</label>
          <Button type="button" variant="secondary" disabled={saving || !nextPending} onClick={() => select(nextPending.id)}>Próximo pendente</Button>
        </div>
        {content}
        {message && <p className={`form-feedback form-feedback--${message.type}`} role={message.type === "error" ? "alert" : "status"}>{message.text}</p>}
      </section>
    </div>;
  }
  if (!athlete) return renderReview(<p role="status">Nenhum atleta pendente.</p>);
  const record = training.athletes[athlete.id];
  const position = record.position || athlete.position;
  const role = record.role || evaluationRole(record.modality, position);
  const profile = evaluationProfile(record, team, athlete);
  const quantitative = measurementProfile(record, team, athlete);
  const key = draftKey(team.id, training.id, athlete.id);
  const entry = entries?.get(key);
  const revision = JSON.stringify([record.revision || record, profile, quantitative, position]);
  const conflict = entry && entry.revision !== revision;
  const draft = (!conflict && entry?.draft) || drafts[athlete.id] || evaluationDraft(record, profile);
  const saved = recordScore(record) !== null;
  const score = draftScore(record, profile, draft.ratings);
  const stats = { ...record.goalkeeperStats, ...draft.stats };
  const historicalNames = Object.keys(record.metrics || {});
  const metricNames = normalizeModality(record.modality || team.modality) === "Futsal" ? historicalNames :
    [...new Set([...getTeamCriteria(team, "objective"), ...historicalNames])];
  const step = !record.modality || record.evaluationSource === "LEGACY" || !record.role && !evaluationRole(team.modality, position) ? 1 : 0.1;

  function patch(changes) {
    setMessage(null);
    store.put(key, { revision, draft: { ...draft, ...changes } });
  }
  function select(id) {
    if (pendingOnly && !options.some(person => person.id === id)) setPendingOnly(false);
    setSelected(id);
    list.setPage(Math.floor(list.filtered.findIndex(person => person.id === id) / list.size) + 1);
    setMessage(null);
  }

  // Display matching observations once. Preserve independently stored historical values
  // when they disagree, and update only the destinations explicitly edited.
  const fields = new Map();
  function addCount(group, key, name, storedValue, section) {
    const normalized = criterionKey(name);
    const identity = role === "GOALKEEPER" ? keeperNames.get(normalized) || normalized : normalized;
    let field = fields.get(identity);
    const distinct = field && (
      field.targets.some(target => target.group === group) ||
      field.storedValue != null && storedValue != null && field.storedValue !== storedValue
    );
    if (!field || distinct) {
      field = { name, storedValue, section, targets: [] };
      fields.set(distinct ? group + ":" + key : identity, field);
    }
    field.storedValue ??= storedValue;
    field.targets.push({ group, key });
    if (Object.hasOwn(draft[group] || {}, key)) field.editedValue = draft[group][key];
  }
  for (const item of quantitative) {
    addCount("measurements", item.criterionId || item.id, item.name, item.value, "measures");
  }
  if (role === "GOALKEEPER") {
    for (const [key, name] of Object.entries(goalkeeperFields)) addCount("stats", key, name, record.goalkeeperStats?.[key], "keeper");
  }
  for (const name of metricNames) addCount("metrics", name, name, record.metrics?.[name], "sports");

  function countCards(section) {
    return Array.from(fields.entries()).filter(([, field]) => field.section === section).map(([id, field]) =>
      <ReviewNumber key={id} name={field.name} label={`Quantidade: ${field.name}`} value={Object.hasOwn(field, "editedValue") ? field.editedValue : field.storedValue} onChange={value => {
        const changes = {};
        for (const { group, key } of field.targets) changes[group] = { ...draft[group], ...changes[group], [key]: value };
        patch(changes);
      }} />);
  }

  async function save(event) {
    event.preventDefault();
    const advance = event.nativeEvent.submitter?.value === "next" && !last;
    setMessage(null);
    const payload = { present: draft.present };
    try {
      if (draft.present) {
        if (profile?.length && (!saved || draft.dirty)) {
          if (score === null) throw new Error("Preencha todas as notas de 0 a 10.");
          payload.ratings = draft.ratings;
        }
        if (Object.keys(draft.measurements).length) {
          validateMeasurements(quantitative, draft.measurements);
          payload.measurements = draft.measurements;
        }
        if (draft.stats) {
          validateGoalkeeperStats(stats);
          payload.goalkeeperStats = draft.stats;
        }
        if (draft.metrics) payload.metrics = draft.metrics;
      }
      setSaving(true);
      if (record.revision) payload.expectedRevision = record.revision;
      await store.save(key, () => actions.updateTrainingAthlete({ trainingId: training.id, athleteId: athlete.id, patch: payload }));
      if (advance) {
        select(options[index + 1].id);
        requestAnimationFrame(() => selector.current?.focus({ preventScroll: true }));
      }
      setMessage({ type: "success", text: `Registro de ${athlete.name} salvo.` });
    } catch (error) {
      if (error.status === 409) await actions.refresh().catch(() => undefined);
      setMessage({ type: "error", text: `${error.message} Suas alterações foram mantidas.` });
    } finally { setSaving(false); }
  }
  const keeper = countCards("keeper");
  const sports = countCards("sports");
  return renderReview(<>
      {conflict && <div role="alert">A avaliação ou os critérios mudaram. Confira os valores atuais antes de editar.
        <Button type="button" onClick={() => store.remove(key, entry)}>Descartar rascunho anterior</Button></div>}
      <form onSubmit={save}><fieldset key={athlete.id} disabled={saving || conflict} className="review-fields">
        <div className="review-identity"><small>{position || "Posição não informada"}</small>
          <label className="review-checkbox"><input type="checkbox" checked={draft.present} onChange={event => patch({ present: event.target.checked })} />Participou do treino</label>
        </div>
        {!draft.present ? <p className="form-hint">Atleta ausente.</p> : <>
          {!profile ? <p role="status">Defina uma posição válida no cadastro do atleta antes de avaliá-lo.</p> : <section className="review-qualitative">
            <header><h4>Avaliações qualitativas</h4>{!!profile.length && <span className="review-score">Média <strong>{scoreLabel(score)}</strong></span>}</header>
            {!profile.length && <p className="form-hint">Nenhum critério configurado.</p>}
            {!!profile.length && <div className="review-ratings">{profile.map(({ name }) =>
              <ReviewNumber key={name} name={name} label={`Nota: ${name}`} rating step={step} value={draft.ratings[name]}
                onChange={value => patch({ ratings: { ...draft.ratings, [name]: value }, dirty: true })} />)}</div>}
          </section>}
          <section className="review-measures"><h4>Medidas quantitativas</h4>
            {!quantitative.length && <p className="form-hint">Nenhuma medida configurada neste perfil.</p>}
            <div className="review-counts">{countCards("measures")}</div></section>
          {[[keeper, "Estatísticas do goleiro (opcionais)"], [sports, role === "OUTFIELD" ? "Estatísticas de linha" : "Estatísticas esportivas"]].map(([cards, title]) => cards.length > 0 &&
            <MobileFormDetails key={athlete.id + title} className="review-extra" title={title}>
              <p className="form-hint">Em branco significa não informado.</p>
              <div className="review-counts">{cards}</div></MobileFormDetails>)}
        </>}
        <div className="review-save-actions">
          <Button type="submit" variant={last ? "primary" : "secondary"}>{saving ? "Salvando…" : "Salvar avaliação"}</Button>
          {!last && <Button type="submit" value="next">Salvar e próximo atleta</Button>}
        </div>
      </fieldset></form>
  </>);
}
