import { createHash } from "node:crypto";

export function mapCpuTypeToArch(cputype: string | null | undefined): string | undefined {
  if (!cputype) {
    return undefined;
  }
  if (cputype === "16777228") {
    return "arm64";
  }
  if (cputype === "16777223") {
    return "x86_64";
  }
  return "unknown";
}

export function parseTelemetryInteger(value: unknown): number | null {
  if (typeof value !== "string" && typeof value !== "number") return null;
  if (typeof value === "string" && !/^[+-]?\d+$/.test(value.trim())) return null;
  const number = Number(value);
  return Number.isInteger(number) && number >= 0 && number <= 2147483647 ? number : null;
}

export function getRequestIp(request: Pick<Request, "headers">): string {
  return (
    request.headers.get("x-forwarded-for")?.split(",")[0].trim() ||
    request.headers.get("x-real-ip") ||
    "unknown_ip"
  );
}

export function createReportIdentity(ip: string, receivedAt: Date) {
  const timestamp = receivedAt.toISOString();
  return {
    received_at: timestamp,
    ip_hash: createHash("sha256")
      .update(ip + timestamp.slice(0, 10))
      .digest("hex"),
  };
}
