import { render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { ClientBarChart } from "@/components/client-bar-chart";
import { ClientDonutChart } from "@/components/client-donut-chart";
import { ClientLineChart } from "@/components/client-line-chart";
import { seriesColor } from "@/lib/chart-theme";

afterEach(() => vi.restoreAllMocks());

it("waits for a nonzero layout before drawing", () => {
  render(
    <ClientLineChart
      data={[{ date: "Jan 01", Reports: 1 }]}
      index="date"
      categories={["Reports"]}
    />,
  );
  expect(screen.getByTestId("line-chart").querySelector("svg")).toBeNull();
});

it("draws labeled line and bar series once their containers have dimensions", async () => {
  const measure = HTMLElement.prototype.getBoundingClientRect;
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (
    this: HTMLElement,
  ) {
    return this.dataset.testid?.endsWith("-chart")
      ? new DOMRect(0, 0, 480, 240)
      : measure.call(this);
  });
  render(
    <>
      <ClientLineChart
        data={[
          { date: "Jan 01", Reports: 1 },
          { date: "Jan 02", Reports: 2 },
        ]}
        index="date"
        categories={["Reports"]}
      />
      <ClientBarChart data={[{ name: "macOS 14", Users: 3 }]} layout="vertical" />
      <ClientBarChart data={[{ name: "4 cores", Users: 1 }]} />
    </>,
  );
  await waitFor(() =>
    expect(screen.getByTestId("line-chart").querySelector("linearGradient")).toBeInTheDocument(),
  );
  for (const label of ["Jan 01", "macOS 14", "4 cores"])
    expect(await screen.findByText(label)).toBeInTheDocument();
});

it("limits the donut legend to six entries but counts all slices in percentages", () => {
  const data = Array.from({ length: 8 }, (_, index) => ({
    name: `Model ${index}`,
    Users: index === 0 ? 7 : 1,
  }));
  const { rerender } = render(<ClientDonutChart data={data} />);
  expect(screen.getAllByRole("listitem")).toHaveLength(6);
  expect(screen.getByText("50%")).toBeInTheDocument();
  expect(screen.queryByText("Model 6")).not.toBeInTheDocument();
  expect(seriesColor(5)).toBe(seriesColor(0));
  rerender(<ClientDonutChart data={[{ name: "None", Users: 0 }]} />);
  expect(screen.queryByRole("list")).not.toBeInTheDocument();
});
