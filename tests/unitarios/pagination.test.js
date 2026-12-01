import assert from "node:assert/strict";
import test from "node:test";
import { byName, paginate } from "../../src/utils/pagination.js";

test("pesquisa antes de ordenar e paginar, preserva origem e ajusta página após exclusões", () => {
  const rows = [{ id: "3", name: "José Silva" }, { id: "2", name: "Ana Silva" }, { id: "1", name: "Ana Silva" }];
  const list = paginate(rows, { query: " SILVA ", compare: byName, size: 1, page: 2 });
  assert.deepEqual(list.filtered.map(x => x.id), ["1","2","3"]);
  assert.equal(list.items[0].id, "2");
  assert.deepEqual(paginate(rows, { query: "jose   silva", page: 3 }).items, [rows[0]]);
  assert.equal(paginate(rows.slice(0,1), { size: 1, page: 3 }).items[0].id, "3");
  assert.deepEqual(rows.map(x => x.id), ["3","2","1"]);
});
