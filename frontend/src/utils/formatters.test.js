import { describe, it, expect } from 'vitest';
import {
  formatCurrency,
  formatTime12h,
  getInitials,
  getTripDurationDays,
} from './formatters';

describe('formatters utilities', () => {
  it('formats INR currency cleanly', () => {
    expect(formatCurrency(18000, 'INR')).toContain('18,000');
  });

  it('converts 24h time strings to 12h AM/PM', () => {
    expect(formatTime12h('08:00')).toBe('08:00 AM');
    expect(formatTime12h('13:00')).toBe('01:00 PM');
    expect(formatTime12h('18:00')).toBe('06:00 PM');
  });

  it('computes initials and trip duration days accurately', () => {
    expect(getInitials('Aarav Mehta')).toBe('AM');
    expect(getTripDurationDays('2026-12-10', '2026-12-13')).toBe(4);
  });
});
