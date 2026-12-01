import { useId, useRef, useState } from "react";
import { managedAthleteErrors } from "../../../shared/managedAthlete.js";
import { todayDateOnly } from "../../../shared/birthDate.js";
import { Button } from "../../components/ui/Button.jsx";
import "../../components/ui/ConfirmDialog.css";
import { PositionField } from "./PositionField.jsx";
import "./ManagedAthleteForm.css";

export function ManagedAthleteForm({ team, actions }) {
  const dialog = useRef(null);
  const id = useId();
  const [position, setPosition] = useState("");
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState("");

  function open() {
    dialog.current.querySelector("form").reset();
    setPosition("");
    setErrors({});
    setMessage("");
    dialog.current.showModal();
  }

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form));
    const invalid = managedAthleteErrors(values, team.modality);
    setErrors(invalid);
    if (Object.keys(invalid).length) {
      form.elements.namedItem(Object.keys(invalid)[0])?.focus();
      return;
    }
    setBusy(true);
    try {
      await actions.createManaged(team.id, values);
      dialog.current?.close();
      setMessage("Atleta adicionado ao elenco.");
    } catch (error) { setErrors(error.fieldErrors ?? { form: error.message }); }
    finally { setBusy(false); }
  }
  function field(name, label, type, props) {
    return <label>{label}<input name={name} type={type} {...props} required
      aria-invalid={Boolean(errors[name])} aria-describedby={errors[name] ? id + name : undefined} />
      {errors[name] && <small id={id + name} role="alert">{errors[name]}</small>}</label>;
  }
  return <div>
    <Button type="button" variant="secondary" aria-haspopup="dialog" onClick={open}>Adicionar atleta manualmente</Button>
    <dialog ref={dialog} className="confirm-dialog managed-athlete-dialog" aria-labelledby={id}
      onCancel={event => { if (busy) event.preventDefault(); }}>
      <form className="confirm-dialog__content" noValidate onSubmit={submit} aria-busy={busy}>
        <h2 id={id}>Adicionar atleta manualmente</h2>
        <p>Este perfil ficará disponível apenas nesta equipe e o atleta não terá acesso de login para ver seus dados. Você poderá vincular a uma conta real futuramente.</p>
        <fieldset disabled={busy}>
          {field("name", "Nome completo", "text", { maxLength: 191 })}
          <div className="managed-athlete-dialog__pair">
            {field("birthDate", "Data de nascimento", "date", { max: todayDateOnly() })}
            {field("number", "Número do uniforme", "number", { min: 0, max: 2147483647 })}
          </div>
          <PositionField modality={team.modality} value={position} error={errors.position}
            onChange={event => setPosition(event.target.value)} />
        </fieldset>
        {errors.form && <p role="alert">{errors.form}</p>}
        <div className="confirm-dialog__actions">
          <Button type="button" variant="ghost" disabled={busy} onClick={() => dialog.current.close()}>Cancelar</Button>
          <Button type="submit" disabled={busy}>{busy ? "Salvando…" : "Adicionar ao elenco"}</Button>
        </div>
      </form>
    </dialog>
    {message && <p role="status">{message}</p>}
  </div>;
}

export function LinkManagedAthlete({ team, athlete, actions, onLinked }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    const email = new FormData(event.currentTarget).get("email");
    setBusy(true);
    setMessage("");
    try {
      const linked = await actions.linkManaged(team.id, athlete.id, email);
      onLinked(linked.athleteId);
      setOpen(false);
    } catch (error) { setMessage(error.message); }
    finally { setBusy(false); }
  }
  return <div>
    <Button type="button" variant="secondary" disabled={busy} aria-expanded={open}
      onClick={() => { setOpen(!open); setMessage(""); }}>Vincular a uma conta real</Button>
    {open && <form onSubmit={submit}><fieldset disabled={busy} className="athlete-profile-fields">
      <p>Confira o e-mail. Ao confirmar, essa conta terá acesso ao histórico de {athlete.name} nesta equipe.</p>
      <label>E-mail da conta do atleta<input type="email" name="email" required /></label>
      <Button type="submit">{busy ? "Salvando…" : "Confirmar vínculo"}</Button>
    </fieldset></form>}
    {message && <p role="status">{message}</p>}
  </div>;
}
