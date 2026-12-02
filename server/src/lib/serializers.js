import { createHash } from "node:crypto";
import { goalkeeperFields, goalkeeperIndicators } from "../../../shared/evaluations.js";
import { fromStoredMetric } from "../domain/metrics.js";
import { evaluationFromRatings, getTeamCriteria, normalizeModality, qualitativeFields } from "../../../shared/criteria.js";
import { HttpError } from "./validation.js";

const trainingTypeToApi = {
  Fisico: "PHYSICAL",
  "Físico": "PHYSICAL",
  Coletivo: "COLLECTIVE",
  Misto: "MIXED",
  PHYSICAL: "PHYSICAL",
  COLLECTIVE: "COLLECTIVE",
  Partida: "MATCH",
  MATCH: "MATCH",
  MIXED: "MIXED"
};

const trainingTypeToClient = {
  PHYSICAL: "Físico",
  COLLECTIVE: "Coletivo",
  MATCH: "Partida",
  MIXED: "Misto"
};

export function normalizeRole(role) {
  const value = typeof role === "string" ? role.trim().toUpperCase() : "";
  return ["ATHLETE", "COACH"].includes(value) ? value : null;
}

export function normalizeStatus(status) {
  const value = typeof status === "string" ? status.trim().toUpperCase() : "";
  return ["PENDING", "APPROVED", "REJECTED"].includes(value) ? value : null;
}

export function normalizeTrainingType(type) {
  return trainingTypeToApi[String(type || "").trim()] || null;
}

export function toDateOnly(value) {
  if (!value) return undefined;
  return new Date(value).toISOString().slice(0, 10);
}

export function toPublicUser(user, membership) {
  if (!user && membership?.localName) {
    return { id: membership.id, role: "athlete", name: membership.localName, email: null,
      birthDate: toDateOnly(membership.localBirthDate), number: membership.number, position: membership.position, isManaged: true };
  }
  if (!user) return null;

  return {
    id: user.id,
    role: String(user.role).toLowerCase(),
    name: user.name,
    email: user.email,
    birthDate: toDateOnly(user.birthDate) ?? null,
    photo: user.photoUrl || user.name.split(" ").slice(0, 2).map((part) => part[0]).join("").toUpperCase(),
    ...(user.avatarPublicId && { avatarVersion: createHash("sha256").update(user.avatarPublicId).digest("hex").slice(0, 24) }),
    number: membership?.number ?? undefined,
    position: membership?.position ?? undefined,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt
  };
}

export function toClientTeam(team, viewer) {
  const identity = {
    id: team.id,
    name: team.name,
    modality: normalizeModality(team.modality) || team.modality,
    coachId: team.coachId,
    coach: toPublicUser(team.coach)
  };
  if (viewer?.role === "ATHLETE" && !team.memberships?.some((membership) =>
    membership.athleteId === viewer.id && membership.status === "APPROVED")) return identity;
  return {
    ...identity,
    code: team.code,
    objectiveCriteria: getTeamCriteria(team, "objective"),
    qualitativeCriteria: getTeamCriteria(team, "qualitative"),
    evaluationProfiles: team.evaluationProfiles || [],
    athletes: team.memberships
      ?.filter((membership) => membership.status === "APPROVED")
      .map((membership) => toPublicUser(membership.athlete, membership)),
    createdAt: team.createdAt,
    updatedAt: team.updatedAt
  };
}

export function toClientMembership(membership) {
  return {
    id: membership.id,
    teamId: membership.teamId,
    athleteId: membership.athleteId ?? membership.id,
    status: String(membership.status).toLowerCase(),
    number: membership.number ?? null,
    position: membership.position ?? null,
    createdAt: membership.createdAt,
    updatedAt: membership.updatedAt
  };
}

// Database relations may arrive in a different order on two equivalent reads.
export function trainingRecordRevision(record, team) {
  function canonical(value) {
    if (value instanceof Date) return value.toISOString();
    if (Array.isArray(value)) return value.map(canonical).sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b)));
    if (value && typeof value === "object") return Object.fromEntries(Object.keys(value).sort().map(key => [key, canonical(value[key])]));
    return value;
  }
  const fields = [record.id, record.present, record.modalitySnapshot, record.positionSnapshot, record.roleSnapshot,
    record.measurementsInitialized, record.evaluation, record.measurements, record.goalkeeperStats, record.metrics, team?.updatedAt];
  return createHash("sha256").update(JSON.stringify(fields.map(field => canonical(field ?? null)))).digest("hex");
}

export function toClientTraining(training, team) {
  const criteria = getTeamCriteria(team, "qualitative").slice(0, 4);

  return {
    id: training.id,
    teamId: training.teamId,
    date: toDateOnly(training.date),
    type: trainingTypeToClient[training.type] || training.type,
    description: training.description || "",
    athletes: Object.fromEntries(
      (training.records || []).map((record) => [
        record.membership?.athleteId ?? record.membership?.id ?? record.athleteId,
        {
          revision: trainingRecordRevision(record, team),
          id: record.id,
          present: record.present,
          modality: record.evaluation?.modality ?? record.modalitySnapshot ?? null,
          position: record.evaluation?.position ?? record.positionSnapshot ?? null,
          role: record.evaluation?.role ?? record.roleSnapshot ?? null,
          evaluationSource: record.evaluation?.source || (record.evaluation ? "LEGACY" : null),
          finalScore: record.evaluation?.finalScore ?? null,
          measurementsInitialized: record.measurementsInitialized ?? false,
          measurements: (record.measurements || []).map((item) => ({ criterionId: item.criterionId, name: item.name, kind: "QUANTITATIVE", role: item.role, value: item.value, order: item.order })),
          criteriaSnapshot: record.evaluation?.criteria || [],
          goalkeeperStats: record.goalkeeperStats ? Object.fromEntries(Object.keys(goalkeeperFields).map((key) => [key, record.goalkeeperStats[key] ?? null])) : null,
          goalkeeperIndicators: record.goalkeeperStats ? goalkeeperIndicators(record.goalkeeperStats) : null,
          metrics: Object.fromEntries((record.metrics || []).map((metric) => [metric.name, fromStoredMetric(metric.value)])),
          ratings: ["WEIGHTED", "AVERAGE"].includes(record.evaluation?.source)
            ? Object.fromEntries((record.evaluation.criteria || []).map((item) => [item.name, item.score])) : Object.fromEntries(
            criteria.map((name, index) => [
              name,
              record.evaluation?.[qualitativeFields[index]]
            ]).filter(([, value]) => Number.isFinite(value))
          )
        }
      ])
    ),
    createdAt: training.createdAt,
    updatedAt: training.updatedAt
  };
}

export function evaluationDataFromRatings(ratings = {}, team, defaults = true) {
  try { return evaluationFromRatings(ratings, team, defaults); }
  catch (error) { throw new HttpError(400, error.message); }
}
