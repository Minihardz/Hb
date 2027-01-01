import React, { useRef, useState } from 'react';
import { User } from 'firebase/auth';
import {
  ArrowLeft,
  Download,
  LogOut,
  Play,
  Plus,
  RefreshCw,
  ScrollText,
  Sparkles,
  Ticket,
  Trash2,
  Upload,
  UserPlus,
  Users,
} from 'lucide-react';
import { ADMIN_LEVEL_INFO, RANDOM_THAI_NAMES } from '../data/lore';
import { getCharacterStatusLabel } from '../engine/gameEngine';
import { SLOT_IDS } from '../firebase';
import { AdminLevel, CharacterAppearance, CloudCharacterSlot, SlotId } from '../types/game';
import { isBanActive } from '../utils/offlineStorage';
import { getTitleVisualStyle, resolveTitleDefinition } from '../utils/titleStyles';
import { AdminRankBadge } from './AdminRankBadge';
import {
  CharacterCustomizerPanel,
  CreationMode,
  CustomLifeSelection,
  DESTINY_MAX_POINTS,
} from './CharacterCustomizerModal';
import { FullscreenButton } from './FullscreenButton';
import { TitleBadge } from './TitleBadge';

interface CharacterCreatorProps {
  authReady: boolean;
  firebaseUser: User | null;
  authError: string | null;
  authBusy: boolean;
  adminLevel: AdminLevel;
  slots: CloudCharacterSlot[];
  slotsLoading: boolean;
  onGoogleSignIn: () => void;
  onSignOut: () => void;
  onSelectSlot: (slot: CloudCharacterSlot) => void;
  onCreateRandomCharacter: (
    name: string,
    appearance?: CharacterAppearance,
    customLife?: CustomLifeSelection
  ) => Promise<void> | void;
  onDeleteSlot: (slotId: SlotId) => Promise<void> | void;
  onExportSlot?: (slot: CloudCharacterSlot) => void;
  onImportSaveFile?: (file: File) => Promise<boolean>;
  onOpenTickets?: () => void;
  onRefreshSlots?: () => void;
  onBackToStart?: () => void;
  onOpenUpdates?: () => void;
}

export const CharacterCreator: React.FC<CharacterCreatorProps> = ({
  authReady,
  firebaseUser,
  authError,
  authBusy,
  adminLevel,
  slots,
  slotsLoading,
  onGoogleSignIn,
  onSignOut,
  onSelectSlot,
  onCreateRandomCharacter,
  onDeleteSlot,
  onExportSlot,
  onImportSaveFile,
  onOpenTickets,
  onRefreshSlots,
  onBackToStart,
  onOpenUpdates,
}) => {
  const [viewMode, setViewMode] = useState<'create' | 'slots'>(() =>
    slots.length >= 3 ? 'slots' : 'create'
  );
  const [creating, setCreating] = useState<boolean>(false);
  const [confirmDeleteSlot, setConfirmDeleteSlot] = useState<SlotId | null>(null);
  const [deletingSlot, setDeletingSlot] = useState<SlotId | null>(null);
  const [lobbyNotice, setLobbyNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const [pointsSummary, setPointsSummary] = useState<{
    remaining: number;
    max: number;
    mode: CreationMode;
  }>({ remaining: DESTINY_MAX_POINTS, max: DESTINY_MAX_POINTS, mode: 'custom_full' });
  const importInputRef = useRef<HTMLInputElement | null>(null);

  const handleConfirmCustomization = async (
    finalName: string,
    appearance: CharacterAppearance,
    customLife?: CustomLifeSelection
  ) => {
    if (creating || slots.length >= 3) return;
    setCreating(true);
    try {
      await onCreateRandomCharacter(finalName, appearance, customLife);
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = async (slotId: SlotId) => {
    setDeletingSlot(slotId);
    try {
      await onDeleteSlot(slotId);
      setConfirmDeleteSlot(null);
    } finally {
      setDeletingSlot(null);
    }
  };

  const handleImportFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !onImportSaveFile) return;
    const ok = await onImportSaveFile(file);
    setLobbyNotice(
      ok
        ? { ok: true, text: 'นำเข้าข้อมูลเซฟเข้าสู่ช่องบันทึกคลาวด์สำเร็จแล้ว' }
        : { ok: false, text: 'ไฟล์เซฟไม่ถูกต้อง หรือช่องบันทึกเต็ม 3/3 แล้ว' }
    );
  };

  const roleBadge = adminLevel >= 1 ? ADMIN_LEVEL_INFO[adminLevel]?.badge : '';
  const slotMap = new Map<SlotId, CloudCharacterSlot>(slots.map((s) => [s.slotId, s]));
  const showLobby = Boolean(firebaseUser);
  const effectiveView: 'create' | 'slots' = slots.length >= 3 ? 'slots' : viewMode;

  return (
    <div
      data-testid="xian-character-creator"
      className="h-screen min-h-screen flex flex-col bg-[#140e0d] text-[#f3ead8] overflow-hidden select-none"
    >
      {/* Top Full-Width Espresso-Obsidian Header Bar (Matches Way of Xian!) */}
      <header className="px-3 sm:px-5 py-2.5 bg-[#120c0b] border-b border-[#4d3f35] flex items-center justify-between gap-2 flex-wrap shrink-0">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-wrap">
          {onBackToStart && (
            <button
              type="button"
              onClick={onBackToStart}
              className="xian-chip min-h-[34px] px-2.5 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-[#e2bc6b]" />
              <span className="hidden sm:inline">หน้าหลัก</span>
            </button>
          )}

          <div className="flex items-center gap-2 min-w-0">
            <h1 className="font-xian text-base sm:text-lg font-bold text-[#fff4d9] truncate">
              {effectiveView === 'create' ? 'สร้างตัวละคร' : 'เลือกช่องบันทึกชีวิต'}
            </h1>
            {showLobby && (
              <div className="inline-flex items-center rounded-[3px] border border-[#5a4a3f] bg-[#1b1412] p-0.5">
                <button
                  type="button"
                  disabled={slots.length >= 3}
                  onClick={() => setViewMode('create')}
                  className={`px-2.5 py-1 text-[11px] font-xian font-semibold rounded-[2px] cursor-pointer transition-colors ${
                    effectiveView === 'create'
                      ? 'bg-[#4f1d1d] text-[#ffe8a8]'
                      : 'text-[#b5a594] hover:text-[#f3ead8] disabled:opacity-40 disabled:cursor-not-allowed'
                  }`}
                >
                  <span className="inline-flex items-center gap-1">
                    <UserPlus className="w-3 h-3" />
                    สร้างใหม่
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('slots')}
                  className={`px-2.5 py-1 text-[11px] font-xian font-semibold rounded-[2px] cursor-pointer transition-colors ${
                    effectiveView === 'slots'
                      ? 'bg-[#4f1d1d] text-[#ffe8a8]'
                      : 'text-[#b5a594] hover:text-[#f3ead8]'
                  }`}
                >
                  <span className="inline-flex items-center gap-1">
                    <Users className="w-3 h-3" />
                    ช่องเซฟ ({slots.length}/3)
                  </span>
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {showLobby && effectiveView === 'create' && pointsSummary.mode === 'custom_full' && (
            <div className="font-xian text-xs sm:text-sm font-bold text-[#e8c468] px-2.5 py-1 rounded-[3px] bg-[#1d1512] border border-[#6e5a44]">
              แต้มคงเหลือ{' '}
              <span className="font-num text-[#fff3cb]">
                {pointsSummary.remaining} / {pointsSummary.max}
              </span>
            </div>
          )}

          {onOpenUpdates && (
            <button
              type="button"
              onClick={onOpenUpdates}
              className="xian-chip min-h-[34px] px-2.5 text-xs font-semibold hidden md:inline-flex items-center gap-1.5 cursor-pointer"
            >
              <ScrollText className="w-3.5 h-3.5 text-[#e2bc6b]" />
              <span>อัปเดต</span>
            </button>
          )}
          <FullscreenButton variant="lacquer" />
        </div>
      </header>

      {/* Alerts */}
      {(authError || lobbyNotice) && (
        <div className="px-4 py-2 bg-[#1c1311] border-b border-[#4d3f35] space-y-1.5 shrink-0">
          {authError && (
            <div className="p-2.5 rounded-[3px] bg-[#3b1514] border border-[#c85648] text-xs text-[#ffd7cf]">
              {authError}
            </div>
          )}
          {lobbyNotice && (
            <div
              className={`p-2.5 rounded-[3px] border text-xs flex items-center justify-between gap-2 ${
                lobbyNotice.ok
                  ? 'bg-[#173228] border-[#429b7a] text-[#cef5e4]'
                  : 'bg-[#3b1514] border-[#c85648] text-[#ffd7cf]'
              }`}
            >
              <span>{lobbyNotice.text}</span>
              <button
                type="button"
                onClick={() => setLobbyNotice(null)}
                className="text-[11px] font-bold underline cursor-pointer"
              >
                ปิด
              </button>
            </div>
          )}
        </div>
      )}

      {/* Main Content Area */}
      {!showLobby && !authReady ? (
        <div className="flex-1 flex flex-col items-center justify-center gap-2 text-sm text-[#c8b9a6]">
          <Sparkles className="w-6 h-6 text-[#e2bc6b] animate-pulse" />
          <span className="font-xian">กำลังเชื่อมต่อบัญชีผู้ฝึกตน...</span>
        </div>
      ) : !showLobby ? (
        <div className="flex-1 flex items-center justify-center p-4">
          <div className="xian-card max-w-md w-full p-6 text-center space-y-4">
            <h2 className="font-xian text-xl font-bold text-[#fff4d9]">
              เข้าสู่ระบบเพื่อเริ่มเส้นทางเซียน
            </h2>
            <p className="text-xs sm:text-sm text-[#bfb09e] leading-relaxed">
              เชื่อมต่อบัญชี Google เพื่อบันทึกตัวละครคลาวด์สูงสุด{' '}
              <strong className="text-[#e8c468]">3 ช่อง</strong> และเข้าร่วมยุทธภพออนไลน์
            </p>
            <button
              type="button"
              disabled={authBusy}
              onClick={onGoogleSignIn}
              className="xian-btn-crimson w-full min-h-[48px] px-5 font-xian text-sm font-bold cursor-pointer"
            >
              {authBusy ? 'กำลังเข้าสู่ระบบ...' : 'เข้าสู่ระบบด้วย Google'}
            </button>
          </div>
        </div>
      ) : effectiveView === 'create' ? (
        /* FULL-VIEWPORT 2-COLUMN CHARACTER CREATOR STUDIO */
        <CharacterCustomizerPanel
          initialName={RANDOM_THAI_NAMES[0]}
          creating={creating}
          disabled={slotsLoading}
          onPointsSummaryChange={setPointsSummary}
          onCancel={
            slots.length > 0
              ? () => setViewMode('slots')
              : onBackToStart
          }
          cancelLabel={slots.length > 0 ? 'ดูช่องเซฟ' : 'กลับหน้าหลัก'}
          onConfirm={(finalName, appearance, customLife) =>
            void handleConfirmCustomization(finalName, appearance, customLife)
          }
        />
      ) : (
        /* DARK LACQUER 3-SLOT SAVE MANAGER VIEW */
        <div className="flex-1 min-h-0 overflow-y-auto xian-scrollbar p-4 sm:p-6">
          <div className="max-w-5xl mx-auto space-y-5">
            {/* Account & Utility Bar */}
            <div className="xian-card p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-[3px] bg-[#361616] border border-[#c9a252] flex items-center justify-center shrink-0">
                  <Sparkles className="w-4 h-4 text-[#e8c468]" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="font-xian text-sm font-bold text-[#fff4d9] truncate">
                      {firebaseUser?.displayName || firebaseUser?.email?.split('@')[0] || 'ผู้ฝึกตน'}
                    </span>
                    {roleBadge && <AdminRankBadge level={adminLevel} label={roleBadge} size="xs" />}
                  </div>
                  <div className="text-[11px] text-[#a99a8a] truncate">
                    {firebaseUser?.email} · ช่องบันทึกคลาวด์ ({slots.length}/3)
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1.5 flex-wrap">
                {onRefreshSlots && (
                  <button
                    type="button"
                    disabled={slotsLoading}
                    onClick={onRefreshSlots}
                    className="xian-btn min-h-[36px] px-3 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 text-[#e2bc6b] ${slotsLoading ? 'animate-spin' : ''}`} />
                    <span>รีเฟรช</span>
                  </button>
                )}
                {onImportSaveFile && (
                  <>
                    <input
                      ref={importInputRef}
                      type="file"
                      accept=".json,application/json"
                      onChange={(e) => void handleImportFileChange(e)}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => importInputRef.current?.click()}
                      className="xian-btn min-h-[36px] px-3 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5 text-[#e2bc6b]" />
                      <span>นำเข้าเซฟ</span>
                    </button>
                  </>
                )}
                {onOpenTickets && (
                  <button
                    type="button"
                    onClick={onOpenTickets}
                    className="xian-btn min-h-[36px] px-3 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Ticket className="w-3.5 h-3.5 text-[#e2bc6b]" />
                    <span>รายงาน / ตั๋ว</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={onSignOut}
                  className="xian-btn min-h-[36px] px-3 text-xs font-semibold text-[#f3b3a8] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>ออกจากระบบ</span>
                </button>
              </div>
            </div>

            {/* 3 Dark Lacquer Character Slot Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {SLOT_IDS.map((slotId, idx) => {
                const slot = slotMap.get(slotId);
                if (!slot) {
                  return (
                    <button
                      key={slotId}
                      type="button"
                      onClick={() => setViewMode('create')}
                      className="xian-card p-5 border-dashed border-[#6b594a] hover:border-[#e2bc6b] min-h-[210px] flex flex-col items-center justify-center text-center gap-2.5 cursor-pointer transition-colors group"
                    >
                      <div className="w-11 h-11 rounded-[3px] bg-[#2a1d19] border border-[#8e7454] group-hover:border-[#e2bc6b] text-[#e8c468] flex items-center justify-center">
                        <Plus className="w-5 h-5" />
                      </div>
                      <div className="font-xian text-sm font-bold text-[#f7eedc]">
                        ช่องบันทึกที่ {idx + 1} · ว่าง
                      </div>
                      <div className="text-xs text-[#a99a8a]">
                        คลิกเพื่อสร้างชะตาชีวิตใหม่ในช่องนี้
                      </div>
                    </button>
                  );
                }

                const slotStatusLabel = slot.saveData
                  ? getCharacterStatusLabel(slot.saveData)
                  : slot.realmName || 'ชาวบ้านธรรมดา';
                const isConfirming = confirmDeleteSlot === slotId;
                const isDeleting = deletingSlot === slotId;
                const slotBanned = isBanActive(slot.saveData?.banInfo);
                const slotTitleDef = slot.title
                  ? resolveTitleDefinition(slot.saveData?.equippedTitleId, slot.title)
                  : undefined;
                const slotTitleStyle = slotTitleDef ? getTitleVisualStyle(slotTitleDef) : null;

                return (
                  <div
                    key={slotId}
                    className="xian-card p-4 flex flex-col justify-between gap-4 min-h-[210px]"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="px-2 py-0.5 rounded-[2px] bg-[#120d0c] border border-[#6e5a49] text-[10px] font-semibold text-[#d7c5ab]">
                          ช่องที่ {idx + 1}
                        </span>
                        <span className="font-num text-xs text-[#e2bc6b] font-semibold">
                          อายุ {slot.ageYears} ปี
                        </span>
                      </div>

                      <div className="font-xian text-lg font-bold text-[#fff4d9] truncate">
                        {slot.characterName}
                      </div>

                      <div className="text-xs font-semibold text-[#d9b870] truncate">
                        {slotStatusLabel}
                      </div>

                      <div className="text-[11px] text-[#a99a8a]">
                        {slotBanned ? (
                          <span className="text-[#f58a7b] font-semibold">สถานะ: ถูกแบน</span>
                        ) : slot.title && slotTitleStyle ? (
                          <TitleBadge
                            label={slotTitleDef?.name || slot.title}
                            style={slotTitleStyle}
                            brackets
                            className="text-[10px]"
                          />
                        ) : (
                          'ยังไม่มีฉายา'
                        )}
                      </div>
                    </div>

                    {isConfirming ? (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={isDeleting}
                          onClick={() => void handleDelete(slotId)}
                          className="xian-btn-crimson flex-1 min-h-[40px] text-xs font-bold cursor-pointer"
                        >
                          {isDeleting ? 'กำลังลบ...' : 'ยืนยันลบ'}
                        </button>
                        <button
                          type="button"
                          disabled={isDeleting}
                          onClick={() => setConfirmDeleteSlot(null)}
                          className="xian-btn min-h-[40px] px-3 text-xs font-semibold cursor-pointer"
                        >
                          ยกเลิก
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onSelectSlot(slot)}
                          className="xian-btn-crimson flex-1 min-h-[42px] text-xs font-xian font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Play className="w-3.5 h-3.5 fill-current" />
                          <span>{slotBanned ? 'ดูสถานะ' : 'เข้าเล่น'}</span>
                        </button>
                        {onExportSlot && (
                          <button
                            type="button"
                            onClick={() => onExportSlot(slot)}
                            title="ส่งออกไฟล์เซฟ (.json)"
                            className="xian-btn min-h-[42px] min-w-[40px] flex items-center justify-center cursor-pointer"
                          >
                            <Download className="w-4 h-4 text-[#e2bc6b]" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteSlot(slotId)}
                          title="ลบตัวละครนี้"
                          className="xian-btn min-h-[42px] min-w-[40px] flex items-center justify-center text-[#f19488] cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
