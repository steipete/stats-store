import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { KpiCard } from "@/components/kpi-card";

it.each(["users", "cube", "tag"] as const)(
  "renders the %s metric and swaps its icon on failure",
  (iconName) => {
    const props = { title: "Reports", iconName, tooltip: "Checks received" };
    const { rerender } = render(<KpiCard {...props} value={0} />);
    const group = screen.getByRole("group", { name: "Reports" });
    expect(group).toHaveAttribute("tabindex", "0");
    expect(screen.getByText("0")).toBeInTheDocument();
    const path = group.querySelector("svg path")?.getAttribute("d");
    expect(path).toBeTruthy();
    rerender(<KpiCard {...props} value="Error" error />);
    expect(group).toHaveClass("text-destructive");
    expect(group.querySelector("svg path")?.getAttribute("d")).not.toBe(path);
    expect(screen.getByText("Error")).toBeInTheDocument();
  },
);

it("shows the custom contents without an empty metric or unnecessary tab stop", () => {
  const { container, rerender } = render(
    <KpiCard className="custom" value="">
      <span>Details</span>
    </KpiCard>,
  );
  expect(container.firstChild).toHaveClass("custom");
  expect(container.firstChild).not.toHaveAttribute("tabindex");
  expect(screen.getByText("Details").parentElement).not.toHaveClass("mt-4");
  rerender(
    <KpiCard title="Reports" value="1,000">
      <span>Details</span>
    </KpiCard>,
  );
  expect(screen.getByText("1,000")).toHaveClass("mt-3");
  expect(screen.getByText("Details").parentElement).toHaveClass("mt-4");
});
