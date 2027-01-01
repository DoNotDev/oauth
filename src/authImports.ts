/**
 * @fileoverview Import hub for @donotdev/auth
 * @description Named imports only, re-exported: an app without auth gets the bundler's
 * stand-in, where both are `undefined` (`OPTIONAL_STAND_INS['@donotdev/auth']`).
 *
 * @version 0.1.0
 * @since 0.5.3
 * @author AMBROISE PARK Consulting
 */
import { getAuthState, subscribeToAuth } from '@donotdev/auth';

export { getAuthState, subscribeToAuth };
