/**
 * @fileoverview OAuth Store - Simple Zustand store
 * @description Single source of truth for OAuth state.
 * Uses unified FeatureStatus enum for lifecycle management.
 *
 * **Architecture:**
 * - Pure Zustand store (no events)
 * - Direct updates from OAuth operations
 * - Persists OAuth connections, for the signed-in user only: removed at sign-out and
 *   account switch
 * - Partner credential management
 *
 * @version 0.1.0
 * @since 0.0.1
 * @author AMBROISE PARK Consulting
 */

import { createJSONStorage } from 'zustand/middleware';

import { createDoNotDevStore, FEATURE_STATUS, isClient } from '@donotdev/core';
import type {
  FeatureStatus,
  OAuthCredentials,
  OAuthPartnerId,
  OAuthPurpose,
} from '@donotdev/core';

import { getAuthState, subscribeToAuth } from './authImports';

/**
 * OAuth connection state for a single partner
 */
interface OAuthPartnerState {
  isConnected: boolean;
  isConnecting: boolean;
  credentials: OAuthCredentials | null;
  error: string | null;
  lastConnected?: string;
  purpose?: OAuthPurpose;
}

/**
 * OAuth store state interface
 */
interface OAuthState {
  status: FeatureStatus;

  /** @deprecated Use `status`. */
  loading: boolean;
  error: string | null;

  partners: Record<OAuthPartnerId, OAuthPartnerState>;
  /** The signed-in user the connections belong to; null when made signed out */
  ownerId: string | null;

  /** Records who is signed in; another user's connections are removed */
  bindUser: (userId: string | null) => void;
  setStatus: (status: FeatureStatus) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  setPartnerConnecting: (
    partnerId: OAuthPartnerId,
    connecting: boolean
  ) => void;
  setPartnerConnected: (
    partnerId: OAuthPartnerId,
    credentials: OAuthCredentials,
    purpose: OAuthPurpose
  ) => void;
  setPartnerDisconnected: (partnerId: OAuthPartnerId) => void;
  setPartnerError: (partnerId: OAuthPartnerId, error: string | null) => void;

  isConnected: (partnerId: OAuthPartnerId) => boolean;
  getCredentials: (partnerId: OAuthPartnerId) => OAuthCredentials | null;
  getConnectedPartners: () => OAuthPartnerId[];
  getPartnerState: (partnerId: OAuthPartnerId) => OAuthPartnerState | null;
}

/**
 * OAuth Store - Simple Zustand store for OAuth state
 *
 * @version 0.1.0
 * @since 0.0.1
 * @author AMBROISE PARK Consulting
 */
export const useOAuthStore = createDoNotDevStore<OAuthState>({
  name: 'oauth-store',

  createStore: (set, get) => ({
    status: FEATURE_STATUS.READY,
    loading: false,
    error: null,
    partners: {} as Record<OAuthPartnerId, OAuthPartnerState>,
    ownerId: null,

    bindUser: (userId: string | null) => {
      const { ownerId } = get();
      if (userId === ownerId) return;
      set(
        ownerId === null
          ? { ownerId: userId }
          : {
              ownerId: userId,
              partners: {} as Record<OAuthPartnerId, OAuthPartnerState>,
            }
      );
    },

    setStatus: (status: FeatureStatus) => set({ status }),

    setLoading: (loading: boolean) => set({ loading }),

    setError: (error: string | null) => set({ error }),

    setPartnerConnecting: (partnerId: OAuthPartnerId, connecting: boolean) =>
      set((state) => {
        const existing = state.partners[partnerId];
        return {
          partners: {
            ...state.partners,
            [partnerId]: {
              ...existing,
              isConnected: existing?.isConnected ?? false,
              credentials: existing?.credentials ?? null,
              isConnecting: connecting,
              error: connecting ? null : (existing?.error ?? null),
            },
          },
        };
      }),

    setPartnerConnected: (
      partnerId: OAuthPartnerId,
      credentials: OAuthCredentials,
      purpose: OAuthPurpose
    ) =>
      set((state) => ({
        partners: {
          ...state.partners,
          [partnerId]: {
            isConnected: true,
            isConnecting: false,
            credentials,
            error: null,
            lastConnected: new Date().toISOString(),
            purpose,
          },
        },
      })),

    setPartnerDisconnected: (partnerId: OAuthPartnerId) =>
      set((state) => ({
        partners: {
          ...state.partners,
          [partnerId]: {
            isConnected: false,
            isConnecting: false,
            credentials: null,
            error: null,
            lastConnected: state.partners[partnerId]?.lastConnected,
          },
        },
      })),

    setPartnerError: (partnerId: OAuthPartnerId, error: string | null) =>
      set((state) => {
        const existing = state.partners[partnerId];
        return {
          partners: {
            ...state.partners,
            [partnerId]: {
              ...existing,
              isConnected: existing?.isConnected ?? false,
              credentials: existing?.credentials ?? null,
              isConnecting: false,
              error,
            },
          },
        };
      }),

    isConnected: (partnerId: OAuthPartnerId) => {
      const state = get();
      return state.partners[partnerId]?.isConnected || false;
    },

    getCredentials: (partnerId: OAuthPartnerId) => {
      const state = get();
      return state.partners[partnerId]?.credentials || null;
    },

    getConnectedPartners: () => {
      const state = get();
      return Object.entries(state.partners)
        .filter(([_, partner]) => partner.isConnected)
        .map(([partnerId]) => partnerId as OAuthPartnerId);
    },

    getPartnerState: (partnerId: OAuthPartnerId) => {
      const state = get();
      return state.partners[partnerId] || null;
    },
  }),

  persistOptions: {
    name: 'dndev-oauth-store',
    storage: createJSONStorage(() => sessionStorage),
    partialize: (state) => ({
      partners: state.partners,
      ownerId: state.ownerId,
    }),
  },
});

// why: undefined when the app does not install @donotdev/auth (bundler stand-in): no session to follow.
if (isClient() && typeof getAuthState === 'function') {
  const bind = ({ status, userId }: ReturnType<typeof getAuthState>) => {
    if (status === FEATURE_STATUS.READY) {
      useOAuthStore.getState().bindUser(userId);
    }
  };
  bind(getAuthState());
  subscribeToAuth(bind);
}

/**
 * @version 0.1.0
 * @since 0.0.1
 * @author AMBROISE PARK Consulting
 */
export const useOAuthPartner = (partnerId: OAuthPartnerId) =>
  useOAuthStore((state) => state.partners[partnerId] || null);

/**
 * @version 0.1.0
 * @since 0.0.1
 * @author AMBROISE PARK Consulting
 */
export const useOAuthConnected = (partnerId: OAuthPartnerId) =>
  useOAuthStore((state) => state.partners[partnerId]?.isConnected || false);

/**
 * @version 0.1.0
 * @since 0.0.1
 * @author AMBROISE PARK Consulting
 */
export const useOAuthCredentials = (partnerId: OAuthPartnerId) =>
  useOAuthStore((state) => state.partners[partnerId]?.credentials || null);
