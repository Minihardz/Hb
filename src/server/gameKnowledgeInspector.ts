import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  CULTIVATION_STAGES,
  IMMORTAL_REALM_INDEX,
  MAX_REALM_INDEX,
  QINGGONG_REALM_INDEX,
  SWORD_FLIGHT_REALM_INDEX,
} from '../data/cultivationStages.ts';
import { GAME_EVENTS } from '../data/events.ts';
import {
  CRAFTING_RECIPES,
  CULTIVATION_STANCES,
  ITEMS,
  LIFESTYLES,
  LOCATIONS,
  OFFICIAL_RANKS,
  ORIGINS,
  SECT_DEFINITIONS,
  TALENTS,
  TECHNIQUES,
  TITLES,
  VISUAL_EFFECTS,
} from '../data/lore.ts';
import { CURRENT_GAME_VERSION, UPDATE_CHANGELOG } from '../data/updateChangelog.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const WORKSPACE_ROOT = path.resolve(__dirname, '..', '..');

const IGNORED_DIRS = new Set([
  'node_modules',
  'dist',
  '.git',
  '.playwright-cli',
  '.aistudio',
  'coverage',
  '.next',
]);

const ALLOWED_EXTENSIONS = new Set(['.ts', '.tsx', '.css', '.json', '.md', '.html']);

const SENSITIVE_FILE_PATTERNS = [
  /^\.env/i,
  /secret/i,
  /credential/i,
  /private[_-]?key/i,
  /\.runtime-.*\.json$/i,
  /firebase-applet-config\.json$/i,
];

export interface IndexedProjectFile {
  relPath: string;
  category: 'data' | 'engine' | 'server' | 'component' | 'hook' | 'util' | 'config' | 'other';
  bytes: number;
  lines: number;
  exportedSymbols: string[];
}

export interface GameCodebaseKnowledge {
  generatedAt: string;
  version: string;
  totalFilesScanned: number;
  files: IndexedProjectFile[];
  majorRealms: string[];
  locationNames: string[];
  locationIds: string[];
  itemNames: string[];
  weaponNames: string[];
  techniqueNames: string[];
  titleNames: string[];
  sectNames: string[];
  originNames: string[];
  lifestyleNames: string[];
  recipeNames: string[];
  eventTitlesSample: string[];
  totalEvents: number;
  implementedSystems: string[];
  latestUpdates: string[];
  dataIntegrityWarnings: string[];
}

let cachedKnowledge: { data: GameCodebaseKnowledge; expiresAt: number } | null = null;
const CACHE_TTL_MS = 5 * 60_000;

function isSensitiveRelPath(relPath: string): boolean {
  const base = path.basename(relPath);
  return SENSITIVE_FILE_PATTERNS.some((re) => re.test(base) || re.test(relPath));
}

function classifyFile(relPath: string): IndexedProjectFile['category'] {
  if (relPath.startsWith('src/data/')) return 'data';
  if (relPath.startsWith('src/engine/')) return 'engine';
  if (relPath.startsWith('src/server/') || relPath === 'server.ts') return 'server';
  if (relPath.startsWith('src/components/')) return 'component';
  if (relPath.startsWith('src/hooks/')) return 'hook';
  if (relPath.startsWith('src/utils/') || relPath.startsWith('src/lib/')) return 'util';
  if (relPath.endsWith('.json') || relPath.endsWith('.config.ts') || relPath.endsWith('.config.js')) {
    return 'config';
  }
  return 'other';
}

function extractExportedSymbols(content: string): string[] {
  const symbols: string[] = [];
  const regex =
    /^export\s+(?:async\s+)?(?:function|const|class|interface|type)\s+([A-Za-z0-9_]+)/gm;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(content)) !== null) {
    if (match[1] && symbols.length < 30) {
      symbols.push(match[1]);
    }
  }
  return symbols;
}

function walkProjectFiles(dirAbs: string, baseAbs: string, out: IndexedProjectFile[]): void {
  let entries: fs.Dirent[];
  try {
    entries = fs.readdirSync(dirAbs, { withFileTypes: true });
  } catch {
    return;
  }

  for (const entry of entries) {
    if (entry.name.startsWith('.') && entry.name !== '.env.example') {
      if (IGNORED_DIRS.has(entry.name) || entry.isDirectory()) continue;
    }
    if (entry.isDirectory()) {
      if (IGNORED_DIRS.has(entry.name)) continue;
      walkProjectFiles(path.join(dirAbs, entry.name), baseAbs, out);
      continue;
    }

    const ext = path.extname(entry.name).toLowerCase();
    if (!ALLOWED_EXTENSIONS.has(ext)) continue;

    const absPath = path.join(dirAbs, entry.name);
    const relPath = path.relative(baseAbs, absPath).replace(/\\/g, '/');
    if (isSensitiveRelPath(relPath)) continue;
    if (relPath.endsWith('.test.ts') || relPath.endsWith('.test.tsx')) continue;

    try {
      const stat = fs.statSync(absPath);
      if (stat.size > 800_000) continue;
      const content = fs.readFileSync(absPath, 'utf8');
      const lines = content.split('\n').length;
      out.push({
        relPath,
        category: classifyFile(relPath),
        bytes: stat.size,
        lines,
        exportedSymbols: extractExportedSymbols(content),
      });
    } catch {
      // Skip unreadable file
    }
  }
}

export function runStaticGameDataAudit(): string[] {
  const warnings: string[] = [];
  const itemIds = new Set(ITEMS.map((i) => i.id));
  const techIds = new Set(TECHNIQUES.map((t) => t.id));
  const locIds = new Set(LOCATIONS.map((l) => l.id));
  const titleIds = new Set(TITLES.map((t) => t.id));

  // Verify crafting recipes point to real items
  for (const recipe of CRAFTING_RECIPES) {
    if (!itemIds.has(recipe.resultItemId)) {
      warnings.push(
        `สูตรคราฟต์ "${recipe.name}" (${recipe.id}) อ้างอิง resultItemId "${recipe.resultItemId}" ที่ไม่มีใน ITEMS`
      );
    }
    for (const ing of recipe.ingredients) {
      if (!itemIds.has(ing.itemId)) {
        warnings.push(
          `สูตรคราฟต์ "${recipe.name}" (${recipe.id}) อ้างอิงวัตถุดิบ "${ing.itemId}" ที่ไม่มีใน ITEMS`
        );
      }
    }
  }

  // Verify items unlocking techniques reference real techniques
  for (const item of ITEMS) {
    const unlockId = item.effects?.unlockTechniqueId;
    if (unlockId && !techIds.has(unlockId)) {
      warnings.push(
        `ไอเทม "${item.name}" (${item.id}) อ้างอิง unlockTechniqueId "${unlockId}" ที่ไม่มีใน TECHNIQUES`
      );
    }
  }

  // Verify origins reference valid starting locations & items
  for (const origin of ORIGINS) {
    if (!locIds.has(origin.startingLocation)) {
      warnings.push(
        `ชาติกำเนิด "${origin.name}" (${origin.id}) อ้างอิง startingLocation "${origin.startingLocation}" ที่ไม่มีใน LOCATIONS`
      );
    }
    for (const itemId of origin.startingItemIds) {
      if (!itemIds.has(itemId)) {
        warnings.push(
          `ชาติกำเนิด "${origin.name}" (${origin.id}) อ้างอิง startingItemId "${itemId}" ที่ไม่มีใน ITEMS`
        );
      }
    }
  }

  // Verify events have valid allowedLocations and at least choices or autoOutcome
  const seenEventIds = new Set<string>();
  for (const evt of GAME_EVENTS) {
    if (seenEventIds.has(evt.id)) {
      warnings.push(`พบ eventId ซ้ำใน src/data/events.ts: "${evt.id}"`);
    }
    seenEventIds.add(evt.id);

    if ((!evt.choices || evt.choices.length === 0) && !evt.autoOutcome) {
      warnings.push(
        `เหตุการณ์ "${evt.title}" (${evt.id}) ไม่มีทั้ง choices และ autoOutcome อาจค้างเมื่อสุ่มเจอ`
      );
    }
    if (evt.allowedLocations) {
      for (const loc of evt.allowedLocations) {
        if (!locIds.has(loc)) {
          warnings.push(
            `เหตุการณ์ "${evt.title}" (${evt.id}) อ้างอิง allowedLocation "${loc}" ที่ไม่มีใน LOCATIONS`
          );
        }
      }
    }
    if (evt.choices) {
      for (const ch of evt.choices) {
        if (ch.requirement?.requiredItemId && !itemIds.has(ch.requirement.requiredItemId)) {
          warnings.push(
            `ตัวเลือก "${ch.label}" ในเหตุการณ์ "${evt.id}" อ้างอิง requiredItemId "${ch.requirement.requiredItemId}" ที่ไม่มีใน ITEMS`
          );
        }
      }
    }
  }

  // Verify duplicate IDs across core catalogs
  if (itemIds.size !== ITEMS.length) {
    warnings.push(`พบ itemId ซ้ำใน src/data/lore.ts (ITEMS=${ITEMS.length}, unique=${itemIds.size})`);
  }
  if (techIds.size !== TECHNIQUES.length) {
    warnings.push(
      `พบ techniqueId ซ้ำใน src/data/lore.ts (TECHNIQUES=${TECHNIQUES.length}, unique=${techIds.size})`
    );
  }
  if (titleIds.size !== TITLES.length) {
    warnings.push(
      `พบ titleId ซ้ำใน src/data/lore.ts (TITLES=${TITLES.length}, unique=${titleIds.size})`
    );
  }

  return warnings;
}

export function getGameCodebaseKnowledge(forceRefresh = false): GameCodebaseKnowledge {
  const now = Date.now();
  if (!forceRefresh && cachedKnowledge && cachedKnowledge.expiresAt > now) {
    return cachedKnowledge.data;
  }

  const files: IndexedProjectFile[] = [];
  walkProjectFiles(WORKSPACE_ROOT, WORKSPACE_ROOT, files);
  files.sort((a, b) => a.relPath.localeCompare(b.relPath));

  const majorRealms = Array.from(new Set(CULTIVATION_STAGES.map((s) => s.majorRealm)));
  const locationNames = LOCATIONS.map((l) => l.name);
  const locationIds = LOCATIONS.map((l) => l.id);
  const itemNames = ITEMS.map((i) => i.name);
  const weaponNames = ITEMS.filter((i) => i.category === 'weapon').map((i) => i.name);
  const techniqueNames = TECHNIQUES.map((t) => t.name);
  const titleNames = TITLES.map((t) => t.name);
  const sectNames = SECT_DEFINITIONS.map((s) => s.name);
  const originNames = ORIGINS.map((o) => o.name);
  const lifestyleNames = LIFESTYLES.map((l) => l.name);
  const recipeNames = CRAFTING_RECIPES.map((r) => r.name);
  const eventTitlesSample = GAME_EVENTS.slice(0, 45).map((e) => e.title);

  const fileSet = new Set(files.map((f) => f.relPath));
  const implementedSystems: string[] = [
    `ระบบฝึกบำเพ็ญเพียร ${CULTIVATION_STAGES.length} ขั้นย่อย (${majorRealms.length} ระดับใหญ่ ตั้งแต่ ${majorRealms[0]} ถึง ${majorRealms[majorRealms.length - 1]}) พร้อมทัณฑ์สวรรค์, วิชาตัวเบา (ขั้น ${QINGGONG_REALM_INDEX}), เหาะกระบี่ (ขั้น ${SWORD_FLIGHT_REALM_INDEX}), ระดับเซียน (ขั้น ${IMMORTAL_REALM_INDEX})`,
    `ระบบรากปราณ 5 ธาตุ (ไม้ ไฟ ดิน ทอง น้ำ) และตำราลับที่ต้องเปิดผนึก`,
    `สายวิถีเซียนธรรมะ vs วิถีมาร (มีเอฟเฟกต์ไอมารตอนทะลวงขั้น, เปลี่ยนเพลง BGM เฉพาะสายมาร, และเนื้อเรื่องวัดโบราณสระบัวหยก 3 บทเพื่อล้างจิตมารกลับสายธรรมะ)`,
    `ระบบสำนักยุทธ์ ${SECT_DEFINITIONS.length} สำนัก (${sectNames.join(', ')}) พร้อมภารกิจสำนัก, ฟังธรรม, ประลองลานสำนัก, เลื่อนขั้น, และคลังแลกของ`,
    `ระบบสอบจอหงวนและขุนนาง ${OFFICIAL_RANKS.length} ขั้น (ตัดสินคดีราชสำนัก, เบี้ยหวัด, ออกบรรเทาทุกข์, เข้าเฝ้า)`,
    `ระบบเชื้อพระวงศ์และราชวงศ์ (องค์ชาย/องค์หญิง สู่จักรพรรดิ/จักรพรรดินี, ฎีกา, ฝ่ายขุนนาง, ราชโองการ, แต่งตั้งรัชทายาท)`,
    `ระบบปรุงโอสถและหลอมอาวุธ (${CRAFTING_RECIPES.length} สูตร) + ตลาดซื้อขายไอเทม (${ITEMS.length} ชิ้น) + เคล็ดวิชา (${TECHNIQUES.length} วิชา) + ฉายา (${TITLES.length} ฉายา) + พรสวรรค์ (${TALENTS.length} อย่าง)`,
    `ระบบความสัมพันธ์ NPC, แต่งงาน, ทายาท, และแผนที่โลก ${LOCATIONS.length} พื้นที่ (${locationNames.join(', ')})`,
    `ระบบเหตุการณ์สุ่มเนื้อเรื่องทั้งหมด ${GAME_EVENTS.length} เหตุการณ์ พร้อมระบบเร่งความเร็วเวลา (หยุด/x1/x2/x5) และท่าบำเพ็ญเพียร (${CULTIVATION_STANCES.map((s) => s.name).join(', ')})`,
    `ระบบแชทโลก 3 ช่อง (แชทโลก, ลานชุมนุม, ข่าวลือยุทธภพ) พร้อมแชร์ป้ายไอเทม/วิชา, กดส่องหน้าตัวละครและชุดแต่งกายจากชื่อในแชท, แอดเพื่อน, และลานชุมนุมเดินเล่น/เหาะกระบี่`,
    `ระบบแต่งหน้า/ทรงผม/สีชุดตัวละคร 2D Pixel Art, เอฟเฟกต์ออร่า (${VISUAL_EFFECTS.length} แบบ), ระบบตั๋วแจ้งปัญหา, และระบบบันทึกตัวละคร 3 สล็อตบนคลาวด์`,
  ];

  if (fileSet.has('src/components/StaffRosterTab.tsx')) {
    implementedSystems.push('ระบบแผงแอดมินพร้อมทำเนียบทีมงาน, ป้ายยศแอดมิน, และบันทึกโองการ');
  }

  const latestUpdates = UPDATE_CHANGELOG.slice(0, 3).map(
    (entry) => `v${entry.version} (${entry.title}): ${entry.rows.map((r) => r.what).slice(0, 3).join('; ')}`
  );

  const data: GameCodebaseKnowledge = {
    generatedAt: new Date(now).toISOString(),
    version: CURRENT_GAME_VERSION,
    totalFilesScanned: files.length,
    files,
    majorRealms,
    locationNames,
    locationIds,
    itemNames,
    weaponNames,
    techniqueNames,
    titleNames,
    sectNames,
    originNames,
    lifestyleNames,
    recipeNames,
    eventTitlesSample,
    totalEvents: GAME_EVENTS.length,
    implementedSystems,
    latestUpdates,
    dataIntegrityWarnings: runStaticGameDataAudit(),
  };

  cachedKnowledge = { data, expiresAt: now + CACHE_TTL_MS };
  return data;
}

/**
 * Safely reads a bounded excerpt of a real project file for Bot QA / Codebase analysis.
 * Strictly prevents path traversal outside WORKSPACE_ROOT and blocks secret/env files.
 */
export function readProjectFileSnippet(relPath: string, maxChars = 6000): string | null {
  const cleanRel = relPath.replace(/\\/g, '/').replace(/^\/+/, '').trim();
  if (!cleanRel || cleanRel.includes('..')) return null;
  if (isSensitiveRelPath(cleanRel)) return null;

  const absPath = path.resolve(WORKSPACE_ROOT, cleanRel);
  if (!absPath.startsWith(WORKSPACE_ROOT + path.sep) && absPath !== WORKSPACE_ROOT) {
    return null;
  }

  const ext = path.extname(absPath).toLowerCase();
  if (!ALLOWED_EXTENSIONS.has(ext)) return null;

  try {
    if (!fs.existsSync(absPath) || !fs.statSync(absPath).isFile()) return null;
    const raw = fs.readFileSync(absPath, 'utf8');
    if (raw.length <= maxChars) return raw;
    return `${raw.slice(0, maxChars)}\n... [truncated, total ${raw.length} chars]`;
  } catch {
    return null;
  }
}

/**
 * Compact authoritative reference injected into bot chat prompts so bots ONLY talk about
 * real features, real locations, real realms, real sects, and real mechanics from this codebase.
 */
export function buildGameWorldKnowledgeDigest(): string {
  const k = getGameCodebaseKnowledge();
  return [
    `=== สารานุกรมข้อมูลจริงของเกม "วิถีเซียนดาราคราม" (v${k.version} · สแกนจากไฟล์จริง ${k.totalFilesScanned} ไฟล์) ===`,
    `ระบบที่มีจริงในเกม:`,
    ...k.implementedSystems.slice(0, 9).map((s) => `- ${s}`),
    `พื้นที่จริงในแผนที่ (${k.locationNames.length} แห่ง): ${k.locationNames.join(', ')}`,
    `สำนักจริงในเกม: ${k.sectNames.join(', ')}`,
    `ชาติกำเนิดจริง: ${k.originNames.join(', ')}`,
    `ลำดับระดับพลังจริง (ขั้น 0–${MAX_REALM_INDEX}): ${k.majorRealms.join(' -> ')}`,
    `อัปเดตล่าสุดที่มีจริง: ${k.latestUpdates[0] || `v${k.version}`}`,
    `ข้อห้ามเด็ดขาดเรื่องระบบที่ไม่มีจริง: ห้ามแต่งเรื่องหรือพูดถึงระบบที่ไม่มีในไฟล์เกมนี้เด็ดขาด เช่น กาชา/สุ่มตู้/แบนเนอร์, กิลด์วอร์, ลงดันเจี้ยน/เรดบอสโลก, อารีน่า PvP จัดอันดับ, สัตว์เลี้ยง/ขี่มังกร, ระบบเติมเงิน/เพชร/VIP, หรือเลเวล Lv.99! พูดได้เฉพาะระบบที่มีอยู่จริงข้างต้นเท่านั้น`,
  ].join('\n');
}
