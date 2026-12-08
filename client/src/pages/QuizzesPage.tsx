import { useEffect, useMemo, useState } from 'react';
import { api } from '../services/api';
import { Layout } from '../components/Layout';
import type { Subject } from '../types';

type QuizQuestion = {
  questionId: string;
  prompt: string;
  options: string[];
  difficulty: 'easy' | 'medium' | 'hard';
};

type QuizAttemptResult = {
  score: number;
  totalQuestions: number;
  accuracyPercent: number;
  weakTopic: boolean;
  recentAttempts: number;
  recentAverageAccuracy: number;
  answers: Array<{
    questionId: string;
    prompt: string;
    options: string[];
    selectedOption: number;
    correctOption: number;
    isCorrect: boolean;
    explanation: string;
  }>;
};

type QuizHistoryItem = {
  _id: string;
  subjectNameSnapshot: string;
  unitNameSnapshot: string;
  topicNameSnapshot: string;
  accuracyPercent: number;
  score: number;
  totalQuestions: number;
  submittedAt: string;
};

type WeakTopic = {
  topicId: string;
  subjectName: string;
  unitName: string;
  topicName: string;
  attempts: number;
  averageAccuracy: number;
};

export function QuizzesPage() {
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [subjectId, setSubjectId] = useState('');
  const [unitId, setUnitId] = useState('');
  const [topicId, setTopicId] = useState('');
  const [difficulty, setDifficulty] = useState<'easy' | 'medium' | 'hard'>('medium');
  const [questionCount, setQuestionCount] = useState(5);
  const [quizId, setQuizId] = useState('');
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [result, setResult] = useState<QuizAttemptResult | null>(null);
  const [history, setHistory] = useState<QuizHistoryItem[]>([]);
  const [weakTopics, setWeakTopics] = useState<WeakTopic[]>([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const selectedSubject = subjects.find(subject => subject._id === subjectId);
  const units = selectedSubject?.units ?? [];
  const selectedUnit = units.find(unit => unit._id === unitId);
  const topics = selectedUnit?.topics ?? [];
  const selectedTopic = topics.find(topic => Boolean(topic._id) && topic._id === topicId);
  const allAnswered = questions.length > 0 && questions.every(question => answers[question.questionId] !== undefined);
  const historyTitle = useMemo(() => selectedTopic?.title ?? 'Recent attempts', [selectedTopic]);

  const loadLearningData = async () => {
    try {
      const [subjectResponse, historyResponse, weakResponse] = await Promise.all([
        api.get('/subjects'),
        api.get('/quizzes/history'),
        api.get('/quizzes/weak-topics'),
      ]);
      setSubjects(subjectResponse.data.data);
      setHistory(historyResponse.data.data);
      setWeakTopics(weakResponse.data.data);
    } catch {
      setError('Could not load quiz data. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void loadLearningData(); }, []);

  const clearQuiz = () => {
    setQuizId('');
    setQuestions([]);
    setAnswers({});
    setResult(null);
  };

  const generate = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!subjectId || !unitId || !topicId) return;
    setGenerating(true);
    setError('');
    clearQuiz();
    try {
      const response = await api.post('/quizzes/generate', { subjectId, unitId, topicId, difficulty, questionCount });
      setQuizId(response.data.data.quizId);
      setQuestions(response.data.data.questions);
    } catch {
      setError('Could not generate a quiz for this topic. Please try again.');
    } finally {
      setGenerating(false);
    }
  };

  const submit = async () => {
    if (!quizId || !allAnswered || submitting) return;
    setSubmitting(true);
    setError('');
    try {
      const response = await api.post(`/quizzes/${quizId}/attempts`, {
        answers: questions.map(question => ({ questionId: question.questionId, selectedOption: answers[question.questionId] })),
      });
      setResult(response.data.data);
    } catch {
      setError('Could not submit this quiz. Your answers are still on this page; please retry.');
      setSubmitting(false);
      return;
    }
    try {
      const [historyResponse, weakResponse] = await Promise.all([
        api.get('/quizzes/history'),
        api.get('/quizzes/weak-topics'),
      ]);
      setHistory(historyResponse.data.data);
      setWeakTopics(weakResponse.data.data);
    } catch {
      setError('Your quiz was scored, but history could not be refreshed.');
    } finally {
      setSubmitting(false);
    }
  };

  return <Layout><div className="dashboard">
    <div className="page-header"><div><h1>Topic quizzes</h1><p>Check understanding with answers scored by the server.</p></div></div>
    {error && <div className="form-message error" role="alert">{error}</div>}
    {loading ? <div className="chart-message">Loading your syllabus and quiz history…</div> : <div className="learning-grid">
      <section className="panel quiz-builder">
        <div className="panel-head"><div><span>Practice</span><h2>Build a topic quiz</h2></div></div>
        {!subjects.length ? <div className="empty-state compact"><p>Add a subject and structured units/topics before generating quizzes.</p></div> : <form onSubmit={generate}>
          <label>Subject<select value={subjectId} onChange={event => { setSubjectId(event.target.value); setUnitId(''); setTopicId(''); clearQuiz(); }} required>
            <option value="">Choose a subject</option>{subjects.map(subject => <option key={subject._id} value={subject._id}>{subject.name}</option>)}
          </select></label>
          <label>Unit<select value={unitId} onChange={event => { setUnitId(event.target.value); setTopicId(''); clearQuiz(); }} required disabled={!units.length}>
            <option value="">Choose a unit</option>{units.map((unit, index) => <option key={unit._id ?? `unit-${index}`} value={unit._id ?? ''}>{unit.title}</option>)}
          </select></label>
          <label>Topic<select value={topicId} onChange={event => { setTopicId(event.target.value); clearQuiz(); }} required disabled={!topics.length}>
            <option value="">Choose a topic</option>{topics.map((topic, index) => <option key={topic._id ?? `topic-${index}`} value={topic._id ?? ''}>{topic.title}</option>)}
          </select></label>
          {selectedTopic?.completed && <p className="topic-status">This topic is marked studied; quiz performance is tracked separately.</p>}
          <div className="form-grid">
            <label>Difficulty<select value={difficulty} onChange={event => setDifficulty(event.target.value as typeof difficulty)}><option value="easy">Easy</option><option value="medium">Medium</option><option value="hard">Hard</option></select></label>
            <label>Questions<select value={questionCount} onChange={event => setQuestionCount(Number(event.target.value))}><option value={3}>3</option><option value={5}>5</option><option value={10}>10</option></select></label>
          </div>
          <button className="button primary full" type="submit" disabled={generating || !selectedTopic}>{generating ? 'Generating…' : 'Generate quiz'}</button>
        </form>}
      </section>
      <section className="panel quiz-workspace">
        {!questions.length ? <div className="empty-state compact"><span className="profile-section-label">StudyBloom AI</span><h3>Your quiz will appear here</h3><p>Choose a subject, unit, and topic to begin.</p></div> : <>
          <div className="panel-head"><div><span>{selectedSubject?.name} · {selectedUnit?.title}</span><h2>{selectedTopic?.title}</h2></div></div>
          {questions.map((question, questionIndex) => {
            const reviewed = result?.answers.find(answer => answer.questionId === question.questionId);
            return <article className={`quiz-question ${reviewed ? reviewed.isCorrect ? 'correct' : 'incorrect' : ''}`} key={question.questionId}>
              <h3><span>{questionIndex + 1}.</span> {question.prompt}</h3>
              <div className="quiz-options">{question.options.map((option, optionIndex) => <label key={`${question.questionId}-${optionIndex}`} className={reviewed && reviewed.correctOption === optionIndex ? 'correct-option' : ''}>
                <input type="radio" name={question.questionId} checked={answers[question.questionId] === optionIndex} disabled={Boolean(result)} onChange={() => setAnswers(current => ({ ...current, [question.questionId]: optionIndex }))} />
                <span>{option}</span>
              </label>)}</div>
              {reviewed && <p className="quiz-explanation">{reviewed.isCorrect ? 'Correct. ' : 'Review this one. '}{reviewed.explanation}</p>}
            </article>;
          })}
          {result ? <div className="quiz-result" role="status"><strong>{result.score}/{result.totalQuestions} · {result.accuracyPercent}%</strong><span>{result.weakTopic ? 'Repeated low scores: add this topic to your revision priorities.' : 'Keep practicing; study completion and mastery are tracked separately.'}</span></div> : <button className="button primary full" onClick={() => void submit()} disabled={!allAnswered || submitting}>{submitting ? 'Scoring…' : 'Submit answers'}</button>}
        </>}
      </section>
      <section className="panel quiz-history">
        <div className="panel-head"><div><span>{historyTitle}</span><h2>Recent quiz attempts</h2></div></div>
        {history.length ? history.slice(0, 8).map(attempt => <div className="report-list-row" key={attempt._id}>
          <div><strong>{attempt.topicNameSnapshot}</strong><small>{attempt.subjectNameSnapshot} · {attempt.unitNameSnapshot} · {new Date(attempt.submittedAt).toLocaleDateString()}</small></div>
          <b>{attempt.score}/{attempt.totalQuestions} ({attempt.accuracyPercent}%)</b>
        </div>) : <p className="empty-inline">No quiz attempts yet.</p>}
      </section>
      <section className="panel weak-topic-panel">
        <div className="panel-head"><div><span>Evidence-based</span><h2>Topics to revisit</h2></div></div>
        {weakTopics.length ? weakTopics.map(topic => <div className="report-list-row" key={topic.topicId}>
          <div><strong>{topic.topicName}</strong><small>{topic.subjectName} · {topic.unitName} · {topic.attempts} recent attempts</small></div>
          <b>{topic.averageAccuracy}%</b>
        </div>) : <p className="empty-inline">Weak topics appear after repeated quiz results below 65% accuracy.</p>}
      </section>
    </div>}
  </div></Layout>;
}
