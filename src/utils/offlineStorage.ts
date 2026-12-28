import { rehydrateGameState, serializeGameState } from '../engine/gameEngine';
import { BanInfo, GameState } from '../types/game';

export function isBanActive(banInfo?: BanInfo | null): boolean {
  if (!banInfo || !banInfo.banned) return false;
  if (banInfo.expiresAt) {
    const expMs = new Date(banInfo.expiresAt).getTime();
    if (!Number.isNaN(expMs) && expMs <= Date.now()) {
      return false;
    }
  }
  return true;
}

export interface ExportedSaveBundle {
  format: 'azure-star-save-v1';
  exportedAt: string;
  characterName: string;
  saveData: GameState;
}

export function exportSaveToFile(state: GameState): void {
  const bundle: ExportedSaveBundle = {
    format: 'azure-star-save-v1',
    exportedAt: new Date().toISOString(),
    characterName: state.characterName,
    saveData: serializeGameState(state),
  };
  const blob = new Blob([JSON.stringify(bundle, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const safeName = (state.characterName || 'save').replace(/[^\u0E00-\u0E7Fa-zA-Z0-9_-]/g, '_');
  a.href = url;
  a.download = `azure-star-${safeName}-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function parseImportedSaveJson(rawText: string): GameState | null {
  try {
    const parsed = JSON.parse(rawText) as Partial<ExportedSaveBundle> & Partial<GameState>;
    const candidate =
      parsed && parsed.format === 'azure-star-save-v1' && parsed.saveData
        ? parsed.saveData
        : parsed && typeof parsed.characterName === 'string' && typeof parsed.realmIndex === 'number'
          ? (parsed as GameState)
          : null;
    if (!candidate || !candidate.characterName) return null;
    return rehydrateGameState(candidate);
  } catch {
    return null;
  }
}
