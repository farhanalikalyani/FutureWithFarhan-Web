import { EmptyState } from "./EmptyState";

// Shown when a page's content could not be loaded, so nobody mistakes a problem
// for an empty page.
export default function LoadError({ error, onRetry }) {
  const busy = String(error?.code || "").includes("resource-exhausted");
  return (
    <EmptyState
      icon="cloud-offline-outline"
      title="This could not load"
      subtitle={busy
        ? "FWF is very busy right now. Nothing is lost. Please try again later."
        : "Check your internet connection and try again."}
      actionLabel="Try again"
      onAction={onRetry}
    />
  );
}
