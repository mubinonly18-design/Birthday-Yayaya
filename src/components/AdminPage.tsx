import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  Check,
  Gift,
  Lock,
  LogOut,
  MessageSquareHeart,
  Pause,
  Play,
  RefreshCw,
  Save,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';
import type { AdminStatusResponse, QuizResponseRecord } from '../types/admin';
import type { BirthdayConfig } from '../types/birthday';
import { DEFAULT_BIRTHDAY_CONFIG } from '../config/defaults';
import { CustomizationDrawer } from './CustomizationDrawer';

interface AdminPageProps {
  config: BirthdayConfig;
  isMusicPlaying: boolean;
  onConfigChange: (next: BirthdayConfig) => void;
  onToggleMusic: () => void;
  onBackToVisitor: () => void;
}

/**
 * Password-protected /admin dashboard.
 * - First visit (when ADMIN_PASSWORD env var is unset) lets you claim your admin password once.
 * - Bearer session token stays strictly in React memory (never written to localStorage).
 * - Shows every answer she clicked on the quiz + gift unwrap timestamp.
 * - Hosts the full Customization Studio so visitor mode stays completely clean.
 */
export function AdminPage({
  config,
  isMusicPlaying,
  onConfigChange,
  onToggleMusic,
  onBackToVisitor,
}: AdminPageProps) {
  const [status, setStatus] = useState<AdminStatusResponse | null>(null);
  const [staticHostMode, setStaticHostMode] = useState(false);
  const [token, setToken] = useState<string | null>(null);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authBusy, setAuthBusy] = useState(false);

  const [responses, setResponses] = useState<QuizResponseRecord[]>([]);
  const [loadingResponses, setLoadingResponses] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [saveMessage, setSaveMessage] = useState<string | null>(null);

  const fetchStatus = useCallback(async (currentToken: string | null) => {
    try {
      const headers: Record<string, string> = {};
      if (currentToken) headers.Authorization = `Bearer ${currentToken}`;
      const res = await fetch('/api/admin/status', { headers });
      const contentType = res.headers.get('content-type') ?? '';
      if (res.status === 404 || !contentType.includes('application/json')) {
        setStaticHostMode(true);
        setStatus({ configured: true, envControlled: false, authenticated: false });
        return;
      }
      if (!res.ok) throw new Error('status error');
      const data = (await res.json()) as AdminStatusResponse;
      setStaticHostMode(false);
      setStatus(data);
    } catch {
      setStatus({ configured: true, envControlled: false, authenticated: false });
      setAuthError('Could not reach server. Please try refreshing.');
    }
  }, []);

  const fetchResponses = useCallback(async (activeToken: string) => {
    setLoadingResponses(true);
    try {
      const res = await fetch('/api/admin/responses', {
        headers: { Authorization: `Bearer ${activeToken}` },
      });
      if (res.status === 401) {
        setToken(null);
        setStatus((prev) => (prev ? { ...prev, authenticated: false } : prev));
        return;
      }
      if (!res.ok) throw new Error('fetch failed');
      const data = (await res.json()) as { responses: QuizResponseRecord[] };
      setResponses(Array.isArray(data.responses) ? data.responses : []);
    } catch {
      setAuthError('Could not load responses right now.');
    } finally {
      setLoadingResponses(false);
    }
  }, []);

  useEffect(() => {
    void fetchStatus(token);
  }, [fetchStatus, token]);

  useEffect(() => {
    if (token && status?.authenticated) {
      void fetchResponses(token);
    }
  }, [token, status?.authenticated, fetchResponses]);

  const handleSetup = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    if (password.length < 4) {
      setAuthError('Please choose at least 4 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setAuthError('Passwords do not match.');
      return;
    }
    setAuthBusy(true);
    try {
      const res = await fetch('/api/admin/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const data = (await res.json()) as { token?: string; error?: string };
      if (!res.ok || !data.token) {
        setAuthError(data.error ?? 'Setup failed.');
        return;
      }
      setPassword('');
      setConfirmPassword('');
      setToken(data.token);
      setStatus({ configured: true, envControlled: false, authenticated: true });
    } catch {
      setAuthError('Network error. Please try again.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    if (!password) {
      setAuthError('Enter your password.');
      return;
    }
    setAuthBusy(true);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const data = (await res.json()) as { token?: string; error?: string };
      if (!res.ok || !data.token) {
        setAuthError(data.error ?? 'Incorrect password.');
        return;
      }
      setPassword('');
      setToken(data.token);
      setStatus((prev) => ({
        configured: true,
        envControlled: prev?.envControlled ?? false,
        authenticated: true,
      }));
    } catch {
      setAuthError('Network error. Please try again.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleLogout = async () => {
    if (token) {
      try {
        await fetch('/api/admin/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
        });
      } catch {
        // ignore network errors on logout
      }
    }
    setToken(null);
    setResponses([]);
    setStatus((prev) => (prev ? { ...prev, authenticated: false } : prev));
  };

  const handleSaveConfig = async (nextConfig: BirthdayConfig) => {
    if (!token) return;
    setSaveState('saving');
    setSaveMessage(null);
    try {
      const res = await fetch('/api/admin/config', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ config: nextConfig }),
      });
      if (res.status === 401) {
        setToken(null);
        setSaveState('error');
        setSaveMessage('Session expired. Please log in again.');
        return;
      }
      if (!res.ok) {
        const err = (await res.json()) as { error?: string };
        setSaveState('error');
        setSaveMessage(err.error ?? 'Could not save changes.');
        return;
      }
      setSaveState('saved');
      setSaveMessage('Saved live for visitors!');
      window.setTimeout(() => {
        setSaveState('idle');
        setSaveMessage(null);
      }, 2600);
    } catch {
      setSaveState('error');
      setSaveMessage('Network error while saving.');
    }
  };

  const handleResetServerConfig = async () => {
    onConfigChange(DEFAULT_BIRTHDAY_CONFIG);
    if (!token) return;
    try {
      await fetch('/api/admin/reset', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      setSaveState('saved');
      setSaveMessage('Reset to defaults.');
      window.setTimeout(() => {
        setSaveState('idle');
        setSaveMessage(null);
      }, 2500);
    } catch {
      setSaveState('error');
      setSaveMessage('Could not reset server settings.');
    }
  };

  const handleClearResponses = async () => {
    if (!token) return;
    try {
      const res = await fetch('/api/admin/responses', {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        setResponses([]);
      }
    } finally {
      setConfirmClear(false);
    }
  };

  const quizAnswers = responses.filter((r) => r.eventType === 'quiz');
  const latestQuiz = quizAnswers[0] ?? null;
  const giftOpenedCount = responses.filter((r) => r.eventType === 'gift_opened').length;

  const formatTime = (iso: string) => {
    try {
      return new Intl.DateTimeFormat(undefined, {
        dateStyle: 'medium',
        timeStyle: 'short',
      }).format(new Date(iso));
    } catch {
      return iso;
    }
  };

  // Loading status
  if (!status) {
    return (
      <div className="gingham-border flex min-h-screen w-full items-center justify-center p-6">
        <div className="rounded-3xl border border-[var(--bw-border)] bg-[var(--bw-surface)] px-8 py-6 text-sm font-medium text-[var(--bw-ink-muted)] shadow-lg">
          Loading admin...
        </div>
      </div>
    );
  }

  // Static host fallback notice (no Node.js backend running)
  if (staticHostMode) {
    return (
      <div className="gingham-border flex min-h-screen w-full items-center justify-center p-5">
        <div className="w-full max-w-md rounded-[2rem] border-[3px] border-[var(--bw-border)] bg-[var(--bw-surface)] p-7 text-center shadow-[0_20px_50px_rgba(80,35,62,0.14)] sm:p-9">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[var(--bw-surface-soft)] text-[var(--bw-accent)]">
            <Lock className="h-5 w-5" />
          </div>
          <h1 className="font-display text-4xl font-bold text-[var(--bw-ink)]">
            Static Host Mode
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[var(--bw-ink-muted)]">
            Your birthday card works 100% on static hosting. Live password-protected{' '}
            <span className="font-semibold text-[var(--bw-ink)]">/admin</span> login and saved
            quiz logs need a Node.js backend server. To edit text or images for static upload,
            update <span className="font-semibold text-[var(--bw-ink)]">src/config/defaults.ts</span>{' '}
            before rebuilding.
          </p>
          <button
            type="button"
            onClick={onBackToVisitor}
            className="mt-6 inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-full px-7 py-2.5 text-sm font-semibold text-white shadow-sm transition-transform hover:-translate-y-0.5"
            style={{ backgroundColor: 'var(--bw-accent)' }}
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Birthday Card
          </button>
        </div>
      </div>
    );
  }

  // First-time setup OR Login screen
  if (!token || !status.authenticated) {
    const isSetup = !status.configured;
    return (
      <div className="gingham-border flex min-h-screen w-full items-center justify-center p-5">
        <div className="w-full max-w-md rounded-[2rem] border-[3px] border-[var(--bw-border)] bg-[var(--bw-surface)] p-7 shadow-[0_20px_50px_rgba(80,35,62,0.14)] sm:p-9">
          <div className="mb-6 flex items-center justify-between">
            <button
              type="button"
              onClick={onBackToVisitor}
              className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-[var(--bw-ink-muted)] hover:text-[var(--bw-ink)]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Card
            </button>
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--bw-surface-soft)] text-[var(--bw-accent)]">
              <Lock className="h-4 w-4" />
            </div>
          </div>

          <h1 className="font-display text-4xl font-bold text-[var(--bw-ink)]">
            {isSetup ? 'Set Admin Password' : 'Admin Login'}
          </h1>
          <p className="mt-1.5 text-sm leading-relaxed text-[var(--bw-ink-muted)]">
            {isSetup
              ? 'Create your private password to view her quiz answers and customize the birthday card.'
              : 'Enter your password to view quiz answers and edit the birthday card.'}
          </p>

          <form onSubmit={isSetup ? handleSetup : handleLogin} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="admin-pass"
                className="mb-1.5 block text-xs font-semibold text-[var(--bw-ink)]"
              >
                {isSetup ? 'Choose Password' : 'Password'}
              </label>
              <input
                id="admin-pass"
                type="password"
                value={password}
                autoComplete={isSetup ? 'new-password' : 'current-password'}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={isSetup ? 'At least 4 characters' : 'Enter password'}
                className="w-full rounded-xl border border-[var(--bw-border)] bg-white px-4 py-3 text-sm text-[var(--bw-ink)] focus:border-[var(--bw-accent)] focus:outline-none focus:ring-2 focus:ring-[var(--bw-accent)]/20"
              />
            </div>

            {isSetup && (
              <div>
                <label
                  htmlFor="admin-pass-confirm"
                  className="mb-1.5 block text-xs font-semibold text-[var(--bw-ink)]"
                >
                  Confirm Password
                </label>
                <input
                  id="admin-pass-confirm"
                  type="password"
                  value={confirmPassword}
                  autoComplete="new-password"
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
                  className="w-full rounded-xl border border-[var(--bw-border)] bg-white px-4 py-3 text-sm text-[var(--bw-ink)] focus:border-[var(--bw-accent)] focus:outline-none focus:ring-2 focus:ring-[var(--bw-accent)]/20"
                />
              </div>
            )}

            {authError && (
              <p className="rounded-xl bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                {authError}
              </p>
            )}

            <button
              type="submit"
              disabled={authBusy}
              className="flex min-h-[46px] w-full cursor-pointer items-center justify-center rounded-full px-6 py-3 text-sm font-semibold text-white shadow-sm transition-transform hover:-translate-y-0.5 disabled:opacity-60"
              style={{ backgroundColor: 'var(--bw-accent)' }}
            >
              {authBusy
                ? 'Please wait...'
                : isSetup
                ? 'Save Password & Enter'
                : 'Log In'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  // Authenticated Admin Dashboard
  return (
    <div className="gingham-border min-h-screen w-full px-4 py-6 sm:px-10 md:px-16">
      <div className="mx-auto max-w-4xl rounded-[2rem] border-[3px] border-[var(--bw-border)] bg-[var(--bw-surface)] p-6 shadow-[0_20px_50px_rgba(80,35,62,0.12)] sm:p-8">
        {/* Top Admin Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--bw-border)] pb-5">
          <div>
            <h1 className="font-display text-4xl font-bold leading-none text-[var(--bw-ink)]">
              Admin Panel
            </h1>
            <p className="mt-1 text-xs text-[var(--bw-ink-muted)]">
              Private view · Quiz answers &amp; live customization
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onToggleMusic}
              className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-full border border-[var(--bw-border)] bg-white px-3.5 text-xs font-semibold text-[var(--bw-ink)] hover:bg-[var(--bw-surface-soft)] whitespace-nowrap"
            >
              {isMusicPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              {isMusicPlaying ? 'Pause Music' : 'Test Music'}
            </button>
            <button
              type="button"
              onClick={onBackToVisitor}
              className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-full border border-[var(--bw-border)] bg-white px-3.5 text-xs font-semibold text-[var(--bw-ink)] hover:bg-[var(--bw-surface-soft)] whitespace-nowrap"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              View Card
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-full border border-[var(--bw-border)] bg-white px-3.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 whitespace-nowrap"
            >
              <LogOut className="h-3.5 w-3.5" />
              Log Out
            </button>
          </div>
        </div>

        {/* Customization Actions Strip */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[var(--bw-border)] bg-white/85 p-5">
          <div>
            <h2 className="text-base font-semibold text-[var(--bw-ink)]">
              Customize Birthday Card
            </h2>
            <p className="mt-0.5 text-xs text-[var(--bw-ink-muted)]">
              Edit names, messages, memes, colors, fonts &amp; music — then publish live for visitors.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-full border border-[var(--bw-border)] bg-white px-5 text-sm font-semibold text-[var(--bw-ink)] hover:bg-[var(--bw-surface-soft)] whitespace-nowrap"
            >
              <SlidersHorizontal className="h-4 w-4" />
              Open Customizer
            </button>

            <button
              type="button"
              onClick={() => void handleSaveConfig(config)}
              disabled={saveState === 'saving'}
              className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-full px-5 text-sm font-semibold text-white shadow-sm transition-transform hover:-translate-y-0.5 disabled:opacity-60 whitespace-nowrap"
              style={{ backgroundColor: 'var(--bw-accent)' }}
            >
              {saveState === 'saved' ? (
                <>
                  <Check className="h-4 w-4" />
                  Saved
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" />
                  {saveState === 'saving' ? 'Saving...' : 'Save Live'}
                </>
              )}
            </button>
          </div>
        </div>

        {saveMessage && (
          <p
            className={`mt-3 rounded-xl px-4 py-2 text-xs font-medium ${
              saveState === 'error'
                ? 'bg-rose-50 text-rose-700'
                : 'bg-emerald-50 text-emerald-700'
            }`}
          >
            {saveMessage}
          </p>
        )}

        {/* Quick Summary Row */}
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-[var(--bw-border)] bg-white/85 p-5">
            <div className="flex items-center gap-2 text-xs font-semibold text-[var(--bw-ink-muted)]">
              <MessageSquareHeart className="h-4 w-4" style={{ color: 'var(--bw-accent-pink)' }} />
              Latest Answer Selected
            </div>
            <p className="mt-2 text-xl font-semibold text-[var(--bw-ink)]">
              {latestQuiz ? latestQuiz.choiceLabel : 'No answer yet'}
            </p>
            <p className="mt-1 text-xs text-[var(--bw-ink-muted)]">
              {latestQuiz
                ? `${formatTime(latestQuiz.answeredAt)} · ${latestQuiz.deviceHint}`
                : 'Waiting for her to answer the question.'}
            </p>
          </div>

          <div className="rounded-2xl border border-[var(--bw-border)] bg-white/85 p-5">
            <div className="flex items-center gap-2 text-xs font-semibold text-[var(--bw-ink-muted)]">
              <Gift className="h-4 w-4" style={{ color: 'var(--bw-accent)' }} />
              Gift Unwrapped
            </div>
            <p className="mt-2 text-xl font-semibold text-[var(--bw-ink)] tabular-nums">
              {giftOpenedCount > 0 ? `${giftOpenedCount} ${giftOpenedCount === 1 ? 'time' : 'times'}` : 'Not opened yet'}
            </p>
            <p className="mt-1 text-xs text-[var(--bw-ink-muted)]">
              Total events logged: <span className="tabular-nums">{responses.length}</span>
            </p>
          </div>
        </div>

        {/* Full Chronological Activity Log */}
        <div className="mt-7">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-[var(--bw-ink)]">
              Question Answer History
            </h2>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void fetchResponses(token)}
                disabled={loadingResponses}
                className="inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-full border border-[var(--bw-border)] bg-white px-3 text-xs font-semibold text-[var(--bw-ink)] hover:bg-[var(--bw-surface-soft)]"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loadingResponses ? 'animate-spin' : ''}`} />
                Refresh
              </button>

              {responses.length > 0 && !confirmClear && (
                <button
                  type="button"
                  onClick={() => setConfirmClear(true)}
                  className="inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-full border border-[var(--bw-border)] bg-white px-3 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Clear
                </button>
              )}

              {confirmClear && (
                <div className="flex items-center gap-1.5 rounded-full bg-rose-50 px-2 py-1">
                  <button
                    type="button"
                    onClick={() => void handleClearResponses()}
                    className="cursor-pointer rounded-full bg-rose-600 px-3 py-1 text-xs font-semibold text-white"
                  >
                    Confirm
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className="cursor-pointer rounded-full bg-white px-3 py-1 text-xs font-medium text-[var(--bw-ink)]"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-[var(--bw-border)] bg-white/85">
            {responses.length === 0 ? (
              <div className="px-6 py-10 text-center text-sm text-[var(--bw-ink-muted)]">
                No answers recorded yet. Share the main link and check back here!
              </div>
            ) : (
              <div className="divide-y divide-[var(--bw-border)]">
                {responses.map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5"
                  >
                    <div>
                      <p className="text-sm font-semibold text-[var(--bw-ink)]">
                        {item.choiceLabel}
                      </p>
                      <p className="text-xs text-[var(--bw-ink-muted)]">
                        {item.eventType === 'gift_opened' ? 'Gift reveal' : 'Question answer'} ·{' '}
                        {item.deviceHint}
                      </p>
                    </div>
                    <span className="text-xs font-medium text-[var(--bw-ink-muted)] tabular-nums">
                      {formatTime(item.answeredAt)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Reuse full Customization Drawer right inside /admin */}
      <CustomizationDrawer
        open={drawerOpen}
        config={config}
        storageWarning={null}
        isMusicPlaying={isMusicPlaying}
        onClose={() => {
          setDrawerOpen(false);
          void handleSaveConfig(config);
        }}
        onChange={onConfigChange}
        onReset={() => void handleResetServerConfig()}
        onToggleMusic={onToggleMusic}
      />
    </div>
  );
}
