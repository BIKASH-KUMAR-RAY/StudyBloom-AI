import { useState, type ReactNode } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { BarChart3, BookOpen, CalendarDays, ClipboardCheck, ClipboardList, GraduationCap, LayoutDashboard, MessageCircle, TimerReset, Menu, Sparkles } from 'lucide-react';
import { UserButton } from '@clerk/react';

const links = [
  { to: '/app', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/app/profile', label: 'Academic profile', icon: GraduationCap },
  { to: '/app/subjects', label: 'Subjects', icon: BookOpen },
  { to: '/app/plans', label: 'Study Plan', icon: CalendarDays },
  { to: '/app/focus', label: 'Focus Timer', icon: TimerReset },
  { to: '/app/assistant', label: 'StudyBloom AI', icon: MessageCircle },
  { to: '/app/quizzes', label: 'Topic Quizzes', icon: ClipboardCheck },
  { to: '/app/reports', label: 'Weekly Report', icon: ClipboardList },
  { to: '/app/analytics', label: 'Analytics', icon: BarChart3 },
];

export function Layout({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  return (
    <div className="app-shell">
      <aside className={`sidebar ${open ? 'open' : ''}`}>
        <button className="brand" onClick={() => navigate('/')}>
          <span className="brand-mark"><Sparkles size={20} /></span>
          <span>StudyBloom</span>
        </button>
        <nav>
          {links.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} onClick={() => setOpen(false)} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <Icon size={18} /><span>{label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-card">
          <strong>Small steps, big growth.</strong>
          <p>Keep a steady rhythm this week.</p>
        </div>
        <div className="sidebar-user"><UserButton /></div>
      </aside>
      {open && <button className="sidebar-overlay" aria-label="Close navigation" onClick={() => setOpen(false)} />}
      <main className="app-main">
        <header className="mobile-header">
          <button className="icon-button" onClick={() => setOpen(true)}><Menu /></button>
          <span className="mobile-brand"><Sparkles size={17} /> StudyBloom</span>
          <UserButton />
        </header>
        {children}
      </main>
    </div>
  );
}
