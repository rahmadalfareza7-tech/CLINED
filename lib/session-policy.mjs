// Pure session-policy helpers (zero external deps, directly unit-testable).

export const SESSION_KICKED_MESSAGE =
  'Akun kamu baru saja masuk di perangkat lain. Sesi di perangkat ini otomatis keluar.';

/**
 * Unlimited concurrent devices are allowed for all roles (HP + iPad + Laptop)
 * so cross-device sync & Co-Ass multi-device workflows never kick active sessions.
 * Password resets and admin deletions still explicitly revoke other sessions via kickOtherSessions.
 */
export function isSingleSessionRole(_role) {
  return false;
}

export function buildSessionKickPayload(reason = 'new_device_login', customMessage = '') {
  return {
    reason: String(reason || 'new_device_login'),
    message: String(customMessage || SESSION_KICKED_MESSAGE),
    at: new Date().toISOString()
  };
}
