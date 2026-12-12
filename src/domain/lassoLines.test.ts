import { groupIntoLines, splitTypedLines, unionRect } from './lassoLines';

const box = (left: number, top: number, right: number, bottom: number) => ({ left, top, right, bottom });

describe('splitting lassoed writing into lines', () => {
  test('three lines of words, strokes in any order', () => {
    const rects = [
      box(300, 410, 360, 460), // line 2
      box(100, 300, 160, 350), // line 1
      box(100, 520, 150, 575), // line 3
      box(170, 305, 240, 352), // line 1
      box(100, 405, 280, 462), // line 2
    ];
    expect(groupIntoLines(rects)).toEqual([[1, 3], [4, 0], [2]]);
  });

  test('a dot or accent above the letters stays with its line', () => {
    const rects = [box(100, 300, 160, 350), box(130, 282, 136, 290), box(170, 300, 230, 350)];
    expect(groupIntoLines(rects)).toEqual([[0, 1, 2]]);
  });

  test('one long loop does not swallow the line below', () => {
    const rects = [
      box(100, 300, 160, 350), box(170, 300, 200, 470), // a y with a long tail
      box(100, 420, 180, 470), box(190, 420, 260, 470),
    ];
    const lines = groupIntoLines(rects);
    expect(lines).toHaveLength(2);
    expect(lines[1]).toEqual([2, 3]);
  });

  test('one line, and nothing', () => {
    expect(groupIntoLines([box(1, 1, 10, 10), box(12, 2, 20, 11)])).toEqual([[0, 1]]);
    expect(groupIntoLines([])).toEqual([]);
  });

  test('the box around a line', () => {
    expect(unionRect([box(100, 300, 160, 350), box(90, 310, 240, 360)])).toEqual(box(90, 300, 240, 360));
  });

  test('typed text splits on its line breaks', () => {
    expect(splitTypedLines('Read ch 4\n\n 11-20 Lab report \r\nQuiz')).toEqual(['Read ch 4', '11-20 Lab report', 'Quiz']);
  });
});
