import React, { useState } from 'react';
import { RefreshCw, Save, Sparkles, CheckCircle2, AlertCircle } from 'lucide-react';
import { CURRENT_GAME_VERSION } from '../data/updateChangelog';

interface NewVersionModalProps {
  serverVersion: string;
  title?: string;
  summary?: string;
  hasActiveCharacter: boolean;
  onSaveAndUpdate: () => Promise<boolean>;
  onSaveOnly?: () => Promise<boolean>;
  onDismiss: () => void;
}

export const NewVersionModal: React.FC<NewVersionModalProps> = ({
  serverVersion,
  title,
  summary,
  hasActiveCharacter,
  onSaveAndUpdate,
  onSaveOnly,
  onDismiss,
}) => {
  const [busyMode, setBusyMode] = useState<'save_update' | 'save_only' | null>(null);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);

  const handleSaveAndUpdate = async () => {
    if (busyMode) return;
    setBusyMode('save_update');
    setNotice(null);
    try {
      await onSaveAndUpdate();
      setNotice({
        ok: true,
        text: 'บันทึกเซฟเรียบร้อยแล้ว กำลังโหลดเกมเวอร์ชันใหม่...',
      });
    } catch {
      setNotice({
        ok: false,
        text: 'บันทึกคลาวด์ขัดข้องเล็กน้อย (เซฟในเครื่องแล้ว) กรุณาลองอีกครั้ง',
      });
      setBusyMode(null);
    }
  };

  const handleSaveOnly = async () => {
    if (!onSaveOnly || busyMode) return;
    setBusyMode('save_only');
    setNotice(null);
    try {
      const ok = await onSaveOnly();
      setNotice(
        ok
          ? { ok: true, text: 'บันทึกข้อมูลตัวละครลงคลาวด์และในเครื่องเรียบร้อยแล้ว' }
          : { ok: false, text: 'บันทึกข้อมูลในเครื่องแล้ว (คลาวด์รอซิงก์เมื่อออนไลน์)' }
      );
    } finally {
      setBusyMode(null);
    }
  };

  return (
    <div className="fixed inset-0 z-[75] bg-black/74 backdrop-blur-[3px] flex items-center justify-center p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="new-version-title"
        className="xian-modal-shell wox-modal-animate w-full max-w-md overflow-hidden"
      >
        {/* Top Banner */}
        <div className="xian-modal-header px-4 py-3.5 flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-[4px] bg-[#1d1413] border border-[#e2bc6b]/80 flex items-center justify-center shrink-0">
            <Sparkles className="w-4 h-4 text-[#ffe38e]" />
          </div>
          <div className="min-w-0">
            <h2 id="new-version-title" className="font-xian text-base font-bold text-[#fff5d6] truncate">
              เกมมีเวอร์ชั่นใหม่!
            </h2>
            <div className="text-[11px] text-[#9cdad6] font-num">
              เวอร์ชันเดิม {CURRENT_GAME_VERSION} → เวอร์ชันใหม่ {serverVersion}
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="xian-modal-body p-4 sm:p-5 space-y-3.5">
          <p className="text-sm font-bold text-[#fff4dc] leading-relaxed">
            {hasActiveCharacter
              ? 'พบอัปเดตเวอร์ชั่นใหม่ของเกมแล้ว กดเซฟเพื่อบันทึกความคืบหน้าและอัปเดตเลยไหม?'
              : 'พบอัปเดตเวอร์ชั่นใหม่ของเกมแล้ว ต้องการรีเฟรชเพื่ออัปเดตเป็นเวอร์ชั่นล่าสุดเลยไหม?'}
          </p>

          {(title || summary) && (
            <div className="xian-card p-3 space-y-1">
              {title && <div className="text-xs font-bold text-[#88ece5]">{title}</div>}
              {summary && <p className="text-xs text-[#c7b8a6] leading-relaxed">{summary}</p>}
            </div>
          )}

          {notice && (
            <div
              className={`p-2.5 rounded-[4px] border text-xs flex items-center gap-2 ${
                notice.ok
                  ? 'bg-[#122e33] border-[#52b8b3] text-[#c2faf5]'
                  : 'bg-[#3b1514] border-[#d66a5e] text-[#ffd7cf]'
              }`}
            >
              {notice.ok ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0" />
              )}
              <span>{notice.text}</span>
            </div>
          )}

          {/* Action Buttons */}
          <div className="space-y-2 pt-1">
            <button
              type="button"
              disabled={busyMode !== null}
              onClick={() => void handleSaveAndUpdate()}
              className="xian-btn-crimson w-full min-h-[46px] px-4 font-xian text-sm font-bold flex items-center justify-center gap-2 cursor-pointer"
            >
              {busyMode === 'save_update' ? (
                <RefreshCw className="w-4 h-4 animate-spin" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              <span>
                {busyMode === 'save_update'
                  ? 'กำลังบันทึกเซฟและอัปเดต...'
                  : hasActiveCharacter
                    ? 'กดเซฟเพื่ออัปเดตเลย'
                    : 'อัปเดตเป็นเวอร์ชันใหม่เลย'}
              </span>
            </button>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {hasActiveCharacter && onSaveOnly && (
                <button
                  type="button"
                  disabled={busyMode !== null}
                  onClick={() => void handleSaveOnly()}
                  className="xian-btn min-h-[40px] px-3 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5 text-[#82ece4]" />
                  <span>{busyMode === 'save_only' ? 'กำลังเซฟ...' : 'เซฟไว้ก่อน'}</span>
                </button>
              )}
              <button
                type="button"
                disabled={busyMode === 'save_update'}
                onClick={onDismiss}
                className={`xian-btn min-h-[40px] px-3 text-xs font-semibold cursor-pointer ${
                  hasActiveCharacter && onSaveOnly ? '' : 'sm:col-span-2'
                }`}
              >
                ไว้ภายหลัง
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
