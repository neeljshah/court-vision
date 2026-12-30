// RowPlot.tsx -- one row per category, one or more marks on a shared axis, the values in words beside
// them. Server-rendered HTML instead of a fixed-size SVG, so the text keeps its size on a phone.
// The marks are decoration for a screen reader: every value is also printed in the row.
import type { ReactNode } from "react";
import { artifactUrl } from "@/lib/analytics/artifactProvenance";
import styles from "./RowPlot.module.css";

export type Mark = "fill" | "ring" | "square";
export interface PlotPoint { value: number; mark?: Mark; lo?: number; hi?: number }
export interface PlotRow {
  id: string;
  label: string;
  sub?: string;
  points: PlotPoint[];
  text: ReactNode;
  /** Shaded span behind the marks, for example a forecast range. */
  band?: [number, number];
}
export interface RowPlotProps {
  id: string;
  /** States the finding. */
  title: string;
  /** What is shown, on which games and how many, and the main limit. */
  caption: ReactNode;
  axis: string;
  ticks: number[];
  tickText: (value: number) => string;
  rows: PlotRow[];
  source: string;
  legend?: Array<{ mark: Mark | "band" | "range"; text: string }>;
  /** Vertical reference line, for example zero. */
  zero?: number;
  /** Draw a bar from the reference line to the first mark. */
  bars?: boolean;
  /** Rows drawn in the open; the rest stand under a summary line that gives their number. */
  open?: number;
}

const MARK: Record<Mark, string> = { fill: styles.fill, ring: styles.ring, square: styles.square };

export function RowPlot({ id, title, caption, axis, ticks, tickText, rows, source, legend, zero, bars, open = rows.length }: RowPlotProps) {
  const min = ticks[0], max = ticks[ticks.length - 1];
  const at = (value: number) => Math.min(100, Math.max(0, (value - min) / (max - min) * 100));
  const span = (a: number, b: number) => ({ left: `${Math.min(at(a), at(b))}%`, width: `${Math.abs(at(b) - at(a))}%` });
  const href = artifactUrl(source);
  const line = (row: PlotRow) => <li key={row.id}>
      <span className={styles.label}>{row.label}{row.sub ? <small>{row.sub}</small> : null}</span>
      <span className={styles.track} aria-hidden="true">
        {row.band ? <i className={styles.band} style={span(row.band[0], row.band[1])} /> : null}
        {zero !== undefined ? <i className={styles.zero} style={{ left: `${at(zero)}%` }} /> : null}
        {bars && row.points[0] ? <i className={styles.bar} style={span(zero ?? min, row.points[0].value)} /> : null}
        {row.points.map((point, index) => point.lo !== undefined && point.hi !== undefined
          ? <i key={`r${index}`} className={styles.range} style={span(point.lo, point.hi)} /> : null)}
        {row.points.map((point, index) => <i key={index} className={`${styles.mark} ${MARK[point.mark ?? "fill"]}`} style={{ left: `${at(point.value)}%` }} />)}
      </span>
      <span className={styles.text}>{row.text}</span>
    </li>;
  const rest = rows.slice(open);
  return <figure className={styles.plot} aria-labelledby={id}>
    <h3 id={id}>{title}</h3>
    {legend ? <ul className={styles.legend}>{legend.map((item) => <li key={item.text}>
      <span aria-hidden="true" className={item.mark === "band" ? styles.keyBand : item.mark === "range" ? styles.keyRange : `${styles.key} ${MARK[item.mark]}`} />{item.text}
    </li>)}</ul> : null}
    <ol className={styles.rows}>{rows.slice(0, open).map(line)}</ol>
    {rest.length ? <details className={styles.more}><summary>Show the other {rest.length} rows</summary><ol className={styles.rows} start={open + 1}>{rest.map(line)}</ol></details> : null}
    <div className={styles.axis} aria-hidden="true"><div>{ticks.map((tick) => <span key={tick} style={{ left: `${at(tick)}%` }}>{tickText(tick)}</span>)}</div></div>
    <p className={styles.axisName}>{axis}</p>
    <figcaption>{caption} {href ? <a href={href} download>Data file</a> : null}</figcaption>
  </figure>;
}

export interface BandItem {
  value: string;
  /** Finishes the sentence that the value starts. */
  text: string;
  sample: string;
  /** Date stamp of the data file; only the day is printed. */
  date?: string | null;
  /** 0 to 1: draws a bar under the text. */
  share?: number;
}

/** A row of key figures for the first screen. Every value is computed by the caller from the page's data file. */
export function FigureBand({ items }: { items: BandItem[] }) {
  if (!items.length) return null;
  return <ul className={styles.figures} aria-label="Key figures">{items.map((item) => <li key={item.value + item.text}>
    <strong>{item.value}</strong> <span>{item.text}</span>
    {item.share !== undefined ? <i aria-hidden="true"><b style={{ width: `${Math.min(1, Math.max(0, item.share)) * 100}%` }} /></i> : null}
    <small>{item.sample}. {item.date ? `File dated ${item.date.slice(0, 10)}.` : "The file carries no date."}</small>
  </li>)}</ul>;
}

/** Contents list for a long page; the targets are ids on the same page. */
export function PageContents({ items }: { items: Array<[id: string, text: string]> }) {
  return <nav className={styles.contents} aria-label="On this page"><p>On this page</p>
    <ul>{items.map(([id, text]) => <li key={id}><a href={`#${id}`}>{text}</a></li>)}</ul>
  </nav>;
}

/** Heading and one lead sentence over a group of plots. */
export function PlotSection({ id, title, lead, children }: { id: string; title: string; lead?: ReactNode; children: ReactNode }) {
  return <section className={styles.section} id={id} aria-labelledby={`${id}-title`}>
    <h2 id={`${id}-title`}>{title}</h2>{lead ? <p className={styles.lead}>{lead}</p> : null}{children}
  </section>;
}

export const points = (value: number, digits = 1): string => `${value > 0 ? "+" : ""}${(value * 100).toFixed(digits)} points`;
export const wholePct = (value: number): string => `${Math.round(value * 100)}%`;
export const signedPoints = (value: number): string => `${value > 0 ? "+" : ""}${Math.round(value * 100)}`;
