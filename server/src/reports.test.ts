import assert from 'node:assert/strict';
import test from 'node:test';
import { calculateWeeklyReport, getWeekRange } from './services/reports.js';

test('weekly report dates follow the student timezone and Monday week boundary', () => {
  assert.deepEqual(
    getWeekRange(new Date('2026-03-16T00:30:00.000Z'), 'America/Los_Angeles'),
    { weekStart: '2026-03-09', weekEnd: '2026-03-15', today: '2026-03-15' },
  );
  assert.throws(
    () => getWeekRange(new Date('2026-03-12T12:00:00.000Z'), 'UTC', '2026-03-15'),
    /must start on a Monday/,
  );
});

test('weekly report calculates planned and actual work, syllabus progress, quiz results, and priorities', () => {
  const recentAttempt = {
    subjectId: 'subject-1',
    subjectNameSnapshot: 'Computer Networks',
    unitId: 'unit-1',
    unitNameSnapshot: 'Transport',
    topicId: 'topic-2',
    topicNameSnapshot: 'TCP congestion control',
    accuracyPercent: 50,
    score: 1,
    totalQuestions: 2,
    submittedAt: new Date('2026-03-11T12:00:00.000Z'),
  };
  const report = calculateWeeklyReport({
    weekStart: '2026-03-09',
    weekEnd: '2026-03-15',
    today: '2026-03-12',
    timezone: 'UTC',
    plans: [{
      status: 'active',
      createdAt: new Date('2026-03-08T12:00:00.000Z'),
      sessions: [
        { date: '2026-03-09', durationMinutes: 60, status: 'completed', subjectNameSnapshot: 'Computer Networks', topic: 'TCP handshake' },
        { date: '2026-03-10', durationMinutes: 45, status: 'pending', subjectNameSnapshot: 'Computer Networks', topic: 'TCP congestion control' },
        { date: '2026-03-11', durationMinutes: 45, status: 'skipped', subjectNameSnapshot: 'Computer Networks', topic: 'TCP congestion control' },
      ],
    }],
    logs: [
      { startedAt: new Date('2026-03-11T12:00:00.000Z'), actualDurationMinutes: 85 },
      { startedAt: new Date('2026-03-16T12:00:00.000Z'), actualDurationMinutes: 30 },
    ],
    subjects: [
      {
        _id: 'subject-1',
        name: 'Computer Networks',
        priority: 'high',
        units: [{
          _id: 'unit-1',
          title: 'Transport',
          topics: [
            { _id: 'topic-1', title: 'TCP handshake', completed: true, difficulty: 'easy' },
            { _id: 'topic-2', title: 'TCP congestion control', completed: false, difficulty: 'hard' },
          ],
        }],
      },
      { _id: 'subject-legacy', name: 'Legacy Networks' },
    ],
    attempts: [{
      ...recentAttempt,
      accuracyPercent: 75,
      score: 3,
      totalQuestions: 4,
      submittedAt: new Date('2026-03-10T12:00:00.000Z'),
    }],
    recentAttempts: [
      recentAttempt,
      { ...recentAttempt, accuracyPercent: 60, submittedAt: new Date('2026-03-10T12:00:00.000Z') },
    ],
    exams: [{ title: 'Networks exam', date: new Date('2026-03-17T12:00:00.000Z'), subjectIds: ['subject-1'] }],
  });

  assert.equal(report.plannedMinutes, 150);
  assert.equal(report.actualMinutes, 85);
  assert.equal(report.completedTasks, 1);
  assert.equal(report.incompleteTasks, 2);
  assert.equal(report.missedSessions, 2);
  assert.deepEqual(report.quizPerformance, {
    attempts: 1,
    correctAnswers: 3,
    totalQuestions: 4,
    averageAccuracy: 75,
  });
  assert.equal(report.subjects[0]?.units[0]?.completedTopics, 1);
  assert.deepEqual(report.subjects.find(subject => subject.name === 'Legacy Networks')?.units, []);
  assert.equal(report.weakTopics[0]?.topicId, 'topic-2');
  assert.equal(report.nextWeekPriorities[0]?.priority, 'high');
  assert.match(report.nextWeekPriorities[0]?.reason ?? '', /examination is in 5 days/);
});
