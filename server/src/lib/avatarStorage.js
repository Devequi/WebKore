import "../config/environment.js";
import { HttpError } from "./validation.js";
import { avatarStep } from "./avatarErrors.js";

const delivery = { type: "authenticated", resource_type: "image" };
async function storageClient() {
  return avatarStep("config", async () => {
    const url = new URL(process.env.CLOUDINARY_URL);
    if (url.protocol !== "cloudinary:" || !url.username || !url.password || !url.hostname)
      throw new Error("Configuração inválida.");
    const { v2 } = await import("cloudinary");
    return { sdk: v2, options: { ...delivery, cloud_name: url.hostname, api_key: decodeURIComponent(url.username),
      api_secret: decodeURIComponent(url.password), secure: true } };
  });
}
export const avatarStorage = {
  async upload(publicId, bytes) {
    const { sdk, options } = await storageClient();
    await new Promise((resolve, reject) => {
      const stream = sdk.uploader.upload_stream({ ...options, public_id: publicId, overwrite: false, format: "webp", timeout: 45_000, disable_promises: true },
        (error, result) => error ? reject(error) : resolve(result));
      stream.on("error", reject).end(bytes);
    });
  },
  async remove(publicId) {
    const { sdk, options } = await storageClient();
    const result = await sdk.uploader.destroy(publicId, { ...options, invalidate: true });
    if (!["ok", "not found"].includes(result.result)) throw new Error("Falha ao excluir a foto.");
  },
  async read(publicId) {
    const { sdk, options } = await storageClient();
    const url = sdk.utils.private_download_url(publicId, "webp", { ...options, expires_at: Math.floor(Date.now() / 1000) + 60 });
    const response = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (!response.ok) throw Object.assign(new HttpError(502, "Foto indisponível no armazenamento."), { http_code: response.status });
    return Buffer.from(await response.arrayBuffer());
  }
};
