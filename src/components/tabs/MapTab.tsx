import React, { useEffect, useMemo, useState } from 'react';
import azureStarContinentMapUrl from '../../assets/images/azure_star_continent_map_1798273059687.jpg';
import {
  LocationExpedition,
  QINGGONG_REALM_INDEX,
  SWORD_FLIGHT_REALM_INDEX,
} from '../../data/lore';
import { GameState, LocationId } from '../../types/game';
import {
  resolveWorldMapNodes,
  WORLD_MAP_PIN_LAYOUTS,
  WORLD_MAP_ROUTES,
  type MapPinCategory,
} from '../../utils/worldMapLayout';
import {
  PixelCheckIcon,
  PixelCompassIcon,
  PixelLockIcon,
  PixelMapIcon,
  PixelNavigationIcon,
} from '../PixelIcons';
import { LegacyProvincesMapView } from '../legacy/LegacyProvincesMapView';
import type { HouseOfLegacyHandlers } from '../legacy/legacyActionsType';

interface MapTabProps {
  gameState: GameState;
  onTravel: (locationId: LocationId) => void;
  onStartExpedition: (expedition: LocationExpedition) => void;
  legacyActions?: HouseOfLegacyHandlers;
}

const DANGER_COLOR: Record<string, string> = {
  'ปลอดภัย': 'text-[#1E5B45]',
  'ระวังภัย': 'text-[#9B6318]',
  'อันตรายสูง': 'text-[#B34B2E]',
  'หฤโหด': 'text-[#8C2135]',
};

const DANGER_BADGE: Record<string, string> = {
  'ปลอดภัย': 'bg-[#E6F4EC] border-[#96C7AE] text-[#1E5B45]',
  'ระวังภัย': 'bg-[#FDF4DE] border-[#DFC078] text-[#8C5B12]',
  'อันตรายสูง': 'bg-[#FCEAE4] border-[#DFA08E] text-[#9E361E]',
  'หฤโหด': 'bg-[#FBE6EB] border-[#D98EA0] text-[#8C2135]',
};

const CATEGORY_PIN_BG: Record<MapPinCategory, string> = {
  village: 'bg-[#2E7D5B] border-[#F6F9F6]',
  academy: 'bg-[#2C6B59] border-[#F6F9F6]',
  sect: 'bg-[#2B5D7A] border-[#F6F9F6]',
  valley: 'bg-[#1D7868] border-[#F6F9F6]',
  capital: 'bg-[#B37A1E] border-[#FFF7E2]',
  palace: 'bg-[#A62E2E] border-[#F9DF9B]',
  danger: 'bg-[#6F2C52] border-[#F6DFE9]',
  celestial: 'bg-[#36447D] border-[#EDE7B1]',
};

const PinGlyph: React.FC<{ category: MapPinCategory; locked: boolean; isHere: boolean }> = ({
  category,
  locked,
  isHere,
}) => {
  if (isHere) {
    return <PixelCheckIcon className="w-3.5 h-3.5 text-white" />;
  }
  if (locked) {
    return <PixelLockIcon className="w-3 h-3 text-white/95" />;
  }
  if (category === 'palace' || category === 'capital') {
    return (
      <svg viewBox="0 0 16 16" className="w-3.5 h-3.5 text-[#FFF4CC]" fill="currentColor" aria-hidden="true">
        <path d="M8 1.5L13.5 5H2.5L8 1.5ZM3 6.5H13V8H12V12.5H13.5V14H2.5V12.5H4V8H3V6.5ZM6 8V12.5H7.5V8H6ZM8.5 8V12.5H10V8H8.5Z" />
      </svg>
    );
  }
  if (category === 'sect') {
    return (
      <svg viewBox="0 0 16 16" className="w-3.5 h-3.5 text-white" fill="currentColor" aria-hidden="true">
        <path d="M12.5 2L9 5.5L10.5 7L14 3.5L12.5 2ZM8 6.5L3.5 11L2 14L5 12.5L9.5 8L8 6.5ZM5.5 7L4.5 8L8 11.5L9 10.5L5.5 7Z" />
      </svg>
    );
  }
  if (category === 'celestial') {
    return (
      <svg viewBox="0 0 16 16" className="w-3.5 h-3.5 text-[#FDE68A]" fill="currentColor" aria-hidden="true">
        <path d="M8 1.5L9.6 6.4L14.5 8L9.6 9.6L8 14.5L6.4 9.6L1.5 8L6.4 6.4L8 1.5Z" />
      </svg>
    );
  }
  if (category === 'danger') {
    return (
      <svg viewBox="0 0 16 16" className="w-3.5 h-3.5 text-[#FBCFE8]" fill="currentColor" aria-hidden="true">
        <path d="M8 2L14 13H2L8 2ZM7.2 6.5V9.5H8.8V6.5H7.2ZM7.2 10.5V12H8.8V10.5H7.2Z" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 16 16" className="w-3.5 h-3.5 text-white" fill="currentColor" aria-hidden="true">
      <path d="M8 2.5L13.5 7H12V13H9.2V9.5H6.8V13H4V7H2.5L8 2.5Z" />
    </svg>
  );
};

export const MapTab: React.FC<MapTabProps> = ({
  gameState,
  onTravel,
  onStartExpedition,
  legacyActions,
}) => {
  const [viewMode, setViewMode] = useState<'illustrated' | 'provinces' | 'list'>('illustrated');
  const [selectedId, setSelectedId] = useState<LocationId>(gameState.locationId);
  const [mapZoomed, setMapZoomed] = useState(false);

  // Follow character's location when arriving at a new destination
  useEffect(() => {
    setSelectedId(gameState.locationId);
  }, [gameState.locationId]);

  const isTraveling = Boolean(gameState.travelState);
  const travelMethodName = !gameState.cultivationUnlocked
    ? 'เดินเท้า'
    : gameState.realmIndex >= SWORD_FLIGHT_REALM_INDEX
      ? 'เหาะเหินดุจเซียน'
      : gameState.realmIndex >= QINGGONG_REALM_INDEX
        ? 'วิชาตัวเบา'
        : 'เดินเท้า';

  const nodes = useMemo(() => resolveWorldMapNodes(gameState), [gameState]);
  const selectedNode = useMemo(
    () => nodes.find((n) => n.location.id === selectedId) || nodes[0],
    [nodes, selectedId]
  );
  const currentPin = WORLD_MAP_PIN_LAYOUTS[gameState.locationId] ?? WORLD_MAP_PIN_LAYOUTS.village;
  const selectedPin =
    WORLD_MAP_PIN_LAYOUTS[selectedNode.location.id] ?? WORLD_MAP_PIN_LAYOUTS.village;

  const unlockedCount = useMemo(
    () => nodes.filter((n) => n.unlocked).length,
    [nodes]
  );

  return (
    <div className="p-3 sm:p-3.5 space-y-3">
      {/* Header bar */}
      <div className="flex items-start justify-between gap-2 flex-wrap">
        <div className="min-w-0">
          <h3 className="text-sm font-bold text-[#1D2420] flex items-center gap-1.5">
            <PixelMapIcon className="w-4 h-4 shrink-0" />
            แผนที่ทวีปดาราคราม
          </h3>
          <p className="text-xs text-[#55605A] mt-0.5">
            กดเลือกเมืองหรือสำนักบนแผนที่เพื่อเดินทาง · รูปแบบ:{' '}
            <span className="font-semibold text-[#1E5B45]">{travelMethodName}</span>
            <span className="text-[#8E9A93] mx-1">·</span>
            <span className="font-num font-semibold text-[#2C6B59]">
              เปิดแล้ว {unlockedCount}/{nodes.length}
            </span>
          </p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0 flex-wrap" role="group" aria-label="สลับมุมมองแผนที่">
          <button
            type="button"
            onClick={() => setViewMode('illustrated')}
            aria-pressed={viewMode === 'illustrated'}
            className={`min-h-[32px] px-2.5 text-xs font-bold rounded-[3px] border-2 transition-colors cursor-pointer ${
              viewMode === 'illustrated'
                ? 'bg-[#2C6B59] border-[#163B30] text-white'
                : 'bg-[#f6f9f6] border-[#c9d6cf] text-[#35433C] hover:border-[#2C6B59]'
            }`}
          >
            แผนที่ทวีป
          </button>
          <button
            type="button"
            onClick={() => setViewMode('provinces')}
            aria-pressed={viewMode === 'provinces'}
            className={`min-h-[32px] px-2.5 text-xs font-bold rounded-[3px] border-2 transition-colors cursor-pointer ${
              viewMode === 'provinces'
                ? 'bg-[#8C5B12] border-[#5C3A08] text-white'
                : 'bg-[#FEF9EC] border-[#DFC078] text-[#6E490E] hover:border-[#8C5B12]'
            }`}
          >
            แผนที่มณฑลและศึกกบฏ
          </button>
          <button
            type="button"
            onClick={() => setViewMode('list')}
            aria-pressed={viewMode === 'list'}
            className={`min-h-[32px] px-2.5 text-xs font-bold rounded-[3px] border-2 transition-colors cursor-pointer ${
              viewMode === 'list'
                ? 'bg-[#2C6B59] border-[#163B30] text-white'
                : 'bg-[#f6f9f6] border-[#c9d6cf] text-[#35433C] hover:border-[#2C6B59]'
            }`}
          >
            รายการ
          </button>
        </div>
      </div>

      {viewMode === 'provinces' ? (
        <LegacyProvincesMapView gameState={gameState} legacyActions={legacyActions} />
      ) : viewMode === 'illustrated' ? (
        <div className="space-y-3">
          {/* Interactive Illustrated Continent Map Frame */}
          <div className="rounded-[4px] border-2 border-[#18382e] ring-1 ring-[#e2b45a]/50 bg-[#e8e2cf] shadow-md overflow-hidden">
            {/* Compact legend & zoom toggle bar */}
            <div className="px-2.5 py-1.5 bg-[#18382e] border-b border-[#e2b45a]/55 text-[#edf5f0] flex items-center justify-between gap-2 flex-wrap text-[11px]">
              <div className="flex items-center gap-3 flex-wrap">
                <span className="inline-flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#10b981] border border-white inline-block" />
                  ตำแหน่งปัจจุบัน
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#e2b45a] border border-white inline-block" />
                  เดินทางได้
                </span>
                <span className="inline-flex items-center gap-1 opacity-85">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#64748b] border border-white/80 inline-block" />
                  ยังไม่ปลดล็อก
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMapZoomed((z) => !z)}
                className="px-2.5 py-0.5 rounded-[2px] bg-[#2c6b59] hover:bg-[#357d68] border border-[#e2b45a]/55 text-[#f7eccd] font-bold text-[11px] cursor-pointer"
              >
                {mapZoomed ? 'ย่อเต็มแผนที่' : 'ขยายแผนที่'}
              </button>
            </div>

            {/* Scrollable container on mobile for generous tap spacing; full-bleed on desktop */}
            <div className="overflow-x-auto bg-[#e5dec9]">
              <div
                data-testid="world-map-canvas"
                className={`relative w-full aspect-[16/9] select-none ${
                  mapZoomed ? 'min-w-[820px]' : 'min-w-[560px] sm:min-w-full'
                }`}
              >
                {/* Illustrated Continent Artwork */}
                <img
                  src={azureStarContinentMapUrl}
                  alt="แผนที่ทวีปดาราคราม แสดงหมู่บ้าน สำนักเซียน หุบเขา เมืองหลวง พระราชวัง ป่าอสูร หุบเหว และดินแดนสุริยคราส"
                  referrerPolicy="no-referrer"
                  draggable={false}
                  className="w-full h-full object-cover block pointer-events-none"
                />

                {/* Subtle parchment inner frame vignette */}
                <div
                  aria-hidden="true"
                  className="absolute inset-0 pointer-events-none shadow-[inset_0_0_24px_rgba(24,42,35,0.28)]"
                />

                {/* Antique dashed travel routes & active destination trail */}
                <svg
                  viewBox="0 0 100 100"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                  className="absolute inset-0 w-full h-full pointer-events-none"
                >
                  {WORLD_MAP_ROUTES.map((route) => {
                    const a = WORLD_MAP_PIN_LAYOUTS[route.from];
                    const b = WORLD_MAP_PIN_LAYOUTS[route.to];
                    return (
                      <line
                        key={`${route.from}-${route.to}`}
                        x1={a.xPct}
                        y1={a.yPct}
                        x2={b.xPct}
                        y2={b.yPct}
                        stroke="rgba(42, 33, 21, 0.36)"
                        strokeWidth="0.42"
                        strokeDasharray="1.2 1.2"
                      />
                    );
                  })}

                  {/* Active highlighted travel line between current location and selected pin */}
                  {selectedNode.location.id !== gameState.locationId && (
                    <line
                      x1={currentPin.xPct}
                      y1={currentPin.yPct}
                      x2={selectedPin.xPct}
                      y2={selectedPin.yPct}
                      stroke={selectedNode.unlocked ? '#F59E0B' : '#94A3B8'}
                      strokeWidth="0.78"
                      strokeDasharray="1.8 1.2"
                      className={selectedNode.unlocked ? 'wox-route-active' : undefined}
                    />
                  )}
                </svg>

                {/* Interactive Location Pins */}
                {nodes.map((node) => {
                  const { location, layout, isHere, unlocked } = node;
                  const isSelected = selectedNode.location.id === location.id;
                  const pinSurface = isHere
                    ? 'bg-[#10B981] border-white shadow-[0_0_0_3px_rgba(16,185,129,0.4)]'
                    : unlocked
                      ? `${CATEGORY_PIN_BG[layout.category]} shadow-[0_2px_6px_rgba(15,23,20,0.45)]`
                      : 'bg-[#475569]/90 border-[#CBD5E1] opacity-85 shadow-[0_2px_4px_rgba(15,23,20,0.35)]';

                  return (
                    <button
                      key={location.id}
                      type="button"
                      onClick={() => setSelectedId(location.id)}
                      aria-label={`${location.name}${isHere ? ' (ตำแหน่งปัจจุบัน)' : unlocked ? ' (เดินทางได้)' : ' (ยังไม่ปลดล็อก)'}`}
                      aria-pressed={isSelected}
                      style={{
                        left: `${layout.xPct}%`,
                        top: `${layout.yPct}%`,
                      }}
                      className={`group absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center cursor-pointer focus:outline-none transition-transform duration-150 ${
                        isSelected ? 'z-30 scale-110' : isHere ? 'z-20' : 'z-10 hover:z-20 hover:scale-105'
                      }`}
                    >
                      {/* Top nameplate when configured */}
                      {layout.labelPosition === 'top' && (
                        <span
                          className={`mb-1 px-1.5 py-0.5 rounded-[3px] text-[10px] sm:text-[11px] font-bold leading-tight whitespace-nowrap border shadow-sm transition-colors ${
                            isSelected
                              ? 'bg-[#163B30] text-[#FFFDF5] border-[#F6D365]'
                              : isHere
                                ? 'bg-[#1E5B45] text-white border-[#86EFAC]'
                                : unlocked
                                  ? 'bg-[#1E2A24]/88 text-[#F8FAF7] border-[#D9CFAF]/75 group-hover:bg-[#163B30]'
                                  : 'bg-[#334155]/88 text-[#E2E8F0] border-[#94A3B8]/70'
                          }`}
                        >
                          {layout.shortLabel}
                        </span>
                      )}

                      {/* Circular emblem marker */}
                      <span className="relative flex items-center justify-center">
                        {isHere && (
                          <span
                            aria-hidden="true"
                            className="absolute -inset-1.5 rounded-full border-2 border-[#34D399] animate-ping opacity-60"
                          />
                        )}
                        {isSelected && (
                          <span
                            aria-hidden="true"
                            className="absolute -inset-1 rounded-full border-2 border-[#FACC15]"
                          />
                        )}
                        <span
                          className={`relative w-6 h-6 sm:w-7 sm:h-7 rounded-full border-2 flex items-center justify-center ${pinSurface}`}
                        >
                          <PinGlyph category={layout.category} locked={!unlocked} isHere={isHere} />
                        </span>
                      </span>

                      {/* Bottom nameplate when configured */}
                      {layout.labelPosition === 'bottom' && (
                        <span
                          className={`mt-1 px-1.5 py-0.5 rounded-[3px] text-[10px] sm:text-[11px] font-bold leading-tight whitespace-nowrap border shadow-sm transition-colors ${
                            isSelected
                              ? 'bg-[#163B30] text-[#FFFDF5] border-[#F6D365]'
                              : isHere
                                ? 'bg-[#1E5B45] text-white border-[#86EFAC]'
                                : unlocked
                                  ? 'bg-[#1E2A24]/88 text-[#F8FAF7] border-[#D9CFAF]/75 group-hover:bg-[#163B30]'
                                  : 'bg-[#334155]/88 text-[#E2E8F0] border-[#94A3B8]/70'
                          }`}
                        >
                          {layout.shortLabel}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Selected Location Inspector Panel */}
          <div
            data-testid="world-map-inspector"
            className={`p-3.5 rounded-[4px] border-2 transition-colors ${
              selectedNode.isHere
                ? 'bg-[#EAF3EE] border-[#2C6B59]'
                : selectedNode.unlocked
                  ? 'bg-[#f6f9f6] border-[#2C6B59]/75'
                  : 'bg-[#EAEFEA] border-[#B4C1BA]'
            }`}
          >
            <div className="flex items-start justify-between gap-2.5 flex-wrap sm:flex-nowrap">
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h4 className="text-sm font-bold text-[#1D2420]">
                    {selectedNode.location.name}
                  </h4>
                  <span className="text-[11px] text-[#55605A]">
                    · {selectedNode.location.regionTag}
                  </span>
                  {(selectedNode.location.id === 'imperial_palace' ||
                    selectedNode.location.id === 'royal_bedchamber') && (
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-[2px] bg-[#FDF4DE] border border-[#DFC078] text-[#8C5B12]">
                      เขตพระราชฐาน
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2 text-[11px] mt-1 flex-wrap">
                  <span
                    className={`px-1.5 py-0.5 rounded-[2px] border font-semibold ${
                      DANGER_BADGE[selectedNode.location.dangerLevel] || ''
                    }`}
                  >
                    {selectedNode.location.dangerLevel}
                  </span>
                  <span className="font-num font-bold text-[#1E5B45] bg-white/80 px-1.5 py-0.5 rounded-[2px] border border-[#C9D6CF]">
                    ปราณ {Math.round(selectedNode.location.qiMultiplier * 100)}%
                  </span>
                </div>
              </div>

              {selectedNode.isHere ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[3px] border-2 border-[#163B30] bg-[#2C6B59] text-white text-xs font-bold shrink-0">
                  <PixelCheckIcon className="w-3.5 h-3.5" />
                  อยู่ที่นี่แล้ว
                </span>
              ) : selectedNode.unlocked ? (
                <button
                  type="button"
                  disabled={isTraveling}
                  onClick={() => onTravel(selectedNode.location.id)}
                  className="wox-btn-primary min-h-[38px] px-3.5 text-xs flex items-center gap-1.5 shrink-0 cursor-pointer"
                >
                  <PixelNavigationIcon className="w-3.5 h-3.5" />
                  {isTraveling ? 'กำลังเดินทาง...' : 'เดินทางไปที่นี่'}
                </button>
              ) : (
                <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[3px] bg-[#DDE4E0] border border-[#B4C1BA] text-[11px] font-semibold text-[#47554E] shrink-0">
                  <PixelLockIcon className="w-3.5 h-3.5 shrink-0" />
                  {selectedNode.lockReason}
                </span>
              )}
            </div>

            <p className="text-xs text-[#3D4641] mt-2 leading-relaxed">
              {selectedNode.location.description}
            </p>

            <div className="mt-2 text-[11px] text-[#55605A]">
              จุดเด่นประจำถิ่น: {selectedNode.location.specialties.join(' · ')}
            </div>

            {selectedNode.unlocked && selectedNode.expedition && (
              <div className="mt-2.5 pt-2.5 border-t border-[#c9d6cf] flex items-center justify-between gap-2 flex-wrap sm:flex-nowrap">
                <div className="min-w-0">
                  <div className="text-xs font-bold text-[#1D2420] truncate">
                    {selectedNode.expedition.questTitle}
                  </div>
                  <div className="text-[11px] text-[#55605A] truncate">
                    {selectedNode.expedition.questSubtitle}
                  </div>
                </div>
                <button
                  type="button"
                  disabled={isTraveling}
                  onClick={() => onStartExpedition(selectedNode.expedition!)}
                  className="wox-btn min-h-[36px] px-3 text-xs font-bold text-[#1E5B45] flex items-center gap-1.5 shrink-0 cursor-pointer whitespace-nowrap"
                >
                  <PixelCompassIcon className="w-3.5 h-3.5" />
                  ออกสำรวจเควสต์
                </button>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Classic List View (optional quick directory) */
        <div className="space-y-2.5">
          {nodes.map(({ location: loc, isHere, unlocked, lockReason, expedition }) => (
            <div
              key={loc.id}
              className={`p-3.5 rounded-[4px] border-2 transition-colors ${
                isHere
                  ? 'bg-[#EAF3EE] border-[#2C6B59]'
                  : unlocked
                    ? 'bg-[#f6f9f6] border-[#c9d6cf]'
                    : 'bg-[#e4eae6] border-[#c9d6cf] opacity-75'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h4 className="text-sm font-bold text-[#1D2420]">{loc.name}</h4>
                    <span className="text-[11px] text-[#55605A]">· {loc.regionTag}</span>
                    {(loc.id === 'imperial_palace' || loc.id === 'royal_bedchamber') && (
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-[2px] bg-[#FDF4DE] border border-[#DFC078] text-[#8C5B12]">
                        เขตพระราชฐาน
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 text-[11px] mt-0.5">
                    <span className={`font-semibold ${DANGER_COLOR[loc.dangerLevel]}`}>
                      {loc.dangerLevel}
                    </span>
                    <span className="text-[#999080]">·</span>
                    <span className="font-num font-semibold text-[#1E5B45]">
                      ปราณ {Math.round(loc.qiMultiplier * 100)}%
                    </span>
                  </div>
                </div>

                {isHere ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[3px] border-2 border-[#163b30] bg-[#2c6b59] text-white text-xs font-bold shrink-0">
                    <PixelCheckIcon className="w-3.5 h-3.5" />
                    อยู่ที่นี่
                  </span>
                ) : unlocked ? (
                  <button
                    type="button"
                    disabled={isTraveling}
                    onClick={() => onTravel(loc.id)}
                    className="wox-btn-primary min-h-[38px] px-3 text-xs flex items-center gap-1.5 shrink-0 cursor-pointer"
                  >
                    <PixelNavigationIcon className="w-3.5 h-3.5" />
                    เดินทาง
                  </button>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#56655f] shrink-0 text-right">
                    <PixelLockIcon className="w-3.5 h-3.5 shrink-0" />
                    {lockReason}
                  </span>
                )}
              </div>

              <p className="text-xs text-[#3D4641] mt-1.5 leading-relaxed">{loc.description}</p>

              <div className="mt-2 text-[11px] text-[#55605A]">
                จุดเด่น: {loc.specialties.join(' · ')}
              </div>

              {unlocked && expedition && (
                <div className="mt-2.5 pt-2.5 border-t border-[#c9d6cf] flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[#1D2420] truncate">
                      {expedition.questTitle}
                    </div>
                    <div className="text-[11px] text-[#55605A] truncate">
                      {expedition.questSubtitle}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={isTraveling}
                    onClick={() => onStartExpedition(expedition)}
                    className="wox-btn min-h-[36px] px-3 text-xs font-bold text-[#1E5B45] flex items-center gap-1.5 shrink-0 cursor-pointer whitespace-nowrap"
                  >
                    <PixelCompassIcon className="w-3.5 h-3.5" />
                    ออกสำรวจเควสต์
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
