import { createClient } from "@supabase/supabase-js";
import { afterEach, expect, it, vi } from "vitest";
import { createSupabaseServerClient } from "@/lib/supabase/server";

vi.mock("@supabase/supabase-js", () => ({ createClient: vi.fn() }));

afterEach(() => {
  vi.unstubAllEnvs();
  vi.clearAllMocks();
});

it("passes server credentials and disables session persistence and refresh", () => {
  vi.stubEnv("SUPABASE_URL", "https://db.example");
  vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "synthetic");
  createSupabaseServerClient();
  expect(createClient).toHaveBeenCalledWith("https://db.example", "synthetic", {
    auth: { autoRefreshToken: false, persistSession: false },
  });
});

it.each(["SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY"])(
  "fails before connecting without %s",
  (name) => {
    vi.stubEnv(name, undefined);
    expect(createSupabaseServerClient).toThrow("Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY");
    expect(createClient).not.toHaveBeenCalled();
  },
);
