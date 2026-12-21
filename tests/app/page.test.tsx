import { render, screen } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import Page from "@/app/page";
import { getDashboardData } from "@/lib/dashboard/get-dashboard-data";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createMockSupabaseClient } from "@/tests/utils/supabase-mock";

vi.mock("@/lib/supabase/server", () => ({ createSupabaseServerClient: vi.fn() }));
vi.mock("@/hooks/use-realtime-stats", () => ({
  useRealtimeStats: () => ({ isConnected: false, realtimeEvents: [] }),
}));

beforeEach(() => vi.clearAllMocks());

it("normalizes the range once for both RPC parameter conventions and keeps activity at seven days", async () => {
  const client = createMockSupabaseClient();
  vi.mocked(createSupabaseServerClient).mockReturnValue(client);
  const app = "0194b560-0000-7000-8000-123456789abc";
  await Page({ searchParams: Promise.resolve({ app, from: "2025-12-20", to: "2025-12-01" }) });
  const from = "2025-12-01T00:00:00.000Z";
  const to = "2025-12-20T00:00:00.000Z";
  const day = { app_id_filter: app, start_date_filter: from, end_date_filter: to };
  const range = { p_app_id_filter: app, p_start_date_filter: from, p_end_date_filter: to };
  expect(client.from).toHaveBeenCalledWith("apps");
  expect(client.rpc).toHaveBeenCalledWith("get_latest_app_version", day);
  expect(client.rpc).toHaveBeenCalledWith("get_daily_report_counts", day, { count: "exact" });
  for (const name of [
    "get_report_counts",
    "get_os_version_distribution",
    "get_cpu_architecture_distribution",
    "get_ram_distribution",
    "get_cpu_cores_distribution",
  ]) {
    expect(client.rpc).toHaveBeenCalledWith(name, range);
  }
  for (const name of ["get_top_models", "get_language_distribution"]) {
    expect(client.rpc).toHaveBeenCalledWith(name, { ...range, p_limit_count: 10 });
  }
  expect(client.rpc).toHaveBeenCalledWith(
    "get_version_adoption_timeline",
    { ...range, p_top_versions: 5 },
    { count: "exact" },
  );
  expect(client.rpc).toHaveBeenCalledWith("get_hourly_activity_pattern", {
    ...range,
    p_start_date_filter: "2025-12-14T00:00:00.000Z",
  });
});

it("converts each aggregate into the chart labels and numeric series the dashboard consumes", async () => {
  vi.mocked(createSupabaseServerClient).mockReturnValue(createMockSupabaseClient());
  const data = await getDashboardData("all", undefined);
  expect(data).toMatchObject({
    kpis: { unique_installs: 3, reports_this_period: 4, latest_version: "2.0.0" },
    os_breakdown: [{ name: "macOS 14.0", Users: 3 }],
    cpu_breakdown: [{ name: "Intel", Users: 1 }],
    language_breakdown: [{ name: "en", Users: 3 }],
    ram_breakdown: [{ name: "8 GB", Users: 2 }],
    cpu_cores_breakdown: [{ name: "8 cores", Users: 1 }],
    top_models: [{ model: "Macmini9,1", count: 2 }],
    hourly_activity: [{ hour: "12:00", Activity: 1.5 }],
  });
  expect(data.reports_timeseries).toHaveLength(30);
  expect(data.reports_timeseries.every((row) => row.Reports === 0)).toBe(true);
});

it("renders real results and the empty version panel for invalid date filters", async () => {
  vi.mocked(createSupabaseServerClient).mockReturnValue(createMockSupabaseClient());
  render(await Page({ searchParams: Promise.resolve({ from: "invalid", to: "invalid" }) }));
  expect(screen.getByRole("cell", { name: "Macmini9,1" })).toBeInTheDocument();
  expect(screen.getByText("2.0.0")).toBeInTheDocument();
  expect(screen.getByText("No data for selected period.")).toBeInTheDocument();
});

it("renders per-section errors without treating failed queries as empty results", async () => {
  vi.mocked(createSupabaseServerClient).mockReturnValue(
    createMockSupabaseClient({ error: "Unavailable" }),
  );
  render(await Page({}));
  expect(screen.getByText("Could not load app list.")).toBeInTheDocument();
  expect(screen.getByText("Could not load report data.")).toBeInTheDocument();
  expect(screen.getByText("Could not load CPU architecture data.")).toBeInTheDocument();
  expect(screen.getByText("Could not load OS distribution.")).toBeInTheDocument();
  expect(screen.getByText("Could not load top models data.")).toBeInTheDocument();
  expect(screen.getAllByText("Error")).toHaveLength(3);
  expect(screen.queryByText("No data for selected period.")).not.toBeInTheDocument();
});
