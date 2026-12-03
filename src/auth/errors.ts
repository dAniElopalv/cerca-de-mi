const messages: Record<string, string> = {
  form_identifier_not_found: 'Revisa el correo y la contraseña e inténtalo de nuevo.',
  form_password_incorrect: 'Revisa el correo y la contraseña e inténtalo de nuevo.',
  form_code_incorrect: 'El código no es correcto. Revísalo e inténtalo de nuevo.',
  verification_expired: 'El código venció. Solicita uno nuevo.',
  form_password_pwned: 'Esta contraseña apareció en una filtración. Elige una diferente.',
  form_password_length_too_short: 'Usa una contraseña más larga.',
  form_password_validation_failed: 'Elige una contraseña más segura y vuelve a intentarlo.',
  form_identifier_exists:
    'No pudimos crear la cuenta con esos datos. Intenta iniciar sesión o recuperar tu contraseña.',
  form_param_format_invalid: 'Revisa que los datos tengan el formato correcto.',
  form_param_nil: 'Completa los campos para continuar.',
  too_many_requests: 'Hubo demasiados intentos. Espera un momento antes de volver a intentar.',
  session_exists: 'Ya hay una sesión activa. Regresa a tu perfil para continuar.',
  captcha_invalid: 'No se pudo completar la comprobación de seguridad. Inténtalo de nuevo.',
  captcha_missing_token: 'Completa la comprobación de seguridad para continuar.',
  network_error: 'No pudimos conectar. Comprueba tu conexión e inténtalo de nuevo.',
  auth_incomplete:
    'Falta una comprobación para completar el acceso. Vuelve a intentarlo o utiliza la recuperación de contraseña.',
  password_reset_required:
    'Necesitas actualizar tu contraseña. Usa «Olvidé mi contraseña» para continuar.',
  session_task_pending:
    'Tu cuenta necesita completar una configuración adicional antes de entrar. Contacta con soporte.',
};

export class AuthFlowError extends Error {
  constructor(public readonly code: string) {
    super(code);
    this.name = 'AuthFlowError';
  }
}

// No mostrar respuestas sin filtrar del proveedor: pueden incluir identificadores personales.
export function authErrorMessage(
  error: unknown,
  fallback = 'No pudimos completar la solicitud. Inténtalo de nuevo.',
) {
  if (typeof error !== 'object' || error === null) return fallback;
  const value = error as { code?: unknown; errors?: { code?: unknown }[]; status?: number };
  if (value.status === 429) return messages.too_many_requests!;
  const code = value.errors?.[0]?.code ?? value.code;
  const message = typeof code === 'string' ? messages[code] : undefined;
  return typeof message === 'string' ? message : fallback;
}

export function requireSuccess(result: { error: unknown }) {
  if (result.error) throw result.error;
}

export function emailIsValid(email: string) {
  return email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export function codeIsValid(code: string) {
  return /^\d{6}$/.test(code.trim());
}
