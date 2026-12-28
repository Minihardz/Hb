import React from 'react';
import { Ban, Ticket, ArrowLeftRight, Clock } from 'lucide-react';
import { BanInfo } from '../types/game';

interface BanLockoutModalProps {
  characterName: string;
  banInfo: BanInfo;
  onOpenTickets: () => void;
  onSwitchCharacter: () => void;
}

function formatDate(iso: string | null): string {
  if (!iso) return 'ไม่มีกำหนด (ถาวร)';
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return 'ไม่มีกำหนด';
    return d.toLocaleString('th-TH', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return 'ไม่มีกำหนด';
  }
}

export const BanLockoutModal: React.FC<BanLockoutModalProps> = ({
  characterName,
  banInfo,
  onOpenTickets,
  onSwitchCharacter,
}) => {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="บัญชีหรือตัวละครถูกแบน"
      className="fixed inset-0 z-[60] bg-[#161918]/85 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div className="w-full max-w-md bg-[#FCF9F2] border-2 border-[#A8382B] rounded-2xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="bg-[#8F352A] text-white px-5 py-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
            <Ban className="w-5 h-5 text-[#FFD8D3]" />
          </div>
          <div className="min-w-0">
            <h2 className="text-base font-bold leading-snug">บัญชี / ตัวละครถูกแบน</h2>
            <p className="text-xs text-[#FBE0DC] truncate">
              ตัวละคร: {characterName} · ระงับการเล่นเกมทั้งหมดชั่วคราว/ถาวร
            </p>
          </div>
        </div>

        {/* Details */}
        <div className="p-5 space-y-3.5 text-xs">
          <div className="p-3.5 rounded-xl bg-[#FBECE8] border border-[#E2A89C] space-y-2 text-[#4A1C16]">
            <div>
              <span className="font-bold">เหตุผลที่ถูกแบน:</span>
              <p className="mt-0.5 text-[#1D2420] font-medium leading-relaxed">
                {banInfo.reason || 'ละเมิดกติกาการเล่นในยุทธภพ'}
              </p>
            </div>
            <div className="pt-2 border-t border-[#E8BFB6] flex items-center justify-between gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1 font-bold">
                <Clock className="w-3.5 h-3.5 text-[#8F352A]" />
                ระยะเวลาแบน: {banInfo.durationLabel || 'ถาวร'}
              </span>
              {banInfo.bannedBy && (
                <span className="text-[11px] text-[#6B2B23]">
                  โดย: {banInfo.bannedBy}
                </span>
              )}
            </div>
            <div className="text-[11px] text-[#6B2B23]">
              สิ้นสุดการแบน: <span className="font-num font-semibold">{formatDate(banInfo.expiresAt)}</span>
            </div>
          </div>

          <p className="text-[11px] text-[#55605A] leading-relaxed">
            ระบบได้หยุดการเดินเวลา เหตุการณ์ การฝึกตน การสุ่ม และการรับรางวัลทั้งหมดของตัวละครนี้ไว้แล้ว หากท่านคิดว่าเป็นการเข้าใจผิด สามารถยื่นคำร้องผ่านระบบตั๋วเพื่อติดต่อทีมงานได้
          </p>

          <div className="space-y-2 pt-1">
            <button
              type="button"
              onClick={onOpenTickets}
              className="w-full min-h-[44px] rounded-xl bg-[#1E5B45] hover:bg-[#174836] text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
            >
              <Ticket className="w-4 h-4" />
              ติดต่อทีมงาน / ยื่นอุทธรณ์ (ระบบตั๋ว)
            </button>

            <button
              type="button"
              onClick={onSwitchCharacter}
              className="w-full min-h-[42px] rounded-xl bg-white hover:bg-[#F4EFE6] border border-[#C9BEA8] text-[#1D2420] text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
            >
              <ArrowLeftRight className="w-4 h-4" />
              กลับหน้าหลัก / สลับตัวละคร
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
