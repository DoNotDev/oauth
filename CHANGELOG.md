# @donotdev/oauth

## 0.5.3

### Breaking Changes

- **`onSuccess` of the partner buttons gets `unknown`, no longer `any`.** Migration: narrow the result before reading it.

### Patch Changes

- **Connections and tokens belong to the signed-in user:** they are removed at sign-out and account switch (the next user of the tab saw them). `@donotdev/auth` is now a peer dependency. Migration: none for an app that already has auth.

- **`MultipleOAuthProviders`** buttons say connect or disconnect (they showed only the partner id); `showLabels={false}` shows the icon alone, and `variant` is applied. `OAuthPartnerButton` takes `variant`, and its texts are translated. Migration: none.

- **`useOAuth('connectedPartners')` no longer re-renders without end.** It returned a new array on every read; the list now changes only when a partner's state does.
- **The token exchange works with the Vercel functions.** Without a callable provider, `useOAuth` called `/api/oauth/exchange` without the user's token, while the scaffolded function is `/api/oauth/exchangeToken` and requires one. It now calls that route with the signed-in user's token. An app that wrote its own `/api/oauth/exchange` route renames it to `exchangeToken`.
- **`OAuthFallback` and the fallback of `MultipleOAuthProviders` speak the user's language** (`dndev:featureFallback.*`); their texts were in English only.
- README rewritten for the API the package exports.

## 0.5.0

- No change; version aligned with the framework.

## 0.1.43

### Patch Changes

- a4c57d7: bugfixes and performance upgrades
- Updated dependencies [98d641c]
- Updated dependencies [a4c57d7]
- Updated dependencies [2b8210a]
  - @donotdev/core@0.1.43
  - @donotdev/components@0.1.44
