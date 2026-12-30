"use client";
// useNarrow -- true on a phone-wide screen. The SVG charts draw a second, narrower layout there, so
// their text keeps its size and nothing is cut. The server and the first paint use the wide layout,
// which scrolls inside its own box when JavaScript is off.
import { useEffect, useState } from "react";

export function useNarrow(): boolean {
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    if (typeof window.matchMedia !== "function") return;
    const query = window.matchMedia("(max-width: 680px)");
    const update = () => setNarrow(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return narrow;
}
