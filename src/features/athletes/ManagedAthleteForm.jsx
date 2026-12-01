import { useState } from "react";
import { Button } from "../../components/ui/Button.jsx";
import { PositionField } from "./PositionField.jsx";

export function ManagedAthleteForm({ team, athlete, actions, onLinked }) {
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const title = athlete ? "Vincular a uma conta real" : "Adicionar atleta manualmente";
  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    const data = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    setMessage("");
    try {
      if (athlete) {
        const linked = await actions.linkManaged(team.id, athlete.id, data.email);
        onLinked(linked.athleteId);
      } else {
        await actions.createManaged(team.id, { ...data, position });
        setMessage("Atleta adicionado ao elenco.");
      }
      setPosition("");
      setOpen(false);
    } catch (error) { setMessage(error.message); }
    finally { setBusy(false); }
  }
  return <div>
    <Button type="button" variant="secondary" disabled={busy} aria-expanded={open}
      onClick={() => { setOpen(!open); setMessage(""); }}>{title}</Button>
    {open && <form onSubmit={submit}><fieldset disabled={busy} className="athlete-profile-fields">
      {athlete ? <>
        <p>Confira o e-mail. Ao confirmar, essa conta terá acesso ao histórico de {athlete.name} nesta equipe.</p>
        <label>E-mail da conta do atleta<input type="email" name="email" required /></label>
      </> : <>
        <p>Este perfil ficará disponível apenas nesta equipe e o atleta não terá acesso de login para ver seus dados. Você poderá vincular a uma conta real futuramente.</p>
        <label>Nome completo<input name="name" maxLength={191} required /></label>
        <label>Data de nascimento<input type="date" name="birthDate" required /></label>
        <label>Número do uniforme<input type="number" name="number" min="0" max="2147483647" required /></label>
        <PositionField modality={team.modality} value={position} onChange={event => setPosition(event.target.value)} />
      </>}
      <Button type="submit">{busy ? "Salvando…" : athlete ? "Confirmar vínculo" : "Adicionar ao elenco"}</Button>
    </fieldset></form>}
    {message && <p role="status">{message}</p>}
  </div>;
}
