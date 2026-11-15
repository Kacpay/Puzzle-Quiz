import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { LocalProgress } from '../src/models/progress';
import type { GameResult } from '../src/models/game';

const mocks = vi.hoisted(() => ({
  secure: { getItemAsync: vi.fn(), setItemAsync: vi.fn(), deleteItemAsync: vi.fn() },
  store: { get: vi.fn(), getPending: vi.fn(), recordSuccessfulGame: vi.fn(), replace: vi.fn(), acknowledge: vi.fn() },
  subscribe: vi.fn(), remove: vi.fn(),
}));
vi.mock('expo-secure-store', () => mocks.secure);
vi.mock('react-native', () => ({
  Platform: { OS: 'android' }, AppState: { currentState: 'active', addEventListener: mocks.subscribe },
}));
vi.mock('../src/progress/progressStore', () => ({ GUEST_ACCOUNT_ID: 'guest', localProgressStore: mocks.store }));
const account = { userId: 'A', accessToken: 'token-A' };
const empty = (): LocalProgress => ({ completedBoards: [], pointsEntries: [] });
const result = { boardId: 'board', score: 100, isSuccess: true } as GameResult;
let saved: string | null;
let stop: (() => void) | undefined;

beforeEach(() => {
  vi.resetModules(); vi.resetAllMocks(); vi.useFakeTimers();
  saved = null;
  mocks.secure.getItemAsync.mockImplementation(async () => saved);
  mocks.secure.setItemAsync.mockImplementation(async (_key, value) => { saved = value; });
  mocks.secure.deleteItemAsync.mockImplementation(async () => { saved = null; });
  mocks.store.get.mockImplementation(async () => empty());
  mocks.store.getPending.mockResolvedValue([]);
  mocks.store.recordSuccessfulGame.mockResolvedValue(empty());
  mocks.store.replace.mockResolvedValue(empty());
  mocks.subscribe.mockReturnValue({ remove: mocks.remove });
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('Unexpected network request')));
});
afterEach(() => { stop?.(); stop = undefined; vi.useRealTimers(); vi.unstubAllGlobals(); });

async function setup() {
  const sessions = await import('../src/account/session');
  await sessions.sessionNavigation.restore();
  return sessions;
}

describe('guest isolation with real session, API and synchronization modules', () => {
  it('logs in from guest and synchronizes only the new account with its token', async () => {
    const { sessionNavigation: nav } = await setup();
    nav.enterGuest();
    mocks.store.getPending.mockResolvedValue([{ boardId: 'board', points: 100 }]);
    const calls: Array<{ path: string; token: string | null }> = [];
    vi.mocked(fetch).mockImplementation(async (url, init) => {
      const path = String(url).split('/api/v1')[1];
      calls.push({ path, token: new Headers(init?.headers).get('Authorization') });
      const body = path === '/auth/login' ? { user_id: 'A', access_token: 'token-A' }
        : path === '/progress' ? {
          completed_boards: [{ id: 'one', board_id: 'board', completed_at: 'now' }],
          points: [{ id: 'two', board_id: 'board', points: 100, earned_at: 'now' }],
        } : {};
      return new Response(JSON.stringify(body), { status: 200 });
    });
    const { authenticate } = await import('../src/account/accountService');
    await expect(authenticate({ email: 'a@example.com', password: 'password' }, false)).resolves.toEqual(account);
    expect(calls).toEqual([
      { path: '/auth/login', token: null },
      { path: '/progress/completed-boards', token: 'Bearer token-A' },
      { path: '/progress/points', token: 'Bearer token-A' },
      { path: '/progress', token: 'Bearer token-A' },
    ]);
    expect(mocks.store.acknowledge).toHaveBeenCalledWith('board', 100, 'A');
    expect(mocks.store.getPending).toHaveBeenCalledWith('A');
    expect(nav.getSnapshot()).toMatchObject({ session: account, isGuest: false });
  });

  it('rejects an old response even when switching away and back to identical account credentials', async () => {
    saved = JSON.stringify(account);
    const { accountSessionStore: store } = await setup();
    const { apiClient } = await import('../src/services/api/client');
    let finish!: (response: Response) => void;
    vi.mocked(fetch).mockImplementation(() => new Promise(resolve => { finish = resolve; }));
    const operation = apiClient.getProgress(account);
    const rejected = expect(operation).rejects.toThrow();
    await store.clear();
    await store.set(account);
    finish(new Response(JSON.stringify({ completed_boards: [], points: [] }), { status: 200 }));
    await rejected;
    expect(JSON.parse(saved!)).toEqual(account);
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it('makes zero fetch calls at startup, foreground, polling, profile and completion', async () => {
    const { sessionNavigation: nav } = await setup();
    nav.enterGuest();
    stop = (await import('../src/progress/autoSync')).startProgressSync();
    await vi.advanceTimersByTimeAsync(90000);
    const listener = mocks.subscribe.mock.calls[0][1];
    listener('background'); listener('active');
    await vi.advanceTimersByTimeAsync(0);
    const { loadAccountProgress } = await import('../src/account/accountService');
    await expect(loadAccountProgress()).resolves.toEqual({ profile: null, progress: empty() });
    const { saveSuccessfulGame } = await import('../src/progress/progressService');
    await expect(saveSuccessfulGame(result)).resolves.toMatchObject({ syncStatus: 'local' });
    expect(mocks.store.get).toHaveBeenCalledWith('guest');
    expect(mocks.store.recordSuccessfulGame).toHaveBeenCalledWith(result, 'guest');
    expect(fetch).not.toHaveBeenCalled();
  });

  it('rejects protected API calls without a session before reaching fetch', async () => {
    await setup();
    const { apiClient } = await import('../src/services/api/client');
    await expect(apiClient.getProfile()).rejects.toThrow();
    await expect(apiClient.getProgress(account)).rejects.toThrow();
    await expect(apiClient.syncProgress({ completed_boards: [{ board_id: 'board' }], points: [] }, account)).rejects.toThrow();
    expect(fetch).not.toHaveBeenCalled();
  });

  it('clears stale API credentials when guest is selected and keeps the saved session empty', async () => {
    const { sessionNavigation: nav } = await setup();
    const { apiClient } = await import('../src/services/api/client');
    apiClient.setSession(account);
    nav.enterGuest();
    expect(saved).toBeNull();
    await expect(apiClient.getProfile()).rejects.toThrow();
    expect(fetch).not.toHaveBeenCalled();
  });

  it('aborts the in-flight upload and never downloads or merges it after selecting guest', async () => {
    saved = JSON.stringify(account);
    const { accountSessionStore: store, sessionNavigation: nav } = await setup();
    mocks.store.getPending.mockResolvedValue([{ boardId: 'board', points: 100 }]);
    let finish!: (response: Response) => void;
    let signal!: AbortSignal;
    vi.mocked(fetch).mockImplementation((_url, init) => {
      signal = init!.signal as AbortSignal;
      return new Promise(resolve => { finish = resolve; });
    });
    const { synchronizeProgress } = await import('../src/progress/syncProgress');
    const operation = synchronizeProgress(account);
    const rejected = expect(operation).rejects.toThrow();
    await vi.advanceTimersByTimeAsync(0);
    await store.clear(); nav.enterGuest();
    expect(signal.aborted).toBe(true);
    finish(new Response('{}', { status: 200 }));
    await rejected;
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(mocks.store.replace).not.toHaveBeenCalled();
    expect(mocks.store.acknowledge).not.toHaveBeenCalled();
    expect(saved).toBeNull();
  });

  it('ignores a late profile response after switching accounts', async () => {
    saved = JSON.stringify(account);
    const { accountSessionStore: store } = await setup();
    let finish!: (response: Response) => void;
    vi.mocked(fetch).mockImplementation((url) => String(url).endsWith('/profile')
      ? new Promise(resolve => { finish = resolve; })
      : Promise.resolve(new Response(JSON.stringify({ completed_boards: [], points: [] }), { status: 200 })));
    const { loadAccountProgress } = await import('../src/account/accountService');
    const operation = loadAccountProgress();
    const rejected = expect(operation).rejects.toThrow();
    await vi.advanceTimersByTimeAsync(0);
    await store.set({ userId: 'B', accessToken: 'token-B' });
    finish(new Response(JSON.stringify({ display_name: 'Account A' }), { status: 200 }));
    await rejected;
    expect(JSON.parse(saved!).userId).toBe('B');
    expect(mocks.store.get.mock.calls.every(([id]) => id !== 'guest')).toBe(true);
  });

  it.each(['offline', 'expired'])('keeps account identity and local progress after %s', async failure => {
    saved = JSON.stringify(account);
    const { sessionNavigation: nav } = await setup();
    if (failure === 'expired') vi.mocked(fetch).mockResolvedValue(new Response('{}', { status: 401 }));
    const { loadAccountProgress, loadLocalProgress } = await import('../src/account/accountService');
    await expect(loadAccountProgress()).rejects.toThrow();
    await expect(loadLocalProgress()).resolves.toEqual(empty());
    expect(nav.getSnapshot()).toMatchObject({ session: account, isGuest: false });
    expect(mocks.store.get).toHaveBeenLastCalledWith('A');
    expect(mocks.secure.deleteItemAsync).not.toHaveBeenCalled();
  });

  it('retains the original owner when identity changes during a local completion save', async () => {
    saved = JSON.stringify(account);
    const { accountSessionStore: store } = await setup();
    let finish!: (progress: LocalProgress) => void;
    mocks.store.recordSuccessfulGame.mockImplementation(() => new Promise(resolve => { finish = resolve; }));
    const { saveSuccessfulGame } = await import('../src/progress/progressService');
    const operation = saveSuccessfulGame(result);
    const rejected = expect(operation).rejects.toThrow();
    await store.clear();
    finish(empty());
    await rejected;
    expect(mocks.store.recordSuccessfulGame).toHaveBeenCalledWith(result, 'A');
    expect(fetch).not.toHaveBeenCalled();
  });

  it('does not restore an account from a login response arriving after guest selection', async () => {
    const { sessionNavigation: nav } = await setup();
    let finish!: (response: Response) => void;
    vi.mocked(fetch).mockImplementation(() => new Promise(resolve => { finish = resolve; }));
    const { authenticate } = await import('../src/account/accountService');
    const operation = authenticate({ email: 'a@example.com', password: 'password' }, false);
    const rejected = expect(operation).rejects.toThrow();
    nav.enterGuest();
    finish(new Response(JSON.stringify({ user_id: 'A', access_token: 'token-A' }), { status: 200 }));
    await rejected;
    expect(saved).toBeNull();
    expect(nav.getSnapshot()).toMatchObject({ session: null, isGuest: true });
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it('rolls back a stale SecureStore login write if guest selection happens during persistence', async () => {
    const { sessionNavigation: nav, accountSessionStore: store } = await setup();
    let finish!: () => void;
    mocks.secure.setItemAsync.mockImplementation((_key, value) => new Promise<void>(resolve => {
      finish = () => { saved = value; resolve(); };
    }));
    const operation = store.set(account);
    const rejected = expect(operation).rejects.toThrow();
    await vi.advanceTimersByTimeAsync(0);
    nav.enterGuest(); finish();
    await rejected;
    expect(saved).toBeNull();
    expect(nav.getSnapshot()).toMatchObject({ session: null, isGuest: true });
  });
});
