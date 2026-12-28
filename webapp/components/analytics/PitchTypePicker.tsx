import type { LabRow } from "@/lib/analytics/labTypes";
import { pitchSearchNames, pitchSelection, rowPitchCode } from "@/lib/analytics/pitchTypeSearch";
import styles from "./PitchTypePicker.module.css";

type Props = { rows: LabRow[]; query: string; onChange: (query: string) => void };

export function PitchTypePicker({ rows, query, onChange }: Props) {
  const options = [...new Set(rows.map(rowPitchCode).filter((code): code is string => !!code))].sort();
  const selected = pitchSelection(query);
  const missing = selected.filter(code => !options.includes(code));
  const toggle = (code: string) => {
    const next = selected.includes(code) ? selected.filter(item => item !== code) : [...selected, code];
    onChange(next.join(", "));
  };
  return <div className={styles.picker}>
    <details>
      <summary>Choose pitch types{selected.length > 0 && <span> &middot; {selected.length} selected</span>}</summary>
      <p>Choose pitches below or separate names or codes with commas. Searching for fastball includes FA and FF. Choosing a pitch replaces a free-text search.</p>
      <div className={styles.grid} role="group" aria-label="Pitch types">
        {options.map(code => <button key={code} type="button" aria-pressed={selected.includes(code)} onClick={() => toggle(code)}>
          <b>{code}</b>{pitchSearchNames[code] ?? code}
        </button>)}
      </div>
      <div className={styles.footer}>
        <a href="https://statsapi.mlb.com/api/v1/pitchTypes" target="_blank" rel="noreferrer">MLB pitch codes</a>
        <button type="button" disabled={!query} onClick={() => onChange("")}>Clear pitches</button>
      </div>
    </details>
    {missing.length > 0 && <p role="status">No row in this group for {missing.join(", ")}.</p>}
  </div>;
}
