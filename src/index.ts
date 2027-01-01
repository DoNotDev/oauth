/**
 * @fileoverview OAuth package
 * @description OAuth integration package for DoNotDev framework. Provides OAuth hooks, stores, components, and utilities for third-party authentication providers.
 * @version 0.1.0
 * @since 0.0.1
 * @author AMBROISE PARK Consulting
 */

export { useOAuth } from './useOAuth';

export {
  MultipleOAuthProviders,
  OAuthConnectionModal,
  OAuthFallback,
  OAuthPartnerButton,
} from './components';

export type {
  MultipleOAuthProvidersProps,
  OAuthConnectionModalProps,
  OAuthFallbackProps,
  OAuthPartnerButtonProps,
} from './components';
