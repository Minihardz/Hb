import { CULTIVATION_STAGES, LOCATION_EXPEDITIONS, LOCATIONS, type LocationExpedition } from '../data/lore.ts';
import { getLocationAccessStatus } from '../engine/gameEngine.ts';
import type { GameState, LocationId } from '../types/game.ts';

export type LocationDefinition = (typeof LOCATIONS)[number];

export type MapPinCategory = 'village' | 'academy' | 'sect' | 'valley' | 'capital' | 'palace' | 'danger' | 'celestial';

export interface WorldMapPinLayout {
  id: LocationId;
  /** Horizontal position in percent (0–100) aligned to illustrated continent landmarks */
  xPct: number;
  /** Vertical position in percent (0–100) aligned to illustrated continent landmarks */
  yPct: number;
  /** Compact Thai label displayed directly under/over the map pin */
  shortLabel: string;
  /** Pin category controlling emblem styling */
  category: MapPinCategory;
  /** Placement of the nameplate relative to the pin to prevent label overlap */
  labelPosition: 'bottom' | 'top';
}

export interface WorldMapRoute {
  from: LocationId;
  to: LocationId;
}

export interface ResolvedWorldMapNode {
  location: LocationDefinition;
  layout: WorldMapPinLayout;
  isHere: boolean;
  unlocked: boolean;
  lockReason: string;
  expedition: LocationExpedition | undefined;
}

/**
 * Coordinates precisely mapped to the painted landmarks on the Azure Star Continent artwork.
 */
export const WORLD_MAP_PIN_LAYOUTS: Record<LocationId, WorldMapPinLayout> = {
  village: {
    id: 'village',
    xPct: 19,
    yPct: 74,
    shortLabel: 'หมู่บ้านเมฆาอรุณ',
    category: 'village',
    labelPosition: 'bottom',
  },
  bamboo_academy: {
    id: 'bamboo_academy',
    xPct: 21,
    yPct: 45,
    shortLabel: 'สำนักไผ่เขียว',
    category: 'academy',
    labelPosition: 'bottom',
  },
  moon_sect: {
    id: 'moon_sect',
    xPct: 29,
    yPct: 22,
    shortLabel: 'สำนักกระบี่จันทรา',
    category: 'sect',
    labelPosition: 'top',
  },
  alchemy_valley: {
    id: 'alchemy_valley',
    xPct: 38,
    yPct: 68,
    shortLabel: 'หุบเขาโอสถ',
    category: 'valley',
    labelPosition: 'bottom',
  },
  golden_capital: {
    id: 'golden_capital',
    xPct: 54,
    yPct: 50,
    shortLabel: 'เมืองหลวงดาราทอง',
    category: 'capital',
    labelPosition: 'bottom',
  },
  imperial_palace: {
    id: 'imperial_palace',
    xPct: 55,
    yPct: 20,
    shortLabel: 'พระราชวังหลวง',
    category: 'palace',
    labelPosition: 'top',
  },
  royal_bedchamber: {
    id: 'royal_bedchamber',
    xPct: 65,
    yPct: 31,
    shortLabel: 'ตำหนักบรรทม',
    category: 'palace',
    labelPosition: 'bottom',
  },
  purple_forest: {
    id: 'purple_forest',
    xPct: 81,
    yPct: 47,
    shortLabel: 'ป่าอสูรหมอกม่วง',
    category: 'danger',
    labelPosition: 'bottom',
  },
  crimson_abyss: {
    id: 'crimson_abyss',
    xPct: 77,
    yPct: 77,
    shortLabel: 'หุบเหวโลหิตอสูร',
    category: 'danger',
    labelPosition: 'bottom',
  },
  eclipse_realm: {
    id: 'eclipse_realm',
    xPct: 86,
    yPct: 19,
    shortLabel: 'ดินแดนสุริยคราส',
    category: 'celestial',
    labelPosition: 'bottom',
  },
};

export const WORLD_MAP_ROUTES: WorldMapRoute[] = [
  { from: 'village', to: 'bamboo_academy' },
  { from: 'village', to: 'alchemy_valley' },
  { from: 'bamboo_academy', to: 'moon_sect' },
  { from: 'bamboo_academy', to: 'golden_capital' },
  { from: 'moon_sect', to: 'golden_capital' },
  { from: 'alchemy_valley', to: 'golden_capital' },
  { from: 'golden_capital', to: 'imperial_palace' },
  { from: 'imperial_palace', to: 'royal_bedchamber' },
  { from: 'golden_capital', to: 'purple_forest' },
  { from: 'golden_capital', to: 'crimson_abyss' },
  { from: 'purple_forest', to: 'crimson_abyss' },
  { from: 'purple_forest', to: 'eclipse_realm' },
];

export function resolveWorldMapNodes(gameState: GameState): ResolvedWorldMapNode[] {
  return LOCATIONS.map((location) => {
    const layout = WORLD_MAP_PIN_LAYOUTS[location.id];
    const access = getLocationAccessStatus(gameState, location.minRealmIndex, location.id);
    const reqStage = CULTIVATION_STAGES[location.minRealmIndex];
    const lockReason = access.reason || `ต้องถึง ${reqStage?.fullName || 'ขอบเขตที่กำหนด'}`;
    return {
      location,
      layout,
      isHere: gameState.locationId === location.id,
      unlocked: access.unlocked,
      lockReason,
      expedition: LOCATION_EXPEDITIONS[location.id],
    };
  });
}
