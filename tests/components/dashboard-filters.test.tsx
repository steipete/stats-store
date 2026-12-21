import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useRouter, useSearchParams } from "next/navigation";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { DashboardFilters } from "../../components/dashboard-filters";

// Mock next/navigation
vi.mock("next/navigation", () => ({
  useRouter: vi.fn(),
  useSearchParams: vi.fn(),
}));

function expectLastPushParams(
  mockPush: ReturnType<typeof vi.fn>,
  expected: Record<string, string | undefined>,
) {
  const lastCall = mockPush.mock.calls.at(-1);
  expect(lastCall).toBeTruthy();
  const pushedUrl = String(lastCall?.[0] ?? "");

  expect(pushedUrl.startsWith("/?")).toBe(true);

  const query = pushedUrl.split("?")[1] ?? "";
  const params = new URLSearchParams(query);

  const actual = Object.fromEntries(
    Object.keys(expected).map((key) => [
      key,
      params.has(key) ? (params.get(key) ?? undefined) : undefined,
    ]),
  );

  expect(actual).toEqual(expected);
}

describe("DashboardFilters", () => {
  const mockPush = vi.fn();
  let mockSearchParams = new URLSearchParams();

  const mockApps = [
    { id: "1", name: "App One" },
    { id: "2", name: "App Two" },
    { id: "3", name: "App Three" },
  ];

  beforeEach(() => {
    vi.clearAllMocks();
    mockSearchParams = new URLSearchParams();
    vi.mocked(useRouter).mockReturnValue({ push: mockPush } as unknown as ReturnType<
      typeof useRouter
    >);
    vi.mocked(useSearchParams).mockReturnValue(
      mockSearchParams as unknown as ReturnType<typeof useSearchParams>,
    );
  });

  describe("app filter rendering", () => {
    it("renders with all apps option", () => {
      render(<DashboardFilters apps={mockApps} currentAppId="all" />);

      const select = screen.getByRole("combobox");
      expect(select).toBeInTheDocument();
      expect(screen.getByText("All Apps")).toBeInTheDocument();
      expect(screen.getByText("App One")).toBeInTheDocument();
      expect(screen.getByText("App Two")).toBeInTheDocument();
      expect(screen.getByText("App Three")).toBeInTheDocument();
    });

    it("selects current app correctly", () => {
      render(<DashboardFilters apps={mockApps} currentAppId="2" />);

      const select = screen.getByRole("combobox") as HTMLSelectElement;
      expect(select.value).toBe("2");
    });

    it('defaults to "all" when no currentAppId', () => {
      render(<DashboardFilters apps={mockApps} currentAppId="" />);

      const select = screen.getByRole("combobox") as HTMLSelectElement;
      expect(select.value).toBe("all");
    });

    it("renders error state when appsError is provided", () => {
      render(<DashboardFilters apps={null} currentAppId="all" appsError="Failed to load apps" />);

      expect(screen.getByText("Failed to load apps")).toBeInTheDocument();
      expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
    });

    it('renders only "All Apps" option when no apps', () => {
      render(<DashboardFilters apps={[]} currentAppId="all" />);

      const select = screen.getByRole("combobox");
      expect(select).toBeInTheDocument();
      expect(screen.getByText("All Apps")).toBeInTheDocument();
      // Should not show other apps
      expect(screen.queryByText("App One")).not.toBeInTheDocument();
    });

    it("handles null apps gracefully", () => {
      render(<DashboardFilters apps={null} currentAppId="all" />);

      // Should show the select with just "All Apps" option
      const select = screen.getByRole("combobox");
      expect(select).toBeInTheDocument();
      expect(screen.getByText("All Apps")).toBeInTheDocument();
    });
  });

  describe("app filter interactions", () => {
    it("handles app selection change", async () => {
      const user = userEvent.setup();
      render(<DashboardFilters apps={mockApps} currentAppId="all" />);

      const select = screen.getByRole("combobox");
      await user.selectOptions(select, "2");

      expect(mockPush).toHaveBeenCalledTimes(1);
      expectLastPushParams(mockPush, { app: "2" });
    });

    it('removes app param when selecting "all"', async () => {
      const user = userEvent.setup();
      mockSearchParams.set("app", "2");
      render(<DashboardFilters apps={mockApps} currentAppId="2" />);

      const select = screen.getByRole("combobox");
      await user.selectOptions(select, "all");

      expect(mockPush).toHaveBeenCalledTimes(1);
      expectLastPushParams(mockPush, { app: undefined });
    });

    it("preserves other query params when changing app", async () => {
      const user = userEvent.setup();
      mockSearchParams.set("from", "2024-01-01");
      mockSearchParams.set("to", "2024-01-31");
      render(<DashboardFilters apps={mockApps} currentAppId="all" />);

      const select = screen.getByRole("combobox");
      await user.selectOptions(select, "1");

      expect(mockPush).toHaveBeenCalledTimes(1);
      expectLastPushParams(mockPush, { app: "1", from: "2024-01-01", to: "2024-01-31" });
    });
  });

  describe("date range picker", () => {
    it("renders with current date range", () => {
      const dateRange = {
        from: "2024-01-01",
        to: "2024-01-31",
      };
      render(<DashboardFilters apps={mockApps} currentAppId="all" currentDateRange={dateRange} />);

      expect(screen.getByLabelText(/from/i)).toHaveValue("2024-01-01");
      expect(screen.getByLabelText(/to/i)).toHaveValue("2024-01-31");
    });

    it("updates URL params on date change", async () => {
      render(<DashboardFilters apps={mockApps} currentAppId="all" currentDateRange={undefined} />);

      fireEvent.change(screen.getByLabelText(/from/i), { target: { value: "2024-01-01" } });
      expect(mockPush).toHaveBeenCalledTimes(1);
      expectLastPushParams(mockPush, { from: "2024-01-01", to: "2024-01-01" });

      fireEvent.change(screen.getByLabelText(/to/i), { target: { value: "2024-01-31" } });
      expect(mockPush).toHaveBeenCalledTimes(2);
      expectLastPushParams(mockPush, { from: "2024-01-01", to: "2024-01-31" });
    });

    it("treats single-day range as from=to", async () => {
      const dateRange = {
        from: "2024-01-15",
        to: undefined,
      };

      render(<DashboardFilters apps={mockApps} currentAppId="all" currentDateRange={dateRange} />);

      expect(screen.getByLabelText(/from/i)).toHaveValue("2024-01-15");
      expect(screen.getByLabelText(/to/i)).toHaveValue("2024-01-15");
    });
  });

  it("collapses an empty end to one day and clears both dates when start is removed", () => {
    mockSearchParams.set("app", "2");
    render(
      <DashboardFilters
        apps={mockApps}
        currentAppId="2"
        currentDateRange={{ from: "2024-01-01", to: "2024-01-31" }}
      />,
    );
    fireEvent.change(screen.getByLabelText("To"), { target: { value: "" } });
    expectLastPushParams(mockPush, { app: "2", from: "2024-01-01", to: "2024-01-01" });
    expect(screen.getByLabelText("To")).toHaveValue("2024-01-01");
    fireEvent.change(screen.getByLabelText("From"), { target: { value: "" } });
    expectLastPushParams(mockPush, { app: "2", from: undefined, to: undefined });
    expect(screen.getByLabelText("To")).toHaveValue("");
  });

  it("initializes an empty range from the end date and follows navigation", () => {
    const { rerender } = render(<DashboardFilters apps={mockApps} currentAppId="all" />);
    fireEvent.change(screen.getByLabelText("To"), { target: { value: "2024-02-29" } });
    expectLastPushParams(mockPush, { from: "2024-02-29", to: "2024-02-29" });
    rerender(
      <DashboardFilters
        apps={mockApps}
        currentAppId="all"
        currentDateRange={{ from: "2024-01-01", to: "2024-02-01" }}
      />,
    );
    expect(screen.getByLabelText("From")).toHaveValue("2024-01-01");
    expect(screen.getByLabelText("To")).toHaveValue("2024-02-01");
  });
});
