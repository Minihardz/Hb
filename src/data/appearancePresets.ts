import type {
  CharacterAppearance,
  EyeShapeId,
  FaceShapeId,
  HairBackId,
  HairFrontId,
  HeadgearId,
  OutfitArchetypeId,
} from '../types/game.ts';

export interface SkinToneOption {
  id: string;
  name: string;
  color: string;
  desc: string;
}

export const SKIN_TONES: SkinToneOption[] = [
  { id: 'skin_porcelain', name: 'หยกขาวอมชมพู', color: '#FCE2D4', desc: 'ผ่องใสบริสุทธิ์' },
  { id: 'skin_fair', name: 'ขาวนวลธรรมชาติ', color: '#F5D2B8', desc: 'นุ่มนวลสบายตา' },
  { id: 'skin_warm', name: 'ขาวเหลืองอบอุ่น', color: '#EBC09A', desc: 'โทนเอเชียตะวันออก' },
  { id: 'skin_tan', name: 'น้ำผึ้งนักสู้', color: '#D49E76', desc: 'กรำแดดยุทธภพ' },
  { id: 'skin_bronze', name: 'แทนคมเข้ม', color: '#B67B54', desc: 'แข็งแกร่งองอาจ' },
  { id: 'skin_deep', name: 'เข้มแดนใต้', color: '#8D593D', desc: 'สง่าดุดันลึกลับ' },
];

export interface FaceShapeOption {
  id: FaceShapeId;
  name: string;
  desc: string;
}

export const FACE_SHAPES: FaceShapeOption[] = [
  { id: 'round', name: 'กลมละมุน', desc: 'น่ารักเป็นมิตร แก้มอิ่มเอิบ' },
  { id: 'noble', name: 'สง่างามสมส่วน', desc: 'ใบหน้าได้รูปภูมิฐาน' },
  { id: 'sharp', name: 'คมเข้มองอาจ', desc: 'สันกรามชัดทรงพลัง' },
  { id: 'slender', name: 'เรียวเล็กอ่อนช้อย', desc: 'คางเรียวละมุนสไตล์เซียน' },
];

export interface EyeShapeOption {
  id: EyeShapeId;
  name: string;
  desc: string;
}

export const EYE_SHAPES: EyeShapeOption[] = [
  { id: 'round', name: 'ตากลมโต', desc: 'สดใสเป็นประกายวิ้ง' },
  { id: 'sharp', name: 'ตาเฉี่ยวคม', desc: 'ดุดันแบบจอมยุทธ์' },
  { id: 'gentle', name: 'ตาเรียวยาว', desc: 'สุขุมอ่อนโยน' },
  { id: 'smile', name: 'ตาหยี / ยิ้ม', desc: 'อารมณ์ดีขี้เล่น' },
  { id: 'mystic', name: 'เนตรเซียนลึกลับ', desc: 'เยือกเย็นหยั่งลึก' },
];

export interface ColorSwatchOption {
  id: string;
  name: string;
  hex: string;
}

export const EYE_COLORS: ColorSwatchOption[] = [
  { id: 'eye_obsidian', name: 'ดำขลับ', hex: '#1E222B' },
  { id: 'eye_brown', name: 'น้ำตาลอบอุ่น', hex: '#7A4728' },
  { id: 'eye_azure', name: 'ฟ้าดาราคราม', hex: '#2563EB' },
  { id: 'eye_amber', name: 'อำพันทอง', hex: '#EAB308' },
  { id: 'eye_crimson', name: 'แดงโลหิต', hex: '#DC2626' },
  { id: 'eye_jade', name: 'เขียวหยก', hex: '#059669' },
  { id: 'eye_violet', name: 'ม่วงสวรรค์', hex: '#7C3AED' },
  { id: 'eye_silver', name: 'เงินจันทรา', hex: '#94A3B8' },
];

export const HAIR_COLORS: ColorSwatchOption[] = [
  { id: 'hair_ink', name: 'ดำนิลกาฬ', hex: '#1C1E26' },
  { id: 'hair_chestnut', name: 'น้ำตาลเข้ม', hex: '#4E3325' },
  { id: 'hair_indigo', name: 'ครามราตรี', hex: '#1E3354' },
  { id: 'hair_silver', name: 'เงินจันทรา', hex: '#CFD8E3' },
  { id: 'hair_snow', name: 'ขาวหิมะเซียน', hex: '#EEF2F6' },
  { id: 'hair_crimson', name: 'แดงเพลิงมาร', hex: '#8C232C' },
  { id: 'hair_violet', name: 'ม่วงอสุนี', hex: '#4B2B6E' },
  { id: 'hair_jade', name: 'เขียวมรกตเข้ม', hex: '#1F4B43' },
];

export interface HairFrontOption {
  id: HairFrontId;
  name: string;
  desc: string;
}

export const HAIR_FRONT_STYLES: HairFrontOption[] = [
  { id: 'front_parted', name: 'แสกกลางพลิ้ว', desc: 'ปอยผมเปิดหน้าผากสง่างาม' },
  { id: 'front_bangs', name: 'หน้าม้าตรง', desc: 'น่ารักละมุนสไตล์หนุ่มสาว' },
  { id: 'front_swept', name: 'ปัดข้างจอมยุทธ์', desc: 'ปัดเฉียงเท่มีมิติ' },
  { id: 'front_wispy', name: 'ปอยข้างกรอบหน้า', desc: 'ปล่อยปอยผมยาวข้างแก้ม' },
  { id: 'front_spiky', name: 'หน้าม้าแหลมคล่องแคล่ว', desc: 'ดุดันทรงพลัง' },
];

export interface HairBackOption {
  id: HairBackId;
  name: string;
  desc: string;
}

export const HAIR_BACK_STYLES: HairBackOption[] = [
  { id: 'back_topknot', name: 'เกล้ามวยสูงจอมยุทธ์', desc: 'รวบมวยตั้งสง่าแบบเซียน/ยุทธภพ' },
  { id: 'back_long_flow', name: 'ผมยาวสยายเต็มแผ่นหลัง', desc: 'เส้นผมยาวสลวยพลิ้วตามลม' },
  { id: 'back_high_ponytail', name: 'หางม้ามัดสูง', desc: 'หางม้าพริ้วไหวเคลื่อนไหวคล่อง' },
  { id: 'back_short', name: 'ผมสั้นเรียบง่าย', desc: 'กระชับทะมัดทะแมง' },
  { id: 'back_twin_buns', name: 'มวยแกละคู่', desc: 'น่ารักสดใสมีพู่/ริบบิ้น' },
  { id: 'back_twin_tails', name: 'แกละยาวสองข้าง', desc: 'รวบยาวซ้ายขวาพลิ้วไหว' },
];

export interface HairPresetOption {
  id: string;
  name: string;
  frontId: HairFrontId;
  backId: HairBackId;
  headgearId: HeadgearId;
}

export const HAIR_STYLE_PRESETS: HairPresetOption[] = [
  {
    id: 'preset_swordsman',
    name: 'จอมยุทธ์มวยสูง',
    frontId: 'front_parted',
    backId: 'back_topknot',
    headgearId: 'guan',
  },
  {
    id: 'preset_immortal_flow',
    name: 'เซียนผมยาวสลวย',
    frontId: 'front_wispy',
    backId: 'back_long_flow',
    headgearId: 'hairpin',
  },
  {
    id: 'preset_ponytail_hero',
    name: 'หางม้าสูงคล่องแคล่ว',
    frontId: 'front_swept',
    backId: 'back_high_ponytail',
    headgearId: 'ribbon',
  },
  {
    id: 'preset_cute_buns',
    name: 'มวยคู่ริบบิ้น',
    frontId: 'front_bangs',
    backId: 'back_twin_buns',
    headgearId: 'ribbon',
  },
  {
    id: 'preset_twin_tails',
    name: 'แกละยาวปิ่นเซียน',
    frontId: 'front_bangs',
    backId: 'back_twin_tails',
    headgearId: 'hairpin',
  },
  {
    id: 'preset_wandering_straw',
    name: 'พเนจรหมวกสาน',
    frontId: 'front_swept',
    backId: 'back_long_flow',
    headgearId: 'straw_hat',
  },
  {
    id: 'preset_scholar_official',
    name: 'บัณฑิต/ขุนนาง',
    frontId: 'front_parted',
    backId: 'back_short',
    headgearId: 'official_hat',
  },
  {
    id: 'preset_royal_crown',
    name: 'เชื้อพระวงศ์รัดเกล้า',
    frontId: 'front_wispy',
    backId: 'back_long_flow',
    headgearId: 'gold_circlet',
  },
];

export interface HeadgearOption {
  id: HeadgearId;
  name: string;
  desc: string;
}

export const HEADGEAR_STYLES: HeadgearOption[] = [
  { id: 'auto', name: 'อัตโนมัติตามฐานะ', desc: 'เปลี่ยนตามยศขุนนาง/เซียน/ราชวงศ์' },
  { id: 'none', name: 'ไม่สวมเครื่องหัว', desc: 'โชว์ทรงผมเต็มรูปแบบ' },
  { id: 'ribbon', name: 'ผ้าคาดหน้าผาก/ริบบิ้น', desc: 'ชายผ้าปลิวสไตล์สำนักยุทธ์' },
  { id: 'guan', name: 'กวานรวบผมหยก', desc: 'รัดเกล้ามวยผมแบบจอมยุทธ์' },
  { id: 'hairpin', name: 'ปิ่นปักผมเซียน', desc: 'ปิ่นหยก/ทองพร้อมพู่ห้อย' },
  { id: 'straw_hat', name: 'หมวกสานชาวนา/ยุทธภพ', desc: 'หมวกไม้ไผ่สานกันแดดฝน' },
  { id: 'official_hat', name: 'หมวกขุนนางปีกคู่', desc: 'หมวกขุนนางราชสำนักจีนโบราณ' },
  { id: 'gold_circlet', name: 'รัดเกล้าทอง', desc: 'เกียรติยศเชื้อพระวงศ์/ผู้วิเศษ' },
  { id: 'royal_crown', name: 'มงกุฎจักรพรรดิ', desc: 'พระมาลามังกรทองประดับพู่หยก' },
];

export type LifeAgeStageId = 'infant' | 'child' | 'youth' | 'adult' | 'middle_aged' | 'elderly';

export interface AgeStageMeta {
  id: LifeAgeStageId;
  label: string;
  shortLabel: string;
  minAge: number;
  maxAge: number | null;
  previewAge: number;
  desc: string;
}

export const AGE_STAGE_LIST: AgeStageMeta[] = [
  {
    id: 'infant',
    label: 'วัยทารก (0–2 ปี)',
    shortLabel: 'ทารก',
    minAge: 0,
    maxAge: 2,
    previewAge: 1,
    desc: 'ร่างน้อยวัยแบเบาะ สวมผ้าอ้อมหรืออาภรณ์เด็กตามตระกูล',
  },
  {
    id: 'child',
    label: 'วัยเด็ก (3–8 ปี)',
    shortLabel: 'วัยเด็ก',
    minAge: 3,
    maxAge: 8,
    previewAge: 6,
    desc: 'ร่างเล็กปราดเปรียว สดใสซุกซน เหมาะกับชุดเยาวชน',
  },
  {
    id: 'youth',
    label: 'วัยเยาว์ (9–15 ปี)',
    shortLabel: 'วัยเยาว์',
    minAge: 9,
    maxAge: 15,
    previewAge: 13,
    desc: 'วัยเข้าสำนักศึกษาและตรวจรากปราณ รูปร่างเพรียวคล่องแคล่ว',
  },
  {
    id: 'adult',
    label: 'วัยหนุ่มสาว (16–34 ปี)',
    shortLabel: 'หนุ่มสาว',
    minAge: 16,
    maxAge: 34,
    previewAge: 22,
    desc: 'วัยฉกรรจ์สง่างามเต็มวัย เปลี่ยนอาภรณ์ได้ครบทุกสายอาชีพ',
  },
  {
    id: 'middle_aged',
    label: 'วัยกลางคน (35–54 ปี)',
    shortLabel: 'กลางคน',
    minAge: 35,
    maxAge: 54,
    previewAge: 44,
    desc: 'สงบสุขุมทรงภูมิ บุคลิกผู้ใหญ่และเจ้าบ้านผู้เปี่ยมบารมี',
  },
  {
    id: 'elderly',
    label: 'วัยชรา (55+ ปี)',
    shortLabel: 'วัยชรา',
    minAge: 55,
    maxAge: null,
    previewAge: 68,
    desc: 'ผมขาวเงินและเครายาวดุจปรมาจารย์ผู้ผ่านโลกมายาวนาน',
  },
];

export function getAgeStageForYears(
  ageYears: number,
  isImmortalFrozen = false
): LifeAgeStageId {
  if (ageYears <= 2) return 'infant';
  if (ageYears <= 8) return 'child';
  if (ageYears <= 15) return 'youth';
  if (ageYears <= 34 || isImmortalFrozen) return 'adult';
  if (ageYears <= 54) return 'middle_aged';
  return 'elderly';
}

export function getAgeStageLabel(ageYears: number, isImmortalFrozen = false): string {
  const stage = getAgeStageForYears(ageYears, isImmortalFrozen);
  return AGE_STAGE_LIST.find((s) => s.id === stage)?.shortLabel || 'หนุ่มสาว';
}

export interface OutfitArchetypeOption {
  id: OutfitArchetypeId;
  outfitIndex: number;
  name: string;
  tag: string;
  desc: string;
  defaultPrimary: string;
  defaultSecondary: string;
  recommendedStages?: LifeAgeStageId[];
  minAge?: number;
}

export const OUTFIT_ARCHETYPES: OutfitArchetypeOption[] = [
  {
    id: 'peasant',
    outfitIndex: 0,
    name: 'ชุดชาวบ้าน / ผ้าป่านชนบท',
    tag: 'ผ้าป่านเรียบง่าย · ผ้าคาดเอว · รองเท้าผ้า',
    desc: 'เรียบง่ายคล่องตัว เหมาะกับวัยเด็ก วัยเยาว์ และชีวิตชนบท',
    defaultPrimary: '#86735D',
    defaultSecondary: '#D8CEB8',
    recommendedStages: ['infant', 'child', 'youth', 'adult'],
  },
  {
    id: 'scholar',
    outfitIndex: 5,
    name: 'ชุดบัณฑิตสำนักไผ่เขียว',
    tag: 'เสื้อคลุมผ้าไหมอ่อน · ป้ายหยก · พัดกระดาษ',
    desc: 'อาภรณ์บัณฑิตสะอาดสง่า เหมาะกับวัยเรียน วัยเยาว์ และผู้เตรียมสอบจอหงวน',
    defaultPrimary: '#3B6E8C',
    defaultSecondary: '#F2EFE6',
    recommendedStages: ['child', 'youth', 'adult', 'middle_aged'],
  },
  {
    id: 'merchant',
    outfitIndex: 6,
    name: 'ชุดคหบดีวาณิชย์ทองคำ',
    tag: 'ผ้าไหมลายเมฆ · สายคาดหยกทอง · ถุงเงิน',
    desc: 'อาภรณ์พ่อค้าผู้มั่งคั่งและแขกผู้มีเกียรติแห่งหอประมูลทั่วใต้หล้า',
    defaultPrimary: '#8F5B22',
    defaultSecondary: '#F7D774',
    recommendedStages: ['youth', 'adult', 'middle_aged', 'elderly'],
  },
  {
    id: 'swordsman',
    outfitIndex: 7,
    name: 'ชุดจอมกระบี่ยุทธภพ',
    tag: 'อาภรณ์คล่องตัว · ผ้าคลุมไหล่ · สนับแขน',
    desc: 'ชุดชาวยุทธ์พเนจร รัดกุมสง่าผ่าเผยพร้อมรับคมกระบี่ทุกสารทิศ',
    defaultPrimary: '#244A5E',
    defaultSecondary: '#E6D6B8',
    recommendedStages: ['youth', 'adult', 'middle_aged'],
  },
  {
    id: 'official',
    outfitIndex: 3,
    name: 'ชุดขุนนางราชสำนัก',
    tag: 'เสื้อคลุมยาว · ลายปักยศ · สายคาดหยก',
    desc: 'สง่าผ่าเผยแบบขุนนางบุ๋นบู๊แห่งราชสำนักต้าชิงและราชสำนักหลวง',
    defaultPrimary: '#1E3A6E',
    defaultSecondary: '#EAB308',
    recommendedStages: ['adult', 'middle_aged', 'elderly'],
  },
  {
    id: 'cultivator',
    outfitIndex: 1,
    name: 'ชุดเซียนสำนักหยกคราม',
    tag: 'อาภรณ์ยาวพลิ้วไหว · ชายผ้าสะบัด · ริบบิ้นปราณ',
    desc: 'ชุดสำนักบำเพ็ญเซียนพลิ้วไหวดุจเมฆาลอย สะท้อนพลังปราณธรรมชาติ',
    defaultPrimary: '#236B58',
    defaultSecondary: '#B8EFE0',
    recommendedStages: ['youth', 'adult', 'middle_aged', 'elderly'],
  },
  {
    id: 'celestial',
    outfitIndex: 8,
    name: 'ชุดเซียนอมตะเมฆาขาว',
    tag: 'ผ้าไหมหิมะ · ลายเมฆาทอง · แถบผ้าสวรรค์',
    desc: 'อาภรณ์บริสุทธิ์ระดับผู้บรรลุเซียน หรูหรานุ่มนวลและเรืองแสงอ่อนๆ',
    defaultPrimary: '#DCE6F2',
    defaultSecondary: '#EAB308',
    recommendedStages: ['adult', 'middle_aged', 'elderly'],
  },
  {
    id: 'demonic',
    outfitIndex: 2,
    name: 'ชุดจอมมารโลหิตทมิฬ',
    tag: 'อาภรณ์โลหิตทมิฬ · ขลิบแดงทอง · ไอพลังมาร',
    desc: 'ดุดันลึกลับสายวิถีมารบรรพกาล แฝงแรงกดดันน่าเกรงขาม',
    defaultPrimary: '#3B1424',
    defaultSecondary: '#F43F5E',
    recommendedStages: ['youth', 'adult', 'middle_aged', 'elderly'],
  },
  {
    id: 'noble_elder',
    outfitIndex: 9,
    name: 'ชุดปรมาจารย์ / ผู้อาวุโสทรงภูมิ',
    tag: 'ผ้าคลุมไหล่กำมะหยี่ · ลายกระเรียน · ขลิบทองโบราณ',
    desc: 'อาภรณ์ทรงเกียรติสำหรับวัยกลางคนและวัยชรา เปี่ยมด้วยบารมีเจ้าสำนัก',
    defaultPrimary: '#4B3A5E',
    defaultSecondary: '#E8CFA0',
    recommendedStages: ['middle_aged', 'elderly'],
  },
  {
    id: 'royal',
    outfitIndex: 4,
    name: 'ชุดราชวงศ์ดาราทอง',
    tag: 'อาภรณ์มังกร/หงส์ · ปักดิ้นทอง · เกียรติยศหลวง',
    desc: 'หรูหราสูงศักดิ์สมฐานะองค์ชาย องค์หญิง และจักรพรรดิแห่งแผ่นดิน',
    defaultPrimary: '#9B1C28',
    defaultSecondary: '#FFE07D',
    recommendedStages: ['infant', 'child', 'youth', 'adult', 'middle_aged', 'elderly'],
  },
];

export const OUTFIT_COLOR_PRESETS: { name: string; primary: string; secondary: string }[] = [
  { name: 'หยกครามเซียน', primary: '#236B58', secondary: '#B8EFE0' },
  { name: 'ฟ้าเมฆา', primary: '#2563EB', secondary: '#BAE6FD' },
  { name: 'บัณฑิตไผ่เขียว', primary: '#3B6E8C', secondary: '#F2EFE6' },
  { name: 'วาณิชย์ทองคำ', primary: '#8F5B22', secondary: '#F7D774' },
  { name: 'ผ้าป่านธรรมชาติ', primary: '#86735D', secondary: '#D8CEB8' },
  { name: 'ขุนนางครามทอง', primary: '#1E3A6E', secondary: '#EAB308' },
  { name: 'มังกรชาดทอง', primary: '#9B1C28', secondary: '#FFE07D' },
  { name: 'หงส์หยกหลวง', primary: '#0F766E', secondary: '#FDE68A' },
  { name: 'บุปผาเหมยชมพู', primary: '#B84A6A', secondary: '#FDE2E8' },
  { name: 'จักรพรรดิทอง', primary: '#B47B08', secondary: '#FFF3B0' },
  { name: 'ทมิฬโลหิตมาร', primary: '#2D1220', secondary: '#FB7185' },
  { name: 'ขาวหิมะเซียน', primary: '#DCE6F2', secondary: '#38BDF8' },
  { name: 'ม่วงดาราปรมาจารย์', primary: '#4C287A', secondary: '#FDE047' },
];

export interface SpriteCropRect {
  sx: number;
  sy: number;
  sw: number;
  sh: number;
}

export interface SpriteFeatureOption {
  index: number;
  name: string;
  hex?: string;
  spriteSrc?: string;
  crop: SpriteCropRect;
}

export const ADULT_EYE_OPTIONS: SpriteFeatureOption[] = [
  { index: 0, name: 'น้ำตาลเข้ม', hex: '#4E3122', crop: { sx: 25, sy: 67, sw: 236, sh: 67 } },
  { index: 1, name: 'ฟ้านภา', hex: '#2563EB', crop: { sx: 25, sy: 258, sw: 236, sh: 67 } },
  { index: 2, name: 'เขียวมรกต', hex: '#16A34A', crop: { sx: 25, sy: 451, sw: 236, sh: 67 } },
  { index: 3, name: 'ทองสุริยัน', hex: '#D99B16', crop: { sx: 25, sy: 643, sw: 236, sh: 67 } },
  { index: 4, name: 'แดงทับทิม', hex: '#C81E3A', crop: { sx: 25, sy: 835, sw: 236, sh: 67 } },
  { index: 5, name: 'ม่วงดารา', hex: '#9333EA', crop: { sx: 25, sy: 1026, sw: 236, sh: 67 } },
];

export const ADULT_BROW_OPTIONS: SpriteFeatureOption[] = [
  { index: 0, name: 'ดำหมึก', hex: '#1C1E26', crop: { sx: 30, sy: 54, sw: 196, sh: 28 } },
  { index: 1, name: 'น้ำตาลเข้ม', hex: '#543222', crop: { sx: 30, sy: 182, sw: 196, sh: 28 } },
  { index: 2, name: 'น้ำตาลอ่อน', hex: '#9C6644', crop: { sx: 30, sy: 310, sw: 196, sh: 28 } },
  { index: 3, name: 'ทองอำพัน', hex: '#E2A93B', crop: { sx: 30, sy: 438, sw: 196, sh: 28 } },
  { index: 4, name: 'ขาวเงิน', hex: '#DCE4EF', crop: { sx: 30, sy: 566, sw: 196, sh: 28 } },
  { index: 5, name: 'แดงชาด', hex: '#C81E3A', crop: { sx: 30, sy: 694, sw: 196, sh: 28 } },
  { index: 6, name: 'น้ำเงินคราม', hex: '#1D4ED8', crop: { sx: 30, sy: 822, sw: 196, sh: 28 } },
  { index: 7, name: 'เขียวมรกต', hex: '#16A34A', crop: { sx: 30, sy: 950, sw: 196, sh: 28 } },
];

export const ADULT_MOUTH_OPTIONS: SpriteFeatureOption[] = [
  { index: 0, name: 'ยิ้มบางสงบ', crop: { sx: 102, sy: 102, sw: 84, sh: 42 } },
  { index: 1, name: 'ยิ้มสดใส', crop: { sx: 100, sy: 294, sw: 88, sh: 42 } },
  { index: 2, name: 'หัวเราะร่าเริง', crop: { sx: 102, sy: 480, sw: 84, sh: 52 } },
  { index: 3, name: 'เคร่งขรึม', crop: { sx: 102, sy: 682, sw: 84, sh: 42 } },
  { index: 4, name: 'ประหลาดใจ', crop: { sx: 108, sy: 862, sw: 72, sh: 56 } },
  { index: 5, name: 'ยิ้มมุมปาก', crop: { sx: 100, sy: 1054, sw: 92, sh: 48 } },
];

export interface AdultHairColorOption {
  index: number; // 1..4 maps to adultHairIndex when wearing hair
  id: string;
  name: string;
  hex: string;
  spriteSrc: string;
}

export const ADULT_HAIR_COLORS: AdultHairColorOption[] = [
  {
    index: 1,
    id: 'black',
    name: 'ดำนิลกาฬ',
    hex: '#1C1E26',
    spriteSrc: '/assets/aistudio/___________24__2e46ffc8.webp',
  },
  {
    index: 2,
    id: 'red',
    name: 'แดงเพลิง',
    hex: '#B91C2E',
    spriteSrc: '/assets/aistudio/___________27__7ed09a74.webp',
  },
  {
    index: 3,
    id: 'blue',
    name: 'ฟ้าคราม',
    hex: '#1D8CC4',
    spriteSrc: '/assets/aistudio/___________26__13a5d9ab.webp',
  },
  {
    index: 4,
    id: 'white',
    name: 'ขาวหิมะเซียน',
    hex: '#E2E8F0',
    spriteSrc: '/assets/aistudio/___________25__6367abaf.webp',
  },
];

export interface AdultHairStyleOption {
  id: 'immortal_bun' | 'none';
  name: string;
  desc: string;
  crop: SpriteCropRect;
}

export const ADULT_HAIR_STYLES: AdultHairStyleOption[] = [
  {
    id: 'immortal_bun',
    name: 'ผมยาวเกล้ามวยเซียน',
    desc: 'ครบทุกท่าและท่าบิน',
    crop: { sx: 23, sy: 30, sw: 107, sh: 142 },
  },
  {
    id: 'none',
    name: 'ไม่ใส่ผม (ตัวเปล่า)',
    desc: 'แสดงศีรษะเปล่า',
    crop: { sx: 23, sy: 30, sw: 107, sh: 142 },
  },
];

export const ADULT_HAIR_OPTIONS: SpriteFeatureOption[] = [
  ...ADULT_HAIR_COLORS.map((c) => ({
    index: c.index,
    name: c.name,
    hex: c.hex,
    spriteSrc: c.spriteSrc,
    crop: { sx: 23, sy: 30, sw: 107, sh: 142 },
  })),
  {
    index: 0,
    name: 'ไม่ใส่ผม (ตัวเปล่า)',
    hex: '#E5E7EB',
    crop: { sx: 23, sy: 30, sw: 107, sh: 142 },
  },
];

export function createDefaultAppearance(gender: 'male' | 'female' = 'male'): CharacterAppearance {
  return {
    gender,
    hairstyleId: gender === 'female' ? 'preset_immortal_flow' : 'preset_swordsman',
    hairFrontId: gender === 'female' ? 'front_wispy' : 'front_parted',
    hairBackId: gender === 'female' ? 'back_long_flow' : 'back_topknot',
    headgearId: 'auto',
    hairColorId: 'hair_ink',
    hairColor: '#1C1E26',
    skinColorId: 'skin_fair',
    skinColor: '#F5D2B8',
    faceShape: gender === 'female' ? 'slender' : 'noble',
    eyeShape: gender === 'female' ? 'round' : 'sharp',
    eyeShapeIndex: gender === 'female' ? 0 : 1,
    eyeColorId: 'eye_brown',
    eyeColor: '#5E3422',
    mouth: 'mouth_smile',
    hairstyleIndex: 0,
    skinToneIndex: 1,
    mouthIndex: 0,
    outfitId: 'peasant',
    outfitIndex: 0,
    outfitPrimaryColor: gender === 'female' ? '#B84A6A' : '#86735D',
    outfitSecondaryColor: gender === 'female' ? '#FDE2E8' : '#D8CEB8',
    autoOutfit: true,
    adultEyeIndex: 0,
    adultBrowIndex: 0,
    adultMouthIndex: 0,
    adultHairIndex: 1,
  };
}

function mapLegacyOutfitIndex(idx?: number): {
  outfitId: OutfitArchetypeId;
  primary: string;
  secondary: string;
} {
  if (idx === 1) return { outfitId: 'cultivator', primary: '#2563EB', secondary: '#BAE6FD' };
  if (idx === 2) return { outfitId: 'demonic', primary: '#5B1422', secondary: '#FDA4AF' };
  if (idx === 3) return { outfitId: 'official', primary: '#1E3A6E', secondary: '#EAB308' };
  if (idx === 4) return { outfitId: 'royal', primary: '#9B1C28', secondary: '#FFE07D' };
  if (idx === 5) return { outfitId: 'scholar', primary: '#3B6E8C', secondary: '#F2EFE6' };
  if (idx === 6) return { outfitId: 'merchant', primary: '#8F5B22', secondary: '#F7D774' };
  if (idx === 7) return { outfitId: 'swordsman', primary: '#244A5E', secondary: '#E6D6B8' };
  if (idx === 8) return { outfitId: 'celestial', primary: '#DCE6F2', secondary: '#EAB308' };
  if (idx === 9) return { outfitId: 'noble_elder', primary: '#4B3A5E', secondary: '#E8CFA0' };
  return { outfitId: 'peasant', primary: '#86735D', secondary: '#D8CEB8' };
}

function clampIndex(val: unknown, max: number, fallback: number): number {
  if (typeof val !== 'number' || !Number.isFinite(val)) return fallback;
  return Math.max(0, Math.min(max, Math.floor(val)));
}

const VALID_OUTFIT_IDS: OutfitArchetypeId[] = [
  'peasant',
  'scholar',
  'merchant',
  'swordsman',
  'official',
  'cultivator',
  'demonic',
  'celestial',
  'noble_elder',
  'royal',
];

export function normalizeAppearance(raw?: Partial<CharacterAppearance> | null): CharacterAppearance {
  const gender: 'male' | 'female' = raw?.gender === 'female' ? 'female' : 'male';
  const base = createDefaultAppearance(gender);
  if (!raw) return base;

  const legacyOutfit = mapLegacyOutfitIndex(raw.outfitIndex);
  const outfitId: OutfitArchetypeId = VALID_OUTFIT_IDS.includes(raw.outfitId as OutfitArchetypeId)
    ? (raw.outfitId as OutfitArchetypeId)
    : legacyOutfit.outfitId;

  const validEyes: EyeShapeId[] = ['round', 'sharp', 'gentle', 'smile', 'mystic'];
  const eyeShape: EyeShapeId = validEyes.includes(raw.eyeShape as EyeShapeId)
    ? (raw.eyeShape as EyeShapeId)
    : (base.eyeShape as EyeShapeId);

  const validFaces: FaceShapeId[] = ['round', 'sharp', 'slender', 'noble'];
  const faceShape: FaceShapeId = validFaces.includes(raw.faceShape as FaceShapeId)
    ? (raw.faceShape as FaceShapeId)
    : base.faceShape!;

  const validFronts: HairFrontId[] = [
    'front_parted',
    'front_bangs',
    'front_swept',
    'front_wispy',
    'front_spiky',
  ];
  let hairFrontId: HairFrontId = validFronts.includes(raw.hairFrontId as HairFrontId)
    ? (raw.hairFrontId as HairFrontId)
    : base.hairFrontId!;

  const validBacks: HairBackId[] = [
    'back_short',
    'back_long_flow',
    'back_high_ponytail',
    'back_topknot',
    'back_twin_buns',
    'back_twin_tails',
  ];
  let hairBackId: HairBackId = validBacks.includes(raw.hairBackId as HairBackId)
    ? (raw.hairBackId as HairBackId)
    : base.hairBackId!;

  if (!raw.hairFrontId && !raw.hairBackId && typeof raw.hairstyleIndex === 'number') {
    const idx = raw.hairstyleIndex;
    if (idx === 1 || idx === 10) {
      hairFrontId = 'front_bangs';
      hairBackId = 'back_twin_buns';
    } else if (idx === 2 || idx === 8) {
      hairFrontId = 'front_swept';
      hairBackId = 'back_high_ponytail';
    } else if (idx === 3 || idx === 6) {
      hairFrontId = idx === 6 ? 'front_spiky' : 'front_wispy';
      hairBackId = 'back_long_flow';
    } else if (idx === 5 || idx === 9) {
      hairFrontId = 'front_bangs';
      hairBackId = 'back_twin_tails';
    }
  }

  const adultEyeIndex = clampIndex(raw.adultEyeIndex, ADULT_EYE_OPTIONS.length - 1, base.adultEyeIndex ?? 0);
  const adultBrowIndex = clampIndex(raw.adultBrowIndex, ADULT_BROW_OPTIONS.length - 1, base.adultBrowIndex ?? 0);
  const adultMouthIndex = clampIndex(raw.adultMouthIndex, ADULT_MOUTH_OPTIONS.length - 1, base.adultMouthIndex ?? 0);
  const adultHairIndex = clampIndex(raw.adultHairIndex, 4, base.adultHairIndex ?? 1);

  const outfitMeta = OUTFIT_ARCHETYPES.find((o) => o.id === outfitId);

  return {
    ...base,
    ...raw,
    gender,
    faceShape,
    eyeShape,
    hairFrontId,
    hairBackId,
    headgearId: raw.headgearId || 'auto',
    hairColor: raw.hairColor || base.hairColor,
    skinColor: raw.skinColor || base.skinColor,
    eyeColor: raw.eyeColor || ADULT_EYE_OPTIONS[adultEyeIndex]?.hex || base.eyeColor,
    outfitId,
    outfitIndex: raw.outfitIndex ?? outfitMeta?.outfitIndex ?? 0,
    outfitPrimaryColor: raw.outfitPrimaryColor || outfitMeta?.defaultPrimary || legacyOutfit.primary,
    outfitSecondaryColor: raw.outfitSecondaryColor || outfitMeta?.defaultSecondary || legacyOutfit.secondary,
    autoOutfit:
      raw.autoOutfit !== undefined
        ? Boolean(raw.autoOutfit)
        : raw.outfitIndex === undefined || raw.outfitIndex === 0,
    adultEyeIndex,
    adultBrowIndex,
    adultMouthIndex,
    adultHairIndex,
  };
}

export function randomizeAppearance(gender?: 'male' | 'female'): CharacterAppearance {
  const g: 'male' | 'female' = gender || (Math.random() < 0.5 ? 'male' : 'female');
  const skinIdx = Math.floor(Math.random() * SKIN_TONES.length);
  const skin = SKIN_TONES[skinIdx];
  const face = FACE_SHAPES[Math.floor(Math.random() * FACE_SHAPES.length)];
  const eyeIdx = Math.floor(Math.random() * EYE_SHAPES.length);
  const eyeShape = EYE_SHAPES[eyeIdx];
  const adultEyeIndex = Math.floor(Math.random() * ADULT_EYE_OPTIONS.length);
  const adultBrowIndex = Math.floor(Math.random() * ADULT_BROW_OPTIONS.length);
  const adultMouthIndex = Math.floor(Math.random() * ADULT_MOUTH_OPTIONS.length);
  const adultHairChoices = [1, 2, 3, 4];
  const adultHairIndex = adultHairChoices[Math.floor(Math.random() * adultHairChoices.length)];
  const adultHairOpt = ADULT_HAIR_OPTIONS.find((h) => h.index === adultHairIndex) || ADULT_HAIR_OPTIONS[0];
  const adultEyeOpt = ADULT_EYE_OPTIONS[adultEyeIndex];

  const eyeColor =
    EYE_COLORS.find((e) => e.hex.toLowerCase() === adultEyeOpt.hex?.toLowerCase()) || EYE_COLORS[0];
  const hairColor =
    HAIR_COLORS.find((h) => h.hex.toLowerCase() === adultHairOpt.hex?.toLowerCase()) || HAIR_COLORS[0];

  const front = HAIR_FRONT_STYLES[Math.floor(Math.random() * HAIR_FRONT_STYLES.length)];
  const backPool =
    g === 'female'
      ? HAIR_BACK_STYLES.filter((b) => b.id !== 'back_short')
      : HAIR_BACK_STYLES.filter((b) => b.id !== 'back_twin_tails');
  const back = backPool[Math.floor(Math.random() * backPool.length)] || HAIR_BACK_STYLES[0];
  const headgearPool: HeadgearId[] = ['auto', 'ribbon', 'guan', 'hairpin', 'straw_hat', 'none'];
  const headgear = headgearPool[Math.floor(Math.random() * headgearPool.length)];
  const selectableOutfits = OUTFIT_ARCHETYPES.filter((o) => o.id !== 'royal');
  const outfit =
    selectableOutfits[Math.floor(Math.random() * selectableOutfits.length)] || OUTFIT_ARCHETYPES[0];

  return {
    gender: g,
    hairstyleId: `custom_${front.id}_${back.id}`,
    hairFrontId: front.id,
    hairBackId: back.id,
    headgearId: headgear,
    hairColorId: hairColor.id,
    hairColor: adultHairOpt.hex || hairColor.hex,
    skinColorId: skin.id,
    skinColor: skin.color,
    faceShape: face.id,
    eyeShape: eyeShape.id,
    eyeShapeIndex: eyeIdx,
    eyeColorId: eyeColor.id,
    eyeColor: adultEyeOpt.hex || eyeColor.hex,
    mouth: 'mouth_smile',
    mouthIndex: adultMouthIndex,
    skinToneIndex: skinIdx,
    outfitId: outfit.id,
    outfitIndex: outfit.outfitIndex,
    outfitPrimaryColor: outfit.defaultPrimary,
    outfitSecondaryColor: outfit.defaultSecondary,
    autoOutfit: false,
    adultEyeIndex,
    adultBrowIndex,
    adultMouthIndex,
    adultHairIndex,
  };
}
