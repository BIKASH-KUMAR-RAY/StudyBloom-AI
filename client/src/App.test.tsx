import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import '@testing-library/jest-dom/vitest';
import App from './App';

const { authState, apiGet, apiPost } = vi.hoisted(() => ({
  authState: { isSignedIn: false, userId: null as string | null },
  apiGet: vi.fn(),
  apiPost: vi.fn(),
}));

vi.mock('@clerk/react', () => ({
  SignInButton: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  SignUpButton: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  useAuth: () => ({ isLoaded: true, isSignedIn: authState.isSignedIn, userId: authState.userId }),
  UserButton: () => null,
}));

vi.mock('./services/api', () => ({
  api: { get: apiGet, post: apiPost },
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
});
