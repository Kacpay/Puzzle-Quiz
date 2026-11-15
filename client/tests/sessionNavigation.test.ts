import { beforeEach, describe, expect, it, vi } from 'vitest';

const secure = vi.hoisted(() => ({ getItemAsync: vi.fn(), setItemAsync: vi.fn(), deleteItemAsync: vi.fn() }));
vi.mock('expo-secure-store', () => secure);
vi.mock('react-native', () => ({ Platform: { OS: 'android' } }));
const account = { userId: 'A', accessToken: 'token-A' };

beforeEach(() => {
  vi.resetModules();
  vi.resetAllMocks();
  secure.getItemAsync.mockResolvedValue(null);
  secure.setItemAsync.mockResolvedValue(undefined);
  secure.deleteItemAsync.mockResolvedValue(undefined);
});

async function setup() {
  const module = await import('../src/account/session');
  return { ...module, access: () => module.sessionRouteAccess(module.sessionNavigation.getSnapshot()) };
}

describe('session-driven route access', () => {
  it('blocks entry and game screens until restoration finishes, ignoring guest selection', async () => {
    const { sessionNavigation: nav, access } = await setup();
    let finish!: (value: string | null) => void;
    secure.getItemAsync.mockImplementation(() => new Promise(resolve => { finish = resolve; }));
    const restore = nav.restore();
    nav.enterGuest();
    expect(access()).toEqual({ entry: false, main: false });
    finish(JSON.stringify(account));
    await restore;
    expect(access()).toEqual({ entry: false, main: true });
    expect(nav.getSnapshot().session).toEqual(account);
  });

  it('restores an offline account without requesting server validation', async () => {
    secure.getItemAsync.mockResolvedValue(JSON.stringify(account));
    const { sessionNavigation: nav, access } = await setup();
    await nav.restore();
    nav.enterGuest();
    expect(nav.getSnapshot()).toMatchObject({ session: account, isGuest: false });
    expect(access()).toEqual({ entry: false, main: true });
  });

  it('allows welcome/auth without a session and opens game routes after selecting guest', async () => {
    const { sessionNavigation: nav, access } = await setup();
    await nav.restore();
    expect(access()).toEqual({ entry: true, main: false });
    nav.enterGuest();
    expect(access()).toEqual({ entry: true, main: true });
    expect(secure.setItemAsync).not.toHaveBeenCalled();
  });

  it.each(['keychain unavailable', 'invalid JSON', 'missing credentials'])('blocks guest and routes after %s, with retry', async failure => {
    if (failure === 'keychain unavailable') secure.getItemAsync.mockRejectedValueOnce(new Error(failure));
    else secure.getItemAsync.mockResolvedValueOnce(failure === 'invalid JSON' ? '{' : '{}');
    const { sessionNavigation: nav, access } = await setup();
    await nav.restore();
    nav.enterGuest();
    expect(nav.getSnapshot().status).toBe('error');
    expect(access()).toEqual({ entry: false, main: false });
    await nav.restore();
    expect(access()).toEqual({ entry: true, main: false });
    expect(secure.deleteItemAsync).not.toHaveBeenCalled();
  });

  it('switches from guest/entry routes to account routes after persisting authentication', async () => {
    const { sessionNavigation: nav, accountSessionStore: store, access } = await setup();
    await nav.restore();
    nav.enterGuest();
    const listener = vi.fn();
    const unsubscribe = nav.subscribe(listener);
    await store.set(account);
    expect(access()).toEqual({ entry: false, main: true });
    expect(nav.getSnapshot().isGuest).toBe(false);
    expect(listener).toHaveBeenCalledOnce();
    unsubscribe();
    await store.clear();
    expect(listener).toHaveBeenCalledOnce();
  });

  it('keeps entry routes when authentication cannot be persisted', async () => {
    const { sessionNavigation: nav, accountSessionStore: store, access } = await setup();
    await nav.restore();
    secure.setItemAsync.mockRejectedValue(new Error('disk full'));
    await expect(store.set(account)).rejects.toThrow('disk full');
    expect(access()).toEqual({ entry: true, main: false });
  });

  it('closes all account routes on successful local logout', async () => {
    const { sessionNavigation: nav, accountSessionStore: store, access } = await setup();
    await nav.restore();
    nav.enterGuest();
    await store.set(account);
    await store.clear();
    expect(nav.getSnapshot()).toMatchObject({ session: null, isGuest: false });
    expect(access()).toEqual({ entry: true, main: false });
    expect(secure.deleteItemAsync).toHaveBeenCalledWith('puzzlequiz.auth-session');
  });

  it('preserves session and account routes if local logout fails', async () => {
    const { accountSessionStore: store, access } = await setup();
    await store.set(account);
    secure.deleteItemAsync.mockRejectedValue(new Error('keychain locked'));
    await expect(store.clear()).rejects.toThrow('keychain locked');
    expect(access()).toEqual({ entry: false, main: true });
  });

  it('ignores a late restoration response after a newer session change', async () => {
    const { sessionNavigation: nav, accountSessionStore: store } = await setup();
    let finish!: (value: string) => void;
    secure.getItemAsync.mockImplementation(() => new Promise(resolve => { finish = resolve; }));
    const restore = nav.restore();
    await store.set(account);
    await store.clear();
    finish(JSON.stringify(account));
    await restore;
    expect(nav.getSnapshot()).toMatchObject({ session: null, isGuest: false, status: 'ready' });
  });
});
