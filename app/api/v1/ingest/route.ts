import { type NextRequest, NextResponse } from "next/server";
import { parseIngestPayload } from "@/lib/ingest";
import { createReportIdentity, getRequestIp } from "@/lib/telemetry";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function POST(request: NextRequest) {
  try {
    const receivedAt = new Date();
    const payload: unknown = await request.json().catch((error: unknown) => {
      if (error instanceof SyntaxError) return null;
      throw error;
    });
    const parsed = parseIngestPayload(payload);
    if (parsed.data === null) {
      return NextResponse.json({ error: parsed.error }, { status: 400 });
    }

    const { bundleIdentifier, ip, report } = parsed.data;
    const supabase = createSupabaseServerClient();
    const { data: app, error: appError } = await supabase
      .from("apps")
      .select("id")
      .eq("bundle_identifier", bundleIdentifier)
      .maybeSingle();

    if (appError) {
      console.error("App validation error:", appError.message);
      return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
    if (!app) {
      return NextResponse.json({ error: "Unknown bundle identifier" }, { status: 400 });
    }

    const { error: insertError } = await supabase.from("reports").insert({
      ...report,
      app_id: app.id,
      ...createReportIdentity(ip || getRequestIp(request), receivedAt),
    });
    if (insertError) {
      console.error("Error inserting report:", insertError);
      return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }

    return NextResponse.json({ message: "Report received" }, { status: 201 });
  } catch (error) {
    console.error("Ingest API error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
