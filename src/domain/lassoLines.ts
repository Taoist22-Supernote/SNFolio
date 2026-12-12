import { Rect } from './noteMarkers';

/**
 * Splits lassoed handwriting into lines (CT, 2026-12-12), so a short list
 * written one item per line can become one task or event per line. The
 * recognizer reads separate lines badly as one block, so each line is also
 * recognized on its own.
 *
 * Lines are built from ordinary letter-sized strokes first: one joins the
 * line its middle falls in, or starts a new one. Then the rest attach to the
 * nearest line: a small stroke (a dot, an accent, a comma) by its middle, a
 * tall one (a capital, a long tail below the line) by its top part, so a tail
 * stays with the word it hangs from instead of the line below.
 */
export function groupIntoLines(rects: Rect[]): number[][] {
  if (rects.length === 0) {
    return [];
  }
  const height = (r: Rect) => r.bottom - r.top;
  const heights = rects.map(height).filter(h => h > 0).sort((a, b) => a - b);
  const typical = heights.length ? heights[Math.floor(heights.length / 2)] : 1;
  const isNormal = (r: Rect) => height(r) >= typical * 0.5 && height(r) <= typical * 1.6;
  const byMid = (a: number, b: number) => mid(rects[a]) - mid(rects[b]) || rects[a].left - rects[b].left;

  let normal = rects.map((_, i) => i).filter(i => isNormal(rects[i]));
  if (normal.length === 0) {
    normal = rects.map((_, i) => i);
  }
  const rest = rects.map((_, i) => i).filter(i => !normal.includes(i));

  const lines: { top: number; bottom: number; members: number[] }[] = [];
  const slack = typical * 0.35;
  for (const i of [...normal].sort(byMid)) {
    const r = rects[i];
    const m = mid(r);
    const line = lines.find(l => m >= l.top - slack && m <= l.bottom + slack);
    if (line) {
      line.members.push(i);
      line.top = Math.min(line.top, r.top);
      line.bottom = Math.max(line.bottom, r.bottom);
    } else {
      lines.push({ top: r.top, bottom: r.bottom, members: [i] });
    }
  }

  for (const i of [...rest].sort(byMid)) {
    const r = rects[i];
    const anchor = height(r) > typical * 1.6 ? r.top + typical / 2 : mid(r);
    const distance = (l: { top: number; bottom: number }) =>
      anchor < l.top ? l.top - anchor : anchor > l.bottom ? anchor - l.bottom : 0;
    const nearest = lines.reduce<typeof lines[number] | undefined>(
      (best, l) => (!best || distance(l) < distance(best) ? l : best), undefined);
    if (nearest && distance(nearest) <= typical) {
      nearest.members.push(i);
    } else {
      lines.push({ top: r.top, bottom: r.bottom, members: [i] });
    }
  }

  return lines
    .sort((a, b) => a.top - b.top)
    .map(l => l.members.sort((a, b) => rects[a].left - rects[b].left));
}

function mid(r: Rect): number {
  return (r.top + r.bottom) / 2;
}

/** The box around a set of rects. */
export function unionRect(rects: Rect[]): Rect {
  return rects.reduce((u, r) => ({
    left: Math.min(u.left, r.left),
    top: Math.min(u.top, r.top),
    right: Math.max(u.right, r.right),
    bottom: Math.max(u.bottom, r.bottom),
  }));
}

/** Text typed on several lines, split into its non-empty lines. */
export function splitTypedLines(text: string): string[] {
  return text.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
}
