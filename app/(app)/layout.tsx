import AppShell from "@/components/AppShell";
import { getProfile } from "@/lib/auth";

export default async function AuthedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const profile = await getProfile();
  return <AppShell profile={profile}>{children}</AppShell>;
}
