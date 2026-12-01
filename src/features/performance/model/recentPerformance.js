import { normalizeModality } from "../../../../shared/criteria.js";
import { evaluationRole, recordScore } from "../../../../shared/evaluations.js";
import { isDateOnly } from "../../../../shared/birthDate.js";
import { byNewest } from "../../../utils/pagination.js";

export function getRecentPerformanceChange(trainings, athlete, team) {
  const modality = normalizeModality(team.modality);
  const role = evaluationRole(modality, athlete.position);
  const valid = trainings.filter(training => {
    const record = training.athletes?.[athlete.id];
    if (training.teamId !== team.id || !isDateOnly(training.date) || !record || record.present === false || recordScore(record) === null) return false;
    if (record.modality && normalizeModality(record.modality) !== modality) return false;
    return modality !== "Futsal" || Boolean(role && (record.role || evaluationRole(modality, record.position)) === role);
  }).sort(byNewest);
  if (valid.length < 2) return null;
  const change = recordScore(valid[0].athletes[athlete.id]) - recordScore(valid[1].athletes[athlete.id]);
  return Math.round(change * 100) / 100;
}
