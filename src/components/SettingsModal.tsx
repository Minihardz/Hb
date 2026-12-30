import React, { useRef, useState } from 'react';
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
import { useEffect } from 'react';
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
    <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="w-full sm:max-w-md max-h-[90vh] bg-[#FCF9F2] border border-[#C9BEA8] rounded-t-2xl sm:rounded-2xl shadow-xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-4 py-3 border-b border-[#E6DFD1] flex items-center justify-between gap-2 bg-[#F4EFE6]">
          <div className="flex items-center gap-2 min-w-0">
            <Settings className="w-4 h-4 text-[#1E5B45] shrink-0" />
            <h3 className="text-sm font-bold text-[#1D2420] truncate">ตั้งค่าเกม</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดตั้งค่า"
            className="min-h-[40px] min-w-[40px] rounded-xl bg-white border border-[#D4CBB8] hover:bg-[#EAE2D3] text-[#55605A] flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto custom-scrollbar p-4 sm:p-5 space-y-4">
          {notice && (
            <div
              className={`px-3 py-2 rounded-xl border text-xs flex items-center gap-1.5 ${
                notice.ok
                  ? 'bg-[#E5F2EB] border-[#8EC2A6] text-[#1E5B45]'
                  : 'bg-[#FBECE8] border-[#E2A89C] text-[#8C2D1E]'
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
          <div className="p-3.5 rounded-xl bg-white border border-[#DDD4C4] space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#1D2420]">
                  <Sparkles className="w-3.5 h-3.5 text-[#A66A14] shrink-0" />
                  <span>สุ่มเลือกเหตุการณ์สำคัญอัตโนมัติ</span>
                </div>
                <p className="text-[11px] text-[#55605A] mt-1 leading-relaxed">
                  เมื่อเกิดเหตุการณ์สำคัญแล้วไม่ได้กดเลือกภายในเวลาที่กำหนด ระบบจะสุ่มเลือกตัวเลือกที่เงื่อนไขผ่านให้เองโดยอัตโนมัติ
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={settings.autoSelectEvent}
                onClick={() =>
                  onUpdateSettings({
                    ...settings,
                    autoSelectEvent: !settings.autoSelectEvent,
                  })
                }
                className={`relative w-12 h-7 rounded-full transition-colors shrink-0 cursor-pointer ${
                  settings.autoSelectEvent ? 'bg-[#1E5B45]' : 'bg-[#CFC6B4]'
                }`}
              >
                <span
                  className={`absolute top-1 left-1 w-5 h-5 rounded-full bg-white shadow transition-transform ${
                    settings.autoSelectEvent ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {settings.autoSelectEvent && (
              <div className="pt-2.5 border-t border-[#EAE2D3] flex items-center justify-between gap-2 flex-wrap">
                <span className="text-[11px] font-semibold text-[#4B554E] inline-flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-[#1E5B45]" />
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
                        className={`min-h-[34px] px-2.5 rounded-lg border text-xs font-num font-bold transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#1E5B45] border-[#1E5B45] text-white'
                            : 'bg-[#FAF7F0] border-[#D4CBB8] text-[#1D2420] hover:bg-[#EFE9DC]'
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
          <div className="p-3.5 rounded-xl bg-white border border-[#DDD4C4] flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#1D2420]">
                <Calendar className="w-3.5 h-3.5 text-[#1E5B45] shrink-0" />
                <span>สรุปผลประจำปีอัตโนมัติ (เมื่อเร่งเวลา 2x / 5x)</span>
              </div>
              <p className="text-[11px] text-[#55605A] mt-1 leading-relaxed">
                แสดงป๊อปอัปสรุปเหตุการณ์เด่น สถานะวิกฤต และความพร้อมทะลวงขั้นเมื่อขึ้นปีใหม่ขณะเร่งความเร็วสูง ป้องกันการพลาดเหตุการณ์สำคัญ
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.yearlySummaryEnabled}
              onClick={() =>
                onUpdateSettings({
                  ...settings,
                  yearlySummaryEnabled: !settings.yearlySummaryEnabled,
                })
              }
              className={`relative w-12 h-7 rounded-full transition-colors shrink-0 cursor-pointer ${
                settings.yearlySummaryEnabled ? 'bg-[#1E5B45]' : 'bg-[#CFC6B4]'
              }`}
            >
              <span
                className={`absolute top-1 left-1 w-5 h-5 rounded-full bg-white shadow transition-transform ${
                  settings.yearlySummaryEnabled ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {/* Background Music (8 Xianxia Tracks) Setting */}
          <div className="p-3.5 rounded-xl bg-white border border-[#DDD4C4] space-y-2.5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 min-w-0">
                <Music
                  className={`w-4 h-4 shrink-0 ${
                    settings.bgmEnabled ? 'text-[#1E5B45]' : 'text-[#7D8580]'
                  }`}
                />
                <div className="min-w-0">
                  <div className="text-xs font-bold text-[#1D2420]">
                    เพลงบรรเลงในเกม ({BGM_TRACKS.length} บทเพลง)
                  </div>
                  <div className="text-[11px] text-[#55605A] truncate">
                    {settings.bgmEnabled
                      ? `กำลังบรรเลง: ${bgmSnapshot.currentTrack.title}${bgmSnapshot.isManual ? ' (เลือกเอง)' : ' (อัตโนมัติตามฉาก)'}`
                      : 'ปิดเพลงพื้นหลังอยู่'}
                  </div>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={settings.bgmEnabled}
                onClick={() =>
                  onUpdateSettings({
                    ...settings,
                    bgmEnabled: !settings.bgmEnabled,
                  })
                }
                className={`relative w-12 h-7 rounded-full transition-colors shrink-0 cursor-pointer ${
                  settings.bgmEnabled ? 'bg-[#1E5B45]' : 'bg-[#CFC6B4]'
                }`}
              >
                <span
                  className={`absolute top-1 left-1 w-5 h-5 rounded-full bg-white shadow transition-transform ${
                    settings.bgmEnabled ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {settings.bgmEnabled && (
              <div className="pt-2 border-t border-[#EAE2D3] flex items-center justify-between gap-2 flex-wrap">
                <span className="text-[10px] text-[#55605A] truncate">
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
                      className="min-h-[30px] px-2.5 rounded-lg bg-[#E5F2EB] hover:bg-[#D5EAD8] border border-[#8EC2A6] text-[#1E5B45] text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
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
                    className="min-h-[30px] px-2.5 rounded-lg bg-[#FAF7F0] hover:bg-[#EFE9DC] border border-[#D4CBB8] text-[#1D2420] text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <SkipForward className="w-3 h-3 text-[#1E5B45]" />
                    เปลี่ยนเพลงถัดไป
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Sound Setting */}
          <div className="p-3.5 rounded-xl bg-white border border-[#DDD4C4] flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              {soundEnabled ? (
                <Volume2 className="w-4 h-4 text-[#1E5B45] shrink-0" />
              ) : (
                <VolumeX className="w-4 h-4 text-[#7D8580] shrink-0" />
              )}
              <div>
                <div className="text-xs font-bold text-[#1D2420]">เสียงเอฟเฟกต์ในเกม</div>
                <div className="text-[11px] text-[#55605A]">
                  {soundEnabled
                    ? 'เปิดเสียงทะลวงขั้น ทัณฑ์สวรรค์ กระบี่ และกิจกรรม'
                    : 'ปิดเสียงเอฟเฟกต์ชั่วคราว'}
                </div>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={soundEnabled}
              onClick={() => {
                const nextEnabled = !soundEnabled;
                onToggleSound();
                if (nextEnabled) {
                  playTone('chime', true);
                }
              }}
              className={`relative w-12 h-7 rounded-full transition-colors shrink-0 cursor-pointer ${
                soundEnabled ? 'bg-[#1E5B45]' : 'bg-[#CFC6B4]'
              }`}
            >
              <span
                className={`absolute top-1 left-1 w-5 h-5 rounded-full bg-white shadow transition-transform ${
                  soundEnabled ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {/* Save Backup (Export / Import) */}
          {(onExportSave || onImportSaveFile) && (
            <div className="p-3.5 rounded-xl bg-white border border-[#DDD4C4] space-y-2.5">
              <div className="text-xs font-bold text-[#1D2420]">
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
                    className="min-h-[40px] px-3 rounded-xl bg-[#FAF7F0] hover:bg-[#EFE9DC] border border-[#D4CBB8] text-[#1D2420] text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5 text-[#1E5B45]" />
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
                      className="min-h-[40px] px-3 rounded-xl bg-[#FAF7F0] hover:bg-[#EFE9DC] border border-[#D4CBB8] text-[#1D2420] text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5 text-[#9B6318]" />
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
              className="w-full min-h-[40px] px-3 rounded-xl bg-[#FBF4E4] hover:bg-[#F3E6C8] border border-[#D4B87E] text-[#6E470D] text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Gift className="w-3.5 h-3.5 text-[#9B6318]" />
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
              className="w-full min-h-[40px] px-3 rounded-xl bg-[#FAF7F0] hover:bg-[#EFE9DC] border border-[#D4CBB8] text-[#1D2420] text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <ScrollText className="w-3.5 h-3.5 text-[#1E5B45]" />
              <span>ดูบันทึกอัปเดตล่าสุด (เวอร์ชัน {CURRENT_GAME_VERSION})</span>
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            className="w-full min-h-[44px] rounded-xl bg-[#1E5B45] hover:bg-[#174836] text-white text-xs font-bold cursor-pointer transition-colors"
          >
            บันทึกและปิดหน้าต่าง
          </button>
        </div>
      </div>
    </div>
  );
};
