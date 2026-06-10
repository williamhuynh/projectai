"use server";

import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

async function requireAdmin() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Unauthorised");
  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();
  if (profile?.role !== "admin") throw new Error("Admins only");
  return user.id;
}

export async function createUser(formData: FormData) {
  await requireAdmin();
  const admin = createAdminClient();

  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const role = String(formData.get("role") ?? "client");

  const { error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: {
      full_name: String(formData.get("full_name") ?? ""),
      role,
      organisation: String(formData.get("organisation") ?? ""),
    },
  });
  if (error) {
    redirect(`/admin?error=${encodeURIComponent(error.message)}`);
  }
  revalidatePath("/admin");
  redirect("/admin?created=1");
}

export async function updateUserRole(userId: string, formData: FormData) {
  const adminId = await requireAdmin();
  if (userId === adminId) {
    redirect(`/admin?error=${encodeURIComponent("You can't change your own role.")}`);
  }
  const admin = createAdminClient();
  const role = String(formData.get("role") ?? "client");
  const { error } = await admin
    .from("profiles")
    .update({ role })
    .eq("id", userId);
  if (error) {
    redirect(`/admin?error=${encodeURIComponent(error.message)}`);
  }
  revalidatePath("/admin");
}

export async function deleteUser(userId: string) {
  const adminId = await requireAdmin();
  if (userId === adminId) {
    redirect(`/admin?error=${encodeURIComponent("You can't delete yourself.")}`);
  }
  const admin = createAdminClient();
  const { error } = await admin.auth.admin.deleteUser(userId);
  if (error) {
    redirect(`/admin?error=${encodeURIComponent(error.message)}`);
  }
  revalidatePath("/admin");
}
