import academyBgUrl from '../assets/images/scene_academy_front.jpg';
import capitalBgUrl from '../assets/images/scene_capital_front.jpg';
import sectBgUrl from '../assets/images/scene_sect_front.jpg';
import valleyBgUrl from '../assets/images/scene_valley_front.jpg';
import abyssBgUrl from '../assets/images/scene_abyss_front.jpg';
import villageRealisticBgUrl from '../assets/images/scene_village_front.jpg';
import auctionBgUrl from '../assets/images/scene_auction_25d.jpg';
import forestBgUrl from '../assets/images/scene_forest_25d.jpg';
import eclipseBgUrl from '../assets/images/scene_eclipse_25d.jpg';
import caveBgUrl from '../assets/images/scene_cave_25d.jpg';
import ruinsBgUrl from '../assets/images/scene_ruins_25d.jpg';
import examBgUrl from '../assets/images/scene_exam_25d.jpg';
import travelBgUrl from '../assets/images/scene_travel_25d.jpg';
import azureContinentMapUrl from '../assets/images/map_azure_star_continent.jpg';
import imperialProvincesMapUrl from '../assets/images/map_imperial_provinces.jpg';

export const PALACE_BG_SRC = '/assets/aistudio/image_ec69d315_99f869ea.jpg';
export const ROYAL_CHAMBER_BG_SRC = '/assets/aistudio/image_f2fa7df6_80bc73d2.jpg';
export const THRONE_HALL_BG_SRC = '/assets/aistudio/image_22b25153_38d29103.jpg';
export const MEADOW_POND_BG_SRC = '/assets/aistudio/___________4__0e696a11.jpeg';
export const BUFFALO_GRAZING_SPRITE_SRC = '/assets/aistudio/1000251263_13fb2794.webp';
export const VILLAGE_ROOM_BG_SRC = '/assets/aistudio/___________2__8f41c62f.jpeg';
export const VILLAGE_YARD_BG_SRC = '/assets/aistudio/___________3__4a207ffb.jpeg';
export const VILLAGE_BG_SRC = villageRealisticBgUrl;
export const CLASSROOM_BG_SRC = '/assets/aistudio/___________9__df2675a0.jpeg';
export const ACADEMY_BG_SRC = academyBgUrl;
export const CAPITAL_BG_SRC = capitalBgUrl;
export const SECT_BG_SRC = sectBgUrl;
export const VALLEY_BG_SRC = valleyBgUrl;
export const ABYSS_BG_SRC = abyssBgUrl;
export const AUCTION_BG_SRC = auctionBgUrl;
export const FOREST_BG_SRC = forestBgUrl;
export const ECLIPSE_BG_SRC = eclipseBgUrl;
export const CAVE_BG_SRC = caveBgUrl;
export const RUINS_BG_SRC = ruinsBgUrl;
export const EXAM_BG_SRC = examBgUrl;
export const TRAVEL_BG_SRC = travelBgUrl;
export const ASCENSION_ALTAR_BG_SRC = '/assets/aistudio/___________6__0bf7e8c6.jpeg';
export const TRIBULATION_LIGHTNING_SPRITE_SRC = '/assets/aistudio/image0-2_9b02adc8.webp';
export const ASCENSION_PILLAR_SPRITE_SRC = '/assets/aistudio/image0-3_29a4229b.webp';
export const MALE_ADULT_BODY_SPRITE_SRC = '/assets/aistudio/___________1__d3658444.webp';
export const MALE_INFANT_SPRITE_SRC = '/assets/aistudio/___________3__f96a0012.webp';
export const MALE_ELDERLY_BODY_SPRITE_SRC = '/assets/aistudio/___________2__0f6929ce.webp';
export const MALE_ADULT_FLY_BODY_SPRITE_SRC = '/assets/aistudio/___________13__1ca86b76.webp';
export const MALE_ELDERLY_FLY_BODY_SPRITE_SRC = '/assets/aistudio/___________12__6dc2535b.webp';
export const ROYAL_PRINCE_OUTFIT_SPRITE_SRC = '/assets/aistudio/___________11__7b87ddab.jpeg';
export const ROYAL_PRINCE_BOOTS_SPRITE_SRC = '/assets/aistudio/___________19__b6145ece.webp';
export const ROYAL_PRINCE_FLY_OUTFIT_SPRITE_SRC = '/assets/aistudio/___________18__cbc8babb.webp';
export const ROYAL_PRINCE_FLY_BOOTS_SPRITE_SRC = '/assets/aistudio/___________20__7d7740f3.webp';
export const EMPEROR_OUTFIT_SPRITE_SRC = '/assets/aistudio/___________8__b80fea68.webp';
export const EMPEROR_CROWN_SPRITE_SRC = '/assets/aistudio/___________6__a3ac89b1.webp';
export const EMPEROR_BOOTS_SPRITE_SRC = '/assets/aistudio/___________11__9176d332.webp';
export const EMPEROR_FLY_OUTFIT_SPRITE_SRC = '/assets/aistudio/___________15__6c2451e3.webp';
export const EMPEROR_FLY_BOOTS_SPRITE_SRC = '/assets/aistudio/___________16__93416394.webp';
export const EMPEROR_FLY_CROWN_SPRITE_SRC = '/assets/aistudio/___________17__b9113a56.webp';
export const ADULT_EYES_SPRITE_SRC = '/assets/aistudio/___________14__16e4c7b9.webp';
export const ADULT_BROWS_SPRITE_SRC = '/assets/aistudio/___________5__e72164f4.webp';
export const ADULT_MOUTHS_SPRITE_SRC = '/assets/aistudio/___________23__f0ac2172.webp';
export const ADULT_STD_HAIR_SPRITE_SRC = '/assets/aistudio/___________24__2e46ffc8.webp';
export const ADULT_STD_HAIR_RED_SPRITE_SRC = '/assets/aistudio/___________27__7ed09a74.webp';
export const ADULT_STD_HAIR_BLUE_SPRITE_SRC = '/assets/aistudio/___________26__13a5d9ab.webp';
export const ADULT_STD_HAIR_WHITE_SPRITE_SRC = '/assets/aistudio/___________25__6367abaf.webp';
export const ADULT_FLY_HAIR_SPRITE_SRC = '/assets/aistudio/___________22__736b653c.webp';
export const ADULT_HAIR_SPRITE_SRC = ADULT_STD_HAIR_SPRITE_SRC;

export interface GameAssetEntry {
  key: string;
  src: string;
  label: string;
}

export const CRITICAL_IMAGE_ASSETS: GameAssetEntry[] = [
  {
    key: 'sprite_male_infant',
    src: MALE_INFANT_SPRITE_SRC,
    label: 'กำลังโหลดตัวละครวัยทารก (ครบ 6 ชนชั้น)...',
  },
  {
    key: 'sprite_male_adult_body',
    src: MALE_ADULT_BODY_SPRITE_SRC,
    label: 'กำลังโหลดกายาตัวละครหลักและ NPC...',
  },
  {
    key: 'sprite_male_elderly_body',
    src: MALE_ELDERLY_BODY_SPRITE_SRC,
    label: 'กำลังโหลดกายาตัวละครวัยชรา...',
  },
  {
    key: 'sprite_male_adult_fly_body',
    src: MALE_ADULT_FLY_BODY_SPRITE_SRC,
    label: 'กำลังโหลดท่าเหาะเหินเดินอากาศ...',
  },
  {
    key: 'sprite_male_elderly_fly_body',
    src: MALE_ELDERLY_FLY_BODY_SPRITE_SRC,
    label: 'กำลังโหลดท่าเหาะเหินวัยชรา...',
  },
  {
    key: 'sprite_royal_prince_outfit',
    src: ROYAL_PRINCE_OUTFIT_SPRITE_SRC,
    label: 'กำลังโหลดอาภรณ์ฮั่นฝูและชุดตามช่วงวัย...',
  },
  {
    key: 'sprite_royal_prince_boots',
    src: ROYAL_PRINCE_BOOTS_SPRITE_SRC,
    label: 'กำลังโหลดรองเท้าอาภรณ์...',
  },
  {
    key: 'sprite_royal_prince_fly_outfit',
    src: ROYAL_PRINCE_FLY_OUTFIT_SPRITE_SRC,
    label: 'กำลังโหลดอาภรณ์ท่าบิน...',
  },
  {
    key: 'sprite_royal_prince_fly_boots',
    src: ROYAL_PRINCE_FLY_BOOTS_SPRITE_SRC,
    label: 'กำลังโหลดรองเท้าท่าบิน...',
  },
  {
    key: 'sprite_emperor_outfit',
    src: EMPEROR_OUTFIT_SPRITE_SRC,
    label: 'กำลังโหลดฉลองพระองค์มังกรทองจักรพรรดิ...',
  },
  {
    key: 'sprite_emperor_crown',
    src: EMPEROR_CROWN_SPRITE_SRC,
    label: 'กำลังโหลดพระมาลามังกรทองจักรพรรดิ...',
  },
  {
    key: 'sprite_emperor_boots',
    src: EMPEROR_BOOTS_SPRITE_SRC,
    label: 'กำลังโหลดฉลองพระบาททองจักรพรรดิ...',
  },
  {
    key: 'sprite_emperor_fly_outfit',
    src: EMPEROR_FLY_OUTFIT_SPRITE_SRC,
    label: 'กำลังโหลดฉลองพระองค์ท่าบินจักรพรรดิ...',
  },
  {
    key: 'sprite_emperor_fly_boots',
    src: EMPEROR_FLY_BOOTS_SPRITE_SRC,
    label: 'กำลังโหลดฉลองพระบาทท่าบินจักรพรรดิ...',
  },
  {
    key: 'sprite_emperor_fly_crown',
    src: EMPEROR_FLY_CROWN_SPRITE_SRC,
    label: 'กำลังโหลดพระมาลาท่าบินจักรพรรดิ...',
  },
  {
    key: 'sprite_adult_eyes',
    src: ADULT_EYES_SPRITE_SRC,
    label: 'กำลังโหลดสไปรต์ดวงตา 3 มุม...',
  },
  {
    key: 'sprite_adult_brows',
    src: ADULT_BROWS_SPRITE_SRC,
    label: 'กำลังโหลดสไปรต์คิ้ว 8 สี...',
  },
  {
    key: 'sprite_adult_mouths',
    src: ADULT_MOUTHS_SPRITE_SRC,
    label: 'กำลังโหลดสไปรต์ปาก 6 อารมณ์...',
  },
  {
    key: 'sprite_adult_std_hair',
    src: ADULT_STD_HAIR_SPRITE_SRC,
    label: 'กำลังโหลดสไปรต์ทรงผมสีดำนิลกาฬ...',
  },
  {
    key: 'sprite_adult_std_hair_red',
    src: ADULT_STD_HAIR_RED_SPRITE_SRC,
    label: 'กำลังโหลดสไปรต์ทรงผมสีแดงเพลิง...',
  },
  {
    key: 'sprite_adult_std_hair_blue',
    src: ADULT_STD_HAIR_BLUE_SPRITE_SRC,
    label: 'กำลังโหลดสไปรต์ทรงผมสีฟ้าคราม...',
  },
  {
    key: 'sprite_adult_std_hair_white',
    src: ADULT_STD_HAIR_WHITE_SPRITE_SRC,
    label: 'กำลังโหลดสไปรต์ทรงผมสีขาวหิมะเซียน...',
  },
  {
    key: 'sprite_adult_fly_hair',
    src: ADULT_FLY_HAIR_SPRITE_SRC,
    label: 'กำลังโหลดสไปรต์ทรงผมเซียนท่าเหาะเหิน...',
  },
  {
    key: 'scene_village',
    src: VILLAGE_BG_SRC,
    label: 'กำลังโหลดฉากลานหมู่บ้านเมฆาอรุณ 2.5D...',
  },
  {
    key: 'scene_classroom',
    src: CLASSROOM_BG_SRC,
    label: 'กำลังโหลดฉากห้องเรียนสำนักศึกษาอักษรศาสตร์...',
  },
  {
    key: 'scene_village_room',
    src: VILLAGE_ROOM_BG_SRC,
    label: 'กำลังโหลดฉากห้องนอนบ้านชาวนา...',
  },
  {
    key: 'scene_village_yard',
    src: VILLAGE_YARD_BG_SRC,
    label: 'กำลังโหลดฉากหน้าบ้านกระท่อมชาวนา...',
  },
  {
    key: 'scene_meadow_pond',
    src: MEADOW_POND_BG_SRC,
    label: 'กำลังโหลดฉากทุ่งนาขั้นบันไดและสระบัว...',
  },
  {
    key: 'sprite_buffalo_grazing',
    src: BUFFALO_GRAZING_SPRITE_SRC,
    label: 'กำลังโหลดแอนิเมชันกระบือเล็มหญ้า...',
  },
  {
    key: 'scene_academy',
    src: ACADEMY_BG_SRC,
    label: 'กำลังโหลดฉากสำนักศึกษาไผ่เขียว 2.5D...',
  },
  {
    key: 'scene_capital',
    src: CAPITAL_BG_SRC,
    label: 'กำลังโหลดฉากเมืองหลวงดาราทอง 2.5D...',
  },
  {
    key: 'scene_sect',
    src: SECT_BG_SRC,
    label: 'กำลังโหลดฉากสำนักยอดเมฆา 2.5D...',
  },
  {
    key: 'scene_valley',
    src: VALLEY_BG_SRC,
    label: 'กำลังโหลดฉากหุบเขามรกต 2.5D...',
  },
  {
    key: 'scene_abyss',
    src: ABYSS_BG_SRC,
    label: 'กำลังโหลดฉากหุบเหวโลหิต 2.5D...',
  },
  {
    key: 'scene_auction',
    src: AUCTION_BG_SRC,
    label: 'กำลังโหลดฉากหอประมูลดาราทอง 2.5D...',
  },
  {
    key: 'scene_forest',
    src: FOREST_BG_SRC,
    label: 'กำลังโหลดฉากป่าไผ่ม่วงวิญญาณ 2.5D...',
  },
  {
    key: 'scene_eclipse',
    src: ECLIPSE_BG_SRC,
    label: 'กำลังโหลดฉากยอดเขาสุริยคราส 2.5D...',
  },
  {
    key: 'scene_cave',
    src: CAVE_BG_SRC,
    label: 'กำลังโหลดฉากถ้ำผลึกปราณโบราณ 2.5D...',
  },
  {
    key: 'scene_ruins',
    src: RUINS_BG_SRC,
    label: 'กำลังโหลดฉากโบราณสถานสำนักเซียน 2.5D...',
  },
  {
    key: 'scene_exam',
    src: EXAM_BG_SRC,
    label: 'กำลังโหลดฉากหอสอบจอหงวน 2.5D...',
  },
  {
    key: 'scene_travel',
    src: TRAVEL_BG_SRC,
    label: 'กำลังโหลดฉากทัศนียภาพเดินทางยุทธภพ 2.5D...',
  },
  {
    key: 'scene_palace',
    src: PALACE_BG_SRC,
    label: 'กำลังโหลดฉากพระราชวังหลวงดาราทอง...',
  },
  {
    key: 'scene_royal_chamber',
    src: ROYAL_CHAMBER_BG_SRC,
    label: 'กำลังโหลดฉากตำหนักบรรทมองค์ชายองค์หญิง...',
  },
  {
    key: 'scene_throne_hall',
    src: THRONE_HALL_BG_SRC,
    label: 'กำลังโหลดฉากท้องพระโรงมังกรทอง...',
  },
  {
    key: 'scene_ascension_altar',
    src: ASCENSION_ALTAR_BG_SRC,
    label: 'กำลังโหลดแท่นศิลาทะลวงขั้นพลังเซียน...',
  },
  {
    key: 'sprite_tribulation_lightning',
    src: TRIBULATION_LIGHTNING_SPRITE_SRC,
    label: 'กำลังโหลดแอนิเมชันสายฟ้าฟาดทะลวงขั้น...',
  },
  {
    key: 'sprite_ascension_pillar',
    src: ASCENSION_PILLAR_SPRITE_SRC,
    label: 'กำลังโหลดแอนิเมชันลำแสงเลื่อนขั้นพลัง...',
  },
  {
    key: 'map_azure_star_continent',
    src: azureContinentMapUrl,
    label: 'กำลังกางแผนที่ทวีปดาราคราม...',
  },
  {
    key: 'map_imperial_provinces',
    src: imperialProvincesMapUrl,
    label: 'กำลังกางแผนที่มณฑลและศึกกบฏ...',
  },
];

export interface AssetPreloadProgress {
  loadedCount: number;
  totalCount: number;
  percent: number;
  statusLabel: string;
  done: boolean;
  failedAssets: string[];
}

export interface AssetPreloadResult {
  done: boolean;
  failedAssets: string[];
}

const decodedImageCache = new Map<string, HTMLImageElement>();
const pendingImageLoads = new Map<string, Promise<HTMLImageElement | null>>();
let activeBatchPromise: Promise<AssetPreloadResult> | null = null;
let batchResult: AssetPreloadResult | null = null;

export function getPreloadedImage(src: string): HTMLImageElement | null {
  const cached = decodedImageCache.get(src);
  if (cached && cached.complete && cached.naturalWidth > 0) {
    return cached;
  }
  return null;
}

function loadImageOnce(src: string, timeoutMs: number): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    if (typeof Image === 'undefined') {
      resolve(null);
      return;
    }

    const img = new Image();
    let settled = false;
    const finish = (ok: boolean) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      img.onload = null;
      img.onerror = null;
      if (ok && img.naturalWidth > 0) {
        decodedImageCache.set(src, img);
        resolve(img);
      } else {
        resolve(null);
      }
    };

    const timer = window.setTimeout(() => finish(false), timeoutMs);

    img.onload = () => {
      if (typeof img.decode === 'function') {
        img
          .decode()
          .then(() => finish(true))
          .catch(() => finish(img.naturalWidth > 0));
      } else {
        finish(true);
      }
    };
    img.onerror = () => finish(false);
    img.src = src;

    if (img.complete && img.naturalWidth > 0) {
      if (typeof img.decode === 'function') {
        img
          .decode()
          .then(() => finish(true))
          .catch(() => finish(true));
      } else {
        finish(true);
      }
    }
  });
}

export function preloadSingleImage(src: string, timeoutMs = 12000): Promise<HTMLImageElement | null> {
  const cached = getPreloadedImage(src);
  if (cached) return Promise.resolve(cached);

  const existing = pendingImageLoads.get(src);
  if (existing) return existing;

  const task = (async () => {
    const firstTry = await loadImageOnce(src, timeoutMs);
    if (firstTry) return firstTry;
    // Brief single retry in case of transient network hiccup
    await new Promise((r) => window.setTimeout(r, 250));
    return await loadImageOnce(src, timeoutMs);
  })().finally(() => {
    pendingImageLoads.delete(src);
  });

  pendingImageLoads.set(src, task);
  return task;
}

async function waitForFontsReady(maxWaitMs = 1400): Promise<void> {
  if (typeof document === 'undefined' || !('fonts' in document)) return;
  try {
    await Promise.race([
      document.fonts.ready.then(() => undefined),
      new Promise<void>((resolve) => window.setTimeout(resolve, maxWaitMs)),
    ]);
  } catch {
    // Ignore font loading fallback
  }
}

export function preloadAllGameAssets(
  onProgress?: (progress: AssetPreloadProgress) => void
): Promise<AssetPreloadResult> {
  const totalAssets = CRITICAL_IMAGE_ASSETS.length;
  // +1 step for fonts & engine initialization so bar smoothly completes to 100%
  const totalSteps = totalAssets + 1;

  if (batchResult?.done && CRITICAL_IMAGE_ASSETS.every((a) => Boolean(getPreloadedImage(a.src)))) {
    onProgress?.({
      loadedCount: totalAssets,
      totalCount: totalAssets,
      percent: 100,
      statusLabel: 'โหลดทรัพยากรเกมครบถ้วนแล้ว',
      done: true,
      failedAssets: batchResult.failedAssets,
    });
    return Promise.resolve(batchResult);
  }

  if (activeBatchPromise) {
    return activeBatchPromise;
  }

  let completedSteps = 0;
  let loadedImages = 0;
  const failedAssets: string[] = [];

  const emit = (statusLabel: string, done = false) => {
    const pct = done ? 100 : Math.min(96, Math.round((completedSteps / totalSteps) * 100));
    onProgress?.({
      loadedCount: loadedImages,
      totalCount: totalAssets,
      percent: pct,
      statusLabel,
      done,
      failedAssets: [...failedAssets],
    });
  };

  emit('กำลังเตรียมโหลดทรัพยากรและรูปภาพทั้งหมด...', false);

  activeBatchPromise = (async () => {
    await Promise.all(
      CRITICAL_IMAGE_ASSETS.map(async (entry) => {
        const img = await preloadSingleImage(entry.src);
        completedSteps += 1;
        if (img) {
          loadedImages += 1;
        } else {
          failedAssets.push(entry.src);
        }
        emit(entry.label, false);
      })
    );

    emit('กำลังจัดเตรียมฟอนต์และฉากทวีปดาราคราม...', false);
    await waitForFontsReady(1400);
    completedSteps = totalSteps;

    const result: AssetPreloadResult = {
      done: true,
      failedAssets,
    };
    batchResult = result;
    emit('พร้อมเข้าสู่ยุทธภพดาราครามแล้ว', true);
    return result;
  })().finally(() => {
    activeBatchPromise = null;
  });

  return activeBatchPromise;
}
