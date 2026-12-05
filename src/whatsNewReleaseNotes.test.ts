// Shared check, copied into each plugin's __tests__ as whatsNewReleaseNotes.test.ts.
import {RELEASES} from './whatsNew/releaseNotes';
import {shouldShowWhatsNew} from './whatsNew/versionLogic';

const pkg = require('../package.json');
const pluginConfig = require('../PluginConfig.json');

describe('release notes', () => {
  it('lead with the version being built, so What\'s New describes this build', () => {
    expect(RELEASES[0].version).toBe(pkg.version);
    expect(RELEASES[0].version).toBe(pluginConfig.versionName);
  });

  it('list each version once, each with a date and at least one change', () => {
    const versions = RELEASES.map(r => r.version);
    expect(new Set(versions).size).toBe(versions.length);
    RELEASES.forEach(r => {
      expect(r.items.length).toBeGreaterThan(0);
      expect(r.date.length).toBeGreaterThan(0);
    });
  });

  it('show What\'s New only when the seen version differs', () => {
    expect(shouldShowWhatsNew(undefined, '1.0.0')).toBe(true);
    expect(shouldShowWhatsNew(null, '1.0.0')).toBe(true);
    expect(shouldShowWhatsNew('0.9.0', '1.0.0')).toBe(true);
    expect(shouldShowWhatsNew('1.0.0', '1.0.0')).toBe(false);
  });
});
