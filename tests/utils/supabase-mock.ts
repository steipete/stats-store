import type { SupabaseClient } from "@supabase/supabase-js";
import { vi } from "vitest";

interface MockData {
  apps?: { id: string; name: string }[];
  daily_counts?: { report_day: string; report_count: number }[];
  version_adoption?: { report_date: string; app_version: string; user_count: number }[];
  error?: string;
}

export function createMockSupabaseClient(mock: MockData = {}) {
  const rows = new Map<string, unknown>([
    ["get_report_counts", [{ unique_client_days: 3, total_reports: 4 }]],
    ["get_latest_app_version", "2.0.0"],
    ["get_daily_report_counts", mock.daily_counts ?? []],
    ["get_version_adoption_timeline", mock.version_adoption ?? []],
    ["get_os_version_distribution", [{ os_version_name: "14.0", user_count: "3" }]],
    ["get_cpu_architecture_distribution", [{ cpu_arch_name: "Intel", user_count: 1 }]],
    ["get_top_models", [{ model_name: "Macmini9,1", report_count: 2 }]],
    ["get_language_distribution", [{ language_name: "en", user_count: 3 }]],
    ["get_ram_distribution", [{ ram_gb: "8 GB", user_count: 2 }]],
    ["get_cpu_cores_distribution", [{ core_count: "8 cores", user_count: 1 }]],
    ["get_hourly_activity_pattern", [{ hour_of_day: 12, avg_reports: "1.5" }]],
  ]);
  const error = mock.error ? { message: mock.error } : null;
  const from = vi.fn((table: string) => {
    if (table !== "apps") throw new Error(`Unexpected table: ${table}`);
    return {
      select: vi.fn().mockReturnThis(),
      order: vi.fn().mockResolvedValue({ data: error ? null : (mock.apps ?? []), error }),
    };
  });
  const rpc = vi.fn(async (name: string) => {
    if (!rows.has(name)) throw new Error(`Unexpected RPC: ${name}`);
    const data = error ? null : rows.get(name);
    return { data, count: Array.isArray(data) ? data.length : null, error };
  });
  return { from, rpc } as unknown as SupabaseClient;
}
