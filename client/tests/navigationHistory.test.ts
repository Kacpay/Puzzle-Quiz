import { describe, expect, it } from 'vitest';
import { createInitialState } from 'expo-router/build/react-navigation/core/createInitialState';
import {
  CommonActions, StackActions, StackRouter, RouterActionHandling, isActionHandled,
  type ParamListBase, type RouterActionResult, type StackNavigationState,
} from 'expo-router/build/react-navigation/routers/index';

// Test używa rzeczywistego reducera stosu Expo Router. Natywne przyciski, gesty i obsługa linków wymagają urządzenia.
const entry = ['index', 'auth'];
const main = ['categories', 'boards', 'game/[boardId]', 'result', 'profile'];
const options = (routeNames: string[]) => ({ routeNames, routeGetIdList: {} });
type StackState = StackNavigationState<ParamListBase>;

function initialState(routeNames: string[]) {
  return createInitialState<StackState>({ routeNames, parentChain: 'root' });
}

function handledState(result: RouterActionResult<StackState> | RouterActionHandling.Unhandled) {
  if (!isActionHandled(result)) throw new Error('Expected the stack router to handle the action.');
  return result.state;
}

describe('session changes and actual stack history', () => {
  it('removes welcome/auth history on login and selects categories', () => {
    const router = StackRouter({});
    const initial = initialState(entry);
    const login = handledState(
      router.getStateForAction(initial, StackActions.push('auth'), options(entry)),
    );
    expect(login.routes.map(route => route.name)).toEqual(['index', 'auth']);
    const account = handledState(router.getStateForAction(
      login, { type: 'ROUTE_NAMES_CHANGED', payload: { routeNames: main } }, options(main),
    ));
    expect(account.routes.map(route => route.name)).toEqual(['categories']);
    expect(router.getStateForAction(account, CommonActions.goBack(), options(main))).toBe(RouterActionHandling.Unhandled);
    expect(router.getStateForAction(account, CommonActions.navigate('auth'), options(main))).toBe(RouterActionHandling.Unhandled);
    expect(router.getStateForAction(account, CommonActions.navigate('index'), options(main))).toBe(RouterActionHandling.Unhandled);
  });

  it('starts a restored account with categories as its available initial route', () => {
    expect(initialState(main).routes.map(route => route.name)).toEqual(['categories']);
  });

  it('retains normal main navigation and removes all account history on logout', () => {
    const router = StackRouter({});
    let state = initialState(main);
    for (const name of main.slice(1)) {
      state = handledState(
        router.getStateForAction(state, StackActions.push(name), options(main)),
      );
    }
    expect(state.routes.map(route => route.name)).toEqual(main);
    const back = handledState(router.getStateForAction(state, CommonActions.goBack(), options(main)));
    expect(back.routes.at(-1)?.name).toBe('result');
    const loggedOut = handledState(router.getStateForAction(
      state, { type: 'ROUTE_NAMES_CHANGED', payload: { routeNames: entry } }, options(entry),
    ));
    expect(loggedOut.routes.map(route => route.name)).toEqual(['index']);
    expect(router.getStateForAction(loggedOut, CommonActions.goBack(), options(entry))).toBe(RouterActionHandling.Unhandled);
    expect(router.getStateForAction(loggedOut, CommonActions.navigate('profile'), options(entry))).toBe(RouterActionHandling.Unhandled);
  });
});
