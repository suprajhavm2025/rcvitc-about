"use client";

import { useEffect, useState } from "react";

/**
 * Starts with the content the server rendered, then refreshes it from an API
 * route. If the request fails, the visitor keeps the server-rendered content.
 */
export function useApi<T>(url: string, initial: T): T {
  const [data, setData] = useState(initial);
  useEffect(() => {
    const abort = new AbortController();
    fetch(url, { signal: abort.signal })
      .then((res) => (res.ok ? (res.json() as Promise<T>) : null))
      .then((fresh) => fresh && setData((old) => (JSON.stringify(old) === JSON.stringify(fresh) ? old : fresh)))
      .catch(() => {});
    return () => abort.abort();
  }, [url]);
  return data;
}
