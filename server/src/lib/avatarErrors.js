import { HttpError } from "./validation.js";

// Provider/Prisma messages can contain keys, URLs, SQL arguments and image bytes.
// Classify known diagnostics; never serialize the original error or its context.
function describe(error, stage) {
  const message = String(error?.message || "");
  const http = Number(error?.http_code);
  if (/invalid cloud.name|cloud.name mismatch/i.test(message)) return ["CLOUD_NAME_MISMATCH", "Nome da nuvem incompatível com a conta."];
  if (http === 401 || http === 403) return ["STORAGE_AUTH", "O provedor recusou as credenciais ou permissões."];
  if (http >= 400 && http <= 599) return [`HTTP_${http}`, "O provedor rejeitou a operação."];
  const code = error?.code || error?.errorCode;
  if (["P2021", "P2022"].includes(code)) return [code, "Tabela ou coluna ausente no schema aplicado."];
  if (/^P\d{4}$/.test(code)) return [code, "A operação Prisma falhou."];
  if (["ETIMEDOUT", "ENOTFOUND", "ECONNRESET", "ECONNREFUSED", "LIMIT_FILE_SIZE", "LIMIT_PART_COUNT", "LIMIT_FIELD_COUNT",
    "LIMIT_FILE_COUNT", "LIMIT_UNEXPECTED_FILE", "LIMIT_FIELD_VALUE", "LIMIT_FIELD_KEY"].includes(code)) return [code, "Falha de transporte ou limite de entrada atingido."];
  return [stage.toUpperCase().replaceAll(".", "_"), {
    config: "Credenciais do armazenamento ausentes ou malformadas.",
    multipart: "Arquivo multipart ausente, incompleto ou fora dos limites.",
    image: "Falha na decodificação, no recorte ou na conversão para WebP.",
    sharp: "O módulo nativo Sharp ou o codec WebP está indisponível."
  }[stage] || (stage.startsWith("db.") ? "Falha na operação de persistência." : "Falha na comunicação com o armazenamento.")];
}

export function avatarFailure(stage, cause) {
  if (cause?.avatarStage) return cause;
  const detail = describe(cause, stage);
  const config = stage === "config" || ["CLOUD_NAME_MISMATCH", "STORAGE_AUTH"].includes(detail[0]);
  let status = 502, message = "Não foi possível acessar o armazenamento de fotos.";
  if (config) { status = 503; message = "O serviço de fotos precisa de configuração. Contate o suporte."; }
  else if (stage === "sharp") { status = 503; message = "O processamento de fotos está indisponível."; }
  else if (cause instanceof HttpError) { status = cause.status; message = cause.message; }
  else if (stage === "multipart") { status = cause?.code === "LIMIT_FILE_SIZE" ? 413 : 400; message = status === 413 ? "A foto deve ter até 5 MB." : "Envio de imagem inválido."; }
  else if (stage.startsWith("db.")) {
    status = ["P2002", "P2034"].includes(cause?.code) ? 409 : 503;
    message = status === 409 ? "O perfil mudou. Atualize e tente novamente." : "Não foi possível consultar ou salvar a foto no banco.";
  }
  const error = new HttpError(status, message);
  Object.assign(error, { avatarStage: stage, detail, cause });
  return error;
}

export async function avatarStep(stage, operation) {
  try { return await operation(); }
  catch (cause) { throw avatarFailure(stage, cause); }
}

export function logAvatarFailure(error, requestId) {
  const cause = error.cause;
  const name = ["TypeError", "SyntaxError", "MulterError", "HttpError", "PrismaClientKnownRequestError",
    "PrismaClientInitializationError", "PrismaClientValidationError", "TimeoutError"].includes(cause?.name) ? cause.name : "Error";
  const frames = error.status >= 500 ? String(cause?.stack || error.stack).split("\n").filter(line => /^\s+at /.test(line))
    .map(line => line.match(/(?:avatars(?:\.routes)?|avatarStorage|avatarErrors|index)\.js:\d+:\d+(?=\)?$)/)?.[0]).filter(Boolean).slice(0, 5) : [];
  console.warn(JSON.stringify({ event: "avatar_failure", requestId, stage: error.avatarStage, status: error.status,
    name, code: error.detail[0], message: error.detail[1], ...(frames.length && { stack: frames }) }));
}
