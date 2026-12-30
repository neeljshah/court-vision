"use client";
// The comparison tool in a script of its own. Everything a page's script holds is needed before React can
// take over the page: when the tool sat in that script and the script was lost, the whole page, finished
// tables included, gave way to an error screen. Loaded here, a lost tool script costs only the tool.
import { Component, lazy, Suspense, type ReactNode } from "react";

const CompareExperience = lazy(() => import("./CompareExperience").then((module) => ({ default: module.CompareExperience })));

export class ToolBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    if (!this.state.failed) return this.props.children;
    return <div className="compare-tool-failed" role="alert">
      <p>The comparison tool did not load. The four worked comparisons below do not need it, and every record is on the profile pages.</p>
      <button type="button" onClick={() => window.location.reload()}>Reload the page</button>
    </div>;
  }
}

export function CompareTool() {
  return <ToolBoundary><Suspense fallback={<p className="compare-status">Loading the comparison tool...</p>}><CompareExperience /></Suspense></ToolBoundary>;
}
