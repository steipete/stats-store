import { createChartBuckets } from "@/lib/dashboard/chart-buckets";
import { addUtcDays, normalizeDateRange, type DateRangeValue } from "@/lib/date-range";
import { normalizeAppId } from "@/lib/dashboard/filters";
import { getReportCounts } from "@/lib/dashboard/report-counts";
import { getSeriesRows } from "@/lib/dashboard/series-rows";
import { createSupabaseServerClient } from "@/lib/supabase/server";

type DistributionDataPoint = { name: string; Users: number };
type VersionAdoptionDataPoint = { date: string; [key: string]: string | number };
type DailyCountRow = { report_day: string; report_count: number };
type VersionAdoptionRow = { report_date: string; app_version: string; user_count: number };

export interface DashboardData {
  apps: { id: string; name: string }[];
  chart_bucket_days: number;
  appsError?: string;
  kpis: {
    unique_installs: number | string;
    reports_this_period: number | string;
    latest_version: string;
  };
  kpisError?: {
    unique_installs?: string;
    reports_this_period?: string;
    latest_version?: string;
  };
  reports_timeseries: { date: string; Reports: number }[];
  reports_timeseries_error?: string;
  os_breakdown: DistributionDataPoint[];
  os_breakdown_error?: string;
  cpu_breakdown: DistributionDataPoint[];
  cpu_breakdown_error?: string;
  top_models: { model: string; count: number }[];
  top_models_error?: string;
  language_breakdown: DistributionDataPoint[];
  language_breakdown_error?: string;
  ram_breakdown: DistributionDataPoint[];
  ram_breakdown_error?: string;
  cpu_cores_breakdown: DistributionDataPoint[];
  cpu_cores_breakdown_error?: string;
  version_adoption: VersionAdoptionDataPoint[];
  version_adoption_error?: string;
  hourly_activity: { hour: string; Activity: number }[];
  hourly_activity_error?: string;
}

function mapRows<Row, Point>(
  result: { data: Row[] | null; error: { message: string } | null },
  map: (row: Row) => Point,
  errorMessage: string,
): { data: Point[]; error?: string } {
  if (result.error) {
    console.error(errorMessage, result.error.message);
    return { data: [], error: errorMessage };
  }
  return { data: (result.data ?? []).map(map) };
}

function distribution<Key extends string>(
  result: {
    data: (Record<Key, string> & { user_count: number })[] | null;
    error: { message: string } | null;
  },
  key: Key,
  message: string,
  prefix = "",
) {
  return mapRows(
    result,
    (row) => ({ name: prefix + row[key], Users: Number(row.user_count) || 0 }),
    message,
  );
}

export async function getDashboardData(
  selectedAppIdParam: string | undefined,
  dateRange: DateRangeValue | undefined,
): Promise<DashboardData> {
  const supabase = createSupabaseServerClient();

  const selectedAppId = normalizeAppId(selectedAppIdParam);
  const { from: queryFromDay, to: queryToDay } = normalizeDateRange(dateRange);
  const p_app_id_filter = selectedAppId === "all" ? null : selectedAppId;
  const rpcParams = {
    p_app_id_filter,
    p_end_date_filter: queryToDay.toISOString(),
    p_start_date_filter: queryFromDay.toISOString(),
  };

  const dayParams = {
    app_id_filter: p_app_id_filter,
    end_date_filter: rpcParams.p_end_date_filter,
    start_date_filter: rpcParams.p_start_date_filter,
  };
  const topTen = { ...rpcParams, p_limit_count: 10 };

  const [
    appsRes,
    reportCountsRes,
    latestVersionRes,
    dailyCountsRes,
    osRes,
    cpuRes,
    modelRes,
    languageRes,
    ramRes,
    cpuCoresRes,
    versionRes,
    hourlyRes,
  ] = await Promise.all([
    supabase.from("apps").select("id, name").order("name"),
    getReportCounts(supabase, rpcParams),
    supabase.rpc("get_latest_app_version", dayParams),
    getSeriesRows<DailyCountRow>(supabase, "get_daily_report_counts", dayParams),
    supabase.rpc("get_os_version_distribution", rpcParams),
    supabase.rpc("get_cpu_architecture_distribution", rpcParams),
    supabase.rpc("get_top_models", topTen),
    supabase.rpc("get_language_distribution", topTen),
    supabase.rpc("get_ram_distribution", rpcParams),
    supabase.rpc("get_cpu_cores_distribution", rpcParams),
    getSeriesRows<VersionAdoptionRow>(supabase, "get_version_adoption_timeline", {
      ...rpcParams,
      p_top_versions: 5,
    }),
    supabase.rpc("get_hourly_activity_pattern", {
      ...rpcParams,
      p_start_date_filter: addUtcDays(queryToDay, -6).toISOString(),
    }),
  ]);

  if (appsRes.error) console.error("Error fetching apps:", appsRes.error.message);
  const counts = reportCountsRes.data;
  const countsError = counts ? undefined : "Could not load report counts.";
  if (!counts) console.error(countsError, reportCountsRes.error?.message);
  if (latestVersionRes.error)
    console.error("Error fetching latest app version:", latestVersionRes.error.message);

  const buckets = createChartBuckets(queryFromDay, queryToDay);
  let reportsTimeseries: DashboardData["reports_timeseries"] = [];
  let reportsTimeseriesErrorMessage: string | undefined;
  if (dailyCountsRes.error) {
    console.error("Error fetching daily report counts (RPC):", dailyCountsRes.error.message);
    reportsTimeseriesErrorMessage = "Could not load report data.";
  } else if (dailyCountsRes.data) {
    const counts = buckets.labels.map(() => 0);
    for (const row of dailyCountsRes.data) {
      const index = buckets.index(row.report_day);
      if (index !== undefined) counts[index] += Number(row.report_count) || 0;
    }
    reportsTimeseries = buckets.labels.map((date, index) => ({ date, Reports: counts[index] }));
  }

  const os = distribution(osRes, "os_version_name", "Could not load OS distribution.", "macOS ");
  const cpu = distribution(cpuRes, "cpu_arch_name", "Could not load CPU architecture data.");
  const languages = distribution(
    languageRes,
    "language_name",
    "Could not load language distribution.",
  );
  const ram = distribution(ramRes, "ram_gb", "Could not load RAM distribution.");
  const cores = distribution(cpuCoresRes, "core_count", "Could not load CPU cores distribution.");
  const models = mapRows(
    modelRes,
    (row: { model_name: string; report_count: number }) => ({
      count: Number(row.report_count) || 0,
      model: row.model_name,
    }),
    "Could not load top models data.",
  );
  const hourly = mapRows(
    hourlyRes,
    (row: { hour_of_day: number; avg_reports: number }) => ({
      Activity: Number(row.avg_reports) || 0,
      hour: `${row.hour_of_day}:00`,
    }),
    "Could not load activity pattern.",
  );

  let versionAdoption: VersionAdoptionDataPoint[] = [];
  let versionAdoptionErrorMessage: string | undefined;
  if (versionRes.error) {
    console.error("Error fetching version adoption (RPC):", versionRes.error.message);
    versionAdoptionErrorMessage = "Could not load version adoption data.";
  } else if (versionRes.data) {
    const versionsByBucket = new Map<number, Map<string, number>>();
    const allVersions = new Set<string>();

    for (const row of versionRes.data) {
      const index = buckets.index(row.report_date);
      if (index === undefined) continue;
      const perBucket = versionsByBucket.get(index) ?? new Map<string, number>();
      const version = `Version ${row.app_version}`;
      perBucket.set(version, (perBucket.get(version) ?? 0) + (Number(row.user_count) || 0));
      versionsByBucket.set(index, perBucket);
      allVersions.add(version);
    }

    versionAdoption = [...versionsByBucket.entries()]
      .toSorted(([a], [b]) => a - b)
      .map(([index, versions]) => ({
        date: buckets.labels[index],
        ...Object.fromEntries(
          [...allVersions].map((version) => [version, versions.get(version) ?? 0]),
        ),
      }));
  }

  return {
    apps: appsRes.error ? [] : (appsRes.data ?? []),
    appsError: appsRes.error ? "Could not load app list." : undefined,
    chart_bucket_days: buckets.bucketDays,
    kpis: {
      unique_installs: counts?.unique_client_days ?? "Error",
      reports_this_period: counts?.total_reports ?? "Error",
      latest_version: latestVersionRes.error ? "Error" : latestVersionRes.data || "N/A",
    },
    kpisError: {
      unique_installs: countsError,
      reports_this_period: countsError,
      latest_version: latestVersionRes.error ? "Could not load latest version." : undefined,
    },
    reports_timeseries: reportsTimeseries,
    reports_timeseries_error: reportsTimeseriesErrorMessage,
    version_adoption: versionAdoption,
    version_adoption_error: versionAdoptionErrorMessage,
    os_breakdown: os.data,
    os_breakdown_error: os.error,
    cpu_breakdown: cpu.data,
    cpu_breakdown_error: cpu.error,
    cpu_cores_breakdown: cores.data,
    cpu_cores_breakdown_error: cores.error,
    hourly_activity: hourly.data,
    hourly_activity_error: hourly.error,
    language_breakdown: languages.data,
    language_breakdown_error: languages.error,
    ram_breakdown: ram.data,
    ram_breakdown_error: ram.error,
    top_models: models.data,
    top_models_error: models.error,
  };
}
