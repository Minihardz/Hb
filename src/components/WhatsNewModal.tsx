import React from 'react';
import { ChevronDown, ScrollText, Sparkles, X } from 'lucide-react';
import {
  CURRENT_GAME_VERSION,
  UPDATE_CHANGELOG,
  UPDATE_KIND_LABELS,
} from '../data/updateChangelog';

interface WhatsNewModalProps {
  unseenCount?: number;
  onClose: () => void;
}

const DARK_KIND_BADGE: Record<string, string> = {
  feature: 'bg-[#12333b] border-[#5cc9c4] text-[#9ff7f2]',
  balance: 'bg-[#302311] border-[#d6a94b] text-[#ffe394]',
  fix: 'bg-[#3a171c] border-[#d96c75] text-[#ffc4c9]',
};

export const WhatsNewModal: React.FC<WhatsNewModalProps> = ({
  unseenCount = 0,
  onClose,
}) => {
  return (
    <div
      className="fixed inset-0 z-[65] bg-black/72 backdrop-blur-[3px] flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="whats-new-title"
        className="xian-modal-shell wox-modal-animate w-full sm:max-w-xl max-h-[88vh] flex flex-col overflow-hidden rounded-t-[8px] sm:rounded-[6px]"
      >
        {/* Dark-Jade & Antique-Gold Header */}
        <div className="xian-modal-header px-4 py-3.5 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-[4px] bg-[#1d1413] border border-[#d8b261]/75 flex items-center justify-center shrink-0">
              <ScrollText className="w-4 h-4 text-[#f0cc75]" />
            </div>
            <div className="min-w-0">
              <h2 id="whats-new-title" className="font-xian text-base font-bold text-[#fff4d9] truncate">
                ประกาศอัปเดตทวีปดาราคราม
              </h2>
              <div className="text-[11px] text-[#9cdad6] truncate">
                เวอร์ชันปัจจุบัน <span className="font-num font-bold text-[#ffe394]">v{CURRENT_GAME_VERSION}</span>
                {unseenCount > 0
                  ? ` · มีอัปเดตใหม่ ${unseenCount} รายการตั้งแต่เข้าเล่นครั้งก่อน`
                  : ' · เรียงจากอัปเดตล่าสุดลงไป'}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดหน้าต่างอัปเดต"
            className="xian-btn min-h-[34px] min-w-[34px] flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-4 h-4 text-[#f3ead8]" />
          </button>
        </div>

        {/* Responsive Dark-Lacquer Changelog Cards (Zero squished mobile tables!) */}
        <div className="xian-modal-body flex-1 overflow-y-auto xian-scrollbar p-3.5 sm:p-4 space-y-3">
          {UPDATE_CHANGELOG.map((entry, idx) => {
            const kindMeta = UPDATE_KIND_LABELS[entry.kind];
            const badgeCls =
              DARK_KIND_BADGE[entry.kind] ||
              'bg-[#261d18] border-[#8c7358] text-[#f3ead8]';
            return (
              <details
                key={entry.id}
                open={idx === 0}
                className="group xian-card overflow-hidden"
              >
                <summary className="px-3.5 py-3 cursor-pointer select-none hover:bg-[#2a1f1c] transition-colors list-none">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 border rounded-[2px] shrink-0 ${badgeCls}`}
                      >
                        {kindMeta.label}
                      </span>
                      <span className="font-num text-xs font-bold text-[#ffe394]">
                        v{entry.version}
                      </span>
                      {idx === 0 && (
                        <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-[#9cf4ee]">
                          <Sparkles className="w-3 h-3" />
                          ล่าสุด
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 text-[11px] text-[#a99886] shrink-0">
                      <span>{entry.date}</span>
                      <ChevronDown className="w-3.5 h-3.5 text-[#c9a252] transition-transform group-open:rotate-180" />
                    </div>
                  </div>
                  <div className="font-xian text-sm font-bold text-[#fff4dc] mt-1.5 leading-snug">
                    {entry.title}
                  </div>
                </summary>

                <div className="border-t border-[#42352c] bg-[#130e0d] divide-y divide-[#2c231e]">
                  {entry.rows.map((row, rIdx) => (
                    <div
                      key={rIdx}
                      className="px-3.5 py-2.5 flex flex-col sm:grid sm:grid-cols-[155px_1fr] gap-1 sm:gap-3"
                    >
                      <div className="text-xs font-bold text-[#88ece5] leading-snug">
                        ✦ {row.area}
                      </div>
                      <div className="text-xs text-[#dfd3c0] leading-relaxed">
                        {row.what}
                      </div>
                    </div>
                  ))}
                </div>
              </details>
            );
          })}
        </div>

        {/* Footer Confirm */}
        <div className="xian-modal-footer px-4 py-3 flex justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="xian-btn-crimson w-full sm:w-auto min-h-[42px] px-7 font-xian text-xs sm:text-sm font-bold cursor-pointer"
          >
            รับทราบและเข้าเล่นต่อ
          </button>
        </div>
      </div>
    </div>
  );
};
