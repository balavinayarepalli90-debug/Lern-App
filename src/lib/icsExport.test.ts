import { describe, expect, it } from 'vitest';
import { DEMO_SLOTS } from '../data/demoFixtures';
import { exportTimetableIcs, holidayDatesFor } from './icsExport';

describe('icsExport', () => {
  it('writes RFC 5545 headers, weekly RRULE, and Berlin holiday EXDATEs', () => {
    const ics = exportTimetableIcs(DEMO_SLOTS, 'BE', new Date('2026-12-14T12:00:00'));
    expect(ics.startsWith('BEGIN:VCALENDAR')).toBe(true);
    expect(ics).toContain('VERSION:2.0');
    expect(ics).toContain('RRULE:FREQ=WEEKLY');
    expect(ics).toContain('END:VCALENDAR');
    const holidays = holidayDatesFor('BE');
    expect(holidays).toContain('2026-12-23');
    expect(ics).toContain('EXDATE:');
    expect(ics).toContain('20261223');
    expect(ics).toContain('T-MATH');
    expect(ics).not.toMatch(/Herr |Frau /);
  });
});
