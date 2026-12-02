import { prisma } from "./src/db/prisma.js";
import { createApp } from "./src/app.js";
import "./src/config/environment.js";
import { cleanAvatars } from "./src/domain/avatars.js";
import { avatarStorage } from "./src/lib/avatarStorage.js";
import { randomUUID } from "node:crypto";
import { logAvatarFailure } from "./src/lib/avatarErrors.js";

const port = Number(process.env.PORT || 3333);
const host = process.env.HOST || "127.0.0.1";
if (!Number.isSafeInteger(port) || port < 1 || port > 65535) throw new Error("PORT inválida.");
const app = createApp();

const server = app.listen(port, host, () => {
  console.log(`WebKore API running on http://${host}:${port}`);
});

let cleaning = false;
const cleanupTimer = setInterval(async () => {
  if (cleaning || !process.env.CLOUDINARY_URL) return;
  cleaning = true;
  const runId = randomUUID();
  try { await cleanAvatars(prisma, avatarStorage, runId); }
  catch (error) { logAvatarFailure(error, runId); }
  finally { cleaning = false; }
}, 60_000);
cleanupTimer.unref();

server.on("error", (error) => {
  if (error.code === "EADDRINUSE") {
    console.error(`A porta ${port} já está em uso em ${host}. Encerre a outra instância da API ou configure uma porta livre em PORT.`);
  } else {
    console.error(`Não foi possível iniciar a API: ${error.message}`);
  }
  process.exitCode = 1;
});

function shutdown() {
  clearInterval(cleanupTimer);
  const deadline = setTimeout(() => process.exit(1), 15000);
  deadline.unref();
  server.close(async () => {
    try { await prisma.$disconnect(); }
    catch { process.exitCode = 1; }
    finally { clearTimeout(deadline); }
  });
}
process.once("SIGTERM", shutdown);
process.once("SIGINT", shutdown);
