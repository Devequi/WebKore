import test from "node:test";
import assert from "node:assert/strict";
import sharp from "sharp";
import { Writable } from "node:stream";
import { v2 as cloudinary } from "cloudinary";
import { avatarStorage } from "../../server/src/lib/avatarStorage.js";
import { avatarFailure, logAvatarFailure } from "../../server/src/lib/avatarErrors.js";
import { avatarLimit, prepareAvatar } from "../../server/src/domain/avatars.js";

test("foto é orientada antes do recorte e entregue em WebP 512 sem metadados pessoais", async () => {
  const pixels = Buffer.from([255, 0, 0, 0, 0, 255]);
  const source = await sharp(pixels, { raw: { width: 2, height: 1, channels: 3 } })
    .withMetadata({ orientation: 6 }).png().toBuffer();
  const result = await prepareAvatar(source, JSON.stringify({ x: 0, y: 1, width: 1, height: 1 }));
  const meta = await sharp(result).metadata();
  assert.deepEqual([meta.format, meta.width, meta.height, meta.exif, meta.icc, meta.xmp, meta.orientation],
    ["webp", 512, 512, undefined, undefined, undefined, undefined]);
  const sample = await sharp(result).raw().toBuffer();
  assert.ok(sample[2] > 230 && sample[0] < 20);
});

test("valida bytes, tamanho, formato e limites do recorte", async () => {
  await assert.rejects(prepareAvatar(Buffer.alloc(avatarLimit + 1)), { status: 413 });
  await assert.rejects(prepareAvatar(Buffer.from("foto inválida")), { status: 400 });
  await assert.rejects(prepareAvatar(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="1" height="1"/>')), { status: 415 });
  const bytes = await sharp({ create: { width: 10, height: 5, channels: 3, background: "red" } }).png().toBuffer();
  for (const crop of ["{}", "null", '{"x":8,"y":0,"width":5,"height":5}', '{"x":0,"y":0,"width":3,"height":2}'])
    await assert.rejects(prepareAvatar(bytes, crop), { status: 400 });
  await assert.rejects(prepareAvatar(bytes.subarray(0, 40)), { status: 400 });
});

test("recusa de credenciais, falha externa e schema ausente têm diagnósticos distintos e sanitizados", t => {
  const secret = "segredo-de-teste";
  const log = t.mock.method(console, "warn", () => {});
  for (const [stage, cause, code, status] of [
    ["storage.upload", { http_code: 401, message: "Invalid cloud_name " + secret }, "CLOUD_NAME_MISMATCH", 503],
    ["storage.upload", { http_code: 500, message: secret }, "HTTP_500", 502],
    ["db.reserve", { code: "P2021", message: secret }, "P2021", 503]
  ]) {
    const error = avatarFailure(stage, { ...cause, name: secret, stack: "Error: " + secret + "\n    at " + secret });
    assert.equal(error.status, status);
    logAvatarFailure(error, "test-id");
    const line = log.mock.calls.at(-1).arguments[0];
    assert.equal(line.includes(secret), false);
    assert.equal(error.message.includes(secret), false);
    const entry = JSON.parse(line);
    assert.deepEqual([entry.stage, entry.code, entry.requestId], [stage, code, "test-id"]);
  }
});

test("o SDK usa entrega authenticated e o backend consulta uma URL assinada de curta duração", async t => {
  const original = process.env.CLOUDINARY_URL;
  process.env.CLOUDINARY_URL = "cloudinary://fixture:fixture@fixture";
  cloudinary.config(true);
  t.after(() => {
    if (original === undefined) delete process.env.CLOUDINARY_URL;
    else process.env.CLOUDINARY_URL = original;
    cloudinary.config(true);
  });
  const publicId = "webkore/avatars/fixture";
  const bytes = Buffer.from("fixture");
  t.mock.method(cloudinary.uploader, "upload_stream", (options, done) => {
    assert.equal(options.public_id, publicId);
    assert.equal(options.type, "authenticated");
    assert.equal(options.overwrite, false);
    return new Writable({ write(chunk, _, callback) { assert.deepEqual(chunk, bytes); callback(); },
      final(callback) { done(null, {}); callback(); } });
  });
  t.mock.method(globalThis, "fetch", async input => {
    const url = new URL(input);
    assert.equal(url.protocol, "https:");
    assert.equal(url.searchParams.get("type"), "authenticated");
    assert.equal(url.searchParams.get("public_id"), publicId);
    assert.ok(url.searchParams.get("signature"));
    const ttl = Number(url.searchParams.get("expires_at")) - Math.floor(Date.now() / 1000);
    assert.ok(ttl > 0 && ttl <= 60);
    return new Response(bytes);
  });
  t.mock.method(cloudinary.uploader, "destroy", async (id, options) => {
    assert.equal(id, publicId);
    assert.equal(options.type, "authenticated");
    return { result: "not found" };
  });
  await avatarStorage.upload(publicId, bytes);
  assert.deepEqual(await avatarStorage.read(publicId), bytes);
  await avatarStorage.remove(publicId);
});
