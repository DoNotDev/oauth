// @vitest-environment happy-dom

/**
 * @fileoverview Whose OAuth connections the store holds
 * @description Connections and tokens of one user are removed at sign-out and account switch,
 * and kept across a reload of the same user.
 */

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { FEATURE_STATUS } from '@donotdev/core';
import type { OAuthCredentials } from '@donotdev/core';

import { useOAuthStore } from '../oauthStore';

const auth = vi.hoisted(() => ({
  listener: null as null | ((state: object) => void),
}));

vi.mock('@donotdev/auth', () => ({
  getAuthState: () => ({ status: 'initializing', userId: null }),
  subscribeToAuth: (listener: (state: object) => void) => {
    auth.listener = listener;
    return () => {};
  },
}));

const signedIn = (userId: string | null) =>
  auth.listener!({ status: FEATURE_STATUS.READY, userId });

const connect = () =>
  useOAuthStore
    .getState()
    .setPartnerConnected(
      'github',
      { accessToken: 't' } as OAuthCredentials,
      'api-access'
    );

const connected = () => useOAuthStore.getState().getConnectedPartners();

beforeEach(() => {
  useOAuthStore.setState({ partners: {} as never, ownerId: null });
});

describe('OAuth connections and the signed-in user', () => {
  it('removes them at sign-out and at account switch', () => {
    signedIn('a');
    connect();
    signedIn(null);
    expect(connected()).toEqual([]);

    signedIn('a');
    connect();
    signedIn('b');
    expect(connected()).toEqual([]);
  });

  it('keeps them for the same user, and ignores auth before it is resolved', async () => {
    signedIn('a');
    connect();
    await useOAuthStore.persist.rehydrate();
    auth.listener!({ status: FEATURE_STATUS.INITIALIZING, userId: null });
    signedIn('a');

    expect(connected()).toEqual(['github']);
    expect(sessionStorage.getItem('dndev-oauth-store')).toContain(
      '"ownerId":"a"'
    );
  });

  it('keeps connections made signed out, until a user who had them leaves', () => {
    connect();
    signedIn(null);
    expect(connected()).toEqual(['github']);
  });
});
