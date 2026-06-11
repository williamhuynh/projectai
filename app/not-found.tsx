import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-dvh items-center justify-center px-4">
      <div className="card flex max-w-md flex-col items-center gap-3 p-8 text-center">
        <p className="text-lg font-extrabold">Page not found</p>
        <p className="text-sm text-ink-soft">
          This page doesn't exist, or you don't have access to it.
        </p>
        <Link href="/" className="btn-primary mt-2">
          Back to home
        </Link>
      </div>
    </div>
  );
}
