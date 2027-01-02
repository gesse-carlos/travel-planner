import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const stylesheet = readFileSync(resolve(process.cwd(), 'src/assets/styles.css'), 'utf8');

const findRule = (rules, selector) => Array.from(rules).find((rule) => rule.selectorText === selector);
const pixels = (value) => Number.parseFloat(value);

describe('overview header styles', () => {
  it('AC-VISAO-03: scales the trip avatar and its icon down on mobile', () => {
    const styleElement = document.createElement('style');
    styleElement.textContent = stylesheet;
    document.head.append(styleElement);

    try {
      const rules = styleElement.sheet.cssRules;
      const baseAvatarRule = findRule(rules, '.trip-avatar, .profile-avatar');
      const desktopAvatarRule = findRule(rules, '.hero-title-line .trip-avatar');
      const desktopIconRule = findRule(rules, '.hero-title-line .trip-avatar svg');
      const mobileRules = Array.from(rules).find((rule) => rule.conditionText === '(max-width: 480px)').cssRules;
      const mobileAvatarRule = findRule(mobileRules, '.hero-title-line .trip-avatar');
      const mobileIconRule = findRule(mobileRules, '.hero-title-line .trip-avatar svg');
      const desktopSize = pixels(desktopAvatarRule.style.width);
      const mobileSize = pixels(mobileAvatarRule.style.width);

      expect(desktopSize).toBeGreaterThan(pixels(baseAvatarRule.style.width));
      expect(pixels(desktopAvatarRule.style.height)).toBe(desktopSize);
      expect(pixels(desktopAvatarRule.style.getPropertyValue('flex-basis'))).toBe(desktopSize);
      expect(pixels(desktopIconRule.style.width)).toBeGreaterThan(pixels(mobileIconRule.style.width));
      expect(mobileSize).toBeLessThan(desktopSize);
      expect(pixels(mobileAvatarRule.style.height)).toBe(mobileSize);
      expect(pixels(mobileAvatarRule.style.getPropertyValue('flex-basis'))).toBe(mobileSize);
    } finally {
      styleElement.remove();
    }
  });

  it('AC-LAYOUT-01 AC-NAV-05 / UX-09 UX-10: exibe nomes longos por quebra acessível sem depender de reticências ou hover', () => {
    expect(stylesheet).toContain('.breadcrumb-trip { min-width: 0;');
    expect(stylesheet).toContain('.record-title h3 { margin: 0;');
    expect(stylesheet).toContain('overflow-wrap: anywhere;');
    expect(stylesheet).not.toContain('.record-title h3 { overflow: hidden;');
    expect(stylesheet).not.toContain('.trip-switcher strong { display: block; overflow: hidden;');
    expect(stylesheet).not.toContain('.trip-history-trigger { min-height: 44px; max-width: 180px; padding: 0 4px; overflow: hidden;');
    expect(stylesheet).not.toContain('.managed-trip-info strong { overflow: hidden;');
  });
});
