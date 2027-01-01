"use client";

import { useEffect } from "react";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error;
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="space-y-4 py-24 text-center">
      <h1 className="font-display text-5xl">Missed rep</h1>
      <p className="text-sm text-muted">
        Something went wrong loading this page. Sets you already saved are safe.
      </p>
      <button onClick={reset} className="btn-primary">
        Try again
      </button>
    </main>
  );
}
