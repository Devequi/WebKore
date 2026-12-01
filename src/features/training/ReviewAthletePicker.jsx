import { useEffect, useId, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import { filterList } from "../../utils/pagination.js";

export function ReviewAthletePicker({ options, athlete, records, getStatus, onSelect, inputRef, disabled }) {
  const listId = useId();
  const listRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [highlight, setHighlight] = useState(0);
  const matches = filterList(options, query);
  const active = Math.min(highlight, matches.length - 1);

  useEffect(() => {
    if (open) listRef.current?.children[active]?.scrollIntoView({ block: "nearest" });
  }, [open, active]);

  function show() {
    setQuery("");
    setHighlight(Math.max(0, options.findIndex(person => person.id === athlete?.id)));
    setOpen(true);
  }
  function choose(person) {
    onSelect(person.id);
    setOpen(false);
  }
  function handleKey(event) {
    if (event.key === "Escape" && open) {
      event.preventDefault();
      setOpen(false);
    } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!open) show();
      else setHighlight(Math.max(0, Math.min(matches.length - 1, active + (event.key === "ArrowDown" ? 1 : -1))));
    } else if (event.key === "Enter") {
      event.preventDefault();
      if (!open) show();
      else if (matches[active]) choose(matches[active]);
    }
  }
  return <div className="review-picker">
    <input role="combobox" ref={inputRef} aria-label="Selecionar atleta" autoComplete="off"
      aria-autocomplete="list" aria-expanded={open} aria-controls={open ? listId : undefined}
      aria-activedescendant={open && active >= 0 ? listId + active : undefined}
      value={open ? query : athlete?.name || ""} placeholder="Buscar atleta pelo nome"
      disabled={disabled} onFocus={event => event.target.select()} onClick={() => { if (!open) show(); }}
      onChange={event => { setQuery(event.target.value); setOpen(true); setHighlight(0); }}
      onKeyDown={handleKey} onBlur={() => setOpen(false)} />
    <ChevronDown size={16} aria-hidden="true" />
    {open && <div className="review-picker-popup">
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
