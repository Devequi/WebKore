import { SearchInput, Pagination } from "../../components/ui/ListControls.jsx";
import { usePaginatedList } from "../../hooks/usePaginatedList.js";
import { byName } from "../../utils/pagination.js";
import { Check, X } from "lucide-react";
import { useState } from "react";
import { Avatar } from "../../components/ui/Avatar.jsx";
import { Button } from "../../components/ui/Button.jsx";
import { EmptyState } from "../../components/ui/EmptyState.jsx";
import { getPendingAthletes } from "../../app/state/selectors.js";
import { runUiAction } from "../../utils/runUiAction.js";
import "./RequestsPage.css";

export function RequestsPage({ actions, state, team }) {
  const [feedback, setFeedback] = useState(null);

  function responder(athleteId, status) {
    setFeedback(null);
    runUiAction(
      () => actions.respondRequest({ athleteId, teamId: team.id, status }),
      (error) => setFeedback({ type: "error", text: error.message || "Não foi possível responder à solicitação." }),
      () => setFeedback({ type: "success", text: status === "approved" ? "Solicitação aprovada." : "Solicitação recusada." })
    );
  }

  const atletasPendentes = team ? getPendingAthletes(state, team.id) : [];
  const list = usePaginatedList(atletasPendentes, { compare: byName });
  if (!team) {
    return (
      <section className="panel requests-panel">
        <div className="section-heading">
          <div>
            <h2>Solicitações pendentes</h2>
          </div>
        </div>

        <p className="empty-content">Selecione uma equipe para visualizar solicitações.</p>
      </section>
    );
  }


  return (
    <section className="panel requests-panel">
      <div className="section-heading">
        <div>
          <h2>Solicitações pendentes</h2>
        </div>
      </div>

      {feedback && (
        <p className={`form-feedback form-feedback--${feedback.type}`} role="status">
          {feedback.text}
        </p>
      )}

      {!!atletasPendentes.length && <SearchInput list={list} label="Buscar solicitação por nome" />}
      {atletasPendentes.length === 0 ? (
        <EmptyState
          title="Nenhuma solicitação"
          text="Novos pedidos de entrada aparecem aqui para aprovação."
        />
      ) : (
        <div className="request-list">
          {list.items.map((atleta) => (
            <article
              className="request-card"
              key={atleta.id}
            >
              <Avatar
                name={atleta.name}
                photo={atleta.photo}
              />

              <div>
                <strong>{atleta.name}</strong>
                <span>Solicitação de entrada</span>
              </div>

              <div className="request-card__actions">
                <Button
                  className="request-card__accept"
                  icon={Check}
                  onClick={() => responder(atleta.id, "approved")}
                  type="button"
                >
                  Aceitar
                </Button>

                <Button
                  icon={X}
                  onClick={() => responder(atleta.id, "rejected")}
                  type="button"
                  variant="danger"
                >
                  Recusar
                </Button>
              </div>
            </article>
          ))}
        </div>
      )}
      <Pagination list={list} />
    </section>
  );
}
