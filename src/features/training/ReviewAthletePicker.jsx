import { useEffect, useId, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import { filterList } from "../../utils/pagination.js";

export function ReviewAthletePicker({ options, athlete, records, getStatus, onSelect, inputRef, disabled }) {
  const listId = useId();
  const listRef = useRef(null);
  const root = useRef(null);
  const search = useRef(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [highlight, setHighlight] = useState(0);
  const [pendingOnly, setPendingOnly] = useState(false);
  const visible = pendingOnly ? options.filter(person => getStatus(person) === "Pendente") : options;
  const matches = filterList(visible, query);
  const active = Math.min(highlight, matches.length - 1);

  useEffect(() => {
    if (!open) return;
    search.current?.focus({ preventScroll: true });
    const outside = event => { if (!root.current?.contains(event.target)) setOpen(false); };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [open]);
  useEffect(() => {
    if (open) listRef.current?.children[active]?.scrollIntoView({ block: "nearest" });
  }, [open, active]);

  function show() {
    setQuery("");
    setHighlight(Math.max(0, visible.findIndex(person => person.id === athlete?.id)));
    setOpen(true);
  }
  function choose(person) {
    onSelect(person.id);
    setOpen(false);
    inputRef.current?.focus({ preventScroll: true });
  }
  function handleKey(event) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!open) show();
      else setHighlight(Math.max(0, Math.min(matches.length - 1, active + (event.key === "ArrowDown" ? 1 : -1))));
    } else if (event.key === "Enter") {
      event.preventDefault();
      if (!open) show();
      else if (matches[active]) choose(matches[active]);
    }
  }
  return <div className="review-picker" ref={root}
    onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false); }}
    onKeyDown={event => { if (event.key === "Escape" && open) { event.preventDefault(); setOpen(false); inputRef.current?.focus(); } }}>
    <button type="button" ref={inputRef} className="review-picker-trigger" aria-expanded={open} aria-haspopup="dialog"
      disabled={disabled} onClick={() => open ? setOpen(false) : show()}>Selecionar atleta <ChevronDown size={16} aria-hidden="true" /></button>
    {open && <div className="review-picker-popup" role="dialog" aria-label="Seleção de atleta">
    <input role="combobox" ref={search} aria-label="Buscar atleta pelo nome" autoComplete="off"
      aria-autocomplete="list" aria-expanded={open} aria-controls={open ? listId : undefined}
      aria-activedescendant={open && active >= 0 ? listId + active : undefined}
      value={query} placeholder="Buscar atleta pelo nome" disabled={disabled}
      onChange={event => { setQuery(event.target.value); setOpen(true); setHighlight(0); }}
      onKeyDown={handleKey} />
      <label className="review-checkbox"><input type="checkbox" checked={pendingOnly}
        onChange={event => { setPendingOnly(event.target.checked); setHighlight(0); search.current?.focus(); }} />Somente pendentes</label>
      <ul id={listId} ref={listRef} role="listbox" aria-label="Atletas do treino">
        {matches.map((person, i) => {
          const status = getStatus(person);
          return <li key={person.id} id={listId + i} role="option" aria-selected={person.id === athlete?.id}
            data-highlight={active === i} onMouseDown={event => event.preventDefault()} onClick={() => choose(person)}>
            <span><b>{person.name}</b><small>{records[person.id].position || person.position || "Posição não informada"}</small></span>
            <small data-status={status}>{status}</small>
          </li>;
        })}
      </ul>
      {!matches.length && <p role="status">Nenhum atleta encontrado.</p>}
    </div>}
  </div>;
}
