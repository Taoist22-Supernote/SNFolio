import React from 'react';
import { Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { HandwritingTextInput, HandwritingTextInputHandle } from './HandwritingTextInput';
import { formatTimeOfDay } from '../domain/timeOfDay';
import { Project } from '../domain/types';
import { useTimeFormat } from './TimeFormatContext';

/** One line of the lasso, as read and parsed, before it is added. */
export interface ListLine {
  title: string;
  /** Local midnight of the date found, if any. */
  date?: Date;
  /** Minutes from midnight when a time was found. */
  time?: number;
  kind: 'task' | 'event';
  /** What was read, shown so a misread is visible. */
  source: string;
  /** Where the line is on the page, for its mark. */
  rect?: { left: number; top: number; right: number; bottom: number };
}

export interface ListChoice {
  lines: ListLine[];
  projectId?: string;
}

interface LassoListModalProps {
  lines: ListLine[];
  projects: Project[];
  onAdd: (choice: ListChoice) => void;
  /** Add the whole lasso as one item instead, as before. */
  onAddAsOne: () => void;
  onCancel: () => void;
}

const dayLabel = (date: Date) => date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });

/**
 * Several lines lassoed at once (CT, 2026-12-12): each line becomes its own
 * task, or an event when it has a time, after a look at what was read.
 */
export function LassoListModal({ lines, projects, onAdd, onAddAsOne, onCancel }: LassoListModalProps): React.JSX.Element {
  const timeFormat = useTimeFormat();
  const [rows, setRows] = React.useState(() => lines.map(line => ({ ...line, ticked: true })));
  const [projectId, setProjectId] = React.useState<string | undefined>(undefined);
  // Handwriting commits on blur, so titles are read from the inputs on Add.
  const inputs = React.useRef<(HandwritingTextInputHandle | null)[]>([]);
  const ticked = rows.filter(r => r.ticked).length;
  const active = projects.filter(p => p.status === 'active');

  const update = (index: number, change: Partial<(typeof rows)[number]>) =>
    setRows(prev => prev.map((r, i) => (i === index ? { ...r, ...change } : r)));

  const add = () => {
    const chosen = rows
      .map((r, i) => ({ ...r, title: (inputs.current[i]?.getValue() ?? r.title).trim() }))
      .filter(r => r.ticked && r.title)
      .map(({ ticked: _t, ...line }) => line);
    if (chosen.length) {
      onAdd({ lines: chosen, projectId });
    }
  };

  const when = (r: ListLine) => {
    const day = r.date ? dayLabel(r.date) : r.kind === 'event' ? 'today' : 'no date';
    return r.time !== undefined ? `${day} · ${formatTimeOfDay(r.time, timeFormat)}` : day;
  };

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onCancel}>
      <View style={styles.overlay}>
        <View style={styles.content}>
          <Text allowFontScaling={false} style={styles.title}>{`${lines.length} lines found`}</Text>
          <Text allowFontScaling={false} style={styles.hint}>
            Each ticked line is added on its own, with its own mark in the note. Correct a title by writing over it.
          </Text>
          <ScrollView style={styles.list}>
            {rows.map((row, index) => (
              <View key={index} style={styles.row}>
                <TouchableOpacity style={styles.tick} onPress={() => update(index, { ticked: !row.ticked })}
                  accessibilityLabel={`${row.ticked ? 'Leave out' : 'Include'} line ${index + 1}`}>
                  <Text allowFontScaling={false} style={styles.tickText}>{row.ticked ? '☑' : '☐'}</Text>
                </TouchableOpacity>
                <View style={styles.body}>
                  <HandwritingTextInput
                    ref={input => { inputs.current[index] = input; }}
                    style={styles.input}
                    value={row.title}
                    autoCorrect={false}
                  />
                  <View style={styles.meta}>
                    <Text allowFontScaling={false} style={styles.when} numberOfLines={1}>{when(row)}</Text>
                    {(['task', 'event'] as const).map(kind => (
                      <TouchableOpacity key={kind} style={[styles.chip, row.kind === kind && styles.chipOn]}
                        onPress={() => update(index, { kind })} accessibilityLabel={`Line ${index + 1} as ${kind === 'task' ? 'a task' : 'an event'}`}>
                        <Text allowFontScaling={false} style={[styles.chipText, row.kind === kind && styles.chipTextOn]}>
                          {kind === 'task' ? 'Task' : 'Event'}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                  <Text allowFontScaling={false} style={styles.read} numberOfLines={1}>{`read: "${row.source}"`}</Text>
                </View>
              </View>
            ))}
          </ScrollView>
          {active.length > 0 && (
            <>
              <Text allowFontScaling={false} style={styles.label}>Project for all</Text>
              <ScrollView horizontal style={styles.projects}>
                {[undefined, ...active].map(project => (
                  <TouchableOpacity key={project?.id ?? 'none'} style={[styles.chip, projectId === project?.id && styles.chipOn]}
                    onPress={() => setProjectId(project?.id)}>
                    <Text allowFontScaling={false} style={[styles.chipText, projectId === project?.id && styles.chipTextOn]}>
                      {project ? project.name : 'No project'}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </>
          )}
          <View style={styles.actions}>
            <TouchableOpacity style={styles.secondary} onPress={onCancel}>
              <Text allowFontScaling={false} style={styles.secondaryText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.secondary} onPress={onAddAsOne}>
              <Text allowFontScaling={false} style={styles.secondaryText}>Add as one item</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.primary, ticked === 0 && styles.disabled]} disabled={ticked === 0} onPress={add}>
              <Text allowFontScaling={false} style={styles.primaryText}>{`Add ${ticked}`}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)', justifyContent: 'center', alignItems: 'center' },
  content: { backgroundColor: '#ffffff', borderWidth: 2, borderColor: '#000000', borderRadius: 8, padding: 14, width: 560, maxWidth: '94%', maxHeight: '92%' },
  title: { fontSize: 17, fontWeight: 'bold', color: '#000000' },
  hint: { fontSize: 12, color: '#505050', marginTop: 2, marginBottom: 6 },
  list: { flexGrow: 0 },
  row: { flexDirection: 'row', borderTopWidth: 1, borderColor: '#b0b0b0', paddingVertical: 6 },
  tick: { width: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  tickText: { fontSize: 22, color: '#000000' },
  body: { flex: 1 },
  input: { borderWidth: 1, borderColor: '#000000', borderRadius: 4, minHeight: 40, paddingHorizontal: 8, fontSize: 15, color: '#000000' },
  meta: { flexDirection: 'row', alignItems: 'center', marginTop: 4 },
  when: { flex: 1, fontSize: 13, color: '#000000' },
  read: { fontSize: 11, color: '#606060', marginTop: 2 },
  label: { fontSize: 13, fontWeight: 'bold', color: '#000000', marginTop: 10, marginBottom: 4 },
  projects: { flexGrow: 0 },
  chip: { borderWidth: 1, borderColor: '#000000', borderRadius: 4, minHeight: 36, paddingHorizontal: 10, marginLeft: 6, alignItems: 'center', justifyContent: 'center' },
  chipOn: { backgroundColor: '#000000' },
  chipText: { fontSize: 13, color: '#000000' },
  chipTextOn: { color: '#ffffff', fontWeight: 'bold' },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center', marginTop: 12, gap: 8 },
  primary: { backgroundColor: '#000000', borderRadius: 4, paddingHorizontal: 16, minHeight: 46, justifyContent: 'center' },
  primaryText: { fontSize: 15, fontWeight: 'bold', color: '#ffffff' },
  secondary: { borderWidth: 1, borderColor: '#000000', borderRadius: 4, paddingHorizontal: 12, minHeight: 46, justifyContent: 'center' },
  secondaryText: { fontSize: 14, color: '#000000' },
  disabled: { opacity: 0.4 },
});
