import { PluginCommAPI, PluginFileAPI, PluginNoteAPI } from 'sn-plugin-lib';
import { MARKER_FONT, markerId, markerRect, Rect } from '../domain/noteMarkers';

/**
 * Writes SNFolio's markers into notes (see domain/noteMarkers). The sequence
 * is the one sn-marker-probe confirmed on the device (2026-12-12), and the
 * one Restyle uses for modifyElements: save the open note and reload it
 * before reading elements, never touch the lasso state, reload afterwards.
 */

type Res<T> = { success?: boolean; result?: T; error?: { message?: string } };

const TEXT_BOX = 500;
const CALL_TIMEOUT_MS = 8000;

function withTimeout<T>(promise: Promise<T>, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`${label} did not answer`)), CALL_TIMEOUT_MS);
    promise.then(
      value => { clearTimeout(timer); resolve(value); },
      error => { clearTimeout(timer); reject(error); },
    );
  });
}

async function currentPath(): Promise<string | undefined> {
  try {
    const res = (await withTimeout(PluginCommAPI.getCurrentFilePath() as Promise<Res<string>>, 'Current file')) as Res<string>;
    return res?.success ? res.result : undefined;
  } catch {
    return undefined;
  }
}

async function saveAndReload(): Promise<void> {
  await withTimeout(PluginNoteAPI.saveCurrentNote() as Promise<unknown>, 'Saving the note');
  await withTimeout(PluginCommAPI.reloadFile() as Promise<unknown>, 'Reloading the note');
}

async function pageElements(path: string, page: number): Promise<any[]> {
  const res = (await withTimeout((PluginFileAPI as any).getElements(page, path) as Promise<Res<any[]>>, 'Reading the page')) as Res<any[]>;
  if (!res?.success) {
    throw new Error(res?.error?.message || 'Could not read the page.');
  }
  return res.result ?? [];
}

async function recycle(elements: any[]): Promise<void> {
  for (const el of elements) {
    try { await el?.recycle?.(); } catch { /* cleanup only */ }
  }
}

/**
 * Places a marker beside the lassoed writing on the open page, then tags it
 * with the item's id. Only on the page the lasso was on, while it is open.
 * Returns false (and places nothing) if that page is no longer the one open.
 */
export async function placeNoteMarker(options: {
  path: string;
  page: number;
  lasso: Rect;
  identity: string;
  text: string;
}): Promise<boolean> {
  const { path, page, lasso, identity, text } = options;
  if ((await currentPath()) !== path) {
    return false;
  }
  const size = (await withTimeout(PluginFileAPI.getPageSize(path, page) as Promise<Res<{ width: number; height: number }>>, 'Page size')) as Res<{ width: number; height: number }>;
  const rect = markerRect(lasso, size?.success && size.result ? size.result : { width: 1404, height: 1872 });

  const inserted = (await withTimeout(PluginNoteAPI.insertText({
    textContentFull: text,
    textRect: rect,
    fontSize: MARKER_FONT,
    textAlign: 0,
    textBold: 0,
    textItalics: 0,
    textFrameWidthType: 1,
    textFrameStyle: 0,
    textEditable: 1,
  } as any) as Promise<Res<boolean>>, 'Placing the marker')) as Res<boolean>;
  if (!inserted?.success) {
    throw new Error(inserted?.error?.message || 'The note refused the marker.');
  }

  // The new text box has no id yet: find it by its text and place, and tag it.
  await saveAndReload();
  const elements = await pageElements(path, page);
  try {
    const candidates = elements.filter(el =>
      el?.type === TEXT_BOX && el.textBox?.textContentFull === text && !el.userData &&
      Math.abs((el.textBox?.textRect?.left ?? 0) - rect.left) < 60 &&
      Math.abs((el.textBox?.textRect?.top ?? 0) - rect.top) < 60);
    const marker = candidates.sort((a, b) => (b.numInPage ?? 0) - (a.numInPage ?? 0))[0];
    if (!marker) {
      throw new Error('The marker was placed but could not be found to tag it.');
    }
    marker.userData = markerId(identity);
    const res = (await withTimeout(PluginFileAPI.modifyElements(path, page, [marker]) as Promise<Res<number[]>>, 'Tagging the marker')) as Res<number[]>;
    if (!res?.success) {
      throw new Error(res?.error?.message || 'Could not tag the marker.');
    }
  } finally {
    await recycle(elements);
  }
  await withTimeout(PluginCommAPI.reloadFile() as Promise<unknown>, 'Reloading the note');
  return true;
}

/**
 * Rewrites a marker's text, found by its id, in a note that may be open or
 * closed. 'missing' means it is no longer on that page (deleted, or cut to
 * another page): the caller forgets it rather than looking for it forever.
 */
export async function updateNoteMarker(options: {
  path: string;
  page: number;
  identity: string;
  text: string;
}): Promise<'updated' | 'missing'> {
  const { path, page, identity, text } = options;
  const open = (await currentPath()) === path;
  if (open) {
    await saveAndReload();
  }
  const elements = await pageElements(path, page);
  try {
    const marker = elements.find(el => el?.type === TEXT_BOX && el.userData === markerId(identity) && el.textBox);
    if (!marker) {
      return 'missing';
    }
    if (marker.textBox.textContentFull !== text) {
      marker.textBox.textContentFull = text;
      const res = (await withTimeout(PluginFileAPI.modifyElements(path, page, [marker]) as Promise<Res<number[]>>, 'Updating the marker')) as Res<number[]>;
      if (!res?.success) {
        throw new Error(res?.error?.message || 'Could not update the marker.');
      }
    }
  } finally {
    await recycle(elements);
  }
  if (open) {
    await withTimeout(PluginCommAPI.reloadFile() as Promise<unknown>, 'Reloading the note');
  }
  return 'updated';
}

/** The lasso's box on the page, read while it is still live. */
export async function readLassoRect(): Promise<Rect | undefined> {
  try {
    const res = (await withTimeout((PluginCommAPI as any).getLassoRect() as Promise<Res<Rect>>, 'Lasso box')) as Res<Rect>;
    const r = res?.success ? res.result : undefined;
    return r && r.right > r.left && r.bottom > r.top ? r : undefined;
  } catch {
    return undefined;
  }
}
