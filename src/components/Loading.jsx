// Error state with retry, shown when a data fetch fails instead of an endless
// loader or a silently empty page.
export function LoadError({ message = "Couldn't load the data.", onRetry }) {
  return (
    <div className="state" role="alert">
      <p className="state-title">{message}</p>
      <p className="note">Check your connection, then load it again.</p>
      {onRetry && <button className="btn" onClick={onRetry}>Load again</button>}
    </div>
  );
}

export default function Loading({ message = 'Loading' }) {
  return (
    <div className="state" role="status" aria-live="polite">
      <p className="state-title">{message}</p>
      <div className="state-bar" />
    </div>
  );
}
