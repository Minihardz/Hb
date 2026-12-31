import React, { useEffect, useRef, useState } from 'react';
import {
  getAgeStageForYears,
  LifeAgeStageId,
} from '../data/appearancePresets';
import {
  CharacterAppearance,
  EyeShapeId,
  FaceShapeId,
  HairBackId,
  HairFrontId,
  HeadgearId,
  HeirRecord,
  Npc,
  OutfitArchetypeId,
} from '../types/game';
import { ensureMaleAdultSpritesLoaded } from '../utils/maleAdultSpriteRenderer';
import { drawPixelCharacter } from '../utils/pixelCharacterRenderer';

interface NpcPixelAvatarProps {
  npc?: Npc;
  heir?: HeirRecord;
  sizeClass?: string;
  className?: string;
}

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

const MALE_FRONT: HairFrontId[] = ['front_parted', 'front_swept', 'front_spiky', 'front_wispy'];
const FEMALE_FRONT: HairFrontId[] = ['front_bangs', 'front_wispy', 'front_parted', 'front_swept'];
const MALE_BACK: HairBackId[] = ['back_topknot', 'back_high_ponytail', 'back_long_flow', 'back_short'];
const FEMALE_BACK: HairBackId[] = ['back_long_flow', 'back_twin_buns', 'back_high_ponytail', 'back_twin_tails'];
const SKIN_POOL = ['#FCE2D4', '#F5D2B8', '#EBC09A', '#F3CEB2'];
const FACE_POOL: FaceShapeId[] = ['noble', 'round', 'slender', 'sharp'];
const EYE_POOL: EyeShapeId[] = ['gentle', 'round', 'sharp', 'smile', 'mystic'];
const EYE_COLOR_POOL = ['#4E3122', '#2563EB', '#16A34A', '#D99B16', '#9333EA'];

function inferNpcAvatarSpec(npc: Npc): {
  appearance: Partial<CharacterAppearance>;
  ageStage: LifeAgeStageId;
  isCultivator: boolean;
  cultivationPath: 'orthodox' | 'demonic';
  realmIndex: number;
  showQiAura: boolean;
  borderClass: string;
  bgTop: string;
  bgBottom: string;
  haloColor: string;
  seed: number;
} {
  const seed = hashString(npc.id + ':' + npc.name);
  const gender: 'male' | 'female' = npc.gender === 'female' ? 'female' : 'male';
  const age = npc.age ?? 22;
  const ageStage = getAgeStageForYears(age);
  const combinedText = `${npc.role} ${npc.title} ${npc.sect} ${npc.realmName}`;

  const isRoyalNpc =
    combinedText.includes('ราชวงศ์') ||
    combinedText.includes('องค์ชาย') ||
    combinedText.includes('องค์หญิง') ||
    combinedText.includes('วังหลวง') ||
    combinedText.includes('กงจู่') ||
    combinedText.includes('อ๋อง');
  const isOfficialNpc =
    combinedText.includes('ขุนนาง') ||
    combinedText.includes('ราชสำนัก');
  const isScholarNpc =
    combinedText.includes('บัณฑิต') ||
    npc.role === 'อาจารย์';
  const isMerchantNpc =
    npc.role === 'พ่อค้าพเนจร' ||
    combinedText.includes('พ่อค้า') ||
    combinedText.includes('วาณิชย์') ||
    combinedText.includes('เถ้าแก่') ||
    combinedText.includes('หอการค้า');
  const isDemonicNpc =
    combinedText.includes('โลหิต') ||
    combinedText.includes('มาร') ||
    (npc.isRival && npc.affinity < -10);
  const isSwordsmanNpc =
    combinedText.includes('กระบี่') ||
    combinedText.includes('จอมยุทธ์');
  const isCultivator =
    !combinedText.includes('คนธรรมดา') &&
    (combinedText.includes('ปราณ') ||
      combinedText.includes('เซียน') ||
      combinedText.includes('สำนัก') ||
      combinedText.includes('หุบเขา') ||
      npc.role === 'ผู้อาวุโส' ||
      npc.role === 'ผู้ฝึกตนลึกลับ' ||
      npc.role === 'สหายร่วมสำนัก');

  let outfitId: OutfitArchetypeId = 'peasant';
  let headgearId: HeadgearId = gender === 'female' ? 'hairpin' : 'none';
  let secondaryColor = '#E7EFEA';

  if (isRoyalNpc) {
    outfitId = 'royal';
    headgearId = 'gold_circlet';
    secondaryColor = '#FFE07D';
  } else if (isDemonicNpc) {
    outfitId = 'demonic';
    headgearId = gender === 'female' ? 'hairpin' : 'guan';
    secondaryColor = '#F43F5E';
  } else if (isOfficialNpc) {
    outfitId = 'official';
    headgearId = gender === 'female' ? 'hairpin' : 'official_hat';
    secondaryColor = '#EAB308';
  } else if (isMerchantNpc) {
    outfitId = 'merchant';
    headgearId = gender === 'female' ? 'hairpin' : 'guan';
    secondaryColor = '#F7D774';
  } else if (isScholarNpc) {
    outfitId = 'scholar';
    headgearId = gender === 'female' ? 'hairpin' : 'guan';
    secondaryColor = '#F2EFE6';
  } else if (isSwordsmanNpc) {
    outfitId = 'swordsman';
    headgearId = gender === 'female' ? 'ribbon' : 'ribbon';
    secondaryColor = '#E6D6B8';
  } else if (isCultivator) {
    outfitId = ageStage === 'elderly' ? 'noble_elder' : 'cultivator';
    headgearId = gender === 'female' ? 'hairpin' : 'guan';
    secondaryColor = '#CBEFE2';
  } else if (ageStage === 'middle_aged' || ageStage === 'elderly') {
    outfitId = 'noble_elder';
    headgearId = gender === 'female' ? 'hairpin' : 'guan';
    secondaryColor = '#E8CFA0';
  } else if (ageStage === 'child' || ageStage === 'youth') {
    outfitId = 'peasant';
    headgearId = gender === 'female' ? 'ribbon' : 'none';
    secondaryColor = '#F5E7CE';
  }

  const hairFrontId =
    gender === 'female'
      ? FEMALE_FRONT[seed % FEMALE_FRONT.length]
      : MALE_FRONT[seed % MALE_FRONT.length];
  const hairBackId =
    ageStage === 'child' && gender === 'female'
      ? 'back_twin_buns'
      : gender === 'female'
        ? FEMALE_BACK[(seed >> 2) % FEMALE_BACK.length]
        : MALE_BACK[(seed >> 2) % MALE_BACK.length];

  const faceShape: FaceShapeId =
    gender === 'female'
      ? seed % 2 === 0
        ? 'slender'
        : 'round'
      : FACE_POOL[(seed >> 3) % FACE_POOL.length];
  const eyeShape: EyeShapeId = npc.isRival
    ? 'sharp'
    : npc.isMaster || npc.role === 'ผู้อาวุโส'
      ? 'gentle'
      : EYE_POOL[(seed >> 4) % EYE_POOL.length];
  const eyeColor = isDemonicNpc
    ? '#C81E3A'
    : isCultivator && seed % 3 === 0
      ? '#16A34A'
      : EYE_COLOR_POOL[(seed >> 5) % EYE_COLOR_POOL.length];
  const skinColor = SKIN_POOL[(seed >> 1) % SKIN_POOL.length];
  const hairColor = age >= 55 ? '#DCE4EC' : npc.avatarHairColor || '#1C1E26';
  const outfitPrimaryColor = npc.avatarRobeColor || '#2C6B59';

  const adultEyeIndex = isDemonicNpc ? 4 : isRoyalNpc ? 3 : seed % 6;
  const adultBrowIndex = age >= 55 ? 4 : isDemonicNpc ? 5 : seed % 3;
  const adultMouthIndex = npc.isRival ? 3 : npc.isSpouse ? 1 : seed % 4;
  const adultHairIndex = age >= 55 ? 4 : isDemonicNpc ? 2 : (seed % 3 === 2 && isCultivator ? 3 : 1);

  const borderClass = npc.isSpouse
    ? 'border-[#b84a6a]'
    : npc.isFamily || npc.isSworn
      ? 'border-[#c8983e]'
      : npc.isRival
        ? 'border-[#b34b2e]'
        : isRoyalNpc
          ? 'border-[#c6922c]'
          : 'border-[#96afa3]';

  const bgTop = npc.isSpouse
    ? '#F7E7EC'
    : isDemonicNpc
      ? '#EDE3EB'
      : isRoyalNpc
        ? '#F9F1DC'
        : '#E1EFE7';
  const bgBottom = npc.isSpouse
    ? '#EBD2DA'
    : isDemonicNpc
      ? '#D9CBD8'
      : isRoyalNpc
        ? '#EFE0BE'
        : '#C9DFD2';
  const haloColor = npc.isSpouse
    ? 'rgba(218, 126, 152, 0.28)'
    : isDemonicNpc
      ? 'rgba(168, 66, 98, 0.22)'
      : isRoyalNpc
        ? 'rgba(224, 178, 72, 0.30)'
        : 'rgba(126, 184, 156, 0.26)';

  const realmIndex = isCultivator ? (npc.role === 'ผู้อาวุโส' ? 18 : 8) : 0;

  return {
    appearance: {
      gender,
      skinColor,
      faceShape,
      eyeShape,
      eyeColor,
      hairFrontId,
      hairBackId,
      hairColor,
      headgearId,
      outfitId,
      outfitPrimaryColor,
      outfitSecondaryColor: secondaryColor,
      autoOutfit: false,
      adultEyeIndex,
      adultBrowIndex,
      adultMouthIndex,
      adultHairIndex,
    },
    ageStage,
    isCultivator,
    cultivationPath: isDemonicNpc ? 'demonic' : 'orthodox',
    realmIndex,
    showQiAura: isCultivator && realmIndex >= 8,
    borderClass,
    bgTop,
    bgBottom,
    haloColor,
    seed,
  };
}

function inferHeirAvatarSpec(heir: HeirRecord): {
  appearance: Partial<CharacterAppearance>;
  ageStage: LifeAgeStageId;
  isCultivator: boolean;
  cultivationPath: 'orthodox' | 'demonic';
  realmIndex: number;
  showQiAura: boolean;
  borderClass: string;
  bgTop: string;
  bgBottom: string;
  haloColor: string;
  seed: number;
} {
  const seed = hashString(heir.id + ':' + heir.name);
  const gender: 'male' | 'female' = heir.gender === 'female' ? 'female' : 'male';
  const ageStage = getAgeStageForYears(heir.ageYears);
  const hasRoot = !heir.spiritRootSummary.includes('ไร้ราก');

  const maleColors = ['#3E7A65', '#476A8F', '#6B7E52'];
  const femaleColors = ['#D67D89', '#8E6AA8', '#D19358'];

  return {
    appearance: {
      gender,
      skinColor: SKIN_POOL[seed % SKIN_POOL.length],
      faceShape: gender === 'female' ? 'round' : 'noble',
      eyeShape: 'round',
      eyeColor: hasRoot ? '#16A34A' : '#4E3122',
      hairFrontId:
        gender === 'female'
          ? FEMALE_FRONT[seed % FEMALE_FRONT.length]
          : MALE_FRONT[seed % MALE_FRONT.length],
      hairBackId: gender === 'female' ? 'back_twin_buns' : 'back_short',
      hairColor: '#1E2028',
      headgearId: gender === 'female' ? 'ribbon' : 'none',
      outfitId: hasRoot && heir.ageYears >= 12 ? 'cultivator' : heir.ageYears >= 6 ? 'scholar' : 'peasant',
      outfitPrimaryColor:
        gender === 'female'
          ? femaleColors[seed % femaleColors.length]
          : maleColors[seed % maleColors.length],
      outfitSecondaryColor: '#F7EBD2',
      autoOutfit: false,
      adultEyeIndex: hasRoot ? 2 : 0,
      adultBrowIndex: 0,
      adultMouthIndex: 1,
      adultHairIndex: 1,
    },
    ageStage,
    isCultivator: hasRoot && heir.ageYears >= 12,
    cultivationPath: 'orthodox',
    realmIndex: hasRoot && heir.ageYears >= 12 ? 4 : 0,
    showQiAura: hasRoot && heir.ageYears >= 12,
    borderClass: 'border-[#c8983e]',
    bgTop: '#F9F3E4',
    bgBottom: '#EADEC3',
    haloColor: 'rgba(218, 174, 84, 0.28)',
    seed,
  };
}

export const NpcPixelAvatar: React.FC<NpcPixelAvatarProps> = ({
  npc,
  heir,
  sizeClass = 'w-14 h-16',
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [spriteRev, setSpriteRev] = useState(0);
  const spec = npc ? inferNpcAvatarSpec(npc) : heir ? inferHeirAvatarSpec(heir) : null;

  useEffect(() => {
    ensureMaleAdultSpritesLoaded(() => {
      setSpriteRev((n) => n + 1);
    });
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !spec) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    // Soft Celadon / Imperial Xianxia portrait sky backdrop
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, spec.bgTop);
    grad.addColorStop(1, spec.bgBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Subtle luminous moon / aura disc behind character shoulders
    ctx.fillStyle = spec.haloColor;
    ctx.beginPath();
    ctx.arc(w / 2, Math.round(h * 0.44), Math.round(w * 0.34), 0, Math.PI * 2);
    ctx.fill();

    // Subtle stone terrace floor strip
    ctx.fillStyle = 'rgba(44, 72, 60, 0.14)';
    ctx.fillRect(0, h - 22, w, 22);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.fillRect(0, h - 22, w, 2);

    // Render full painted chibi character using the exact same unified renderer as the player!
    drawPixelCharacter(ctx, {
      centerX: Math.round(w / 2),
      feetY: h - 14,
      scale: 2.1,
      facing: 'right',
      pose: 'idle',
      tick: 24,
      animFrame: 0,
      appearance: spec.appearance,
      ageStage: spec.ageStage,
      actualAge: npc?.age ?? heir?.ageYears ?? 22,
      forceWhiteHair: (npc?.age ?? heir?.ageYears ?? 22) >= 55,
      isCultivator: spec.isCultivator,
      cultivationPath: spec.cultivationPath,
      realmIndex: spec.realmIndex,
      showGroundShadow: true,
      showQiAura: spec.showQiAura,
      showSpecialEffects: false,
      useMaleAdultSpriteSheet: true,
      seed: spec.seed,
    });
  }, [
    spriteRev,
    npc?.id,
    npc?.name,
    npc?.age,
    npc?.gender,
    npc?.role,
    npc?.title,
    npc?.sect,
    npc?.realmName,
    npc?.avatarHairColor,
    npc?.avatarRobeColor,
    npc?.isSpouse,
    npc?.isRival,
    npc?.isFamily,
    npc?.isSworn,
    npc?.isMaster,
    npc?.affinity,
    heir?.id,
    heir?.name,
    heir?.ageYears,
    heir?.gender,
    heir?.spiritRootSummary,
  ]);

  if (!spec) return null;

  return (
    <div
      className={`${sizeClass} rounded-[4px] border-2 ${spec.borderClass} bg-[#dfebe4] shrink-0 overflow-hidden shadow-inner flex items-center justify-center relative ${className}`}
      title={npc ? `${npc.name} (${npc.role})` : heir ? `${heir.name}` : undefined}
    >
      <canvas
        ref={canvasRef}
        width={144}
        height={174}
        className="w-full h-full object-contain"
      />
    </div>
  );
};

