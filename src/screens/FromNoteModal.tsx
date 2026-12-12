import React from 'react';
import { Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { FromNoteItem } from '../domain/noteMarkers';
import { isDone, statusGlyph, taskStatus } from '../domain/taskModel';
import { formatTimeOfDay, minutesFromDate } from '../domain/timeOfDay';
import { CalendarEvent, CalendarTask } from '../domain/types';
import { useTimeFormat } from './TimeFormatContext';

interface FromNoteModalProps {
  noteName: string;
  items: FromNoteItem[];
  onToggleTask: (task: CalendarTask) => void;
  onEditTask: (task: CalendarTask) => void;
  onOpenEvent: (event: CalendarEvent) => void;
  /** Opens the note at the page the item was written on. */
  onWhereWritten: (identity: string) => void;
  onClose: () => void;
}

const day = (date: Date) => date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });

/**
 * The tasks and events added from handwriting in the notebook SNFolio was
 * opened over (CT, 2026-12-12): tick a meeting's action items while looking
 * at the meeting notes.
 */
export function FromNoteModal({ noteName, items, onToggleTask, onEditTask, onOpenEvent, onWhereWritten, onClose }: FromNoteModalProps): React.JSX.Element {
  const timeFormat = useTimeFormat();
  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.content}>
          <View style={styles.header}>
            <Text allowFontScaling={false} style={styles.title} numberOfLines={1}>From {noteName}</Text>
            <TouchableOpacity style={styles.closeBtn} onPress={onClose} accessibilityLabel="Close">
              <Text allowFontScaling={false} style={styles.closeText}>✕</Text>
            </TouchableOpacity>
          </View>
          <ScrollView style={styles.list}>
            {items.map(item => (
              <View key={item.identity} style={styles.row}>
                {item.kind === 'task' ? (
                  <TouchableOpacity
                    style={styles.box}
                    onPress={() => onToggleTask(item.task)}
                    accessibilityLabel={`${isDone(item.task) ? 'Reopen' : 'Complete'} ${item.task.title}`}
                  >
                    <Text allowFontScaling={false} style={styles.boxText}>{statusGlyph(taskStatus(item.task))}</Text>
                  </TouchableOpacity>
                ) : (
                  <View style={styles.box}><Text allowFontScaling={false} style={styles.boxText}>📅</Text></View>
                )}
                <TouchableOpacity
                  style={styles.body}
                  onPress={() => (item.kind === 'task' ? onEditTask(item.task) : onOpenEvent(item.event))}
                >
                  <Text allowFontScaling={false} style={[styles.itemTitle, item.kind === 'task' && isDone(item.task) && styles.done]} numberOfLines={1}>
                    {item.kind === 'task' ? item.task.title : item.event.summary}
                  </Text>
                  <Text allowFontScaling={false} style={styles.meta} numberOfLines={1}>
                    {item.kind === 'task'
                      ? (item.task.dueDate ? `due ${day(item.task.dueDate)}` : 'no date')
                      : `${day(item.event.start)}${item.event.allDay ? '' : ` · ${formatTimeOfDay(minutesFromDate(item.event.start), timeFormat)}`}`}
                    {` · page ${item.page + 1}`}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.where} onPress={() => onWhereWritten(item.identity)} accessibilityLabel={`Where ${item.kind === 'task' ? item.task.title : item.event.summary} was written`}>
                  <Text allowFontScaling={false} style={styles.whereText}>📍</Text>
                </TouchableOpacity>
              </View>
            ))}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)', justifyContent: 'center', alignItems: 'center' },
  content: { backgroundColor: '#ffffff', borderWidth: 2, borderColor: '#000000', borderRadius: 8, padding: 14, width: 520, maxWidth: '94%', maxHeight: '85%' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  title: { flex: 1, fontSize: 17, fontWeight: 'bold', color: '#000000' },
  closeBtn: { minWidth: 44, minHeight: 40, alignItems: 'center', justifyContent: 'center' },
  closeText: { fontSize: 17, color: '#000000' },
  list: { flexGrow: 0 },
  row: { flexDirection: 'row', alignItems: 'center', borderTopWidth: 1, borderColor: '#b0b0b0', minHeight: 52 },
  box: { width: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  boxText: { fontSize: 20, color: '#000000' },
  body: { flex: 1, paddingVertical: 6 },
  itemTitle: { fontSize: 15, fontWeight: 'bold', color: '#000000' },
  done: { textDecorationLine: 'line-through', color: '#606060' },
  meta: { fontSize: 12, color: '#505050' },
  where: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  whereText: { fontSize: 18, color: '#000000' },
});
