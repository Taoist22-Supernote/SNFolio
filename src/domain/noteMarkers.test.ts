import { fromNoteLabel, itemsFromNote, markerId, markerRect, markerText, storedMarker } from './noteMarkers';

const fri = new Date(2026, 10, 20); // Fri 20 Nov 2026
const at2pm = new Date(2026, 10, 20, 14);

describe('what a marker says', () => {
  test('a task: box, then when it is due', () => {
    expect(markerText({ kind: 'task', done: false, due: fri, allDay: true }, '12h')).toBe('☐ due Fri 11/20');
    expect(markerText({ kind: 'task', done: true, due: fri, allDay: true }, '12h')).toBe('☑ due Fri 11/20');
    expect(markerText({ kind: 'task', done: false, due: at2pm, allDay: false }, '12h')).toBe('☐ due Fri 11/20 2:00 PM');
    expect(markerText({ kind: 'task', done: false }, '12h')).toBe('☐');
  });

  test('an event: calendar, day and time', () => {
    expect(markerText({ kind: 'event', start: at2pm, allDay: false }, '12h')).toBe('📅 Fri 11/20 2:00 PM');
    expect(markerText({ kind: 'event', start: at2pm, allDay: false }, '24h')).toBe('📅 Fri 11/20 14:00');
    expect(markerText({ kind: 'event', start: fri, allDay: true }, '12h')).toBe('📅 Fri 11/20');
  });

  test('a removed item keeps what it said, behind ☒', () => {
    expect(markerText({ kind: 'removed' }, '12h', '☐ due Fri 11/20')).toBe('☒ due Fri 11/20');
    expect(markerText({ kind: 'removed' }, '12h', '📅 Fri 11/20 2:00 PM')).toBe('☒ Fri 11/20 2:00 PM');
    expect(markerText({ kind: 'removed' }, '12h', '☐')).toBe('☒');
    expect(markerText({ kind: 'removed' }, '12h', '☒ due Fri 11/20')).toBe('☒ due Fri 11/20');
  });

  test('the id it carries', () => {
    expect(markerId('task-1')).toBe('snfolio:task-1');
  });
});

describe('where a marker goes', () => {
  const page = { width: 1404, height: 1872 };

  test('to the right of the writing, on the same line: its bottom level with the writing\'s', () => {
    expect(markerRect({ left: 100, top: 300, right: 600, bottom: 360 }, page)).toMatchObject({ left: 624, bottom: 360 });
    // A loose lasso reaching up into the line above does not lift the mark.
    expect(markerRect({ left: 100, top: 180, right: 600, bottom: 360 }, page)).toMatchObject({ bottom: 360 });
  });

  test('below it when there is no room on the right', () => {
    expect(markerRect({ left: 100, top: 300, right: 1300, bottom: 360 }, page)).toMatchObject({ left: 100, top: 372 });
  });

  test('never off the page', () => {
    const r = markerRect({ left: 100, top: 1800, right: 1350, bottom: 1860 }, page);
    expect(r.bottom).toBeLessThanOrEqual(page.height);
    expect(r.right).toBeLessThanOrEqual(page.width);
  });
});

describe('the stored marker', () => {
  test('read from the membership strings', () => {
    expect(storedMarker({ noteMarkerPath: '/Note/a.note', noteMarkerPage: '2', noteMarkerKind: 'event', noteMarkerText: '📅 Fri 11/20' }))
      .toEqual({ path: '/Note/a.note', page: 2, kind: 'event', text: '📅 Fri 11/20' });
  });

  test('none without a path or a valid page', () => {
    expect(storedMarker({})).toBeUndefined();
    expect(storedMarker({ noteMarkerPath: '/Note/a.note', noteMarkerPage: 'x' })).toBeUndefined();
  });
});

describe('items from this note', () => {
  const task = (uid: string, over: Record<string, unknown> = {}) =>
    ({ uid, title: uid, completed: false, status: 'todo', createdAt: fri, ...over } as any);
  const event = (uid: string) => ({ uid, summary: uid, start: at2pm, end: at2pm, allDay: false, attendees: [] } as any);
  const mark = (path: string, page: string, kind: string) => ({ noteMarkerPath: path, noteMarkerPage: page, noteMarkerKind: kind, noteMarkerText: '☐' });
  const memberships = {
    a: mark('/storage/emulated/0/Note/Lecture.note', '3', 'task'),
    b: mark('/sdcard/Note/Lecture.note', '1', 'task'),
    e: mark('/storage/emulated/0/Note/Lecture.note', '2', 'event'),
    gone: mark('/storage/emulated/0/Note/Lecture.note', '0', 'task'),
    other: mark('/storage/emulated/0/Note/Other.note', '0', 'task'),
    plain: { projectId: 'p' },
  };

  test('the items marked in that notebook, by page, deleted ones left out', () => {
    const items = itemsFromNote('/storage/emulated/0/Note/Lecture.note', memberships,
      [task('a', { completed: true, status: 'done' }), task('b'), task('other')], [event('e')]);
    expect(items.map(i => [i.identity, i.page])).toEqual([['b', 1], ['e', 2], ['a', 3]]);
    expect(fromNoteLabel(items)).toBe('📝 From this note: 3 · 1 done');
  });

  test('nothing from a notebook with no marks', () => {
    expect(itemsFromNote('/storage/emulated/0/Note/Empty.note', memberships, [task('a')], [])).toEqual([]);
    expect(fromNoteLabel([{ kind: 'task', identity: 'x', page: 0, task: task('x') }])).toBe('📝 From this note: 1');
  });
});
