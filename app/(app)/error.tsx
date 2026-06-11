"use client";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="card mx-auto mt-12 flex max-w-md flex-col items-center gap-3 p-8 text-center">
      <p className="text-lg font-extrabold">Something went wrong</p>
      <p className="text-sm text-ink-soft">
        {error.message || "An unexpected error occurred."}
      </p>
      <button onClick={reset} className="btn-primary mt-2">
        Try again
      </button>
    </div>
  );
}
