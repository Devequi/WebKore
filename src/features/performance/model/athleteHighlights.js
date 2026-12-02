import { recordScore } from "../../../../shared/evaluations.js";
import { ratingEntries } from "./athletePerformance.js";

export function getTrainingRanking(training, athletes) {
  return athletes.flatMap(athlete => {
    const record = training?.athletes?.[athlete.id];
    if (record?.present === false || !ratingEntries(record).length) return [];
    const score = recordScore(record);
    return score === null ? [] : [{ ...athlete, score, evaluationCount: 1 }];
  }).sort((a, b) => b.score - a.score);
}

export function getTrainingHighlight(training, athletes) {
  return getTrainingRanking(training, athletes)[0] ?? null;
}
