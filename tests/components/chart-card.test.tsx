import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { ChartCard } from "@/components/chart-card";

it("keeps the panel header and height while showing errors ahead of empty states", () => {
  const props = { num: "01", title: "Reports", height: "h-80", children: <p>Series</p> };
  const { rerender } = render(<ChartCard {...props} error="Unavailable" empty />);
  expect(screen.getByRole("heading", { name: "Reports" })).toBeInTheDocument();
  expect(screen.getByText("Unavailable").parentElement).toHaveClass("h-80");
  expect(screen.queryByText("Series")).not.toBeInTheDocument();
  rerender(<ChartCard {...props} empty />);
  expect(screen.getByText("No data for selected period.")).toBeInTheDocument();
  rerender(<ChartCard {...props} empty={false} />);
  expect(screen.getByText("Series")).toBeInTheDocument();
});
