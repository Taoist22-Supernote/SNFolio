import React, {useState} from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import type {Release} from './versionLogic';

/**
 * Shared What's New and Version History screens. Copied unchanged into every plugin;
 * only releaseNotes.ts differs. Black on white only (the screen is grayscale e-ink), no
 * animation, and versions are turned like pages rather than scrolled, because scrolling
 * ghosts on e-ink. Every Text has a single string child: mixing literals and expressions
 * inside one Text has broken button registration in plugin panels before.
 */

const INK = '#000000';
const RULE = '#808080';

type WhatsNewProps = {
  appName: string;
  release: Release;
  /** Line above the version. Defaults to "<appName> has been updated". */
  kicker?: string;
  /** Size the screen when it sits in a floating panel rather than filling the plugin. */
  style?: StyleProp<ViewStyle>;
  /** Acknowledge and return to the plugin. */
  onDone: () => void;
  /** Acknowledge and open the full history. */
  onShowHistory: () => void;
};

export function WhatsNewScreen({
  appName,
  release,
  kicker,
  style,
  onDone,
  onShowHistory,
}: WhatsNewProps) {
  return (
    <View style={[styles.root, style ? styles.sized : null, style]}>
      <View style={styles.bar}>
        <View style={styles.barSide} />
        <Text style={styles.barTitle}>{"What's New"}</Text>
        <View style={styles.barSide} />
      </View>
      <ScrollView contentContainerStyle={styles.body}>
        <Text style={styles.kicker}>{kicker ?? `${appName} has been updated`}</Text>
        <ReleaseView release={release} />
      </ScrollView>
      <View style={styles.footer}>
        <Pressable onPress={onShowHistory} style={styles.footerButton}>
          <Text style={styles.footerButtonText}>All versions</Text>
        </Pressable>
        <Pressable onPress={onDone} style={[styles.footerButton, styles.footerButtonPrimary]}>
          <Text style={[styles.footerButtonText, styles.footerButtonTextPrimary]}>Got it</Text>
        </Pressable>
      </View>
    </View>
  );
}

type HistoryProps = {
  appName: string;
  releases: Release[];
  /** Leave the history (back to the guide or wherever it was opened from). */
  onDone: () => void;
  style?: StyleProp<ViewStyle>;
};

export function VersionHistoryScreen({appName, releases, onDone, style}: HistoryProps) {
  // null shows the list of versions; a number shows that release.
  const [index, setIndex] = useState<number | null>(null);

  if (index === null) {
    return (
      <View style={[styles.root, style ? styles.sized : null, style]}>
        <View style={styles.bar}>
          <View style={styles.barSide} />
          <Text style={styles.barTitle}>Version History</Text>
          <Pressable onPress={onDone} style={[styles.barSide, styles.barSideEnd]}>
            <Text style={styles.barButtonText}>Done</Text>
          </Pressable>
        </View>
        <ScrollView contentContainerStyle={styles.body}>
          {releases.map((release, i) => (
            <Pressable key={release.version} onPress={() => setIndex(i)} style={styles.row}>
              <View style={styles.rowText}>
                <Text style={styles.rowTitle}>{`${release.version}  ·  ${release.date}`}</Text>
                {release.summary ? (
                  <Text style={styles.rowSummary}>{release.summary}</Text>
                ) : null}
              </View>
              <Text style={styles.chevron}>›</Text>
            </Pressable>
          ))}
          <Text style={styles.footnote}>{`${appName} ${releases[0]?.version ?? ''} installed`}</Text>
        </ScrollView>
      </View>
    );
  }

  const release = releases[index];
  const isNewest = index === 0;
  const isOldest = index >= releases.length - 1;

  return (
    <View style={[styles.root, style ? styles.sized : null, style]}>
      <View style={styles.bar}>
        <Pressable onPress={() => setIndex(null)} style={styles.barSide}>
          <Text style={styles.barButtonText}>All versions</Text>
        </Pressable>
        <Text style={styles.barTitle} numberOfLines={1}>
          {release.version}
        </Text>
        <Pressable onPress={onDone} style={[styles.barSide, styles.barSideEnd]}>
          <Text style={styles.barButtonText}>Done</Text>
        </Pressable>
      </View>
      {/* Keyed by version so each one starts at the top, like turning a page. */}
      <ScrollView key={release.version} contentContainerStyle={styles.body}>
        <ReleaseView release={release} />
      </ScrollView>
      <View style={styles.footer}>
        <Pressable
          onPress={() => setIndex(i => Math.max(0, (i ?? 0) - 1))}
          disabled={isNewest}
          style={[styles.footerButton, isNewest && styles.footerButtonDisabled]}>
          <Text style={[styles.footerButtonText, isNewest && styles.footerButtonTextDisabled]}>
            ◀ Newer
          </Text>
        </Pressable>
        <Pressable
          onPress={() => setIndex(i => Math.min(releases.length - 1, (i ?? 0) + 1))}
          disabled={isOldest}
          style={[styles.footerButton, isOldest && styles.footerButtonDisabled]}>
          <Text style={[styles.footerButtonText, isOldest && styles.footerButtonTextDisabled]}>
            Older ▶
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

type HelpMenuProps = {
  appName: string;
  release: Release;
  onWhatsNew: () => void;
  onVersionHistory: () => void;
  onDone: () => void;
  style?: StyleProp<ViewStyle>;
};

/** The small Help menu for plugins that have no guide of their own. */
export function HelpMenuScreen({
  appName,
  release,
  onWhatsNew,
  onVersionHistory,
  onDone,
  style,
}: HelpMenuProps) {
  return (
    <View style={[styles.root, style ? styles.sized : null, style]}>
      <View style={styles.bar}>
        <View style={styles.barSide} />
        <Text style={styles.barTitle}>Help</Text>
        <Pressable onPress={onDone} style={[styles.barSide, styles.barSideEnd]}>
          <Text style={styles.barButtonText}>Done</Text>
        </Pressable>
      </View>
      <ScrollView contentContainerStyle={styles.body}>
        <Pressable onPress={onWhatsNew} style={styles.row}>
          <View style={styles.rowText}>
            <Text style={styles.rowTitle}>{`What's New in ${release.version}`}</Text>
            {release.summary ? <Text style={styles.rowSummary}>{release.summary}</Text> : null}
          </View>
          <Text style={styles.chevron}>›</Text>
        </Pressable>
        <Pressable onPress={onVersionHistory} style={styles.row}>
          <View style={styles.rowText}>
            <Text style={styles.rowTitle}>Version History</Text>
            <Text style={styles.rowSummary}>{`Every version of ${appName} and what changed`}</Text>
          </View>
          <Text style={styles.chevron}>›</Text>
        </Pressable>
        <Text style={styles.footnote}>{`${appName} ${release.version}`}</Text>
      </ScrollView>
    </View>
  );
}

function ReleaseView({release}: {release: Release}) {
  return (
    <View>
      <Text style={styles.version}>{`Version ${release.version}`}</Text>
      <Text style={styles.date}>{release.date}</Text>
      {release.summary ? <Text style={styles.summary}>{release.summary}</Text> : null}
      {release.items.map((item, i) => (
        <View key={i} style={styles.itemRow}>
          <Text style={styles.itemMarker}>•</Text>
          <Text style={styles.itemText}>{item}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {flex: 1, backgroundColor: '#ffffff'},
  // A floating panel has no height of its own for flex: 1 to fill, so a screen given a
  // size must not flex: with flex: 1 its basis is 0 and the height passed in is ignored,
  // which collapsed the text to nothing on the device (Weather 0.2.2-beta, 2026-12-05).
  sized: {flex: 0, flexGrow: 0, flexShrink: 0, overflow: 'hidden'},
  bar: {
    minHeight: 52,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderColor: RULE,
  },
  barSide: {width: 120, paddingVertical: 10},
  barSideEnd: {alignItems: 'flex-end'},
  barTitle: {flex: 1, textAlign: 'center', fontSize: 20, fontWeight: '700', color: INK},
  barButtonText: {fontSize: 17, fontWeight: '700', color: INK},
  body: {padding: 20, paddingBottom: 32},
  kicker: {fontSize: 17, color: INK, marginBottom: 8},
  version: {fontSize: 24, fontWeight: '800', color: INK},
  date: {fontSize: 16, color: INK, marginTop: 2, marginBottom: 12},
  summary: {fontSize: 18, lineHeight: 26, fontWeight: '700', color: INK, marginBottom: 12},
  itemRow: {flexDirection: 'row', marginBottom: 10},
  itemMarker: {width: 24, fontSize: 18, lineHeight: 27, fontWeight: '800', color: INK},
  itemText: {flex: 1, fontSize: 18, lineHeight: 27, color: INK},
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderColor: RULE,
  },
  rowText: {flex: 1},
  rowTitle: {fontSize: 19, fontWeight: '700', color: INK},
  rowSummary: {fontSize: 16, lineHeight: 23, color: INK, marginTop: 3},
  chevron: {fontSize: 28, color: INK, paddingLeft: 12},
  footnote: {fontSize: 15, color: INK, marginTop: 18, textAlign: 'center'},
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 14,
    borderTopWidth: 1,
    borderColor: RULE,
  },
  footerButton: {
    minWidth: 150,
    paddingVertical: 12,
    paddingHorizontal: 18,
    borderWidth: 2,
    borderColor: INK,
    borderRadius: 6,
    alignItems: 'center',
  },
  footerButtonPrimary: {backgroundColor: INK},
  footerButtonDisabled: {borderColor: RULE},
  footerButtonText: {fontSize: 18, fontWeight: '700', color: INK},
  footerButtonTextPrimary: {color: '#ffffff'},
  footerButtonTextDisabled: {color: RULE},
});
