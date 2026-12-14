import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { SUPPORT } from '../src/papal/engine';

describe('Build 8 store links and price', () => {
  it('the in-app privacy link opens the Pontifex privacy policy', () => {
    expect(SUPPORT.privacyUrl).toBe('https://modernlife.studio/pontifex-privacy-policy/');
    const app = readFileSync('App.tsx', 'utf8');
    expect(app).not.toContain('modernlife.studio/privacy-policy/');
    expect(app).not.toContain('PRIVACY_URL');
  });
  it('store documents point at the Pontifex policy, the contact page and the £1.99 / $1.99 price', () => {
    for (const f of ['ASO-METADATA.md', 'appstore/APP-REVIEW-NOTES.md', 'appstore/APP-PRIVACY-ANSWERS.md', 'appstore/SUBMISSION-AUDIT.md']) {
      const t = readFileSync(f, 'utf8');
      expect(t).toContain('https://modernlife.studio/pontifex-privacy-policy/');
      expect(t).not.toMatch(/TBC \(recommend/);
      expect(t.split('\n').filter((l) => /Pontifex|Full Game|price/i.test(l) && !/Reigns|Conclave/.test(l)).join('\n')).not.toMatch(/£3\.99|\$3\.99|£2\.99|\$2\.99|launch price of|launch-week/);
    }
    expect(readFileSync('ASO-METADATA.md', 'utf8')).toContain('£1.99 / $1.99');
    expect(readFileSync('ASO-METADATA.md', 'utf8')).toContain('https://modernlife.studio/contact/');
  });
  it('the build number is 8 and the published page is British English', () => {
    expect(JSON.parse(readFileSync('app.json', 'utf8')).expo.ios.buildNumber).toBe('9'); // Build 9: strategy rethink
    const h = readFileSync('appstore/privacy-page/index.html', 'utf8');
    expect(h).toContain('<html lang="en-GB">'); expect(h).toContain('Privacy Policy – Pontifex');
  });
});
