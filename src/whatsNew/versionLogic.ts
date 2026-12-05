/**
 * Shared What's New / Version History logic. This folder (src/whatsNew/) is copied into
 * every plugin unchanged except for releaseNotes.ts, which holds that plugin's history.
 * Keep it free of plugin-specific imports so the copy stays identical.
 */

export type Release = {
  /** Version string as in package.json, e.g. 0.7.0-beta. */
  version: string;
  /** Release date as it should read on screen, e.g. 5 Dec 2026. */
  date: string;
  /** One line describing the release as a whole. Optional. */
  summary?: string;
  /** Short plain-text lines, one per change. */
  items: string[];
};

/** The release whose notes describe this build: the newest entry. */
export const currentRelease = (releases: Release[]): Release => releases[0];

export const findRelease = (releases: Release[], version: string): Release | undefined =>
  releases.find(release => release.version === version);

/**
 * True when What's New should open: the version this user last acknowledged differs
 * from the installed one. A missing value counts as different, so the first update that
 * ships this feature shows it once to existing users. Callers decide separately what a
 * brand-new install should see (usually the plugin's own first-run guide, after which
 * they record the current version as seen).
 */
export const shouldShowWhatsNew = (
  lastSeenVersion: string | null | undefined,
  installedVersion: string,
): boolean => lastSeenVersion !== installedVersion;
