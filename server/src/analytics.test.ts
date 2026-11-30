import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { buildWeeklyBuckets } from './services/analytics.js';

describe('weekly analytics buckets', () => {
  it('includes today and groups study time by the student timezone', () => {
    const buckets = buildWeeklyBuckets([
      { startedAt: new Date('2026-11-30T18:30:00.000Z'), actualDurationMinutes: 45 },
      { startedAt: new Date('2026-11-30T10:00:00.000Z'), actualDurationMinutes: 20 },
    ], new Date('2026-11-30T20:00:00.000Z'), 'Asia/Kolkata');

    assert.deepEqual(buckets, [
      { date: '2026-11-25', minutes: 0 },
      { date: '2026-11-26', minutes: 0 },
      { date: '2026-11-27', minutes: 0 },
      { date: '2026-11-28', minutes: 0 },
      { date: '2026-11-29', minutes: 0 },
      { date: '2026-11-30', minutes: 20 },
      { date: '2026-12-01', minutes: 45 },
    ]);
  });
});
