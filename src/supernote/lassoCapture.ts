import { PluginCommAPI, PluginFileAPI, PluginNoteAPI } from 'sn-plugin-lib';
import { groupIntoLines, splitTypedLines, unionRect } from '../domain/lassoLines';
import { Rect } from '../domain/noteMarkers';

type ApiResponse<T> = {
  success?: boolean;
  result?: T;
  error?: { message?: string };
};

type ContourAccessor = {
  size(): Promise<number>;
  get(index: number): Promise<{ x?: number; y?: number }[] | null>;
};

type LassoElement = {
  type?: number;
  stroke?: unknown;
  contoursSrc?: ContourAccessor;
};

type LassoTextBox = {
  textContentFull?: string;
  textRect?: Rect;
};

/**
 * The native recognizer keeps a stroke buffer that survives across calls AND
 * across plugin sessions, so a second recognition returns the previous words
 * plus the new ones plus noise. cancelRecognize() clears it but needs time to
 * settle — calling recognizeElements() immediately after fails, and can lock
 * up the document. 300ms is the proven floor; 400ms leaves headroom.
 */
const RECOGNIZER_SETTLE_MS = 400;

/** Fallback page size (Nomad); only used when getPageSize is unavailable. */
const FALLBACK_PAGE_SIZE = { width: 1404, height: 1872 };

function unwrap<T>(response: unknown, fallback: T): T {
  const typed = response as ApiResponse<T> | null | undefined;
  if (!typed?.success) return fallback;
  return typed.result ?? fallback;
}

const delay = (ms: number) => new Promise(resolve => setTimeout(() => resolve(undefined), ms));

/**
 * Caps how long a native call may block. getLassoText in particular has
 * nothing to return for handwriting, and waiting on it dominated the delay
 * before the creation modal appeared.
 */
function withTimeout<T>(promise: Promise<T>, ms: number, fallback: T): Promise<T> {
  return Promise.race([
    promise.catch(() => fallback),
    delay(ms).then(() => fallback),
  ]) as Promise<T>;
}

const TYPED_TEXT_TIMEOUT_MS = 1500;
const CONTEXT_TIMEOUT_MS = 2000;
const RECOGNIZE_TIMEOUT_MS = 15000;

/** One line of a lasso that spans several, with where it is on the page. */
export interface LassoLine {
  text: string;
  rect: Rect;
}

export interface LassoCaptureResult {
  text: string;
  /**
   * Set when the lasso holds more than one line of writing (CT, 2026-12-12):
   * each line read on its own, top to bottom, for adding as a list.
   */
  lines?: LassoLine[];
  /** 'typed' needs no correction; 'ocr' is fallible and must stay editable. */
  source: 'typed' | 'ocr' | 'none';
  notePath?: string;
  pageNum?: number;
}

// Reading each stroke's outline costs native round trips; cap them so a big
// lasso degrades to one item rather than stalling (Shelf/Atoms do the same).
const MAX_CONTOUR_READS = 300;
const MAX_CONTOURS_PER_STROKE = 8;
const MAX_LIST_LINES = 12;

/**
 * Each stroke's box in page pixels, from its contours (device-confirmed in
 * Shelf, 2026-07-09: maxX/maxY are the page's, not the stroke's). Undefined
 * when they can't all be read, and the lasso is then treated as one item.
 */
async function strokeRects(elements: LassoElement[]): Promise<Rect[] | undefined> {
  let reads = 0;
  const rects: Rect[] = [];
  for (const el of elements) {
    const contours = el.contoursSrc;
    if (!contours?.size || !contours.get) {
      return undefined;
    }
    const count = Math.min(await withTimeout(contours.size(), CONTEXT_TIMEOUT_MS, 0), MAX_CONTOURS_PER_STROKE);
    let box: Rect | undefined;
    for (let c = 0; c < count; c++) {
      if (++reads > MAX_CONTOUR_READS) {
        return undefined;
      }
      const points = (await withTimeout(contours.get(c), CONTEXT_TIMEOUT_MS, null)) ?? [];
      for (const p of points) {
        if (typeof p?.x !== 'number' || typeof p?.y !== 'number') {
          continue;
        }
        box = box
          ? { left: Math.min(box.left, p.x), top: Math.min(box.top, p.y), right: Math.max(box.right, p.x), bottom: Math.max(box.bottom, p.y) }
          : { left: p.x, top: p.y, right: p.x, bottom: p.y };
      }
    }
    if (!box) {
      return undefined;
    }
    rects.push(box);
  }
  return rects;
}

async function recognize(elements: LassoElement[], size: { width: number; height: number }): Promise<string> {
  // Flush the accumulating recognizer buffer, then let it settle. Without
  // this, a second recognition returns the previous words plus noise.
  await withTimeout(PluginCommAPI.cancelRecognize() as Promise<unknown>, CONTEXT_TIMEOUT_MS, null);
  await delay(RECOGNIZER_SETTLE_MS);
  return (
    await withTimeout(
      PluginCommAPI.recognizeElements(elements as any, size).then(r => unwrap<string>(r, '')),
      RECOGNIZE_TIMEOUT_MS,
      ''
    )
  ).trim();
}

/** Typed text boxes as lines: each box, and each line break inside one. */
function typedLines(boxes: LassoTextBox[]): LassoLine[] {
  const lines: LassoLine[] = [];
  for (const b of boxes) {
    const parts = splitTypedLines(b.textContentFull || '');
    const r = b.textRect;
    parts.forEach((text, i) => {
      // Lines inside one box share it evenly, so each gets its own mark.
      const rect = r
        ? { left: r.left, right: r.right, top: r.top + ((r.bottom - r.top) * i) / parts.length, bottom: r.top + ((r.bottom - r.top) * (i + 1)) / parts.length }
        : { left: 0, top: 0, right: 0, bottom: 0 };
      lines.push({ text, rect });
    });
  }
  return lines.every(l => l.rect.right > l.rect.left) ? lines : lines.map(l => ({ ...l, rect: { left: 0, top: 0, right: 0, bottom: 0 } }));
}

/**
 * Reads whatever the user has lassoed in a .note.
 *
 * Typed text boxes are tried first via getLassoText — that returns the exact
 * characters with no recognition involved. Handwriting has no such shortcut and
 * must go through the stroke recognizer.
 */
export async function captureLassoText(): Promise<LassoCaptureResult> {
  // 1. Typed text boxes — exact, no OCR error, so always prefer them. Capped
  //    tightly: on handwriting this has nothing to return, and blocking on it
  //    was pure latency before the modal could open.
  const boxes = await withTimeout(
    PluginNoteAPI.getLassoText().then(res => unwrap<LassoTextBox[]>(res, [])),
    TYPED_TEXT_TIMEOUT_MS,
    [] as LassoTextBox[]
  );

  const typed = boxes
    .map(b => (b?.textContentFull || '').trim())
    .filter(Boolean)
    .join(' ')
    .trim();

  if (typed) {
    const lines = typedLines(boxes);
    return lines.length > 1 && lines.length <= MAX_LIST_LINES
      ? { text: typed, source: 'typed', lines }
      : { text: typed, source: 'typed' };
  }

  // 2. Handwriting — recognize the lassoed strokes. Gather the context in
  //    parallel; these are independent reads and were previously serial.
  try {
    const [notePath, pageNum, rawElements] = await Promise.all([
      withTimeout(
        PluginCommAPI.getCurrentFilePath().then(r => unwrap<string | undefined>(r, undefined)),
        CONTEXT_TIMEOUT_MS,
        undefined
      ),
      withTimeout(
        PluginCommAPI.getCurrentPageNum().then(r => unwrap<number | undefined>(r, undefined)),
        CONTEXT_TIMEOUT_MS,
        undefined
      ),
      withTimeout(
        PluginCommAPI.getLassoElements().then(r => unwrap<LassoElement[]>(r, [])),
        CONTEXT_TIMEOUT_MS,
        [] as LassoElement[]
      ),
    ]);

    const elements = rawElements.filter(el => el.type === 0 || el.stroke);
    if (elements.length === 0) {
      return { text: '', source: 'none', notePath, pageNum };
    }

    const size =
      notePath && typeof pageNum === 'number'
        ? await withTimeout(
            PluginFileAPI.getPageSize(notePath, pageNum).then(r =>
              unwrap<{ width: number; height: number }>(r, FALLBACK_PAGE_SIZE)
            ),
            CONTEXT_TIMEOUT_MS,
            FALLBACK_PAGE_SIZE
          )
        : FALLBACK_PAGE_SIZE;

    // Several lines: read each on its own (the recognizer runs separate
    // lines together badly) and keep where each is, for its own mark.
    const rects = await strokeRects(elements);
    const groups = rects ? groupIntoLines(rects) : [];
    if (groups.length > 1 && groups.length <= MAX_LIST_LINES && rects) {
      const lines: LassoLine[] = [];
      for (const group of groups) {
        const text = await recognize(group.map(i => elements[i]), size);
        if (text) {
          lines.push({ text, rect: unionRect(group.map(i => rects[i])) });
        }
      }
      if (lines.length > 1) {
        return { text: lines.map(l => l.text).join(' '), source: 'ocr', lines, notePath, pageNum };
      }
    }

    const recognized = await recognize(elements, size);

    return {
      text: recognized,
      source: recognized ? 'ocr' : 'none',
      notePath,
      pageNum,
    };
  } catch (e) {
    return { text: '', source: 'none' };
  }
}
