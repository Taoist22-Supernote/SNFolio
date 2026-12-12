import { consumePendingPress, setPendingPress } from './buttonEvents';

test('a press that arrives before the screen is ready waits for it, once', () => {
  expect(consumePendingPress()).toBeNull();
  setPendingPress({ id: 200, pressEvent: 3 });
  expect(consumePendingPress()).toEqual({ id: 200, pressEvent: 3 });
  expect(consumePendingPress()).toBeNull();
});

test('only the latest press waits', () => {
  setPendingPress({ id: 100 });
  setPendingPress({ id: 200, pressEvent: 3 });
  expect(consumePendingPress()).toEqual({ id: 200, pressEvent: 3 });
});
