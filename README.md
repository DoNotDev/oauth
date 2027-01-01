# @donotdev/oauth

Connects a signed-in user to third-party services (GitHub, Google, Spotify, Discord, Slack, Notion…) so the app can call their APIs. Authorization code flow with PKCE; the client secret and the token exchange stay on the server.

Signing in to the app itself is `@donotdev/auth`.

## Install

```bash
bun add @donotdev/oauth
```

`@donotdev/core`, `@donotdev/components`, `react` and `react-dom` are peer dependencies.

## Configure

Client environment (public):

```env
VITE_APP_URL=https://your-app.com
VITE_OAUTH_PARTNERS=github,google
VITE_GITHUB_CLIENT_ID=your_github_client_id
VITE_GOOGLE_CLIENT_ID=your_google_client_id
```

With Next.js the prefix is `NEXT_PUBLIC_`. The callback URL is `<APP_URL>/oauth/callback`; `VITE_GITHUB_REDIRECT_URI` overrides it for one partner.

Server environment:

```env
GITHUB_CLIENT_ID=your_github_client_id
GITHUB_CLIENT_SECRET=your_github_client_secret
```

The exchange runs in the app's backend:

- **Firebase, Supabase**: the `exchangeToken` function, through the registered callable provider.
- **Vercel**: `functions/src/api/oauth/exchangeToken.ts`, served at `/api/oauth/exchangeToken`, called with the signed-in user's token.

See [`guidelines/OAUTH.md`](./guidelines/OAUTH.md) for the server setup and [`guidelines/OAUTH_PROVIDERS.md`](./guidelines/OAUTH_PROVIDERS.md) for each provider's dashboard.

## Components

```tsx
import {
  MultipleOAuthProviders,
  OAuthConnectionModal,
  OAuthPartnerButton,
} from '@donotdev/oauth';

<OAuthPartnerButton partnerId="github" purpose="api-access" />
<MultipleOAuthProviders purpose="api-access" layout="vertical" />
<OAuthConnectionModal open={open} onOpenChange={setOpen} />
```

- `OAuthPartnerButton` connects the partner, or disconnects it when it is connected.
- `MultipleOAuthProviders` and `OAuthConnectionModal` show the partners listed in `VITE_OAUTH_PARTNERS`.
- Connections and tokens belong to the signed-in user (`@donotdev/auth`): sign-out and account switch remove them.
- `OAuthFallback` is the message shown when OAuth is not available.

## `useOAuth(key)`

One hook, one property per call.

| Key | Value |
| --- | --- |
| `status` | `'initializing' \| 'ready' \| 'degraded' \| 'error'` |
| `isAvailable` | `true` when the user consented to the feature |
| `error` | Error of the feature itself, or `null`; a failed connection is in the partner's `error` |
| `partners` | State of each partner, by id |
| `connectedPartners` | Ids of the connected partners |
| `connect(partnerId, options?)` | Redirects to the partner's consent page |
| `disconnect(partnerId)` | Forgets the partner's credentials in the app |
| `isConnected(partnerId)` | Whether the partner is connected |
| `getCredentials(partnerId)` | The partner's credentials, or `null` |
| `handleCallback(partnerId, code, state)` | Checks the state and exchanges the code |

```tsx
import { useOAuth } from '@donotdev/oauth';

function GitHubRepositories() {
  const connect = useOAuth('connect');
  const connectedPartners = useOAuth('connectedPartners');
  const getCredentials = useOAuth('getCredentials');

  if (!connectedPartners.includes('github')) {
    return (
      <Button
        onClick={() =>
          connect('github', { purpose: 'api-access', scopes: ['repo'] })
        }
      >
        {t('github.connect')}
      </Button>
    );
  }

  const loadRepositories = () =>
    fetch('https://api.github.com/user/repos', {
      headers: {
        Authorization: `Bearer ${getCredentials('github')?.accessToken}`,
      },
    });
  // …
}
```

`connect` options: `purpose` (`'api-access'` by default, or `'authentication'`), `scopes` (replaces the partner's default scopes) and `additionalParams` (extra query parameters of the consent URL).

`connect` and `handleCallback` do not throw: the failure is in the partner's `error` (`useOAuth('partners')[partnerId]?.error`).

## Callback page

The partner redirects to the callback URL with `code` and `state`. The state starts with the partner id:

```tsx
const handleCallback = useOAuth('handleCallback');

useEffect(() => {
  const params = new URLSearchParams(window.location.search);
  const code = params.get('code');
  const state = params.get('state');
  if (!code || !state) return;
  handleCallback(state.split('_')[0] as OAuthPartnerId, code, state);
}, [handleCallback]);
```

## Partner configuration

The partners are defined once, in `@donotdev/core`:

```ts
import {
  getEnabledOAuthPartners,
  isOAuthPartnerEnabled,
  OAUTH_PARTNERS,
} from '@donotdev/core';

getEnabledOAuthPartners(); // ['github', 'google']
isOAuthPartnerEnabled('github'); // true
OAUTH_PARTNERS.github.name; // 'GitHub'
```

A new partner is an entry in `OAUTH_PARTNERS` (`packages/core/types/src/partners/schemas.ts`): name, scopes and endpoints. The components and `useOAuth` read it from there.

## Troubleshooting

- **"Invalid redirect URI"**: register the callback URL in the provider's dashboard, exactly as the app sends it.
- **"OAuth state not found" or "mismatch"**: the callback opened in another tab or browser than the one that started the connection. Connect again.
- **"Token exchange needs a signed-in user"**: the Vercel route only answers signed-in users.
- **"Token exchange failed"**: read the server logs; the client id and secret are the usual cause.

## License & Ownership

All rights reserved.
The DoNotDev framework and its premium features are the exclusive property of **Ambroise Park Consulting**.

- Licensed under MIT. See LICENSE.md.

© Ambroise Park Consulting – 2025
