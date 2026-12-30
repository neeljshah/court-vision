import { render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { CompareTool } from "./CompareTool";

vi.mock("./CompareExperience", () => ({ CompareExperience: () => { throw new Error("Loading chunk 1 failed."); } }));

it("keeps the rest of the page when the tool cannot load", async () => {
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  render(<><CompareTool /><table><tbody><tr><td>worked comparison</td></tr></tbody></table></>);
  expect(await screen.findByRole("alert")).toHaveTextContent("The comparison tool did not load.");
  expect(screen.getByText("worked comparison")).toBeInTheDocument();
  log.mockRestore();
});
