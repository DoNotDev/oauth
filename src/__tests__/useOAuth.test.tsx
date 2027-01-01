import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { OAuthCredentials } from '@donotdev/core';

import { useOAuthStore } from '../oauthStore';
import { useOAuth } from '../useOAuth';

const core = vi.hoisted(() => ({
  getAccessToken: vi.fn<() => Promise<string | null>>(),
}));

vi.mock('@donotdev/core', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@donotdev/core')>()),
  useFeatureConsent: () => true,
  hasProvider: () => false,
  getProvider: () => ({ getAccessToken: core.getAccessToken }),
}));

const credentials: OAuthCredentials = { accessToken: 'test-token' };
const initialState = useOAuthStore.getInitialState();

describe('useOAuth', () => {
  beforeEach(() => {
    useOAuthStore.setState(initialState, true);
    sessionStorage.clear();
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    useOAuthStore.setState(initialState, true);
  });

  it('lists the connected partners and keeps the same array until a partner changes', () => {
    const { result, rerender } = renderHook(() =>
      useOAuth('connectedPartners')
    );
    expect(result.current).toEqual([]);

    act(() => {
      useOAuthStore
        .getState()
        .setPartnerConnected('github', credentials, 'api-access');
    });
    expect(result.current).toEqual(['github']);

    const before = result.current;
    rerender();
    expect(result.current).toBe(before);

    act(() => {
      useOAuthStore.getState().setPartnerDisconnected('github');
    });
    expect(result.current).toEqual([]);
  });

  it('exchanges the code on the scaffolded route with the user token', async () => {
    core.getAccessToken.mockResolvedValue('user-token');
    const fetchMock = vi.fn(async () =>
      Response.json({ success: true, data: { access_token: 'partner-token' } })
    );
    vi.stubGlobal('fetch', fetchMock);
    sessionStorage.setItem('oauth_state_github', 'github_state');
    sessionStorage.setItem('oauth_github_verifier', 'verifier');

    const { result } = renderHook(() => useOAuth('handleCallback'));
    await act(() => result.current('github', 'code', 'github_state'));

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/oauth/exchangeToken',
      expect.objectContaining({
        headers: expect.objectContaining({
          Authorization: 'Bearer user-token',
        }),
      })
    );
    await waitFor(() =>
      expect(useOAuthStore.getState().isConnected('github')).toBe(true)
    );
  });
});
