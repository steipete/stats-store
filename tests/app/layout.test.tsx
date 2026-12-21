import { Analytics } from "@vercel/analytics/next";
import { ThemeProvider } from "next-themes";
import { afterEach, expect, it, vi } from "vitest";
import RootLayout, { metadata } from "@/app/layout";

vi.mock("next/font/google", () => ({
  Fraunces: () => ({ variable: "fraunces" }),
  Spline_Sans_Mono: () => ({ variable: "spline-mono" }),
}));

afterEach(() => vi.unstubAllEnvs());

it.each([undefined, "0", "true", "1"])("keeps analytics opt-in with the flag set to %s", (flag) => {
  vi.stubEnv("NEXT_PUBLIC_ENABLE_VERCEL_ANALYTICS", flag);
  const content = <main>Test content</main>;
  const layout = RootLayout({ children: content });
  expect(layout.type).toBe("html");
  expect(layout.props).toMatchObject({ lang: "en", suppressHydrationWarning: true });
  const [, body] = layout.props.children;
  expect(body.type).toBe("body");
  const [theme, analytics] = body.props.children;
  expect(theme.type).toBe(ThemeProvider);
  expect(theme.props).toMatchObject({
    attribute: "class",
    defaultTheme: "system",
    enableSystem: true,
    disableTransitionOnChange: true,
  });
  expect(theme.props.children).toBe(content);
  expect(analytics?.type).toBe(flag === "1" ? Analytics : undefined);
});

it("publishes the site title and author", () => {
  expect(metadata.title).toEqual({
    default: `stats.store - ${metadata.description}`,
    template: "%s | stats.store",
  });
  expect(metadata.authors).toEqual([{ name: "Peter Steinberger", url: "https://steipete.me" }]);
  expect(metadata.creator).toBe("Peter Steinberger");
  expect(metadata.publisher).toBe("Peter Steinberger");
});
