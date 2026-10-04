// @vitest-environment node
/** The sidebar's order (prompt 35): About sits directly above Team, both on `/about`. */
import { describe, expect, it } from 'vitest';
import { DASHBOARD_AREAS, currentArea } from '../areas';

describe('DASHBOARD_AREAS', () => {
  it('lists About directly before Team, available, editing the about table', () => {
    const segments = DASHBOARD_AREAS.map(area => area.segment);
    const about = segments.indexOf('about');
    expect(about).toBeGreaterThan(-1);
    expect(segments[about + 1]).toBe('team');
    expect(DASHBOARD_AREAS[about]).toMatchObject({ table: 'about', available: true });
  });

  it('highlights About on /dashboard/about', () => {
    expect(currentArea('/dashboard/about')?.segment).toBe('about');
  });
});
