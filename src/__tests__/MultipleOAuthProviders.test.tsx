// @vitest-environment happy-dom

/**
 * @fileoverview Buttons of the providers list
 * @description Each button says connect or disconnect, after the partner's state.
 */

import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { OAuthCredentials } from '@donotdev/core';

import { MultipleOAuthProviders } from '../components/MultipleOAuthProviders';
import { useOAuthStore } from '../oauthStore';

vi.mock('@donotdev/core', async (orig) => ({
  ...(await orig<object>()),
  useTranslation: () => ({ t: (key: string) => key }),
}));
vi.mock('../components/OAuthFallback', () => ({
  withOAuthFallback: (component: unknown) => component,
}));
vi.mock('../useOAuth', () => ({ useOAuth: () => vi.fn() }));

afterEach(cleanup);

describe('MultipleOAuthProviders', () => {
  it('says disconnect for a connected partner, connect for the others', () => {
    useOAuthStore
      .getState()
      .setPartnerConnected(
        'github',
        { accessToken: 't' } as OAuthCredentials,
        'api-access'
      );

    render(<MultipleOAuthProviders providers={['github', 'discord']} />);

    expect(screen.getByText('button.disconnect')).toBeTruthy();
    expect(screen.getByText('button.connect')).toBeTruthy();
  });
});
