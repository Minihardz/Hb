import React from 'react';
import { Gavel, Sparkles, X, Coins, Gem, CheckCircle2, SkipForward } from 'lucide-react';
import { RARITY_LABELS, getItemById } from '../data/lore';
import { AuctionSessionState, GameState, Rarity } from '../types/game';
import { ItemArtwork } from './ItemArtwork';

interface AuctionHouseModalProps {
  session: AuctionSessionState;
  gameState: GameState;
  onBid: () => void;
  onPass: () => void;
  onCloseSession: () => void;
  onMinimize: () => void;
}

const RARITY_BADGE_CLASS: Record<Rarity, string> = {
  common: 'bg-[#e6ece8] text-[#4c5b54] border-[#b7c8bf]',
  uncommon: 'bg-[#dff1e8] text-[#1c5945] border-[#8bbfa8]',
  rare: 'bg-[#e2edf7] text-[#234d7a] border-[#8fb3d4]',
  legendary: 'bg-[#fbf0d5] text-[#8f5c0d] border-[#dfb55c]',
};

const TIER_LABEL: Record<AuctionSessionState['tier'], string> = {
  regional: 'หอประมูลตลาดท้องถิ่น',
  imperial: 'มหกรรมประมูลเมืองหลวง',
  mystic: 'งานประมูลลับสายเซียน',
};

export const AuctionHouseModal: React.FC<AuctionHouseModalProps> = ({
  session,
  gameState,
  onBid,
  onPass,
  onCloseSession,
  onMinimize,
}) => {
  const activeLot = !session.completed ? session.lots[session.currentLotIndex] : null;
  const activeItem = activeLot ? getItemById(activeLot.itemId) : null;
  const wonLots = session.lots.filter((l) => l.status === 'won');

  const nextBidAmount = activeLot
    ? activeLot.highestBidder === 'none'
      ? activeLot.startingBid
      : activeLot.currentBid + activeLot.minIncrement
    : 0;
  const unitLabel = activeLot?.currency === 'stones' ? 'หินวิญญาณ' : 'ตำลึง';
  const playerCurrency =
    activeLot?.currency === 'stones' ? gameState.spiritStones : gameState.silver;
  const canAfford = Boolean(activeLot && playerCurrency >= nextBidAmount);

  return (
    <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="wox-modal-shell wox-modal-animate w-full max-w-lg overflow-hidden">
        {/* Imperial Gold & Deep Jade Header */}
        <div className="bg-gradient-to-r from-[#17362c] via-[#1f473a] to-[#17362c] text-[#f7f2e4] px-4 py-3 border-b-2 border-[#e2b45a] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Gavel className="w-4 h-4 text-[#f1c96b] shrink-0" />
            <div className="min-w-0">
              <div className="text-[10px] font-bold text-[#f1c96b] uppercase tracking-wide truncate">
                {TIER_LABEL[session.tier]} · {session.hostLocationName}
              </div>
              <h2 className="text-sm font-bold text-[#fff8e6] truncate">
                {session.title}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={session.completed ? onCloseSession : onMinimize}
            title={session.completed ? 'ปิดหน้าต่างประมูล' : 'พับหน้าต่างชั่วคราว'}
            className="min-h-[34px] min-w-[34px] rounded-[3px] bg-white/10 hover:bg-white/20 flex items-center justify-center text-[#f7eccd] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 space-y-3.5 bg-[#f6f9f6] max-h-[82vh] overflow-y-auto custom-scrollbar">
          {/* Player Wallet Strip */}
          <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-[4px] bg-[#edf3ef] border border-[#c4d3cb] text-xs">
            <span className="font-bold text-[#4a5b54]">ทรัพย์สินพร้อมประมูล:</span>
            <div className="flex items-center gap-3 font-num font-bold">
              <span className="inline-flex items-center gap-1 text-[#8f5c0d]">
                <Coins className="w-3.5 h-3.5 text-[#c89128]" />
                {gameState.silver.toLocaleString()} ตำลึง
              </span>
              <span className="inline-flex items-center gap-1 text-[#1c5945]">
                <Gem className="w-3.5 h-3.5 text-[#2c6b59]" />
                {gameState.spiritStones.toLocaleString()} หินวิญญาณ
              </span>
            </div>
          </div>

          {/* Lot Progress Strip */}
          <div className="grid grid-cols-4 gap-1.5">
            {session.lots.map((lot, idx) => {
              const lotItem = getItemById(lot.itemId);
              const isCurrent = !session.completed && idx === session.currentLotIndex;
              return (
                <div
                  key={lot.id}
                  className={`px-2 py-1.5 rounded-[3px] border text-center transition-colors ${
                    lot.status === 'won'
                      ? 'bg-[#e3f4eb] border-[#2c6b59] text-[#174a39]'
                      : lot.status === 'passed' || lot.status === 'lost'
                        ? 'bg-[#e8edea] border-[#c4d3cb] text-[#6d7e76]'
                        : isCurrent
                          ? 'bg-[#fdf4dd] border-[#c89128] text-[#7a4b0b] shadow-sm'
                          : 'bg-white border-[#c9d6cf] text-[#56655f]'
                  }`}
                >
                  <div className="text-[10px] font-bold">
                    ชิ้นที่ {idx + 1}
                  </div>
                  <div className="text-[10px] truncate mt-0.5 font-medium">
                    {lot.status === 'won'
                      ? 'ชนะแล้ว'
                      : lot.status === 'passed'
                        ? 'ข้ามแล้ว'
                        : isCurrent
                          ? 'กำลังประมูล'
                          : lotItem?.name || 'สมบัติ'}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Active Lot Card OR Completion Summary */}
          {!session.completed && activeLot && activeItem ? (
            <div className={`wox-card wox-rarity-${activeItem.rarity} p-3.5 space-y-3`}>
              <div className="flex items-start gap-3">
                <ItemArtwork item={activeItem} size="lg" />
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center flex-wrap gap-1.5">
                    <span
                      className={`text-[10px] font-bold px-1.5 py-0.5 rounded-[2px] border ${
                        RARITY_BADGE_CLASS[activeItem.rarity]
                      }`}
                    >
                      {RARITY_LABELS[activeItem.rarity]}
                    </span>
                    {activeLot.highlightTag && (
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-[2px] bg-[#7a4b0b] text-[#fff6da] inline-flex items-center gap-0.5">
                        <Sparkles className="w-2.5 h-2.5" />
                        {activeLot.highlightTag}
                      </span>
                    )}
                    <span className="text-[10px] font-bold text-[#56655f] ml-auto font-num">
                      รายการ {session.currentLotIndex + 1}/{session.lots.length}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-[#1d2724] leading-snug">
                    {activeItem.name}
                  </h3>
                  <p className="text-xs text-[#4a5b54] leading-relaxed">
                    {activeItem.description}
                  </p>
                </div>
              </div>

              {/* Price & Rival Status Box */}
              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#d8e2dc]">
                <div className="wox-card-inset p-2.5">
                  <div className="text-[10px] text-[#56655f] font-semibold">
                    {activeLot.highestBidder === 'none' ? 'ราคาเปิดประมูล' : 'ราคาสูงสุดปัจจุบัน'}
                  </div>
                  <div className="text-base font-bold font-num text-[#7a4b0b] mt-0.5">
                    {activeLot.currentBid.toLocaleString()} {unitLabel}
                  </div>
                  <div className="text-[10px] text-[#6d7e76] mt-0.5 font-num">
                    เคาะเพิ่มขั้นต่ำ +{activeLot.minIncrement.toLocaleString()} {unitLabel}
                  </div>
                </div>
                <div className="wox-card-inset p-2.5">
                  <div className="text-[10px] text-[#56655f] font-semibold">ผู้ร่วมชิงราคาหลัก</div>
                  <div className="text-xs font-bold text-[#1d2724] mt-0.5 truncate">
                    {activeLot.rivalName}
                  </div>
                  <div
                    className={`text-[10px] font-bold mt-1 ${
                      activeLot.highestBidder === 'rival'
                        ? 'text-[#b34b2e]'
                        : 'text-[#2c6b59]'
                    }`}
                  >
                    {activeLot.highestBidder === 'rival'
                      ? 'คู่แข่งกำลังนำราคาอยู่!'
                      : 'ยังไม่มีผู้เปิดป้ายประมูล'}
                  </div>
                </div>
              </div>

              {/* Merchant Prestige Tip */}
              {(gameState.merchantRank ?? 0) >= 3 && (
                <div className="text-[11px] text-[#7a4b0b] bg-[#fdf5e0] border border-[#e3c678] rounded-[3px] px-2.5 py-1.5 font-medium">
                  บารมีพ่อค้าระดับสูงของท่านทำให้คู่แข่งในหอประมูลยอมถอยราคาเร็วกว่าปกติ!
                </div>
              )}

              {/* Action Buttons */}
              <div className="space-y-2 pt-1">
                <button
                  type="button"
                  disabled={!canAfford}
                  onClick={onBid}
                  className="wox-btn-gold w-full min-h-[46px] px-4 text-sm font-bold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Gavel className="w-4 h-4" />
                  {canAfford
                    ? activeLot.highestBidder === 'none'
                      ? `เปิดป้ายประมูล ${nextBidAmount.toLocaleString()} ${unitLabel}`
                      : `สู้ราคาเพิ่มเป็น ${nextBidAmount.toLocaleString()} ${unitLabel}`
                    : `${unitLabel}ไม่พอ (ต้องใช้ ${nextBidAmount.toLocaleString()} ${unitLabel})`}
                </button>
                <button
                  type="button"
                  onClick={onPass}
                  className="wox-btn w-full min-h-[40px] px-4 text-xs font-bold text-[#4a5b54] flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <SkipForward className="w-3.5 h-3.5" />
                  ไม่ประมูล / ข้ามรายการนี้
                </button>
              </div>
            </div>
          ) : (
            <div className="wox-card p-4 space-y-3">
              <div className="flex items-center gap-2 text-[#1c4b3d]">
                <CheckCircle2 className="w-5 h-5 text-[#2c6b59] shrink-0" />
                <div>
                  <h3 className="text-sm font-bold">ปิดรอบงานประมูลเรียบร้อยแล้ว!</h3>
                  <p className="text-xs text-[#56655f]">
                    {wonLots.length > 0
                      ? `ท่านประมูลชนะสมบัติรวม ${wonLots.length} ชิ้น และจัดเก็บเข้าถุงเฉียนคุนแล้ว`
                      : 'รอบนี้ท่านไม่ได้ประมูลไอเทมชิ้นใด ไว้เตรียมทุนมาร่วมประมูลใหม่ในโอกาสหน้า!'}
                  </p>
                </div>
              </div>

              <div className="space-y-1.5">
                {session.lots.map((lot) => {
                  const lotItem = getItemById(lot.itemId);
                  if (!lotItem) return null;
                  const lotUnit = lot.currency === 'stones' ? 'หินวิญญาณ' : 'ตำลึง';
                  return (
                    <div
                      key={lot.id}
                      className="flex items-center justify-between gap-2 p-2 rounded-[3px] bg-[#edf3ef] border border-[#c9d6cf] text-xs"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <ItemArtwork item={lotItem} size="sm" />
                        <div className="min-w-0">
                          <div className="font-bold text-[#1d2724] truncate">{lotItem.name}</div>
                          <div className="text-[10px] text-[#56655f] font-num">
                            {lot.currentBid.toLocaleString()} {lotUnit}
                          </div>
                        </div>
                      </div>
                      <span
                        className={`text-[11px] font-bold shrink-0 px-2 py-0.5 rounded-[2px] ${
                          lot.status === 'won'
                            ? 'bg-[#2c6b59] text-[#fff6da]'
                            : 'bg-[#dbe4df] text-[#56655f]'
                        }`}
                      >
                        {lot.status === 'won' ? 'ประมูลได้' : 'ข้ามแล้ว'}
                      </span>
                    </div>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={onCloseSession}
                className="wox-btn-primary w-full min-h-[44px] px-4 text-sm font-bold cursor-pointer"
              >
                ออกจากหอประมูล
              </button>
            </div>
          )}

          {/* Live Auctioneer Commentary Log */}
          {session.historyLogs.length > 0 && (
            <div className="wox-card-inset p-3 space-y-1">
              <div className="text-[10px] font-bold text-[#4a5b54] uppercase">
                เสียงประกาศจากแท่นประมูล
              </div>
              <div className="space-y-1 max-h-24 overflow-y-auto custom-scrollbar">
                {session.historyLogs.slice(-5).map((line, i) => (
                  <p key={`${i}_${line.slice(0, 12)}`} className="text-[11px] text-[#26332e] leading-snug">
                    • {line}
                  </p>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
