import assert from "node:assert/strict";
import test from "node:test";
import { createTrainingDrafts, draftKey } from "../../src/features/training/trainingDrafts.js";

const key = draftKey("e", "t", "a");
const draft = { present: false, dirty: true, ratings: { A: 5 }, measurements: { m: 0 } };
test("rascunhos pertencem à sessão, equipe, treino e atleta", () => {
  const store = createTrainingDrafts();
  store.put(key, draft);
  for (const other of [draftKey("e"), draftKey("f","t","a"), draftKey("e","u","a"), draftKey("e","t","b")]) {
    assert.equal(store.snapshot().get(other), undefined);
  }
  assert.equal(createTrainingDrafts().snapshot().get(key), undefined);
  const state = { teams: [{ id:"e", coachId:"c" }], memberships: [{ teamId:"e", athleteId:"a", status:"approved" }],
    trainings: [{ id:"t", teamId:"e", athletes:{ a:{} } }] };
  store.reconcile(state, "c");
  assert.equal(store.snapshot().get(key), draft);
  for (const changed of [{ memberships:[] }, { trainings:[] }, { teams:[] }]) {
    store.put(key, draft);
    store.reconcile({ ...state, ...changed }, "c");
    assert.equal(store.snapshot().size, 0);
  }
});
test("salvar presença ou ausência limpa somente a versão confirmada", async () => {
  const store = createTrainingDrafts();
  for (const present of [false, true]) {
    store.put(key, { ...draft, present });
    await assert.rejects(store.save(key, async () => { throw Error("rede"); }), /rede/);
    assert.equal(store.snapshot().get(key).present, present);
    await store.save(key, async () => {});
    assert.equal(store.snapshot().has(key), false);
  }
  store.put(key, draft);
  let finish;
  const pending = store.save(key, () => new Promise(resolve => { finish = resolve; }));
  await assert.rejects(store.save(key, () => assert.fail()), /andamento/);
  const recent = { present:true };
  store.put(key, recent);
  finish();
  await pending;
  assert.equal(store.snapshot().get(key), recent);
});
