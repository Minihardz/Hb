import { TITLES } from '../data/lore';
import { TitleDefinition, TitleVisualVariant } from '../types/game';

export interface TitleVisualStyle {
  variant: TitleVisualVariant;
  variantLabel: string;
  badgeClass: string;
  nameColorClass: string;
  cardBorderClass: string;
  hasDragonAura?: boolean;
}

const TITLE_STYLE_MAP: Record<string, TitleVisualStyle> = {
  title_wanderer: {
    variant: 'badge',
    variantLabel: 'กรอบสีมาตรฐาน',
    badgeClass: 'bg-[#EFEAE0] border-[#B8AE9A] text-[#3F4843]',
    nameColorClass: 'text-[#3F4843]',
    cardBorderClass: 'border-[#D4CBB8]',
  },
  title_moon_disciple: {
    variant: 'badge',
    variantLabel: 'กรอบสีจันทรา',
    badgeClass: 'bg-[#E5F2F2] border-[#6DA8A8] text-[#145054]',
    nameColorClass: 'text-[#145054]',
    cardBorderClass: 'border-[#7FB6B6]',
  },
  title_herb_apprentice: {
    variant: 'badge',
    variantLabel: 'กรอบสีพฤกษา',
    badgeClass: 'bg-[#E7F3E4] border-[#78AD73] text-[#22571E]',
    nameColorClass: 'text-[#22571E]',
    cardBorderClass: 'border-[#84B77F]',
  },
  title_foundation: {
    variant: 'gradient',
    variantLabel: 'ไล่สีมรกตคราม',
    badgeClass:
      'bg-gradient-to-r from-[#E1F3EC] to-[#D8ECF7] border-[#5CA48B] text-[#13523D]',
    nameColorClass: 'text-[#145B44]',
    cardBorderClass: 'border-[#67AE95]',
  },
  title_explorer: {
    variant: 'badge',
    variantLabel: 'กรอบสีอำพัน',
    badgeClass: 'bg-[#F8ECD6] border-[#C59247] text-[#78480A]',
    nameColorClass: 'text-[#824F0C]',
    cardBorderClass: 'border-[#CCA05A]',
  },
  title_wealthy: {
    variant: 'gradient',
    variantLabel: 'ไล่สีทองคำ',
    badgeClass:
      'bg-gradient-to-r from-[#FDF1CE] to-[#F7DE9C] border-[#C9942A] text-[#7A4B04]',
    nameColorClass: 'text-[#8C5705]',
    cardBorderClass: 'border-[#D1A23F]',
  },
  title_dao_companion: {
    variant: 'gradient',
    variantLabel: 'ไล่สีเรืองแสง',
    badgeClass:
      'bg-gradient-to-r from-[#FCEAF0] via-[#F9DCE8] to-[#F5CFE0] border-[#D47598] text-[#8E244D] shadow-[0_0_8px_rgba(212,117,152,0.28)]',
    nameColorClass: 'text-[#992753]',
    cardBorderClass: 'border-[#D984A4]',
  },
  title_exam_xiucai: {
    variant: 'badge',
    variantLabel: 'กรอบหยกบัณฑิต',
    badgeClass: 'bg-[#E9F2EC] border-[#6CA68A] text-[#1C573C]',
    nameColorClass: 'text-[#1C573C]',
    cardBorderClass: 'border-[#7CB498]',
  },
  title_exam_juren: {
    variant: 'gradient',
    variantLabel: 'ไล่สีทองครามราชสำนัก',
    badgeClass:
      'bg-gradient-to-r from-[#E6EEFA] via-[#D8E5F8] to-[#F6EAC4] border-[#4A76B8] text-[#183E78] shadow-[0_0_8px_rgba(74,118,184,0.25)]',
    nameColorClass: 'text-[#1A4382]',
    cardBorderClass: 'border-[#5D87C4]',
  },
  title_exam_jinshi: {
    variant: 'animated',
    variantLabel: 'ตราประกาศทองจินซื่อ',
    badgeClass:
      'title-fx-shimmer title-fx-celestial bg-gradient-to-r from-[#FDF1C6] via-[#F9D976] to-[#FCE9B0] border-[#B87D14] text-[#6B3D00] shadow-[0_0_12px_rgba(212,157,42,0.4)]',
    nameColorClass: 'text-[#8F5300]',
    cardBorderClass: 'border-[#CA9120]',
  },
  title_alchemy_master: {
    variant: 'gradient',
    variantLabel: 'ไล่สีเรืองแสงมรกต',
    badgeClass:
      'bg-gradient-to-r from-[#DCF5EA] via-[#C6EEDF] to-[#B5E7D5] border-[#399971] text-[#0E5438] shadow-[0_0_8px_rgba(30,130,90,0.28)]',
    nameColorClass: 'text-[#0E603F]',
    cardBorderClass: 'border-[#54AD88]',
  },
  title_forging_master: {
    variant: 'gradient',
    variantLabel: 'ไล่สีเรืองแสงเพลิง',
    badgeClass:
      'bg-gradient-to-r from-[#FDECE6] via-[#FADAD0] to-[#F5C5B8] border-[#CC684D] text-[#8B2B14] shadow-[0_0_8px_rgba(204,104,77,0.28)]',
    nameColorClass: 'text-[#962F16]',
    cardBorderClass: 'border-[#D47A61]',
  },
  title_golden_core: {
    variant: 'gradient',
    variantLabel: 'ไล่สีเรืองแสงทอง',
    badgeClass:
      'bg-gradient-to-r from-[#FEF5D6] via-[#FCE7A2] to-[#F7D774] border-[#CC911D] text-[#7A4B00] shadow-[0_0_10px_rgba(209,157,62,0.38)]',
    nameColorClass: 'text-[#965C00]',
    cardBorderClass: 'border-[#D49F34]',
  },
  title_renowned: {
    variant: 'gradient',
    variantLabel: 'ไล่สีเรืองแสงดารา',
    badgeClass:
      'bg-gradient-to-r from-[#E6F1FC] via-[#D0E5FA] to-[#BBD8F6] border-[#4B85C2] text-[#17467A] shadow-[0_0_8px_rgba(75,133,194,0.28)]',
    nameColorClass: 'text-[#1A518C]',
    cardBorderClass: 'border-[#6197CF]',
  },
  title_tribulation_survivor: {
    variant: 'animated',
    variantLabel: 'เอฟเฟกต์อสนีบาตวิบวับ',
    badgeClass:
      'title-fx-shimmer title-fx-lightning bg-gradient-to-r from-[#EEE7FC] via-[#DFD0FA] to-[#CFE5FC] border-[#7C4FD6] text-[#4C1D95]',
    nameColorClass: 'text-[#5B21B6]',
    cardBorderClass: 'border-[#8B62DF]',
  },
  title_nascent_soul: {
    variant: 'animated',
    variantLabel: 'เอฟเฟกต์ประกายออร่า',
    badgeClass:
      'title-fx-shimmer title-fx-aura bg-gradient-to-r from-[#D9F7EC] via-[#C3F0DE] to-[#F6EBC1] border-[#268B6B] text-[#0A4D38]',
    nameColorClass: 'text-[#0C684C]',
    cardBorderClass: 'border-[#339E7C]',
  },
  title_demon: {
    variant: 'animated',
    variantLabel: 'เอฟเฟกต์ไอปราณมาร',
    badgeClass:
      'title-fx-shimmer title-fx-demon bg-gradient-to-r from-[#240919] via-[#54102D] to-[#230B1A] border-[#E11D48] text-[#FCE7F3]',
    nameColorClass: 'text-[#9F1239]',
    cardBorderClass: 'border-[#BE123C]',
  },
  title_celestial_immortal: {
    variant: 'animated',
    variantLabel: 'เอฟเฟกต์เซียนดาราส่องแสง',
    badgeClass:
      'title-fx-shimmer title-fx-celestial bg-gradient-to-r from-[#FFF3C4] via-[#FDE08D] to-[#D4EDFC] border-[#C98A12] text-[#734200]',
    nameColorClass: 'text-[#945600]',
    cardBorderClass: 'border-[#D49D2A]',
  },
  title_heavenly_demon_god: {
    variant: 'animated',
    variantLabel: 'เอฟเฟกต์สายฟ้าสีแดงบรรพกาล',
    badgeClass:
      'title-fx-shimmer title-fx-red-lightning bg-gradient-to-r from-[#16070B] via-[#4A0B18] to-[#1D0C08] border-[#EF4444] text-[#FDE68A]',
    nameColorClass: 'text-[#B91C1C]',
    cardBorderClass: 'border-[#DC2626]',
  },
  title_royal_prince: {
    variant: 'gradient',
    variantLabel: 'ครามทองราชวงศ์',
    badgeClass:
      'bg-gradient-to-r from-[#13294B] via-[#1E4078] to-[#17305A] border-[#EAB308] text-[#FEF08A] shadow-[0_0_8px_rgba(234,179,8,0.35)]',
    nameColorClass: 'text-[#1D4ED8]',
    cardBorderClass: 'border-[#CA8A04]',
  },
  title_royal_princess: {
    variant: 'gradient',
    variantLabel: 'แดงหงส์ทองราชวงศ์',
    badgeClass:
      'bg-gradient-to-r from-[#4C1028] via-[#7C1D42] to-[#4C1028] border-[#F59E0B] text-[#FDE68A] shadow-[0_0_8px_rgba(245,158,11,0.35)]',
    nameColorClass: 'text-[#BE185D]',
    cardBorderClass: 'border-[#D97706]',
  },
  title_imperial_emperor: {
    variant: 'animated',
    variantLabel: 'เอฟเฟกต์มังกรทองล้อมรอบจักรพรรดิ',
    badgeClass:
      'title-fx-shimmer title-fx-emperor-dragon bg-gradient-to-r from-[#2A0E03] via-[#7C3206] to-[#2A0E03] border-[#F6C84C] text-[#FFF3B0]',
    nameColorClass: 'text-[#B45309]',
    cardBorderClass: 'border-[#EAB308]',
    hasDragonAura: true,
  },
  title_imperial_empress: {
    variant: 'animated',
    variantLabel: 'เอฟเฟกต์หงส์มังกรทองล้อมรอบจักรพรรดินี',
    badgeClass:
      'title-fx-shimmer title-fx-emperor-dragon bg-gradient-to-r from-[#3B0714] via-[#881337] to-[#3B0714] border-[#F6C84C] text-[#FFE8A3]',
    nameColorClass: 'text-[#9F1239]',
    cardBorderClass: 'border-[#EAB308]',
    hasDragonAura: true,
  },
  title_dynasty_founder: {
    variant: 'animated',
    variantLabel: 'เอฟเฟกต์มังกรปฐมกษัตริย์',
    badgeClass:
      'title-fx-shimmer title-fx-emperor-dragon bg-gradient-to-r from-[#241305] via-[#6B3B0B] to-[#241305] border-[#FBBF24] text-[#FEF08A]',
    nameColorClass: 'text-[#92400E]',
    cardBorderClass: 'border-[#D97706]',
    hasDragonAura: true,
  },
  title_sect_elder: {
    variant: 'gradient',
    variantLabel: 'ไล่สีหยกผู้อาวุโส',
    badgeClass:
      'bg-gradient-to-r from-[#0F3D30] via-[#1D634E] to-[#124234] border-[#34D399] text-[#D1FAE5] shadow-[0_0_8px_rgba(52,211,153,0.3)]',
    nameColorClass: 'text-[#0F766E]',
    cardBorderClass: 'border-[#10B981]',
  },
  title_sect_master: {
    variant: 'animated',
    variantLabel: 'เอฟเฟกต์หยกทองเจ้าสำนัก',
    badgeClass:
      'title-fx-shimmer title-fx-aura bg-gradient-to-r from-[#0C3B2E] via-[#1A6B52] to-[#3E4F16] border-[#F5C542] text-[#FEF3C7]',
    nameColorClass: 'text-[#047857]',
    cardBorderClass: 'border-[#D97706]',
  },
};

const DEFAULT_TITLE_STYLE: TitleVisualStyle = {
  variant: 'badge',
  variantLabel: 'กรอบสีมาตรฐาน',
  badgeClass: 'bg-[#F1ECE0] border-[#D4CBB8] text-[#4A534E]',
  nameColorClass: 'text-[#1D2420]',
  cardBorderClass: 'border-[#D4CBB8]',
};

export type AdminEmblemTier =
  | 'none'
  | 'shield_lv1'
  | 'shield_lv2'
  | 'shield_lv3'
  | 'shield_lv4'
  | 'shield_lv5'
  | 'shield_lv6'
  | 'creator_lv7'
  | 'creator_lv8';

export interface AdminRankVisualStyle {
  badgeClass: string;
  nameColorClass: string;
  emblemTier: AdminEmblemTier;
  emblemLabel: string;
  isAnimated: boolean;
}

export function getAdminRankVisualStyle(level: number): AdminRankVisualStyle {
  if (level >= 8) {
    return {
      badgeClass:
        'title-fx-shimmer title-fx-admin-owner bg-gradient-to-r from-[#191206] via-[#4A3009] to-[#1E1405] border-[#F6C84C] text-[#FFF3B8]',
      nameColorClass: 'text-[#945600]',
      emblemTier: 'creator_lv8',
      emblemLabel: 'สัญลักษณ์สายฟ้า </> ผู้สร้างสูงสุด (Lv.8)',
      isAnimated: true,
    };
  }
  if (level === 7) {
    return {
      badgeClass:
        'title-fx-shimmer title-fx-admin-deputy bg-gradient-to-r from-[#2B144D] via-[#4B1D7D] to-[#2B144D] border-[#C084FC] text-[#F5EAFF]',
      nameColorClass: 'text-[#5B21B6]',
      emblemTier: 'creator_lv7',
      emblemLabel: 'ตราผลึกดารา </> รองผู้พัฒนา (Lv.7)',
      isAnimated: true,
    };
  }
  if (level === 6) {
    return {
      badgeClass:
        'title-fx-shimmer title-fx-admin-lead bg-gradient-to-r from-[#4B130B] via-[#8F2811] to-[#4F1909] border-[#F59E0B] text-[#FEF0C3]',
      nameColorClass: 'text-[#9A3412]',
      emblemTier: 'shield_lv6',
      emblemLabel: 'โล่เพลิงทองสวมมงกุฎหัวหน้า (Lv.6)',
      isAnimated: true,
    };
  }
  if (level === 5) {
    return {
      badgeClass:
        'title-fx-shimmer title-fx-admin-lv5 bg-gradient-to-r from-[#182B54] via-[#284785] to-[#1D3566] border-[#FBBF24] text-[#FEF3C7]',
      nameColorClass: 'text-[#1D4ED8]',
      emblemTier: 'shield_lv5',
      emblemLabel: 'โล่เกียรติยศครามขลิบทองซีเนียร์ (Lv.5)',
      isAnimated: true,
    };
  }
  if (level === 4) {
    return {
      badgeClass:
        'title-fx-admin-lv4 bg-gradient-to-r from-[#DBEAFE] via-[#BFDBFE] to-[#D6E8FD] border-[#3B82F6] text-[#1E3A8A]',
      nameColorClass: 'text-[#1E40AF]',
      emblemTier: 'shield_lv4',
      emblemLabel: 'โล่ไพลินไขว้พิทักษ์กฎ (Lv.4)',
      isAnimated: true,
    };
  }
  if (level === 3) {
    return {
      badgeClass:
        'bg-gradient-to-r from-[#D5EFE3] via-[#E5F4D8] to-[#F3E6BC] border-[#A68028] text-[#164A35]',
      nameColorClass: 'text-[#14533D]',
      emblemTier: 'shield_lv3',
      emblemLabel: 'โล่หยกขลิบทองคำ (Lv.3)',
      isAnimated: false,
    };
  }
  if (level === 2) {
    return {
      badgeClass:
        'bg-gradient-to-r from-[#E4F4EC] to-[#D0EBE0] border-[#4A9674] text-[#145239]',
      nameColorClass: 'text-[#145239]',
      emblemTier: 'shield_lv2',
      emblemLabel: 'โล่หยกพิทักษ์ (Lv.2)',
      isAnimated: false,
    };
  }
  if (level === 1) {
    return {
      badgeClass: 'bg-[#EBF3FA] border-[#7AA6CF] text-[#1E4A75]',
      nameColorClass: 'text-[#1E4A75]',
      emblemTier: 'shield_lv1',
      emblemLabel: 'โล่ผู้ช่วยเริ่มต้น (Lv.1)',
      isAnimated: false,
    };
  }
  return {
    badgeClass: 'bg-[#F1ECE0] border-[#D4CBB8] text-[#4A534E]',
    nameColorClass: 'text-[#1D2420]',
    emblemTier: 'none',
    emblemLabel: '',
    isAnimated: false,
  };
}

const LEGACY_TITLE_NAME_TO_ID: Record<string, string> = {
  จักรพรรดิผู้ครองพิภพ: 'title_imperial_emperor',
  จักรพรรดินีผู้ครองพิภพ: 'title_imperial_empress',
};

export function resolveTitleDefinition(
  titleId?: string,
  titleName?: string
): TitleDefinition | undefined {
  if (titleId) {
    const byId = TITLES.find((t) => t.id === titleId);
    if (byId) return byId;
  }
  if (titleName) {
    const clean = titleName.trim();
    const byName = TITLES.find((t) => t.name === clean);
    if (byName) return byName;
    const legacyId = LEGACY_TITLE_NAME_TO_ID[clean];
    if (legacyId) {
      return TITLES.find((t) => t.id === legacyId);
    }
  }
  return undefined;
}

export function getTitleVisualStyle(
  titleDef?: TitleDefinition | null,
  fallbackRarity?: 'common' | 'uncommon' | 'rare' | 'legendary'
): TitleVisualStyle {
  if (titleDef && TITLE_STYLE_MAP[titleDef.id]) {
    return TITLE_STYLE_MAP[titleDef.id];
  }
  if (fallbackRarity === 'legendary') {
    return TITLE_STYLE_MAP.title_celestial_immortal;
  }
  if (fallbackRarity === 'rare') {
    return TITLE_STYLE_MAP.title_golden_core;
  }
  if (fallbackRarity === 'uncommon') {
    return TITLE_STYLE_MAP.title_foundation;
  }
  return DEFAULT_TITLE_STYLE;
}

