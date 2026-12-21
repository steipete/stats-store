import { expect, it } from "vitest";
import { cn } from "@/lib/utils";

it("combines nested classes, object flags and optional values", () => {
  expect(cn()).toBe("");
  expect(
    cn("base", undefined, false, "", ["flex", ["gap-2"]], { active: true, hidden: false }),
  ).toBe("base flex gap-2 active");
});

it("merges conflicting utilities within each variant", () => {
  expect(cn("p-4 bg-red-500 hover:bg-blue-500 md:p-6", "p-2 hover:bg-blue-600")).toBe(
    "bg-red-500 md:p-6 p-2 hover:bg-blue-600",
  );
  expect(cn("w-full", "w-[50px]", "!p-4", "!p-2")).toBe("w-[50px] !p-2");
});
