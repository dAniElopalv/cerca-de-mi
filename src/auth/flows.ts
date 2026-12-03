import type { useSignIn, useSignUp } from '@clerk/expo';
import { AuthFlowError, requireSuccess } from './errors';

export type SignInAttempt = ReturnType<typeof useSignIn>['signIn'];
export type SignUpAttempt = ReturnType<typeof useSignUp>['signUp'];
export type AuthNavigation = NonNullable<
  NonNullable<Parameters<SignInAttempt['finalize']>[0]>['navigate']
>;
export type VerificationKind = 'email' | 'totp' | 'sms' | 'backup';
export const passwordMinimumLength = 15;

export async function finishAuthentication(
  attempt: Pick<SignInAttempt, 'finalize'> & { status: string | null },
  navigate: AuthNavigation,
) {
  if (attempt.status !== 'complete') throw new AuthFlowError('auth_incomplete');
  requireSuccess(await attempt.finalize({ navigate }));
}

export async function advanceSignIn(
  signIn: SignInAttempt,
  navigate: AuthNavigation,
): Promise<VerificationKind | null> {
  if (signIn.status === 'complete') {
    await finishAuthentication(signIn, navigate);
    return null;
  }
  if (signIn.status === 'needs_client_trust' || signIn.status === 'needs_second_factor') {
    const factors = signIn.supportedSecondFactors;
    if (factors.some((factor) => factor.strategy === 'totp')) return 'totp';
    if (factors.some((factor) => factor.strategy === 'email_code')) {
      requireSuccess(await signIn.mfa.sendEmailCode());
      return 'email';
    }
    const phone = factors.find((factor) => factor.strategy === 'phone_code');
    if (phone) {
      requireSuccess(await signIn.mfa.sendPhoneCode());
      return 'sms';
    }
    if (factors.some((factor) => factor.strategy === 'backup_code')) return 'backup';
  }
  throw new AuthFlowError(
    signIn.status === 'needs_new_password' ? 'password_reset_required' : 'auth_incomplete',
  );
}

export async function verifySignIn(
  signIn: SignInAttempt,
  kind: VerificationKind,
  code: string,
  navigate: AuthNavigation,
) {
  const input = { code: code.trim() };
  const result =
    kind === 'email'
      ? await signIn.mfa.verifyEmailCode(input)
      : kind === 'totp'
        ? await signIn.mfa.verifyTOTP(input)
        : kind === 'sms'
          ? await signIn.mfa.verifyPhoneCode(input)
          : await signIn.mfa.verifyBackupCode(input);
  requireSuccess(result);
  return advanceSignIn(signIn, navigate);
}
