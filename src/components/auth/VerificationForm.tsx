import { useEffect, useState } from 'react';
import { Text } from 'react-native';
import { colors } from '@/constants/theme';
import { Button } from '@/components/ui';
import { AuthField } from './AuthField';
import { codeIsValid } from '@/auth/errors';
import type { VerificationKind } from '@/auth/flows';

export function VerificationForm({
  kind = 'email',
  busy,
  onVerify,
  onResend,
  onRestart,
  onBackup,
}: {
  kind?: VerificationKind;
  busy: boolean;
  onVerify: (code: string) => Promise<void>;
  onResend?: () => Promise<void>;
  onRestart: () => void;
  onBackup?: () => void;
}) {
  const [code, setCode] = useState('');
  const [remaining, setRemaining] = useState(kind === 'email' || kind === 'sms' ? 30 : 0);
  useEffect(() => {
    if (!remaining) return;
    const timer = setTimeout(() => setRemaining((value) => value - 1), 1000);
    return () => clearTimeout(timer);
  }, [remaining]);
  return (
    <>
      <Text style={{ color: colors.muted, fontSize: 13, lineHeight: 22 }}>
        {kind === 'backup'
          ? 'Escribe uno de tus códigos de recuperación.'
          : kind === 'totp'
            ? 'Escribe el código de tu aplicación de autenticación.'
            : kind === 'sms'
              ? 'Revisa los mensajes de tu teléfono y escribe el código.'
              : 'Revisa tu correo, incluida la carpeta de spam, y escribe el código de 6 dígitos.'}
      </Text>
      <AuthField
        label={kind === 'backup' ? 'Código de recuperación' : 'Código de verificación'}
        value={code}
        onChangeText={(value) =>
          setCode(kind === 'backup' ? value : value.replace(/\D/g, '').slice(0, 6))
        }
        keyboardType={kind === 'backup' ? 'default' : 'number-pad'}
        autoComplete={kind === 'backup' ? 'off' : 'one-time-code'}
        textContentType="oneTimeCode"
        maxLength={kind === 'backup' ? 64 : 6}
        editable={!busy}
        onSubmitEditing={() => {
          if (!busy && (kind === 'backup' ? code.trim() : codeIsValid(code))) void onVerify(code);
        }}
        returnKeyType="done"
      />
      <Button
        loading={busy}
        disabled={kind === 'backup' ? !code.trim() : !codeIsValid(code)}
        onPress={() => {
          void onVerify(code);
        }}
      >
        Verificar y continuar
      </Button>
      {onResend ? (
        <Button
          secondary
          disabled={busy || remaining > 0}
          onPress={() => {
            setRemaining(30);
            void onResend();
          }}
        >
          {remaining ? `Reenviar código en ${remaining} s` : 'Reenviar código'}
        </Button>
      ) : null}
      {onBackup ? (
        <Button secondary disabled={busy} onPress={onBackup}>
          Usar un código de recuperación
        </Button>
      ) : null}
      <Button secondary disabled={busy} onPress={onRestart}>
        Volver a empezar
      </Button>
    </>
  );
}
