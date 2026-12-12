import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { Text, TextInput, TouchableOpacity } from 'react-native';
import { LassoListModal, ListLine } from './LassoListModal';

const fri = new Date(2026, 10, 20);
const lines: ListLine[] = [
  { title: 'Read ch 4', kind: 'task', source: 'Read ch 4', rect: { left: 100, top: 300, right: 400, bottom: 350 } },
  { title: 'Study group', date: fri, time: 14 * 60, kind: 'event', source: '11-20 2:00P Study group', rect: { left: 100, top: 380, right: 500, bottom: 430 } },
  { title: 'Lab report', date: fri, kind: 'task', source: '11-20 Lab report' },
];
const projects = [{ id: 'psy', name: 'Psy 215', status: 'active', createdAt: fri }] as any;

const textOf = (tree: TestRenderer.ReactTestRenderer) =>
  tree.root.findAllByType(Text).map(n => [n.props.children].flat(Infinity).join('')).join('|');
const byLabel = (tree: TestRenderer.ReactTestRenderer, label: string) =>
  tree.root.findAllByType(TouchableOpacity).find(n => n.props.accessibilityLabel === label)!;
const byText = (tree: TestRenderer.ReactTestRenderer, label: string) =>
  tree.root.findAllByType(TouchableOpacity).find(n => n.findAllByType(Text).some(t => [t.props.children].flat(Infinity).join('') === label))!;

function render(onAdd = jest.fn(), onAddAsOne = jest.fn()) {
  let tree!: TestRenderer.ReactTestRenderer;
  act(() => { tree = TestRenderer.create(<LassoListModal lines={lines} projects={projects} onAdd={onAdd} onAddAsOne={onAddAsOne} onCancel={jest.fn()} />); });
  return tree;
}

describe('adding several lines from one lasso', () => {
  test('each line with what was found, all ticked', () => {
    const text = textOf(render());
    expect(text).toContain('3 lines found');
    expect(text).toContain('Fri, Nov 20 · 2:00 PM');
    expect(text).toContain('no date');
    expect(text).toContain('read: "11-20 2:00P Study group"');
    expect(text).toContain('Add 3');
  });

  test('untick one, switch one, correct a title, choose a Project: those are added', () => {
    const onAdd = jest.fn();
    const tree = render(onAdd);
    act(() => byLabel(tree, 'Leave out line 1').props.onPress());
    act(() => byLabel(tree, 'Line 3 as an event').props.onPress());
    act(() => tree.root.findAllByType(TextInput)[1].props.onChangeText('Study group (library)'));
    act(() => byText(tree, 'Psy 215').props.onPress());
    act(() => byText(tree, 'Add 2').props.onPress());
    const { lines: added, projectId } = onAdd.mock.calls[0][0];
    expect(projectId).toBe('psy');
    expect(added.map((l: ListLine) => [l.title, l.kind])).toEqual([['Study group (library)', 'event'], ['Lab report', 'event']]);
    expect(added[0].rect).toEqual(lines[1].rect);
  });

  test('Add as one item keeps the old way', () => {
    const onAddAsOne = jest.fn();
    const tree = render(jest.fn(), onAddAsOne);
    act(() => byText(tree, 'Add as one item').props.onPress());
    expect(onAddAsOne).toHaveBeenCalled();
  });
});
