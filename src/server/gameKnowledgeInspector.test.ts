import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildGameWorldKnowledgeDigest,
  getGameCodebaseKnowledge,
  readProjectFileSnippet,
  runStaticGameDataAudit,
} from './gameKnowledgeInspector';

test('getGameCodebaseKnowledge indexes project files read-only and skips secrets/node_modules', () => {
  const knowledge = getGameCodebaseKnowledge(true);
  assert.ok(knowledge.files.length >= 20, `expected >= 20 project files, got ${knowledge.files.length}`);
  assert.ok(
    knowledge.files.some((f) => f.relPath === 'src/engine/gameEngine.ts'),
    'must index src/engine/gameEngine.ts'
  );
  assert.ok(
    knowledge.files.some((f) => f.relPath === 'src/data/lore.ts'),
    'must index src/data/lore.ts'
  );
  assert.equal(
    knowledge.files.some((f) => f.relPath.includes('node_modules') || f.relPath.startsWith('.env')),
    false,
    'must exclude node_modules and .env files'
  );
  assert.equal(
    knowledge.files.some((f) => f.relPath === 'firebase-applet-config.json'),
    false,
    'must exclude firebase-applet-config.json'
  );
});

test('readProjectFileSnippet allows real project files and blocks path traversal or secrets', () => {
  const snippet = readProjectFileSnippet('src/engine/gameEngine.ts', 400);
  assert.ok(snippet && snippet.length > 50, 'should read src/engine/gameEngine.ts');

  assert.equal(readProjectFileSnippet('../etc/passwd'), null, 'must block parent traversal');
  assert.equal(readProjectFileSnippet('.env'), null, 'must block .env');
  assert.equal(readProjectFileSnippet('firebase-applet-config.json'), null, 'must block firebase config');
});

test('buildGameWorldKnowledgeDigest contains real locations, sects, realms, items, and forbidden mechanics', () => {
  const knowledge = getGameCodebaseKnowledge();
  const digest = buildGameWorldKnowledgeDigest();
  assert.ok(knowledge.locationNames.length > 0);
  assert.ok(digest.includes(knowledge.locationNames[0]), `digest must list real location ${knowledge.locationNames[0]}`);
  assert.ok(digest.includes(knowledge.sectNames[0]), `digest must list real sect ${knowledge.sectNames[0]}`);
  assert.ok(digest.includes('ห้ามแต่งเรื่องหรือพูดถึงระบบที่ไม่มีในไฟล์เกมนี้'), 'digest must warn against non-existent features');
});

test('runStaticGameDataAudit returns an array of string warnings cleanly', () => {
  const warnings = runStaticGameDataAudit();
  assert.ok(Array.isArray(warnings));
  for (const w of warnings) {
    assert.equal(typeof w, 'string');
  }
});
