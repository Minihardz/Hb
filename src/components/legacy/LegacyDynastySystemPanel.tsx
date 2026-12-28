import React, { useMemo, useState } from 'react';
import {
  CONQUEST_PROVINCES_REQUIRED,
  FIEF_BUILDING_DEFS,
  GOLDEN_GUARD_COUP_THRESHOLD,
  LEGACY_CIVIL_HIERARCHY_GUIDE,
  LEGACY_MILITARY_RANKS,
  LEGACY_NOBLE_TITLES,
  MAX_CLAN_FIEFS,
  ROYAL_GUARD_COMMANDER_SEATS,
  getLegacyProvinceDef,
  getMilitaryRankMeta,
  getNobleTitleMeta,
} from '../../data/houseOfLegacyData';
import {
  ensureHouseOfLegacyState,
  getClanFiefs,
  getControlledGuardSeatsCount,
  getDualDynastyReadiness,
  getFiefTroopCap,
  getHighestClanNobleTitle,
} from '../../engine/houseOfLegacyEngine';
import type { GameState } from '../../types/game';
import type { HouseOfLegacyHandlers } from './legacyActionsType';
import { LegacyProvincesMapView } from './LegacyProvincesMapView';

interface LegacyDynastySystemPanelProps {
  gameState: GameState;
  legacyActions?: HouseOfLegacyHandlers;
}

type LegacyDeskTab = 'map_rebellion' | 'fiefs' | 'clan_exams' | 'guards_dynasty';

export const LegacyDynastySystemPanel: React.FC<LegacyDynastySystemPanelProps> = ({
  gameState,
  legacyActions,
}) => {
  const legacy = useMemo(() => ensureHouseOfLegacyState(gameState), [gameState]);
  const readiness = useMemo(() => getDualDynastyReadiness(gameState), [gameState]);
  const [subTab, setSubTab] = useState<LegacyDeskTab>('map_rebellion');
  const [guardMemberId, setGuardMemberId] = useState<string>(() => {
    const avail = legacy.clanMembers.find((m) => !m.assignedGuardSeatId);
    return avail?.id || legacy.clanMembers[0]?.id || 'clan_player';
  });
  const [dynastyNameInput, setDynastyNameInput] = useState<string>('');
  const [nameError, setNameError] = useState<string | null>(null);

  const clanFiefs = getClanFiefs(legacy);
  const highestNoble = getHighestClanNobleTitle(legacy);
  const highestNobleMeta = getNobleTitleMeta(highestNoble);
  const seatsControlled = getControlledGuardSeatsCount(legacy);
  const availableGuardCandidates = legacy.clanMembers.filter((m) => !m.assignedGuardSeatId);
  const effectiveGuardMemberId = availableGuardCandidates.some((m) => m.id === guardMemberId)
    ? guardMemberId
    : availableGuardCandidates[0]?.id || '';

  const isMonarch =
    Boolean(gameState.royalSuccession?.isRoyal) &&
    (gameState.royalSuccession?.royalRole === 'emperor' ||
      gameState.royalSuccession?.royalRole === 'empress');

  const handleProclaim = (path: 'conquest' | 'court_coup') => {
    const trimmed = dynastyNameInput.trim();
    if (!trimmed) {
      setNameError('กรุณาตั้งชื่อราชวงศ์ใหม่ก่อนประกาศสถาปนา');
      return;
    }
    setNameError(null);
    legacyActions?.onEstablishLegacyDynasty({ path, dynastyName: trimmed });
  };

  return (
    <section
      className="rounded-[6px] border-2 border-[#2C6B59] bg-[#F7FBF8] p-3 sm:p-3.5 space-y-3 shadow-sm"
      data-testid="house-of-legacy-panel"
    >
      {/* Panel Header */}
      <div className="flex items-start justify-between gap-2 flex-wrap border-b border-[#D4E2DA] pb-2.5">
        <div>
          <h3 className="text-sm sm:text-base font-bold text-[#173B2E]">
            มหาตระกูลและการปกครองมณฑล ({legacy.clanName})
          </h3>
          <p className="text-xs text-[#4F6158] mt-0.5">
            บรรดาศักดิ์สูงสุด: <span className="font-bold text-[#8C5B12]">{highestNobleMeta.name}</span>
            <span className="mx-1.5 text-[#9AA8A0]">·</span>
            พันธมิตรกบฏ: <span className="font-num font-bold text-[#9E2A2B]">{legacy.rebelAlliance}/100</span>
            <span className="mx-1.5 text-[#9AA8A0]">·</span>
            อิทธิพลราชสำนัก: <span className="font-num font-bold text-[#1E5B45]">{legacy.courtClout}/100</span>
          </p>
        </div>
        {legacy.rebellionDeclared && (
          <span className="px-2 py-0.5 rounded-[3px] bg-[#9E2A2B] text-white text-[11px] font-bold">
            กำลังก่อกบฏชิงแผ่นดิน
          </span>
        )}
      </div>

      {/* Sub-navigation */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5" role="tablist" aria-label="หมวดระบบตระกูลและศักดินา">
        {[
          { id: 'map_rebellion' as const, label: 'แผนที่และศึกกบฏ' },
          { id: 'fiefs' as const, label: `ศักดินา (${clanFiefs.length}/${legacy.rebellionDeclared ? 9 : MAX_CLAN_FIEFS})` },
          { id: 'clan_exams' as const, label: `ตระกูล · สอบ (${legacy.clanMembers.length})` },
          { id: 'guards_dynasty' as const, label: `แม่ทัพชุดทอง (${seatsControlled}/12)` },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={subTab === tab.id}
            onClick={() => setSubTab(tab.id)}
            className={`min-h-[34px] px-2 py-1 text-[11px] sm:text-xs font-bold rounded-[3px] border-2 text-center leading-tight transition-colors cursor-pointer ${
              subTab === tab.id
                ? 'bg-[#2C6B59] border-[#163B30] text-white'
                : 'bg-white border-[#C9D8D0] text-[#2F4339] hover:border-[#2C6B59]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB 1: Map & Rebellion Crises */}
      {subTab === 'map_rebellion' && (
        <div className="space-y-3">
          {legacy.activeCrisis && !legacy.activeCrisis.resolved && (
            <div className="rounded-[4px] border-2 border-[#D98888] bg-[#FDF1F1] p-2.5 text-xs">
              <div className="font-bold text-[#8E1E1E]">
                แจ้งเหตุศึกกบฏ: {legacy.activeCrisis.rebelName} ยึดครอง {getLegacyProvinceDef(legacy.activeCrisis.provinceId).name}
              </div>
              <p className="text-[#5C2B2B] mt-0.5">
                {isMonarch
                  ? 'กดเลือกมณฑลที่เกิดกบฏบนแผนที่ด้านล่าง เพื่อส่งทัพหลวงปราบหรือเกลี้ยกล่อมเกณฑ์ทหารเข้าทัพหลวง'
                  : 'กดเลือกมณฑลสีแดงบนแผนที่ด้านล่างเพื่อส่งคนในตระกูลไปช่วยราชสำนักปราบกบฏ (เลื่อนยศทหารและขอรับเมืองศักดินา) หรือแอบส่งคนและเสบียงไปช่วยกบฏ'}
              </p>
            </div>
          )}

          <LegacyProvincesMapView gameState={gameState} legacyActions={legacyActions} compact />

          {legacy.campaignLogs.length > 0 && (
            <div className="rounded-[4px] border border-[#D4E0D9] bg-white p-2.5 space-y-1.5">
              <div className="text-xs font-bold text-[#1D2420]">บันทึกศึกล่าสุดของมณฑล</div>
              <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                {legacy.campaignLogs.slice(0, 6).map((log) => (
                  <div key={log.id} className="text-xs border-l-2 border-[#2C6B59] pl-2 py-0.5">
                    <div className="font-bold text-[#1D2420]">
                      ปี {log.year} ด.{log.month} · {log.title}
                    </div>
                    <div className="text-[#526058]">{log.detail}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: Fiefs & Private Armies */}
      {subTab === 'fiefs' && (
        <div className="space-y-3">
          <div className="rounded-[4px] border border-[#DFC078] bg-[#FFFDF5] p-3 space-y-2">
            <div className="text-xs font-bold text-[#7A5614]">ขั้นบรรดาศักดิ์ขุนนางเจ้าเมือง (ศักดินาสูงสุด 3 เมืองก่อนก่อกบฏ)</div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
              {LEGACY_NOBLE_TITLES.filter((t) => t.order > 0).map((t) => {
                const achieved = getNobleTitleMeta(highestNoble).order >= t.order;
                return (
                  <div
                    key={t.id}
                    className={`rounded-[3px] border p-2 ${
                      achieved
                        ? 'bg-[#EAF7F0] border-[#2C6B59] text-[#173B2E]'
                        : 'bg-white border-[#DDD3BC] text-[#5E5748]'
                    }`}
                  >
                    <div className="font-bold">{t.name}</div>
                    <div className="text-[11px] mt-0.5">
                      กอบกู้ {t.reclaimedNeeded} มณฑล · โบนัสภาษี +{t.taxBonusPct}%
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {clanFiefs.length === 0 ? (
            <div className="rounded-[4px] border border-dashed border-[#B7C8BF] bg-white p-4 text-center space-y-1.5">
              <div className="text-sm font-bold text-[#2C3E35]">ยังไม่มีเมืองศักดินาเป็นของตระกูล</div>
              <p className="text-xs text-[#5A6B62] max-w-md mx-auto">
                ส่งสมาชิกตระกูลไปสอบบู๊หรือช่วยราชสำนักปราบกบฏจนถึงยศ "แม่ทัพเซวียนเวย (ขั้น 4)" หรือไต่เต้าขุนนางขั้น 4 ขึ้นไป แล้วติ๊กเลือก "ขอรับเป็นเมืองศักดินา" เมื่อปราบกบฏยึดมณฑลสำเร็จ
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {clanFiefs.map((fief) => {
                const def = getLegacyProvinceDef(fief.id);
                const cap = getFiefTroopCap(legacy, fief);
                const estTax = Math.round(def.baseTax * 0.45 + fief.buildings.market * 42);
                const estGrain = Math.round(def.baseGrain * 0.45 + fief.buildings.farms * 45);
                return (
                  <div key={fief.id} className="rounded-[4px] border-2 border-[#8FBFA9] bg-white p-3 space-y-2.5">
                    <div className="flex items-start justify-between gap-2 flex-wrap">
                      <div>
                        <h4 className="text-sm font-bold text-[#173B2E]">
                          {def.name} ({def.chineseTitle})
                        </h4>
                        <p className="text-xs text-[#4F6158]">
                          ภาษี +{estTax} ตำลึง/ด. · เสบียง +{estGrain}/ด. · กำลังพล{' '}
                          <span className="font-num font-bold text-[#1D2420]">
                            {fief.garrison.toLocaleString('th-TH')} / {cap.toLocaleString('th-TH')}
                          </span>{' '}
                          · พร้อมรบ {fief.training}/100
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <button
                          type="button"
                          onClick={() => legacyActions?.onConscriptFiefArmy(fief.id, 2500)}
                          className="min-h-[34px] px-2.5 py-1 rounded-[3px] bg-[#2C6B59] hover:bg-[#225546] text-white text-xs font-bold cursor-pointer"
                        >
                          เกณฑ์ทหาร +2,500
                        </button>
                        <button
                          type="button"
                          onClick={() => legacyActions?.onDrillClanArmy(fief.id)}
                          className="min-h-[34px] px-2.5 py-1 rounded-[3px] bg-[#8C5B12] hover:bg-[#70470C] text-white text-xs font-bold cursor-pointer"
                        >
                          ฝึกทัพ (-75 ต.)
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {FIEF_BUILDING_DEFS.map((b) => {
                        const lv = fief.buildings[b.key];
                        const cost = Math.round(b.baseSilverCost * (1 + (lv - 1) * 0.55));
                        const maxed = lv >= b.maxLevel;
                        return (
                          <button
                            key={b.key}
                            type="button"
                            disabled={maxed}
                            onClick={() => legacyActions?.onUpgradeFiefBuilding(fief.id, b.key)}
                            className={`text-left p-2 rounded-[3px] border text-xs ${
                              maxed
                                ? 'bg-[#EEF3F0] border-[#CBD6D0] text-[#6E7C74] cursor-not-allowed'
                                : 'bg-[#F8FCF9] border-[#B6D3C3] hover:border-[#2C6B59] text-[#1D2420] cursor-pointer'
                            }`}
                          >
                            <div className="font-bold">{b.name}</div>
                            <div className="font-num text-[11px] text-[#2C6B59] mt-0.5">
                              Lv.{lv}/{b.maxLevel} {maxed ? '(สูงสุด)' : `· ${cost} ต.`}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: Clan Roster, Civil/Military Exams & Rank Ladders */}
      {subTab === 'clan_exams' && (
        <div className="space-y-3">
          {/* Authentic House of Legacy Military & Civil Ladders */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            <div className="rounded-[4px] border border-[#C9D8D0] bg-white p-2.5 space-y-1.5">
              <div className="text-xs font-bold text-[#173B2E]">ลำดับยศสายทหาร (House of Legacy)</div>
              <div className="space-y-1 text-[11px]">
                {LEGACY_MILITARY_RANKS.filter((r) => r.order > 0).map((r) => (
                  <div key={r.id} className="flex items-center justify-between gap-2 border-b border-[#EEF3F0] pb-1 last:border-0">
                    <span className="font-bold text-[#1D2420]">
                      {r.name} ({r.chineseName})
                    </span>
                    <span className="font-num font-semibold text-[#2C6B59]">
                      คุมทัพ {r.troopCap.toLocaleString('th-TH')}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-[4px] border border-[#DFC078] bg-[#FFFDF7] p-2.5 space-y-1.5">
              <div className="text-xs font-bold text-[#7A5614]">สายขุนนางบุ๋นและการสอบหน้าพระที่นั่ง</div>
              <div className="space-y-1 text-[11px]">
                {LEGACY_CIVIL_HIERARCHY_GUIDE.map((row) => (
                  <div key={row.rankLabel} className="border-b border-[#EFE6CE] pb-1 last:border-0">
                    <span className="font-bold text-[#8C5B12]">{row.rankLabel}:</span>{' '}
                    <span className="font-semibold text-[#2C2416]">{row.title}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Clan Member Roster */}
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="text-xs font-bold text-[#1D2420]">
              ทำเนียบสมาชิกตระกูล ({legacy.clanMembers.length}/12 คน)
            </div>
            <button
              type="button"
              disabled={legacy.clanMembers.length >= 12}
              onClick={() => legacyActions?.onRecruitClanMember()}
              className={`min-h-[34px] px-3 py-1 rounded-[3px] text-xs font-bold border ${
                legacy.clanMembers.length >= 12
                  ? 'bg-[#E5ECE8] border-[#C6D2CC] text-[#7A8780] cursor-not-allowed'
                  : 'bg-[#2C6B59] hover:bg-[#225546] border-[#163B30] text-white cursor-pointer'
              }`}
            >
              รับทายาท/ญาติเข้าทำเนียบ (-120 ตำลึง)
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {legacy.clanMembers.map((m) => {
              const milMeta = getMilitaryRankMeta(m.militaryRank);
              const nobMeta = getNobleTitleMeta(m.nobleTitle);
              return (
                <div key={m.id} className="rounded-[4px] border border-[#C7D6CE] bg-white p-2.5 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-xs font-bold text-[#1D2420]">
                        {m.name} <span className="font-normal text-[#63726A]">· {m.relationLabel}</span>
                      </div>
                      <div className="text-[11px] text-[#4E5E55] mt-0.5 font-num">
                        พลังรบ {m.might} · ปัญญา {m.wisdom} · ผลงานทหาร {m.militaryMerit}
                      </div>
                      <div className="text-[11px] font-semibold text-[#1E5B45] mt-0.5">
                        ยศทหาร: {milMeta.name} (คุม {milMeta.troopCap.toLocaleString('th-TH')})
                      </div>
                      {m.civilRank > 0 && (
                        <div className="text-[11px] text-[#8C5B12]">
                          ขุนนางบุ๋นขั้น {m.civilRank} {m.civilHonor !== 'none' ? `(${m.civilHonor})` : ''}
                        </div>
                      )}
                      {m.nobleTitle !== 'none' && (
                        <div className="text-[11px] font-bold text-[#8C5B12]">บรรดาศักดิ์: {nobMeta.name}</div>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      disabled={m.civilExamDone}
                      onClick={() => legacyActions?.onClanCivilExam(m.id)}
                      className={`min-h-[30px] px-2 py-1 rounded-[3px] text-[11px] font-bold border ${
                        m.civilExamDone
                          ? 'bg-[#EEF3F0] border-[#D0DCD5] text-[#7A8780] cursor-not-allowed'
                          : 'bg-[#FFF7E2] hover:bg-[#FDECC2] border-[#D9B664] text-[#7A5614] cursor-pointer'
                      }`}
                    >
                      {m.civilExamDone ? 'สอบบุ๋นครบแล้ว' : 'ส่งสอบบุ๋นหน้าพระที่นั่ง (-80 ต.)'}
                    </button>
                    <button
                      type="button"
                      disabled={m.militaryExamTier >= 3}
                      onClick={() => legacyActions?.onClanMilitaryExam(m.id)}
                      className={`min-h-[30px] px-2 py-1 rounded-[3px] text-[11px] font-bold border ${
                        m.militaryExamTier >= 3
                          ? 'bg-[#EEF3F0] border-[#D0DCD5] text-[#7A8780] cursor-not-allowed'
                          : 'bg-[#EAF5F0] hover:bg-[#D5ECE2] border-[#78B59B] text-[#174A38] cursor-pointer'
                      }`}
                    >
                      {m.militaryExamTier >= 3
                        ? 'ผ่านสอบบู๊ครบ 3 ขั้น'
                        : `ส่งสอบบู๊ขั้น ${m.militaryExamTier + 1}`}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 4: 12 Golden-Armor Commanders & Dual-Path Dynasty Establishment */}
      {subTab === 'guards_dynasty' && (
        <div className="space-y-3.5">
          {/* 12 Golden-Armor Guard Commanders */}
          <div className="rounded-[4px] border-2 border-[#D4AF5A] bg-[#FFFDF6] p-3 space-y-2.5">
            <div className="flex items-start justify-between gap-2 flex-wrap">
              <div>
                <h4 className="text-sm font-bold text-[#7A540E]">
                  ทำเนียบแม่ทัพชุดทอง 12 กอง (12 Royal Capitol Guard Commanders)
                </h4>
                <p className="text-xs text-[#6B5730] mt-0.5">
                  แทรกซึมและส่งคนในตระกูลขึ้นคุมแม่ทัพชุดทองให้ครบอย่างน้อย{' '}
                  <span className="font-bold text-[#8C5B12]">{GOLDEN_GUARD_COUP_THRESHOLD}/12 ตำแหน่ง</span>{' '}
                  เพื่อกุมกำลังในนครหลวงและยึดอำนาจในราชสำนักได้โดยไม่ต้องยกทัพตีทุกเมือง
                </p>
              </div>
              <div className="text-right font-num">
                <div className="text-sm font-bold text-[#8C5B12]">
                  {seatsControlled} / 12 ตำแหน่ง
                </div>
                <div className="text-[11px] text-[#7A653A]">
                  {seatsControlled >= GOLDEN_GUARD_COUP_THRESHOLD ? 'พร้อมยึดอำนาจราชสำนัก!' : `ขาดอีก ${GOLDEN_GUARD_COUP_THRESHOLD - seatsControlled} กอง`}
                </div>
              </div>
            </div>

            {/* Progress bar */}
            <div className="w-full h-2.5 rounded-full bg-[#EFE4C8] overflow-hidden border border-[#DFC78B]">
              <div
                className="h-full bg-[#B37A1E] transition-all"
                style={{ width: `${Math.round((seatsControlled / 12) * 100)}%` }}
              />
            </div>

            {/* Member selector for installing into guard seats */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-2">
              <label htmlFor="guard-candidate-select" className="text-xs font-bold text-[#5C461A] shrink-0">
                เลือกคนในตระกูลเข้าดำรงตำแหน่ง:
              </label>
              {availableGuardCandidates.length === 0 ? (
                <span className="text-xs text-[#9E2A2B]">
                  สมาชิกตระกูลทุกคนรับตำแหน่งแล้ว โปรดไปแท็บ "ตระกูล · สอบบุ๋นบู๊" เพื่อรับสมาชิกเพิ่ม
                </span>
              ) : (
                <select
                  id="guard-candidate-select"
                  value={effectiveGuardMemberId}
                  onChange={(e) => setGuardMemberId(e.target.value)}
                  className="flex-1 min-h-[34px] px-2 text-xs rounded-[3px] border border-[#D4B878] bg-white text-[#1D2420]"
                >
                  {availableGuardCandidates.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} ({getMilitaryRankMeta(m.militaryRank).name} · รบ {m.might})
                    </option>
                  ))}
                </select>
              )}
            </div>

            {/* 12 Seats Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {ROYAL_GUARD_COMMANDER_SEATS.map((seatDef) => {
                const st = legacy.royalGuardSeats.find((s) => s.seatId === seatDef.id);
                const owned = Boolean(st?.controlledByClan);
                const isSenior = gameState.officialRank > 0 && gameState.officialRank <= 3;
                const effCost = isSenior ? Math.round(seatDef.silverCost * 0.72) : seatDef.silverCost;
                const effClout = isSenior ? Math.max(10, seatDef.cloutRequired - 18) : seatDef.cloutRequired;

                return (
                  <div
                    key={seatDef.id}
                    className={`rounded-[4px] border p-2 text-xs flex flex-col justify-between gap-1.5 ${
                      owned
                        ? 'bg-[#EAF7F0] border-[#2C6B59]'
                        : 'bg-white border-[#E4D5B3]'
                    }`}
                  >
                    <div>
                      <div className="font-bold text-[#1D2420] flex items-start justify-between gap-1.5 leading-snug">
                        <span>{seatDef.name}</span>
                        <span className={`text-[10px] font-bold shrink-0 ${owned ? 'text-[#1E5B45]' : 'text-[#8C6D3B]'}`}>
                          {owned ? 'คนตระกูล' : `ปีก${seatDef.wing}`}
                        </span>
                      </div>
                      <div className="text-[11px] text-[#5B665F] mt-0.5">
                        ผู้ดำรงตำแหน่ง: <span className="font-semibold text-[#1D2420]">{st?.holderName || seatDef.defaultHolder}</span>
                      </div>
                      <div className="text-[11px] font-num text-[#74623F]">
                        ทัพองครักษ์ {seatDef.troops.toLocaleString('th-TH')} นาย
                      </div>
                    </div>

                    {!owned && (
                      <button
                        type="button"
                        disabled={!effectiveGuardMemberId}
                        onClick={() =>
                          effectiveGuardMemberId &&
                          legacyActions?.onInstallGoldenGuard({
                            seatId: seatDef.id,
                            clanMemberId: effectiveGuardMemberId,
                          })
                        }
                        className="min-h-[30px] w-full px-2 py-1 rounded-[3px] bg-[#B37A1E] hover:bg-[#916114] disabled:opacity-50 text-white text-[11px] font-bold cursor-pointer"
                      >
                        ยึดตำแหน่ง ({effCost} ต. · อิทธิพล {effClout})
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Dual-Path Dynasty Founding */}
          <div className="rounded-[4px] border-2 border-[#2C6B59] bg-white p-3 space-y-3">
            <div>
              <h4 className="text-sm font-bold text-[#173B2E]">
                เส้นทางสถาปนาราชวงศ์ใหม่ 2 แบบ (House of Legacy)
              </h4>
              <p className="text-xs text-[#55605A] mt-0.5">
                เลือกสถาปนาราชวงศ์ใหม่ด้วยการกรีธาทัพก่อกบฏตีเมืองพิชิตแผ่นดิน หรือยึดอำนาจจากภายในราชสำนักผ่านแม่ทัพชุดทอง
              </p>
            </div>

            <div className="space-y-1">
              <label htmlFor="legacy-new-dynasty-name" className="block text-xs font-bold text-[#1D2420]">
                ตั้งชื่อราชวงศ์ใหม่ของท่าน:
              </label>
              <input
                id="legacy-new-dynasty-name"
                type="text"
                value={dynastyNameInput}
                onChange={(e) => {
                  setDynastyNameInput(e.target.value);
                  if (nameError) setNameError(null);
                }}
                placeholder="เช่น ต้าหลิน, เทียนซิง, หมิงเยว่..."
                className="w-full min-h-[36px] px-2.5 text-xs rounded-[3px] border border-[#B9C9C0] bg-[#FAFDFB] text-[#1D2420]"
              />
              {nameError && <p className="text-xs font-semibold text-[#A62E2E]">{nameError}</p>}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {/* Path 1: Armed Rebellion & Territorial Conquest */}
              <div className="rounded-[4px] border-2 border-[#D49898] bg-[#FFF8F8] p-3 flex flex-col justify-between gap-2.5">
                <div className="space-y-1.5">
                  <div className="text-xs font-bold text-[#8E1E1E]">
                    แบบที่ 1: ก่อกบฏยกทัพตีเมืองพิชิตแผ่นดิน
                  </div>
                  <ul className="text-xs text-[#4A2D2D] space-y-1">
                    <li>
                      {readiness.conquest.rebellionDeclared ? '✓' : '○'} ประกาศยกธงก่อกบฏชิงแผ่นดิน
                    </li>
                    <li className="font-num">
                      {readiness.conquest.controlledCount >= CONQUEST_PROVINCES_REQUIRED ? '✓' : '○'} ยึดครองมณฑลครบ{' '}
                      {readiness.conquest.controlledCount}/{CONQUEST_PROVINCES_REQUIRED} มณฑล
                    </li>
                    <li>
                      {readiness.conquest.controlsCapital ? '✓' : '○'} ยกทัพตียึด "นครหลวงจิงซือ" สำเร็จ
                    </li>
                  </ul>
                </div>

                <div className="space-y-1.5">
                  {!legacy.rebellionDeclared && !isMonarch && (
                    <button
                      type="button"
                      onClick={() => legacyActions?.onDeclareArmedRebellion()}
                      className="min-h-[36px] w-full px-3 py-1.5 rounded-[3px] bg-[#8E2A2A] hover:bg-[#711F1F] text-white text-xs font-bold cursor-pointer"
                    >
                      ประกาศยกธงก่อกบฏ (เริ่มตีเมือง)
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={!readiness.conquest.ready || isMonarch}
                    onClick={() => handleProclaim('conquest')}
                    className={`min-h-[38px] w-full px-3 py-1.5 rounded-[3px] text-xs font-bold border ${
                      readiness.conquest.ready && !isMonarch
                        ? 'bg-[#A62E2E] hover:bg-[#822020] border-[#5E1212] text-white cursor-pointer'
                        : 'bg-[#EEDDDD] border-[#D6BEBE] text-[#8E6F6F] cursor-not-allowed'
                    }`}
                  >
                    {isMonarch ? 'ทรงครองราชย์แล้ว' : 'สถาปนาราชวงศ์ (สายพิชิตแผ่นดิน)'}
                  </button>
                </div>
              </div>

              {/* Path 2: Imperial Court Usurpation via 12 Golden-Armor Commanders */}
              <div className="rounded-[4px] border-2 border-[#D4AF5A] bg-[#FFFBF0] p-3 flex flex-col justify-between gap-2.5">
                <div className="space-y-1.5">
                  <div className="text-xs font-bold text-[#7A540E]">
                    แบบที่ 2: ยึดอำนาจในราชสำนักด้วยแม่ทัพชุดทอง
                  </div>
                  <ul className="text-xs text-[#4F3D19] space-y-1">
                    <li className="font-num">
                      {readiness.courtCoup.seatsControlled >= GOLDEN_GUARD_COUP_THRESHOLD ? '✓' : '○'} คุมตำแหน่งแม่ทัพชุดทอง{' '}
                      {readiness.courtCoup.seatsControlled}/{GOLDEN_GUARD_COUP_THRESHOLD} กอง (จาก 12 กอง)
                    </li>
                    <li>
                      {readiness.courtCoup.hasHighStanding ? '✓' : '○'} มีอิทธิพลราชสำนัก ≥ 60 หรือขุนนางขั้น 3+ หรือบรรดาศักดิ์เจ้าเมือง
                    </li>
                    <li>
                      ✓ ใช้กำลังองครักษ์ชุดทองยึดพระราชวังหลวงและถอดถอนจักรพรรดิองค์เดิม
                    </li>
                  </ul>
                </div>

                <button
                  type="button"
                  disabled={!readiness.courtCoup.ready || isMonarch}
                  onClick={() => handleProclaim('court_coup')}
                  className={`min-h-[38px] w-full px-3 py-1.5 rounded-[3px] text-xs font-bold border ${
                    readiness.courtCoup.ready && !isMonarch
                      ? 'bg-[#B37A1E] hover:bg-[#8F5F14] border-[#66410A] text-white cursor-pointer'
                      : 'bg-[#EFE6CE] border-[#D9CAA4] text-[#8D7D59] cursor-not-allowed'
                  }`}
                >
                  {isMonarch ? 'ทรงครองราชย์แล้ว' : 'รัฐประหารสถาปนาราชวงศ์ (สายแม่ทัพชุดทอง)'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
