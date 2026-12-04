import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(_request, { params }) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const [{ data: audit, error: auditError }, { data: results, error: resultsError }] = await Promise.all([
    supabase.from("audits").select("*, websites(id, url, domain, name)").eq("id", id).single(),
    supabase.from("audit_results").select("*").eq("audit_id", id),
  ]);

  if (auditError || !audit) return NextResponse.json({ error: "Audit not found" }, { status: 404 });
  if (resultsError) return NextResponse.json({ error: resultsError.message }, { status: 500 });

  const sections = Object.fromEntries((results || []).map((r) => [r.section, r.data]));

  return NextResponse.json({ audit, sections });
}

export async function DELETE(_request, { params }) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { error } = await supabase.from("audits").delete().eq("id", id).eq("user_id", user.id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ success: true });
}
