import React, { useMemo, useState } from 'react';
import imperialProvincesMapUrl from '../../assets/images/imperial_provinces_legacy_map_1798336902459.jpg';
import {
  FIEF_BUILDING_DEFS,
  LEGACY_PROVINCES,
  LEGACY_PROVINCE_ROUTES,
  MAX_CLAN_FIEFS,
  getLegacyProvinceDef,
  getMilitaryRankMeta,
} from '../../data/houseOfLegacyData';
import {
  ensureHouseOfLegacyState,
  getClanFiefs,
  getControlledGuardSeatsCount,
  getFiefTroopCap,
} from '../../engine/houseOfLegacyEngine';
import type { GameState, LegacyProvinceFaction, LegacyProvinceId } from '../../types/game';
import type { HouseOfLegacyHandlers } from './legacyActionsType';

interface LegacyProvincesMapViewProps {
  gameState: GameState;
  legacyActions?: HouseOfLegacyHandlers;
  compact?: boolean;
}

const FACTION_LABEL: Record<LegacyProvinceFaction, string> = {
  imperial: 'ราชสำนัก',
  rebel: 'กบฏยึดครอง',
  clan: 'ศักดินาตระกูล',
};

const FACTION_PIN_STYLE: Record<LegacyProvinceFaction, string> = {
  imperial: 'bg-[#B37A1E] border-[#FFF5D6] text-[#FFF9EB]',
  rebel: 'bg-[#A62E2E] border-[#FFE4D6] text-[#FFF5F5]',
  clan: 'bg-[#1D6B52] border-[#E3FAF0] text-white',
};

const FACTION_TEXT_CLASS: Record<LegacyProvinceFaction, string> = {
  imperial: 'text-[#8C5B12]',
  rebel: 'text-[#9E2A2B]',
  clan: 'text-[#1E5B45]',
};

export const LegacyProvincesMapView: React.FC<LegacyProvincesMapViewProps> = ({
  gameState,
  legacyActions,
  compact = false,
}) => {
  const legacy = useMemo(() => ensureHouseOfLegacyState(gameState), [gameState]);
  const [selectedId, setSelectedId] = useState<LegacyProvinceId>(
    legacy.activeCrisis && !legacy.activeCrisis.resolved
      ? legacy.activeCrisis.provinceId
      : 'imperial_capital'
  );
  const [selectedMemberId, setSelectedMemberId] = useState<string>(
    legacy.clanMembers[0]?.id || 'clan_player'
  );
  const [claimFiefChecked, setClaimFiefChecked] = useState<boolean>(true);
  const [zoomed, setZoomed] = useState<boolean>(false);

  const isMonarch =
    Boolean(gameState.royalSuccession?.isRoyal) &&
    (gameState.royalSuccession?.royalRole === 'emperor' ||
      gameState.royalSuccession?.royalRole === 'empress');

  const selectedProv = useMemo(
    () => legacy.provinces.find((p) => p.id === selectedId) || legacy.provinces[0],
    [legacy.provinces, selectedId]
  );
  const selectedDef = getLegacyProvinceDef(selectedProv.id);

  const activeMember = useMemo(
    () => legacy.clanMembers.find((m) => m.id === selectedMemberId) || legacy.clanMembers[0],
    [legacy.clanMembers, selectedMemberId]
  );

  const imperialCount = legacy.provinces.filter((p) => p.faction === 'imperial').length;
  const rebelCount = legacy.provinces.filter((p) => p.faction === 'rebel').length;
  const clanFiefs = getClanFiefs(legacy);
  const guardSeatsCount = getControlledGuardSeatsCount(legacy);

  const canActiveMemberClaimFief =
    clanFiefs.length < MAX_CLAN_FIEFS &&
    (getMilitaryRankMeta(activeMember.militaryRank).canClaimFief ||
      (gameState.officialRank > 0 && gameState.officialRank <= 4));

  // Adjacent clan fiefs that can launch a conquest campaign into the selected province
  const adjacentClanFiefs = useMemo(() => {
    if (!legacy.rebellionDeclared || selectedProv.faction === 'clan') return [];
    return clanFiefs.filter((fief) => getLegacyProvinceDef(fief.id).neighbors.includes(selectedProv.id));
  }, [legacy.rebellionDeclared, selectedProv.faction, selectedProv.id, clanFiefs]);

  const [launchFromId, setLaunchFromId] = useState<LegacyProvinceId | ''>('');
  const effectiveLaunchFromId =
    adjacentClanFiefs.some((f) => f.id === launchFromId)
      ? (launchFromId as LegacyProvinceId)
      : adjacentClanFiefs[0]?.id || '';

  return (
    <div className="space-y-3" data-testid="legacy-provinces-map">
      {/* Empire strategic KPI strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        <div className="rounded-[4px] border border-[#D4C5A3] bg-[#FBF7EC] px-2.5 py-2">
          <div className="text-[11px] text-[#6E5C3E]">มณฑลราชสำนัก / กบฏ</div>
          <div className="text-sm font-bold font-num text-[#1D2420] mt-0.5">
            <span className="text-[#8C5B12]">{imperialCount}</span>
            <span className="text-[#9AA39D] mx-1">/</span>
            <span className="text-[#9E2A2B]">{rebelCount} กบฏ</span>
          </div>
        </div>
        <div className="rounded-[4px] border border-[#B8D8C8] bg-[#F2FAF5] px-2.5 py-2">
          <div className="text-[11px] text-[#2F5B49]">เมืองศักดินาตระกูล</div>
          <div className="text-sm font-bold font-num text-[#1E5B45] mt-0.5">
            {clanFiefs.length} / {legacy.rebellionDeclared ? 9 : MAX_CLAN_FIEFS} เมือง
          </div>
        </div>
        <div className="rounded-[4px] border border-[#DFC078] bg-[#FEF9EC] px-2.5 py-2">
          <div className="text-[11px] text-[#7A591A]">แม่ทัพชุดทอง</div>
          <div className="text-sm font-bold font-num text-[#8C5B12] mt-0.5">
            {guardSeatsCount} / 12 กอง
          </div>
        </div>
        <div className="rounded-[4px] border border-[#C9D6CF] bg-[#F6F9F6] px-2.5 py-2">
          <div className="text-[11px] text-[#55605A]">เสบียง / อิทธิพล</div>
          <div className="text-sm font-bold font-num text-[#1D2420] mt-0.5">
            {legacy.grain.toLocaleString('th-TH')} · {legacy.courtClout}/100
          </div>
        </div>
      </div>

      {/* Illustrated Strategic Provinces Map Frame */}
      <div className="rounded-[4px] border-2 border-[#2C6B59] bg-[#E8DFC8] shadow-sm overflow-hidden">
        <div className="px-2.5 py-1.5 bg-[#1D3C32] text-[#EDF5F0] flex items-center justify-between gap-2 flex-wrap text-[11px]">
          <div className="flex items-center gap-3 flex-wrap">
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-[#D99B26] border border-white inline-block" />
              ราชสำนัก ({imperialCount})
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-[#C0392B] border border-white inline-block" />
              กบฏยึดครอง ({rebelCount})
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-[#10B981] border border-white inline-block" />
              ศักดินาตระกูล ({clanFiefs.length})
            </span>
          </div>
          <button
            type="button"
            onClick={() => setZoomed((z) => !z)}
            className="px-2 py-0.5 rounded-[2px] border border-[#6EA692] bg-[#264D40] text-[#EDF5F0] font-semibold hover:bg-[#316353] cursor-pointer"
          >
            {zoomed ? 'พอดีกรอบ' : 'ขยายแผนที่'}
          </button>
        </div>

        <div className={zoomed ? 'overflow-x-auto bg-[#DFD5BC]' : 'overflow-hidden bg-[#DFD5BC]'}>
          <div
            className={`relative select-none ${
              zoomed ? 'w-[760px] sm:w-[880px] aspect-[16/9]' : 'w-full aspect-[16/9]'
            }`}
          >
            <img
              src={imperialProvincesMapUrl}
              alt="แผนที่มณฑลและศึกกบฏทั้ง 9 แคว้น"
              className="w-full h-full object-cover block"
              draggable={false}
            />

            {/* Strategic roads overlay */}
            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              className="absolute inset-0 w-full h-full pointer-events-none"
              aria-hidden="true"
            >
              {LEGACY_PROVINCE_ROUTES.map(([fromId, toId]) => {
                const a = getLegacyProvinceDef(fromId);
                const b = getLegacyProvinceDef(toId);
                const isSelectedLink = fromId === selectedProv.id || toId === selectedProv.id;
                return (
                  <line
                    key={`${fromId}-${toId}`}
                    x1={a.xPct}
                    y1={a.yPct}
                    x2={b.xPct}
                    y2={b.yPct}
                    stroke={isSelectedLink ? '#FFF4C2' : '#4A3621'}
                    strokeOpacity={isSelectedLink ? 0.92 : 0.45}
                    strokeWidth={isSelectedLink ? 0.65 : 0.35}
                    strokeDasharray={isSelectedLink ? '1.6 0.9' : '1.1 1.1'}
                  />
                );
              })}
            </svg>

            {/* 9 Interactive Province Markers */}
            {legacy.provinces.map((prov) => {
              const def = getLegacyProvinceDef(prov.id);
              const isSelected = prov.id === selectedProv.id;
              return (
                <button
                  key={prov.id}
                  type="button"
                  onClick={() => setSelectedId(prov.id)}
                  aria-label={`${def.name} (${FACTION_LABEL[prov.faction]}, ทหาร ${prov.garrison.toLocaleString('th-TH')} นาย)`}
                  aria-pressed={isSelected}
                  style={{ left: `${def.xPct}%`, top: `${def.yPct}%` }}
                  className="absolute -translate-x-1/2 -translate-y-1/2 group focus:outline-none cursor-pointer z-10"
                >
                  {prov.isRebellionFlashpoint && prov.faction === 'rebel' && (
                    <span
                      className="absolute -inset-2 rounded-full bg-[#DC2626]/40 animate-ping pointer-events-none"
                      aria-hidden="true"
                    />
                  )}
                  <span
                    className={`relative flex items-center justify-center w-7 h-7 sm:w-8 sm:h-8 rounded-full border-2 shadow-md transition-transform ${
                      FACTION_PIN_STYLE[prov.faction]
                    } ${isSelected ? 'scale-115 ring-2 ring-[#FFF4B8] ring-offset-1 ring-offset-[#1D3C32]' : 'group-hover:scale-110'}`}
                  >
                    <span className="text-[11px] sm:text-xs font-bold leading-none">
                      {def.isCapital ? 'วัง' : prov.faction === 'rebel' ? 'ศึก' : prov.faction === 'clan' ? 'จวน' : 'เมือง'}
                    </span>
                  </span>

                  <span
                    className={`mt-0.5 px-1.5 py-0.5 rounded-[2px] text-[10px] sm:text-[11px] font-bold whitespace-nowrap shadow-sm border block leading-tight ${
                      isSelected
                        ? 'bg-[#17332A] text-[#FFF7D6] border-[#E8C66B]'
                        : prov.faction === 'rebel'
                        ? 'bg-[#6E1C1C]/95 text-[#FFEAEA] border-[#E29090]'
                        : prov.faction === 'clan'
                        ? 'bg-[#174A38]/95 text-[#E8FFF5] border-[#77CFAF]'
                        : 'bg-[#FAF5E4]/95 text-[#2C2416] border-[#BDA982]'
                    }`}
                  >
                    {def.name}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Selected Province Command Card */}
      <div className="rounded-[4px] border-2 border-[#C7D3CC] bg-white p-3 space-y-3 shadow-xs">
        <div className="flex items-start justify-between gap-2 flex-wrap">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h4 className="text-sm font-bold text-[#1D2420]">
                {selectedDef.name} <span className="text-xs font-normal text-[#6F7B74]">({selectedDef.chineseTitle})</span>
              </h4>
              <span className={`text-xs font-bold ${FACTION_TEXT_CLASS[selectedProv.faction]}`}>
                · {FACTION_LABEL[selectedProv.faction]}
              </span>
              {selectedProv.rebelName && selectedProv.faction === 'rebel' && (
                <span className="text-xs font-semibold text-[#9E2A2B]">({selectedProv.rebelName})</span>
              )}
            </div>
            <p className="text-xs text-[#55605A] mt-0.5">{selectedDef.description}</p>
          </div>
        </div>

        {/* Province stats grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
          <div className="rounded-[3px] bg-[#F6F9F6] border border-[#DCE5DF] px-2.5 py-1.5">
            <div className="text-[11px] text-[#647069]">กำลังพลประจำมณฑล</div>
            <div className="font-num font-bold text-[#1D2420] mt-0.5">
              {selectedProv.garrison.toLocaleString('th-TH')} นาย
            </div>
          </div>
          <div className="rounded-[3px] bg-[#F6F9F6] border border-[#DCE5DF] px-2.5 py-1.5">
            <div className="text-[11px] text-[#647069]">ความพร้อมรบ</div>
            <div className="font-num font-bold text-[#1D2420] mt-0.5">{selectedProv.training}/100</div>
          </div>
          <div className="rounded-[3px] bg-[#F6F9F6] border border-[#DCE5DF] px-2.5 py-1.5">
            <div className="text-[11px] text-[#647069]">ความมั่งคั่ง / ความไม่สงบ</div>
            <div className="font-num font-bold text-[#1D2420] mt-0.5">
              {selectedProv.prosperity} / <span className={selectedProv.unrest >= 50 ? 'text-[#9E2A2B]' : ''}>{selectedProv.unrest}</span>
            </div>
          </div>
          <div className="rounded-[3px] bg-[#F6F9F6] border border-[#DCE5DF] px-2.5 py-1.5">
            <div className="text-[11px] text-[#647069]">ภาษีฐาน / จำนวนอำเภอ</div>
            <div className="font-num font-bold text-[#1D2420] mt-0.5">
              {selectedDef.baseTax} ตำลึง · {selectedDef.counties} อำเภอ
            </div>
          </div>
        </div>

        {/* Context-sensitive commands */}
        {legacyActions && selectedProv.faction === 'rebel' && (
          <div className="rounded-[4px] border border-[#E5B8B8] bg-[#FDF5F5] p-2.5 space-y-2.5">
            <div className="text-xs font-bold text-[#8A1F1F]">
              {isMonarch
                ? `คำสั่งจักรพรรดิ: จัดการศึกกบฏ ณ ${selectedDef.name}`
                : `คำสั่งตระกูล: เลือกท่าทีต่อศึกกบฏ ณ ${selectedDef.name}`}
            </div>

            {isMonarch ? (
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() =>
                    legacyActions.onEmperorManageRebellion({
                      provinceId: selectedProv.id,
                      action: 'suppress',
                    })
                  }
                  className="min-h-[36px] px-3 py-1.5 rounded-[3px] bg-[#9E2A2B] hover:bg-[#822021] text-white text-xs font-bold border border-[#631516] cursor-pointer"
                >
                  ส่งทัพหลวงปราบกบฏ (-280 พระคลัง)
                </button>
                <button
                  type="button"
                  onClick={() =>
                    legacyActions.onEmperorManageRebellion({
                      provinceId: selectedProv.id,
                      action: 'pacify_recruit',
                    })
                  }
                  className="min-h-[36px] px-3 py-1.5 rounded-[3px] bg-[#2C6B59] hover:bg-[#225546] text-white text-xs font-bold border border-[#163B30] cursor-pointer"
                >
                  นิรโทษกรรมและเกณฑ์กบฏเข้าทัพหลวง (-360 พระคลัง)
                </button>
              </div>
            ) : (
              <div className="space-y-2">
                <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                  <label htmlFor={`legacy-cmd-${compact ? 'c' : 'm'}`} className="text-xs font-semibold text-[#3C2E2E] shrink-0">
                    เลือกผู้แทนตระกูลออกศึก:
                  </label>
                  <select
                    id={`legacy-cmd-${compact ? 'c' : 'm'}`}
                    value={activeMember.id}
                    onChange={(e) => setSelectedMemberId(e.target.value)}
                    className="flex-1 min-h-[34px] px-2 text-xs rounded-[3px] border border-[#C9B6B6] bg-white text-[#1D2420]"
                  >
                    {legacy.clanMembers.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name} ({getMilitaryRankMeta(m.militaryRank).name} · รบ {m.might} · ปัญญา {m.wisdom})
                      </option>
                    ))}
                  </select>
                </div>

                <label className="flex items-center gap-2 text-xs text-[#3C2E2E] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={claimFiefChecked}
                    onChange={(e) => setClaimFiefChecked(e.target.checked)}
                    disabled={!canActiveMemberClaimFief}
                    className="rounded"
                  />
                  <span>
                    ขอรับ "{selectedDef.name}" เป็นเมืองศักดินาของตระกูลหากชนะ{' '}
                    {canActiveMemberClaimFief
                      ? '(พร้อมขอรับเมืองศักดินา + บรรดาศักดิ์ป๋อ/โหว/กง)'
                      : '(ต้องเป็นแม่ทัพเซวียนเวย หรือขุนนางขั้น 4 ขึ้นไป และครองศักดินาไม่เกิน 3 เมือง)'}
                  </span>
                </label>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      legacyActions.onDispatchRebellion({
                        provinceId: selectedProv.id,
                        clanMemberId: activeMember.id,
                        side: 'suppress',
                        claimFief: claimFiefChecked && canActiveMemberClaimFief,
                      })
                    }
                    className="min-h-[36px] px-3 py-1.5 rounded-[3px] bg-[#2C6B59] hover:bg-[#225546] text-white text-xs font-bold border border-[#163B30] cursor-pointer"
                  >
                    ส่งคนตระกูลช่วยราชสำนักปราบกบฏ (-85 ตำลึง)
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      legacyActions.onDispatchRebellion({
                        provinceId: selectedProv.id,
                        clanMemberId: activeMember.id,
                        side: 'aid_rebel',
                      })
                    }
                    className="min-h-[36px] px-3 py-1.5 rounded-[3px] bg-[#7A3528] hover:bg-[#61271D] text-white text-xs font-bold border border-[#491B13] cursor-pointer"
                  >
                    แอบส่งคน/เสบียงช่วยกบฏ (-90 ตำลึง · +พันธมิตรกบฏ)
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Clan Fief quick management right from map */}
        {legacyActions && selectedProv.faction === 'clan' && (
          <div className="rounded-[4px] border border-[#96C7AE] bg-[#F1FAF5] p-2.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="text-xs font-bold text-[#1E5B45]">
                บริหารเมืองศักดินา {selectedDef.name} (เพดานทัพ {getFiefTroopCap(legacy, selectedProv).toLocaleString('th-TH')} นาย)
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => legacyActions.onConscriptFiefArmy(selectedProv.id, 2500)}
                  className="min-h-[34px] px-2.5 py-1 rounded-[3px] bg-[#2C6B59] hover:bg-[#215244] text-white text-xs font-bold border border-[#163B30] cursor-pointer"
                >
                  เกณฑ์ทหาร +2,500 นาย
                </button>
                <button
                  type="button"
                  onClick={() => legacyActions.onDrillClanArmy(selectedProv.id)}
                  className="min-h-[34px] px-2.5 py-1 rounded-[3px] bg-[#8C5B12] hover:bg-[#70470C] text-white text-xs font-bold border border-[#543407] cursor-pointer"
                >
                  ฝึกกองทัพ (-75 ตำลึง)
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {FIEF_BUILDING_DEFS.map((b) => {
                const lv = selectedProv.buildings[b.key];
                const cost = Math.round(b.baseSilverCost * (1 + (lv - 1) * 0.55));
                const maxed = lv >= b.maxLevel;
                return (
                  <button
                    key={b.key}
                    type="button"
                    disabled={maxed}
                    onClick={() => legacyActions.onUpgradeFiefBuilding(selectedProv.id, b.key)}
                    className={`text-left p-2 rounded-[3px] border text-xs transition-colors ${
                      maxed
                        ? 'bg-[#E8EFEA] border-[#C5D3CB] text-[#6F7E76] cursor-not-allowed'
                        : 'bg-white border-[#B9D4C5] hover:border-[#2C6B59] text-[#1D2420] cursor-pointer'
                    }`}
                  >
                    <div className="font-bold truncate">{b.name}</div>
                    <div className="font-num text-[11px] text-[#2C6B59] mt-0.5">
                      ระดับ {lv}/{b.maxLevel} {maxed ? '· เต็ม' : `· อัป ${cost} ต.`}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Armed Rebellion Conquest Attack Panel */}
        {legacyActions && legacy.rebellionDeclared && selectedProv.faction !== 'clan' && (
          <div className="rounded-[4px] border border-[#DFC078] bg-[#FFF9EB] p-2.5 space-y-2">
            <div className="text-xs font-bold text-[#8C5B12]">
              ศึกชิงแผ่นดิน: ยกทัพตียึด {selectedDef.name}
            </div>
            {adjacentClanFiefs.length === 0 ? (
              <p className="text-xs text-[#6B5A3A]">
                ยังไม่มีมณฑลของตระกูลที่ติดกับ {selectedDef.name} โปรดยึดมณฑลข้างเคียงก่อน ({selectedDef.neighbors.map((n) => getLegacyProvinceDef(n).name).join(', ')})
              </p>
            ) : (
              <div className="flex flex-col sm:flex-row gap-2 sm:items-center">
                <select
                  aria-label="เลือกเมืองต้นทางยกทัพ"
                  value={effectiveLaunchFromId}
                  onChange={(e) => setLaunchFromId(e.target.value as LegacyProvinceId)}
                  className="min-h-[34px] px-2 text-xs rounded-[3px] border border-[#D4B878] bg-white text-[#1D2420]"
                >
                  {adjacentClanFiefs.map((f) => (
                    <option key={f.id} value={f.id}>
                      ยกทัพจาก {getLegacyProvinceDef(f.id).name} ({f.garrison.toLocaleString('th-TH')} นาย)
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() =>
                    effectiveLaunchFromId &&
                    legacyActions.onLaunchConquest({
                      fromProvinceId: effectiveLaunchFromId,
                      targetProvinceId: selectedProv.id,
                      clanMemberId: activeMember.id,
                    })
                  }
                  className="min-h-[36px] px-3 py-1.5 rounded-[3px] bg-[#A62E2E] hover:bg-[#8A2323] text-white text-xs font-bold border border-[#691717] cursor-pointer shrink-0"
                >
                  เปิดศึกตี {selectedDef.name} (-90 เสบียง)
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
