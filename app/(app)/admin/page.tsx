import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getProfile } from "@/lib/auth";
import { Avatar, PageHeader } from "@/components/ui";
import { createUser, deleteUser, updateUserRole } from "@/lib/admin-actions";
import type { Profile } from "@/lib/types";

export const metadata = { title: "Admin" };

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; created?: string }>;
}) {
  const profile = await getProfile();
  if (profile.role !== "admin") redirect("/");
  const { error, created } = await searchParams;

  const supabase = await createClient();
  const { data } = await supabase
    .from("profiles")
    .select("*")
    .order("role")
    .order("full_name");
  const users = (data ?? []) as Profile[];

  return (
    <>
      <PageHeader
        title="Admin"
        subtitle="Create accounts and manage who can see what. Give users access to specific projects from each project's Overview tab."
      />

      {error ? (
        <p className="mb-4 rounded-xl bg-rag-red-soft px-4 py-3 text-sm font-semibold text-rag-red">
          {error}
        </p>
      ) : null}
      {created ? (
        <p className="mb-4 rounded-xl bg-rag-green-soft px-4 py-3 text-sm font-semibold text-rag-green">
          User created. Share the email and password with them securely.
        </p>
      ) : null}

      <div className="grid gap-6 md:grid-cols-5">
        <section className="md:col-span-2">
          <h2 className="mb-3 text-sm font-extrabold uppercase tracking-wide text-ink-soft">
            New user
          </h2>
          <form action={createUser} className="card flex flex-col gap-4 p-5">
            <div>
              <label className="label">Full name</label>
              <input name="full_name" required className="input" placeholder="Jane Smith" />
            </div>
            <div>
              <label className="label">Email</label>
              <input name="email" type="email" required className="input" placeholder="jane@client.com" />
            </div>
            <div>
              <label className="label">Temporary password</label>
              <input name="password" required minLength={8} className="input" placeholder="At least 8 characters" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">Role</label>
                <select name="role" className="input" defaultValue="client">
                  <option value="client">Client</option>
                  <option value="team">Team (internal)</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
              <div>
                <label className="label">Organisation</label>
                <input name="organisation" className="input" placeholder="Acme Corp" />
              </div>
            </div>
            <button className="btn-primary self-start">Create user</button>
            <p className="text-xs text-ink-soft">
              Clients only see projects they're added to — and only published
              reports and client-visible artefacts, decisions and knowledge.
            </p>
          </form>
        </section>

        <section className="md:col-span-3">
          <h2 className="mb-3 text-sm font-extrabold uppercase tracking-wide text-ink-soft">
            Users ({users.length})
          </h2>
          <div className="card divide-y divide-line">
            {users.map((u) => (
              <div key={u.id} className="flex items-center gap-3 px-4 py-3">
                <Avatar name={u.full_name || u.email} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold">
                    {u.full_name || u.email}
                    {u.id === profile.id ? (
                      <span className="ml-1.5 text-xs font-semibold text-ink-soft">
                        (you)
                      </span>
                    ) : null}
                  </p>
                  <p className="truncate text-xs text-ink-soft">
                    {u.email}
                    {u.organisation ? ` · ${u.organisation}` : ""}
                  </p>
                </div>
                {u.id === profile.id ? (
                  <span className="rounded-full bg-accent-soft px-2.5 py-1 text-xs font-bold capitalize text-accent-strong">
                    {u.role}
                  </span>
                ) : (
                  <>
                    <form action={updateUserRole.bind(null, u.id)}>
                      <select
                        name="role"
                        defaultValue={u.role}
                        className="rounded-lg border border-line bg-surface px-2 py-1 text-xs font-bold"
                        // Submit on change so role edits are one tap
                        // (progressive enhancement: also works via Enter)
                      >
                        <option value="client">Client</option>
                        <option value="team">Team</option>
                        <option value="admin">Admin</option>
                      </select>
                      <button className="ml-2 text-xs font-bold text-accent hover:underline">
                        Save
                      </button>
                    </form>
                    <form action={deleteUser.bind(null, u.id)}>
                      <button
                        className="text-xs font-bold text-ink-soft hover:text-rag-red"
                        title="Delete user"
                      >
                        ✕
                      </button>
                    </form>
                  </>
                )}
              </div>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}
