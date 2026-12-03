import { useState } from 'react';
import { useSignUp } from '@clerk/expo';
import { Link } from 'expo-router';
import { Check } from 'lucide-react-native';
import { Pressable, Text, View } from 'react-native';
import { AuthFlowError, emailIsValid, requireSuccess } from '@/auth/errors';
import { finishAuthentication, passwordMinimumLength } from '@/auth/flows';
import { navigateAfterAuthentication } from '@/auth/navigation';
import { useAuthAction } from '@/auth/useAuthAction';
import { AuthField, AuthMessage } from '@/components/auth/AuthField';
import { AuthFrame } from '@/components/auth/AuthFrame';
import { AuthGate } from '@/components/auth/AuthGate';
import { AuthLinks } from '@/components/auth/AuthLinks';
import { VerificationForm } from '@/components/auth/VerificationForm';
import { Button } from '@/components/ui';
import { colors } from '@/constants/theme';

export default function SignUpScreen() {
  return (
    <AuthGate>
      <SignUpForm />
    </AuthGate>
  );
}

function SignUpForm() {
  const { signUp } = useSignUp();
  const action = useAuthAction();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [accepted, setAccepted] = useState(false);
  const [verifying, setVerifying] = useState(false);

  async function submit() {
    if (!emailIsValid(email)) {
      action.setError('Escribe un correo electrónico válido.');
      return;
    }
    if (password.length < passwordMinimumLength) {
      action.setError(`Usa al menos ${passwordMinimumLength} caracteres para tu contraseña.`);
      return;
    }
    if (password !== confirmation) {
      action.setError('Las contraseñas no coinciden.');
      return;
    }
    if (!accepted) {
      action.setError('Lee y acepta las condiciones de uso para continuar.');
      return;
    }
    await action.run(async () => {
      requireSuccess(
        await signUp.password({
          emailAddress: email.trim(),
          password,
          legalAccepted: accepted,
          locale: 'es-MX',
        }),
      );
      setPassword('');
      setConfirmation('');
      if (signUp.status === 'complete') {
        await finishAuthentication(signUp, navigateAfterAuthentication);
      } else if (signUp.unverifiedFields.includes('email_address')) {
        setVerifying(true);
        requireSuccess(await signUp.verifications.sendEmailCode());
      } else throw new AuthFlowError('auth_incomplete');
    });
  }

  return (
    <AuthFrame
      title={verifying ? 'Confirma tu correo.' : 'Hazte un lugar.'}
      description={
        verifying
          ? 'Te enviamos un código para verificar tu correo electrónico.'
          : 'Crea tu cuenta para empezar a formar parte de Cerca de Mí.'
      }
    >
      {verifying ? (
        <VerificationForm
          busy={action.busy}
          onVerify={(code) =>
            action.run(async () => {
              requireSuccess(await signUp.verifications.verifyEmailCode({ code }));
              await finishAuthentication(signUp, navigateAfterAuthentication);
            })
          }
          onResend={() =>
            action.run(async () => {
              requireSuccess(await signUp.verifications.sendEmailCode());
            })
          }
          onRestart={() => {
            signUp.reset();
            setVerifying(false);
            action.setError('');
          }}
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
            autoComplete="new-password"
            textContentType="newPassword"
            editable={!action.busy}
          />
          <Text style={{ color: colors.muted, fontSize: 12, lineHeight: 20 }}>
            Usa al menos {passwordMinimumLength} caracteres. Una frase larga y única es una buena
            opción.
          </Text>
          <AuthField
            label="Confirmar contraseña"
            password
            value={confirmation}
            onChangeText={setConfirmation}
            autoComplete="new-password"
            textContentType="newPassword"
            editable={!action.busy}
            onSubmitEditing={() => {
              void submit();
            }}
            returnKeyType="go"
          />
          <Pressable
            accessibilityRole="checkbox"
            accessibilityState={{ checked: accepted, disabled: action.busy }}
            disabled={action.busy}
            onPress={() => setAccepted(!accepted)}
            style={{ flexDirection: 'row', gap: 10, alignItems: 'center', minHeight: 44 }}
          >
            <View
              style={{
                width: 23,
                height: 23,
                borderRadius: 6,
                borderWidth: 1,
                borderColor: accepted ? colors.primary : colors.muted,
                backgroundColor: accepted ? colors.primary : colors.surface,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {accepted ? <Check size={16} color="#fff" /> : null}
            </View>
            <Text style={{ flex: 1, fontSize: 12, color: colors.ink, lineHeight: 20 }}>
              He leído la privacidad y acepto las condiciones de uso.
            </Text>
          </Pressable>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 16 }}>
            <Link href="/legal/privacy" asChild>
              <Pressable accessibilityRole="link">
                <Text style={{ color: colors.primary, fontSize: 12 }}>Leer privacidad</Text>
              </Pressable>
            </Link>
            <Link href="/legal/terms" asChild>
              <Pressable accessibilityRole="link">
                <Text style={{ color: colors.primary, fontSize: 12 }}>Leer condiciones</Text>
              </Pressable>
            </Link>
          </View>
          <Button
            loading={action.busy}
            disabled={!accepted}
            onPress={() => {
              void submit();
            }}
          >
            Crear mi cuenta
          </Button>
          <View nativeID="clerk-captcha" />
        </>
      )}
      <AuthMessage>{action.error}</AuthMessage>
      <AuthLinks register />
    </AuthFrame>
  );
}
