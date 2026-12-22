import { useEffect, useState } from "react";
import { AddSite } from "./AddSite";
import { MyLocation } from "./MyLocation";
import { RemoveSite } from "./RemoveSite";
import { Stat } from "./Stat";
import { type Check, type Monitor, type Site, useApi } from "./useApi";

const STALE_MS = 3 * 60 * 1000;

const time = (check: Check) => new Date(check.checked_at).toLocaleTimeString();
const reason = (check: Check) => check.error ?? `status ${check.status}`;

export function App() {
  const { data: sites, failed, reload } = useApi<Site[]>("/api/sites");

  return (
    <main>
      <h1>stillup</h1>
      <Summary sites={sites} failed={failed} />
      <MyLocation />
      <AddSite onAdded={reload} />
      <ul className="grid">
        {sites?.map((site) => (
          <Card key={site.url} site={site} onRemoved={reload} />
        ))}
      </ul>
    </main>
  );
}

/** Current time, updated every second. */
function useNow() {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  return now;
}

function Summary({ sites, failed }: { sites: Site[] | null; failed: boolean }) {
  const { data: monitor } = useApi<Monitor>("/api/monitor");
  const now = useNow();
  if (failed) return <p className="notice">Can't reach the API. Is <code>make api</code> running?</p>;
  if (!sites || !monitor) return <p>Loading…</p>;
  if (sites.length === 0) return <p className="notice">No results yet. Run <code>make start</code>.</p>;

  const newest = Math.max(...sites.map((site) => Date.parse(site.checked_at)));
  if (!monitor.running || now - newest > STALE_MS) {
    return (
      <p className="notice">
        The monitor isn't running. Last check: {new Date(newest).toLocaleString()}. Run <code>make start</code>.
      </p>
    );
  }

  const down = sites.filter((site) => !site.is_up).length;
  const seconds = monitor.next_check_at ? Math.ceil((Date.parse(monitor.next_check_at) - now) / 1000) : 0;
  return (
    <p>
      {down === 0 ? `All ${sites.length} sites are up` : `${down} of ${sites.length} sites down`}
      {seconds > 0 ? ` · next check in ${seconds}s` : " · checking now…"}
    </p>
  );
}

function Card({ site, onRemoved }: { site: Site; onRemoved: () => void }) {
  const name = site.url.replace("https://", "");

  const upChecks = site.history.filter((check) => check.is_up);
  const times = upChecks.map((check) => check.ms ?? 0);
  const uptime = Math.floor((upChecks.length / site.history.length) * 100);
  const average = Math.round(times.reduce((sum, ms) => sum + ms, 0) / times.length);

  return (
    <li className={site.is_up ? "card" : "card is-down"}>
      <h2>
        <span className={site.is_up ? "dot up" : "dot down"} />
        <a href={site.url} target="_blank" rel="noreferrer">
          {name}
        </a>
        {site.removable && <RemoveSite url={site.url} name={name} onRemoved={onRemoved} />}
      </h2>

      {/* A new check has a new id, so React remakes this element and the flash plays again. */}
      <p className="result" key={site.id}>
        {site.is_up ? `${site.ms} ms` : "Down"}
      </p>
      <p className="detail" title={site.is_up ? undefined : reason(site)}>
        {site.is_up ? `Checked at ${time(site)}` : reason(site)}
      </p>

      <Bars checks={site.history} slowest={Math.max(1, ...times)} />

      <dl>
        <Stat label="Uptime" value={`${uptime}%`} />
        <Stat label="Average" value={times.length ? `${average} ms` : "–"} />
        <Stat label="Slowest" value={times.length ? `${Math.max(...times)} ms` : "–"} />
      </dl>
    </li>
  );
}

function Bars({ checks, slowest }: { checks: Check[]; slowest: number }) {
  return (
    <div className="bars">
      {[...checks].reverse().map((check) => (
        <span
          key={check.id}
          className={check.is_up ? "bar up" : "bar down"}
          style={{ height: check.is_up ? `${((check.ms ?? 0) / slowest) * 100}%` : "100%" }}
          title={`${time(check)}: ${check.is_up ? `${check.ms} ms` : reason(check)}`}
        />
      ))}
    </div>
  );
}
