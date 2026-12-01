import { useState } from "react";
import { Button } from "../../../components/ui/Button.jsx";
import { EvolutionChart } from "./EvolutionChart.jsx";

export function TeamEvolutionChart({ views }) {
  const [scope, setScope] = useState("overall");
  const view = views.find((item) => item.id === scope) || views[0];
  const viewControl = views.length > 1 && <div className="team-home__views" role="group" aria-label="Função na evolução">
    {views.map((item) => <Button key={item.id} type="button" variant={item.id === view.id ? "primary" : "secondary"}
      aria-pressed={item.id === view.id} onClick={() => setScope(item.id)}>{item.label}</Button>)}
  </div>;
  return <EvolutionChart data={view.performance.observations} criteria={view.criteria}
    title="Evolução média da equipe" teamProfile={view.label}
    collapseMode="mobile" dashboard scope={view.id} viewControl={viewControl} />;
}
