import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

// Downloads go through this route so that visibility is enforced by RLS:
// the artefact row is fetched with the requesting user's session, and only
// if that succeeds do we mint a short-lived signed URL with the service role.
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorised" }, { status: 401 });
  }

  const { data: artefact } = await supabase
    .from("artefacts")
    .select("file_path, file_name")
    .eq("id", id)
    .single();

  if (!artefact?.file_path) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const admin = createAdminClient();
  const { data: signed, error } = await admin.storage
    .from("artefacts")
    .createSignedUrl(artefact.file_path, 60 * 5, {
      download: artefact.file_name ?? true,
    });

  if (error || !signed) {
    return NextResponse.json({ error: "Could not sign URL" }, { status: 500 });
  }

  return NextResponse.redirect(signed.signedUrl);
}
