import { useRef, useState } from "react";
import { removeSite } from "./useApi";

/** The × button on a card, and the dialog that asks before removing the site. */
export function RemoveSite({ url, name, onRemoved }: { url: string; name: string; onRemoved: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [removing, setRemoving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function open() {
    setError(null);
    dialog.current?.showModal();
  }

  async function remove() {
    setRemoving(true);
    const problem = await removeSite(url);
    setRemoving(false);
    setError(problem);
    if (!problem) {
      dialog.current?.close();
      onRemoved();
    }
  }

  return (
    <>
      <button className="remove" onClick={open} aria-label={`Remove ${name}`} title="Remove">
        ×
      </button>
      {/* A click on the dialog element itself, not its content, is a click on the backdrop. */}
      <dialog
        ref={dialog}
        aria-label={`Remove ${name}?`}
        onClick={(event) => event.target === event.currentTarget && dialog.current?.close()}
      >
        <div className="dialog-body">
          <h3>Remove {name}?</h3>
          <p>stillup will stop checking this site. Its past checks stay saved, in case you add it again.</p>
          {error && (
            <p className="notice" role="alert">
              {error}
            </p>
          )}
          <div className="dialog-actions">
            <button className="button quiet" autoFocus onClick={() => dialog.current?.close()}>
              Cancel
            </button>
            <button className="button danger" disabled={removing} onClick={remove}>
              {removing ? "Removing…" : "Remove site"}
            </button>
          </div>
        </div>
      </dialog>
    </>
  );
}
