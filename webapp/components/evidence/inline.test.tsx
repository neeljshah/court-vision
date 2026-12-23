import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { inline } from "./inline";

describe("inline markdown", () => {
  it("renders links, also inside emphasis and with code labels, and leaves no raw markdown", () => {
    const { container } = render(
      <p>{inline("*see [PACKET.md](https://example.test/p), never here* and [`x.json`](https://example.test/x) and **`y`**")}</p>,
    );
    expect(container.textContent).toBe("see PACKET.md, never here and x.json and y");
    expect([...container.querySelectorAll("a")].map((a) => a.getAttribute("href")))
      .toEqual(["https://example.test/p", "https://example.test/x"]);
    expect(container.querySelector("em a")).not.toBeNull();
  });
});
