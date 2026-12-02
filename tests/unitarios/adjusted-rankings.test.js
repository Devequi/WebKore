import test from "node:test";
import assert from "node:assert/strict";
import { calculateTeamRanking, adjustedRankingScore } from "../../shared/evaluations.js";
import { filterEvolution } from "../../src/features/performance/model/athletePerformance.js";
import { getTeamStats } from "../../src/app/state/selectors.js";

const team = { id: "local", modality: "Vôlei", qualitativeCriteria: ["Nota"] };
function fixture(samples) {
  const athletes = Object.keys(samples).map(id => ({ id, name: id }));
  const trainings = Array.from({ length: Math.max(0, ...Object.values(samples).map(scores => scores.length)) }, (_, i) => ({
    id: String(i), teamId: team.id, date: i < 3 ? "2026-03-01" : "2026-01-01",
    athletes: Object.fromEntries(athletes.filter(({ id }) => i < samples[id].length).map(({ id }) =>
      [id, { present: true, ratings: { Nota: samples[id][i] } }]))
  }));
  return { athletes, trainings };
}
const repeat = (n, score) => Array(n).fill(score);
const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-12, `${actual} != ${expected}`);

test("referência por atleta elegível reduz extremos em ambos os sentidos e pode inverter o líder", () => {
  const { athletes, trainings } = fixture({ A: repeat(3, 9.5), B: repeat(20, 9), D: repeat(5, 5), C: [10, 10], E: [] });
  const original = structuredClone(trainings);
  const result = calculateTeamRanking(team, athletes, trainings);
  assert.deepEqual(result.TEAM.map(a => a.id), ["B", "A", "D"]);
  const reference = (9.5 + 9 + 5) / 3;
  for (const row of result.TEAM) close(row.adjustedScore, (row.evaluationCount * row.score + 5 * reference) / (row.evaluationCount + 5));
  assert.deepEqual(result.insufficient.TEAM.map(a => [a.id, a.evaluationCount, a.score, a.adjustedScore]), [["C", 2, 10, null], ["E", 0, null, null]]);
  assert.deepEqual(trainings, original);
  assert.equal(adjustedRankingScore(3, 9, 6, 0), 9);
});

test("empates, extremos e precisão antes da apresentação", () => {
  const { athletes, trainings } = fixture({ z: repeat(3, 10), a: repeat(3, 10), b: repeat(4, 10), c: repeat(4, 0), d: repeat(3, 0), f: repeat(3, 9.9999) });
  assert.deepEqual(calculateTeamRanking(team, athletes, trainings).TEAM.map(a => a.id), ["b", "a", "z", "f", "d", "c"]);
  const tied = fixture({ z: repeat(4, 7), a: repeat(3, 7) });
  assert.equal(calculateTeamRanking(team, tied.athletes, tied.trainings).TEAM[0].id, "z");
  // C=5. Raw 9 with n=3 and raw 7.25 with n=10 both adjust to 6.5.
  const sameAdjusted = fixture({ high: repeat(3, 9), low: repeat(10, 7.25), x: repeat(3, 1.75), y: repeat(3, 2) });
  const rows = calculateTeamRanking(team, sameAdjusted.athletes, sameAdjusted.trainings).TEAM;
  assert.equal(rows[0].adjustedScore, rows[1].adjustedScore);
  assert.equal(rows[0].id, "high");
});

test("equipe, período e critérios incompletos são isolados antes de contar e calcular C", () => {
  const { athletes, trainings } = fixture({ a: repeat(4, 0), b: repeat(4, 10) });
  trainings[0].athletes.b.present = false;
  trainings[1].athletes.b.ratings.Nota = null;
  trainings[2].athletes.b.ratings = { Outro: 9 };
  trainings.push({ ...trainings[3], teamId: "outra" });
  const recent = filterEvolution(trainings, "30", "2026-03-15");
  const result = calculateTeamRanking(team, athletes, recent);
  assert.deepEqual(result.TEAM.map(a => [a.id, a.score, a.adjustedScore, a.evaluationCount]), [["a", 0, 0, 3]]);
  assert.equal(result.insufficient.TEAM[0].evaluationCount, 0);
  const state = { teams: [team], users: athletes, trainings, memberships: athletes.map(a => ({ status: "approved", teamId: team.id, athleteId: a.id })) };
  assert.equal(getTeamStats(state, team.id).rankings.TEAM[0].evaluationCount, 4);
  assert.deepEqual(calculateTeamRanking(team, athletes, []).TEAM, []);
  assert.equal(adjustedRankingScore(0, 0, null), null);
});
