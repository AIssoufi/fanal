import { describe, expect, it } from 'vitest';

import {
  addSlot,
  canAddSlot,
  formatSlotLabel,
  formatSlotsLimit,
  isSlot,
  normalizeSlots,
  removeSlot,
} from './slots';

/** Twelve slots, the most that an account keeps. */
const FULL = Array.from({ length: 12 }, (_, hour) => `${String(hour + 8).padStart(2, '0')}:00`);

describe('isSlot', () => {
  it.each(['00:00', '09:30', '12:00', '19:59', '23:59'])('takes %s', (value) => {
    expect(isSlot(value)).toBe(true);
  });

  it.each([
    '24:00',
    '9:30',
    '09:60',
    '09:3',
    '09h30',
    ' 09:30',
    '09:30\n',
    '09:30:00',
    '',
    undefined,
    null,
    930,
    ['09:30'],
  ])('refuses %j', (value) => {
    expect(isSlot(value)).toBe(false);
  });
});

describe('normalizeSlots', () => {
  it('sorts the slots, keeps each once, and leaves out what is not a time', () => {
    expect(normalizeSlots(['18:00', '09:30', '18:00', '25:00', 12, null, '12:00'])).toEqual([
      '09:30',
      '12:00',
      '18:00',
    ]);
  });

  it('gives no slot without slots', () => {
    expect(normalizeSlots()).toEqual([]);
    expect(normalizeSlots([])).toEqual([]);
  });
});

describe('canAddSlot', () => {
  it('lets an account take up to 12 slots', () => {
    expect(canAddSlot()).toBe(true);
    expect(canAddSlot(FULL.slice(1))).toBe(true);
    expect(canAddSlot(FULL)).toBe(false);
  });

  it('counts each slot once', () => {
    expect(canAddSlot([...FULL.slice(1), FULL[1] ?? ''])).toBe(true);
  });
});

describe('addSlot', () => {
  it('adds a slot at its place', () => {
    expect(addSlot({ slots: ['09:30', '18:00'], slot: '12:00' })).toEqual([
      '09:30',
      '12:00',
      '18:00',
    ]);
  });

  it('adds the first slot', () => {
    expect(addSlot({ slot: '07:15' })).toEqual(['07:15']);
  });

  it('leaves the slots as they are for a slot already there', () => {
    expect(addSlot({ slots: ['09:30'], slot: '09:30' })).toEqual(['09:30']);
  });

  it.each(['', '9:30', '24:00'])('leaves the slots as they are for %j', (slot) => {
    expect(addSlot({ slots: ['09:30'], slot })).toEqual(['09:30']);
  });

  it('adds nothing to a full list', () => {
    expect(addSlot({ slots: FULL, slot: '07:00' })).toEqual(FULL);
    expect(addSlot({ slots: FULL.slice(1), slot: '07:00' })).toHaveLength(12);
  });
});

describe('removeSlot', () => {
  it('removes a slot', () => {
    expect(removeSlot({ slots: ['09:30', '12:00', '18:00'], slot: '12:00' })).toEqual([
      '09:30',
      '18:00',
    ]);
  });

  it('leaves the slots for a slot that is not there', () => {
    expect(removeSlot({ slots: ['18:00', '09:30'], slot: '12:00' })).toEqual(['09:30', '18:00']);
  });

  it('removes nothing without slots', () => {
    expect(removeSlot({ slot: '12:00' })).toEqual([]);
  });
});

describe('formatSlotLabel', () => {
  it.each([
    ['09:30', '09 h 30'],
    ['00:00', '00 h 00'],
    ['23:59', '23 h 59'],
  ])('writes %s as « %s »', (slot, label) => {
    expect(formatSlotLabel(slot)).toBe(label);
  });

  it.each(['', '9:30', 'midi'])('keeps %j as it comes', (slot) => {
    expect(formatSlotLabel(slot)).toBe(slot);
  });
});

describe('formatSlotsLimit', () => {
  it('tells the most slots that an account keeps', () => {
    expect(formatSlotsLimit()).toBe('12 créneaux au plus.');
  });
});
