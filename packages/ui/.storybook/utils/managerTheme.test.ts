import { describe, expect, it } from 'vitest';

import { createManagerTheme, formatBrandTitle, pixelsOf } from './managerTheme';

describe('createManagerTheme', () => {
  it('takes the values of the table of the SbBrand mockup, the panel dark as in SbStory', () => {
    const theme = createManagerTheme({ version: '0.1.0' });

    expect(theme).toMatchObject({
      base: 'dark',
      brandUrl: 'https://storybook.issoufi.fr',
      brandTarget: '_self',
      appBg: '#15181C',
      appContentBg: '#15181C',
      appPreviewBg: '#F4F5F3',
      barBg: '#15181C',
      appBorderColor: '#2A2F35',
      colorPrimary: '#F0B13B',
      colorSecondary: '#0F6B60',
      textColor: '#FFFFFF',
      textMutedColor: '#C9CED3',
      inputBg: '#21252A',
      inputBorder: '#2A2F35',
      appBorderRadius: 10,
      inputBorderRadius: 10,
      fontBase: 'Inter, system-ui, sans-serif',
      fontCode: 'ui-monospace, Menlo, Consolas, monospace',
    });
  });

  it('shows the brand as HTML, with no image of its own', () => {
    const theme = createManagerTheme({ version: '0.1.0' });

    expect(theme.brandImage).toBeUndefined();
    expect(theme.brandTitle).toContain('alt="Fanal UI"');
  });

  it('builds without a version', () => {
    expect(createManagerTheme().brandTitle).not.toContain('>v');
  });
});

describe('formatBrandTitle', () => {
  it('shows the logo, then the version on the right', () => {
    const html = formatBrandTitle({ version: '0.1.0' });

    expect(html).toContain('<img src="brand-on-dark.svg" alt="Fanal UI" width="128" height="32"');
    expect(html).toContain('>v0.1.0</span>');
    expect(html.indexOf('<img')).toBeLessThan(html.indexOf('v0.1.0'));
  });

  it.each([undefined, '', '   '])('leaves the version out when it is %j', (version) => {
    const html = formatBrandTitle({ version });

    expect(html).toContain('alt="Fanal UI"');
    expect(html).not.toContain('>v');
  });

  it('escapes a version that holds HTML', () => {
    const html = formatBrandTitle({ version: '1.0.0<script>"' });

    expect(html).toContain('v1.0.0&lt;script&gt;&quot;');
    expect(html).not.toContain('<script>');
  });
});

describe('pixelsOf', () => {
  it.each([
    ['10px', 10],
    ['0px', 0],
    ['1.5px', 1.5],
    [' 12px ', 12],
  ])('reads %j as %d', (value, expected) => {
    expect(pixelsOf(value)).toBe(expected);
  });

  it.each(['10', '10rem', '50%', 'px', '', 'abc', null, undefined])(
    'gives 0 for %j, which is not a length in pixels',
    (value) => {
      expect(pixelsOf(value)).toBe(0);
    },
  );
});
