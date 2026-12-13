// Pure session-policy helpers (zero external deps, directly unit-testable).

export const SESSION_KICKED_MESSAGE =
  'Akun kamu baru saja masuk di perangkat lain. Sesi di perangkat ini otomatis keluar.';

/**
 * Only non-admin accounts are limited to a single active device session.
 * Admin accounts remain free to stay signed in on phone + laptop concurrently.
 */
export function isSingleSessionRole(role) {
  return String(role || '').trim().toLowerCase() !== 'admin';
}

export function buildSessionKickPayload(reason = 'new_device_login', customMessage = '') {
  return {
    reason: String(reason || 'new_device_login'),
    message: String(customMessage || SESSION_KICKED_MESSAGE),
    at: new Date().toISOString()
  };
}
