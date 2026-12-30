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
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="wox-modal-shell wox-modal-animate w-full sm:max-w-md max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-4 py-3 border-b-2 border-[#e2b45a]/65 flex items-center justify-between gap-2 bg-[#18382e] text-[#f6f9f6]">
          <div className="flex items-center gap-2 min-w-0">
            <Settings className="w-4 h-4 text-[#e2b45a] shrink-0" />
            <h3 className="text-sm font-bold truncate">ตั้งค่าเกม</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดตั้งค่า"
            className="min-h-[34px] min-w-[34px] rounded-[3px] bg-white/10 hover:bg-white/20 text-[#d7ebe2] flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto custom-scrollbar p-4 sm:p-5 space-y-3.5 bg-[#f6f9f6]">
          {notice && (
            <div
              className={`px-3 py-2 rounded-[3px] border text-xs flex items-center gap-1.5 ${
                notice.ok
                  ? 'bg-[#e7f3ec] border-[#8ec2a6] text-[#1c4b3d]'
                  : 'bg-[#fbece8] border-[#e2a89c] text-[#8c2d1e]'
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
          <div className="wox-card p-3.5 space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#1d2724]">
                  <Sparkles className="w-3.5 h-3.5 text-[#a6761e] shrink-0" />
                  <span>สุ่มเลือกเหตุการณ์สำคัญอัตโนมัติ</span>
                </div>
                <p className="text-[11px] text-[#56655f] mt-1 leading-relaxed">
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
                  settings.autoSelectEvent ? 'bg-[#2c6b59]' : 'bg-[#c4d3cb]'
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
              <div className="pt-2.5 border-t border-[#d8e3dd] flex items-center justify-between gap-2 flex-wrap">
                <span className="text-[11px] font-semibold text-[#4b5b54] inline-flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-[#2c6b59]" />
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
                        className={`min-h-[32px] px-2.5 text-xs font-num font-bold cursor-pointer ${
                          active ? 'wox-btn-primary' : 'wox-btn'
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
          <div className="wox-card p-3.5 flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#1d2724]">
                <Calendar className="w-3.5 h-3.5 text-[#2c6b59] shrink-0" />
                <span>สรุปผลประจำปีอัตโนมัติ (เมื่อเร่งเวลา 2x / 5x)</span>
              </div>
              <p className="text-[11px] text-[#56655f] mt-1 leading-relaxed">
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
                settings.yearlySummaryEnabled ? 'bg-[#2c6b59]' : 'bg-[#c4d3cb]'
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
          <div className="wox-card p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 min-w-0">
                <Music
                  className={`w-4 h-4 shrink-0 ${
                    settings.bgmEnabled ? 'text-[#2c6b59]' : 'text-[#7d8b84]'
                  }`}
                />
                <div className="min-w-0">
                  <div className="text-xs font-bold text-[#1d2724]">
                    เพลงบรรเลงในเกม ({BGM_TRACKS.length} บทเพลง)
                  </div>
                  <div className="text-[11px] text-[#56655f] truncate">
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
                  settings.bgmEnabled ? 'bg-[#2c6b59]' : 'bg-[#c4d3cb]'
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
              <div className="pt-2 border-t border-[#d8e3dd] flex items-center justify-between gap-2 flex-wrap">
                <span className="text-[10px] text-[#56655f] truncate">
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
                      className="min-h-[30px] px-2.5 rounded-[3px] bg-[#e7f3ec] hover:bg-[#d5ead8] border border-[#8ec2a6] text-[#1c4b3d] text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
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
                    className="wox-btn min-h-[30px] px-2.5 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <SkipForward className="w-3 h-3 text-[#2c6b59]" />
                    เปลี่ยนเพลงถัดไป
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Sound Setting */}
          <div className="wox-card p-3.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              {soundEnabled ? (
                <Volume2 className="w-4 h-4 text-[#2c6b59] shrink-0" />
              ) : (
                <VolumeX className="w-4 h-4 text-[#7d8b84] shrink-0" />
              )}
              <div>
                <div className="text-xs font-bold text-[#1d2724]">เสียงเอฟเฟกต์ในเกม</div>
                <div className="text-[11px] text-[#56655f]">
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
                soundEnabled ? 'bg-[#2c6b59]' : 'bg-[#c4d3cb]'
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
            <div className="wox-card p-3.5 space-y-2.5">
              <div className="text-xs font-bold text-[#1d2724]">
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
                    className="wox-btn min-h-[38px] px-3 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5 text-[#2c6b59]" />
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
                      className="wox-btn min-h-[38px] px-3 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5 text-[#a6761e]" />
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
              className="wox-btn w-full min-h-[38px] px-3 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <ScrollText className="w-3.5 h-3.5 text-[#2c6b59]" />
              <span>ดูบันทึกอัปเดตล่าสุด (เวอร์ชัน {CURRENT_GAME_VERSION})</span>
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            className="wox-btn-primary w-full min-h-[42px] text-xs font-bold cursor-pointer"
          >
            บันทึกและปิดหน้าต่าง
          </button>
        </div>
      </div>
    </div>
  );
};
