#!/usr/bin/env node

import assert from "node:assert";
import { describe, test } from "node:test";

const BASE_URL = process.env.TEST_URL ?? "http://localhost:3000";

async function fetchAppcast(path, params = {}, headers = {}) {
  const url = new URL(`/api/v1/appcast/${path}`, BASE_URL);
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined) {
      url.searchParams.append(key, value);
    }
  });

  const response = await fetch(url, {
    headers: {
      Accept: "application/xml",
      ...headers,
    },
    method: "GET",
  });

  return {
    body: await response.text(),
    headers: Object.fromEntries(response.headers),
    status: response.status,
  };
}

void describe("Appcast Proxy Integration Tests", () => {
  void test("should handle request with all Sparkle parameters", async () => {
    const result = await fetchAppcast(
      "appcast.xml",
      {
        appName: "Vibe Tunnel",
        appVersion: "123",
        cpu64bit: "1",
        cpuFreqMHz: "2400",
        cpusubtype: "2",
        cputype: "16777228",
        lang: "en",
        model: "MacBookPro17,1",
        ncpu: "8",
        osVersion: "14.0",
        ramMB: "16384",
      },
      {
        "User-Agent": "Vibe Tunnel/1.0.0 Sparkle/2.0.0",
      },
    );

    assert.strictEqual(result.status, 200, "Should return 200 OK");
    assert.ok(result.headers["content-type"]?.includes("xml"), "Should return XML content");
  });

  void test("should handle request with only User-Agent (most common)", async () => {
    const result = await fetchAppcast(
      "appcast.xml",
      {},
      {
        "User-Agent": "Vibe Tunnel/1.2.0 Sparkle/2.0.0",
      },
    );

    assert.strictEqual(result.status, 200, "Should return 200 OK with just User-Agent");
  });

  void test("should handle legacy bundleIdentifier parameter", async () => {
    const result = await fetchAppcast(
      "appcast-prerelease.xml",
      {
        bundleIdentifier: "com.amantus.vibetunnel",
        bundleShortVersionString: "1.0.0-beta",
        cputype: "16777228",
        lang: "en",
        model: "MacBookPro17,1",
        ncpu: "8",
        osVersion: "14.0",
        ramMB: "16384",
      },
      {
        "User-Agent": "Vibe Tunnel/1.0.0-beta Sparkle/2.0.0",
      },
    );

    assert.strictEqual(result.status, 200, "Should support legacy bundleIdentifier");
  });

  void test("should return 400 when no identification provided", async () => {
    const result = await fetchAppcast("appcast.xml", {}, {});

    assert.strictEqual(result.status, 400, "Should return 400 Bad Request");
    assert.ok(result.body.includes("Missing app identifier"), "Should indicate missing identifier");
  });

  void test("should return 404 for unknown app", async () => {
    const result = await fetchAppcast(
      "appcast.xml",
      {
        appName: "UnknownApp",
        appVersion: "1.0",
      },
      {
        "User-Agent": "UnknownApp/1.0 Sparkle/2.0.0",
      },
    );

    assert.strictEqual(result.status, 404, "Should return 404 for unknown app");
  });

  void test("should handle different User-Agent formats", async () => {
    const testCases = [
      "MyApp/2.1.3 Sparkle/2.0.0",
      "Another App/1.0.0-beta Sparkle/2.1.0",
      "SimpleApp/1.0",
      "App With Spaces/3.2.1 Sparkle/2.0.0",
    ];

    for (const userAgent of testCases) {
      const result = await fetchAppcast(
        "appcast.xml",
        {},
        {
          "User-Agent": userAgent,
        },
      );

      assert.ok(
        [200, 404].includes(result.status),
        `Expected a registry lookup for ${userAgent}, got ${result.status}`,
      );
    }
  });
});
