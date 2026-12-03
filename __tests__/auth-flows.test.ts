import {
  advanceSignIn,
  finishAuthentication,
  verifySignIn,
  type AuthNavigation,
  type SignInAttempt,
} from '@/auth/flows';
import { authErrorMessage } from '@/auth/errors';

function attempt(status: string, factors: { strategy: string }[] = []) {
  const success = jest.fn().mockResolvedValue({ error: null });
  const value = {
    status,
    supportedSecondFactors: factors,
    finalize: jest.fn().mockResolvedValue({ error: null }),
    mfa: {
      sendEmailCode: success,
      sendPhoneCode: success,
      verifyEmailCode: jest.fn().mockResolvedValue({ error: null }),
      verifyPhoneCode: success,
      verifyTOTP: success,
      verifyBackupCode: success,
    },
  };
  return { value, resource: value as unknown as SignInAttempt };
}

const navigate = jest.fn() as AuthNavigation;

describe('verificación antes de activar una sesión', () => {
  it.each([
    'needs_first_factor',
    'needs_second_factor',
    'needs_client_trust',
    'needs_new_password',
  ])('no activa una sesión incompleta: %s', async (status) => {
    const { value, resource } = attempt(status);
    await expect(finishAuthentication(resource, navigate)).rejects.toMatchObject({
      code: 'auth_incomplete',
    });
    expect(value.finalize).not.toHaveBeenCalled();
  });

  it('activa una sesión completa mediante Clerk y propaga el fallo de activación', async () => {
    const { value, resource } = attempt('complete');
    await advanceSignIn(resource, navigate);
    expect(value.finalize).toHaveBeenCalledWith({ navigate });
    value.finalize.mockResolvedValueOnce({ error: { code: 'session_exists' } });
    await expect(advanceSignIn(resource, navigate)).rejects.toMatchObject({
      code: 'session_exists',
    });
  });

  it('solicita el código para un dispositivo nuevo sin activar todavía la sesión', async () => {
    const { value, resource } = attempt('needs_client_trust', [{ strategy: 'email_code' }]);
    await expect(advanceSignIn(resource, navigate)).resolves.toBe('email');
    expect(value.mfa.sendEmailCode).toHaveBeenCalledTimes(1);
    expect(value.finalize).not.toHaveBeenCalled();
  });

  it('no trata un fallo al enviar el código como una verificación preparada', async () => {
    const { value, resource } = attempt('needs_client_trust', [{ strategy: 'email_code' }]);
    value.mfa.sendEmailCode.mockResolvedValueOnce({ error: { code: 'too_many_requests' } });
    await expect(advanceSignIn(resource, navigate)).rejects.toMatchObject({
      code: 'too_many_requests',
    });
    expect(value.finalize).not.toHaveBeenCalled();
  });

  it('un código incorrecto no activa la sesión ni envía otro código', async () => {
    const { value, resource } = attempt('needs_client_trust', [{ strategy: 'email_code' }]);
    value.mfa.verifyEmailCode.mockResolvedValueOnce({ error: { code: 'form_code_incorrect' } });
    await expect(verifySignIn(resource, 'email', '000000', navigate)).rejects.toMatchObject({
      code: 'form_code_incorrect',
    });
    expect(value.finalize).not.toHaveBeenCalled();
    expect(value.mfa.sendEmailCode).not.toHaveBeenCalled();
  });

  it('activa la sesión solo después de que Clerk confirme el código', async () => {
    const { value, resource } = attempt('needs_client_trust');
    value.mfa.verifyEmailCode.mockImplementationOnce(async () => {
      value.status = 'complete';
      return { error: null };
    });
    await verifySignIn(resource, 'email', ' 424242 ', navigate);
    expect(value.mfa.verifyEmailCode).toHaveBeenCalledWith({ code: '424242' });
    expect(value.finalize).toHaveBeenCalledTimes(1);
  });

  it('mantiene la autenticación adicional sin intentar omitirla', async () => {
    const { value, resource } = attempt('needs_second_factor', [
      { strategy: 'totp' },
      { strategy: 'backup_code' },
    ]);
    await expect(advanceSignIn(resource, navigate)).resolves.toBe('totp');
    expect(value.finalize).not.toHaveBeenCalled();
  });

  it('remite a recuperación si Clerk exige cambiar la contraseña', async () => {
    const { value, resource } = attempt('needs_new_password');
    await expect(advanceSignIn(resource, navigate)).rejects.toMatchObject({
      code: 'password_reset_required',
    });
    expect(value.finalize).not.toHaveBeenCalled();
  });
});

describe('errores de acceso sin exponer datos del proveedor', () => {
  it('usa el mismo aviso para correo desconocido y contraseña incorrecta', () => {
    expect(authErrorMessage({ errors: [{ code: 'form_identifier_not_found' }] })).toBe(
      authErrorMessage({ errors: [{ code: 'form_password_incorrect' }] }),
    );
  });
  it('no muestra mensajes, correos ni tokens devueltos en errores desconocidos', () => {
    for (const code of ['unknown', '__proto__', 'constructor', 'toString']) {
      const result = authErrorMessage({
        errors: [{ code, message: 'private@example.com', longMessage: 'sensitive-token' }],
      });
      expect(typeof result).toBe('string');
      expect(result).not.toContain('private@example.com');
      expect(result).not.toContain('sensitive-token');
      expect(result).toContain('Inténtalo de nuevo');
    }
  });
});
