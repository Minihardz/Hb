import React, { useRef, useState } from 'react';
import { User } from 'firebase/auth';
import { ADMIN_LEVEL_INFO, RANDOM_THAI_NAMES } from '../data/lore';
import { getCharacterStatusLabel } from '../engine/gameEngine';
import { SLOT_IDS } from '../firebase';
import { isBanActive } from '../utils/offlineStorage';
import {
  getAdminRankVisualStyle,
  getTitleVisualStyle,
  resolveTitleDefinition,
} from '../utils/titleStyles';
import { AdminLevel, CharacterAppearance, CloudCharacterSlot, SlotId } from '../types/game';
import { CharacterCustomizerPanel, CustomLifeSelection } from './CharacterCustomizerModal';
import { TitleBadge } from './TitleBadge';
import { AdminRankBadge } from './AdminRankBadge';
import {
  PixelAlertIcon,
  PixelBackIcon,
  PixelBanIcon,
  PixelCompassIcon,
  PixelDownloadIcon,
  PixelLoaderIcon,
  PixelLogoutIcon,
  PixelPlayIcon,
  PixelRefreshIcon,
  PixelScrollIcon,
  PixelTicketIcon,
  PixelTrashIcon,
  PixelUploadIcon,
  PixelUserIcon,
} from './PixelIcons';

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
  const [creating, setCreating] = useState<boolean>(false);
  const [confirmDeleteSlot, setConfirmDeleteSlot] = useState<SlotId | null>(null);
  const [deletingSlot, setDeletingSlot] = useState<SlotId | null>(null);
  const [lobbyNotice, setLobbyNotice] = useState<{ ok: boolean; text: string } | null>(null);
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
  const roleBadgeStyle = getAdminRankVisualStyle(adminLevel);
  const slotMap = new Map<SlotId, CloudCharacterSlot>(slots.map((s) => [s.slotId, s]));
  const showLobby = Boolean(firebaseUser);

  return (
    <div className="min-h-screen wox-paper-bg text-[#1a2521] flex flex-col items-center justify-center p-3 sm:p-6">
      <div
        className={`w-full ${
          showLobby ? 'max-w-5xl' : 'max-w-2xl'
        } wox-pixel-card shadow-[0_14px_38px_rgba(18,42,34,0.16)] overflow-hidden`}
      >
        {/* Header Banner — Way of Xian Celadon & Gold Pixel Plaque Trim */}
        <div
          className="text-[#f6f9f6] px-4 sm:px-6 py-4 sm:py-5 relative border-b-4 border-[#e2b45a]"
          style={{
            background:
              'radial-gradient(circle at 50% 0%, rgba(56, 138, 112, 0.28) 0%, rgba(24, 56, 46, 0) 68%), linear-gradient(180deg, #1b4236 0%, #133128 100%)',
          }}
        >
          <div className="flex items-center justify-between gap-2 mb-3">
            {onBackToStart ? (
              <button
                type="button"
                onClick={onBackToStart}
                className="wox-plaque min-h-[36px] px-3 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <PixelBackIcon className="w-3.5 h-3.5" />
                <span>กลับหน้าแรก</span>
              </button>
            ) : (
              <span />
            )}
            {onOpenUpdates && (
              <button
                type="button"
                onClick={onOpenUpdates}
                className="wox-plaque min-h-[36px] px-3 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <PixelScrollIcon className="w-3.5 h-3.5" />
                <span>อัปเดตล่าสุด</span>
              </button>
            )}
          </div>
          <div className="text-center">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-[5px] bg-[#245345] border-2 border-[#e2b45a] shadow-[0_3px_0_#0f241d,inset_0_1px_0_rgba(255,240,190,0.3)] mb-2">
              <PixelCompassIcon className="w-6 h-6" />
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-balance text-[#fff6da]">
              สร้างตัวละครและเลือกช่องเซฟ
            </h1>
            <p className="text-xs sm:text-sm text-[#cbe0d7] mt-1">
              จำลองชีวิตผู้ฝึกตนแห่งทวีปดาราคราม · ซิงก์คลาวด์สูงสุด 3 ตัวละคร
            </p>
          </div>
        </div>

        <div className="p-4 sm:p-6 space-y-5 bg-[#e9efea]">
          {authError && (
            <div className="p-3 rounded-[4px] bg-[#FBECE8] border-2 border-[#A8352A] text-xs text-[#8C2D1E] flex items-start gap-2">
              <PixelAlertIcon className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{authError}</span>
            </div>
          )}

          {lobbyNotice && (
            <div
              className={`p-3 rounded-[4px] border-2 text-xs flex items-center justify-between gap-2 ${
                lobbyNotice.ok
                  ? 'bg-[#E5F2EB] border-[#2C6B59] text-[#1E5B45]'
                  : 'bg-[#FBECE8] border-[#A8352A] text-[#8C2D1E]'
              }`}
            >
              <span>{lobbyNotice.text}</span>
              <button
                type="button"
                onClick={() => setLobbyNotice(null)}
                className="text-[11px] font-bold underline cursor-pointer shrink-0"
              >
                ปิด
              </button>
            </div>
          )}

          {/* Loading Auth State */}
          {!showLobby && !authReady ? (
            <div className="py-10 flex flex-col items-center justify-center gap-4 text-center">
              <div className="flex flex-col items-center gap-2 text-sm text-[#52625b]">
                <PixelLoaderIcon className="w-6 h-6 text-[#2c6b59]" />
                <span>กำลังเชื่อมต่อบัญชีผู้ใช้...</span>
              </div>
            </div>
          ) : !showLobby ? (
            /* Unauthenticated */
            <div className="wox-card p-5 sm:p-6 space-y-4 text-center">
              <div className="space-y-2 max-w-md mx-auto">
                <h2 className="text-lg font-bold text-[#1a2521]">
                  เข้าสู่ระบบเพื่อเริ่มต้นเส้นทางเซียน
                </h2>
                <p className="text-xs sm:text-sm text-[#52625b] leading-relaxed">
                  เชื่อมบัญชี Google เพื่อซิงก์คลาวด์สูงสุด <strong className="text-[#1a2521]">3 ตัวละคร</strong>{' '}
                  เข้าสู่ลานชุมนุม แชทโลก และชิงความเป็นหนึ่งในยุทธภพ
                </p>
              </div>

              <div className="space-y-2.5 max-w-sm mx-auto">
                <button
                  type="button"
                  disabled={authBusy}
                  onClick={onGoogleSignIn}
                  className="wox-btn w-full min-h-[48px] px-5 font-bold text-sm flex items-center justify-center gap-3 cursor-pointer"
                >
                  {authBusy ? (
                    <PixelLoaderIcon className="w-5 h-5 text-[#2c6b59]" />
                  ) : (
                    <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                      <path
                        fill="#4285F4"
                        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                      />
                      <path
                        fill="#34A853"
                        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                      />
                      <path
                        fill="#EA4335"
                        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                      />
                    </svg>
                  )}
                  <span>{authBusy ? 'กำลังเข้าสู่ระบบ...' : 'เข้าสู่ระบบด้วย Google'}</span>
                </button>
              </div>
            </div>
          ) : (
            /* Lobby */
            <>
              {/* Account Bar */}
              <div className="wox-card p-3.5 flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-[4px] bg-[#e0efe7] border-2 border-[#7e968a] flex items-center justify-center shrink-0">
                    <PixelUserIcon className="w-5 h-5 text-[#18382e]" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-sm font-bold text-[#1a2521] truncate">
                        {firebaseUser?.displayName || firebaseUser?.email?.split('@')[0] || 'ผู้ฝึกตน'}
                      </span>
                      {roleBadge && (
                        <AdminRankBadge level={adminLevel} label={roleBadge} size="xs" />
                      )}
                    </div>
                    <div className="text-[11px] text-[#52625b] truncate">
                      {firebaseUser?.email} · บันทึกตัวละคร ({slots.length}/3)
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 flex-wrap shrink-0">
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
                        className="wox-btn min-h-[38px] px-3 text-xs font-bold text-[#1a2521] inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <PixelUploadIcon className="w-3.5 h-3.5 text-[#8a6214]" />
                        นำเข้าเซฟ
                      </button>
                    </>
                  )}
                  {onOpenTickets && (
                    <button
                      type="button"
                      onClick={onOpenTickets}
                      className="wox-btn min-h-[38px] px-3 text-xs font-bold text-[#1a2521] inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <PixelTicketIcon className="w-3.5 h-3.5" />
                      รายงาน / ตั๋ว
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={onSignOut}
                    className="wox-btn min-h-[38px] px-3 text-xs font-bold text-[#8f2b21] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <PixelLogoutIcon className="w-3.5 h-3.5" />
                    ออกจากระบบ
                  </button>
                </div>
              </div>

              {/* 3 Character Slots */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-bold text-[#1a2521]">
                    ช่องบันทึกตัวละคร ({slots.length}/3)
                  </h2>
                  <div className="flex items-center gap-2">
                    {slotsLoading && (
                      <span className="text-xs text-[#52625b] inline-flex items-center gap-1">
                        <PixelLoaderIcon className="w-3.5 h-3.5 text-[#2c6b59]" /> กำลังโหลด...
                      </span>
                    )}
                    {onRefreshSlots && (
                      <button
                        type="button"
                        disabled={slotsLoading}
                        onClick={onRefreshSlots}
                        className="wox-btn px-2.5 py-1 text-[11px] font-bold text-[#1a2521] inline-flex items-center gap-1 cursor-pointer"
                        title="รีเฟรชช่องเซฟ"
                      >
                        <PixelRefreshIcon className={`w-3 h-3 ${slotsLoading ? 'animate-spin' : ''}`} />
                        รีเฟรช
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {SLOT_IDS.map((slotId, idx) => {
                    const slot = slotMap.get(slotId);
                    if (!slot) {
                      return (
                        <div
                          key={slotId}
                          className="p-3.5 rounded-[5px] border-2 border-dashed border-[#9ab0a5] bg-[#f4f8f5]/70 flex flex-col items-center justify-center text-center min-h-[132px] gap-1.5"
                        >
                          <div className="w-8 h-8 rounded-[4px] bg-[#e0ebe5] border border-[#b4c7bd] text-[#2c6b59] flex items-center justify-center font-num text-sm font-bold">
                            +
                          </div>
                          <div className="text-xs font-bold text-[#465750]">ช่องที่ {idx + 1}</div>
                          <div className="text-[11px] text-[#6d7f77]">ว่าง · พร้อมสร้างชะตาใหม่ด้านล่าง</div>
                        </div>
                      );
                    }

                    const slotStatusLabel = slot.saveData
                      ? getCharacterStatusLabel(slot.saveData)
                      : slot.realmName || 'ชาวบ้านธรรมดา';
                    const isConfirming = confirmDeleteSlot === slotId;
                    const isDeleting = deletingSlot === slotId;
                    const slotBanned = isBanActive(slot.saveData?.banInfo);
                    const isDemonicSlot = slot.saveData?.cultivationPath === 'demonic';
                    const isRoyalSlot = Boolean(slot.saveData?.royalSuccession?.isRoyal);

                    const slotTitleDef = slot.title
                      ? resolveTitleDefinition(slot.saveData?.equippedTitleId, slot.title)
                      : undefined;
                    const slotTitleStyle = slotTitleDef ? getTitleVisualStyle(slotTitleDef) : null;

                    return (
                      <div
                        key={slotId}
                        className={`wox-card p-3.5 flex flex-col justify-between gap-2.5 min-h-[132px] ${
                          slotBanned
                            ? 'border-l-4 border-l-[#a8352a]'
                            : isDemonicSlot
                              ? 'border-l-4 border-l-[#9f1239]'
                              : isRoyalSlot
                                ? 'border-l-4 border-l-[#c98c1e]'
                                : 'border-l-4 border-l-[#2c6b59]'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="flex items-center justify-between gap-1">
                            <span className="px-1.5 py-0.5 rounded-[2px] bg-[#e5efe9] border border-[#c6d6cd] text-[10px] font-bold text-[#42544d]">
                              ช่องที่ {idx + 1}
                            </span>
                            <span className="text-[10px] font-num font-semibold text-[#52625b]">
                              อายุ {slot.ageYears} ปี
                            </span>
                          </div>
                          <div className="text-sm font-bold text-[#1a2521] truncate mt-1 flex items-center gap-1">
                            <span className={`truncate ${slotTitleStyle ? slotTitleStyle.nameColorClass : ''}`}>
                              {slot.characterName}
                            </span>
                            {slotBanned && <PixelBanIcon className="w-3.5 h-3.5 shrink-0" />}
                          </div>
                          <div
                            className={`text-[11px] font-bold truncate ${
                              isDemonicSlot
                                ? 'text-[#9f1239]'
                                : isRoyalSlot
                                  ? 'text-[#8a6214]'
                                  : 'text-[#2c6b59]'
                            }`}
                          >
                            {slotStatusLabel}
                          </div>
                          <div className="text-[10px] text-[#52625b] truncate mt-0.5">
                            {slotBanned ? (
                              'สถานะ: ถูกแบน'
                            ) : slot.title && slotTitleStyle ? (
                              <TitleBadge
                                label={slotTitleDef?.name || slot.title}
                                style={slotTitleStyle}
                                brackets
                                className="text-[10px]"
                              />
                            ) : (
                              'ไม่มีฉายา'
                            )}
                          </div>
                        </div>

                        {isConfirming ? (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={isDeleting}
                              onClick={() => void handleDelete(slotId)}
                              className="wox-btn-danger flex-1 min-h-[38px] text-[11px] cursor-pointer"
                            >
                              {isDeleting ? 'กำลังลบ...' : 'ยืนยันลบ'}
                            </button>
                            <button
                              type="button"
                              disabled={isDeleting}
                              onClick={() => setConfirmDeleteSlot(null)}
                              className="wox-btn min-h-[38px] px-2.5 text-[11px] font-bold cursor-pointer"
                            >
                              ยกเลิก
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => onSelectSlot(slot)}
                              className={`flex-1 min-h-[40px] text-xs flex items-center justify-center gap-1.5 cursor-pointer ${
                                slotBanned ? 'wox-btn-danger' : 'wox-btn-primary'
                              }`}
                            >
                              <PixelPlayIcon className="w-3.5 h-3.5" />
                              {slotBanned ? 'ดูสถานะ' : 'เข้าเล่น'}
                            </button>
                            {onExportSlot && (
                              <button
                                type="button"
                                onClick={() => onExportSlot(slot)}
                                title="ส่งออกไฟล์เซฟ (.json)"
                                className="wox-btn min-h-[40px] min-w-[38px] text-[#2c6b59] flex items-center justify-center cursor-pointer"
                              >
                                <PixelDownloadIcon className="w-4 h-4" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteSlot(slotId)}
                              title="ลบตัวละครนี้"
                              className="wox-btn min-h-[40px] min-w-[38px] text-[#a8352a] flex items-center justify-center cursor-pointer"
                            >
                              <PixelTrashIcon className="w-4 h-4" />
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Inline Character Creator & Customizer (Way of Xian 3-Mode Studio) */}
              {slots.length < 3 ? (
                <CharacterCustomizerPanel
                  initialName={RANDOM_THAI_NAMES[0]}
                  creating={creating}
                  disabled={slotsLoading}
                  onConfirm={(finalName, appearance, customLife) =>
                    void handleConfirmCustomization(finalName, appearance, customLife)
                  }
                />
              ) : (
                <div className="wox-card p-4 text-center text-xs text-[#52625b]">
                  สร้างตัวละครครบขีดจำกัดสูงสุด <strong className="text-[#1a2521]">3/3 ตัวละคร</strong>{' '}
                  แล้ว หากต้องการสุ่มชะตาชีวิตใหม่ กรุณาลบตัวละครเดิมอย่างน้อย 1 ช่อง
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
