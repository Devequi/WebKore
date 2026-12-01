import { useRef } from "react";
import { Button } from "./Button.jsx";
import "./ListControls.css";

export function SearchInput({ list, label, disabled }) {
  const input = useRef(null);
  return <div className="list-search">
    <input ref={input} type="search" aria-label={label} placeholder={label} disabled={disabled}
      value={list.query} onChange={event => list.search(event.target.value)} />
    {list.query && <Button type="button" variant="ghost" disabled={disabled}
      aria-label="Limpar pesquisa" onClick={() => { list.search(""); input.current?.focus(); }}>Limpar</Button>}
  </div>;
}

export function Pagination({ list, disabled, showTotal = true }) {
  if (!list.total && list.query) return <p role="status">Nenhum resultado para esta pesquisa.</p>;
  if (list.pages <= 1) return showTotal && list.query ? <small role="status">{list.total} resultado(s)</small> : null;
  return <nav className="list-pagination" aria-label="Paginação">
    <Button type="button" variant="ghost" disabled={disabled || list.page === 1} onClick={() => list.setPage(list.page - 1)}>Anterior</Button>
    <span role="status">Página {list.page} de {list.pages}{showTotal && <> · {list.total} resultados</>}</span>
    <Button type="button" variant="ghost" disabled={disabled || list.page === list.pages} onClick={() => list.setPage(list.page + 1)}>Próxima</Button>
  </nav>;
}
