import { useState } from 'react';
import { useSignIn } from '@clerk/expo';
import { Link } from 'expo-router';
import { Pressable, Text } from 'react-native';
import { AuthFlowError, emailIsValid, requireSuccess } from '@/auth/errors';
import {
  advanceSignIn,
  passwordMinimumLength,
  verifySignIn,
  type VerificationKind,
} from '@/auth/flows';
import { navigateAfterAuthentication } from '@/auth/navigation';
import { useAuthAction } from '@/auth/useAuthAction';
import { AuthField, AuthMessage } from '@/components/auth/AuthField';
import { AuthFrame } from '@/components/auth/AuthFrame';
import { AuthGate } from '@/components/auth/AuthGate';
import { VerificationForm } from '@/components/auth/VerificationForm';
import { Button } from '@/components/ui';
import { colors } from '@/constants/theme';

export default function ForgotPasswordScreen() {
  return (
    <AuthGate>
      <ForgotPasswordForm />
    </AuthGate>
  );
}

function ForgotPasswordForm() {
  const { signIn } = useSignIn();
  const action = useAuthAction();
  const [step, setStep] = useState<'email' | 'code' | 'password'>('email');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [verification, setVerification] = useState<VerificationKind | null>(null);

  async function send() {
    if (!emailIsValid(email)) {
      action.setError('Escribe un correo electrónico válido.');
      return;
    }
    await action.run(async () => {
      requireSuccess(await signIn.create({ identifier: email.trim() }));
      requireSuccess(await signIn.resetPasswordEmailCode.sendCode());
      setStep('code');
    });
  }

  async function save() {
    if (password.length < passwordMinimumLength) {
      action.setError(`Usa al menos ${passwordMinimumLength} caracteres para tu contraseña.`);
      return;
    }
    if (password !== confirmation) {
      action.setError('Las contraseñas no coinciden.');
      return;
    }
    await action.run(async () => {
      requireSuccess(
        await signIn.resetPasswordEmailCode.submitPassword({
          password,
          signOutOfOtherSessions: true,
        }),
      );
      setPassword('');
      setConfirmation('');
      setVerification(await advanceSignIn(signIn, navigateAfterAuthentication));
    });
  }

  function restart() {
    signIn.reset();
    setStep('email');
    setVerification(null);
    action.setError('');
  }

  return (
    <AuthFrame
      title={
        verification
          ? 'Confirma que eres tú.'
          : step === 'password'
            ? 'Una contraseña nueva.'
            : 'Recupera tu acceso.'
      }
      description={
        step === 'email'
          ? 'Te enviaremos un código para que puedas cambiar tu contraseña.'
          : step === 'password'
            ? 'Elige una contraseña diferente. Se cerrarán las otras sesiones de tu cuenta.'
            : 'Escribe el código de verificación para continuar.'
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
            verification === 'email'
              ? () =>
                  action.run(async () => {
                    requireSuccess(await signIn.mfa.sendEmailCode());
                  })
              : undefined
          }
          onBackup={
            verification !== 'backup' &&
            signIn.supportedSecondFactors.some((factor) => factor.strategy === 'backup_code')
              ? () => setVerification('backup')
              : undefined
          }
          onRestart={restart}
        />
      ) : step === 'email' ? (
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
            onSubmitEditing={() => {
              void send();
            }}
            returnKeyType="go"
          />
          <Button
            loading={action.busy}
            onPress={() => {
              void send();
            }}
          >
            Enviar código
          </Button>
        </>
      ) : step === 'code' ? (
        <VerificationForm
          busy={action.busy}
          onVerify={(code) =>
            action.run(async () => {
              requireSuccess(await signIn.resetPasswordEmailCode.verifyCode({ code }));
              if (signIn.status === 'needs_new_password') setStep('password');
              else throw new AuthFlowError('auth_incomplete');
            })
          }
          onResend={() =>
            action.run(async () => {
              requireSuccess(await signIn.resetPasswordEmailCode.sendCode());
            })
          }
          onRestart={restart}
        />
      ) : (
        <>
          <AuthField
            label="Nueva contraseña"
            password
            value={password}
            onChangeText={setPassword}
            autoComplete="new-password"
            textContentType="newPassword"
            editable={!action.busy}
          />
          <Text style={{ color: colors.muted, fontSize: 12 }}>
            Al menos {passwordMinimumLength} caracteres.
          </Text>
          <AuthField
            label="Confirmar nueva contraseña"
            password
            value={confirmation}
            onChangeText={setConfirmation}
            autoComplete="new-password"
            textContentType="newPassword"
            editable={!action.busy}
            onSubmitEditing={() => {
              void save();
            }}
            returnKeyType="go"
          />
          <Button
            loading={action.busy}
            onPress={() => {
              void save();
            }}
          >
            Guardar contraseña y continuar
          </Button>
        </>
      )}
      <AuthMessage>{action.error}</AuthMessage>
      <Link href="/sign-in" asChild>
        <Pressable accessibilityRole="link" style={{ alignSelf: 'center', paddingVertical: 8 }}>
          <Text style={{ color: colors.primary, fontSize: 13, fontWeight: '600' }}>
            Volver al inicio de sesión
          </Text>
        </Pressable>
      </Link>
    </AuthFrame>
  );
}
