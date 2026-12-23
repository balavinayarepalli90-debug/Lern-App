import { describe, expect, it } from 'vitest';
import { mapFirebaseAuthError, validateAuthForm } from '@/services/authErrors';

describe('Auth validation and calm DE/EN Firebase error mapping', () => {
  it('validates empty email, malformed email, empty password, weak password, and mismatch', () => {
    expect(validateAuthForm({ mode: 'signin', email: '', password: '', isDe: false }).fieldErrors.email).toBeTruthy();
    expect(validateAuthForm({ mode: 'signin', email: '', password: '', isDe: true }).fieldErrors.password).toBeTruthy();
    expect(validateAuthForm({ mode: 'signin', email: 'not-an-email', password: 'abc', isDe: false }).fieldErrors.email).toBeTruthy();
    expect(validateAuthForm({ mode: 'signup', email: 'a@b.de', password: 'short', confirmPassword: 'short', isDe: false }).fieldErrors.password).toBeTruthy();
    expect(validateAuthForm({ mode: 'signup', email: 'a@b.de', password: 'lettersonly', confirmPassword: 'lettersonly', isDe: true }).fieldErrors.password).toBeTruthy();
    expect(validateAuthForm({ mode: 'signup', email: 'a@b.de', password: 'Password1', confirmPassword: 'Password2', isDe: false }).fieldErrors.confirmPassword).toBeTruthy();
    expect(validateAuthForm({ mode: 'signup', email: 'a@b.de', password: 'Password1', confirmPassword: 'Password1', isDe: true }).valid).toBe(true);
  });

  it('never leaks raw Firebase SDK strings for any error code in EN or DE', () => {
    const codes = [
      'auth/wrong-password',
      'auth/invalid-credential',
      'auth/user-not-found',
      'auth/email-already-in-use',
      'auth/weak-password',
      'auth/invalid-email',
      'auth/too-many-requests',
      'auth/popup-blocked',
      'auth/popup-closed-by-user',
      'auth/unauthorized-domain',
      'auth/operation-not-allowed',
      'auth/network-request-failed',
      'auth/unknown',
    ];

    for (const code of codes) {
      for (const isDe of [false, true]) {
        const mapped = mapFirebaseAuthError({ code, message: `Firebase: Error (${code}).` }, isDe);
        expect(mapped.message.length).toBeGreaterThan(12);
        expect(mapped.message).not.toContain('Firebase:');
        expect(mapped.message).not.toContain('auth/');
      }
    }

    expect(mapFirebaseAuthError({ code: 'auth/popup-blocked' }, false).needsBrowserFallback).toBe(true);
    expect(mapFirebaseAuthError({ code: 'auth/operation-not-allowed' }, true).message).toContain('E-Mail');
  });
});
