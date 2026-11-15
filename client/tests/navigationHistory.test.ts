import { describe, expect, it } from 'vitest';
import { CommonActions, StackActions, StackRouter } from 'expo-router/build/react-navigation/routers/index';

// Exercise the real stack reducer shipped with the installed Expo Router.
// Native buttons, gestures and deep-link dispatch still require device verification.
const entry = ['index', 'auth'];
const main = ['categories', 'boards', 'game/[boardId]', 'result', 'profile'];
const options = (routeNames: string[]) => ({
  routeNames, routeParamList: {}, routeGetIdList: {}, routeKeyChanges: [],
});

describe('session changes and actual stack history', () => {
  it('removes welcome/auth history on login and selects categories', () => {
    const router = StackRouter({ initialRouteName: 'index' });
    const initial = router.getInitialState(options(entry));
    const login = router.getRehydratedState(
      router.getStateForAction(initial, StackActions.push('auth'), options(entry))!, options(entry),
    );
    expect(login.routes.map(route => route.name)).toEqual(['index', 'auth']);
    const account = router.getStateForRouteNamesChange(login, options(main));
    expect(account.routes.map(route => route.name)).toEqual(['categories']);
    expect(router.getStateForAction(account, CommonActions.goBack(), options(main))).toBeNull();
    expect(router.getStateForAction(account, CommonActions.navigate('auth'), options(main))).toBeNull();
    expect(router.getStateForAction(account, CommonActions.navigate('index'), options(main))).toBeNull();
  });

  it('starts a restored account with categories as its available initial route', () => {
    const router = StackRouter({ initialRouteName: 'categories' });
    expect(router.getInitialState(options(main)).routes.map(route => route.name)).toEqual(['categories']);
  });

  it('retains normal main navigation and removes all account history on logout', () => {
    const router = StackRouter({ initialRouteName: 'categories' });
    let state = router.getInitialState(options(main));
    for (const name of main.slice(1)) {
      state = router.getRehydratedState(
        router.getStateForAction(state, StackActions.push(name), options(main))!, options(main),
      );
    }
    expect(state.routes.map(route => route.name)).toEqual(main);
    const back = router.getStateForAction(state, CommonActions.goBack(), options(main))!;
    expect(back.routes.at(-1)?.name).toBe('result');
    const loggedOut = router.getStateForRouteNamesChange(state, options(entry));
    expect(loggedOut.routes.map(route => route.name)).toEqual(['index']);
    expect(router.getStateForAction(loggedOut, CommonActions.goBack(), options(entry))).toBeNull();
    expect(router.getStateForAction(loggedOut, CommonActions.navigate('profile'), options(entry))).toBeNull();
  });
});
