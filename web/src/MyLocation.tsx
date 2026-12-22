import { Stat } from "./Stat";
import { type Location, useApi } from "./useApi";

/** Where the checks are sent from: this computer's public IP and rough location. */
export function MyLocation() {
  const { data, loading } = useApi<Location | null>("/api/location");
  if (loading) return null;

  return (
    <section className="location" aria-label="Your connection">
      <span className="dot here" />
      {data ? (
        <dl>
          <Stat label="Your IP" value={data.ip} />
          <Stat label="Location" value={[data.city, data.country].filter(Boolean).join(", ") || "Unknown"} />
          <Stat label="Provider" value={data.provider || "Unknown"} />
        </dl>
      ) : (
        <p>Couldn't look up your IP and location. The next check will try again.</p>
      )}
    </section>
  );
}
