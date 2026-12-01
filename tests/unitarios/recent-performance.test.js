import assert from "node:assert/strict";
import test from "node:test";
import { getRecentPerformanceChange } from "../../src/features/performance/model/recentPerformance.js";

const athlete = { id:"a", position:"Ala" }, team = { id:"t", modality:"Futsal" };
const training = (day, score, patch = {}) => ({ id:String(day), teamId:"t", date:"2026-01-0" + day,
  athletes:{ a:{ modality:"Futsal", role:"OUTFIELD", present:true, evaluationSource:"AVERAGE", finalScore:score, ...patch } } });
test("as duas últimas avaliações válidas do mesmo perfil determinam a variação", () => {
  for (const [scores, expected] of [[[5,8,7],-1], [[8,6,7],1], [[7,7],0], [[0],null]]) {
    const rows = scores.map((value,i) => training(i+1,value)).reverse();
    rows.push(training(4,0,{present:false}), training(5,10,{role:"GOALKEEPER"}), training(6,22),
      {...training(7,1), teamId:"x"}, training(8,4,{modality:"Vôlei"}));
    assert.equal(getRecentPerformanceChange(rows,athlete,team), expected);
  }
});
