import React, { useState } from 'react';
import { CheckCircle2, Gift, Sparkles } from 'lucide-react';
import { getItemById } from '../data/lore';
import {
  formatGiftCodeRewardSummary,
  normalizeGiftCode,
  type GiftCodeRewards,
} from '../utils/giftCodeUtils';
import { ItemArtwork } from './ItemArtwork';
import { PixelCloseIcon, PixelGiftIcon } from './PixelIcons';

interface RedeemCodeModalProps {
  characterName: string;
  isAuthenticated: boolean;
  getIdToken: () => Promise<string | null>;
  onRewardsClaimed: (payload: {
    code: string;
    title: string;
    rewards: GiftCodeRewards;
    remaining: number;
  }) => void;
  onClose: () => void;
}

export const RedeemCodeModal: React.FC<RedeemCodeModalProps> = ({
  characterName,
  isAuthenticated,
  getIdToken,
  onRewardsClaimed,
  onClose,
}) => {
  const [codeInput, setCodeInput] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [claimedResult, setClaimedResult] = useState<{
    code: string;
    title: string;
    rewards: GiftCodeRewards;
    remaining: number;
  } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setClaimedResult(null);

    const normalized = normalizeGiftCode(codeInput);
    if (!normalized) {
      setErrorMsg('กรุณากรอกรหัสโค้ดของขวัญก่อนกดรับรางวัล');
      return;
    }

    if (!isAuthenticated) {
      setErrorMsg('กรุณาเข้าสู่ระบบบัญชีก่อนกรอกโค้ดรับของรางวัล');
      return;
    }

    setSubmitting(true);
    try {
      const token = await getIdToken();
      if (!token) {
        setErrorMsg('ไม่สามารถยืนยันสิทธิ์บัญชีได้ กรุณาเข้าสู่ระบบใหม่อีกครั้ง');
        return;
      }

      const res = await fetch('/api/gift-codes/redeem', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          code: normalized,
          characterName,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setErrorMsg(data.error || 'ไม่สามารถรับของรางวัลจากโค้ดนี้ได้');
        return;
      }

      const payload = {
        code: String(data.code || normalized),
        title: String(data.title || 'โค้ดแจกของรางวัล'),
        rewards: data.rewards as GiftCodeRewards,
        remaining: typeof data.remaining === 'number' ? data.remaining : 0,
      };
      setClaimedResult(payload);
      setCodeInput('');
      onRewardsClaimed(payload);
    } catch {
      setErrorMsg('เชื่อมต่อเซิร์ฟเวอร์ไม่สำเร็จ กรุณาลองใหม่อีกครั้ง');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="redeem-code-modal-title"
      data-testid="redeem-code-modal"
    >
      <div className="w-full max-w-md border-2 border-[#1f4232] bg-[#fdfbf5] rounded-[4px] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-4 py-3 bg-[#1b3b2c] text-[#fdfbf5] border-b-2 border-[#12291e]">
          <div className="flex items-center gap-2 min-w-0">
            <PixelGiftIcon className="w-5 h-5 text-[#f4d47c] shrink-0" />
            <div className="min-w-0">
              <h2 id="redeem-code-modal-title" className="text-sm font-bold truncate">
                กรอกโค้ดรับของรางวัล
              </h2>
              <p className="text-[11px] text-[#c7ddd0] truncate">
                ของรางวัลจะถูกส่งเข้าตัวละคร {characterName || 'ผู้ฝึกตน'} ทันที
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดหน้าต่างกรอกโค้ด"
            className="w-8 h-8 inline-flex items-center justify-center border border-[#476b59] bg-[#254d3a] hover:bg-[#31634b] text-[#fdfbf5] rounded-[3px] cursor-pointer shrink-0"
          >
            <PixelCloseIcon className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 space-y-3.5">
          {!isAuthenticated && (
            <div className="px-3 py-2 border border-[#d6b36b] bg-[#fbf5e3] text-[#6d4b10] text-xs font-bold rounded-[3px]">
              กรุณาเข้าสู่ระบบบัญชี (Google) เพื่อใช้สิทธิ์รับโค้ดของขวัญ (1 บัญชีรับได้ 1 ครั้งต่อโค้ด)
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3">
            <div>
              <label
                htmlFor="player-redeem-code-input"
                className="block text-xs font-bold text-[#1f3a2d] mb-1.5"
              >
                รหัสโค้ดของขวัญ (Gift Code)
              </label>
              <input
                id="player-redeem-code-input"
                type="text"
                value={codeInput}
                onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
                maxLength={32}
                autoComplete="off"
                placeholder="กรอกรหัสโค้ด เช่น XIAN-8888"
                className="w-full px-3 py-2.5 text-sm font-mono font-bold tracking-wider uppercase border-2 border-[#b9ae92] bg-white text-[#182921] rounded-[3px] focus:border-[#1f5c3a] focus:outline-none"
              />
            </div>

            {errorMsg && (
              <div
                role="alert"
                data-testid="redeem-code-error"
                className="px-3 py-2 border-2 border-[#a83232] bg-[#fdf0f0] text-[#7c1f1f] text-xs font-bold rounded-[3px]"
              >
                {errorMsg}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              data-testid="redeem-code-submit"
              className="w-full min-h-[42px] px-4 py-2 text-xs font-bold border-2 border-[#133824] bg-[#1f5c3a] hover:bg-[#194a2f] disabled:opacity-50 text-[#fdfbf5] rounded-[3px] inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Gift className="w-4 h-4" />
              <span>{submitting ? 'กำลังตรวจสอบโค้ด...' : 'ยืนยันรับของรางวัล'}</span>
            </button>
          </form>

          {/* Success Result Card */}
          {claimedResult && (
            <div
              role="status"
              data-testid="redeem-code-success"
              className="border-2 border-[#1f6b40] bg-[#eaf7ef] rounded-[3px] p-3.5 space-y-2"
            >
              <div className="flex items-center gap-2 text-[#14522f] font-bold text-xs">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>รับของรางวัลจากโค้ด {claimedResult.code} สำเร็จแล้ว!</span>
              </div>
              <div className="text-[11px] font-bold text-[#254534]">{claimedResult.title}</div>

              <div className="bg-white border border-[#b7dcc6] rounded-[3px] p-2.5 space-y-1.5">
                <div className="text-[11px] font-bold text-[#1d4c32] inline-flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>รายการที่ได้รับเข้ากระเป๋าแล้ว:</span>
                </div>
                <ul className="text-xs text-[#182921] space-y-1 pl-1">
                  {claimedResult.rewards.silver > 0 && (
                    <li>• เงินตำลึง +{claimedResult.rewards.silver.toLocaleString()}</li>
                  )}
                  {claimedResult.rewards.spiritStones > 0 && (
                    <li>• หินวิญญาณ +{claimedResult.rewards.spiritStones.toLocaleString()}</li>
                  )}
                  {claimedResult.rewards.fame > 0 && (
                    <li>• ชื่อเสียง +{claimedResult.rewards.fame.toLocaleString()}</li>
                  )}
                  {claimedResult.rewards.items.map((item) => {
                    const meta = getItemById(item.itemId);
                    return (
                      <li key={item.itemId} className="flex items-center gap-2 py-0.5">
                        {meta && <ItemArtwork item={meta} size="xs" />}
                        <span className="font-semibold">
                          {meta?.name || item.itemId} ×{item.quantity}
                        </span>
                      </li>
                    );
                  })}
                </ul>
                <div className="text-[10px] text-[#556d60] pt-1 border-t border-[#e5efe9]">
                  สรุป: {formatGiftCodeRewardSummary(claimedResult.rewards)}
                </div>
              </div>
            </div>
          )}

          <div className="text-[11px] text-[#607067] leading-relaxed">
            หมายเหตุ: โค้ดแต่ละรหัสจำกัดจำนวนผู้รับและใช้ได้ 1 ครั้งต่อ 1 บัญชี ไม่แยกตัวพิมพ์เล็ก-ใหญ่
          </div>
        </div>
      </div>
    </div>
  );
};
