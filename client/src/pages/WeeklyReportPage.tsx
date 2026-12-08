import { useCallback, useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { api } from '../services/api';
import { Layout } from '../components/Layout';

type WeeklyReport = {
  weekStart: string;
  weekEnd: string;
  plannedMinutes: number;
  actualMinutes: number;
  completedTasks: number;
  incompleteTasks: number;
  missedSessions: number;
  subjects: Array<{
    subjectId: string;
    name: string;
    units: Array<{
      unitId: string;
      title: string;
      totalTopics: number;
      completedTopics: number;
      topics: Array<{ topicId: string; title: string; completed: boolean; difficulty: 'easy' | 'medium' | 'hard' }>;
    }>;
  }>;
  quizPerformance: {
    attempts: number;
    correctAnswers: number;
    totalQuestions: number;
    averageAccuracy: number;
  };
  weakTopics: Array<{
    topicId: string;
    topicName: string;
    unitName: string;
    subjectName: string;
    attempts: number;
    averageAccuracy: number;
  }>;
  nextWeekPriorities: Array<{
    topicId: string;
    topicName: string;
    unitName: string;
    subjectName: string;
    priority: 'high' | 'medium' | 'low';
    reason: string;
  }>;
};

function formatMinutes(minutes: number) {
  return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
}

export function WeeklyReportPage() {
  const [report, setReport] = useState<WeeklyReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const loadReport = useCallback(async () => {
    try {
      const response = await api.get('/reports/weekly');
      setReport(response.data.data);
      setError('');
    } catch {
      setError('Could not load your weekly report. Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void loadReport(); }, [loadReport]);
  const refresh = () => {
    setLoading(true);
    void loadReport();
  };

  return <Layout><div className="dashboard">
    <div className="page-header">
      <div><h1>Weekly report</h1><p>Study activity, syllabus progress, and evidence-based priorities.</p></div>
      <button className="button secondary" onClick={refresh} disabled={loading}><RefreshCw size={16} /> Refresh report</button>
    </div>
    {loading ? <div className="chart-message">Preparing your weekly report…</div>
      : error ? <div className="chart-message error" role="alert">{error}</div>
        : report ? <>
          <div className="report-period">Week of {report.weekStart} – {report.weekEnd}</div>
          <div className="stat-grid report-stat-grid">
            <div className="stat-card indigo"><span>Planned study time</span><strong>{formatMinutes(report.plannedMinutes)}</strong><small>From your active study plan</small></div>
            <div className="stat-card blue"><span>Actual study time</span><strong>{formatMinutes(report.actualMinutes)}</strong><small>From saved study logs</small></div>
            <div className="stat-card teal"><span>Completed tasks</span><strong>{report.completedTasks}</strong><small>{report.incompleteTasks} incomplete · {report.missedSessions} missed</small></div>
            <div className="stat-card coral"><span>Quiz accuracy</span><strong>{report.quizPerformance.averageAccuracy}%</strong><small>{report.quizPerformance.attempts} attempts · {report.quizPerformance.correctAnswers}/{report.quizPerformance.totalQuestions} correct</small></div>
          </div>
          <div className="report-grid">
            <section className="panel">
              <div className="panel-head"><div><span>Current syllabus</span><h2>Topic progress</h2></div></div>
              {report.subjects.length ? report.subjects.map(subject => {
                const total = subject.units.reduce((sum, unit) => sum + unit.totalTopics, 0);
                const completed = subject.units.reduce((sum, unit) => sum + unit.completedTopics, 0);
                const percent = total ? Math.round((completed / total) * 100) : 0;
                return <div className="subject-report" key={subject.subjectId}>
                  <div className="subject-report-heading"><strong>{subject.name}</strong><span>{completed}/{total} topics · {percent}%</span></div>
                  <div className="progress-track"><i style={{ width: `${percent}%` }} /></div>
                  {subject.units.map(unit => <div className="unit-report" key={unit.unitId}>
                    <strong>{unit.title}</strong><span>{unit.completedTopics}/{unit.totalTopics} complete</span>
                  </div>)}
                </div>;
              }) : <p className="empty-inline">Add subjects and structured syllabus topics to track completion.</p>}
            </section>
            <section className="panel">
              <div className="panel-head"><div><span>Revision signals</span><h2>Weak topics</h2></div></div>
              {report.weakTopics.length ? report.weakTopics.map(topic => <div className="report-list-row" key={topic.topicId}>
                <div><strong>{topic.topicName}</strong><small>{topic.subjectName} · {topic.unitName} · {topic.attempts} recent attempts</small></div>
                <b>{topic.averageAccuracy}%</b>
              </div>) : <p className="empty-inline">No topics currently meet the repeated low-accuracy threshold.</p>}
            </section>
            <section className="panel report-priorities">
              <div className="panel-head"><div><span>Suggested focus</span><h2>Next-week priorities</h2></div></div>
              {report.nextWeekPriorities.length ? report.nextWeekPriorities.map((item, index) => <div className="priority-row" key={`${item.topicId}-${index}`}>
                <span className={`priority-badge ${item.priority}`}>{item.priority}</span>
                <div><strong>{item.topicName}</strong><small>{item.subjectName} · {item.unitName}</small><p>{item.reason}</p></div>
              </div>) : <p className="empty-inline">Your structured syllabus is complete. Keep practicing and logging study sessions.</p>}
            </section>
          </div>
        </> : <div className="chart-message">No report data is available yet.</div>}
  </div></Layout>;
}
