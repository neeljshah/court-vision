// deskWords.ts -- the codes in the nightly receipts and the desk export, in plain words. One map
// for every desk page; a code that is not here prints as it is. No imports, so any page can use it.

/** The codes the nightly receipts print (scripts/platformkit/execution/paper_night*.py). */
export const NIGHT_CODES: [code: string, words: string][] = [
  ["COMPLETE", "every step ran to its end"],
  ["PARTIAL", "at least one step failed, was stopped or was not started"],
  ["child_nonzero_exit", "a step ended with an error"],
  ["step_deadline_exceeded", "a step was stopped at its time limit"],
  ["ceiling_exceeded", "a step was stopped for using more memory than its limit"],
  ["free_ram_below_floor", "a step was not started because the computer had too little free memory"],
];

const WORDS: Record<string, string> = {
  ...Object.fromEntries(NIGHT_CODES),
  // desk status: what was looked at
  "capture:books": "recorder of order books", "capture:polymarket": "recorder of Polymarket prices",
  "capture:state2": "recorder of game states", "heartbeat:books_root": "heartbeat of the order-book recorder",
  "heartbeat:state_root": "heartbeat of the game-state recorder", census: "count of qualified games",
  lock: "lock against two runs at once", night: "nightly scoring run", night_attention: "open notice about a lost night",
  schedule: "schedule of the next games", tick: "last run of the scheduler",
  // desk status: decision and reason
  capture_present: "running", supervisor_found: "its supervisor was found", census_not_due: "not due",
  observation_window_open: "the counting window is still open", ran: "ran", due: "it was due",
  lock_acquired: "lock taken", night_skipped: "skipped", exists_one_attempt_or_not_due: "already tried once, or not due",
  night_skipped_no_schedule: "skipped: no schedule", served_schedule_absent: "no schedule file for that night",
  schedule_exists: "ready", five_artifacts_and_pointer_verified: "its five files and their pointer were checked",
  tick_ok: "finished", complete: "complete",
  // names of the nightly steps
  qualification: "check of the recording", fill_realism: "replay of the quotes", week: "weekly summary",
  e: "step e", history: "history file", scoreboard: "nightly scoreboard",
  // refusals
  future_records: "records dated after the end of the night", model_state_refused: "game state not usable by the model",
  served_games: "games served", unsettled_games: "games with no result yet", training_duplicate: "training rows that were there twice",
  "tick_refused:invalid_decimal": "price that is not a number", no_eligible_ticks: "no usable price record",
};

export const inWords = (code: string): string => WORDS[code]
  ?? (code.startsWith("model_not_reconstructible:") ? `model could not be rebuilt for arm ${code.split(":")[1]}` : code);

type Step = { name: string; step_status?: string | null; exit_code?: number | null; wall_s?: number | null; peak_mb?: number | null; reason?: string | null };
const RAN: Record<string, string> = { RAN: "ran", KILLED: "stopped", REFUSED: "not started" };

/** One nightly step as a short sentence: what happened, why, how long, how much memory. */
export function stepText(s: Step): string {
  const status = s.step_status ? RAN[s.step_status] ?? s.step_status : "status not stated";
  const time = s.wall_s == null ? "" : s.wall_s < 90 ? `${Math.round(s.wall_s)} s` : `${Math.round(s.wall_s / 60)} min`;
  const why = s.reason ? inWords(s.reason) : "";
  return [
    why.startsWith("a step ") ? why.replace(/^a step (was )?/, "") : status + (why && ` (${why})`),
    s.exit_code ? `exit code ${s.exit_code}${s.name === "week" && s.exit_code === 3 && !s.reason ? " (the week was incomplete)" : ""}` : "", time, s.peak_mb == null ? "" : `up to ${s.peak_mb} MB`,
  ].filter(Boolean).join(", ");
}
