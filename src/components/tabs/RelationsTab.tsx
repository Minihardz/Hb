import React, { useMemo, useState } from 'react';
import { getItemById, getLocationById } from '../../data/lore';
import { NpcInteractionAction } from '../../engine/gameEngine';
import { FriendEntry, FriendRequestEntry, GameState, Npc } from '../../types/game';
import {
  PixelChatIcon,
  PixelCheckIcon,
  PixelClockIcon,
  PixelCloseIcon,
  PixelGiftIcon,
  PixelHandshakeIcon,
  PixelScrollIcon,
  PixelSparkleIcon,
  PixelSwordIcon,
  PixelUsersIcon,
} from '../PixelIcons';

interface RelationsTabProps {
  gameState: GameState;
  friends?: FriendEntry[];
  incomingRequests?: FriendRequestEntry[];
  outgoingRequests?: FriendRequestEntry[];
  onRespondFriendRequest?: (request: FriendRequestEntry, accept: boolean) => Promise<boolean>;
  onRemoveFriend?: (friendUid: string) => Promise<boolean>;
  onCancelFriendRequest?: (requestId: string) => Promise<boolean>;
  onScoutEncounter: () => Npc | null;
  onInteractNpc: (npcId: string, action: NpcInteractionAction, itemId?: string) => void;
  onInteractHeir: (heirId: string, action: 'nurture' | 'teach') => void;
}

type RelationFilter = 'all' | 'family' | 'allies' | 'rivals' | 'online';

function getAffinityLabel(npc: Npc): string {
  if (npc.isSpouse) return 'คู่ครองร่วมวิถี';
  if (npc.isSworn) return 'พี่น้องร่วมสาบาน';
  if (npc.isFamily) return 'สายโลหิตครอบครัว';
  if (npc.isMaster) return 'อาจารย์ผู้ประสิทธิ์วิชา';
  if (npc.isRival) return 'คู่แข่งยุทธภพ';
  if (npc.affinity >= 75) return 'ผูกพันลึกซึ้ง';
  if (npc.affinity >= 40) return 'มิตรสหายสนิท';
  if (npc.affinity >= 10) return 'คุ้นเคยดี';
  if (npc.affinity >= -10) return 'เฉยๆ';
  return 'ไม่เป็นมิตร';
}

const MiniPixelPortrait: React.FC<{ npc: Npc; sizeClass?: string }> = ({
  npc,
  sizeClass = 'w-11 h-11',
}) => {
  const hair = (npc.age ?? 22) >= 55 ? '#dce4ec' : npc.avatarHairColor || '#262b44';
  const robe = npc.avatarRobeColor || '#2c6b59';
  const frameBorder = npc.isSpouse
    ? 'border-[#b84a6a]'
    : npc.isFamily || npc.isSworn
      ? 'border-[#c8983e]'
      : npc.isRival
        ? 'border-[#b34b2e]'
        : 'border-[#9fb5aa]';

  return (
    <div
      className={`${sizeClass} rounded-[3px] border-2 ${frameBorder} bg-[#dfebe4] shrink-0 overflow-hidden shadow-inner flex items-center justify-center`}
    >
      <svg
        viewBox="0 0 16 16"
        className="w-full h-full pixelated"
        shapeRendering="crispEdges"
        aria-hidden="true"
      >
        {/* Subtle celadon portrait backdrop */}
        <rect width="16" height="16" fill="#dfebe4" />
        <rect x="0" y="12" width="16" height="4" fill="#cde0d5" />
        {/* Hair topknot / crown */}
        <rect x="6" y="1" width="4" height="2" fill={hair} />
        <rect x="7" y="1" width="2" height="1" fill="#e2b45a" />
        {/* Back & side hair */}
        <rect x="4" y="3" width="8" height="6" fill={hair} />
        {/* Face */}
        <rect x="5" y="4" width="6" height="5" fill="#f5d5b8" />
        {/* Bangs */}
        <rect x="5" y="3" width="6" height="1" fill={hair} />
        <rect x="5" y="4" width="1" height="1" fill={hair} />
        <rect x="10" y="4" width="1" height="1" fill={hair} />
        {/* Eyes & soft blush */}
        <rect x="6" y="6" width="1" height="1" fill="#1d2724" />
        <rect x="9" y="6" width="1" height="1" fill="#1d2724" />
        <rect x="5" y="7" width="1" height="1" fill="#edb5a4" />
        <rect x="10" y="7" width="1" height="1" fill="#edb5a4" />
        {/* Neck */}
        <rect x="7" y="9" width="2" height="1" fill="#e6be9c" />
        {/* Robe & crossed Xianxia collar */}
        <rect x="3" y="10" width="10" height="6" fill={robe} />
        <rect x="5" y="10" width="6" height="2" fill="#f6f9f6" fillOpacity="0.88" />
        <rect x="6" y="11" width="4" height="2" fill={robe} />
        <rect x="7" y="10" width="2" height="4" fill="#e2b45a" fillOpacity="0.65" />
      </svg>
    </div>
  );
};

export const RelationsTab: React.FC<RelationsTabProps> = ({
  gameState,
  friends = [],
  incomingRequests = [],
  outgoingRequests = [],
  onRespondFriendRequest,
  onRemoveFriend,
  onCancelFriendRequest,
  onScoutEncounter,
  onInteractNpc,
  onInteractHeir,
}) => {
  const [filter, setFilter] = useState<RelationFilter>('all');
  const [giftPickerNpcId, setGiftPickerNpcId] = useState<string | null>(null);
  const [recentEncounter, setRecentEncounter] = useState<Npc | null>(null);

  const metNpcs = useMemo(() => gameState.npcs.filter((n) => n.met), [gameState.npcs]);
  const unmetNpcs = useMemo(() => gameState.npcs.filter((n) => !n.met), [gameState.npcs]);
  const heirs = gameState.heirs || [];

  const sameYearEncounter = gameState.lastEncounterYear === gameState.ageYears;
  const usedEncounters = sameYearEncounter ? gameState.encountersThisYear ?? 0 : 0;
  const remainingEncounters = Math.max(0, 3 - usedEncounters);

  const isInClassroom = gameState.lifestyleId === 'study' && gameState.ageYears >= 3;
  const currentLocation = getLocationById(gameState.locationId);
  const encounterPlaceLabel = isInClassroom
    ? 'ห้องเรียนสำนักศึกษาอักษรศาสตร์'
    : gameState.locationId === 'village'
      ? 'ฉากหมู่บ้าน · ตลาดเมฆาอรุณ'
      : currentLocation.name;

  const giftableItems = useMemo(() => {
    return gameState.inventory
      .filter((entry) => {
        if (entry.quantity <= 0) return false;
        if (gameState.equippedWeaponId === entry.itemId && entry.quantity <= 1) return false;
        const def = getItemById(entry.itemId);
        return Boolean(def);
      })
      .map((entry) => ({
        entry,
        def: getItemById(entry.itemId)!,
      }));
  }, [gameState.inventory, gameState.equippedWeaponId]);

  const filteredNpcs = useMemo(() => {
    if (filter === 'online') return [];
    if (filter === 'family') {
      return metNpcs.filter((n) => n.isFamily || n.isSpouse || n.isSworn);
    }
    if (filter === 'allies') {
      return metNpcs.filter((n) => !n.isFamily && !n.isRival);
    }
    if (filter === 'rivals') {
      return metNpcs.filter((n) => n.isRival || n.affinity < 0);
    }
    return [...metNpcs].sort((a, b) => {
      const score = (x: Npc) =>
        (x.isSpouse ? 500 : 0) +
        (x.isFamily ? 400 : 0) +
        (x.isSworn ? 300 : 0) +
        (x.isMaster ? 200 : 0) +
        x.affinity;
      return score(b) - score(a);
    });
  }, [filter, metNpcs]);

  const filterButtons: Array<{ id: RelationFilter; label: string }> = [
    { id: 'all', label: `ทั้งหมด (${metNpcs.length})` },
    { id: 'family', label: `ครอบครัว & คู่ครอง (${metNpcs.filter((n) => n.isFamily || n.isSpouse || n.isSworn).length + heirs.length})` },
    { id: 'allies', label: `สหาย & ศิษย์-อาจารย์` },
    { id: 'rivals', label: `คู่แข่ง (${metNpcs.filter((n) => n.isRival || n.affinity < 0).length})` },
    { id: 'online', label: `เพื่อนออนไลน์ (${friends.length})` },
  ];

  const handleScoutClick = () => {
    const found = onScoutEncounter();
    if (found) {
      setRecentEncounter(found);
      if (filter === 'online') setFilter('all');
    }
  };

  return (
    <div className="p-3.5 space-y-4">
      {/* Way of Xian Style Encounter Scouting Header */}
      <div className="bg-[#f6f9f6] border-2 border-[#c9d6cf] rounded-[4px] p-3.5 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <PixelUsersIcon className="w-4 h-4 text-[#1E5B45]" />
              <h3 className="text-sm font-bold text-[#1D2420]">
                เครือข่ายผู้คน · ครอบครัว · วาสนา
              </h3>
            </div>
            <p className="text-xs text-[#55605A] mt-0.5">
              สถานที่ปัจจุบัน: <strong className="text-[#1D2420]">{encounterPlaceLabel}</strong> · สิทธิ์พบปะผู้คนปีนี้เหลือ{' '}
              <span className="font-num font-bold text-[#1E5B45]">{remainingEncounters}/3</span> ครั้ง
            </p>
          </div>

          <button
            type="button"
            disabled={remainingEncounters <= 0}
            onClick={handleScoutClick}
            className="wox-btn-primary min-h-[42px] px-3.5 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0 disabled:opacity-50"
          >
            <PixelSparkleIcon className="w-4 h-4" />
            {remainingEncounters > 0
              ? isInClassroom
                ? 'พูดคุยเพื่อนร่วมชั้น / อาจารย์'
                : 'ออกพบปะผู้คนรอบข้าง'
              : 'พบปะครบ 3 ครั้งในปีนี้แล้ว'}
          </button>
        </div>

        {/* Highlight Banner for Latest Encountered Person */}
        {recentEncounter && (
          <div className="p-3 wox-card-inset border-l-4 border-l-[#2c6b59] flex items-start gap-3">
            <MiniPixelPortrait npc={recentEncounter} sizeClass="w-10 h-10" />
            <div className="min-w-0 flex-1">
              <div className="text-xs font-bold text-[#1c4b3d]">
                เพิ่งทำความรู้จัก: {recentEncounter.name} ({recentEncounter.role})
              </div>
              <div className="text-[11px] text-[#56655f] mt-0.5">
                {recentEncounter.title} · {recentEncounter.realmName}
              </div>
              {recentEncounter.dialogueLine && (
                <p className="text-xs text-[#1d2724] mt-1 italic">
                  "{recentEncounter.dialogueLine}"
                </p>
              )}
            </div>
          </div>
        )}

        {/* Filter Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto custom-scrollbar pb-0.5">
          {filterButtons.map((btn) => {
            const active = filter === btn.id;
            return (
              <button
                key={btn.id}
                type="button"
                onClick={() => setFilter(btn.id)}
                className={`min-h-[40px] px-3 rounded-[3px] text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer border transition-colors ${
                  active
                    ? 'bg-[#1D2724] text-[#F6F9F6] border-[#1D2724] font-bold'
                    : 'bg-white text-[#3D4641] border-[#C9D6CF] hover:bg-[#E9EFEA]'
                }`}
              >
                {btn.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Online Friends & Requests Section */}
      {(filter === 'online' || (filter === 'all' && (incomingRequests.length > 0 || friends.length > 0))) && (
        <div className="bg-[#f6f9f6] border-2 border-[#c9d6cf] rounded-[4px] p-3.5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <PixelUsersIcon className="w-4 h-4" />
              <h3 className="text-sm font-bold text-[#1D2420]">
                เพื่อนในยุทธภพออนไลน์ ({friends.length})
              </h3>
            </div>
            {incomingRequests.length > 0 && (
              <span className="text-xs font-bold text-[#B34B2E] font-num">
                คำขอใหม่ {incomingRequests.length}
              </span>
            )}
          </div>

          {incomingRequests.length > 0 && (
            <div className="space-y-2">
              <div className="text-[11px] font-bold text-[#9B6318]">
                คำขอเป็นเพื่อนที่รอการตอบรับ ({incomingRequests.length})
              </div>
              {incomingRequests.map((req) => (
                <div
                  key={req.id}
                  className="p-2.5 rounded-[4px] bg-[#FDF5E2] border border-[#E5C687] flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[#1D2420] truncate">
                      {req.fromName}
                    </div>
                    <div className="text-[11px] text-[#55605A] truncate">
                      {req.fromTitle ? `«${req.fromTitle}» · ` : ''}
                      {req.fromRealm}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onRespondFriendRequest && void onRespondFriendRequest(req, true)}
                      className="wox-btn-primary min-h-[40px] px-3 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <PixelCheckIcon className="w-3.5 h-3.5" />
                      ยอมรับ
                    </button>
                    <button
                      type="button"
                      onClick={() => onRespondFriendRequest && void onRespondFriendRequest(req, false)}
                      className="wox-btn min-h-[40px] px-3 text-[#8F352A] text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <PixelCloseIcon className="w-3.5 h-3.5" />
                      ปฏิเสธ
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {outgoingRequests.length > 0 && (
            <div className="space-y-1.5">
              <div className="text-[11px] font-semibold text-[#55605A] flex items-center gap-1">
                <PixelClockIcon className="w-3 h-3" /> คำขอที่ส่งออกไป ({outgoingRequests.length})
              </div>
              <div className="flex flex-wrap gap-1.5">
                {outgoingRequests.map((req) => (
                  <div
                    key={req.id}
                    className="px-2.5 py-1.5 rounded-[3px] bg-[#e9efea] border border-[#c9d6cf] text-[11px] text-[#1D2420] inline-flex items-center gap-2"
                  >
                    <span>รอ {req.toName} ตอบรับ</span>
                    {onCancelFriendRequest && (
                      <button
                        type="button"
                        onClick={() => void onCancelFriendRequest(req.id)}
                        className="text-[#8F352A] hover:underline font-semibold cursor-pointer"
                      >
                        ยกเลิก
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {friends.length === 0 ? (
            <p className="text-xs text-[#6B736E]">
              ยังไม่มีเพื่อนออนไลน์ — เข้าไปที่แท็บ «โลก → ลานชุมนุม» แล้วกดที่ตัวละครของผู้เล่นอื่นเพื่อส่งคำขอแอดเพื่อน
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {friends.map((friend) => (
                <div
                  key={friend.friendUid}
                  className="p-2.5 rounded-[4px] bg-white border-2 border-[#c9d6cf] flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[#1D2420] truncate">
                      {friend.characterName}
                    </div>
                    <div className="text-[11px] text-[#55605A] truncate">
                      {friend.title ? `«${friend.title}» · ` : ''}
                      {friend.realmName}
                    </div>
                  </div>
                  {onRemoveFriend && (
                    <button
                      type="button"
                      onClick={() => void onRemoveFriend(friend.friendUid)}
                      className="wox-btn min-h-[40px] px-2.5 text-xs text-[#8F352A] font-bold inline-flex items-center gap-1 cursor-pointer shrink-0"
                      title="ลบเพื่อน"
                    >
                      <PixelCloseIcon className="w-3.5 h-3.5" />
                      ลบ
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Heirs / Children Section */}
      {(filter === 'family' || (filter === 'all' && heirs.length > 0)) && heirs.length > 0 && (
        <div className="bg-[#FCF9F2] border-2 border-[#DDD4C4] rounded-[4px] p-3.5 space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#1D2420]">
              บุตร-ธิดาและทายาท ({heirs.length}/3)
            </h3>
            <span className="text-[11px] text-[#55605A]">อบรมและถ่ายทอดวิชาได้ปีละ 1 ครั้ง</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {heirs.map((heir) => {
              const trainedThisYear = heir.lastTrainedYear === gameState.ageYears;
              return (
                <div
                  key={heir.id}
                  className="wox-card p-3 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-xs font-bold text-[#1D2420]">
                        {heir.name} ({heir.gender === 'male' ? 'บุตรชาย' : 'บุตรสาว'} · อายุ{' '}
                        <span className="font-num">{heir.ageYears}</span> ปี)
                      </div>
                      <div className="text-[11px] text-[#55605A] mt-0.5">
                        {heir.talentLabel} · {heir.spiritRootSummary}
                      </div>
                    </div>
                    <span className="text-xs font-num font-bold text-[#1E5B45]">
                      {heir.affinity}/100
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      disabled={trainedThisYear}
                      onClick={() => onInteractHeir(heir.id, 'nurture')}
                      className="wox-btn min-h-[40px] px-3 text-xs font-bold cursor-pointer disabled:opacity-50"
                    >
                      {trainedThisYear ? 'ดูแลแล้วปีนี้' : 'ดูแลอบรม'}
                    </button>
                    <button
                      type="button"
                      disabled={trainedThisYear}
                      onClick={() => onInteractHeir(heir.id, 'teach')}
                      className="wox-btn min-h-[40px] px-3 text-xs font-bold cursor-pointer disabled:opacity-50"
                    >
                      ถ่ายทอดความรู้
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Met NPCs List */}
      {filter !== 'online' && (
        <div className="space-y-3">
          {filteredNpcs.length === 0 ? (
            <div className="p-4 rounded-[4px] bg-[#f6f9f6] border border-[#c9d6cf] text-xs text-[#55605A] text-center">
              ยังไม่มีบุคคลในหมวดนี้ ลองกดปุ่ม "ออกพบปะผู้คนรอบข้าง" ด้านบนเพื่อทำความรู้จักผู้คนใหม่ๆ
            </div>
          ) : (
            filteredNpcs.map((npc) => {
              const loc = getLocationById(npc.locationId);
              const talkedThisYear = npc.lastInteractedYear === gameState.ageYears;
              const giftedThisYear = npc.lastGiftYear === gameState.ageYears;
              const studiedThisYear = npc.lastStudyYear === gameState.ageYears;
              const sparredThisYear = npc.lastSparYear === gameState.ageYears;
              const dualThisYear = npc.lastDualCultivateYear === gameState.ageYears;
              const conceivedThisYear = gameState.lastConceiveYear === gameState.ageYears;

              const canStudyTogether =
                gameState.ageYears >= 4 &&
                !npc.isRival &&
                (npc.isClassmate ||
                  npc.role === 'เพื่อนร่วมชั้น' ||
                  npc.role === 'อาจารย์' ||
                  npc.affinity >= 15);
              const canSworn =
                gameState.ageYears >= 10 &&
                npc.affinity >= 60 &&
                !npc.isSworn &&
                !npc.isFamily &&
                !npc.isSpouse &&
                !npc.isRival;
              const canMentor =
                gameState.ageYears >= 6 &&
                npc.affinity >= 45 &&
                !npc.isMaster &&
                !npc.isFamily &&
                !npc.isSpouse &&
                (npc.role === 'ผู้อาวุโส' || npc.role === 'อาจารย์' || npc.role === 'ผู้ฝึกตนลึกลับ');
              const canBond =
                gameState.ageYears >= 16 &&
                npc.affinity >= 75 &&
                !npc.isSpouse &&
                !npc.isFamily &&
                !npc.isRival;
              const canDualCultivate = npc.isSpouse && gameState.cultivationUnlocked;
              const canConceiveHeir =
                npc.isSpouse && gameState.ageYears >= 18 && heirs.length < 3;
              const canReconcile = npc.isRival || npc.affinity < 10;
              const reconcileCost = Math.max(
                20,
                80 - Math.min(40, Math.floor(gameState.stats.charm * 0.6))
              );

              const affinityPct = Math.max(0, Math.min(100, npc.affinity));
              const pickerOpen = giftPickerNpcId === npc.id;

              return (
                <div
                  key={npc.id}
                  className={`wox-card p-3.5 space-y-2.5 ${
                    npc.isSpouse
                      ? 'border-l-[3px] border-l-[#b84a6a]'
                      : npc.isFamily || npc.isSworn
                        ? 'border-l-[3px] border-l-[#c8983e]'
                        : npc.isRival
                          ? 'border-l-[3px] border-l-[#b34b2e]'
                          : ''
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <MiniPixelPortrait npc={npc} sizeClass="w-11 h-11" />
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-[#1d2724] truncate">
                          {npc.name}
                          <span className="text-xs font-bold text-[#2c6b59] ml-1.5">
                            · {npc.role}
                          </span>
                        </div>
                        <div className="text-[11px] text-[#56655f] truncate">
                          {npc.title} · {npc.realmName} · {npc.sect}
                        </div>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <div className="text-xs font-num font-bold text-[#1d2724]">
                        {npc.affinity}/100
                      </div>
                      <div className="text-[11px] text-[#56655f]">
                        {getAffinityLabel(npc)}
                      </div>
                    </div>
                  </div>

                  <div className="text-xs text-[#3b4a44]">
                    {npc.personality}{' '}
                    <span className="text-[#6a7a72]">
                      (พำนัก: {loc.name}
                      {npc.mood ? ` · อารมณ์: ${npc.mood}` : ''})
                    </span>
                  </div>

                  {npc.dialogueLine && (
                    <div className="wox-card-inset px-2.5 py-2 text-xs text-[#1d2724] italic">
                      "{npc.dialogueLine}"
                    </div>
                  )}

                  {/* Affinity Meter */}
                  <div className="wox-progress-track h-2">
                    <div
                      className={`h-full transition-all duration-200 ${
                        npc.isSpouse
                          ? 'bg-gradient-to-r from-[#9c3a58] to-[#cf6786]'
                          : npc.affinity < 0
                            ? 'wox-progress-fill-crimson'
                            : 'wox-progress-fill'
                      }`}
                      style={{ width: `${affinityPct}%` }}
                    />
                  </div>

                  {/* Primary Action Row */}
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    <button
                      type="button"
                      disabled={talkedThisYear}
                      onClick={() => onInteractNpc(npc.id, 'talk')}
                      className="wox-btn min-h-[38px] px-3 text-xs font-bold text-[#1d2724] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      <PixelChatIcon className="w-3.5 h-3.5" />
                      {talkedThisYear ? 'สนทนาแล้วปีนี้' : 'สนทนา'}
                    </button>

                    <button
                      type="button"
                      disabled={giftedThisYear || gameState.silver < 50}
                      onClick={() => onInteractNpc(npc.id, 'gift')}
                      className="wox-btn min-h-[38px] px-3 text-xs font-bold text-[#1d2724] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      <PixelGiftIcon className="w-3.5 h-3.5" />
                      {giftedThisYear ? 'ให้ของขวัญแล้วปีนี้' : 'ของฝาก (50 ตำลึง)'}
                    </button>

                    {giftableItems.length > 0 && !giftedThisYear && (
                      <button
                        type="button"
                        onClick={() => setGiftPickerNpcId(pickerOpen ? null : npc.id)}
                        className="wox-btn min-h-[38px] px-3 text-xs font-bold text-[#1c4b3d] inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <PixelGiftIcon className="w-3.5 h-3.5" />
                        {pickerOpen ? 'ปิดถุงของขวัญ' : 'มอบของในกระเป๋า'}
                      </button>
                    )}

                    {canStudyTogether && (
                      <button
                        type="button"
                        disabled={studiedThisYear}
                        onClick={() => onInteractNpc(npc.id, 'study_together')}
                        className="wox-btn min-h-[38px] px-3 text-xs font-bold text-[#1d2724] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                      >
                        <PixelScrollIcon className="w-3.5 h-3.5" />
                        {studiedThisYear ? 'ติวตำราแล้วปีนี้' : 'ติวตำราด้วยกัน'}
                      </button>
                    )}

                    {gameState.ageYears >= 10 && (
                      <button
                        type="button"
                        disabled={sparredThisYear}
                        onClick={() => onInteractNpc(npc.id, 'spar')}
                        className="wox-btn min-h-[38px] px-3 text-xs font-bold text-[#1d2724] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                      >
                        <PixelSwordIcon className="w-3.5 h-3.5" />
                        {sparredThisYear ? 'ประลองแล้วปีนี้' : 'ประลอง'}
                      </button>
                    )}

                    {canSworn && (
                      <button
                        type="button"
                        onClick={() => onInteractNpc(npc.id, 'sworn')}
                        className="wox-btn min-h-[38px] px-3 text-xs font-bold text-[#1c4b3d] inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <PixelHandshakeIcon className="w-3.5 h-3.5" />
                        สาบานเป็นพี่น้อง
                      </button>
                    )}

                    {canMentor && (
                      <button
                        type="button"
                        onClick={() => onInteractNpc(npc.id, 'mentor')}
                        className="wox-btn min-h-[38px] px-3 text-xs font-bold text-[#7a5a0c] inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <PixelScrollIcon className="w-3.5 h-3.5" />
                        ยกน้ำชากราบอาจารย์
                      </button>
                    )}

                    {canBond && (
                      <button
                        type="button"
                        onClick={() => onInteractNpc(npc.id, 'bond')}
                        className="wox-btn-primary min-h-[38px] px-3 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <PixelHandshakeIcon className="w-3.5 h-3.5" />
                        ขอเป็นคู่ครอง
                      </button>
                    )}

                    {canDualCultivate && (
                      <button
                        type="button"
                        disabled={dualThisYear}
                        onClick={() => onInteractNpc(npc.id, 'dual_cultivate')}
                        className="wox-btn-primary min-h-[38px] px-3 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                      >
                        <PixelSparkleIcon className="w-3.5 h-3.5" />
                        {dualThisYear ? 'บำเพ็ญคู่แล้วปีนี้' : 'บำเพ็ญเพียรคู่'}
                      </button>
                    )}

                    {canConceiveHeir && (
                      <button
                        type="button"
                        disabled={conceivedThisYear}
                        onClick={() => onInteractNpc(npc.id, 'conceive_heir')}
                        className="wox-btn min-h-[38px] px-3 text-xs font-bold text-[#8b3a62] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                      >
                        <PixelUsersIcon className="w-3.5 h-3.5" />
                        {conceivedThisYear ? 'พักฟื้นแล้วปีนี้' : 'ให้กำเนิดทายาท'}
                      </button>
                    )}

                    {canReconcile && (
                      <button
                        type="button"
                        disabled={gameState.silver < reconcileCost}
                        onClick={() => onInteractNpc(npc.id, 'reconcile')}
                        className="wox-btn min-h-[38px] px-3 text-xs font-bold text-[#9b6318] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                      >
                        <PixelHandshakeIcon className="w-3.5 h-3.5" />
                        ปรับความเข้าใจ ({reconcileCost} ตำลึง)
                      </button>
                    )}
                  </div>

                  {/* Collapsible Inventory Gift Picker */}
                  {pickerOpen && giftableItems.length > 0 && (
                    <div className="wox-card-inset p-2.5 space-y-2">
                      <div className="text-[11px] font-bold text-[#1d2724]">
                        เลือกไอเทมจากถุงเฉียนคุนเพื่อมอบให้ {npc.name}:
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {giftableItems.slice(0, 8).map(({ entry, def }) => (
                          <button
                            key={entry.itemId}
                            type="button"
                            onClick={() => {
                              onInteractNpc(npc.id, 'gift_item', entry.itemId);
                              setGiftPickerNpcId(null);
                            }}
                            className="wox-btn min-h-[36px] px-2.5 text-xs font-bold cursor-pointer"
                          >
                            {def.name} (x{entry.quantity})
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {filter !== 'online' && unmetNpcs.length > 0 && (
        <div className="pt-2.5 border-t border-[#c4d3cb]">
          <div className="text-xs font-bold text-[#4a5b54] mb-2">
            บุคคลสำคัญที่ยังไม่ได้พบ ({unmetNpcs.length})
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {unmetNpcs.map((npc) => (
              <div
                key={npc.id}
                className="wox-card-inset p-2.5 text-xs text-[#56655f]"
              >
                <span className="font-bold text-[#1d2724]">{npc.name}</span>
                <span className="mx-1.5">·</span>
                <span>พบได้ที่ {getLocationById(npc.locationId).name}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
