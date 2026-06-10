import { signIn } from "@/lib/actions";

export const metadata = { title: "Sign in" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  return (
    <div className="flex min-h-dvh items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex flex-col items-center gap-3 text-center">
          <img src="/icons/icon.svg" alt="" className="h-14 w-14 rounded-2xl" />
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight">
              Delivery Hub
            </h1>
            <p className="mt-1 text-sm text-ink-soft">
              Projects, status, artefacts and decisions — in one place.
            </p>
          </div>
        </div>

        <form action={signIn} className="card flex flex-col gap-4 p-6">
          {error ? (
            <p className="rounded-xl bg-rag-red-soft px-3.5 py-2.5 text-sm font-semibold text-rag-red">
              {error}
            </p>
          ) : null}
          <div>
            <label className="label" htmlFor="email">
              Email
            </label>
            <input
              id="email"
              name="email"
              type="email"
              required
              autoComplete="email"
              className="input"
              placeholder="you@company.com"
            />
          </div>
          <div>
            <label className="label" htmlFor="password">
              Password
            </label>
            <input
              id="password"
              name="password"
              type="password"
              required
              autoComplete="current-password"
              className="input"
              placeholder="••••••••"
            />
          </div>
          <button className="btn-primary mt-1 w-full">Sign in</button>
          <p className="text-center text-xs text-ink-soft">
            Accounts are created by your project team — contact them if you need
            access.
          </p>
        </form>
      </div>
    </div>
  );
}
