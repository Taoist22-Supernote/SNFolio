import AsyncStorage from '@react-native-async-storage/async-storage';
import type {SeenVersionStore} from './useVersionNotes';

/**
 * Seen-version store for plugins that already ship AsyncStorage. AsyncStorage is one
 * store shared by every plugin on the device, so the key carries the plugin's name.
 */
export const asyncSeenStore = (pluginKey: string): SeenVersionStore => {
  const key = `@${pluginKey}/whatsNew.lastSeenVersion`;
  return {
    read: () => AsyncStorage.getItem(key),
    write: version => AsyncStorage.setItem(key, version),
  };
};
