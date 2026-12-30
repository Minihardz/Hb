import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Dices,
  PauseCircle,
  PlayCircle,
  Plus,
  RefreshCw,
  Trash2,
  Users,
} from 'lucide-react';
import { ITEMS } from '../data/lore';
import type { AdminLevel } from '../types/game';
import {
  formatGiftCodeRewardSummary,
  generateRandomGiftCode,
  normalizeGiftCode,
  type GiftCodeItemReward,
  type GiftCodeRecord,
} from '../utils/giftCodeUtils';
import { ITEM_CATEGORY_LABELS } from '../utils/inventoryUtils';
import { ItemArtwork } from './ItemArtwork';
import { PixelGiftIcon } from './PixelIcons';

interface AdminGiftCodesTabProps {
  adminLevel: AdminLevel;
  actorName: string;
  getIdToken: () => Promise<string | null>;
}

const MAX_CLAIMS_PRESETS = [10, 50, 100, 500];

export const AdminGiftCodesTab: React.FC<AdminGiftCodesTabProps> = ({
  adminLevel,
  actorName,
  getIdToken,
}) => {
  const [codes, setCodes] = useState<GiftCodeRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Form states
  const [codeInput, setCodeInput] = useState(() => generateRandomGiftCode('XIAN'));
  const [titleInput, setTitleInput] = useState('ของขวัญจากสำนักดาราคราม');
  const [descInput, setDescInput] = useState('');
  const [maxClaimsInput, setMaxClaimsInput] = useState('50');
  const [silverInput, setSilverInput] = useState('0');
  const [spiritStonesInput, setSpiritStonesInput] = useState('0');
  const [fameInput, setFameInput] = useState('0');

  // Item reward builder
  const [selectedItemId, setSelectedItemId] = useState<string>(ITEMS[0]?.id || '');
  const [itemQuantityInput, setItemQuantityInput] = useState('1');
  const [itemCategoryFilter, setItemCategoryFilter] = useState<string>('all');
  const [rewardItems, setRewardItems] = useState<GiftCodeItemReward[]>([]);

  // Copy & delete inline confirm states
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [confirmDeleteCode, setConfirmDeleteCode] = useState<string | null>(null);
  const [busyCode, setBusyCode] = useState<string | null>(null);

  const filteredItems = useMemo(() => {
    if (itemCategoryFilter === 'all') return ITEMS;
    return ITEMS.filter((item) => item.category === itemCategoryFilter);
  }, [itemCategoryFilter]);

  useEffect(() => {
    if (filteredItems.length > 0 && !filteredItems.some((item) => item.id === selectedItemId)) {
      setSelectedItemId(filteredItems[0].id);
    }
  }, [filteredItems, selectedItemId]);

  const itemById = useMemo(() => {
    const map = new Map<string, (typeof ITEMS)[number]>();
    for (const item of ITEMS) map.set(item.id, item);
    return map;
  }, []);

  const loadCodes = useCallback(async () => {
    if (adminLevel < 5) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const token = await getIdToken();
      if (!token) {
        setErrorMsg('ไม่พบสิทธิ์ยืนยันตัวตน กรุณาเข้าสู่ระบบใหม่อีกครั้ง');
        return;
      }
      const res = await fetch('/api/admin/gift-codes', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setErrorMsg(data.error || 'ไม่สามารถโหลดรายการโค้ดแจกของได้');
        return;
      }
      setCodes(Array.isArray(data.codes) ? data.codes : []);
    } catch {
      setErrorMsg('เชื่อมต่อเซิร์ฟเวอร์เพื่อโหลดรายการโค้ดไม่สำเร็จ');
    } finally {
      setLoading(false);
    }
  }, [adminLevel, getIdToken]);

  useEffect(() => {
    void loadCodes();
  }, [loadCodes]);

  const handleAddItem = () => {
    setErrorMsg(null);
    const qty = Math.floor(Number(itemQuantityInput));
    if (!selectedItemId || !itemById.has(selectedItemId)) {
      setErrorMsg('กรุณาเลือกไอเทมที่ต้องการเพิ่ม');
      return;
    }
    if (!Number.isFinite(qty) || qty < 1 || qty > 999) {
      setErrorMsg('จำนวนไอเทมต่อชิ้นต้องอยู่ระหว่าง 1 ถึง 999');
      return;
    }
    setRewardItems((prev) => {
      const idx = prev.findIndex((entry) => entry.itemId === selectedItemId);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = {
          itemId: selectedItemId,
          quantity: Math.min(999, next[idx].quantity + qty),
        };
        return next;
      }
      if (prev.length >= 12) {
        setErrorMsg('เพิ่มไอเทมได้สูงสุด 12 ชนิดต่อ 1 โค้ด');
        return prev;
      }
      return [...prev, { itemId: selectedItemId, quantity: qty }];
    });
    setItemQuantityInput('1');
  };

  const handleRemoveItem = (itemId: string) => {
    setRewardItems((prev) => prev.filter((entry) => entry.itemId !== itemId));
  };

  const handleCreateCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const normalized = normalizeGiftCode(codeInput);
    const maxClaims = Math.floor(Number(maxClaimsInput));
    const silver = Math.max(0, Math.floor(Number(silverInput) || 0));
    const spiritStones = Math.max(0, Math.floor(Number(spiritStonesInput) || 0));
    const fame = Math.max(0, Math.floor(Number(fameInput) || 0));

    if (!normalized || normalized.length < 3 || normalized.length > 32) {
      setErrorMsg('กรุณากรอกรหัสโค้ด 3–32 ตัวอักษร (ภาษาอังกฤษ ตัวเลข - หรือ _)');
      return;
    }
    if (!Number.isFinite(maxClaims) || maxClaims < 1 || maxClaims > 100000) {
      setErrorMsg('กรุณาระบุจำนวนผู้รับโค้ดให้ถูกต้อง (1–100,000 คน)');
      return;
    }
    if (silver === 0 && spiritStones === 0 && fame === 0 && rewardItems.length === 0) {
      setErrorMsg('กรุณาระบุของรางวัลอย่างน้อย 1 รายการ (ตำลึง หินวิญญาณ ชื่อเสียง หรือไอเทม)');
      return;
    }

    setSubmitting(true);
    try {
      const token = await getIdToken();
      if (!token) {
        setErrorMsg('ไม่พบสิทธิ์ยืนยันตัวตน กรุณาเข้าสู่ระบบใหม่อีกครั้ง');
        return;
      }
      const res = await fetch('/api/admin/gift-codes', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          code: normalized,
          title: titleInput.trim() || 'โค้ดแจกของรางวัล',
          description: descInput.trim(),
          maxClaims,
          silver,
          spiritStones,
          fame,
          items: rewardItems,
          actorName,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setErrorMsg(data.error || 'สร้างโค้ดแจกของไม่สำเร็จ');
        return;
      }
      setSuccessMsg(`สร้างโค้ด "${data.code.code}" สำเร็จแล้ว (แจกได้สูงสุด ${data.code.maxClaims.toLocaleString()} คน)`);
      setCodeInput(generateRandomGiftCode('XIAN'));
      setDescInput('');
      setSilverInput('0');
      setSpiritStonesInput('0');
      setFameInput('0');
      setRewardItems([]);
      await loadCodes();
    } catch {
      setErrorMsg('เกิดข้อผิดพลาดระหว่างสร้างโค้ด กรุณาลองใหม่อีกครั้ง');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleCode = async (record: GiftCodeRecord) => {
    setBusyCode(record.code);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const token = await getIdToken();
      if (!token) return;
      const res = await fetch(`/api/admin/gift-codes/${encodeURIComponent(record.code)}/toggle`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ active: !record.active }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setErrorMsg(data.error || 'เปลี่ยนสถานะโค้ดไม่สำเร็จ');
        return;
      }
      setSuccessMsg(
        `${!record.active ? 'เปิดใช้งาน' : 'ปิดพักชั่วคราว'}โค้ด "${record.code}" แล้ว`
      );
      await loadCodes();
    } catch {
      setErrorMsg('เชื่อมต่อเซิร์ฟเวอร์เพื่อปรับสถานะโค้ดไม่สำเร็จ');
    } finally {
      setBusyCode(null);
    }
  };

  const handleDeleteCode = async (code: string) => {
    setBusyCode(code);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const token = await getIdToken();
      if (!token) return;
      const res = await fetch(`/api/admin/gift-codes/${encodeURIComponent(code)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setErrorMsg(data.error || 'ลบโค้ดไม่สำเร็จ');
        return;
      }
      setConfirmDeleteCode(null);
      setSuccessMsg(`ลบโค้ด "${code}" ออกจากระบบเรียบร้อยแล้ว`);
      await loadCodes();
    } catch {
      setErrorMsg('เชื่อมต่อเซิร์ฟเวอร์เพื่อลบโค้ดไม่สำเร็จ');
    } finally {
      setBusyCode(null);
    }
  };

  const handleCopyCode = async (code: string) => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(code);
      }
      setCopiedCode(code);
      window.setTimeout(() => {
        setCopiedCode((curr) => (curr === code ? null : curr));
      }, 1800);
    } catch {
      setCopiedCode(code);
    }
  };

  if (adminLevel < 5) {
    return (
      <div className="p-4 border-2 border-[#a83232] bg-[#fdf0f0] rounded-[3px] text-xs text-[#7c1f1f] font-bold">
        ต้องมีสิทธิ์ Admin Level 5 ขึ้นไปจึงจะเข้าถึงระบบสร้างโค้ดแจกของได้
      </div>
    );
  }

  return (
    <div className="space-y-4" data-testid="admin-gift-codes-panel">
      {/* Feedback banners */}
      {errorMsg && (
        <div
          role="alert"
          className="px-3 py-2 border-2 border-[#a83232] bg-[#fdf0f0] text-[#7c1f1f] text-xs font-bold rounded-[3px]"
        >
          {errorMsg}
        </div>
      )}
      {successMsg && (
        <div
          role="status"
          className="px-3 py-2 border-2 border-[#1f5c3a] bg-[#eaf6ee] text-[#18442c] text-xs font-bold rounded-[3px]"
        >
          {successMsg}
        </div>
      )}

      {/* Creation Form */}
      <form
        onSubmit={handleCreateCode}
        className="border-2 border-[#1f4232] bg-[#fdfbf5] rounded-[3px] p-3.5 space-y-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#dfd6be] pb-2">
          <div className="flex items-center gap-2">
            <PixelGiftIcon className="w-4 h-4 text-[#1f5c3a]" />
            <h3 className="text-sm font-bold text-[#182921]">
              สร้างโค้ดแจกของรางวัลให้ผู้เล่น (Lv.5+)
            </h3>
          </div>
          <span className="text-[11px] font-bold text-[#4a6257]">
            1 บัญชีรับได้ 1 ครั้งต่อโค้ด • บันทึกถาวรลงฐานข้อมูล
          </span>
        </div>

        {/* Code + Title + Max Claims */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div>
            <label htmlFor="gift-code-input" className="block text-[11px] font-bold text-[#2f453a] mb-1">
              รหัสโค้ด (A-Z, 0-9, -, _)
            </label>
            <div className="flex gap-1.5">
              <input
                id="gift-code-input"
                type="text"
                value={codeInput}
                onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
                maxLength={32}
                placeholder="เช่น XIAN-2026"
                className="flex-1 min-w-0 px-2.5 py-1.5 text-xs font-mono font-bold uppercase border-2 border-[#b9ae92] bg-white rounded-[3px] text-[#182921] focus:border-[#1f5c3a] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setCodeInput(generateRandomGiftCode('XIAN'))}
                className="px-2.5 py-1.5 text-xs font-bold border-2 border-[#1f4232] bg-[#eef5f0] text-[#183829] hover:bg-[#dcebe1] rounded-[3px] inline-flex items-center gap-1 cursor-pointer shrink-0"
                title="สุ่มรหัสโค้ดใหม่"
              >
                <Dices className="w-3.5 h-3.5" />
                <span>สุ่ม</span>
              </button>
            </div>
          </div>

          <div>
            <label htmlFor="gift-title-input" className="block text-[11px] font-bold text-[#2f453a] mb-1">
              ชื่อชุดของขวัญ / กิจกรรม
            </label>
            <input
              id="gift-title-input"
              type="text"
              value={titleInput}
              onChange={(e) => setTitleInput(e.target.value)}
              maxLength={80}
              placeholder="เช่น ของขวัญต้อนรับแพตช์ใหม่"
              className="w-full px-2.5 py-1.5 text-xs border-2 border-[#b9ae92] bg-white rounded-[3px] text-[#182921] focus:border-[#1f5c3a] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="gift-max-claims" className="block text-[11px] font-bold text-[#2f453a] mb-1">
              จำนวนคนที่รับได้สูงสุด (คน)
            </label>
            <div className="flex items-center gap-1.5">
              <input
                id="gift-max-claims"
                type="number"
                min={1}
                max={100000}
                value={maxClaimsInput}
                onChange={(e) => setMaxClaimsInput(e.target.value)}
                className="w-24 px-2.5 py-1.5 text-xs font-mono font-bold border-2 border-[#b9ae92] bg-white rounded-[3px] text-[#182921] focus:border-[#1f5c3a] focus:outline-none"
              />
              <div className="flex flex-wrap gap-1">
                {MAX_CLAIMS_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setMaxClaimsInput(String(preset))}
                    className={`px-1.5 py-1 text-[10px] font-bold border rounded-[2px] cursor-pointer ${
                      Number(maxClaimsInput) === preset
                        ? 'bg-[#1f5c3a] text-white border-[#143d26]'
                        : 'bg-[#f4efe0] text-[#354c40] border-[#c8bea3] hover:bg-[#e8e0cc]'
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Currencies */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-[#f6f1e3] border border-[#dcd2b8] rounded-[3px] p-2.5">
          <div>
            <label htmlFor="gift-silver-input" className="block text-[11px] font-bold text-[#6e4c11] mb-1">
              เงินตำลึง (Silver)
            </label>
            <input
              id="gift-silver-input"
              type="number"
              min={0}
              max={100000000}
              value={silverInput}
              onChange={(e) => setSilverInput(e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs font-mono font-bold border border-[#c8bea3] bg-white rounded-[3px] text-[#182921]"
            />
          </div>
          <div>
            <label htmlFor="gift-stones-input" className="block text-[11px] font-bold text-[#1f5b4a] mb-1">
              หินวิญญาณ (Spirit Stones)
            </label>
            <input
              id="gift-stones-input"
              type="number"
              min={0}
              max={10000000}
              value={spiritStonesInput}
              onChange={(e) => setSpiritStonesInput(e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs font-mono font-bold border border-[#c8bea3] bg-white rounded-[3px] text-[#182921]"
            />
          </div>
          <div>
            <label htmlFor="gift-fame-input" className="block text-[11px] font-bold text-[#4f326b] mb-1">
              ชื่อเสียง (Fame)
            </label>
            <input
              id="gift-fame-input"
              type="number"
              min={0}
              max={10000000}
              value={fameInput}
              onChange={(e) => setFameInput(e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs font-mono font-bold border border-[#c8bea3] bg-white rounded-[3px] text-[#182921]"
            />
          </div>
        </div>

        {/* Item Reward Builder */}
        <div className="border border-[#d6ccb2] bg-[#faf6eb] rounded-[3px] p-2.5 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-bold text-[#253b30]">
              ไอเทมของรางวัล (เลือกได้สูงสุด 12 ชนิด)
            </span>
            <div className="flex flex-wrap gap-1">
              <button
                type="button"
                onClick={() => setItemCategoryFilter('all')}
                className={`px-2 py-0.5 text-[10px] font-bold border rounded-[2px] cursor-pointer ${
                  itemCategoryFilter === 'all'
                    ? 'bg-[#1f4232] text-white border-[#132b20]'
                    : 'bg-white text-[#354c40] border-[#c8bea3]'
                }`}
              >
                ทั้งหมด
              </button>
              {Object.entries(ITEM_CATEGORY_LABELS).map(([cat, label]) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setItemCategoryFilter(cat)}
                  className={`px-2 py-0.5 text-[10px] font-bold border rounded-[2px] cursor-pointer ${
                    itemCategoryFilter === cat
                      ? 'bg-[#1f4232] text-white border-[#132b20]'
                      : 'bg-white text-[#354c40] border-[#c8bea3]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {itemById.get(selectedItemId) && (
              <ItemArtwork item={itemById.get(selectedItemId)!} size="sm" />
            )}
            <select
              aria-label="เลือกไอเทมของรางวัล"
              value={selectedItemId}
              onChange={(e) => setSelectedItemId(e.target.value)}
              className="flex-1 min-w-[180px] px-2.5 py-1.5 text-xs border-2 border-[#b9ae92] bg-white rounded-[3px] text-[#182921]"
            >
              {filteredItems.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name} ({ITEM_CATEGORY_LABELS[item.category] || item.category})
                </option>
              ))}
            </select>
            <div className="flex items-center gap-1">
              <label htmlFor="gift-item-qty" className="text-[11px] font-bold text-[#2f453a]">
                จำนวน:
              </label>
              <input
                id="gift-item-qty"
                type="number"
                min={1}
                max={999}
                value={itemQuantityInput}
                onChange={(e) => setItemQuantityInput(e.target.value)}
                className="w-16 px-2 py-1.5 text-xs font-mono font-bold border-2 border-[#b9ae92] bg-white rounded-[3px] text-[#182921]"
              />
            </div>
            <button
              type="button"
              onClick={handleAddItem}
              className="px-3 py-1.5 text-xs font-bold border-2 border-[#1f5c3a] bg-[#e6f4ec] text-[#15452b] hover:bg-[#d2ebd9] rounded-[3px] inline-flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>เพิ่มของ</span>
            </button>
          </div>

          {rewardItems.length > 0 ? (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {rewardItems.map((entry) => {
                const meta = itemById.get(entry.itemId);
                return (
                  <div
                    key={entry.itemId}
                    className="inline-flex items-center gap-1.5 px-2 py-1 bg-white border border-[#9ab3a3] rounded-[3px] text-xs font-bold text-[#1a3326]"
                  >
                    {meta && <ItemArtwork item={meta} size="xs" />}
                    <span>
                      {meta?.name || entry.itemId} ×{entry.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleRemoveItem(entry.itemId)}
                      aria-label={`ลบ ${meta?.name || entry.itemId}`}
                      className="text-[#a83232] hover:text-[#7c1f1f] cursor-pointer px-0.5"
                    >
                      ×
                    </button>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-[11px] text-[#6d7c74]">
              ยังไม่ได้เพิ่มไอเทม (สามารถแจกเฉพาะเงิน/หินวิญญาณ/ชื่อเสียง หรือเพิ่มไอเทมร่วมด้วยได้)
            </p>
          )}
        </div>

        {/* Optional Note + Submit */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <input
            type="text"
            aria-label="หมายเหตุเพิ่มเติม (ไม่บังคับ)"
            value={descInput}
            onChange={(e) => setDescInput(e.target.value)}
            maxLength={180}
            placeholder="หมายเหตุสำหรับทีมงาน (ไม่บังคับ) เช่น แจกกิจกรรมไลฟ์สด"
            className="flex-1 px-2.5 py-2 text-xs border border-[#c8bea3] bg-white rounded-[3px] text-[#182921]"
          />
          <button
            type="submit"
            disabled={submitting}
            className="min-h-[38px] px-4 py-2 text-xs font-bold border-2 border-[#133824] bg-[#1f5c3a] text-[#fdfbf5] hover:bg-[#194a2f] disabled:opacity-50 rounded-[3px] inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
          >
            <PixelGiftIcon className="w-4 h-4" />
            <span>{submitting ? 'กำลังสร้างโค้ด...' : 'สร้างโค้ดแจกของ'}</span>
          </button>
        </div>
      </form>

      {/* Existing Codes List */}
      <div className="border-2 border-[#cfc4a8] bg-[#fdfbf5] rounded-[3px] p-3.5 space-y-3">
        <div className="flex items-center justify-between gap-2 border-b border-[#e5dec9] pb-2">
          <h4 className="text-xs font-bold text-[#182921]">
            รายการโค้ดแจกของในระบบ ({codes.length} โค้ด)
          </h4>
          <button
            type="button"
            onClick={() => void loadCodes()}
            disabled={loading}
            className="px-2.5 py-1 text-[11px] font-bold border border-[#b9ae92] bg-white hover:bg-[#f4efe0] text-[#283d32] rounded-[3px] inline-flex items-center gap-1 cursor-pointer"
          >
            <RefreshCw className={`w-3 h-3 ${loading ? 'animate-spin' : ''}`} />
            <span>รีเฟรช</span>
          </button>
        </div>

        {loading && codes.length === 0 ? (
          <p className="text-xs text-[#5d6e65] py-4 text-center">กำลังโหลดรายการโค้ด...</p>
        ) : codes.length === 0 ? (
          <p className="text-xs text-[#6d7c74] py-4 text-center">
            ยังไม่มีโค้ดแจกของในระบบ สร้างโค้ดแรกจากฟอร์มด้านบนได้เลย
          </p>
        ) : (
          <div className="space-y-2.5">
            {codes.map((rec) => {
              const pct = rec.maxClaims > 0 ? Math.min(100, Math.round((rec.claimedCount / rec.maxClaims) * 100)) : 0;
              const isExhausted = rec.claimedCount >= rec.maxClaims;
              const isBusy = busyCode === rec.code;

              return (
                <div
                  key={rec.code}
                  className={`border-2 rounded-[3px] p-3 space-y-2 ${
                    !rec.active || isExhausted
                      ? 'border-[#cfc7b4] bg-[#f6f3ea]'
                      : 'border-[#9db7a6] bg-white'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-0.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <code className="px-2 py-0.5 bg-[#182921] text-[#f9f4e6] font-mono text-xs font-bold rounded-[2px] tracking-wider">
                          {rec.code}
                        </code>
                        <button
                          type="button"
                          onClick={() => void handleCopyCode(rec.code)}
                          className="px-2 py-0.5 text-[11px] font-bold border border-[#b9ae92] bg-[#f8f4e8] hover:bg-[#ece4cf] text-[#22382d] rounded-[2px] inline-flex items-center gap-1 cursor-pointer"
                        >
                          {copiedCode === rec.code ? (
                            <>
                              <Check className="w-3 h-3 text-[#1f6b40]" />
                              <span>คัดลอกแล้ว</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3" />
                              <span>คัดลอกโค้ด</span>
                            </>
                          )}
                        </button>
                        <span
                          className={`px-1.5 py-0.5 text-[10px] font-bold rounded-[2px] border ${
                            isExhausted
                              ? 'bg-[#f4e4e4] text-[#7c1f1f] border-[#d39a9a]'
                              : rec.active
                                ? 'bg-[#e6f4ec] text-[#175232] border-[#8fc4a5]'
                                : 'bg-[#f3ecd8] text-[#7a5713] border-[#d4be86]'
                          }`}
                        >
                          {isExhausted ? 'รับครบจำนวนแล้ว' : rec.active ? 'เปิดใช้งาน' : 'ปิดชั่วคราว'}
                        </span>
                      </div>
                      <div className="text-xs font-bold text-[#182921]">{rec.title}</div>
                      {rec.description && (
                        <div className="text-[11px] text-[#5c6d64]">{rec.description}</div>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleToggleCode(rec)}
                        className="px-2.5 py-1 text-[11px] font-bold border border-[#b9ae92] bg-[#faf6eb] hover:bg-[#eee6d2] text-[#233a2e] rounded-[3px] inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                      >
                        {rec.active ? (
                          <>
                            <PauseCircle className="w-3.5 h-3.5 text-[#8a5d14]" />
                            <span>พักโค้ด</span>
                          </>
                        ) : (
                          <>
                            <PlayCircle className="w-3.5 h-3.5 text-[#1f6b40]" />
                            <span>เปิดโค้ด</span>
                          </>
                        )}
                      </button>

                      {confirmDeleteCode === rec.code ? (
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleDeleteCode(rec.code)}
                            className="px-2 py-1 text-[11px] font-bold bg-[#a83232] text-white rounded-[3px] cursor-pointer"
                          >
                            ยืนยันลบ
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteCode(null)}
                            className="px-2 py-1 text-[11px] font-bold border border-[#b9ae92] bg-white text-[#354c40] rounded-[3px] cursor-pointer"
                          >
                            ยกเลิก
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => setConfirmDeleteCode(rec.code)}
                          aria-label={`ลบโค้ด ${rec.code}`}
                          className="p-1.5 border border-[#d9a6a6] bg-[#fdf2f2] hover:bg-[#f8dede] text-[#9b2c2c] rounded-[3px] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Rewards summary */}
                  <div className="text-[11px] font-bold text-[#1f4d34] bg-[#f1f8f3] border border-[#c6e0ce] rounded-[2px] px-2.5 py-1.5">
                    ของรางวัล: {formatGiftCodeRewardSummary(rec.rewards)}
                  </div>

                  {/* Progress bar + metadata */}
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#455a4f]">
                      <span className="inline-flex items-center gap-1 font-bold">
                        <Users className="w-3.5 h-3.5" />
                        รับไปแล้ว {rec.claimedCount.toLocaleString()} / {rec.maxClaims.toLocaleString()} คน ({pct}%)
                      </span>
                      <span>
                        สร้างโดย {rec.createdByName} (Lv.{rec.createdByLevel})
                      </span>
                    </div>
                    <div className="w-full h-2 bg-[#e7e0ce] rounded-[2px] overflow-hidden">
                      <div
                        className={`h-full transition-all ${
                          isExhausted ? 'bg-[#a83232]' : 'bg-[#1f6b40]'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  {/* Recent claimers */}
                  {rec.recentClaimers && rec.recentClaimers.length > 0 && (
                    <div className="text-[10px] text-[#5a6c63] pt-0.5">
                      ผู้รับล่าสุด:{' '}
                      {rec.recentClaimers
                        .slice(0, 6)
                        .map((c) => c.name)
                        .join(', ')}
                      {rec.recentClaimers.length > 6 ? ` (+อีก ${rec.recentClaimers.length - 6} คน)` : ''}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
