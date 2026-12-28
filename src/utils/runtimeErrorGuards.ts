export interface RuntimeErrorEventLike {
  message?: unknown;
  filename?: unknown;
  lineno?: unknown;
  colno?: unknown;
  error?: unknown;
}

/**
 * Returns true strictly for browser-sanitized opaque cross-origin script errors
 * ("Script error." with empty filename, 0:0 line/column, and null/undefined error).
 * Same-origin application errors always include a real message, filename, line, or Error object
 * and will NEVER match this predicate.
 */
export function isOpaqueCrossOriginScriptError(event: RuntimeErrorEventLike | null | undefined): boolean {
  if (!event || typeof event !== 'object') return false;
  const rawMessage = typeof event.message === 'string' ? event.message.trim() : '';
  if (rawMessage !== 'Script error.' && rawMessage !== 'Script error') {
    return false;
  }
  const filename = typeof event.filename === 'string' ? event.filename.trim() : '';
  const lineno = typeof event.lineno === 'number' ? event.lineno : 0;
  const colno = typeof event.colno === 'number' ? event.colno : 0;
  const hasErrorObject = event.error !== null && event.error !== undefined;

  return filename === '' && lineno === 0 && colno === 0 && !hasErrorObject;
}

/**
 * Matches the known Firebase Auth v13.5.0 PopupOperation.onAuthEvent double-reject assertion
 * thrown when mobile browsers close the OAuth popup tab mid-handshake.
 */
export function isBenignFirebasePopupAssertion(value: unknown): boolean {
  const msg =
    value instanceof Error
      ? `${value.message} ${value.stack || ''}`
      : typeof value === 'string'
        ? value
        : '';
  return (
    msg.includes('INTERNAL ASSERTION FAILED: Pending promise was never set') ||
    msg.includes('Pending promise was never set')
  );
}

let guardsInstalled = false;

export function installGlobalRuntimeErrorGuards(): void {
  if (guardsInstalled || typeof window === 'undefined') return;
  guardsInstalled = true;

  window.addEventListener(
    'error',
    (event) => {
      if (
        isOpaqueCrossOriginScriptError(event) ||
        isBenignFirebasePopupAssertion(event.error || event.message)
      ) {
        event.preventDefault();
        event.stopImmediatePropagation();
      }
    },
    true
  );

  window.addEventListener(
    'unhandledrejection',
    (event) => {
      if (isBenignFirebasePopupAssertion(event.reason)) {
        event.preventDefault();
        event.stopImmediatePropagation();
      }
    },
    true
  );
}
