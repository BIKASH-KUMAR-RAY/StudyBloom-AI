import { BrowserRouter, Link, Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { useCallback, useEffect, useState } from 'react';
import { motion } from 'motion/react';
import axios from 'axios';
import { SignInButton, SignUpButton, useAuth } from '@clerk/react';
import { ArrowRight, BookOpen, CalendarDays, Check, Clock3, GraduationCap, Menu, Play, RefreshCw, Sparkles, Target, X } from 'lucide-react';
import { AssistantMessage } from './components/AssistantMessage';
import { Layout } from './components/Layout';
import { QuizzesPage } from './pages/QuizzesPage';
import { WeeklyReportPage } from './pages/WeeklyReportPage';
import { api } from './services/api';
import type { AcademicProfile, Subject, Topic, Unit, Examination, StudyPlan } from './types';

function Landing() {
  const [menu, setMenu] = useState(false);
  const { isLoaded, isSignedIn } = useAuth();
  return (
    <div className="landing">
      <nav className="landing-nav">
        <Link className="brand" to="/"><span className="brand-mark"><Sparkles size={19} /></span><span>StudyBloom</span></Link>
        <div className={`landing-links ${menu ? 'open' : ''}`}>
          <a href="#features" onClick={() => setMenu(false)}>Features</a>
          <a href="#how" onClick={() => setMenu(false)}>How it works</a>
          <a href="#impact" onClick={() => setMenu(false)}>Our mission</a>
          {isLoaded && (isSignedIn ? <Link className="button primary small" to="/app">Open dashboard <ArrowRight size={15} /></Link> : <>
            <SignInButton mode="modal" fallbackRedirectUrl="/app"><button className="button secondary small">Log in</button></SignInButton>
            <SignUpButton mode="modal" fallbackRedirectUrl="/app"><button className="button primary small">Get started <ArrowRight size={15} /></button></SignUpButton>
          </>)}
        </div>
        <button className="icon-button menu-button" onClick={() => setMenu(!menu)}>{menu ? <X /> : <Menu />}</button>
      </nav>
      <header className="hero-section">
        <motion.div className="hero-copy" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }}>
          <div className="eyebrow"><Sparkles size={15} /> Your personal AI study companion</div>
          <h1>Your learning journey,<br /><span>intelligently planned.</span></h1>
          <p>Build better study habits, create personalized learning schedules and achieve your academic goals with AI-powered guidance.</p>
          <div className="hero-actions">
            {isSignedIn ? <Link className="button primary" to="/app">Start planning <ArrowRight size={17} /></Link> : <SignUpButton mode="modal" fallbackRedirectUrl="/app"><button className="button primary">Start planning <ArrowRight size={17} /></button></SignUpButton>}
            <a className="button secondary" href="#how"><Play size={16} fill="currentColor" /> See how it works</a>
          </div>
          <div className="trust-row"><span><Check size={14} /> Personalized</span><span><Check size={14} /> Progress-focused</span><span><Check size={14} /> Always organized</span></div>
        </motion.div>
        <motion.div className="hero-visual" initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.12 }}>
          <div className="orbit orbit-one" /><div className="orbit orbit-two" />
          <div className="planner-preview">
            <div className="preview-head"><div><span className="preview-date">TUESDAY, NOV 25</span><strong>Your study plan</strong></div><div className="preview-avatar">AM</div></div>
            <div className="preview-stats"><div><span>Study time</span><strong>3h 20m</strong></div><div><span>Completed</span><strong>4 / 6</strong></div></div>
            <div className="preview-card"><span className="subject-dot purple" /><div><strong>Mathematics</strong><small>Quadratic equations</small></div><b>09:00</b></div>
            <div className="preview-card"><span className="subject-dot teal" /><div><strong>Physics</strong><small>Work and energy</small></div><b>11:30</b></div>
            <div className="preview-card muted"><span className="subject-dot blue" /><div><strong>English Literature</strong><small>Poetry revision</small></div><b>14:00</b></div>
          </div>
          <div className="float-card progress-float"><span>Weekly progress</span><strong>78%</strong><div className="mini-progress"><i /></div></div>
          <div className="float-card ai-float"><span className="ai-icon"><Sparkles size={16} /></span><div><strong>Plan ready</strong><small>Personalized for you</small></div></div>
        </motion.div>
      </header>
      <section className="landing-section" id="features">
        <div className="section-heading"><span>Everything you need</span><h2>A calmer way to prepare</h2></div>
        <div className="feature-grid">
          {[{ icon: Sparkles, title: 'AI study plans', text: 'Turn your subjects, goals and availability into a balanced schedule.' }, { icon: Target, title: 'Track real progress', text: 'See your study habits and subject progress grow with actual activity.' }, { icon: Clock3, title: 'Focused sessions', text: 'Use a flexible focus timer and save completed learning time.' }].map((item, i) => (
            <motion.article key={item.title} className={`feature-card feature-${i}`} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}><item.icon /><h3>{item.title}</h3><p>{item.text}</p></motion.article>
          ))}
        </div>
      </section>
      <section className="how-section landing-section" id="how">
        <div className="section-heading"><span>How it works</span><h2>From goals to a clear plan</h2></div>
        <div className="steps"><div><b>1</b><h3>Tell us your goals</h3><p>Add subjects, exams and available time.</p></div><div><b>2</b><h3>Generate your plan</h3><p>AI organizes a schedule around your priorities.</p></div><div><b>3</b><h3>Learn and adjust</h3><p>Track sessions and adapt as your progress changes.</p></div></div>
      </section>
      <section className="impact-section" id="impact"><div><span><GraduationCap /> SDG 4</span><h2>Learning opportunities, better organized.</h2><p>StudyBloom supports Quality Education by helping learners build consistent, accessible study habits.</p></div>{isSignedIn ? <Link className="button white" to="/app">Build your study plan <ArrowRight size={17} /></Link> : <SignUpButton mode="modal" fallbackRedirectUrl="/app"><button className="button white">Build your study plan <ArrowRight size={17} /></button></SignUpButton>}</section>
      <footer><Link className="brand" to="/"><span className="brand-mark"><Sparkles size={18} /></span><span>StudyBloom</span></Link><p>Plan thoughtfully. Learn confidently.</p><small>© 2026 StudyBloom</small></footer>
    </div>
  );
}

function PageHeader({ title, subtitle, action }: { title: string; subtitle: string; action?: React.ReactNode }) {
  return <div className="page-header"><div><h1>{title}</h1><p>{subtitle}</p></div>{action}</div>;
}

function Dashboard() {
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [exams, setExams] = useState<Examination[]>([]);
  const [plan, setPlan] = useState<StudyPlan | null>(null);
  const [summary, setSummary] = useState<{
    totalStudyMinutes: number;
    completedSessions: number;
    currentStreakDays: number;
    longestStreakDays: number;
  }>({ totalStudyMinutes: 0, completedSessions: 0, currentStreakDays: 0, longestStreakDays: 0 });
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  useEffect(() => {
    Promise.all([api.get('/subjects'), api.get('/exams'), api.get('/plans'), api.get('/analytics/summary')]).then(([s, e, p, a]) => {
      setSubjects(s.data.data); setExams(e.data.data); setPlan(p.data.data[0] || null); setSummary(a.data.data);
    }).finally(() => setLoading(false));
  }, []);
  const minutes = summary.totalStudyMinutes;
  const today = new Date().toISOString().slice(0, 10);
  const todays = plan?.sessions.filter((session) => session.date === today) || [];
  return (
    <Layout><div className="dashboard">
      <PageHeader title={`Good ${new Date().getHours() < 12 ? 'morning' : 'afternoon'}, student`} subtitle={new Intl.DateTimeFormat('en', { weekday: 'long', month: 'long', day: 'numeric' }).format(new Date())} action={<button className="button primary" onClick={() => navigate('/app/plans')}><Sparkles size={16} /> Generate plan</button>} />
      {loading ? <div className="skeleton-grid">{[1,2,3,4].map(i => <div className="skeleton" key={i} />)}</div> : <>
        <div className="stat-grid">
          <div className="stat-card indigo"><span>Total study time</span><strong>{Math.floor(minutes / 60)}h {minutes % 60}m</strong><small>Across saved sessions</small></div>
          <div className="stat-card blue"><span>Sessions completed</span><strong>{summary.completedSessions}</strong><small>Keep up the rhythm</small></div>
          <div className="stat-card teal"><span>Current streak</span><strong>{summary.currentStreakDays} {summary.currentStreakDays === 1 ? 'day' : 'days'}</strong><small>{summary.currentStreakDays ? 'Keep your study rhythm going' : 'Log a session to start your streak'}</small></div>
          <div className="stat-card coral"><span>Longest streak</span><strong>{summary.longestStreakDays} {summary.longestStreakDays === 1 ? 'day' : 'days'}</strong><small>Your personal best</small></div>
          <div className="stat-card teal"><span>Subjects</span><strong>{subjects.length}</strong><small>{subjects.length ? 'Active learning areas' : 'Add your first subject'}</small></div>
          <div className="stat-card coral"><span>Upcoming exams</span><strong>{exams.length}</strong><small>{exams.length ? 'Plan with deadlines in mind' : 'No exams scheduled'}</small></div>
        </div>
        <div className="dashboard-grid">
          <section className="panel today-panel"><div className="panel-head"><div><span>Today</span><h2>Your schedule</h2></div><button onClick={() => navigate('/app/plans')}>View plan</button></div>
            {todays.length ? todays.map(session => <SessionCard key={session._id} session={session} />) : <div className="empty-state"><CalendarDays /><h3>A clear day</h3><p>Generate a plan to add study sessions.</p><button className="button secondary" onClick={() => navigate('/app/plans')}>Create plan</button></div>}
          </section>
          <section className="panel exams-panel"><div className="panel-head"><div><span>Deadlines</span><h2>Examinations</h2></div></div>
            {exams.length ? exams.slice(0,4).map(exam => <div className="exam-row" key={exam._id}><div className="exam-date"><b>{new Date(exam.date).getDate()}</b><span>{new Intl.DateTimeFormat('en', { month: 'short' }).format(new Date(exam.date))}</span></div><div><strong>{exam.title}</strong><small>{Math.max(0, Math.ceil((new Date(exam.date).getTime() - Date.now()) / 86400000))} days away</small></div></div>) : <div className="empty-state compact"><Target /><p>Add an upcoming examination.</p></div>}
          </section>
        </div>
      </>}
    </div></Layout>
  );
}

function SessionCard({ session, onComplete }: { session: StudyPlan['sessions'][number]; onComplete?: (session: StudyPlan['sessions'][number]) => void }) {
  return <div className={`session-card ${session.status === 'completed' ? 'completed' : ''}`}><div className="session-time"><strong>{session.startTime}</strong><span>{session.durationMinutes} min</span></div><div className="session-content"><span className={`subject-dot ${session.priority === 'high' ? 'purple' : 'teal'}`} /><div><strong>{session.subjectNameSnapshot}</strong><small>{session.topic}</small></div></div><button className="complete-button" onClick={() => onComplete?.(session)} aria-label="Mark complete">{session.status === 'completed' ? <Check /> : null}</button></div>;
}

const academicDays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

const emptyAcademicProfile: AcademicProfile = {
  name: '',
  institution: '',
  branch: '',
  academicYear: 1,
  currentSemester: 1,
  curriculum: '',
  dailyStudyHours: 2,
  preferredStudyTime: 'morning',
  availableDays: [],
  timezone: 'UTC',
  academicGoals: '',
};

function AcademicProfilePage() {
  const [profile, setProfile] = useState<AcademicProfile>(emptyAcademicProfile);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loadError, setLoadError] = useState(false);

  const loadProfile = useCallback(async () => {
    setLoading(true);
    try {
      const response = await api.get('/users/me');
      const saved = response.data.data;
      setLoadError(false);
      if (saved) {
        setProfile(current => ({
          ...current,
          ...saved,
          institution: saved.institution ?? '',
          branch: saved.branch ?? '',
          academicYear: saved.academicYear ?? 1,
          currentSemester: saved.currentSemester ?? 1,
          curriculum: saved.curriculum ?? '',
          availableDays: saved.availableDays ?? [],
        }));
      }
      setError('');
    } catch {
      setLoadError(true);
      setError('Could not load your academic profile. Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    let active = true;
    api.get('/users/me').then(response => {
      if (!active) return;
      const saved = response.data.data;
      if (saved) {
        setProfile(current => ({
          ...current,
          ...saved,
          institution: saved.institution ?? '',
          branch: saved.branch ?? '',
          academicYear: saved.academicYear ?? 1,
          currentSemester: saved.currentSemester ?? 1,
          curriculum: saved.curriculum ?? '',
          availableDays: saved.availableDays ?? [],
        }));
      }
      setLoadError(false);
    }).catch(() => {
      if (!active) return;
      setLoadError(true);
      setError('Could not load your academic profile. Please try again.');
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, []);

  const toggleDay = (day: string) => {
    setProfile(current => ({
      ...current,
      availableDays: current.availableDays.includes(day)
        ? current.availableDays.filter(value => value !== day)
        : [...current.availableDays, day],
    }));
  };

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const response = await api.patch('/users/me', profile);
      setProfile(current => ({ ...current, ...response.data.data }));
      setNotice('Academic profile saved.');
    } catch {
      setError('Could not save your academic profile. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return <Layout><div className="dashboard">
    <PageHeader title="Academic profile" subtitle="Set your engineering context and study availability" />
    {loading ? <div className="chart-message">Loading your profile…</div> : loadError ? <div className="empty-state large"><p role="alert">{error}</p><button className="button secondary" onClick={() => void loadProfile()}>Retry</button></div> : <form className="panel academic-profile-form" onSubmit={save}>
      {error && <div className="form-message error" role="alert">{error}</div>}
      {notice && <div className="form-message success" role="status">{notice}</div>}
      <div className="profile-section">
        <div><span className="profile-section-label">Your academic context</span><h2>Student details</h2></div>
        <div className="form-grid">
          <label>Full name<input value={profile.name} onChange={event => setProfile({ ...profile, name: event.target.value })} maxLength={120} /></label>
          <label>University or institution<input value={profile.institution} onChange={event => setProfile({ ...profile, institution: event.target.value })} maxLength={160} /></label>
          <label>Engineering branch<input list="engineering-branches" value={profile.branch} onChange={event => setProfile({ ...profile, branch: event.target.value })} maxLength={120} placeholder="Choose or enter a branch" /><datalist id="engineering-branches">{['Computer Science', 'Information Science', 'Electronics and Communication', 'Electrical Engineering', 'Mechanical Engineering', 'Civil Engineering', 'Other'].map(branch => <option key={branch} value={branch} />)}</datalist></label>
          <label>Curriculum / regulation<input value={profile.curriculum} onChange={event => setProfile({ ...profile, curriculum: event.target.value })} maxLength={120} placeholder="e.g. 2022 regulation" /></label>
          <label>Academic year<input type="number" min="1" max="8" value={profile.academicYear} onChange={event => setProfile({ ...profile, academicYear: Number(event.target.value) })} /></label>
          <label>Current semester<input type="number" min="1" max="12" value={profile.currentSemester} onChange={event => setProfile({ ...profile, currentSemester: Number(event.target.value) })} /></label>
        </div>
      </div>
      <div className="profile-section">
        <div><span className="profile-section-label">Planning preferences</span><h2>Study availability</h2></div>
        <div className="form-grid">
          <label>Daily available study hours<input type="number" min="0" max="24" step="0.5" value={profile.dailyStudyHours} onChange={event => setProfile({ ...profile, dailyStudyHours: Number(event.target.value) })} /></label>
          <label>Preferred study time<select value={profile.preferredStudyTime} onChange={event => setProfile({ ...profile, preferredStudyTime: event.target.value })}><option value="morning">Morning</option><option value="afternoon">Afternoon</option><option value="evening">Evening</option></select></label>
          <label>Timezone<input value={profile.timezone} onChange={event => setProfile({ ...profile, timezone: event.target.value })} maxLength={100} /></label>
          <label>Academic goals<input value={profile.academicGoals} onChange={event => setProfile({ ...profile, academicGoals: event.target.value })} maxLength={2000} /></label>
        </div>
        <fieldset className="available-days"><legend>Available study days</legend><div>{academicDays.map(day => <label key={day}><input type="checkbox" checked={profile.availableDays.includes(day)} onChange={() => toggleDay(day)} />{day}</label>)}</div></fieldset>
      </div>
      <div className="profile-actions"><button className="button primary" type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save profile'}</button></div>
    </form>}
  </div></Layout>;
}

type SubjectDraft = {
  name: string;
  description: string;
  semesterNumber: number;
  difficulty: Subject['difficulty'];
  preparationLevel: number;
  targetLevel: number;
  priority: Subject['priority'];
  targetWeeklyHours: number;
  topics: string[];
  units: Unit[];
};

function createSubjectDraft(subject?: Subject, currentSemester = 1): SubjectDraft {
  return {
    name: subject?.name ?? '',
    description: subject?.description ?? '',
    semesterNumber: subject?.semesterNumber ?? currentSemester,
    difficulty: subject?.difficulty ?? 'medium',
    preparationLevel: subject?.preparationLevel ?? 3,
    targetLevel: subject?.targetLevel ?? 5,
    priority: subject?.priority ?? 'medium',
    targetWeeklyHours: subject?.targetWeeklyHours ?? 5,
    topics: subject?.topics ?? [],
    units: (subject?.units ?? []).map(unit => ({ ...unit, topics: unit.topics.map(topic => ({ ...topic })) })),
  };
}

function moveItem<T>(items: T[], index: number, direction: -1 | 1) {
  const target = index + direction;
  if (target < 0 || target >= items.length) return items;
  const next = [...items];
  [next[index], next[target]] = [next[target]!, next[index]!];
  return next;
}

function SubjectsPage() {
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [editor, setEditor] = useState<{ id: string | null; draft: SubjectDraft } | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [currentSemester, setCurrentSemester] = useState(1);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [subjectsResponse, profileResponse] = await Promise.all([
        api.get('/subjects?includeArchived=true'),
        api.get('/users/me'),
      ]);
      setSubjects(subjectsResponse.data.data);
      setCurrentSemester(profileResponse.data.data?.currentSemester ?? 1);
      setError('');
    } catch {
      setError('Could not load subjects. Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    let active = true;
    Promise.all([
      api.get('/subjects?includeArchived=true'),
      api.get('/users/me'),
    ]).then(([subjectsResponse, profileResponse]) => {
      if (!active) return;
      setSubjects(subjectsResponse.data.data);
      setCurrentSemester(profileResponse.data.data?.currentSemester ?? 1);
      setError('');
    }).catch(() => {
      if (active) setError('Could not load subjects. Please try again.');
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, []);

  const updateDraft = (changes: Partial<SubjectDraft>) => {
    setEditor(current => current ? { ...current, draft: { ...current.draft, ...changes } } : current);
  };

  const updateUnit = (unitIndex: number, changes: Partial<Unit>) => {
    if (!editor) return;
    updateDraft({ units: editor.draft.units.map((unit, index) => index === unitIndex ? { ...unit, ...changes } : unit) });
  };

  const updateTopic = (unitIndex: number, topicIndex: number, changes: Partial<Topic>) => {
    if (!editor) return;
    updateDraft({
      units: editor.draft.units.map((unit, index) => index === unitIndex
        ? { ...unit, topics: unit.topics.map((topic, topicPosition) => topicPosition === topicIndex ? { ...topic, ...changes } : topic) }
        : unit),
    });
  };

  const saveSubject = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!editor) return;
    setSaving(true);
    setError('');
    try {
      const payload = {
        ...editor.draft,
        units: editor.draft.units.map((unit, order) => ({
          ...unit,
          order,
          topics: unit.topics,
        })),
      };
      if (editor.id) await api.patch(`/subjects/${editor.id}`, payload);
      else await api.post('/subjects', payload);
      setEditor(null);
      await load();
    } catch {
      setError('Could not save this subject and syllabus. Check the fields and try again.');
    } finally {
      setSaving(false);
    }
  };

  const toggleArchive = async (subject: Subject) => {
    setError('');
    try {
      await api.patch(`/subjects/${subject._id}`, { archived: !subject.archived });
      await load();
    } catch {
      setError(`Could not ${subject.archived ? 'restore' : 'archive'} ${subject.name}. Please try again.`);
    }
  };

  const updateUnits = (units: Unit[]) => updateDraft({ units });
  const activeSubjects = subjects.filter(subject => !subject.archived);
  const archivedSubjects = subjects.filter(subject => subject.archived);
  const semesters = [...new Set(activeSubjects.map(subject => subject.semesterNumber ?? 1))].sort((a, b) => a - b);
  const renderSubject = (subject: Subject, index: number) => {
    const units = subject.units ?? [];
    const topicCount = units.reduce((total, unit) => total + unit.topics.length, 0);
    const completedCount = units.reduce((total, unit) => total + unit.topics.filter(topic => topic.completed).length, 0);
    const progress = topicCount ? Math.round((completedCount / topicCount) * 100) : 0;
    return <article className={`subject-card tone-${index % 4} ${subject.archived ? 'subject-archived' : ''}`} key={subject._id}>
      <div className="subject-top"><span className="subject-icon"><BookOpen /></span><span className="semester-badge">Semester {subject.semesterNumber ?? 1}</span></div>
      <h2>{subject.name}</h2>
      <p>{units.length ? `${units.length} units · ${topicCount} topics` : subject.topics?.slice(0, 3).join(' · ') || 'No syllabus topics added yet'}</p>
      {units.length > 0 && <div className="syllabus-preview">{units.map((unit, unitIndex) => <div key={unit._id ?? unitIndex}><strong>{unit.title}</strong><span>{unit.topics.map(topic => topic.title).join(' · ') || 'No topics yet'}</span></div>)}</div>}
      <div className="level-row"><span>Topic completion</span><strong>{topicCount ? `${completedCount}/${topicCount}` : 'No topics'}</strong></div>
      <div className="progress-track"><i style={{ width: `${progress}%` }} /></div>
      <div className="subject-actions">
        <button className="button secondary small" onClick={() => setEditor({ id: subject._id, draft: createSubjectDraft(subject) })}>Edit syllabus</button>
        <button className="text-button" onClick={() => void toggleArchive(subject)}>{subject.archived ? 'Restore' : 'Archive'}</button>
      </div>
    </article>;
  };

  return <Layout><div className="dashboard">
    <PageHeader title="Subjects" subtitle="Organize each semester into subjects, units, and topics" action={<button className="button primary" onClick={() => setEditor({ id: null, draft: createSubjectDraft(undefined, currentSemester) })}>+ Add subject</button>} />
    {error && <div className="form-message error" role="alert">{error}</div>}
    {loading ? <div className="chart-message">Loading your syllabus…</div> : subjects.length ? <>
      {semesters.map(semester => <section className="semester-group" key={semester}>
        <div className="semester-heading"><span className="profile-section-label">Semester {semester}</span><h2>Subjects and syllabus</h2></div>
        <div className="subject-grid">{activeSubjects.filter(subject => (subject.semesterNumber ?? 1) === semester).map((subject, index) => renderSubject(subject, index))}</div>
      </section>)}
      {activeSubjects.length === 0 && <div className="empty-state large"><BookOpen /><h3>No active subjects</h3><p>Add a subject to start building your semester syllabus.</p><button className="button primary" onClick={() => setEditor({ id: null, draft: createSubjectDraft(undefined, currentSemester) })}>Add subject</button></div>}
      {archivedSubjects.length > 0 && <section className="archived-subjects"><h2>Archived subjects</h2><div className="subject-grid">{archivedSubjects.map(renderSubject)}</div></section>}
    </> : <div className="empty-state large"><BookOpen /><h3>Add your first subject</h3><p>Start a structured semester syllabus with units and topics.</p><button className="button primary" onClick={() => setEditor({ id: null, draft: createSubjectDraft(undefined, currentSemester) })}>Add subject</button></div>}
    {editor && <div className="modal-backdrop">
      <motion.form initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="modal syllabus-editor" onSubmit={saveSubject}>
        <div className="modal-head"><h2>{editor.id ? 'Edit subject and syllabus' : 'Add a subject'}</h2><button type="button" aria-label="Close editor" onClick={() => setEditor(null)}><X /></button></div>
        {error && <div className="form-message error" role="alert">{error}</div>}
        <label>Subject name<input required maxLength={160} value={editor.draft.name} onChange={event => updateDraft({ name: event.target.value })} /></label>
        <label>Description<input maxLength={2000} value={editor.draft.description} onChange={event => updateDraft({ description: event.target.value })} /></label>
        <div className="form-grid">
          <label>Semester<input type="number" min="1" max="12" value={editor.draft.semesterNumber} onChange={event => updateDraft({ semesterNumber: Number(event.target.value) })} /></label>
          <label>Difficulty<select value={editor.draft.difficulty} onChange={event => updateDraft({ difficulty: event.target.value as SubjectDraft['difficulty'] })}><option value="easy">Easy</option><option value="medium">Medium</option><option value="hard">Hard</option></select></label>
          <label>Priority<select value={editor.draft.priority} onChange={event => updateDraft({ priority: event.target.value as SubjectDraft['priority'] })}><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option></select></label>
          <label>Weekly target (hours)<input type="number" min="0" max="168" step="0.5" value={editor.draft.targetWeeklyHours} onChange={event => updateDraft({ targetWeeklyHours: Number(event.target.value) })} /></label>
        </div>
        <label>Preparation level ({editor.draft.preparationLevel}/5)<input type="range" min="1" max="5" value={editor.draft.preparationLevel} onChange={event => updateDraft({ preparationLevel: Number(event.target.value) })} /></label>
        <label>Target level ({editor.draft.targetLevel}/5)<input type="range" min="1" max="5" value={editor.draft.targetLevel} onChange={event => updateDraft({ targetLevel: Number(event.target.value) })} /></label>
        <label>Legacy unassigned topics, separated by commas<input value={editor.draft.topics.join(', ')} onChange={event => updateDraft({ topics: event.target.value.split(',').map(topic => topic.trim()).filter(Boolean) })} /></label>
        <section className="syllabus-editor-units">
          <div className="syllabus-editor-heading"><div><span className="profile-section-label">Semester syllabus</span><h3>Units and topics</h3></div><button className="button secondary small" type="button" onClick={() => updateUnits([...editor.draft.units, { title: '', order: editor.draft.units.length, topics: [] }])}>+ Add unit</button></div>
          {editor.draft.units.map((unit, unitIndex) => <div className="unit-editor" key={unit._id ?? `unit-${unitIndex}`}>
            <div className="unit-editor-title"><strong>Unit {unitIndex + 1}</strong><div><button type="button" aria-label={`Move unit ${unitIndex + 1} up`} disabled={unitIndex === 0} onClick={() => updateUnits(moveItem(editor.draft.units, unitIndex, -1))}>Move up</button><button type="button" aria-label={`Move unit ${unitIndex + 1} down`} disabled={unitIndex === editor.draft.units.length - 1} onClick={() => updateUnits(moveItem(editor.draft.units, unitIndex, 1))}>Move down</button><button type="button" className="text-button danger" onClick={() => updateUnits(editor.draft.units.filter((_, index) => index !== unitIndex))}>Remove</button></div></div>
            <label>Unit title<input required maxLength={160} value={unit.title} onChange={event => updateUnit(unitIndex, { title: event.target.value })} /></label>
            {unit.topics.map((topic, topicIndex) => <div className="topic-editor" key={topic._id ?? `topic-${unitIndex}-${topicIndex}`}>
              <label>Topic title<input required maxLength={200} value={topic.title} onChange={event => updateTopic(unitIndex, topicIndex, { title: event.target.value })} /></label>
              <div className="topic-editor-controls">
                <label>Difficulty<select value={topic.difficulty} onChange={event => updateTopic(unitIndex, topicIndex, { difficulty: event.target.value as Topic['difficulty'] })}><option value="easy">Easy</option><option value="medium">Medium</option><option value="hard">Hard</option></select></label>
                <label>Minutes<input type="number" min="1" max="1440" value={topic.estimatedMinutes} onChange={event => updateTopic(unitIndex, topicIndex, { estimatedMinutes: Number(event.target.value) })} /></label>
                <label className="topic-completed"><input type="checkbox" checked={topic.completed} onChange={event => updateTopic(unitIndex, topicIndex, { completed: event.target.checked })} />Completed</label>
                <button type="button" aria-label={`Move topic ${topicIndex + 1} up in unit ${unitIndex + 1}`} disabled={topicIndex === 0} onClick={() => updateUnit(unitIndex, { topics: moveItem(unit.topics, topicIndex, -1) })}>↑</button>
                <button type="button" aria-label={`Move topic ${topicIndex + 1} down in unit ${unitIndex + 1}`} disabled={topicIndex === unit.topics.length - 1} onClick={() => updateUnit(unitIndex, { topics: moveItem(unit.topics, topicIndex, 1) })}>↓</button>
                <button type="button" className="text-button danger" onClick={() => updateUnit(unitIndex, { topics: unit.topics.filter((_, index) => index !== topicIndex) })}>Remove</button>
              </div>
            </div>)}
            <button type="button" className="text-button add-topic" onClick={() => updateUnit(unitIndex, { topics: [...unit.topics, { title: '', difficulty: 'medium', estimatedMinutes: 30, completed: false }] })}>+ Add topic</button>
          </div>)}
          {!editor.draft.units.length && <p className="empty-syllabus">Add a unit, then add its topics. You can reorder both before saving.</p>}
        </section>
        <button className="button primary full" type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save subject and syllabus'}</button>
      </motion.form>
    </div>}
  </div></Layout>;
}

function PlansPage() {
  const [plans, setPlans] = useState<StudyPlan[]>([]);
  const [loading, setLoading] = useState(false);
  const load = () => api.get('/plans').then(r => setPlans(r.data.data));
  useEffect(() => { load(); }, []);
  const generate = async () => { setLoading(true); try { await api.post('/plans/generate', {}); await load(); } finally { setLoading(false); } };
  const complete = async (plan: StudyPlan, session: StudyPlan['sessions'][number]) => { await api.patch(`/plans/${plan._id}/sessions/${session._id}`, { status: session.status === 'completed' ? 'pending' : 'completed' }); load(); };
  const plan = plans[0];
  return <Layout><div className="dashboard"><PageHeader title="Study plan" subtitle="A balanced week shaped around your goals" action={<button className="button primary" onClick={generate} disabled={loading}>{loading ? 'Generating…' : 'Generate plan'} <Sparkles size={16} /></button>} />
    {plan ? <><div className="plan-banner"><div><span className={plan.source === 'ai' ? 'ai-badge' : 'fallback-badge'}>{plan.source === 'ai' ? 'Gemini generated' : 'Fallback plan'}</span><h2>{plan.title}</h2><p>{plan.startDate} — {plan.endDate}</p></div><div className="plan-score"><strong>{plan.sessions.filter(s => s.status === 'completed').length}/{plan.sessions.length}</strong><span>completed</span></div></div><div className="schedule-list">{plan.sessions.map(session => <SessionCard key={session._id} session={session} onComplete={() => complete(plan, session)} />)}</div></> : <div className="empty-state large"><CalendarDays /><h3>Create your first study plan</h3><p>StudyBloom will organize a realistic schedule for your subjects.</p><button className="button primary" onClick={generate} disabled={loading}>{loading ? 'Generating…' : 'Generate plan'}</button></div>}
  </div></Layout>;
}

const DEFAULT_FOCUS_MINUTES = 25;
const MAX_FOCUS_MINUTES = 1440;

interface FocusTimerState {
  durationMinutes: number;
  pausedSeconds: number;
  endsAt: number | null;
}

function isFocusTimerState(value: unknown): value is FocusTimerState {
  if (typeof value !== 'object' || value === null) return false;
  const state = value as Record<string, unknown>;
  return Number.isInteger(state.durationMinutes)
    && Number(state.durationMinutes) >= 1
    && Number(state.durationMinutes) <= MAX_FOCUS_MINUTES
    && Number.isInteger(state.pausedSeconds)
    && Number(state.pausedSeconds) >= 0
    && Number(state.pausedSeconds) <= Number(state.durationMinutes) * 60
    && (state.endsAt === null || (typeof state.endsAt === 'number' && Number.isFinite(state.endsAt)));
}

function readFocusTimerState(storageKey: string): FocusTimerState {
  const defaultState = {
    durationMinutes: DEFAULT_FOCUS_MINUTES,
    pausedSeconds: DEFAULT_FOCUS_MINUTES * 60,
    endsAt: null,
  };
  let storedState: string | null;
  try {
    storedState = window.localStorage.getItem(storageKey);
  } catch (error) {
    console.error('Could not read saved focus timer state.', error);
    return defaultState;
  }
  if (!storedState) return defaultState;
  try {
    const parsed: unknown = JSON.parse(storedState);
    if (isFocusTimerState(parsed)) return parsed;
    console.error('Saved focus timer state is invalid; starting with the default timer.');
    window.localStorage.removeItem(storageKey);
  } catch (error) {
    console.error('Could not restore saved focus timer state.', error);
    window.localStorage.removeItem(storageKey);
  }
  return defaultState;
}

function FocusPage() {
  const { userId } = useAuth();
  const storageKey = `studybloom-focus-timer:${userId ?? 'anonymous'}`;
  const [timerState, setTimerState] = useState(() => readFocusTimerState(storageKey));
  const [durationInput, setDurationInput] = useState(String(timerState.durationMinutes));
  const [, setClockTick] = useState(0);
  const durationMinutes = timerState.durationMinutes;
  const endsAt = timerState.endsAt;
  const running = endsAt !== null;
  const seconds = endsAt !== null
    ? Math.max(0, Math.ceil((endsAt - Date.now()) / 1000))
    : timerState.pausedSeconds;
  const [subject, setSubject] = useState('');
  const parsedDuration = Number(durationInput);
  const validDuration = Number.isInteger(parsedDuration) && parsedDuration >= 1 && parsedDuration <= MAX_FOCUS_MINUTES;
  useEffect(() => {
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(timerState));
    } catch (error) {
      console.error('Could not save focus timer state.', error);
    }
  }, [storageKey, timerState]);
  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => setClockTick(value => value + 1), 1000);
    return () => window.clearInterval(timer);
  }, [running]);
  useEffect(() => { api.get('/subjects').then(r => setSubject(r.data.data[0]?.name || '')).catch(() => {}); }, []);
  useEffect(() => {
    if (seconds === 0 && running) {
      setTimerState(value => ({ ...value, endsAt: null, pausedSeconds: 0 }));
      const endedAt = new Date();
      api.post('/sessions', { startedAt: new Date(endedAt.getTime() - durationMinutes * 60_000), endedAt, actualDurationMinutes: durationMinutes, notes: subject }).catch(() => {});
    }
  }, [seconds, running, subject, durationMinutes]);
  const minutes = Math.floor(seconds / 60);
  const remaining = seconds % 60;
  const applyDuration = () => {
    if (!validDuration || running) return;
    setTimerState(value => ({ ...value, durationMinutes: parsedDuration, pausedSeconds: parsedDuration * 60, endsAt: null }));
  };
  const timerSeconds = durationMinutes * 60;
  return <Layout><div className="dashboard"><PageHeader title="Focus timer" subtitle="One task at a time" /><div className="focus-layout"><section className="timer-card"><div className="timer-ring" style={{ '--progress': `${((timerSeconds - seconds) / timerSeconds) * 360}deg` } as React.CSSProperties}><div><strong>{String(minutes).padStart(2,'0')}:{String(remaining).padStart(2,'0')}</strong><span>{running ? 'Stay focused' : seconds === 0 ? 'Complete' : 'Ready'}</span></div></div><div className="timer-actions"><button className="button primary" onClick={() => { if (running) setTimerState(value => ({ ...value, endsAt: null, pausedSeconds: seconds })); else { const remainingSeconds = seconds === 0 ? timerSeconds : seconds; setTimerState(value => ({ ...value, pausedSeconds: remainingSeconds, endsAt: Date.now() + remainingSeconds * 1000 })); } }}>{running ? 'Pause' : 'Start'}</button><button className="button secondary" onClick={() => setTimerState(value => ({ ...value, endsAt: null, pausedSeconds: timerSeconds }))}>Reset</button></div><div className="timer-duration-control"><label className="timer-duration-field" htmlFor="focus-duration">Custom duration (minutes)<input id="focus-duration" type="number" min="1" max={MAX_FOCUS_MINUTES} step="1" value={durationInput} onChange={e => setDurationInput(e.target.value)} disabled={running} /></label><button className="button secondary" type="button" onClick={applyDuration} disabled={!validDuration || running}>Set duration</button></div><p className="timer-duration-hint">Choose between 1 and {MAX_FOCUS_MINUTES} minutes.</p><label>Studying<select value={subject} onChange={e => setSubject(e.target.value)}><option value="">General study</option></select></label></section><aside className="focus-tips"><span>Focus gently</span><h2>One clear intention</h2><p>Choose one concept, silence distractions and begin with a small step.</p></aside></div></div></Layout>;
}

function AssistantPage() {
  const [messages, setMessages] = useState<{ role: 'user' | 'assistant'; content: string }[]>([]);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [loadingConversation, setLoadingConversation] = useState(true);
  const [conversationError, setConversationError] = useState('');
  const loadConversation = useCallback(async () => {
    try {
      const response = await api.get('/ai/conversation');
      setConversationId(response.data.data?.conversationId || null);
      setMessages(response.data.data?.messages || []);
      setConversationError('');
    } catch {
      setConversationError('Could not load your conversation. Please try again.');
    } finally {
      setLoadingConversation(false);
    }
  }, []);
  const refreshConversation = () => {
    setLoadingConversation(true);
    setConversationError('');
    void loadConversation();
  };
  useEffect(() => { void loadConversation(); }, [loadConversation]);
  const send = async (text = input) => {
    if (!text.trim() || loading || loadingConversation) return;
    setMessages(value => [...value, { role: 'user', content: text }]); setInput(''); setLoading(true);
    try { const r = await api.post('/ai/chat', { message: text, ...(conversationId ? { conversationId } : {}) }); setConversationId(r.data.data.conversationId); setMessages(value => [...value, { role: 'assistant', content: r.data.data.message }]); } catch (error) { const apiMessage: unknown = axios.isAxiosError(error) ? error.response?.data?.message : undefined; setMessages(value => [...value, { role: 'assistant', content: typeof apiMessage === 'string' ? apiMessage : 'Could not reach the assistant. Check your connection and try again.' }]); } finally { setLoading(false); }
  };
  return <Layout>
    <div className="dashboard">
      <PageHeader title="StudyBloom AI" subtitle="Ask questions, revise concepts or build a learning strategy" action={<button className="button secondary" onClick={refreshConversation} disabled={loadingConversation || loading}><RefreshCw size={16} /> Refresh conversation</button>} />
      <div className="chat-layout">
        <aside className="chat-prompts">
          <span>Try asking</span>
          {['Explain this topic from basics', 'Create revision questions', 'Give me a short quiz', 'Suggest my study strategy'].map(prompt => (
            <button key={prompt} onClick={() => send(prompt)} disabled={loading || loadingConversation}>{prompt}<ArrowRight size={14} /></button>
          ))}
        </aside>
        <section className="chat-panel">
          <div className="messages">
            {conversationError ? <div className="chart-message error">{conversationError}</div> : loadingConversation ? <div className="chart-message">Loading conversation…</div> : messages.length ? messages.map((message, i) => (
              <div className={`message ${message.role}`} key={i}>{message.role === 'assistant' ? <AssistantMessage content={message.content} /> : message.content}</div>
            )) : <div className="chat-welcome"><span><Sparkles /></span><h2>What are you learning?</h2><p>Ask a question and get a clear, student-friendly explanation.</p></div>}
            {loading && <div className="message assistant"><span className="typing"><i /><i /><i /></span></div>}
          </div>
          <form className="chat-input" onSubmit={e => { e.preventDefault(); send(); }}>
            <input value={input} onChange={e => setInput(e.target.value)} placeholder="Ask about a subject or topic…" disabled={loadingConversation || Boolean(conversationError)} />
            <button type="submit" disabled={loading || loadingConversation || Boolean(conversationError) || !input.trim()}><ArrowRight /></button>
          </form>
        </section>
      </div>
    </div>
  </Layout>;
}

function AnalyticsPage() {
  const [weekly, setWeekly] = useState<{ date: string; minutes: number }[]>([]);
  const [subjects, setSubjects] = useState<{ name: string; minutes: number }[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const loadAnalytics = useCallback(async () => {
    try {
      const [weeklyResponse, subjectsResponse] = await Promise.all([api.get('/analytics/weekly'), api.get('/analytics/subjects')]);
      setWeekly(weeklyResponse.data.data);
      setSubjects(subjectsResponse.data.data);
      setError('');
    } catch {
      setError('Could not load analytics. Please refresh and try again.');
    } finally {
      setLoading(false);
    }
  }, []);
  const refreshAnalytics = () => {
    setLoading(true);
    setError('');
    void loadAnalytics();
  };
  useEffect(() => { void loadAnalytics(); }, [loadAnalytics]);
  const max = Math.max(1, ...weekly.map(d => d.minutes));
  const hasActivity = weekly.some(day => day.minutes > 0);
  return <Layout><div className="dashboard"><PageHeader title="Analytics" subtitle="Progress based on your saved study sessions" action={<button className="button secondary" onClick={refreshAnalytics} disabled={loading}><RefreshCw size={16} /> Refresh analytics</button>} /><div className="analytics-grid">
    <section className="panel">
      <div className="panel-head"><div><span>Last 7 days</span><h2>Study hours</h2></div></div>
      {loading ? <div className="chart-message">Loading study activity…</div> : error ? <div className="chart-message error">{error}</div> : weekly.length ? <>
        <div className="bar-chart">{weekly.map(day => <div className="bar-column" key={day.date} title={`${day.date}: ${day.minutes} minutes`}>
          <span className="bar-value">{day.minutes < 60 ? `${day.minutes}m` : `${(day.minutes / 60).toFixed(1)}h`}</span>
          <div className="bar-track"><motion.i initial={{ height: 0 }} animate={{ height: day.minutes ? `${Math.max(4, (day.minutes / max) * 100)}%` : '3px' }} /></div>
          <small>{new Intl.DateTimeFormat('en', { weekday: 'short' }).format(new Date(`${day.date}T12:00:00`))}</small>
        </div>)}</div>
        {!hasActivity && <p className="chart-empty-note">No study time recorded this week yet. Completed sessions will appear here.</p>}
      </> : <div className="chart-message">No daily study data is available yet.</div>}
    </section>
    <section className="panel"><div className="panel-head"><div><span>Distribution</span><h2>By subject</h2></div></div>{loading ? <div className="chart-message">Loading subject activity…</div> : error ? <div className="chart-message error">{error}</div> : subjects.length ? <div className="subject-bars">{subjects.map((subject, i) => <div key={subject.name}><div><strong>{subject.name}</strong><span>{Math.floor(subject.minutes / 60)}h {subject.minutes % 60}m</span></div><div className="progress-track"><i className={`tone-bar-${i % 4}`} style={{ width: `${Math.max(8, (subject.minutes / Math.max(...subjects.map(s => s.minutes))) * 100)}%` }} /></div></div>)}</div> : <div className="empty-state compact"><BarIcon /><p>No study logs yet.</p></div>}</section>
  </div></div></Layout>;
}

function BarIcon() { return <BookOpen />; }

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/app" element={<ProtectedPage><Dashboard /></ProtectedPage>} />
        <Route path="/app/profile" element={<ProtectedPage><AcademicProfilePage /></ProtectedPage>} />
        <Route path="/app/subjects" element={<ProtectedPage><SubjectsPage /></ProtectedPage>} />
        <Route path="/app/plans" element={<ProtectedPage><PlansPage /></ProtectedPage>} />
        <Route path="/app/focus" element={<ProtectedPage><FocusPage /></ProtectedPage>} />
        <Route path="/app/assistant" element={<ProtectedPage><AssistantPage /></ProtectedPage>} />
        <Route path="/app/quizzes" element={<ProtectedPage><QuizzesPage /></ProtectedPage>} />
        <Route path="/app/reports" element={<ProtectedPage><WeeklyReportPage /></ProtectedPage>} />
        <Route path="/app/analytics" element={<ProtectedPage><AnalyticsPage /></ProtectedPage>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

function ProtectedPage({ children }: { children: React.ReactNode }) {
  const { isLoaded, isSignedIn } = useAuth();
  if (!isLoaded) return <div className="auth-loading">Checking your sign-in…</div>;
  if (!isSignedIn) {
    return <main className="auth-wall">
      <span className="brand-mark"><Sparkles size={20} /></span>
      <h1>Welcome to StudyBloom</h1>
      <p>Sign in or create an account to see your personal study workspace.</p>
      <div className="auth-actions">
        <SignInButton mode="modal" fallbackRedirectUrl="/app"><button className="button secondary">Sign in</button></SignInButton>
        <SignUpButton mode="modal" fallbackRedirectUrl="/app"><button className="button primary">Create account</button></SignUpButton>
      </div>
      <Link to="/">Back to home</Link>
    </main>;
  }
  return children;
}
