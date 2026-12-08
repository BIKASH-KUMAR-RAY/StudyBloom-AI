import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import '@testing-library/jest-dom/vitest';
import App from './App';

const { authState, apiGet, apiPost, apiPatch } = vi.hoisted(() => ({
  authState: { isSignedIn: false, userId: null as string | null },
  apiGet: vi.fn(),
  apiPost: vi.fn(),
  apiPatch: vi.fn(),
}));

vi.mock('@clerk/react', () => ({
  SignInButton: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  SignUpButton: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  useAuth: () => ({ isLoaded: true, isSignedIn: authState.isSignedIn, userId: authState.userId }),
  UserButton: () => null,
}));

vi.mock('./services/api', () => ({
  api: { get: apiGet, post: apiPost, patch: apiPatch },
}));

class IntersectionObserverMock {
  observe() {}
  unobserve() {}
  disconnect() {}
}
globalThis.IntersectionObserver = IntersectionObserverMock as unknown as typeof IntersectionObserver;

describe('StudyBloom landing page', () => {
  afterEach(() => {
    window.history.replaceState({}, '', '/');
    window.localStorage.removeItem('studybloom-focus-timer:timer-test-user');
    authState.isSignedIn = false;
    authState.userId = null;
    apiGet.mockReset();
    apiPost.mockReset();
    apiPatch.mockReset();
  });

  it('shows the primary study planning headline', () => {
    render(<App />);
    expect(screen.getByText(/Your learning journey/i)).toBeInTheDocument();
  });

  it('keeps signed-out visitors out of personal pages', () => {
    window.history.replaceState({}, '', '/app');
    render(<App />);
    expect(screen.getByRole('heading', { name: 'Welcome to StudyBloom' })).toBeInTheDocument();
  });

  it('saves an engineering academic profile', async () => {
    authState.isSignedIn = true;
    authState.userId = 'profile-test-user';
    apiGet.mockResolvedValue({ data: { data: null } });
    apiPatch.mockResolvedValue({ data: { data: {} } });
    window.history.replaceState({}, '', '/app/profile');
    render(<App />);

    fireEvent.change(await screen.findByRole('textbox', { name: 'Full name' }), { target: { value: 'Ada Student' } });
    fireEvent.change(screen.getByRole('combobox', { name: 'Engineering branch' }), { target: { value: 'Computer Science' } });
    fireEvent.change(screen.getByRole('spinbutton', { name: 'Current semester' }), { target: { value: '5' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save profile' }));

    await waitFor(() => expect(apiPatch).toHaveBeenCalledWith('/users/me', expect.objectContaining({
      name: 'Ada Student',
      branch: 'Computer Science',
      currentSemester: 5,
    })));
    expect(await screen.findByRole('status')).toHaveTextContent('Academic profile saved.');
  });

  it('creates and saves a nested unit and topic in a subject syllabus', async () => {
    authState.isSignedIn = true;
    authState.userId = 'syllabus-test-user';
    apiGet.mockImplementation(async (path: string) => path === '/subjects?includeArchived=true'
      ? { data: { data: [{
          _id: 'subject-1',
          name: 'Database Management Systems',
          semesterNumber: 5,
          difficulty: 'medium',
          preparationLevel: 3,
          targetLevel: 5,
          priority: 'medium',
          targetWeeklyHours: 5,
          topics: [],
          units: [],
        }] } }
      : { data: { data: { currentSemester: 5 } } });
    apiPatch.mockResolvedValue({ data: { data: {} } });
    window.history.replaceState({}, '', '/app/subjects');
    render(<App />);

    fireEvent.click(await screen.findByRole('button', { name: 'Edit syllabus' }));
    fireEvent.click(screen.getByRole('button', { name: '+ Add unit' }));
    fireEvent.change(screen.getByLabelText('Unit title'), { target: { value: 'Relational Model' } });
    fireEvent.click(screen.getByRole('button', { name: '+ Add topic' }));
    fireEvent.change(screen.getByLabelText('Topic title'), { target: { value: 'Relational algebra' } });
    fireEvent.change(screen.getByLabelText('Minutes'), { target: { value: '45' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save subject and syllabus' }));

    await waitFor(() => expect(apiPatch).toHaveBeenCalledWith('/subjects/subject-1', expect.objectContaining({
      semesterNumber: 5,
      units: [expect.objectContaining({
        title: 'Relational Model',
        topics: [expect.objectContaining({ title: 'Relational algebra', estimatedMinutes: 45 })],
      })],
    })));
  });

  it('archives a subject without calling the delete endpoint', async () => {
    authState.isSignedIn = true;
    authState.userId = 'archive-test-user';
    apiGet.mockImplementation(async (path: string) => path === '/subjects?includeArchived=true'
      ? { data: { data: [{
          _id: 'subject-2',
          name: 'Operating Systems',
          semesterNumber: 4,
          difficulty: 'medium',
          preparationLevel: 3,
          targetLevel: 5,
          priority: 'medium',
          targetWeeklyHours: 5,
          topics: [],
          units: [],
        }] } }
      : { data: { data: { currentSemester: 4 } } });
    apiPatch.mockResolvedValue({ data: { data: { archived: true } } });
    window.history.replaceState({}, '', '/app/subjects');
    render(<App />);

    fireEvent.click(await screen.findByRole('button', { name: 'Archive' }));

    await waitFor(() => expect(apiPatch).toHaveBeenCalledWith('/subjects/subject-2', { archived: true }));
  });

  it('restores a custom timer after the focus page is reopened', async () => {
    authState.isSignedIn = true;
    authState.userId = 'timer-test-user';
    apiGet.mockResolvedValue({ data: { data: [] } });
    window.history.replaceState({}, '', '/app/focus');
    const app = render(<App />);

    await waitFor(() => expect(apiGet).toHaveBeenCalledWith('/subjects'));
    fireEvent.change(screen.getByRole('spinbutton', { name: 'Custom duration (minutes)' }), { target: { value: '45' } });
    fireEvent.click(screen.getByRole('button', { name: 'Set duration' }));

    expect(screen.getByText('45:00')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    expect(screen.getByRole('button', { name: 'Pause' })).toBeInTheDocument();

    app.unmount();
    window.history.replaceState({}, '', '/app/focus');
    render(<App />);

    expect(screen.getByText('45:00')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Pause' })).toBeInTheDocument();
  });

  it('reloads the latest assistant conversation and continues it', async () => {
    authState.isSignedIn = true;
    authState.userId = 'assistant-test-user';
    apiGet.mockResolvedValue({
      data: {
        data: {
          conversationId: 'conversation-1',
          messages: [
            { role: 'user', content: 'Previously asked question' },
            { role: 'assistant', content: 'Previously saved answer' },
          ],
        },
      },
    });
    apiPost.mockResolvedValue({ data: { data: { conversationId: 'conversation-1', message: 'New answer' } } });
    window.history.replaceState({}, '', '/app/assistant');
    render(<App />);

    expect(await screen.findByText('Previously saved answer')).toBeInTheDocument();
    const input = screen.getByPlaceholderText('Ask about a subject or topic…');
    fireEvent.change(input, { target: { value: 'Follow-up question' } });
    fireEvent.submit(input.closest('form')!);

    await waitFor(() => expect(apiPost).toHaveBeenCalledWith('/ai/chat', {
      message: 'Follow-up question',
      conversationId: 'conversation-1',
    }));
    expect(await screen.findByText('New answer')).toBeInTheDocument();
  });

  it('refreshes analytics data when requested', async () => {
    authState.isSignedIn = true;
    authState.userId = 'analytics-test-user';
    apiGet.mockResolvedValue({ data: { data: [] } });
    window.history.replaceState({}, '', '/app/analytics');
    render(<App />);

    const refreshButton = await screen.findByRole('button', { name: 'Refresh analytics' });
    await waitFor(() => expect(apiGet).toHaveBeenCalledWith('/analytics/weekly'));
    fireEvent.click(refreshButton);

    await waitFor(() => {
      expect(apiGet.mock.calls.filter(([path]) => path === '/analytics/weekly')).toHaveLength(2);
      expect(apiGet.mock.calls.filter(([path]) => path === '/analytics/subjects')).toHaveLength(2);
    });
  });
});
