import { useState } from 'react';
import { useSignIn } from '@clerk/expo';
import { Link } from 'expo-router';
import { Pressable, Text } from 'react-native';
import { advanceSignIn, verifySignIn, type VerificationKind } from '@/auth/flows';
import { emailIsValid, requireSuccess } from '@/auth/errors';
import { navigateAfterAuthentication } from '@/auth/navigation';
import { useAuthAction } from '@/auth/useAuthAction';
import { AuthField, AuthMessage } from '@/components/auth/AuthField';
import { AuthFrame } from '@/components/auth/AuthFrame';
import { AuthGate } from '@/components/auth/AuthGate';
import { AuthLinks } from '@/components/auth/AuthLinks';
import { VerificationForm } from '@/components/auth/VerificationForm';
import { Button } from '@/components/ui';
import { colors } from '@/constants/theme';

export default function SignInScreen() {
  return (
    <AuthGate>
      <SignInForm />
    </AuthGate>
  );
}

function SignInForm() {
  const { signIn } = useSignIn();
  const action = useAuthAction();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [verification, setVerification] = useState<VerificationKind | null>(null);

  async function submit() {
    if (!emailIsValid(email) || !password) {
      action.setError('Escribe un correo válido y tu contraseña.');
      return;
    }
    await action.run(async () => {
      requireSuccess(await signIn.password({ emailAddress: email.trim(), password }));
      setPassword('');
      setVerification(await advanceSignIn(signIn, navigateAfterAuthentication));
    });
  }

  return (
    <AuthFrame
      title={verification ? 'Confirma que eres tú.' : 'Qué gusto verte.'}
      description={
        verification
          ? 'Una comprobación más para proteger tu cuenta.'
          : 'Inicia sesión con tu correo y contraseña.'
      }
    >
      {verification ? (
        <VerificationForm
          key={verification}
          kind={verification}
          busy={action.busy}
          onVerify={(code) =>
            action.run(async () => {
              setVerification(
                await verifySignIn(signIn, verification, code, navigateAfterAuthentication),
              );
            })
          }
          onResend={
            verification === 'email' || verification === 'sms'
              ? () =>
                  action.run(async () => {
                    if (verification === 'email') requireSuccess(await signIn.mfa.sendEmailCode());
                    else {
                      const factor = signIn.supportedSecondFactors.find(
                        (item) => item.strategy === 'phone_code',
                      );
                      if (factor) requireSuccess(await signIn.mfa.sendPhoneCode());
                    }
                  })
              : undefined
          }
          onRestart={() => {
            signIn.reset();
            setVerification(null);
            action.setError('');
          }}
          onBackup={
            verification !== 'backup' &&
            signIn.supportedSecondFactors.some((factor) => factor.strategy === 'backup_code')
              ? () => {
                  setVerification('backup');
                  action.setError('');
                }
              : undefined
          }
        />
      ) : (
        <>
          <AuthField
            label="Correo electrónico"
            placeholder="tu@correo.com"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoComplete="email"
            textContentType="emailAddress"
            maxLength={254}
            editable={!action.busy}
          />
          <AuthField
            label="Contraseña"
            password
            value={password}
            onChangeText={setPassword}
            autoComplete="current-password"
            textContentType="password"
            editable={!action.busy}
            onSubmitEditing={() => {
              void submit();
            }}
            returnKeyType="go"
          />
          <Link href="/forgot-password" asChild>
            <Pressable
              accessibilityRole="link"
              disabled={action.busy}
              style={{ alignSelf: 'flex-end', paddingVertical: 4 }}
            >
              <Text style={{ color: colors.primary, fontSize: 12, fontWeight: '600' }}>
                Olvidé mi contraseña
              </Text>
            </Pressable>
          </Link>
          <Button
            loading={action.busy}
            onPress={() => {
              void submit();
            }}
          >
            Iniciar sesión
          </Button>
        </>
      )}
      <AuthMessage>{action.error}</AuthMessage>
      <AuthLinks />
    </AuthFrame>
  );
}
