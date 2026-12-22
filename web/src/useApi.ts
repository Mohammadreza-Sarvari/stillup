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
export type Site = Check & { history: Check[]; removable: boolean };

export type Monitor = {
  running: boolean;
  next_check_at: string | null;
};

export type Location = {
  ip: string;
  city: string | null;
  country: string | null;
  provider: string | null;
};

const REFRESH_MS = 5000;
const RETRY_MS = 1000;

/** Loads data from the API, then again every 5 seconds (every second while the API is off). */
export function useApi<T>(path: string) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let timer: number;

    async function load() {
      let wait = REFRESH_MS;
      try {
        const response = await fetch(path, { signal: controller.signal });
        if (!response.ok) throw new Error(`API answered ${response.status}`);
        setData(await response.json());
        setLoading(false);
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
  }, [path, version]);

  /** Loads again right now, without waiting for the next refresh. */
  const reload = () => setVersion((current) => current + 1);

  return { data, loading, failed, reload };
}

/** Sends a change to the API. Returns an error message, or null if it worked. */
async function send(path: string, options: RequestInit): Promise<string | null> {
  try {
    const response = await fetch(path, options);
    if (response.ok) return null;
    const body = await response.json();
    return typeof body.detail === "string" ? body.detail : "Something went wrong. Try again.";
  } catch {
    return "Can't reach the API.";
  }
}

export const addSite = (url: string) =>
  send("/api/sites", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ url }),
  });

export const removeSite = (url: string) =>
  send(`/api/sites?url=${encodeURIComponent(url)}`, { method: "DELETE" });
