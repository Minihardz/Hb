export type ServerConsoleLevel = 'info' | 'event' | 'warn' | 'error';

export type ServerConsoleTag =
  | 'BOOT'
  | 'SERVER'
  | 'WS'
  | 'CHAT'
  | 'DB'
  | 'AUTH'
  | 'SYSTEM';

export interface ServerConsoleEntry {
  seq: number;
  timestamp: string;
  level: ServerConsoleLevel;
  tag: ServerConsoleTag;
  message: string;
}

export interface ConsoleQueryOptions {
  sinceSeq?: number;
  limit?: number;
  level?: ServerConsoleLevel;
  tag?: ServerConsoleTag;
}

const HIDDEN_BOT_CONSOLE_RE =
  /(\[bot-ai\]|\[bot-qa\]|\[botqa\]|worldpresence|grounding\s*guard|gemini|บอท|หุ่นเชิด|ประชากรโลก|qa\s*playtest|sandbox\s*playtest|bot_qa|botqa|synthetic|puppet)/i;

/**
 * Excludes all bot chat, AI dialogue, grounding, puppet, and QA bot messages
 * from the Lv.5+ server CMD console so only core server runtime events appear.
 */
export function isHiddenBotConsoleMessage(message: string): boolean {
  return HIDDEN_BOT_CONSOLE_RE.test(String(message || ''));
}

/**
 * Redacts potential secrets, API keys, Bearer tokens, JWTs, and DB URLs before
 * storing any line in the admin live console monitor.
 */
export function redactConsoleSecrets(input: string): string {
  let out = input;
  // Google / Gemini API keys
  out = out.replace(/AIza[0-9A-Za-z_-]{20,}/g, 'AIza***REDACTED***');
  // Bearer tokens
  out = out.replace(/Bearer\s+[A-Za-z0-9._~+/-]{14,}=*/gi, 'Bearer ***REDACTED***');
  // Raw JWT tokens
  out = out.replace(
    /\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\b/g,
    'eyJ***JWT_REDACTED***'
  );
  // Postgres connection URLs
  out = out.replace(/postgres(?:ql)?:\/\/[^\s'"]+/gi, 'postgresql://***REDACTED***');
  // Generic key=value / key:value secrets
  out = out.replace(
    /\b(password|passwd|secret|api_key|apikey|gemini_api_key|private_key|access_token|id_token)\s*([:=])\s*([^\s,;'"`]+)/gi,
    '$1$2***REDACTED***'
  );
  return out;
}

/**
 * Infers a clean subsystem tag from raw console output prefixes.
 */
export function inferConsoleTagFromMessage(message: string): ServerConsoleTag {
  const lower = message.toLowerCase();
  if (lower.includes('[cloudsql]') || lower.includes('[db]') || lower.includes('postgres')) {
    return 'DB';
  }
  if (lower.includes('[ws]') || lower.includes('websocket')) {
    return 'WS';
  }
  if (lower.includes('[chat]') || lower.includes('world chat')) {
    return 'CHAT';
  }
  if (lower.includes('[auth]') || lower.includes('firebase auth') || lower.includes('admin')) {
    return 'AUTH';
  }
  if (lower.includes('listening on') || lower.includes('boot') || lower.includes('startup')) {
    return 'BOOT';
  }
  return 'SERVER';
}

export class ServerConsoleRingBuffer {
  private readonly maxEntries: number;
  private entries: ServerConsoleEntry[] = [];
  private nextSeq = 1;
  private readonly startedAtMs: number;

  constructor(maxEntries = 450) {
    this.maxEntries = Math.max(50, Math.min(2000, Math.floor(maxEntries)));
    this.startedAtMs = Date.now();
  }

  public push(
    tag: ServerConsoleTag,
    rawMessage: string,
    level: ServerConsoleLevel = 'info',
    timestampIso?: string
  ): ServerConsoleEntry | null {
    const raw = String(rawMessage || '').replace(/\r\n/g, '\n').trim();
    if (!raw || isHiddenBotConsoleMessage(raw)) {
      return null;
    }
    const clean = redactConsoleSecrets(raw);
    const truncated = clean.length > 600 ? `${clean.slice(0, 597)}...` : clean;
    const entry: ServerConsoleEntry = {
      seq: this.nextSeq++,
      timestamp: timestampIso || new Date().toISOString(),
      level,
      tag,
      message: truncated,
    };
    this.entries.push(entry);
    if (this.entries.length > this.maxEntries) {
      this.entries.splice(0, this.entries.length - this.maxEntries);
    }
    return entry;
  }

  public query(options: ConsoleQueryOptions = {}): {
    latestSeq: number;
    uptimeSec: number;
    entries: ServerConsoleEntry[];
  } {
    const sinceSeq = typeof options.sinceSeq === 'number' && options.sinceSeq > 0 ? options.sinceSeq : 0;
    const limit = Math.max(1, Math.min(450, options.limit ?? 220));

    let list = this.entries;
    if (sinceSeq > 0) {
      list = list.filter((e) => e.seq > sinceSeq);
    }
    if (options.level) {
      list = list.filter((e) => e.level === options.level);
    }
    if (options.tag) {
      list = list.filter((e) => e.tag === options.tag);
    }
    if (list.length > limit) {
      list = list.slice(list.length - limit);
    }

    return {
      latestSeq: this.nextSeq - 1,
      uptimeSec: Math.max(0, Math.floor((Date.now() - this.startedAtMs) / 1000)),
      entries: list,
    };
  }

  public getSize(): number {
    return this.entries.length;
  }

  public clearForTest(): void {
    this.entries = [];
  }
}

export const serverConsoleBuffer = new ServerConsoleRingBuffer(450);

export function pushServerConsoleEvent(
  tag: ServerConsoleTag,
  message: string,
  level: ServerConsoleLevel = 'event'
): ServerConsoleEntry | null {
  return serverConsoleBuffer.push(tag, message, level);
}

let consoleInterceptorInstalled = false;

function formatConsoleArgs(args: unknown[]): string {
  return args
    .map((arg) => {
      if (typeof arg === 'string') return arg;
      if (arg instanceof Error) return `${arg.name}: ${arg.message}`;
      try {
        return JSON.stringify(arg);
      } catch {
        return String(arg);
      }
    })
    .join(' ');
}

/**
 * Idempotently taps Node.js stdout/stderr console methods so live runtime logs,
 * warnings, and errors (excluding all bot chat/QA chatter) stream directly
 * into the read-only Lv.5+ CMD monitor.
 */
export function installConsoleInterceptor(): void {
  if (consoleInterceptorInstalled) return;
  consoleInterceptorInstalled = true;

  const origLog = console.log.bind(console);
  const origWarn = console.warn.bind(console);
  const origError = console.error.bind(console);

  console.log = (...args: unknown[]) => {
    try {
      const msg = formatConsoleArgs(args);
      if (msg.trim() && !isHiddenBotConsoleMessage(msg)) {
        serverConsoleBuffer.push(inferConsoleTagFromMessage(msg), msg, 'info');
      }
    } catch {
      // Never break stdout logging
    }
    origLog(...args);
  };

  console.warn = (...args: unknown[]) => {
    try {
      const msg = formatConsoleArgs(args);
      if (msg.trim() && !isHiddenBotConsoleMessage(msg)) {
        serverConsoleBuffer.push(inferConsoleTagFromMessage(msg), msg, 'warn');
      }
    } catch {
      // Never break stderr logging
    }
    origWarn(...args);
  };

  console.error = (...args: unknown[]) => {
    try {
      const msg = formatConsoleArgs(args);
      if (msg.trim() && !isHiddenBotConsoleMessage(msg)) {
        serverConsoleBuffer.push(inferConsoleTagFromMessage(msg), msg, 'error');
      }
    } catch {
      // Never break stderr logging
    }
    origError(...args);
  };
}
