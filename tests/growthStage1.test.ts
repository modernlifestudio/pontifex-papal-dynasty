import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import * as P from '../src/papal/engine';

const app = readFileSync('App.tsx', 'utf8');

describe('Growth Stage 1: App Store links', () => {
  it('Rate Pontifex opens the App Store write-review page directly', () => {
    expect(app).toContain("Linking.openURL('https://apps.apple.com/app/id6846537971?action=write-review')");
  });
  it('the shared pontificate card ends with the App Store link', () => {
    const s = P.newGame({ name: 'Leo XV', origin: 'europe', trait: 'pastor', difficulty: 'normal', seed: 7 });
    const c = P.shareCard(s);
    expect(c.text).toContain('https://apps.apple.com/app/id6846537971');
    expect(c.text).not.toContain('modernlife');
  });
  it('contact support stays a plain email link for everyone', () => {
    expect(app).toContain("'mailto:' + P.SUPPORT.email");
  });
});
