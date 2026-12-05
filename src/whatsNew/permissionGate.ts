import {PluginManager} from 'sn-plugin-lib';

/**
 * Lets What's New wait until no permission dialog is up. Every plugin asks through
 * PluginManager.requestPermission, a plain method on a shared object, so wrapping it
 * here once counts the dialogs in flight without touching each plugin's own helper.
 * Importing this file installs the wrapper.
 */
type Manager = {
  requestPermission?: (...args: unknown[]) => Promise<number>;
  whatsNewGateInstalled?: boolean;
};

let inFlight = 0;
let lastSettledAt = 0;

const settle = () => {
  inFlight = Math.max(0, inFlight - 1);
  lastSettledAt = Date.now();
};

const manager = PluginManager as unknown as Manager | undefined;
if (manager && typeof manager.requestPermission === 'function' && !manager.whatsNewGateInstalled) {
  const original = manager.requestPermission.bind(manager);
  manager.requestPermission = (...args: unknown[]) => {
    inFlight += 1;
    let pending: Promise<number>;
    try {
      pending = Promise.resolve(original(...args));
    } catch (error) {
      settle();
      throw error;
    }
    return pending.then(
      result => {
        settle();
        return result;
      },
      error => {
        settle();
        throw error;
      },
    );
  };
  manager.whatsNewGateInstalled = true;
}

/** True when no dialog is open and the last one closed at least `quietMs` ago. */
export const permissionDialogsIdle = (quietMs: number, now = Date.now()): boolean =>
  inFlight === 0 && now - lastSettledAt >= quietMs;
