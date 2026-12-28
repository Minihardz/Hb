import React from 'react';
import { ScrollText, X } from 'lucide-react';
import {
  CURRENT_GAME_VERSION,
  UPDATE_CHANGELOG,
  UPDATE_KIND_LABELS,
} from '../data/updateChangelog';

interface WhatsNewModalProps {
  unseenCount?: number;
  onClose: () => void;
}

export const WhatsNewModal: React.FC<WhatsNewModalProps> = ({
  unseenCount = 0,
  onClose,
}) => {
  return (
    <div className="fixed inset-0 z-[65] bg-black/60 backdrop-blur-[2px] flex items-center justify-center p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="whats-new-title"
        className="w-full max-w-lg max-h-[86vh] bg-[#f6f9f6] border border-[#c9d6cf] rounded-xl shadow-2xl flex flex-col overflow-hidden text-[#1d2724]"
      >
        {/* Header */}
        <div className="px-4 py-3.5 bg-[#18382e] text-[#f6f9f6] border-b border-[#2c6b59] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <ScrollText className="w-4 h-4 text-[#e2b45a] shrink-0" />
            <div className="min-w-0">
              <h2 id="whats-new-title" className="text-base font-bold truncate">
                มีอะไรใหม่ในอัปเดต
              </h2>
              <div className="text-[11px] text-[#cbe0d7] truncate">
                เวอร์ชันปัจจุบัน {CURRENT_GAME_VERSION}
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
            className="min-h-[36px] min-w-[36px] rounded-md border border-[#568274] bg-[#214b3e] hover:bg-[#2a5d4d] text-[#f6f9f6] flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Changelog Accordion List */}
        <div className="flex-1 overflow-y-auto custom-scrollbar p-4 space-y-3 bg-[#e9efea]">
          {UPDATE_CHANGELOG.map((entry, idx) => {
            const kindMeta = UPDATE_KIND_LABELS[entry.kind];
            return (
              <details
                key={entry.id}
                open={idx === 0}
                className="bg-[#f6f9f6] border border-[#c9d6cf] rounded-lg overflow-hidden"
              >
                <summary className="px-3.5 py-2.5 cursor-pointer select-none hover:bg-[#edf3ef] transition-colors list-none">
                  <div className="flex items-baseline justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`text-[11px] font-bold px-2 py-0.5 border rounded ${kindMeta.colorClass} bg-white shrink-0`}
                      >
                        {kindMeta.label}
                      </span>
                      <span className="text-xs font-bold text-[#1d2724]">
                        v{entry.version}
                      </span>
                    </div>
                    <span className="text-[11px] text-[#56655f] shrink-0">
                      {entry.date}
                    </span>
                  </div>
                  <div className="text-sm font-bold text-[#1d2724] mt-1 leading-snug">
                    {entry.title}
                  </div>
                </summary>

                <div className="border-t border-[#d8e3dd] px-3.5 py-2.5 bg-white/80">
                  <table className="w-full border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-[#d8e3dd] text-[11px] text-[#56655f] text-left">
                        <th className="py-1.5 pr-3 font-semibold w-[30%]">หมวด</th>
                        <th className="py-1.5 font-semibold">รายละเอียดการอัปเดต</th>
                      </tr>
                    </thead>
                    <tbody>
                      {entry.rows.map((row, rIdx) => (
                        <tr
                          key={rIdx}
                          className="border-b last:border-b-0 border-[#edf2ef] align-top"
                        >
                          <td className="py-2 pr-3 font-bold text-[#2c6b59] whitespace-nowrap">
                            {row.area}
                          </td>
                          <td className="py-2 text-[#1d2724] leading-relaxed">
                            {row.what}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </details>
            );
          })}
        </div>

        {/* Footer Confirm */}
        <div className="px-4 py-3 bg-[#f6f9f6] border-t border-[#c9d6cf] flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="wox-btn-primary w-full sm:w-auto min-h-[42px] px-6 text-xs cursor-pointer"
          >
            รับทราบและเข้าเล่นต่อ
          </button>
        </div>
      </div>
    </div>
  );
};
