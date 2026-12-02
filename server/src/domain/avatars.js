import { randomUUID } from "node:crypto";
import { avatarStep, logAvatarFailure } from "../lib/avatarErrors.js";
import { HttpError } from "../lib/validation.js";

export const avatarLimit = 5 * 1024 * 1024;

export async function prepareAvatar(bytes, crop) {
  if (!bytes?.length) throw new HttpError(400, "Selecione uma imagem.");
  if (bytes.length > avatarLimit) throw new HttpError(413, "A foto deve ter até 5 MB.");
  const sharp = await avatarStep("sharp", async () => {
    const { default: sharp } = await import("sharp");
    if (!sharp.format.webp.output.buffer) throw new Error("Codec indisponível");
    return sharp;
  });
  try {
    const image = sharp(bytes, { limitInputPixels: 40_000_000, failOn: "warning" });
    const meta = await image.metadata();
    if (!["jpeg", "png", "webp"].includes(meta.format) || (meta.pages || 1) > 1)
      throw new HttpError(415, "Selecione uma imagem JPEG, PNG ou WebP estática.");
    image.autoOrient();
    if (crop !== undefined) {
      const { x, y, width, height } = JSON.parse(crop);
      if (![x, y, width, height].every(Number.isSafeInteger) || x < 0 || y < 0 || width < 1 ||
        width !== height || x + width > meta.autoOrient.width || y + height > meta.autoOrient.height)
        throw new HttpError(400, "Recorte inválido.");
      image.extract({ left: x, top: y, width, height });
    }
    return await image.resize(512, 512).webp({ quality: 82 }).toBuffer();
  } catch (error) {
    if (error instanceof HttpError) throw error;
    throw new HttpError(400, "Imagem ou recorte inválido.");
  }
}

export async function queueAvatarDeletion(tx, publicId) {
  if (publicId) await tx.avatarCleanup.create({ data: { publicId, dueAt: new Date() } });
}

export async function changeAvatar(db, storage, userId, bytes) {
  const previous = await avatarStep("db.user", () => db.user.findUniqueOrThrow({ where: { id: userId }, select: { avatarPublicId: true } }));
  const publicId = bytes ? `webkore/avatars/${randomUUID()}` : null;
  // Reserve the ID before contacting storage, including for ambiguous upload failures.
  const dueAt = new Date(Date.now() + 3600_000);
  if (publicId) {
    await avatarStep("db.reserve", () => db.avatarCleanup.create({ data: { publicId, dueAt } }));
    await avatarStep("storage.upload", () => storage.upload(publicId, bytes));
  }
  await avatarStep("db.commit", () => db.$transaction(async tx => {
    if (publicId) {
      const reserved = await tx.avatarCleanup.deleteMany({ where: { publicId, dueAt, AND: { dueAt: { gt: new Date() } } } });
      if (!reserved.count) throw new HttpError(409, "O envio expirou. Selecione a foto novamente.");
    }
    const updated = await tx.user.updateMany({ where: { id: userId, avatarPublicId: previous.avatarPublicId }, data: { avatarPublicId: publicId } });
    if (!updated.count) throw new HttpError(409, "O perfil mudou. Atualize e tente novamente.");
    await queueAvatarDeletion(tx, previous.avatarPublicId);
  }));
}

export async function cleanAvatars(db, storage, runId = randomUUID()) {
  const jobs = await avatarStep("db.cleanup.list", () => db.avatarCleanup.findMany({ where: { dueAt: { lte: new Date() } }, orderBy: { dueAt: "asc" }, take: 25 }));
  for (const job of jobs) {
    const lease = new Date(Date.now() + 300_000);
    const claimed = await avatarStep("db.cleanup.claim", () => db.avatarCleanup.updateMany({ where: job, data: { dueAt: lease } }));
    if (!claimed.count) continue;
    try {
      await avatarStep("storage.delete", () => storage.remove(job.publicId));
      await avatarStep("db.cleanup.finish", () => db.avatarCleanup.deleteMany({ where: { publicId: job.publicId, dueAt: lease } }));
    } catch (error) { logAvatarFailure(error, runId); }
  }
}
