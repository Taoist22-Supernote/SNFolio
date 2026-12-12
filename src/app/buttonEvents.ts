/**
 * Toolbar and lasso button presses, caught at startup (CT, 2026-12-12).
 *
 * The screen used to register its press listener only after loading its
 * saved data. When the host had unloaded SNFolio, a press started it fresh,
 * arrived before that listener existed and was lost: Add to Calendar opened
 * on the Month view with no form. index.js now listens from the start, parks
 * the press here, and announces it; the screen handles it once it is ready,
 * the same way Atoms does (sn-atoms/src/app/events.ts).
 */
export const BUTTON_PRESS_EVENT = 'snfolio:buttonPress';

export interface ButtonPress {
  id?: number;
  name?: string;
  pressEvent?: number;
}

let pending: ButtonPress | null = null;

export function setPendingPress(press: ButtonPress): void {
  pending = press;
}

/** The press that arrived before the screen was listening, once. */
export function consumePendingPress(): ButtonPress | null {
  const value = pending;
  pending = null;
  return value;
}
