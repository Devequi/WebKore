import { Pagination, SearchInput } from "../../../components/ui/ListControls.jsx";
import { usePaginatedList } from "../../../hooks/usePaginatedList.js";
import { trainingFields } from "../../../utils/pagination.js";

function searchFields(row) {
  return [...trainingFields(row), row.type && `Treino ${row.type}`];
}

export function EvolutionTable({ rows, children }) {
  const list = usePaginatedList(rows, { fields: searchFields });
  return <details className="athlete-chart-table">
    <summary>Consultar notas em tabela</summary>
    <SearchInput list={list} label="Pesquisar por data, nome ou tipo de treino" />
    {list.total > 0 && <div className="athlete-table-scroll"><table>
      {children(list.items)}
    </table></div>}
    <Pagination list={list} />
  </details>;
}
