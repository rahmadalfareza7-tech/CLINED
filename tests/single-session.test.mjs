import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { EventEmitter } from 'node:events';
import { isSingleSessionRole, buildSessionKickPayload, SESSION_KICKED_MESSAGE } from '../lib/session-policy.mjs';
import { openStream, kickOtherSessions, dropUser, connectionCount } from '../lib/stream.mjs';

const readRel = p => fs.readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

function fakeReqRes() {
  const req = new EventEmitter();
  req.socket = { setKeepAlive() {}, setNoDelay() {} };
  const res = new EventEmitter();
  res.chunks = [];
  res.ended = false;
  res.writableEnded = false;
  res.destroyed = false;
  res.closed = false;
  res.writeHead = () => {};
  res.write = chunk => { res.chunks.push(String(chunk)); return true; };
  res.end = chunk => {
    if (chunk !== undefined) res.chunks.push(String(chunk));
    res.ended = true;
    res.writableEnded = true;
  };
  res.destroy = () => { res.destroyed = true; };
  return { req, res };
}

test('isSingleSessionRole enforces single-device for students/helpers and exempts admin', () => {
  assert.equal(isSingleSessionRole('student'), true);
  assert.equal(isSingleSessionRole('helper'), true);
  assert.equal(isSingleSessionRole('user'), true);
  assert.equal(isSingleSessionRole(''), true);
  assert.equal(isSingleSessionRole(null), true);
  assert.equal(isSingleSessionRole('admin'), false);
  assert.equal(isSingleSessionRole('ADMIN'), false);
  assert.equal(isSingleSessionRole(' Admin '), false);
});

test('buildSessionKickPayload produces clear Indonesian message and ISO timestamp', () => {
  const p = buildSessionKickPayload();
  assert.equal(p.reason, 'new_device_login');
  assert.equal(p.message, SESSION_KICKED_MESSAGE);
  assert.ok(!Number.isNaN(Date.parse(p.at)));

  const custom = buildSessionKickPayload('password_changed', 'Password diubah');
  assert.equal(custom.reason, 'password_changed');
  assert.equal(custom.message, 'Password diubah');
});

test('kickOtherSessions pushes session_kicked to old sessions, ends them cleanly, and keeps new session alive', () => {
  const uid = 'single-sess-user-1';
  const before = connectionCount();
  const oldDev = fakeReqRes();
  const newDev = fakeReqRes();

  try {
    openStream(oldDev.req, oldDev.res, uid, { sessionId: 'sess-old', connId: 'c-old' });
    openStream(newDev.req, newDev.res, uid, { sessionId: 'sess-new', connId: 'c-new' });
    assert.equal(connectionCount(), before + 2);

    const payload = buildSessionKickPayload('new_device_login');
    const kicked = kickOtherSessions(uid, 'sess-new', payload);
    assert.equal(kicked, 1);
    assert.equal(connectionCount(), before + 1);

    // Old device received the session_kicked SSE event and ended gracefully (not destroyed synchronously)
    assert.equal(oldDev.res.ended, true);
    assert.equal(oldDev.res.destroyed, false);
    const oldText = oldDev.res.chunks.join('');
    assert.match(oldText, /event: session_kicked/);
    assert.match(oldText, /new_device_login/);

    // New device stays open and did NOT receive session_kicked
    assert.equal(newDev.res.ended, false);
    assert.doesNotMatch(newDev.res.chunks.join(''), /session_kicked/);
  } finally {
    dropUser(uid);
  }
});

test('Single-device login wiring exists across backend auth, http, stream, and frontend handlers', () => {
  const httpSrc = readRel('lib/http.mjs');
  assert.match(httpSrc, /export async function newSession\(res, userId, \{ singleSession = false \} = \{\}\)/);
  assert.match(httpSrc, /DELETE FROM sessions WHERE user_id=\$1/);

  const authSrc = readRel('lib/auth.mjs');
  assert.match(authSrc, /isSingleSessionRole\(u\.role\)/);
  assert.match(authSrc, /newSession\(res, u\.id, \{ singleSession \}\)/);
  assert.match(authSrc, /kickOtherSessions\(u\.id, sid,/);

  const socialSrc = readRel('js/social.js');
  assert.match(socialSrc, /addEventListener\('session_kicked'/);
  assert.match(socialSrc, /CLINED_AUTH_SESSION\?\.onKicked/);
  assert.match(socialSrc, /CLINED_AUTH_SESSION\?\.verify/);

  const appSrc = readRel('js/app.js');
  assert.match(appSrc, /window\.CLINED_AUTH_SESSION=/);
  assert.match(appSrc, /function handleSessionKicked/);
  assert.match(appSrc, /async function verifyActiveSession/);

  const syncSrc = readRel('js/online-sync.js');
  assert.match(syncSrc, /err\?\.status === 401/);
  assert.match(syncSrc, /CLINED_AUTH_SESSION\?\.verify/);

  const tbSrc = readRel('js/textbooks.js');
  assert.match(tbSrc, /addEventListener\('clined:auth-logout'/);
});
