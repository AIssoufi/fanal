import { describe, expect, it } from 'vitest';

import { ICON_NAMES, isIconName } from './utils';

describe('ICON_NAMES', () => {
  it('lists the icons of the design system and of the mockups that draw their own', () => {
    expect(ICON_NAMES).toEqual([
      'alert',
      'calendar',
      'chart',
      'check',
      'chevronDown',
      'chevronLeft',
      'chevronRight',
      'clock',
      'close',
      'edit',
      'emoji',
      'home',
      'image',
      'info',
      'link',
      'lock',
      'logOut',
      'mail',
      'menu',
      'move',
      'plus',
      'refresh',
      'settings',
      'trash',
      'undo',
      'upload',
      'users',
      'wifiOff',
    ]);
  });
});

describe('isIconName', () => {
  it.each(ICON_NAMES)('accepts "%s"', (name) => {
    expect(isIconName(name)).toBe(true);
  });

  it.each(['Plus', 'chevron-left', '', ' plus', 'toString', 'constructor', '__proto__'])(
    'rejects "%s"',
    (name) => {
      expect(isIconName(name)).toBe(false);
    },
  );

  it.each([undefined, null, 42, {}, ['plus']])('rejects %j', (value) => {
    expect(isIconName(value)).toBe(false);
  });
});
