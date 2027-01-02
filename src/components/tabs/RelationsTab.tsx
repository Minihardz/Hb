import React, { useEffect, useMemo, useState } from 'react';
import { getItemById, getLocationById, getSpiritPetById, SPIRIT_PETS } from '../../data/lore';
import {
  NpcInteractionAction,
  SpiritPetInteractAction,
  getSpiritPetBonuses,
} from '../../engine/gameEngine';
import { FriendEntry, FriendRequestEntry, GameState, Npc, SpiritPetId } from '../../types/game';
import { NpcPixelAvatar } from '../NpcPixelAvatar';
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
import { SpiritPetPanel } from '../SpiritPetPanel';

interface RelationsTabProps {
  gameState: GameState;
  friends?: FriendEntry[];
  incomingRequests?: FriendRequestEntry[];
  outgoingRequests?: FriendRequestEntry[];
  focusSpiritPetsSignal?: number;
  onRespondFriendRequest?: (request: FriendRequestEntry, accept: boolean) => Promise<boolean>;
  onRemoveFriend?: (friendUid: string) => Promise<boolean>;
  onCancelFriendRequest?: (requestId: string) => Promise<boolean>;
  onScoutEncounter: () => Npc | null;
  onInteractNpc: (npcId: string, action: NpcInteractionAction, itemId?: string) => void;
  onInteractHeir: (heirId: string, action: 'nurture' | 'teach') => void;
  onEquipSpiritPet: (petId: SpiritPetId | null) => void;
  onUnlockSpiritPet: (
    petId: SpiritPetId,
    mode?: 'egg' | 'ritual_stones' | 'ritual_silver'
  ) => { success: boolean; message: string };
  onInteractSpiritPet: (
    petId: SpiritPetId,
    action: SpiritPetInteractAction
  ) => { success: boolean; message: string };
}

type RelationFilter = 'all' | 'pets' | 'family' | 'allies' | 'rivals' | 'online';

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

export const RelationsTab: React.FC<RelationsTabProps> = ({
  gameState,
  friends = [],
  incomingRequests = [],
  outgoingRequests = [],
  focusSpiritPetsSignal = 0,
  onRespondFriendRequest,
  onRemoveFriend,
  onCancelFriendRequest,
  onScoutEncounter,
  onInteractNpc,
  onInteractHeir,
  onEquipSpiritPet,
  onUnlockSpiritPet,
  onInteractSpiritPet,
}) => {
  const [filter, setFilter] = useState<RelationFilter>('all');
  const [giftPickerNpcId, setGiftPickerNpcId] = useState<string | null>(null);
  const [recentEncounter, setRecentEncounter] = useState<Npc | null>(null);

  useEffect(() => {
    if (focusSpiritPetsSignal > 0) {
      setFilter('pets');
    }
  }, [focusSpiritPetsSignal]);

  const metNpcs = useMemo(() => gameState.npcs.filter((n) => n.met), [gameState.npcs]);
  const unmetNpcs = useMemo(() => gameState.npcs.filter((n) => !n.met), [gameState.npcs]);
  const heirs = gameState.heirs || [];
  const unlockedPetCount = (gameState.unlockedPetIds || []).length;
  const activePetMeta = getSpiritPetById(gameState.activePetId);
  const activePetBonuses = getSpiritPetBonuses(gameState);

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
    if (filter === 'online' || filter === 'pets') return [];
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

  const filterButtons: Array<{ id: RelationFilter; label: string; highlight?: boolean }> = [
    { id: 'all', label: `ทั้งหมด (${metNpcs.length})` },
    {
      id: 'pets',
      label: `สัตว์เลี้ยงวิญญาณ (${unlockedPetCount}/${SPIRIT_PETS.length})`,
      highlight: true,
    },
    {
      id: 'family',
      label: `ครอบครัว & คู่ครอง (${metNpcs.filter((n) => n.isFamily || n.isSpouse || n.isSworn).length + heirs.length})`,
    },
    { id: 'allies', label: `สหาย & ศิษย์-อาจารย์` },
    { id: 'rivals', label: `คู่แข่ง (${metNpcs.filter((n) => n.isRival || n.affinity < 0).length})` },
    { id: 'online', label: `เพื่อนออนไลน์ (${friends.length})` },
  ];

  const handleScoutClick = () => {
    const found = onScoutEncounter();
    if (found) {
      setRecentEncounter(found);
      if (filter === 'online' || filter === 'pets') setFilter('all');
    }
  };

  return (
    <div className="p-3.5 space-y-4">
      {/* Dark-Lacquer Antique-Gold Encounter & Filter Header */}
      <div className="rounded-[6px] border border-[#735c43]/80 bg-gradient-to-b from-[#231916] to-[#191210] p-3.5 space-y-3 shadow-[0_6px_18px_rgba(0,0,0,0.34)]">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <PixelUsersIcon className="w-4 h-4 text-[#e8c36c]" />
              <h3 className="text-sm font-bold text-[#f7e9cc]">
                เครือข่ายผู้คน · สัตว์เลี้ยงวิญญาณ · วาสนา
              </h3>
            </div>
            <p className="text-xs text-[#bfa98f] mt-0.5">
              สถานที่ปัจจุบัน: <strong className="text-[#f3e3c2]">{encounterPlaceLabel}</strong> · สิทธิ์พบปะผู้คนปีนี้เหลือ{' '}
              <span className="font-num font-bold text-[#88dfbe]">{remainingEncounters}/3</span> ครั้ง
            </p>
          </div>

          <button
            type="button"
            disabled={remainingEncounters <= 0}
            onClick={handleScoutClick}
            className="min-h-[40px] px-3.5 rounded-[4px] border border-[#dfb864] bg-gradient-to-b from-[#772620] to-[#4f1714] hover:from-[#8b2d26] hover:to-[#611c18] text-xs font-bold text-[#fff1cb] inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0 disabled:opacity-45 disabled:cursor-not-allowed shadow-sm transition-colors"
          >
            <PixelSparkleIcon className="w-4 h-4 text-[#f8d77a]" />
            {remainingEncounters > 0
              ? isInClassroom
                ? 'พูดคุยเพื่อนร่วมชั้น / อาจารย์'
                : 'ออกพบปะผู้คนรอบข้าง'
              : 'พบปะครบ 3 ครั้งในปีนี้แล้ว'}
          </button>
        </div>

        {/* Highlight Banner for Latest Encountered Person */}
        {recentEncounter && filter !== 'pets' && (
          <div className="p-3 rounded-[4px] bg-[#140e0d] border border-[#6c553b]/70 border-l-4 border-l-[#5bb99a] flex items-center gap-3">
            <NpcPixelAvatar npc={recentEncounter} sizeClass="w-12 h-[58px]" />
            <div className="min-w-0 flex-1">
              <div className="text-xs font-bold text-[#95ebd0]">
                เพิ่งทำความรู้จัก: {recentEncounter.name} ({recentEncounter.role})
              </div>
              <div className="text-[11px] text-[#bba78e] mt-0.5">
                {recentEncounter.title} · {recentEncounter.realmName}
              </div>
              {recentEncounter.dialogueLine && (
                <p className="text-xs text-[#f0e3ca] mt-1 italic">
                  "{recentEncounter.dialogueLine}"
                </p>
              )}
            </div>
          </div>
        )}

        {/* Filter Tabs */}
        <div className="flex flex-wrap items-center gap-1.5">
          {filterButtons.map((btn) => {
            const active = filter === btn.id;
            return (
              <button
                key={btn.id}
                type="button"
                data-testid={`relations-filter-${btn.id}`}
                onClick={() => setFilter(btn.id)}
                className={`min-h-[38px] px-3 rounded-[4px] text-xs whitespace-nowrap shrink-0 cursor-pointer border transition-colors ${
                  active
                    ? btn.highlight
                      ? 'bg-gradient-to-b from-[#7a2620] to-[#4e1714] text-[#fff2cc] border-[#ecc56c] font-bold shadow-sm'
                      : 'bg-[#3c1b19] text-[#fff0c6] border-[#dfb864] font-bold'
                    : btn.highlight
                      ? 'bg-[#2a1a15] text-[#f7d887] border-[#b78c43]/80 hover:bg-[#38221b] font-bold'
                      : 'bg-[#17110f] text-[#ccbba2] border-[#524034] hover:bg-[#241b17] font-semibold'
                }`}
              >
                {btn.highlight && <span className="mr-1">✦</span>}
                {btn.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Quick Spirit Pet Companion Bar inside 'all' view so Dragon & Phoenix are ALWAYS easy to find */}
      {filter === 'all' && (
        <div className="rounded-[6px] border border-[#c3984c]/70 bg-gradient-to-r from-[#281b15] via-[#1f1512] to-[#1a1412] p-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 shadow-[0_4px_14px_rgba(0,0,0,0.3)]">
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className="w-9 h-9 rounded-[5px] shrink-0 border border-[#efc970]/70 flex items-center justify-center text-sm font-black text-white shadow-sm"
              style={{
                background: activePetMeta
                  ? `linear-gradient(135deg, ${activePetMeta.color}, ${activePetMeta.accentColor})`
                  : 'linear-gradient(135deg, #8c231e, #d98e2b)',
              }}
            >
              {activePetMeta?.species === 'phoenix' ? '鳳' : '龍'}
            </span>
            <div className="min-w-0">
              <div className="text-xs font-bold text-[#fae8c0] truncate">
                {activePetMeta
                  ? `สัตว์เลี้ยงเคียงข้าง: ${activePetMeta.name} (Lv.${activePetBonuses.bondLevel})`
                  : `สัตว์เลี้ยงวิญญาณ · มังกร & หงส์เพลิงอมตะ (${unlockedPetCount}/${SPIRIT_PETS.length})`}
              </div>
              <div className="text-[11px] text-[#cbb89d] truncate">
                {activePetMeta
                  ? `${activePetMeta.mountLabel} · เดินทางเร็วขึ้น +${activePetBonuses.travelSpeedBonusPct}% · ปราณ +${activePetBonuses.qiBonusPct}%`
                  : 'อัญเชิญมังกรเพลิง มังกรทอง หรือหงส์เพลิงอมตะ เพื่อขี่เหาะข้ามฟ้า รับบัฟพลัง และดูวิธีปลดล็อก'}
              </div>
            </div>
          </div>

          <button
            type="button"
            data-testid="open-spirit-pets-cta"
            onClick={() => setFilter('pets')}
            className="min-h-[36px] px-3.5 rounded-[4px] border border-[#e6be68] bg-gradient-to-b from-[#6e251e] to-[#491714] hover:from-[#822c24] hover:to-[#5a1c18] text-xs font-bold text-[#fff1cb] inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0 transition-colors"
          >
            <PixelSparkleIcon className="w-3.5 h-3.5 text-[#f9d77a]" />
            {activePetMeta ? 'จัดการ / ดูแลสัตว์เลี้ยง' : 'เปิดวิหารสัตว์เลี้ยงวิญญาณ'}
          </button>
        </div>
      )}

      {/* SPIRIT PETS PANEL */}
      {filter === 'pets' && (
        <SpiritPetPanel
          gameState={gameState}
          onEquipSpiritPet={onEquipSpiritPet}
          onUnlockSpiritPet={onUnlockSpiritPet}
          onInteractSpiritPet={onInteractSpiritPet}
        />
      )}

      {/* Online Friends & Requests Section */}
      {(filter === 'online' || (filter === 'all' && (incomingRequests.length > 0 || friends.length > 0))) && (
        <div className="rounded-[6px] border border-[#67523f]/80 bg-[#1a1311] p-3.5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <PixelUsersIcon className="w-4 h-4 text-[#e2bc6b]" />
              <h3 className="text-sm font-bold text-[#f5e7ca]">
                เพื่อนในยุทธภพออนไลน์ ({friends.length})
              </h3>
            </div>
            {incomingRequests.length > 0 && (
              <span className="text-xs font-bold text-[#ff937d] font-num">
                คำขอใหม่ {incomingRequests.length}
              </span>
            )}
          </div>

          {incomingRequests.length > 0 && (
            <div className="space-y-2">
              <div className="text-[11px] font-bold text-[#f2cd78]">
                คำขอเป็นเพื่อนที่รอการตอบรับ ({incomingRequests.length})
              </div>
              {incomingRequests.map((req) => (
                <div
                  key={req.id}
                  className="p-2.5 rounded-[4px] bg-[#2a1f16] border border-[#b78d44]/60 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[#faf0d7] truncate">
                      {req.fromName}
                    </div>
                    <div className="text-[11px] text-[#c7b69c] truncate">
                      {req.fromTitle ? `«${req.fromTitle}» · ` : ''}
                      {req.fromRealm}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onRespondFriendRequest && void onRespondFriendRequest(req, true)}
                      className="min-h-[36px] px-3 rounded-[4px] border border-[#56a88a] bg-[#1a3a30] hover:bg-[#224d40] text-xs font-bold text-[#d4f9ea] inline-flex items-center gap-1 cursor-pointer"
                    >
                      <PixelCheckIcon className="w-3.5 h-3.5" />
                      ยอมรับ
                    </button>
                    <button
                      type="button"
                      onClick={() => onRespondFriendRequest && void onRespondFriendRequest(req, false)}
                      className="min-h-[36px] px-3 rounded-[4px] border border-[#9b493f] bg-[#311817] hover:bg-[#411f1d] text-[#ffbeb5] text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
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
              <div className="text-[11px] font-semibold text-[#bba98f] flex items-center gap-1">
                <PixelClockIcon className="w-3 h-3" /> คำขอที่ส่งออกไป ({outgoingRequests.length})
              </div>
              <div className="flex flex-wrap gap-1.5">
                {outgoingRequests.map((req) => (
                  <div
                    key={req.id}
                    className="px-2.5 py-1.5 rounded-[4px] bg-[#241a16] border border-[#5e4b3a] text-[11px] text-[#e8d9be] inline-flex items-center gap-2"
                  >
                    <span>รอ {req.toName} ตอบรับ</span>
                    {onCancelFriendRequest && (
                      <button
                        type="button"
                        onClick={() => void onCancelFriendRequest(req.id)}
                        className="text-[#ff9c8a] hover:underline font-semibold cursor-pointer"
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
            <p className="text-xs text-[#ab9982]">
              ยังไม่มีเพื่อนออนไลน์ — เข้าไปที่แท็บ «โลก → ลานชุมนุม» แล้วกดที่ตัวละครของผู้เล่นอื่นเพื่อส่งคำขอแอดเพื่อน
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {friends.map((friend) => (
                <div
                  key={friend.friendUid}
                  className="p-2.5 rounded-[4px] bg-[#221916] border border-[#5b4839] flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[#f6e8cb] truncate">
                      {friend.characterName}
                    </div>
                    <div className="text-[11px] text-[#baa88f] truncate">
                      {friend.title ? `«${friend.title}» · ` : ''}
                      {friend.realmName}
                    </div>
                  </div>
                  {onRemoveFriend && (
                    <button
                      type="button"
                      onClick={() => void onRemoveFriend(friend.friendUid)}
                      className="min-h-[34px] px-2.5 rounded-[4px] border border-[#8e4239] bg-[#2d1716] hover:bg-[#3d1e1c] text-xs text-[#ffb7ac] font-bold inline-flex items-center gap-1 cursor-pointer shrink-0"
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
        <div className="rounded-[6px] border border-[#8f7146]/70 bg-[#201714] p-3.5 space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#fae8c2]">
              บุตร-ธิดาและทายาท ({heirs.length}/3)
            </h3>
            <span className="text-[11px] text-[#bfa98d]">อบรมและถ่ายทอดวิชาได้ปีละ 1 ครั้ง</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {heirs.map((heir) => {
              const trainedThisYear = heir.lastTrainedYear === gameState.ageYears;
              return (
                <div
                  key={heir.id}
                  className="rounded-[5px] border border-[#624e3c] bg-[#17110f] p-3 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2.5">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <NpcPixelAvatar heir={heir} sizeClass="w-12 h-[58px]" />
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-[#f7e9cc] truncate">
                          {heir.name} ({heir.gender === 'male' ? 'บุตรชาย' : 'บุตรสาว'} · อายุ{' '}
                          <span className="font-num">{heir.ageYears}</span> ปี)
                        </div>
                        <div className="text-[11px] text-[#bba78d] mt-0.5 truncate">
                          {heir.talentLabel} · {heir.spiritRootSummary}
                        </div>
                      </div>
                    </div>
                    <span className="text-xs font-num font-bold text-[#88dfbe] shrink-0">
                      {heir.affinity}/100
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      disabled={trainedThisYear}
                      onClick={() => onInteractHeir(heir.id, 'nurture')}
                      className="min-h-[36px] px-3 rounded-[4px] border border-[#6b5540] bg-[#241a17] hover:bg-[#31231e] text-xs font-bold text-[#f0dfc0] cursor-pointer disabled:opacity-45"
                    >
                      {trainedThisYear ? 'ดูแลแล้วปีนี้' : 'ดูแลอบรม'}
                    </button>
                    <button
                      type="button"
                      disabled={trainedThisYear}
                      onClick={() => onInteractHeir(heir.id, 'teach')}
                      className="min-h-[36px] px-3 rounded-[4px] border border-[#6b5540] bg-[#241a17] hover:bg-[#31231e] text-xs font-bold text-[#f0dfc0] cursor-pointer disabled:opacity-45"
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
      {filter !== 'online' && filter !== 'pets' && (
        <div className="space-y-3">
          {filteredNpcs.length === 0 ? (
            <div className="p-4 rounded-[5px] bg-[#1a1311] border border-[#584637] text-xs text-[#baa78e] text-center">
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
                  className={`rounded-[6px] border border-[#614e3d]/85 bg-[#1b1412] p-3.5 space-y-2.5 shadow-[0_4px_14px_rgba(0,0,0,0.28)] ${
                    npc.isSpouse
                      ? 'border-l-[3px] border-l-[#d66a8b]'
                      : npc.isFamily || npc.isSworn
                        ? 'border-l-[3px] border-l-[#e0b458]'
                        : npc.isRival
                          ? 'border-l-[3px] border-l-[#d15c45]'
                          : ''
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3 min-w-0">
                      <NpcPixelAvatar npc={npc} sizeClass="w-14 h-[68px]" />
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-[#f7e9cc] truncate">
                          {npc.name}
                          <span className="text-xs font-bold text-[#89dfc1] ml-1.5">
                            · {npc.role}
                          </span>
                        </div>
                        <div className="text-[11px] text-[#bba78d] truncate">
                          {npc.title} · {npc.realmName} · {npc.sect}
                        </div>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <div className="text-xs font-num font-bold text-[#f7d887]">
                        {npc.affinity}/100
                      </div>
                      <div className="text-[11px] text-[#baa68c]">
                        {getAffinityLabel(npc)}
                      </div>
                    </div>
                  </div>

                  <div className="text-xs text-[#d6c6ad]">
                    {npc.personality}{' '}
                    <span className="text-[#9e8d77]">
                      (พำนัก: {loc.name}
                      {npc.mood ? ` · อารมณ์: ${npc.mood}` : ''})
                    </span>
                  </div>

                  {npc.dialogueLine && (
                    <div className="rounded-[4px] bg-[#130e0d] border border-[#4f3f32]/80 px-2.5 py-2 text-xs text-[#f0e2c6] italic">
                      "{npc.dialogueLine}"
                    </div>
                  )}

                  {/* Affinity Meter */}
                  <div className="h-2 rounded-full bg-[#120d0c] border border-[#514033] overflow-hidden">
                    <div
                      className={`h-full transition-all duration-200 ${
                        npc.isSpouse
                          ? 'bg-gradient-to-r from-[#a63d60] to-[#e0799a]'
                          : npc.affinity < 0
                            ? 'bg-gradient-to-r from-[#9e3428] to-[#d95b4a]'
                            : 'bg-gradient-to-r from-[#2c7a62] to-[#6bd3b1]'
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
                      className="min-h-[36px] px-3 rounded-[4px] border border-[#65503e] bg-[#241a17] hover:bg-[#31231e] text-xs font-bold text-[#f2e2c4] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-45"
                    >
                      <PixelChatIcon className="w-3.5 h-3.5" />
                      {talkedThisYear ? 'สนทนาแล้วปีนี้' : 'สนทนา'}
                    </button>

                    <button
                      type="button"
                      disabled={giftedThisYear || gameState.silver < 50}
                      onClick={() => onInteractNpc(npc.id, 'gift')}
                      className="min-h-[36px] px-3 rounded-[4px] border border-[#65503e] bg-[#241a17] hover:bg-[#31231e] text-xs font-bold text-[#f2e2c4] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-45"
                    >
                      <PixelGiftIcon className="w-3.5 h-3.5" />
                      {giftedThisYear ? 'ให้ของขวัญแล้วปีนี้' : 'ของฝาก (50 ตำลึง)'}
                    </button>

                    {giftableItems.length > 0 && !giftedThisYear && (
                      <button
                        type="button"
                        onClick={() => setGiftPickerNpcId(pickerOpen ? null : npc.id)}
                        className="min-h-[36px] px-3 rounded-[4px] border border-[#3e8571] bg-[#162d27] hover:bg-[#1e3c34] text-xs font-bold text-[#a9f0d8] inline-flex items-center gap-1.5 cursor-pointer"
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
                        className="min-h-[36px] px-3 rounded-[4px] border border-[#65503e] bg-[#241a17] hover:bg-[#31231e] text-xs font-bold text-[#f2e2c4] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-45"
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
                        className="min-h-[36px] px-3 rounded-[4px] border border-[#65503e] bg-[#241a17] hover:bg-[#31231e] text-xs font-bold text-[#f2e2c4] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-45"
                      >
                        <PixelSwordIcon className="w-3.5 h-3.5" />
                        {sparredThisYear ? 'ประลองแล้วปีนี้' : 'ประลอง'}
                      </button>
                    )}

                    {canSworn && (
                      <button
                        type="button"
                        onClick={() => onInteractNpc(npc.id, 'sworn')}
                        className="min-h-[36px] px-3 rounded-[4px] border border-[#49947b] bg-[#173028] hover:bg-[#1f4035] text-xs font-bold text-[#b8f4df] inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <PixelHandshakeIcon className="w-3.5 h-3.5" />
                        สาบานเป็นพี่น้อง
                      </button>
                    )}

                    {canMentor && (
                      <button
                        type="button"
                        onClick={() => onInteractNpc(npc.id, 'mentor')}
                        className="min-h-[36px] px-3 rounded-[4px] border border-[#b78f46] bg-[#2c2114] hover:bg-[#3a2b1a] text-xs font-bold text-[#fae19e] inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <PixelScrollIcon className="w-3.5 h-3.5" />
                        ยกน้ำชากราบอาจารย์
                      </button>
                    )}

                    {canBond && (
                      <button
                        type="button"
                        onClick={() => onInteractNpc(npc.id, 'bond')}
                        className="min-h-[36px] px-3 rounded-[4px] border border-[#e2bc6b] bg-gradient-to-b from-[#7a2822] to-[#521916] hover:from-[#8d2f28] hover:to-[#631e1a] text-xs font-bold text-[#fff1cb] inline-flex items-center gap-1.5 cursor-pointer"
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
                        className="min-h-[36px] px-3 rounded-[4px] border border-[#e2bc6b] bg-gradient-to-b from-[#7a2822] to-[#521916] hover:from-[#8d2f28] hover:to-[#631e1a] text-xs font-bold text-[#fff1cb] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-45"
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
                        className="min-h-[36px] px-3 rounded-[4px] border border-[#b45c7d] bg-[#311924] hover:bg-[#412130] text-xs font-bold text-[#ffc8dd] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-45"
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
                        className="min-h-[36px] px-3 rounded-[4px] border border-[#a87c3c] bg-[#2a1f15] hover:bg-[#38291c] text-xs font-bold text-[#f4d592] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-45"
                      >
                        <PixelHandshakeIcon className="w-3.5 h-3.5" />
                        ปรับความเข้าใจ ({reconcileCost} ตำลึง)
                      </button>
                    )}
                  </div>

                  {/* Collapsible Inventory Gift Picker */}
                  {pickerOpen && giftableItems.length > 0 && (
                    <div className="rounded-[4px] bg-[#130e0d] border border-[#564436] p-2.5 space-y-2">
                      <div className="text-[11px] font-bold text-[#f2dfbc]">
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
                            className="min-h-[34px] px-2.5 rounded-[4px] border border-[#655140] bg-[#241b17] hover:bg-[#31241f] text-xs font-bold text-[#efe0c2] cursor-pointer"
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

      {filter !== 'online' && filter !== 'pets' && unmetNpcs.length > 0 && (
        <div className="pt-2.5 border-t border-[#4b3b2f]">
          <div className="text-xs font-bold text-[#c7b59b] mb-2">
            บุคคลสำคัญที่ยังไม่ได้พบ ({unmetNpcs.length})
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {unmetNpcs.map((npc) => (
              <div
                key={npc.id}
                className="rounded-[4px] bg-[#16100e] border border-[#4c3c30] p-2.5 text-xs text-[#b5a38b]"
              >
                <span className="font-bold text-[#f1e1c3]">{npc.name}</span>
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
