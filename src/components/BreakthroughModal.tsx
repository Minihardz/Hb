import React from 'react';
import { Zap, CheckCircle2, AlertTriangle, RotateCcw } from 'lucide-react';
import { getCharacterStatusLabel } from '../engine/gameEngine';
import { BreakthroughResult, GameState } from '../types/game';

interface BreakthroughConfirmModalProps {
  fromRealm: string;
  toRealm: string;
  successChance: number;
  hasTribulation: boolean;
  fatalRiskPercent: number;
  cultivationPath?: 'orthodox' | 'demonic';
  onConfirm: () => void;
  onCancel: () => void;
}

export const BreakthroughConfirmModal: React.FC<BreakthroughConfirmModalProps> = ({
  fromRealm,
  toRealm,
  successChance,
  hasTribulation,
  fatalRiskPercent,
  cultivationPath = 'orthodox',
  onConfirm,
  onCancel,
}) => {
  const isDemonic = cultivationPath === 'demonic';

  return (
    <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-[2px] flex items-center justify-center p-4">
      <div className="wox-modal-shell wox-modal-animate w-full max-w-md overflow-hidden">
        <div
          className={`px-5 py-3.5 text-white flex items-center gap-2.5 border-b-2 ${
            isDemonic
              ? 'bg-[#3b0a1a] border-[#fda4af]/40'
              : hasTribulation || fatalRiskPercent > 0
                ? 'bg-[#6b241d] border-[#e2b45a]/60'
                : 'bg-[#18382e] border-[#e2b45a]/60'
          }`}
        >
          <Zap className={`w-5 h-5 shrink-0 ${isDemonic ? 'text-[#FDA4AF]' : 'text-[#FFE07D]'}`} />
          <h3 className="text-base font-bold leading-snug">
            {isDemonic ? 'ทะลวงขีดจำกัดด้วยไอมาร' : 'ทะลายขีดจำกัดสู่ขั้นพลังใหม่'}
          </h3>
        </div>

        <div className={`p-5 space-y-4 ${isDemonic ? 'bg-[#fbf4f6]' : 'bg-[#f6f9f6]'}`}>
          <p className="text-sm font-bold text-[#1d2724] leading-relaxed">
            {isDemonic
              ? 'ไอมารในจุดตันเถียนพลุ่งพล่านถึงขีดสุดแล้ว ต้องการปลุกไอมารเพื่อทะลวงขั้นพลังตอนนี้หรือไม่'
              : 'ท่านได้ฝึกมาถึงขีดจำกัดแล้ว ต้องการที่จะทะลายขีดจำกัดตอนนี้หรือไม่'}
          </p>

          <div
            className={`rounded-[3px] p-3 space-y-1.5 text-xs border ${
              isDemonic
                ? 'bg-[#f4e5ea] border-[#d8b4c0]'
                : 'bg-[#e9efea] border-[#c4d3cb]'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[#56655f]">ระดับปัจจุบัน</span>
              <span className="font-bold text-[#1d2724] text-right">{fromRealm}</span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[#56655f]">ขั้นถัดไป</span>
              <span
                className={`font-bold text-right ${
                  isDemonic ? 'text-[#881337]' : 'text-[#2c6b59]'
                }`}
              >
                {toRealm}
              </span>
            </div>
            <div
              className={`flex items-center justify-between gap-2 pt-1 border-t ${
                isDemonic ? 'border-[#d8b4c0]' : 'border-[#c4d3cb]'
              }`}
            >
              <span className="text-[#56655f]">โอกาสสำเร็จ</span>
              <span
                className={`font-num font-bold ${
                  isDemonic ? 'text-[#9F1239]' : 'text-[#2c6b59]'
                }`}
              >
                {successChance}%
              </span>
            </div>
          </div>

          {(hasTribulation || fatalRiskPercent > 0) && (
            <div className="flex items-start gap-2 text-xs text-[#7F1D1D] bg-[#FEF2F2] border border-[#FCA5A5] px-3 py-2.5 rounded-[3px]">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#B91C1C]" />
              <span>
                <strong>{isDemonic ? 'คำเตือนทัณฑ์มารและสายฟ้าโลหิต:' : 'คำเตือนทัณฑ์สวรรค์:'}</strong>{' '}
                {isDemonic
                  ? 'การทะลวงด้วยไอมารอาจเหนี่ยวนำสายฟ้าโลหิตและไอมารตีกลับ'
                  : 'ด่านนี้จะมีอัสนีบาตทัณฑ์สวรรค์ฟาดลงกลางแท่นพิธี'}
                {fatalRiskPercent > 0
                  ? ` หากพลาดพลั้งมีโอกาสสิ้นชีพ ${fatalRiskPercent}%`
                  : ' ควรเตรียมพลังชีวิตและโอสถให้พร้อม'}
              </span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
            <button
              type="button"
              onClick={onCancel}
              className="wox-btn h-11 px-4 text-xs font-bold cursor-pointer"
            >
              ยังไม่ทะลายตอนนี้
            </button>
            <button
              type="button"
              onClick={onConfirm}
              className={`h-11 px-4 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer rounded-[3px] border-2 ${
                isDemonic
                  ? 'bg-[#6b122b] hover:bg-[#540d21] text-[#fff1f2] border-[#3b0716]'
                  : 'wox-btn-primary'
              }`}
            >
              <Zap className="w-4 h-4" />
              {isDemonic ? 'ตกลง · ปลุกไอมารทะลวงขั้น' : 'ตกลง · มุ่งสู่แท่นพิธี'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

interface BreakthroughModalProps {
  result: BreakthroughResult;
  cultivationPath?: 'orthodox' | 'demonic';
  onClose: () => void;
}

export const BreakthroughModal: React.FC<BreakthroughModalProps> = ({
  result,
  cultivationPath = 'orthodox',
  onClose,
}) => {
  const isDemonic = cultivationPath === 'demonic';

  return (
    <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-[2px] flex items-center justify-center p-4">
      <div className="wox-modal-shell wox-modal-animate w-full max-w-md overflow-hidden">
        <div
          className={`px-5 py-3.5 text-white flex items-center gap-2.5 border-b-2 ${
            result.fatalDemonicBacklash || result.fatalTribulation
              ? 'bg-[#4A0B18] border-[#fda4af]/40'
              : result.success
                ? isDemonic
                  ? 'bg-[#4C0D26] border-[#f472b6]/40'
                  : 'bg-[#18382e] border-[#e2b45a]/70'
                : 'bg-[#6b241d] border-[#e2b45a]/45'
          }`}
        >
          {result.hadTribulation ? (
            <Zap className={`w-5 h-5 shrink-0 ${isDemonic ? 'text-[#FDA4AF]' : 'text-[#FFE07D]'}`} />
          ) : result.success ? (
            <CheckCircle2
              className={`w-5 h-5 shrink-0 ${isDemonic ? 'text-[#F9A8D4]' : 'text-[#A4F0C8]'}`}
            />
          ) : (
            <AlertTriangle className="w-5 h-5 text-[#FAD2A7] shrink-0" />
          )}
          <h3 className="text-base font-bold">
            {result.fatalDemonicBacklash
              ? 'ธาตุไฟเข้าแทรก! ปราณวิชามารกลืนกิน'
              : result.fatalTribulation
                ? 'ดับสูญในด่านทัณฑ์มรณะ!'
                : result.hadTribulation
                  ? result.success
                    ? isDemonic
                      ? 'ฝ่าทัณฑ์สายฟ้าโลหิตด้วยไอมารสำเร็จ!'
                      : 'ฝ่าทัณฑ์สวรรค์สำเร็จ!'
                    : isDemonic
                      ? 'ฝ่าทัณฑ์สายฟ้าโลหิตไม่สำเร็จ'
                      : 'ฝ่าทัณฑ์สวรรค์ไม่สำเร็จ'
                  : result.success
                    ? isDemonic
                      ? 'ทะลวงระดับขั้นพลังด้วยไอมารสำเร็จ!'
                      : 'ทะลวงระดับขั้นพลังสำเร็จ!'
                    : isDemonic
                      ? 'ไอมารตีกลับ · ทะลวงขั้นพลังล้มเหลว'
                      : 'ทะลวงขั้นพลังล้มเหลว'}
          </h3>
        </div>

        <div className={`p-5 space-y-4 ${isDemonic ? 'bg-[#fbf4f6]' : 'bg-[#f6f9f6]'}`}>
          <div className="text-xs text-[#56655f] font-semibold flex items-center gap-1.5 flex-wrap">
            <span>{result.fromRealm}</span>
            <span className="text-[#a6761e]">→</span>
            <span className={`font-bold ${isDemonic ? 'text-[#881337]' : 'text-[#1c4b3d]'}`}>
              {result.toRealm}
            </span>
          </div>
          <p
            className={`text-sm text-[#1d2724] leading-relaxed p-3.5 border-l-4 ${
              isDemonic
                ? 'bg-[#f4e5ea] border border-[#d8b4c0] border-l-[#9f1239] rounded-[3px]'
                : 'wox-card-inset border-l-[#2c6b59]'
            }`}
          >
            {result.message}
          </p>
          <button
            type="button"
            onClick={onClose}
            className={`w-full h-11 text-sm font-bold cursor-pointer flex items-center justify-center rounded-[3px] border-2 ${
              isDemonic
                ? 'bg-[#6B122B] hover:bg-[#520D20] text-white border-[#3b0716]'
                : result.success
                  ? 'wox-btn-gold'
                  : 'wox-btn-primary'
            }`}
          >
            รับทราบ
          </button>
        </div>
      </div>
    </div>
  );
};

interface EndOfLifeModalProps {
  gameState: GameState;
  onRestart: () => void;
}

export const EndOfLifeModal: React.FC<EndOfLifeModalProps> = ({ gameState, onRestart }) => {
  const statusLabel = getCharacterStatusLabel(gameState);
  const spouse = gameState.npcs.find((n) => n.isSpouse);

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="wox-modal-shell wox-modal-animate w-full max-w-md overflow-hidden">
        <div className="bg-[#122620] text-[#f6f9f6] px-5 py-5 text-center border-b-2 border-[#e2b45a]/70">
          <div className="text-[10px] tracking-[0.22em] text-[#e2b45a] font-bold uppercase mb-1">
            จบบันทึกหนึ่งชาติภพ
          </div>
          <h2 className="text-xl font-bold">ปิดฉากตำนานชีวิต</h2>
          <p className="text-xs text-[#c5d7ce] mt-1">{gameState.deathReason}</p>
        </div>

        <div className="p-5 space-y-4 bg-[#f6f9f6]">
          <div className="grid grid-cols-2 gap-3 text-sm wox-card-inset p-4">
            <div>
              <div className="text-[11px] text-[#56655f]">นามและฉายา</div>
              <div className="font-bold text-[#1d2724]">{gameState.characterName}</div>
              <div className="text-xs text-[#2c6b59] font-semibold">{gameState.title}</div>
            </div>
            <div>
              <div className="text-[11px] text-[#56655f]">สถานะสูงสุด</div>
              <div className="font-bold text-[#1d2724]">{statusLabel}</div>
            </div>
            <div>
              <div className="text-[11px] text-[#56655f]">อายุขัยสุดท้าย</div>
              <div className="font-bold font-num text-[#1d2724]">
                {gameState.ageYears} ปี {gameState.ageMonths} เดือน
              </div>
            </div>
            <div>
              <div className="text-[11px] text-[#56655f]">ชื่อเสียงยุทธภพ</div>
              <div className="font-bold font-num text-[#a6761e]">{gameState.fame}</div>
            </div>
            <div>
              <div className="text-[11px] text-[#56655f]">ฝ่าทัณฑ์สวรรค์</div>
              <div className="font-bold font-num text-[#1d2724]">
                {gameState.tribulationsPassed} ครั้ง
              </div>
            </div>
            <div>
              <div className="text-[11px] text-[#56655f]">คู่ครองร่วมวิถี</div>
              <div className="font-bold text-[#1d2724]">{spouse ? spouse.name : 'ไร้คู่ครอง'}</div>
            </div>
          </div>

          <button
            type="button"
            onClick={onRestart}
            className="wox-btn-primary w-full h-12 text-sm font-bold flex items-center justify-center gap-2 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            กลับชาติมาเกิดใหม่ (สร้างตัวละคร)
          </button>
        </div>
      </div>
    </div>
  );
};
