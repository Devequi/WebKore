// Each authenticated session owns one in-memory store, including pending saves.
export function createTrainingDrafts() {
  let entries = new Map();
  const listeners = new Set();
  const pending = new Set();
  function publish(next) {
    entries = next;
    for (const notify of listeners) notify();
  }
  function remove(key, expected) {
    if (!entries.has(key) || entries.get(key) !== expected) return;
    const next = new Map(entries);
    next.delete(key);
    publish(next);
  }
  return {
    snapshot: () => entries,
    subscribe(notify) { listeners.add(notify); return () => listeners.delete(notify); },
    put(key, value) { publish(new Map(entries).set(key, value)); },
    remove,
    async save(key, operation) {
      if (pending.has(key)) throw new Error("Salvamento em andamento.");
      const submitted = entries.get(key);
      pending.add(key);
      try {
        const result = await operation();
        remove(key, submitted);
        return result;
      } finally { pending.delete(key); }
    },
    reconcile(state, userId) {
      const next = new Map(entries);
      for (const key of entries.keys()) {
        const [teamId, trainingId, athleteId] = JSON.parse(key);
        const owned = state.teams.some(team => team.id === teamId && team.coachId === userId);
        const linked = !trainingId || state.memberships.some(link => link.teamId === teamId &&
          link.athleteId === athleteId && link.status === "approved") &&
          state.trainings.some(t => t.id === trainingId && t.teamId === teamId && Object.hasOwn(t.athletes || {}, athleteId));
        if (!owned || !linked) next.delete(key);
      }
      if (next.size !== entries.size) publish(next);
    }
  };
}

export const draftKey = (...ids) => JSON.stringify(ids);
