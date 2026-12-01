import { formatDate } from "./formatters.js";

export const normalizeSearch = value => String(value ?? "").normalize("NFD")
  .replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("pt-BR").trim().replace(/\s+/g, " ");
export const byName = (a, b) => a.name.localeCompare(b.name, "pt-BR", { sensitivity: "base" }) || a.id.localeCompare(b.id);
export const byNewest = (a, b) => b.date.localeCompare(a.date) ||
  (b.createdAt || "").localeCompare(a.createdAt || "") || b.id.localeCompare(a.id);
export const trainingFields = t => [t.date, formatDate(t.date), t.type, t.title, t.description];
export const teamFields = t => [t.name, t.modality, t.code];

export function filterList(items, query, fields = item => [item.name]) {
  const term = normalizeSearch(query);
  return term ? items.filter(item => fields(item).some(value => normalizeSearch(value).includes(term))) : items;
}

export function paginate(items, { query, fields, compare, page = 1, size = 10 } = {}) {
  const matches = filterList(items, query, fields);
  const filtered = compare ? [...matches].sort(compare) : matches;
  const pages = Math.max(1, Math.ceil(filtered.length / size));
  const current = Math.min(pages, Math.max(1, page));
  const start = (current - 1) * size;
  return { filtered, size, items: filtered.slice(start, start + size), page: current, pages, total: filtered.length };
}
