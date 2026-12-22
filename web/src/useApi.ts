import { useEffect, useState } from "react";

export type Check = {
  id: number;
  checked_at: string;
  url: string;
  is_up: boolean;
  status: number | null;
  ms: number | null;
  error: string | null;
};

/** A site's newest check, plus its recent checks, newest first. */
export type Site = Check & { history: Check[] };

export type Monitor = {
  running: boolean;
  next_check_at: string | null;
};

const REFRESH_MS = 5000;
const RETRY_MS = 1000;

/** Loads data from the API, then again every 5 seconds (every second while the API is off). */
export function useApi<T>(path: string) {
  const [data, setData] = useState<T | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    let timer: number;

    async function load() {
      let wait = REFRESH_MS;
      try {
        const response = await fetch(path, { signal: controller.signal });
        if (!response.ok) throw new Error(`API answered ${response.status}`);
        setData(await response.json());
        setFailed(false);
      } catch {
        if (controller.signal.aborted) return;
        setFailed(true);
        wait = RETRY_MS;
      }
      if (!controller.signal.aborted) timer = window.setTimeout(load, wait);
    }

    load();
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [path]);

  return { data, failed };
}
