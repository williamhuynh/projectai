import { getProfile } from "@/lib/auth";
import { updateProfile } from "@/lib/actions";
import { PageHeader } from "@/components/ui";
import PasswordForm from "@/components/PasswordForm";

export const metadata = { title: "Settings" };

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; error?: string }>;
}) {
  const profile = await getProfile();
  const { saved, error } = await searchParams;

  return (
    <div className="mx-auto max-w-xl">
      <PageHeader title="Settings" subtitle="Your profile and sign-in details." />

      {saved ? (
        <p className="mb-4 rounded-xl bg-rag-green-soft px-4 py-3 text-sm font-semibold text-rag-green">
          Profile saved.
        </p>
      ) : null}
      {error ? (
        <p className="mb-4 rounded-xl bg-rag-red-soft px-4 py-3 text-sm font-semibold text-rag-red">
          {error}
        </p>
      ) : null}

      <div className="flex flex-col gap-6">
        <form action={updateProfile} className="card flex flex-col gap-4 p-5">
          <h2 className="text-sm font-extrabold uppercase tracking-wide text-ink-soft">
            Profile
          </h2>
          <div>
            <label className="label">Full name</label>
            <input
              name="full_name"
              defaultValue={profile.full_name}
              required
              className="input"
            />
          </div>
          <div>
            <label className="label">Organisation</label>
            <input
              name="organisation"
              defaultValue={profile.organisation}
              className="input"
            />
          </div>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <p className="label">Email</p>
              <p className="font-bold">{profile.email}</p>
            </div>
            <div>
              <p className="label">Role</p>
              <p className="font-bold capitalize">{profile.role}</p>
            </div>
          </div>
          <button className="btn-primary self-start">Save profile</button>
        </form>

        <PasswordForm />
      </div>
    </div>
  );
}
