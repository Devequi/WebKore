import { Router } from "express";
import multer from "multer";
import { prisma } from "../db/prisma.js";
import { requireAuth } from "../middleware/auth.js";
import { visibleTeams } from "../auth/access.js";
import { avatarLimit, changeAvatar, prepareAvatar } from "../domain/avatars.js";
import { avatarStorage } from "../lib/avatarStorage.js";
import { HttpError, validateParam } from "../lib/validation.js";
import { avatarFailure, avatarStep, logAvatarFailure } from "../lib/avatarErrors.js";

const receive = multer({ storage: multer.memoryStorage(), limits: { fileSize: avatarLimit, files: 1, fields: 1, parts: 3, fieldSize: 256 } }).single("avatar");

export function avatarScope(viewer, id) {
  if (id === viewer.id) return { id };
  if (viewer.role === "COACH") return { id, memberships: { some: { status: { not: "REMOVED" }, team: visibleTeams(viewer) } } };
  return { id, teams: { some: visibleTeams(viewer) } };
}

export function createAvatarRouter(storage = avatarStorage) {
  const router = Router();
  router.use(requireAuth);
  router.param("id", validateParam);
  router.get("/:id", async (req, res, next) => {
    try {
      const user = await avatarStep("db.access", () => prisma.user.findFirst({ where: avatarScope(req.user, req.params.id), select: { avatarPublicId: true } }));
      if (!user?.avatarPublicId) throw new HttpError(404, "Foto não encontrada.");
      const bytes = await avatarStep("storage.read", () => storage.read(user.avatarPublicId));
      res.type("image/webp").send(bytes);
    } catch (error) { next(error); }
  });
  router.post("/me", (req, res, next) => receive(req, res, error => {
    if (!error) return next();
    return next(avatarFailure("multipart", error));
  }), async (req, res, next) => {
    try {
      const bytes = await avatarStep("image", () => prepareAvatar(req.file?.buffer, req.body?.crop));
      await changeAvatar(prisma, storage, req.user.id, bytes);
      res.sendStatus(204);
    } catch (error) { next(error); }
  });
  router.delete("/me", async (req, res, next) => {
    try {
      await changeAvatar(prisma, storage, req.user.id, null);
      res.sendStatus(204);
    } catch (error) { next(error); }
  });
  router.use((error, _req, res, next) => {
    if (!error.avatarStage) return next(error);
    const requestId = res.getHeader("X-Request-ID");
    logAvatarFailure(error, requestId);
    res.status(error.status).json({ message: error.message, requestId });
  });
  return router;
}
