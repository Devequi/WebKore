import assert from "node:assert/strict";
import sharp from "sharp";
import { cleanAvatars, avatarLimit } from "../../server/src/domain/avatars.js";

export function memoryAvatarStorage() {
  const files = new Map();
  return { files, async upload(id, bytes) { files.set(id, bytes); }, async read(id) { return files.get(id); },
    async remove(id) { files.delete(id); } };
}

export async function checkAvatars({ prisma, storage, base, athlete, coach }) {
  await cleanAvatars(prisma, storage);
  const endpoint = base + "/avatars/";
  const headers = token => token ? { Authorization: "Bearer " + token } : {};
  const get = (id, token) => fetch(endpoint + id, { headers: headers(token) });
  const bytes = await sharp({ create: { width: 20, height: 10, channels: 3, background: "lime" } }).png().toBuffer();
  function post(token, image = bytes) {
    const body = new FormData();
    body.append("avatar", new Blob([image], { type: "image/jpeg" }), "perfil.jpg");
    body.append("crop", JSON.stringify({ x: 2, y: 0, width: 8, height: 8 }));
    return fetch(endpoint + "me", { method: "POST", headers: headers(token), body });
  }
  const current = async id => (await prisma.user.findUniqueOrThrow({ where: { id } })).avatarPublicId;
  assert.equal((await post()).status, 401);
  assert.equal((await post(athlete.token, Buffer.from("invalid"))).status, 400);
  assert.equal((await post(athlete.token, Buffer.alloc(avatarLimit + 1))).status, 413);
  for (const user of [athlete, coach]) assert.equal((await post(user.token)).status, 204);
  const first = await current(athlete.user.id);
  const own = await get(athlete.user.id, athlete.token);
  assert.equal(own.headers.get("content-type"), "image/webp");
  assert.equal(own.headers.get("cache-control"), "no-store");
  assert.ok(storage.files.get(first).equals(Buffer.from(await own.arrayBuffer())));
  assert.equal((await get(athlete.user.id, coach.token)).status, 404);
  const team = await prisma.team.create({ data: { coachId: coach.user.id, name: "Fotos", modality: "Futsal", code: "AVATARS" } });
  const member = await prisma.membership.create({ data: { teamId: team.id, athleteId: athlete.user.id } });
  for (const status of ["PENDING", "APPROVED", "REMOVED"]) {
    await prisma.membership.update({ where: { id: member.id }, data: { status } });
    const expected = status === "REMOVED" ? 404 : 200;
    assert.equal((await get(athlete.user.id, coach.token)).status, expected);
    assert.equal((await get(coach.user.id, athlete.token)).status, expected);
  }
  await prisma.team.delete({ where: { id: team.id } });

  const upload = storage.upload;
  storage.upload = async () => { throw { http_code: 401, message: "Invalid cloud_name fixture" }; };
  const authFailure = await post(athlete.token);
  assert.equal(authFailure.status, 503);
  const failureBody = await authFailure.json();
  assert.equal(failureBody.requestId, authFailure.headers.get("x-request-id"));
  assert.match(failureBody.message, /configuração/);
  assert.equal(await current(athlete.user.id), first);
  storage.upload = async (id, data) => { await upload(id, data); throw new Error("Resposta perdida"); };
  assert.equal((await post(athlete.token)).status, 502);
  assert.equal(await current(athlete.user.id), first);
  storage.upload = upload;

  // Both requests finish uploading before either can commit.
  let waiting;
  const barrier = new Promise(resolve => { waiting = resolve; });
  let arrivals = 0;
  storage.upload = async (id, data) => {
    await upload(id, data);
    if (++arrivals === 2) waiting();
    await barrier;
  };
  const results = await Promise.all([post(athlete.token), post(athlete.token)]);
  assert.deepEqual(results.map(r => r.status).sort(), [204, 409]);
  storage.upload = upload;
  const active = await current(athlete.user.id);
  assert.notEqual(active, first);
  const removed = await fetch(endpoint + "me", { method: "DELETE", headers: headers(coach.token) });
  assert.equal(removed.status, 204);
  assert.equal((await get(coach.user.id, coach.token)).status, 404);

  const remove = storage.remove;
  storage.remove = async () => { throw new Error("Indisponível"); };
  await cleanAvatars(prisma, storage);
  assert.ok(await prisma.avatarCleanup.count() >= 4);
  storage.remove = remove;
  await prisma.avatarCleanup.updateMany({ data: { dueAt: new Date(0) } });
  await cleanAvatars(prisma, storage);
  assert.deepEqual([...storage.files.keys()], [active]);
  assert.equal(await prisma.avatarCleanup.count(), 0);
  return active;
}
