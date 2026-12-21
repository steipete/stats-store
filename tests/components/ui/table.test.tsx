import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

it("preserves table semantics and caller styling for model counts", () => {
  render(
    <Table className="custom">
      <TableHeader>
        <TableRow>
          <TableHead>Model identifier</TableHead>
          <TableHead className="text-right">Count</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        <TableRow>
          <TableCell>Macmini9,1</TableCell>
          <TableCell className="py-2.5 text-right">12</TableCell>
        </TableRow>
      </TableBody>
    </Table>,
  );
  expect(screen.getByRole("table")).toHaveClass("custom", "w-full", "text-sm");
  expect(screen.getAllByRole("row")).toHaveLength(2);
  expect(screen.getByRole("columnheader", { name: "Count" })).toHaveClass("text-right");
  expect(screen.getByRole("cell", { name: "Macmini9,1" })).toBeInTheDocument();
  expect(screen.getByRole("cell", { name: "12" })).toHaveClass("py-2.5", "text-right");
});
