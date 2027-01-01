import React, { useEffect, useMemo, useState } from 'react';
import azureStarContinentMapUrl from '../../assets/images/map_azure_star_continent.jpg';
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
  'ปลอดภัย': 'text-[#82ece4]',
  'ระวังภัย': 'text-[#f0cc75]',
  'อันตรายสูง': 'text-[#ff9c78]',
  'หฤโหด': 'text-[#ff859b]',
};

const DANGER_BADGE: Record<string, string> = {
  'ปลอดภัย': 'bg-[#12333b] border-[#4ebdb6] text-[#9ff7f0]',
  'ระวังภัย': 'bg-[#332410] border-[#d6a94b] text-[#ffe394]',
  'อันตรายสูง': 'bg-[#3d1c15] border-[#df7e62] text-[#ffc4b0]',
  'หฤโหด': 'bg-[#3d1320] border-[#d96c8c] text-[#ffbdd0]',
};

const CATEGORY_PIN_BG: Record<MapPinCategory, string> = {
  village: 'bg-[#28785a] border-[#fff6df]',
  academy: 'bg-[#1e6a73] border-[#fff6df]',
  sect: 'bg-[#285a80] border-[#fff6df]',
  valley: 'bg-[#1a7870] border-[#fff6df]',
  capital: 'bg-[#b87c1e] border-[#fff5cc]',
  palace: 'bg-[#a62828] border-[#f9df9b]',
  danger: 'bg-[#732854] border-[#f6d5e7]',
  celestial: 'bg-[#364285] border-[#f2e2a0]',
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
    <div className="p-3 sm:p-3.5 space-y-3 text-[#f3ead8]">
      {/* Header bar */}
      <div className="flex items-start justify-between gap-2 flex-wrap">
        <div className="min-w-0">
          <h3 className="font-xian text-sm font-bold text-[#fff4d9] flex items-center gap-1.5">
            <PixelMapIcon className="w-4 h-4 shrink-0 text-[#e8c468]" />
            แผนที่ทวีปดาราคราม
          </h3>
          <p className="text-xs text-[#b8a996] mt-0.5">
            กดเลือกเมืองหรือสำนักบนแผนที่เพื่อเดินทาง · รูปแบบ:{' '}
            <span className="font-semibold text-[#82ece4]">{travelMethodName}</span>
            <span className="text-[#6e5d4e] mx-1">·</span>
            <span className="font-num font-semibold text-[#f0cc75]">
              เปิดแล้ว {unlockedCount}/{nodes.length}
            </span>
          </p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0 flex-wrap" role="group" aria-label="สลับมุมมองแผนที่">
          <button
            type="button"
            onClick={() => setViewMode('illustrated')}
            aria-pressed={viewMode === 'illustrated'}
            className={`min-h-[32px] px-2.5 text-xs font-xian font-bold cursor-pointer transition-colors ${
              viewMode === 'illustrated' ? 'xian-btn-active' : 'xian-btn'
            }`}
          >
            แผนที่ทวีป
          </button>
          <button
            type="button"
            onClick={() => setViewMode('provinces')}
            aria-pressed={viewMode === 'provinces'}
            className={`min-h-[32px] px-2.5 text-xs font-xian font-bold cursor-pointer transition-colors ${
              viewMode === 'provinces' ? 'wox-btn-gold' : 'xian-btn text-[#f0cc75]'
            }`}
          >
            แผนที่มณฑลและศึกกบฏ
          </button>
          <button
            type="button"
            onClick={() => setViewMode('list')}
            aria-pressed={viewMode === 'list'}
            className={`min-h-[32px] px-2.5 text-xs font-xian font-bold cursor-pointer transition-colors ${
              viewMode === 'list' ? 'xian-btn-active' : 'xian-btn'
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
          {/* Interactive Painterly Pixel-Art Continent Map Frame */}
          <div className="rounded-[5px] border-[1.5px] border-[#c59f52] ring-1 ring-[#e2bc6b]/30 bg-[#120d0c] shadow-[0_10px_28px_rgba(0,0,0,0.55)] overflow-hidden">
            {/* Compact legend & zoom toggle bar */}
            <div className="xian-modal-header px-2.5 py-1.5 flex items-center justify-between gap-2 flex-wrap text-[11px]">
              <div className="flex items-center gap-3 flex-wrap">
                <span className="inline-flex items-center gap-1 text-[#e8fbf9]">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#22c55e] border border-white inline-block" />
                  ตำแหน่งปัจจุบัน
                </span>
                <span className="inline-flex items-center gap-1 text-[#fff3cc]">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#e8bc58] border border-white inline-block" />
                  เดินทางได้
                </span>
                <span className="inline-flex items-center gap-1 text-[#b8c4cf]">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#64748b] border border-white/80 inline-block" />
                  ยังไม่ปลดล็อก
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMapZoomed((z) => !z)}
                className="xian-btn px-2.5 py-0.5 text-[#ffe394] font-bold text-[11px] cursor-pointer"
              >
                {mapZoomed ? 'ย่อเต็มแผนที่' : 'ขยายแผนที่'}
              </button>
            </div>

            {/* Scrollable container on mobile for generous tap spacing; full-bleed on desktop */}
            <div className="overflow-x-auto bg-[#0f161b] xian-scrollbar">
              <div
                data-testid="world-map-canvas"
                className={`relative w-full aspect-[16/9] select-none ${
                  mapZoomed ? 'min-w-[820px]' : 'min-w-[560px] sm:min-w-full'
                }`}
              >
                {/* Painterly Pixel-Art Continent Artwork */}
                <img
                  src={azureStarContinentMapUrl}
                  alt="แผนที่ทวีปดาราคราม แสดงหมู่บ้าน สำนักเซียน หุบเขา เมืองหลวง พระราชวัง ป่าอสูร หุบเหว และดินแดนสุริยคราส"
                  draggable={false}
                  className="pixelated w-full h-full object-cover block pointer-events-none"
                />

                {/* Subtle antique inner vignette */}
                <div
                  aria-hidden="true"
                  className="absolute inset-0 pointer-events-none shadow-[inset_0_0_24px_rgba(12,8,7,0.42)]"
                />

                {/* Dashed travel routes & active destination trail */}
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
                        stroke="rgba(255, 244, 210, 0.55)"
                        strokeWidth="0.45"
                        strokeDasharray="1.3 1.3"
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
                      stroke={selectedNode.unlocked ? '#FACC15' : '#94A3B8'}
                      strokeWidth="0.82"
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
                    ? 'bg-[#10B981] border-white shadow-[0_0_0_3px_rgba(16,185,129,0.45)]'
                    : unlocked
                      ? `${CATEGORY_PIN_BG[layout.category]} shadow-[0_2px_6px_rgba(10,6,6,0.65)]`
                      : 'bg-[#334155]/92 border-[#CBD5E1] opacity-90 shadow-[0_2px_4px_rgba(10,6,6,0.5)]';

                  const labelPillClass = isSelected
                    ? 'bg-[#4f1d1d] text-[#fff6dc] border-[#f0cc75]'
                    : isHere
                      ? 'bg-[#113d3a] text-[#c8fff9] border-[#5eead4]'
                      : unlocked
                        ? 'bg-[#171110]/92 text-[#f6eedc] border-[#c59f52]/80 group-hover:bg-[#361616]'
                        : 'bg-[#1e242c]/90 text-[#cbd5e1] border-[#64748b]/80';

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
                      {layout.labelPosition === 'top' && (
                        <span
                          className={`mb-1 px-1.5 py-0.5 rounded-[3px] text-[10px] sm:text-[11px] font-bold leading-tight whitespace-nowrap border shadow-md transition-colors ${labelPillClass}`}
                        >
                          {layout.shortLabel}
                        </span>
                      )}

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

                      {layout.labelPosition === 'bottom' && (
                        <span
                          className={`mt-1 px-1.5 py-0.5 rounded-[3px] text-[10px] sm:text-[11px] font-bold leading-tight whitespace-nowrap border shadow-md transition-colors ${labelPillClass}`}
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
            className={`p-3.5 transition-colors ${
              selectedNode.isHere
                ? 'xian-card-selected'
                : 'xian-card'
            }`}
          >
            <div className="flex items-start justify-between gap-2.5 flex-wrap sm:flex-nowrap">
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h4 className="font-xian text-sm font-bold text-[#fff4d9]">
                    {selectedNode.location.name}
                  </h4>
                  <span className="text-[11px] text-[#b8a996]">
                    · {selectedNode.location.regionTag}
                  </span>
                  {(selectedNode.location.id === 'imperial_palace' ||
                    selectedNode.location.id === 'royal_bedchamber') && (
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-[2px] bg-[#36240e] border border-[#e8bc58] text-[#ffe599]">
                      เขตพระราชฐาน
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2 text-[11px] mt-1.5 flex-wrap">
                  <span
                    className={`px-1.5 py-0.5 rounded-[2px] border font-semibold ${
                      DANGER_BADGE[selectedNode.location.dangerLevel] || ''
                    }`}
                  >
                    {selectedNode.location.dangerLevel}
                  </span>
                  <span className="font-num font-bold text-[#9ff7f0] bg-[#122d34] px-1.5 py-0.5 rounded-[2px] border border-[#4ca9a6]/65">
                    ปราณ {Math.round(selectedNode.location.qiMultiplier * 100)}%
                  </span>
                </div>
              </div>

              {selectedNode.isHere ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[3px] border border-[#5eead4]/75 bg-[#12373d] text-[#c8fff9] text-xs font-bold shrink-0">
                  <PixelCheckIcon className="w-3.5 h-3.5" />
                  อยู่ที่นี่แล้ว
                </span>
              ) : selectedNode.unlocked ? (
                <button
                  type="button"
                  disabled={isTraveling}
                  onClick={() => onTravel(selectedNode.location.id)}
                  className="xian-btn-crimson min-h-[38px] px-3.5 font-xian text-xs font-bold flex items-center gap-1.5 shrink-0 cursor-pointer"
                >
                  <PixelNavigationIcon className="w-3.5 h-3.5" />
                  {isTraveling ? 'กำลังเดินทาง...' : 'เดินทางไปที่นี่'}
                </button>
              ) : (
                <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[3px] bg-[#140f0e] border border-[#54453a] text-[11px] font-semibold text-[#b8a996] shrink-0">
                  <PixelLockIcon className="w-3.5 h-3.5 shrink-0" />
                  {selectedNode.lockReason}
                </span>
              )}
            </div>

            <p className="text-xs text-[#dfd3c0] mt-2 leading-relaxed">
              {selectedNode.location.description}
            </p>

            <div className="mt-2 text-[11px] text-[#b8a996]">
              จุดเด่นประจำถิ่น: {selectedNode.location.specialties.join(' · ')}
            </div>

            {selectedNode.unlocked && selectedNode.expedition && (
              <div className="mt-2.5 pt-2.5 border-t border-[#42352c] flex items-center justify-between gap-2 flex-wrap sm:flex-nowrap">
                <div className="min-w-0">
                  <div className="font-xian text-xs font-bold text-[#ffe394] truncate">
                    {selectedNode.expedition.questTitle}
                  </div>
                  <div className="text-[11px] text-[#b8a996] truncate">
                    {selectedNode.expedition.questSubtitle}
                  </div>
                </div>
                <button
                  type="button"
                  disabled={isTraveling}
                  onClick={() => onStartExpedition(selectedNode.expedition!)}
                  className="xian-btn min-h-[36px] px-3 text-xs font-bold text-[#9ff7f0] flex items-center gap-1.5 shrink-0 cursor-pointer whitespace-nowrap"
                >
                  <PixelCompassIcon className="w-3.5 h-3.5 text-[#f0cc75]" />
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
              className={`p-3.5 transition-colors ${
                isHere
                  ? 'xian-card-selected'
                  : unlocked
                    ? 'xian-card'
                    : 'xian-card opacity-70'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h4 className="font-xian text-sm font-bold text-[#fff4d9]">{loc.name}</h4>
                    <span className="text-[11px] text-[#b8a996]">· {loc.regionTag}</span>
                    {(loc.id === 'imperial_palace' || loc.id === 'royal_bedchamber') && (
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-[2px] bg-[#36240e] border border-[#e8bc58] text-[#ffe599]">
                        เขตพระราชฐาน
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 text-[11px] mt-0.5">
                    <span className={`font-semibold ${DANGER_COLOR[loc.dangerLevel]}`}>
                      {loc.dangerLevel}
                    </span>
                    <span className="text-[#6e5d4e]">·</span>
                    <span className="font-num font-semibold text-[#82ece4]">
                      ปราณ {Math.round(loc.qiMultiplier * 100)}%
                    </span>
                  </div>
                </div>

                {isHere ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[3px] border border-[#5eead4]/75 bg-[#12373d] text-[#c8fff9] text-xs font-bold shrink-0">
                    <PixelCheckIcon className="w-3.5 h-3.5" />
                    อยู่ที่นี่
                  </span>
                ) : unlocked ? (
                  <button
                    type="button"
                    disabled={isTraveling}
                    onClick={() => onTravel(loc.id)}
                    className="xian-btn-crimson min-h-[38px] px-3 font-xian text-xs font-bold flex items-center gap-1.5 shrink-0 cursor-pointer"
                  >
                    <PixelNavigationIcon className="w-3.5 h-3.5" />
                    เดินทาง
                  </button>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#a99886] shrink-0 text-right">
                    <PixelLockIcon className="w-3.5 h-3.5 shrink-0" />
                    {lockReason}
                  </span>
                )}
              </div>

              <p className="text-xs text-[#dfd3c0] mt-1.5 leading-relaxed">{loc.description}</p>

              <div className="mt-2 text-[11px] text-[#b8a996]">
                จุดเด่น: {loc.specialties.join(' · ')}
              </div>

              {unlocked && expedition && (
                <div className="mt-2.5 pt-2.5 border-t border-[#42352c] flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-xian text-xs font-bold text-[#ffe394] truncate">
                      {expedition.questTitle}
                    </div>
                    <div className="text-[11px] text-[#b8a996] truncate">
                      {expedition.questSubtitle}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={isTraveling}
                    onClick={() => onStartExpedition(expedition)}
                    className="xian-btn min-h-[36px] px-3 text-xs font-bold text-[#9ff7f0] flex items-center gap-1.5 shrink-0 cursor-pointer whitespace-nowrap"
                  >
                    <PixelCompassIcon className="w-3.5 h-3.5 text-[#f0cc75]" />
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
