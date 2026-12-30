// HeatGrid.tsx -- a shaded table: one share per cell, printed with its sample. The grid is a real table,
// so a screen reader gets the same figures as the picture. Used by the NBA lead grid and the pitch-count grid.
import type { ReactNode } from "react";
import { seqColor } from "@/components/analytics/charts/scale";
import { pct } from "@/components/charts/answerMath";
import { artifactUrl } from "@/lib/analytics/artifactProvenance";
import styles from "./HeatGrid.module.css";

/** The dark end of the ramp stops here, so that the dark ink keeps at least 4.5 to 1 on every cell. */
export const RAMP_END = 0.6;

export interface HeatCell { value: number; small: string }
export interface HeatRow { id: string; label: string; cells: Array<HeatCell | null> }
export interface HeatGridProps {
  id: string;
  /** States the finding; callers compute it from the rows. */
  title: string;
  rowHead: string;
  colHead: string;
  cols: string[];
  rows: HeatRow[];
  /** Printed in a cell without a figure. */
  empty: string;
  /** Shares at the two ends of the shading. */
  scale: [low: number, high: number];
  /** What the shading means, beside the key. */
  unit: string;
  caption: ReactNode;
  source: string;
  children?: ReactNode;
}

export function HeatTable({ label, rowHead, colHead, cols, rows, empty, scale }: Pick<HeatGridProps, "rowHead" | "colHead" | "cols" | "rows" | "empty"> & { label: string; scale?: [number, number] }) {
  const shade = (value: number) => scale ? seqColor(Math.min(1, Math.max(0, (value - scale[0]) / (scale[1] - scale[0]))) * RAMP_END) : undefined;
  return <table className={styles.table}>
    <caption className="sr-only">{label}</caption>
    <thead>
      <tr><td /><th scope="colgroup" colSpan={cols.length}>{colHead}</th></tr>
      <tr><th scope="col">{rowHead}</th>{cols.map((col) => <th key={col} scope="col">{col}</th>)}</tr>
    </thead>
    <tbody>{rows.map((row) => <tr key={row.id}>
      <th scope="row">{row.label}</th>
      {row.cells.map((cell, index) => cell
        ? <td key={cols[index]} className={scale ? styles.shaded : undefined} style={{ background: shade(cell.value) }}><b>{pct(cell.value)}</b><small>{cell.small}</small></td>
        : <td key={cols[index]} className={styles.empty}>{empty}</td>)}
    </tr>)}</tbody>
  </table>;
}

export function HeatGrid({ id, title, unit, caption, source, scale, children, ...table }: HeatGridProps) {
  const href = artifactUrl(source);
  return <figure className={styles.grid} aria-labelledby={id}>
    <h3 id={id}>{title}</h3>
    <p className={styles.key}><span>{pct(scale[0], 0)}</span><i aria-hidden="true" style={{ background: `linear-gradient(90deg, ${seqColor(0)}, ${seqColor(RAMP_END)})` }} /><span>{pct(scale[1], 0)}</span><span>{unit}</span></p>
    <HeatTable label={title} scale={scale} {...table} />
    <figcaption>{caption} {href ? <a href={href} download>Data file</a> : null}</figcaption>
    {children}
  </figure>;
}
