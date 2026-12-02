export const profileInclude = { evaluationProfiles: { where: { schemaVersion: 2, role: { in: ["OUTFIELD", "GOALKEEPER"] } }, include: { criteria: { where: { archived: false }, orderBy: { order: "asc" } } } } };
export const recordInclude = { membership: { select: { id: true, athleteId: true } }, evaluation: { include: { criteria: { orderBy: { order: "asc" } } } }, metrics: true, goalkeeperStats: true, measurements: { orderBy: { order: "asc" } } };
// Projeções explícitas: hashes nunca são carregados pelas consultas de sessão/equipe.
export const publicUserSelect = { id: true, name: true, email: true, role: true, avatarPublicId: true, photoUrl: true, birthDate: true, createdAt: true, updatedAt: true };
export const coachIdentitySelect = { id: true, name: true, role: true, avatarPublicId: true, photoUrl: true };
export function visibleTeams(user) {
  return user.role === "COACH" ? { coachId: user.id } : { memberships: { some: { athleteId: user.id, status: { not: "REMOVED" } } } };
}
export function teamRelations(user) {
  return { ...profileInclude, coach: { select: user.role === "COACH" ? publicUserSelect : coachIdentitySelect },
    memberships: { where: { status: { not: "REMOVED" }, ...(user.role === "ATHLETE" ? { athleteId: user.id } : {}) },
      include: { athlete: { select: publicUserSelect } } } };
}
export function visibleRecords(user) {
  return { ...(user.role === "ATHLETE" ? { where: { membership: { athleteId: user.id } } } : {}),
    include: recordInclude };
}
export function trainingTeamScope(user) {
  return user.role === "COACH" ? { coachId: user.id } : {
    memberships: { some: { athleteId: user.id, status: "APPROVED" } }
  };
}
export function visibleTrainings(user) {
  return {
    team: trainingTeamScope(user),
    ...(user.role === "ATHLETE" ? { records: { some: { membership: { athleteId: user.id } } } } : {})
  };
}
