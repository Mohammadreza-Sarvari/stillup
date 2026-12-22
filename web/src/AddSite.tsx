import { type FormEvent, useState } from "react";
import { addSite } from "./useApi";

export function AddSite({ onAdded }: { onAdded: () => void }) {
  const [url, setUrl] = useState("");
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setAdding(true);
    const problem = await addSite(url);
    setAdding(false);
    setError(problem);
    if (!problem) {
      setUrl("");
      onAdded();
    }
  }

  return (
    <form className="add" onSubmit={submit}>
      <input
        aria-label="Website address"
        placeholder="example.com"
        value={url}
        onChange={(event) => setUrl(event.target.value)}
        disabled={adding}
        inputMode="url"
        autoCapitalize="none"
        autoComplete="off"
        spellCheck={false}
        required
      />
      <button className="button" disabled={adding}>{adding ? "Checking…" : "Add site"}</button>
      {error && (
        <p className="notice" role="alert">
          {error}
        </p>
      )}
    </form>
  );
}
