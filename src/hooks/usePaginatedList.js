import { useState } from "react";
import { paginate } from "../utils/pagination.js";

export function usePaginatedList(items, options = {}) {
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const list = paginate(items, { ...options, page, query });
  if (page !== list.page) setPage(list.page);
  function search(value) { setPage(1); setQuery(value); }
  return { ...list, query, search, setPage };
}
