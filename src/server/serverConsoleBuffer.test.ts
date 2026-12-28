import test from 'node:test';
import assert from 'node:assert/strict';
import {
  inferConsoleTagFromMessage,
  isHiddenBotConsoleMessage,
  redactConsoleSecrets,
  ServerConsoleRingBuffer,
} from './serverConsoleBuffer';

test('redactConsoleSecrets masks API keys, Bearer tokens, JWTs, DB URLs, and passwords', () => {
  const sample =
    'Auth failed Bearer eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjM0NTY3OCJ9.abcdefgh12345678 key=AIzaSyAbCdEfGhIjKlMnOpQrStUvWxYz123456 password=supersecret db=postgresql://user:pass@127.0.0.1:5432/app';
  const clean = redactConsoleSecrets(sample);

  assert.equal(clean.includes('AIzaSyAbCdEfGhIjKlMnOpQrStUvWxYz123456'), false);
  assert.equal(clean.includes('supersecret'), false);
  assert.equal(clean.includes('user:pass@127.0.0.1'), false);
  assert.equal(clean.includes('eyJhbGciOiJIUzI1NiJ9'), false);
  assert.ok(clean.includes('***REDACTED***'));
});

test('ServerConsoleRingBuffer filters out all bot chat, WorldPresence, Gemini, and QA bot logs', () => {
  const buf = new ServerConsoleRingBuffer(50);
  assert.equal(
    buf.push('SERVER', 'WorldPresence grounding guard blocked "ข้าวเหนียวหมูปิ้ง": non_high_court', 'warn'),
    null
  );
  assert.equal(buf.push('SERVER', 'WorldPresence Gemini (gemini-2.5-flash) skipped: timeout', 'warn'), null);
  assert.equal(buf.push('SERVER', '[BotQA] Completed 18-month playtest', 'info'), null);
  assert.equal(buf.push('SERVER', 'ระบบบอทแชทกำลังส่งข้อความ', 'info'), null);
  assert.equal(isHiddenBotConsoleMessage('WorldPresence grounding guard blocked'), true);

  // Regular server/WS/DB messages ARE kept
  const kept = buf.push('WS', 'เชื่อมต่อ WebSocket ใหม่สำเร็จ (ออนไลน์รวม 12 คน)', 'event');
  assert.ok(kept !== null);
  assert.equal(buf.getSize(), 1);
});

test('ServerConsoleRingBuffer enforces bounded size and incremental sinceSeq queries', () => {
  const buf = new ServerConsoleRingBuffer(50);
  for (let i = 1; i <= 75; i++) {
    buf.push('SERVER', `line ${i}`, i % 10 === 0 ? 'warn' : 'info');
  }

  assert.equal(buf.getSize(), 50);
  const full = buf.query({ limit: 100 });
  assert.equal(full.latestSeq, 75);
  assert.equal(full.entries.length, 50);
  assert.equal(full.entries[0].seq, 26);

  const delta = buf.query({ sinceSeq: 70 });
  assert.deepEqual(
    delta.entries.map((e) => e.seq),
    [71, 72, 73, 74, 75]
  );

  const warns = buf.query({ level: 'warn' });
  assert.ok(warns.entries.every((e) => e.level === 'warn'));
  assert.equal(warns.entries.length, 5);
});

test('inferConsoleTagFromMessage categorizes core server runtime subsystems accurately', () => {
  assert.equal(inferConsoleTagFromMessage('[CloudSQL] Hydrated records'), 'DB');
  assert.equal(inferConsoleTagFromMessage('[WS] Client connected'), 'WS');
  assert.equal(inferConsoleTagFromMessage('Server listening on http://0.0.0.0:3000'), 'BOOT');
});
