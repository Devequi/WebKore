// Both URL vocabularies resolve to the same internal views and guards.
const routes = {
  coach: { prefix: "treinador", sections: {
    athletes: "atletas", requests: "solicitacoes", trainings: "treinos",
    evaluations: "avaliacoes", settings: "configuracoes"
  } },
  athlete: { prefix: "atleta", sections: { performance: "desempenho", trainings: "treinos", goals: "metas" } }
};
const validId = value => typeof value === "string" && /^[A-Za-z0-9_-]{1,191}$/.test(value);
const missing = () => ({ view: "not-found" });

export function parseRoute(hash = "") {
  const path = hash.replace(/^#/, "") || "/";
  if (path === "/") return { view: "root" };
  if (path === "/login") return { view: "login" };
  if (path === "/perfil") return { view: "profile" };
  const [root, prefix, ...parts] = path.split("/");
  const role = Object.keys(routes).find(key => prefix === key || prefix === routes[key].prefix);
  if (root !== "" || !role || parts.includes("")) return missing();
  const legacy = prefix === role;
  const config = routes[role];
  if (legacy && parts.length === 1 && parts[0] === "profile") return { view: "profile", redirect: "/perfil" };
  let route;
  if (role === "athlete" && parts.length === 1 && parts[0] === (legacy ? "search" : "buscar-equipe")) {
    route = { view: "athlete-search", role };
  } else if (legacy ? parts.length === 1 && parts[0] === "teams" : !parts.length) {
    route = { view: role + "-lobby", role };
  } else {
    const [teams, teamId, segment, recordId] = parts;
    if (teams !== (legacy ? "teams" : "equipes") || !validId(teamId) || parts.length > 4) return missing();
    const section = segment ? Object.keys(config.sections).find(key => segment === (legacy ? key : config.sections[key])) : "home";
    if (!section || recordId && (!validId(recordId) || !["athletes", "trainings"].includes(section))) return missing();
    const createTraining = section === "trainings" && recordId === (legacy ? "new" : "novo");
    if (createTraining && role !== "coach") return missing();
    route = { role, teamId, view: role + "-" + section, createTraining,
      athleteId: section === "athletes" ? recordId : undefined,
      trainingId: section === "trainings" && !createTraining ? recordId : undefined };
  }
  if (legacy) route.redirect = routePath(route.view, route.teamId, route.createTraining ? "new" : route.trainingId || route.athleteId);
  return route;
}

export function routePath(view, teamId, recordId) {
  if (view === "profile" || view.endsWith("-profile")) return "/perfil";
  if (view === "login") return "/login";
  const [role, section] = view.split("-");
  const base = "/" + routes[role].prefix;
  if (section === "search") return base + "/buscar-equipe";
  if (section === "lobby" || !teamId) return base;
  const teamPath = base + "/equipes/" + encodeURIComponent(teamId);
  if (section === "home") return teamPath;
  const id = section === "trainings" && recordId === "new" ? "novo" : recordId;
  return teamPath + "/" + routes[role].sections[section] + (id ? "/" + encodeURIComponent(id) : "");
}

export function routeError(route, state, session) {
  if (route.view === "not-found") return "Página não encontrada.";
  if (route.role && route.role !== session.role) return "Esta página não está disponível para seu perfil.";
  if (!route.teamId) return "";
  const team = state.teams.find(item => item.id === route.teamId);
  const allowed = session.role === "coach" ? team?.coachId === session.userId : state.memberships.some(item =>
    item.teamId === route.teamId && item.athleteId === session.userId && item.status === "approved");
  if (!team) return "Equipe não encontrada.";
  if (!allowed) return "Acesso não autorizado a esta equipe.";
  if (route.athleteId && !state.memberships.some(item => item.teamId === team.id && item.athleteId === route.athleteId && item.status === "approved")) return "Atleta não encontrado nesta equipe.";
  if (route.trainingId && !state.trainings.some(item => item.teamId === team.id && item.id === route.trainingId &&
    (session.role === "coach" || Object.hasOwn(item.athletes || {}, session.userId)))) return "Treino não encontrado nesta equipe.";
  return "";
}
