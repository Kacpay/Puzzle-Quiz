import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { GameResult } from '../src/models/game';

const mocks = vi.hoisted(() => ({
  secure: { getItemAsync: vi.fn(), setItemAsync: vi.fn(), deleteItemAsync: vi.fn() },
  store: { get: vi.fn(), getPending: vi.fn(), recordSuccessfulGame: vi.fn() },
  sync: vi.fn(),
  api: { setSession: vi.fn(), clearSession: vi.fn(), login: vi.fn(), register: vi.fn(), getProfile: vi.fn() },
}));
vi.mock('expo-secure-store', () => mocks.secure);
vi.mock('../src/progress/progressStore', () => ({ GUEST_ACCOUNT_ID: 'guest', localProgressStore: mocks.store }));
vi.mock('../src/progress/syncProgress', () => ({ synchronizeProgress: mocks.sync }));
vi.mock('../src/services/api/client', () => ({ apiClient: mocks.api, SessionChangedError: class extends Error {} }));
const session = { userId: 'A', accessToken: 'token-A' };
const progress = { completedBoards: [{ boardId: 'board', completedAt: 'now' }], pointsEntries: [] };
const result = { boardId: 'board', score: 100, isSuccess: true } as GameResult;
beforeEach(async () => {
  vi.resetAllMocks();
  mocks.secure.getItemAsync.mockResolvedValue(JSON.stringify(session));
  mocks.store.get.mockResolvedValue(progress);
  mocks.store.getPending.mockResolvedValue([]);
  mocks.store.recordSuccessfulGame.mockResolvedValue(progress);
  mocks.sync.mockResolvedValue(progress);
  const { sessionNavigation } = await import('../src/account/session');
  await sessionNavigation.restore();
  mocks.api.clearSession.mockClear();
});
describe('restored session and progress coordination', () => {
  it('propagates local storage failure and does not start synchronization', async () => {
    mocks.store.recordSuccessfulGame.mockRejectedValue(new Error('disk full'));
    const { saveSuccessfulGame } = await import('../src/progress/progressService');
    await expect(saveSuccessfulGame(result)).rejects.toThrow('disk full');
    expect(mocks.sync).not.toHaveBeenCalled();
  });
  it('can retry a failed local save before starting synchronization', async () => {
    mocks.store.recordSuccessfulGame.mockRejectedValueOnce(new Error('disk full'));
    const { saveSuccessfulGame } = await import('../src/progress/progressService');
    await expect(saveSuccessfulGame(result)).rejects.toThrow('disk full');
    expect(mocks.sync).not.toHaveBeenCalled();
    await expect(saveSuccessfulGame(result)).resolves.toMatchObject({ syncStatus: 'synced' });
    expect(mocks.sync).toHaveBeenCalledTimes(1);
  });
  it('distinguishes successful remote synchronization from a guest-only local save', async () => {
    const { saveSuccessfulGame } = await import('../src/progress/progressService');
    await expect(saveSuccessfulGame(result)).resolves.toMatchObject({ syncStatus: 'synced', progress });
    mocks.secure.getItemAsync.mockResolvedValue(null);
    await (await import('../src/account/session')).sessionNavigation.restore();
    await expect(saveSuccessfulGame(result)).resolves.toMatchObject({ syncStatus: 'local', progress });
  });

  it('restores SecureStore before saving and passes the same account to synchronization', async () => {
    const { saveSuccessfulGame } = await import('../src/progress/progressService');
    await saveSuccessfulGame(result);
    expect(mocks.secure.getItemAsync.mock.invocationCallOrder[0]).toBeLessThan(mocks.store.recordSuccessfulGame.mock.invocationCallOrder[0]);
    expect(mocks.store.recordSuccessfulGame).toHaveBeenCalledWith(result, 'A');
    expect(mocks.sync).toHaveBeenCalledWith(session);
  });
  it('keeps guest progress local and does not send it to an account', async () => {
    mocks.secure.getItemAsync.mockResolvedValue(null);
    await (await import('../src/account/session')).sessionNavigation.restore();
    const { saveSuccessfulGame } = await import('../src/progress/progressService');
    await saveSuccessfulGame(result);
    expect(mocks.store.recordSuccessfulGame).toHaveBeenCalledWith(result, 'guest');
    expect(mocks.sync).not.toHaveBeenCalled();
  });
  it.each(['network unavailable', 'session expired'])('retains the local save and session after %s', async message => {
    mocks.sync.mockRejectedValue(new Error(message));
    const { saveSuccessfulGame } = await import('../src/progress/progressService');
    await expect(saveSuccessfulGame(result)).resolves.toMatchObject({ syncStatus: 'pending' });
    expect(mocks.store.recordSuccessfulGame).toHaveBeenCalledWith(result, 'A');
    expect(mocks.secure.deleteItemAsync).not.toHaveBeenCalled();
  });
  it('does not save as guest when SecureStore cannot be read', async () => {
    mocks.secure.getItemAsync.mockRejectedValue(new Error('keychain unavailable'));
    await (await import('../src/account/session')).sessionNavigation.restore();
    const { saveSuccessfulGame } = await import('../src/progress/progressService');
    await expect(saveSuccessfulGame(result)).rejects.toThrow();
    expect(mocks.store.recordSuccessfulGame).not.toHaveBeenCalled();
  });
  it('restores account identity for offline profile fallback', async () => {
    const { loadLocalProgress } = await import('../src/account/accountService');
    await loadLocalProgress();
    expect(mocks.store.get).toHaveBeenCalledWith('A');
  });
  it('uses the new account after account switching', async () => {
    const { saveSuccessfulGame } = await import('../src/progress/progressService');
    await saveSuccessfulGame(result);
    await (await import('../src/account/session')).accountSessionStore.set({ userId: 'B', accessToken: 'token-B' });
    await saveSuccessfulGame(result);
    expect(mocks.store.recordSuccessfulGame.mock.calls.map(call => call[1])).toEqual(['A', 'B']);
  });
  it('authenticates and reads only the signed-in account progress', async () => {
    mocks.api.login.mockResolvedValue(session);
    const { authenticate } = await import('../src/account/accountService');
    await authenticate({ email: 'a@example.com', password: 'password' }, false);
    expect(mocks.secure.setItemAsync).toHaveBeenCalledWith('puzzlequiz.auth-session', JSON.stringify(session));
    expect(mocks.sync).toHaveBeenCalledWith(session);
  });
  it('signs out locally and subsequently reads guest progress', async () => {
    const { signOut, loadLocalProgress } = await import('../src/account/accountService');
    await signOut();
    expect(mocks.secure.deleteItemAsync).toHaveBeenCalledWith('puzzlequiz.auth-session');
    mocks.secure.getItemAsync.mockResolvedValue(null);
    await (await import('../src/account/session')).sessionNavigation.restore();
    await loadLocalProgress();
    expect(mocks.store.get).toHaveBeenCalledWith('guest');
  });
});

it('does not fail an otherwise successful login when synchronization is offline', async () => {
  mocks.api.login.mockResolvedValue(session);
  mocks.sync.mockRejectedValue(new Error('offline'));
  const { authenticate } = await import('../src/account/accountService');
  await expect(authenticate({ email: 'a@example.com', password: 'password' }, false)).resolves.toEqual(session);
  expect(mocks.secure.deleteItemAsync).not.toHaveBeenCalled();
});

it('preserves the API session if deleting the saved session fails during logout', async () => {
  mocks.secure.deleteItemAsync.mockRejectedValue(new Error('keychain locked'));
  const { signOut } = await import('../src/account/accountService');
  await expect(signOut()).rejects.toThrow('keychain locked');
  expect(mocks.api.clearSession).not.toHaveBeenCalled();
  expect(mocks.store.get).not.toHaveBeenCalled();
});

it('opens account routes after registration even while synchronization is still pending', async () => {
  mocks.api.register.mockResolvedValue(session);
  let finish!: (value: typeof progress) => void;
  mocks.sync.mockImplementation(() => new Promise(resolve => { finish = resolve; }));
  const { authenticate } = await import('../src/account/accountService');
  const { sessionNavigation, sessionRouteAccess } = await import('../src/account/session');
  const registration = authenticate({ email: 'a@example.com', password: 'password', displayName: 'A' }, true);
  await vi.waitFor(() => expect(mocks.sync).toHaveBeenCalled());
  expect(sessionRouteAccess(sessionNavigation.getSnapshot())).toEqual({ entry: false, main: true });
  finish(progress);
  await expect(registration).resolves.toEqual(session);
});
