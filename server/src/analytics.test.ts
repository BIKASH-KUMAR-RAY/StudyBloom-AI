import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { buildWeeklyBuckets, summarizeStudyStreak } from './services/analytics.js';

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

describe('study streak analytics', () => {
  it('counts unique local study days and resets the current streak after a full missed day', () => {
    const logs = [
      { startedAt: new Date('2026-03-01T09:00:00.000Z'), actualDurationMinutes: 25 },
      { startedAt: new Date('2026-03-01T18:00:00.000Z'), actualDurationMinutes: 20 },
      { startedAt: new Date('2026-03-02T09:00:00.000Z'), actualDurationMinutes: 30 },
      { startedAt: new Date('2026-03-04T09:00:00.000Z'), actualDurationMinutes: 30 },
    ];

    assert.deepEqual(summarizeStudyStreak(logs, new Date('2026-03-05T12:00:00.000Z'), 'UTC'), {
      currentStreakDays: 1,
      longestStreakDays: 2,
    });
    assert.deepEqual(summarizeStudyStreak(logs, new Date('2026-03-06T12:00:00.000Z'), 'UTC'), {
      currentStreakDays: 0,
      longestStreakDays: 2,
    });
  });

  it('uses the student timezone when assigning study days', () => {
    const streak = summarizeStudyStreak([
      { startedAt: new Date('2026-12-01T18:30:00.000Z'), actualDurationMinutes: 25 },
      { startedAt: new Date('2026-12-02T18:30:00.000Z'), actualDurationMinutes: 25 },
    ], new Date('2026-12-02T20:00:00.000Z'), 'Asia/Kolkata');

    assert.deepEqual(streak, { currentStreakDays: 2, longestStreakDays: 2 });
  });
});
