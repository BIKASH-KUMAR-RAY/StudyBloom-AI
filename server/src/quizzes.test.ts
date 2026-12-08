import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { ZodError } from 'zod';
import { generatedQuizSchema, scoreQuiz, summarizeWeakTopic } from './services/quizzes.js';

const questions = [
  { id: 'question-1', prompt: 'Which protocol is connection-oriented?', options: ['TCP', 'UDP', 'IP', 'ARP'], correctOption: 0, explanation: 'TCP establishes a connection.', difficulty: 'easy' as const },
  { id: 'question-2', prompt: 'What does ACK indicate?', options: ['Acknowledgment', 'Address', 'Access', 'Algorithm'], correctOption: 0, explanation: 'ACK acknowledges received data.', difficulty: 'medium' as const },
];

describe('topic quiz scoring', () => {
  it('scores answers on the server and returns explanations', () => {
    const result = scoreQuiz(questions, [
      { questionId: 'question-2', selectedOption: 0 },
      { questionId: 'question-1', selectedOption: 1 },
    ]);

    assert.equal(result.score, 1);
    assert.equal(result.totalQuestions, 2);
    assert.equal(result.accuracyPercent, 50);
    assert.equal(result.answers[0]?.explanation, 'TCP establishes a connection.');
    assert.equal(result.answers[0]?.isCorrect, false);
  });

  it('rejects duplicate, missing, and unknown question answers', () => {
    assert.throws(() => scoreQuiz(questions, [
      { questionId: 'question-1', selectedOption: 0 },
      { questionId: 'question-1', selectedOption: 0 },
    ]), /Duplicate question answer/);
    assert.throws(() => scoreQuiz(questions, [
      { questionId: 'question-1', selectedOption: 0 },
    ]), /Answer every question/);
    assert.throws(() => scoreQuiz(questions, [
      { questionId: 'question-1', selectedOption: 0 },
      { questionId: 'not-a-question', selectedOption: 0 },
    ]), /unknown question/);
  });

  it('requires repeated low performance before labeling a topic weak', () => {
    assert.equal(summarizeWeakTopic([{ accuracyPercent: 20 }]).isWeak, false);
    assert.equal(summarizeWeakTopic([{ accuracyPercent: 40 }, { accuracyPercent: 60 }]).isWeak, true);
    assert.equal(summarizeWeakTopic([{ accuracyPercent: 80 }, { accuracyPercent: 80 }]).isWeak, false);
  });

  it('requires four options for every generated question', () => {
    assert.throws(() => generatedQuizSchema.parse({
      questions: [{
        prompt: 'Question',
        options: ['A', 'B', 'C'],
        correctOption: 0,
        explanation: 'Explanation',
        difficulty: 'easy',
      }],
    }), ZodError);
  });
});
