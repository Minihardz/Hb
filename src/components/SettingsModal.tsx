import React, { useEffect, useRef, useState } from 'react';
import {
  Settings,
  X,
  Sparkles,
  Volume2,
  VolumeX,
  Clock,
  Download,
  Upload,
  CheckCircle2,
  AlertCircle,
  Music,
  ScrollText,
  SkipForward,
  Sparkles as SparkleIcon,
  Calendar,
  Gift,
} from 'lucide-react';
import { CURRENT_GAME_VERSION } from '../data/updateChangelog';
import { BGM_TRACKS, xianxiaBgmEngine } from '../utils/bgmEngine';
import { playTone } from '../utils/sound';

export interface GameSettings {
  autoSelectEvent: boolean;
  autoSelectDelaySec: 5 | 10 | 15;
  bgmEnabled: boolean;
  yearlySummaryEnabled: boolean;
}

interface SettingsModalProps {
  settings: GameSettings;
  soundEnabled: boolean;
  onUpdateSettings: (next: GameSettings) => void;
  onToggleSound: () => void;
  onExportSave?: () => void;
  onImportSaveFile?: (file: File) => Promise<boolean>;
  onOpenUpdates?: () => void;
  onOpenRedeemCode?: () => void;
  onClose: () => void;
}

const DELAY_OPTIONS: (5 | 10 | 15)[] = [5, 10, 15];

const DarkSwitch: React.FC<{ checked: boolean; onToggle: () => void; ariaLabel?: string }> = ({
  checked,
  onToggle,
  ariaLabel,
}) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={ariaLabel}
    onClick={onToggle}
    className={`relative w-12 h-7 rounded-full border transition-colors shrink-0 cursor-pointer ${
      checked
        ? 'bg-[#1a565d] border-[#6edcd5] shadow-[0_0_10px_rgba(110,220,213,0.28)]'
        : 'bg-[#2a201c] border-[#5d4c3f]'
    }`}
  >
    <span
      className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full shadow transition-transform ${
        checked ? 'translate-x-5 bg-[#fff3cc]' : 'translate-x-0 bg-[#9b8b7c]'
      }`}
    />
  </button>
);

export const SettingsModal: React.FC<SettingsModalProps> = ({
  settings,
  soundEnabled,
  onUpdateSettings,
  onToggleSound,
  onExportSave,
  onImportSaveFile,
  onOpenUpdates,
  onOpenRedeemCode,
  onClose,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const [bgmSnapshot, setBgmSnapshot] = useState(() => xianxiaBgmEngine.getStateSnapshot());

  useEffect(() => {
    return xianxiaBgmEngine.subscribe(() => {
      setBgmSnapshot(xianxiaBgmEngine.getStateSnapshot());
    });
  }, []);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !onImportSaveFile) return;
    const ok = await onImportSaveFile(file);
    setNotice(
      ok
        ? { ok: true, text: 'นำเข้าข้อมูลเซฟเรียบร้อยแล้ว' }
        : { ok: false, text: 'ไฟล์เซฟไม่ถูกต้องหรือไม่รองรับ' }
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/72 backdrop-blur-[3px] flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-modal-title"
        className="xian-modal-shell wox-modal-animate w-full sm:max-w-md max-h-[90vh] flex flex-col overflow-hidden rounded-t-[8px] sm:rounded-[6px]"
      >
        {/* Header */}
        <div className="xian-modal-header px-4 py-3 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-7 h-7 rounded-[4px] bg-[#1d1413] border border-[#d8b261]/75 flex items-center justify-center shrink-0">
              <Settings className="w-3.5 h-3.5 text-[#f0cc75]" />
            </div>
            <h3 id="settings-modal-title" className="font-xian text-sm font-bold text-[#fff4d9] truncate">
              ตั้งค่าเกม
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดตั้งค่า"
            className="xian-btn min-h-[34px] min-w-[34px] flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4 text-[#f3ead8]" />
          </button>
        </div>

        {/* Body */}
        <div className="xian-modal-body flex-1 overflow-y-auto xian-scrollbar p-4 space-y-3">
          {notice && (
            <div
              className={`px-3 py-2 rounded-[4px] border text-xs flex items-center gap-1.5 ${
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

          {/* Auto-Select Important Event Setting */}
          <div className="xian-card p-3.5 space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#fff4dc]">
                  <Sparkles className="w-3.5 h-3.5 text-[#f0cc75] shrink-0" />
                  <span>สุ่มเลือกเหตุการณ์สำคัญอัตโนมัติ</span>
                </div>
                <p className="text-[11px] text-[#b8a996] mt-1 leading-relaxed">
                  เมื่อเกิดเหตุการณ์สำคัญแล้วไม่ได้กดเลือกภายในเวลาที่กำหนด ระบบจะสุ่มเลือกตัวเลือกที่เงื่อนไขผ่านให้เองโดยอัตโนมัติ
                </p>
              </div>
              <DarkSwitch
                checked={settings.autoSelectEvent}
                ariaLabel="สุ่มเลือกเหตุการณ์สำคัญอัตโนมัติ"
                onToggle={() =>
                  onUpdateSettings({
                    ...settings,
                    autoSelectEvent: !settings.autoSelectEvent,
                  })
                }
              />
            </div>

            {settings.autoSelectEvent && (
              <div className="pt-2.5 border-t border-[#42352c] flex items-center justify-between gap-2 flex-wrap">
                <span className="text-[11px] font-semibold text-[#c7b8a6] inline-flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-[#82ece4]" />
                  เวลานับถอยหลัง:
                </span>
                <div className="flex items-center gap-1.5">
                  {DELAY_OPTIONS.map((sec) => {
                    const active = settings.autoSelectDelaySec === sec;
                    return (
                      <button
                        key={sec}
                        type="button"
                        onClick={() =>
                          onUpdateSettings({
                            ...settings,
                            autoSelectDelaySec: sec,
                          })
                        }
                        className={`min-h-[30px] px-2.5 text-xs font-num font-bold cursor-pointer ${
                          active ? 'xian-btn-active' : 'xian-btn'
                        }`}
                      >
                        {sec} วิ
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Yearly Summary Popup at High Speed (2x / 5x) */}
          <div className="xian-card p-3.5 flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#fff4dc]">
                <Calendar className="w-3.5 h-3.5 text-[#82ece4] shrink-0" />
                <span>สรุปผลประจำปีอัตโนมัติ (เมื่อเร่งเวลา 2x / 5x)</span>
              </div>
              <p className="text-[11px] text-[#b8a996] mt-1 leading-relaxed">
                แสดงป๊อปอัปสรุปเหตุการณ์เด่น สถานะวิกฤต และความพร้อมทะลวงขั้นเมื่อขึ้นปีใหม่ขณะเร่งความเร็วสูง ป้องกันการพลาดเหตุการณ์สำคัญ
              </p>
            </div>
            <DarkSwitch
              checked={settings.yearlySummaryEnabled}
              ariaLabel="สรุปผลประจำปีอัตโนมัติ"
              onToggle={() =>
                onUpdateSettings({
                  ...settings,
                  yearlySummaryEnabled: !settings.yearlySummaryEnabled,
                })
              }
            />
          </div>

          {/* Background Music Setting */}
          <div className="xian-card p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 min-w-0">
                <Music
                  className={`w-4 h-4 shrink-0 ${
                    settings.bgmEnabled ? 'text-[#82ece4]' : 'text-[#8a7c6e]'
                  }`}
                />
                <div className="min-w-0">
                  <div className="text-xs font-bold text-[#fff4dc]">
                    เพลงบรรเลงในเกม ({BGM_TRACKS.length} บทเพลง)
                  </div>
                  <div className="text-[11px] text-[#b8a996] truncate">
                    {settings.bgmEnabled
                      ? `กำลังบรรเลง: ${bgmSnapshot.currentTrack.title}${bgmSnapshot.isManual ? ' (เลือกเอง)' : ' (อัตโนมัติตามฉาก)'}`
                      : 'ปิดเพลงพื้นหลังอยู่'}
                  </div>
                </div>
              </div>
              <DarkSwitch
                checked={settings.bgmEnabled}
                ariaLabel="เพลงบรรเลงในเกม"
                onToggle={() =>
                  onUpdateSettings({
                    ...settings,
                    bgmEnabled: !settings.bgmEnabled,
                  })
                }
              />
            </div>

            {settings.bgmEnabled && (
              <div className="pt-2 border-t border-[#42352c] flex items-center justify-between gap-2 flex-wrap">
                <span className="text-[10px] text-[#a99886] truncate">
                  {bgmSnapshot.currentTrack.mood}
                </span>
                <div className="flex items-center gap-1.5 shrink-0">
                  {bgmSnapshot.isManual && (
                    <button
                      type="button"
                      onClick={() => {
                        xianxiaBgmEngine.selectTrack('auto');
                        playTone('tap', soundEnabled);
                      }}
                      className="xian-btn-jade min-h-[30px] px-2.5 text-[11px] inline-flex items-center gap-1 cursor-pointer"
                    >
                      <SparkleIcon className="w-3 h-3" />
                      ตามฉากอัตโนมัติ
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      xianxiaBgmEngine.cycleNextTrack();
                      playTone('chime', soundEnabled);
                    }}
                    className="xian-btn min-h-[30px] px-2.5 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <SkipForward className="w-3 h-3 text-[#f0cc75]" />
                    เปลี่ยนเพลงถัดไป
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Sound Setting */}
          <div className="xian-card p-3.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              {soundEnabled ? (
                <Volume2 className="w-4 h-4 text-[#f0cc75] shrink-0" />
              ) : (
                <VolumeX className="w-4 h-4 text-[#8a7c6e] shrink-0" />
              )}
              <div>
                <div className="text-xs font-bold text-[#fff4dc]">เสียงเอฟเฟกต์ในเกม</div>
                <div className="text-[11px] text-[#b8a996]">
                  {soundEnabled
                    ? 'เปิดเสียงทะลวงขั้น ทัณฑ์สวรรค์ กระบี่ และกิจกรรม'
                    : 'ปิดเสียงเอฟเฟกต์ชั่วคราว'}
                </div>
              </div>
            </div>
            <DarkSwitch
              checked={soundEnabled}
              ariaLabel="เสียงเอฟเฟกต์ในเกม"
              onToggle={() => {
                const nextEnabled = !soundEnabled;
                onToggleSound();
                if (nextEnabled) {
                  playTone('chime', true);
                }
              }}
            />
          </div>

          {/* Save Backup (Export / Import) */}
          {(onExportSave || onImportSaveFile) && (
            <div className="xian-card p-3.5 space-y-2.5">
              <div className="text-xs font-bold text-[#fff4dc]">
                สำรองและนำเข้าข้อมูลเซฟ (.json)
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {onExportSave && (
                  <button
                    type="button"
                    onClick={() => {
                      onExportSave();
                      setNotice({ ok: true, text: 'ส่งออกไฟล์เซฟ (.json) สำเร็จแล้ว' });
                    }}
                    className="xian-btn min-h-[38px] px-3 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5 text-[#82ece4]" />
                    ส่งออกเซฟ (Export)
                  </button>
                )}

                {onImportSaveFile && (
                  <>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".json,application/json"
                      onChange={(e) => void handleFileChange(e)}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="xian-btn min-h-[38px] px-3 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5 text-[#f0cc75]" />
                      นำเข้าเซฟ (Import)
                    </button>
                  </>
                )}
              </div>
            </div>
          )}

          {onOpenRedeemCode && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenRedeemCode();
              }}
              className="wox-btn-gold w-full min-h-[38px] px-3 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Gift className="w-3.5 h-3.5" />
              <span>กรอกโค้ดรับของรางวัล (Gift Code)</span>
            </button>
          )}

          {onOpenUpdates && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenUpdates();
              }}
              className="xian-btn w-full min-h-[38px] px-3 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <ScrollText className="w-3.5 h-3.5 text-[#82ece4]" />
              <span>ดูบันทึกอัปเดตล่าสุด (เวอร์ชัน {CURRENT_GAME_VERSION})</span>
            </button>
          )}
        </div>

        {/* Sticky Footer */}
        <div className="xian-modal-footer px-4 py-3 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="xian-btn-crimson w-full min-h-[42px] font-xian text-xs sm:text-sm font-bold cursor-pointer"
          >
            บันทึกและปิดหน้าต่าง
          </button>
        </div>
      </div>
    </div>
  );
};
