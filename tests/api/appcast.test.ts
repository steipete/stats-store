import { createServer } from "node:http";
import { once } from "node:events";
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GET } from "@/app/api/v1/appcast/[...path]/route";

const registry = vi.hoisted(() => ({
  eq: vi.fn().mockReturnThis(),
  or: vi.fn().mockReturnThis(),
  select: vi.fn().mockReturnThis(),
  maybeSingle: vi.fn(),
  insert: vi.fn(),
}));
vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: () => ({ from: () => registry }),
}));
vi.mock("next/server", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/server")>()),
  after: (callback: () => Promise<void>) => void callback(),
}));

const xml = '<?xml version="1.0"?><rss><channel><item/></channel></rss>';
const base = "https://example.com/updates";
const github = "https://github.com/owner/repo";
const raw = "https://raw.githubusercontent.com/owner/repo/refs/heads/main";
const stable = "appcast.xml";
const beta = "appcast-beta.xml";
const prerelease = "appcast-prerelease.xml";

function register(url: string | null) {
  registry.maybeSingle.mockResolvedValue({
    data: { id: "test-app", appcast_base_url: url },
    error: null,
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  register(github);
  registry.insert.mockResolvedValue({ error: null });
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => new Response(xml, { headers: { "Content-Type": "application/xml" } })),
  );
});
afterEach(() => vi.unstubAllGlobals());

function request(path = stable, query = "bundleIdentifier=com.example.app", userAgent?: string) {
  return GET(
    new NextRequest(`http://localhost/api/v1/appcast/${path}?${query}`, {
      headers: userAgent ? { "User-Agent": userAgent } : {},
    }),
    { params: Promise.resolve({ path: path.split("/") }) },
  );
}

describe("upstream selection", () => {
  it.each([
    [github, prerelease, `${raw}/${prerelease}`],
    [github, "updates/stable/appcast.xml", `${raw}/updates/stable/appcast.xml`],
    [base, "sparkle.xml", `${base}/sparkle.xml`],
    [`${base}/${stable}`, stable, `${base}/${stable}`],
    [`${base}/${stable}`, beta, `${base}/${beta}`],
    [`${base}/${prerelease}`, stable, `${base}/${stable}`],
    [`${base}/${beta}`, stable, `${base}/${stable}`],
    [`${base}/${beta}?channel=main`, stable, `${base}/${stable}?channel=main`],
    [`${base}/${beta}#stable/`, stable, `${base}/${stable}#stable/`],
    [`${base}/releases.xml`, beta, `${base}/${beta}`],
    [`${base}/releases.xml?feed=1`, beta, `${base}/${beta}?feed=1`],
  ])("maps %s and %s to %s", async (url, path, expected) => {
    register(url);
    expect((await request(path)).status).toBe(200);
    expect(fetch).toHaveBeenCalledWith(expected, expect.any(Object));
  });

  it.each([
    "releases.xml",
    "appcast-enterprise.xml",
    "appcast-enterprise.xml?feed=1",
    "Appcast-Beta.xml",
    "releases.xml?redirect=https://cdn.example/",
  ])("preserves the configured stable feed %s", async (filename) => {
    const url = `${base}/${filename}`;
    register(url);
    expect((await request()).status).toBe(200);
    expect(fetch).toHaveBeenCalledWith(url, expect.any(Object));
  });
});

describe("Sparkle identification and profile", () => {
  it.each([
    ["MyApp/2.1.3 Sparkle/2.0.0", "MyApp", "2.1.3"],
    ["Another App/1.0.0-beta Sparkle/2.1.0", "Another App", "1.0.0-beta"],
    ["SimpleApp/1.0", "SimpleApp", "1.0"],
  ])("extracts the name and version from %s", async (agent, name, version) => {
    const response = await request(stable, "", agent);
    expect(await response.text()).toBe(xml);
    expect(registry.or).toHaveBeenCalledWith(`display_name.eq."${name}",name.eq."${name}"`);
    expect(registry.insert).toHaveBeenCalledWith(
      expect.objectContaining({ app_id_source: "userAgent", app_version: version }),
    );
  });

  it.each([
    "bundleIdentifier=",
    "bundleIdentifier=%20",
    "bundleIdentifier",
    "appName=",
    "appName=%09",
    "appName",
    "appName=One&appName=Two",
  ])(
    "rejects ambiguous or blank identifiers before falling back to a User-Agent: %s",
    async (query) => {
      const response = await request(stable, query, "Fixture/2.0 Sparkle/2.0");
      expect(response.status).toBe(400);
      expect(await response.json()).toEqual({
        error: expect.stringContaining(query.split("=")[0]),
      });
      expect(registry.select).not.toHaveBeenCalled();
      expect(registry.insert).not.toHaveBeenCalled();
      expect(fetch).not.toHaveBeenCalled();
    },
  );

  it("uses bundle identification and the legacy display version ahead of the user agent", async () => {
    const response = await request(
      stable,
      "bundleIdentifier=com.priority.app&appName=Other&bundleShortVersionString=2.0&bundleVersion=33",
      "Third/1.0",
    );
    expect(response.status).toBe(200);
    expect(registry.eq).toHaveBeenCalledWith("bundle_identifier", "com.priority.app");
    expect(registry.or).not.toHaveBeenCalled();
    expect(registry.insert).toHaveBeenCalledWith(
      expect.objectContaining({ app_id_source: "bundleIdentifier", app_version: "2.0" }),
    );
  });

  it("maps Sparkle profile fields and prefers the explicit app name and version", async () => {
    const response = await request(
      stable,
      "appName=MyApp&appVersion=123&osVersion=14.0&cpu64bit=1&cputype=16777228&cpusubtype=2&model=MacBookPro17,1&ncpu=8&cpuFreqMHz=2400&lang=en&ramMB=16384",
      "Other/2.1.3 Sparkle/2.0.0",
    );
    expect(response.status).toBe(200);
    expect(registry.or).toHaveBeenCalledWith('display_name.eq."MyApp",name.eq."MyApp"');
    expect(registry.insert).toHaveBeenCalledWith(
      expect.objectContaining({
        app_id: "test-app",
        app_id_source: "appName",
        app_version: "123",
        cpu_64bit: true,
        cpu_freq_mhz: 2400,
        cpu_subtype: "2",
        cpu_type_raw: "16777228",
        cpu_arch: "arm64",
        os_version: "14.0",
        model_identifier: "MacBookPro17,1",
        core_count: 8,
        language: "en",
        ram_mb: 16384,
      }),
    );
  });
});

describe("feed delivery", () => {
  it("distinguishes missing identifiers, unknown apps and unconfigured feeds", async () => {
    const missing = await request(stable, "");
    expect(missing.status).toBe(400);
    expect(await missing.json()).toEqual({
      error: "Missing app identifier in parameters or User-Agent",
    });
    registry.maybeSingle.mockResolvedValueOnce({ data: null, error: null });
    const unknown = await request();
    expect(unknown.status).toBe(404);
    expect(await unknown.json()).toEqual({ error: "Application not found" });
    register(null);
    const unconfigured = await request();
    expect(unconfigured.status).toBe(404);
    expect(await unconfigured.json()).toEqual({
      error: "Appcast URL not configured for this application",
    });
    expect(fetch).not.toHaveBeenCalled();
  });

  it("distinguishes upstream HTTP and transport failures", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(new Response(null, { status: 404 }));
    const missing = await request();
    expect(missing.status).toBe(502);
    expect(await missing.json()).toEqual({ error: "Failed to fetch appcast" });
    vi.mocked(fetch).mockRejectedValueOnce(new Error("Network error"));
    const failure = await request();
    expect(failure.status).toBe(500);
    expect(await failure.json()).toEqual({ error: "Internal server error" });
  });

  it("passes through XML and validators even if telemetry fails", async () => {
    const modified = "Wed, 01 Jan 2025 00:00:00 GMT";
    registry.insert.mockResolvedValueOnce({ error: { message: "Insert failed" } });
    vi.mocked(fetch).mockResolvedValueOnce(
      new Response(xml, {
        headers: { "Content-Type": "application/xml", ETag: '"123456"', "Last-Modified": modified },
      }),
    );
    const response = await request();
    expect(response.status).toBe(200);
    expect(await response.text()).toBe(xml);
    expect(response.headers.get("Content-Type")).toBe("application/xml");
    expect(response.headers.get("X-Content-Type-Options")).toBe("nosniff");
    expect(response.headers.get("Last-Modified")).toBe(modified);
    expect(response.headers.get("ETag")).toBe('"123456"');
    expect(registry.insert).toHaveBeenCalledOnce();
  });

  async function fetchSibling(type: string, body: string, path = stable) {
    vi.unstubAllGlobals();
    const paths: string[] = [];
    const server = createServer((req, res) => {
      paths.push(req.url ?? "");
      res.setHeader("Content-Type", type);
      res.end(body);
    });
    server.listen(0, "127.0.0.1");
    await once(server, "listening");
    try {
      const address = server.address();
      if (!address || typeof address === "string") throw new Error("Missing HTTP address");
      register(`http://127.0.0.1:${address.port}/updates/${prerelease}`);
      const response = await request(path);
      expect(paths).toEqual([`/updates/${path}`]);
      return response;
    } finally {
      await server[Symbol.asyncDispose]();
    }
  }

  it.each([
    ["application/xml", "<stable></stable>", "application/xml"],
    ["application/rss+xml; charset=utf-8", xml, "application/rss+xml; charset=utf-8"],
    [
      "text/plain; charset=utf-8",
      '<?xml version="1.0"?><rss><html:script xmlns:html="http://www.w3.org/1999/xhtml">alert(1)</html:script></rss>',
      "application/xml; charset=utf-8",
    ],
  ])("serves the stable XML sibling over HTTP (%s)", async (type, body, expected) => {
    const response = await fetchSibling(type, body);
    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Type")).toBe(expected);
    expect(response.headers.get("X-Content-Type-Options")).toBe("nosniff");
    expect(response.headers.get("Content-Security-Policy")).toBe("sandbox; default-src 'none'");
    expect(await response.text()).toBe(body);
  });

  it.each([
    [
      "page.html",
      "text/html; charset=utf-8",
      "<!doctype html><html><script>alert(1)</script></html>",
    ],
    ["README.md", "text/plain; charset=utf-8", "<!doctype html><html><body>notes</body></html>"],
  ])("rejects HTML from the upstream (%s)", async (path, type, body) => {
    const response = await fetchSibling(type, body, path);
    expect(response.status).toBe(502);
    expect(response.headers.get("Content-Type")).not.toContain("text/html");
    expect(await response.json()).toEqual({ error: "Upstream appcast is not XML" });
  });
});
