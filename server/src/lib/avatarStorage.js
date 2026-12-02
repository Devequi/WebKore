import "../config/environment.js";
import { v2 as cloudinary } from "cloudinary";
import { HttpError } from "./validation.js";

const delivery = { type: "authenticated", resource_type: "image" };
function requireStorage() {
  if (!process.env.CLOUDINARY_URL) throw new HttpError(503, "Serviço de fotos indisponível.");
}
export const avatarStorage = {
  async upload(publicId, bytes) {
    requireStorage();
    await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream({ ...delivery, public_id: publicId, overwrite: false, format: "webp", timeout: 45_000 },
        (error, result) => error ? reject(error) : resolve(result));
      stream.on("error", reject).end(bytes);
    });
  },
  async remove(publicId) {
    requireStorage();
    const result = await cloudinary.uploader.destroy(publicId, { ...delivery, invalidate: true });
    if (!["ok", "not found"].includes(result.result)) throw new Error("Falha ao excluir a foto.");
  },
  async read(publicId) {
    requireStorage();
    const url = cloudinary.utils.private_download_url(publicId, "webp", { ...delivery, expires_at: Math.floor(Date.now() / 1000) + 60 });
    const response = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (!response.ok) throw new HttpError(502, "Foto indisponível no armazenamento.");
    return Buffer.from(await response.arrayBuffer());
  }
};
