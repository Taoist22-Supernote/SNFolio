import React, {useCallback, useEffect, useRef, useState} from 'react';
import type {StyleProp, ViewStyle} from 'react-native';
import {HelpMenuScreen, VersionHistoryScreen, WhatsNewScreen} from './VersionScreens';
import {currentRelease, shouldShowWhatsNew, type Release} from './versionLogic';
import {permissionDialogsIdle} from './permissionGate';

/** Wait after the panel opens, so any permission request made on open has started. */
const OPEN_SETTLE_MS = 1200;
/** Quiet time after the last permission dialog closes before What's New appears. */
const AFTER_PERMISSION_MS = 1000;
const RECHECK_MS = 400;

/** Where a plugin keeps the version whose What's New was last acknowledged. */
export type SeenVersionStore = {
  read: () => Promise<string | null | undefined>;
  write: (version: string) => Promise<unknown>;
};

export type VersionView = 'whatsNew' | 'menu' | 'history';

type Options = {
  appName: string;
  releases: Release[];
  store: SeenVersionStore;
  /** Size of the screens when they sit in a floating panel. */
  style?: StyleProp<ViewStyle>;
  /** False holds What's New back (for example while a placement overlay is up). */
  autoShow?: boolean;
};

/**
 * Drives What's New, the small Help menu and Version History for one plugin. Render
 * `element` in place of the plugin's normal content whenever it is not null. The panel
 * never unmounts between opens, so the seen-version check runs once per plugin load,
 * which is when a newly installed version starts.
 */
export function useVersionNotes({appName, releases, store, style, autoShow = true}: Options) {
  const release = currentRelease(releases);
  const [view, setView] = useState<VersionView | null>(null);
  const [historyBack, setHistoryBack] = useState<VersionView | null>(null);
  const [firstEver, setFirstEver] = useState(false);
  const checkedRef = useRef(false);
  const autoShowRef = useRef(autoShow);
  autoShowRef.current = autoShow;

  useEffect(() => {
    if (!autoShow || checkedRef.current) {
      return;
    }
    checkedRef.current = true;
    // Show What's New only once the panel has settled and no permission dialog is up,
    // so the two never land on top of each other. If the plugin goes busy meanwhile
    // (autoShow false), keep waiting until it is free again.
    const showWhenClear = (firstEverRead: boolean) => {
      const attempt = () => {
        if (autoShowRef.current && permissionDialogsIdle(AFTER_PERMISSION_MS)) {
          setFirstEver(firstEverRead);
          setView(current => current ?? 'whatsNew');
        } else {
          setTimeout(attempt, RECHECK_MS);
        }
      };
      setTimeout(attempt, OPEN_SETTLE_MS);
    };
    store
      .read()
      .then(seen => {
        if (shouldShowWhatsNew(seen, release.version)) {
          showWhenClear(seen == null);
        }
      })
      .catch(() => undefined);
  }, [autoShow, release.version, store]);

  const acknowledge = useCallback(
    (next: VersionView | null) => {
      setView(next);
      store.write(release.version).catch(() => undefined);
    },
    [release.version, store],
  );

  const openHelpMenu = useCallback(() => setView('menu'), []);
  const openVersionHistory = useCallback((back: VersionView | null = null) => {
    setHistoryBack(back);
    setView('history');
  }, []);
  const close = useCallback(() => setView(null), []);

  let element: React.JSX.Element | null = null;
  if (view === 'whatsNew') {
    element = (
      <WhatsNewScreen
        appName={appName}
        release={release}
        kicker={firstEver ? `Welcome to ${appName}` : undefined}
        style={style}
        onDone={() => acknowledge(historyBack === 'menu' ? 'menu' : null)}
        onShowHistory={() => {
          setHistoryBack(null);
          acknowledge('history');
        }}
      />
    );
  } else if (view === 'menu') {
    element = (
      <HelpMenuScreen
        appName={appName}
        release={release}
        style={style}
        onWhatsNew={() => {
          setHistoryBack('menu');
          setFirstEver(false);
          setView('whatsNew');
        }}
        onVersionHistory={() => openVersionHistory('menu')}
        onDone={close}
      />
    );
  } else if (view === 'history') {
    element = (
      <VersionHistoryScreen
        appName={appName}
        releases={releases}
        style={style}
        onDone={() => setView(historyBack)}
      />
    );
  }

  return {view, element, openHelpMenu, openVersionHistory, close};
}
