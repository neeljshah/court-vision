import type { CSSProperties, ReactNode } from "react";
import styles from "./FindingTableRegion.module.css";

export function FindingTableRegion({
  label,
  children,
  style,
}: {
  label: string;
  children: ReactNode;
  style?: CSSProperties;
}) {
  return (
    <div className={styles.block} style={{ ...style, overflowX: undefined }}>
      {/* Outside the box that scrolls, so the line stays in view when the table is moved. */}
      <p className={styles.cue}>Scroll horizontally for all columns.</p>
      <div role="region" tabIndex={0} aria-label={`${label} scroll horizontally`} data-scroll-region className={styles.region}>
        {children}
      </div>
    </div>
  );
}

export default FindingTableRegion;
