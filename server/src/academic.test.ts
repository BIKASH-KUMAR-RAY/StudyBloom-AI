import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { ZodError } from 'zod';
import { envSchema } from './config/env.js';
import { academicProfilePatchSchema, subjectSchema } from './validators/academic.js';

describe('academic data validation', () => {
  it('accepts extensible engineering branches and bounds academic terms', () => {
    const profile = academicProfilePatchSchema.parse({
      branch: 'Artificial Intelligence and Data Science',
      academicYear: 4,
      currentSemester: 8,
      institution: 'Example Institute of Technology',
    });

    assert.equal(profile.branch, 'Artificial Intelligence and Data Science');
    assert.equal(profile.currentSemester, 8);
    assert.throws(
      () => academicProfilePatchSchema.parse({ currentSemester: 13 }),
      ZodError,
    );
  });

  it('continues accepting legacy subjects while validating nested syllabus topics', () => {
    const subject = subjectSchema.parse({
      name: 'Database Management Systems',
      difficulty: 'hard',
      preparationLevel: 2,
      priority: 'high',
      topics: ['Relational algebra'],
      units: [{
        title: 'Relational Model',
        order: 0,
        topics: [{
          title: 'Relational algebra',
          difficulty: 'medium',
          estimatedMinutes: 45,
          completed: false,
        }],
      }],
    });

    assert.equal(subject.topics?.[0], 'Relational algebra');
    assert.equal(subject.units?.[0]?.topics[0]?.estimatedMinutes, 45);
  });

  it('rejects invalid topic durations', () => {
    assert.throws(() => subjectSchema.parse({
      name: 'Operating Systems',
      difficulty: 'medium',
      preparationLevel: 3,
      priority: 'medium',
      units: [{
        title: 'Processes',
        order: 0,
        topics: [{ title: 'Scheduling', estimatedMinutes: 1441 }],
      }],
    }), ZodError);
  });

  it('rejects development authentication bypass in production configuration', () => {
    const config = envSchema.safeParse({ NODE_ENV: 'production', DEV_AUTH_BYPASS: 'true' });
    assert.equal(config.success, false);
  });
});
