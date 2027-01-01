/**
 * @fileoverview OAuth Partner Button - OAuth button with partner icon
 * @description OAuth button that renders the partner icon (like AuthPartnerButton)
 * and uses useOAuth() for connect/disconnect.
 *
 * @version 0.1.0
 * @since 0.0.1
 * @author AMBROISE PARK Consulting
 */

import { useMemo } from 'react';
import type { ButtonHTMLAttributes, CSSProperties } from 'react';

import {
  Button,
  BUTTON_VARIANT,
  DISPLAY,
  Spinner,
  PROVIDER_ICONS,
  DefaultProviderIcon,
  type ButtonVariant,
} from '@donotdev/components';
import { OAUTH_PARTNERS, useTranslation } from '@donotdev/core';
import type { OAuthPartnerId, OAuthPurpose } from '@donotdev/core';

import { useOAuthPartner, useOAuthStore } from '../oauthStore';
import { useOAuth } from '../useOAuth';

/** Props for the OAuthPartnerButton component. */
export interface OAuthPartnerButtonProps {
  partnerId: OAuthPartnerId;
  purpose?: OAuthPurpose;
  onSuccess?: (result: unknown) => void;
  onOAuthError?: (error: Error) => void;
  className?: string;
  children?: React.ReactNode;
  disabled?: boolean;
  display?: (typeof DISPLAY)[keyof typeof DISPLAY];
  style?: CSSProperties;
  /** Button variant (the partner's brand colors apply on top). Default: outline */
  variant?: ButtonVariant;
}

/**
 * OAuth Partner Button with provider icon
 *
 * Renders the partner's branded icon and uses the Button component
 * for consistent styling with AuthPartnerButton.
 *
 * @version 0.1.0
 * @since 0.0.1
 * @author AMBROISE PARK Consulting
 */
export function OAuthPartnerButton({
  partnerId,
  purpose = 'api-access',
  onSuccess,
  onOAuthError,
  className = '',
  children,
  disabled = false,
  display = DISPLAY.AUTO,
  style,
  variant = BUTTON_VARIANT.OUTLINE,
  ...props
}: OAuthPartnerButtonProps &
  Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'onError' | 'onSuccess'>) {
  const isConnectedToPartner = useOAuthStore(
    (state) => state.partners[partnerId]?.isConnected ?? false
  );
  const connect = useOAuth('connect');
  const disconnect = useOAuth('disconnect');
  const partnerState = useOAuthPartner(partnerId);
  const loading = partnerState?.isConnecting ?? false;

  const partnerConfig = OAUTH_PARTNERS[partnerId];

  const ProviderIcon = useMemo(
    () =>
      PROVIDER_ICONS[partnerId as keyof typeof PROVIDER_ICONS] ||
      DefaultProviderIcon,
    [partnerId]
  );

  const handleClick = async () => {
    try {
      if (isConnectedToPartner) {
        await disconnect(partnerId);
      } else {
        await connect(partnerId, { purpose });
      }
    } catch (error) {
      onOAuthError?.(error as Error);
    }
  };

  const partnerName = partnerConfig?.name || partnerId;

  const { t } = useTranslation('oauth');
  const action = t(
    loading
      ? 'button.connecting'
      : isConnectedToPartner
        ? 'button.disconnect'
        : 'button.connect',
    { partner: partnerName }
  );

  const buttonStyle = partnerConfig?.button
    ? ({
        backgroundColor: partnerConfig.button.backgroundColor,
        color: partnerConfig.button.textColor,
        borderColor: partnerConfig.button.borderColor,
        '--partner-hover-bg': partnerConfig.button.hoverBackgroundColor,
      } as CSSProperties & { '--partner-hover-bg': string })
    : undefined;

  const mergedStyle = style ? { ...buttonStyle, ...style } : buttonStyle;

  return (
    <Button
      {...props}
      variant={variant}
      onClick={handleClick}
      disabled={disabled || loading}
      aria-busy={loading}
      display={display}
      aria-label={action}
      tooltip={partnerState?.error || undefined}
      style={mergedStyle}
      className={className}
      icon={loading ? <Spinner aria-label="Loading" /> : ProviderIcon}
    >
      {display !== DISPLAY.COMPACT && (children || action)}
    </Button>
  );
}
