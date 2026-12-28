import { getMasterAudioDestination } from './sound';

export type BgmTrackId =
  | 'title_dawn'
  | 'village_pastoral'
  | 'academy_jade'
  | 'capital_festive'
  | 'royal_chamber_lullaby'
  | 'imperial_majesty'
  | 'moon_sect_sword'
  | 'alchemy_valley_mist'
  | 'immortal_clouds'
  | 'mystic_forest'
  | 'abyss_tribulation'
  | 'eclipse_astral'
  | 'demonic_corruption';

export interface BgmTrackMeta {
  id: BgmTrackId;
  title: string;
  mood: string;
  bpm: number;
  leadStyle: 'flute' | 'guzheng' | 'bell' | 'dark_erhu';
  drumStyle: 'none' | 'woodblock' | 'taiko';
  darkDrone?: boolean;
  /** 32 eighth-note steps per loop (MIDI note numbers, 0 = rest) */
  melody: number[];
  /** 32 eighth-note plucked accompaniment steps (MIDI note numbers, 0 = rest) */
  harp: number[];
  /** 32 eighth-note bass/drone steps (MIDI note numbers, 0 = rest) */
  bass: number[];
  /** Optional 32-step percussion accent (0 = rest, 1 = soft, 2 = accent) */
  rhythm: number[];
}

// MIDI note helper constants for crystal-clear pentatonic & modal compositions:
// D4=62, E4=64, F4=65, F#4=66, G4=67, A4=69, Bb4=70, B4=71,
// C5=72, D5=74, E5=76, F5=77, F#5=78, G5=79, A5=81, B5=83, C6=84, D6=86
export const BGM_TRACKS: BgmTrackMeta[] = [
  {
    id: 'title_dawn',
    title: 'ม่านเมฆาดาราคราม',
    mood: 'หน้าแรก · พิณกู่เจิงและขลุ่ยไม้ไผ่รับอรุณ',
    bpm: 80,
    leadStyle: 'flute',
    drumStyle: 'none',
    melody: [
      74, 0, 76, 78, 81, 0, 78, 0, 76, 0, 74, 71, 69, 0, 0, 0,
      74, 0, 76, 81, 83, 0, 81, 78, 76, 0, 78, 74, 74, 0, 0, 0,
    ],
    harp: [
      62, 69, 74, 69, 62, 69, 74, 69, 59, 66, 71, 66, 57, 64, 69, 64,
      55, 62, 67, 62, 57, 64, 69, 64, 62, 69, 74, 78, 74, 69, 62, 0,
    ],
    bass: [
      50, 0, 0, 0, 50, 0, 0, 0, 47, 0, 0, 0, 45, 0, 0, 0,
      43, 0, 0, 0, 45, 0, 0, 0, 50, 0, 0, 0, 50, 0, 0, 0,
    ],
    rhythm: Array(32).fill(0),
  },
  {
    id: 'village_pastoral',
    title: 'สายลมรวงข้าวบ้านนา',
    mood: 'หมู่บ้านชาวนา · อบอุ่นเรียบง่ายกลางทุ่งนา',
    bpm: 88,
    leadStyle: 'guzheng',
    drumStyle: 'woodblock',
    melody: [
      67, 69, 71, 0, 74, 0, 71, 69, 67, 0, 64, 67, 69, 0, 0, 0,
      71, 74, 79, 0, 76, 74, 71, 0, 69, 71, 67, 0, 67, 0, 0, 0,
    ],
    harp: [
      55, 62, 67, 62, 55, 62, 67, 62, 52, 59, 64, 59, 57, 64, 69, 64,
      55, 62, 67, 62, 60, 67, 72, 67, 57, 64, 69, 62, 55, 62, 67, 0,
    ],
    bass: [
      43, 0, 0, 0, 43, 0, 47, 0, 40, 0, 0, 0, 45, 0, 50, 0,
      43, 0, 0, 0, 48, 0, 0, 0, 45, 0, 50, 0, 43, 0, 0, 0,
    ],
    rhythm: [
      2, 0, 1, 0, 1, 0, 1, 0, 2, 0, 1, 0, 1, 0, 1, 1,
      2, 0, 1, 0, 1, 0, 1, 0, 2, 0, 1, 0, 2, 0, 0, 0,
    ],
  },
  {
    id: 'academy_jade',
    title: 'ลำนำศาลาไผ่เขียว',
    mood: 'สำนักศึกษา · สงบสุขุมดุจบัณฑิตอ่านตำรา',
    bpm: 74,
    leadStyle: 'flute',
    drumStyle: 'woodblock',
    melody: [
      69, 0, 72, 74, 77, 0, 74, 0, 72, 0, 69, 67, 65, 0, 0, 0,
      72, 0, 74, 77, 79, 0, 77, 74, 72, 0, 69, 67, 65, 0, 0, 0,
    ],
    harp: [
      53, 60, 65, 60, 53, 60, 65, 60, 57, 64, 69, 64, 55, 62, 67, 62,
      53, 60, 65, 60, 58, 65, 70, 65, 60, 67, 72, 67, 53, 60, 65, 0,
    ],
    bass: [
      41, 0, 0, 0, 41, 0, 0, 0, 45, 0, 0, 0, 43, 0, 0, 0,
      41, 0, 0, 0, 46, 0, 0, 0, 48, 0, 0, 0, 41, 0, 0, 0,
    ],
    rhythm: [
      1, 0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 0, 1, 0, 0, 0,
      1, 0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 0, 2, 0, 0, 0,
    ],
  },
  {
    id: 'capital_festive',
    title: 'ทิวานครดาราทอง',
    mood: 'เมืองหลวง · คึกคักมีชีวิตชีวาดั่งตลาดโคมแดง',
    bpm: 108,
    leadStyle: 'guzheng',
    drumStyle: 'woodblock',
    melody: [
      72, 74, 76, 79, 81, 0, 79, 76, 74, 76, 72, 69, 67, 0, 0, 0,
      76, 79, 81, 84, 81, 79, 76, 74, 72, 74, 76, 79, 72, 0, 0, 0,
    ],
    harp: [
      60, 67, 72, 67, 57, 64, 69, 64, 55, 62, 67, 62, 55, 62, 67, 62,
      60, 67, 72, 67, 57, 64, 69, 64, 55, 62, 67, 72, 60, 67, 72, 0,
    ],
    bass: [
      48, 0, 48, 0, 45, 0, 45, 0, 43, 0, 43, 0, 43, 0, 47, 0,
      48, 0, 48, 0, 45, 0, 45, 0, 43, 0, 47, 0, 48, 0, 0, 0,
    ],
    rhythm: [
      2, 0, 1, 0, 2, 0, 1, 1, 2, 0, 1, 0, 2, 1, 1, 0,
      2, 0, 1, 0, 2, 0, 1, 1, 2, 0, 1, 0, 2, 0, 1, 0,
    ],
  },
  {
    id: 'imperial_majesty',
    title: 'ราชันย์แห่งท้องพระโรง',
    mood: 'วังหลวง & ท้องพระโรง · โอ่อ่าทรงอำนาจ',
    bpm: 70,
    leadStyle: 'bell',
    drumStyle: 'taiko',
    melody: [
      62, 0, 69, 0, 74, 0, 72, 69, 67, 0, 65, 69, 62, 0, 0, 0,
      69, 0, 74, 0, 77, 0, 76, 74, 72, 0, 69, 67, 62, 0, 0, 0,
    ],
    harp: [
      50, 57, 62, 57, 50, 57, 62, 57, 48, 55, 60, 55, 50, 57, 62, 57,
      53, 60, 65, 60, 55, 62, 67, 62, 48, 55, 60, 57, 50, 57, 62, 0,
    ],
    bass: [
      38, 0, 0, 0, 38, 0, 0, 0, 36, 0, 0, 0, 38, 0, 0, 0,
      41, 0, 0, 0, 43, 0, 0, 0, 36, 0, 45, 0, 38, 0, 0, 0,
    ],
    rhythm: [
      2, 0, 0, 0, 1, 0, 1, 0, 2, 0, 0, 0, 1, 0, 0, 0,
      2, 0, 0, 0, 1, 0, 1, 0, 2, 0, 1, 0, 2, 0, 0, 0,
    ],
  },
  {
    id: 'immortal_clouds',
    title: 'เหินเวหาเหนือเมฆา',
    mood: 'สำนักเซียน & หุบเขามรกต · ล่องลอยดั่งเซียนบนหมู่เมฆ',
    bpm: 72,
    leadStyle: 'flute',
    drumStyle: 'none',
    melody: [
      76, 0, 79, 81, 84, 0, 81, 0, 79, 0, 76, 74, 72, 0, 0, 0,
      79, 0, 81, 84, 86, 0, 84, 81, 79, 0, 76, 74, 76, 0, 0, 0,
    ],
    harp: [
      57, 64, 69, 76, 57, 64, 69, 76, 55, 62, 67, 74, 60, 67, 72, 79,
      53, 60, 65, 72, 55, 62, 67, 74, 57, 64, 69, 76, 64, 69, 76, 0,
    ],
    bass: [
      45, 0, 0, 0, 45, 0, 0, 0, 43, 0, 0, 0, 48, 0, 0, 0,
      41, 0, 0, 0, 43, 0, 0, 0, 45, 0, 0, 0, 45, 0, 0, 0,
    ],
    rhythm: Array(32).fill(0),
  },
  {
    id: 'mystic_forest',
    title: 'หมอกลี้ลับพงไพร',
    mood: 'ป่าหมอก & ถ้ำลึกลับ · เยือกเย็นน่าค้นหา',
    bpm: 68,
    leadStyle: 'flute',
    drumStyle: 'woodblock',
    melody: [
      64, 0, 67, 71, 74, 0, 71, 0, 69, 0, 67, 64, 62, 0, 0, 0,
      71, 0, 74, 76, 79, 0, 76, 74, 71, 0, 69, 67, 64, 0, 0, 0,
    ],
    harp: [
      52, 59, 64, 59, 52, 59, 64, 59, 50, 57, 62, 57, 48, 55, 60, 55,
      52, 59, 64, 59, 55, 62, 67, 62, 50, 57, 62, 59, 52, 59, 64, 0,
    ],
    bass: [
      40, 0, 0, 0, 40, 0, 0, 0, 38, 0, 0, 0, 36, 0, 0, 0,
      40, 0, 0, 0, 43, 0, 0, 0, 38, 0, 47, 0, 40, 0, 0, 0,
    ],
    rhythm: [
      1, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 1, 0,
      1, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 1, 0, 0, 0, 0,
    ],
  },
  {
    id: 'abyss_tribulation',
    title: 'อเวจีโลหิตและทัณฑ์สวรรค์',
    mood: 'หุบเหวโลหิต & วิถีมาร · กลองศึกเร้าใจทรงพลัง',
    bpm: 114,
    leadStyle: 'guzheng',
    drumStyle: 'taiko',
    melody: [
      62, 0, 65, 69, 70, 0, 69, 65, 62, 0, 65, 64, 62, 0, 57, 0,
      69, 0, 70, 74, 76, 0, 74, 70, 69, 0, 65, 64, 62, 0, 0, 0,
    ],
    harp: [
      50, 57, 62, 57, 50, 57, 62, 57, 46, 53, 58, 53, 45, 52, 57, 52,
      50, 57, 62, 57, 48, 55, 60, 55, 46, 53, 57, 52, 50, 57, 62, 0,
    ],
    bass: [
      38, 0, 38, 0, 38, 0, 41, 0, 34, 0, 34, 0, 33, 0, 45, 0,
      38, 0, 38, 0, 36, 0, 36, 0, 34, 0, 33, 0, 38, 0, 0, 0,
    ],
    rhythm: [
      2, 0, 1, 0, 2, 0, 1, 1, 2, 0, 1, 0, 2, 1, 2, 0,
      2, 0, 1, 0, 2, 0, 1, 1, 2, 0, 2, 0, 2, 1, 0, 0,
    ],
  },
  {
    id: 'royal_chamber_lullaby',
    title: 'ม่านไหมตำหนักใน',
    mood: 'ตำหนักบรรทม · ละมุนสง่างามด้วยพิณไหมและระฆังหยก',
    bpm: 72,
    leadStyle: 'guzheng',
    drumStyle: 'none',
    melody: [
      72, 0, 74, 77, 79, 0, 77, 0, 74, 0, 72, 69, 67, 0, 0, 0,
      74, 0, 77, 79, 81, 0, 79, 77, 74, 0, 72, 69, 72, 0, 0, 0,
    ],
    harp: [
      57, 64, 69, 64, 53, 60, 65, 60, 55, 62, 67, 62, 52, 59, 64, 59,
      53, 60, 65, 60, 55, 62, 67, 62, 57, 64, 69, 64, 57, 60, 64, 0,
    ],
    bass: [
      45, 0, 0, 0, 41, 0, 0, 0, 43, 0, 0, 0, 40, 0, 0, 0,
      41, 0, 0, 0, 43, 0, 0, 0, 45, 0, 0, 0, 45, 0, 0, 0,
    ],
    rhythm: Array(32).fill(0),
  },
  {
    id: 'moon_sect_sword',
    title: 'คมกระบี่ใต้แสงจันทร์',
    mood: 'สำนักกระบี่จันทร์กระจ่าง · เฉียบคมพลิ้วไหวดุจวิชากระบี่เซียน',
    bpm: 96,
    leadStyle: 'flute',
    drumStyle: 'woodblock',
    melody: [
      76, 79, 81, 0, 83, 81, 79, 76, 74, 0, 76, 79, 76, 0, 0, 0,
      81, 83, 86, 0, 83, 81, 79, 76, 74, 76, 79, 74, 76, 0, 0, 0,
    ],
    harp: [
      52, 59, 64, 67, 52, 59, 64, 67, 50, 57, 62, 66, 52, 59, 64, 67,
      57, 64, 69, 72, 55, 62, 67, 71, 50, 57, 62, 66, 52, 59, 64, 0,
    ],
    bass: [
      40, 0, 0, 0, 40, 0, 43, 0, 38, 0, 0, 0, 40, 0, 47, 0,
      45, 0, 0, 0, 43, 0, 0, 0, 38, 0, 45, 0, 40, 0, 0, 0,
    ],
    rhythm: [
      2, 0, 0, 1, 1, 0, 1, 0, 2, 0, 0, 1, 1, 0, 2, 0,
      2, 0, 0, 1, 1, 0, 1, 0, 2, 0, 1, 0, 2, 0, 0, 0,
    ],
  },
  {
    id: 'alchemy_valley_mist',
    title: 'หมอกโอสถหุบเขาหยก',
    mood: 'หุบเขาปรุงยา · ใสกังวานลึกล้ำดุจควันเตาหลอมวิญญาณ',
    bpm: 78,
    leadStyle: 'bell',
    drumStyle: 'none',
    melody: [
      79, 0, 81, 0, 84, 0, 81, 79, 76, 0, 74, 0, 72, 0, 0, 0,
      76, 0, 79, 81, 86, 0, 84, 81, 79, 0, 76, 74, 72, 0, 0, 0,
    ],
    harp: [
      60, 67, 72, 76, 57, 64, 69, 72, 55, 62, 67, 71, 53, 60, 65, 69,
      60, 67, 72, 76, 55, 62, 67, 74, 57, 64, 69, 72, 60, 67, 72, 0,
    ],
    bass: [
      48, 0, 0, 0, 45, 0, 0, 0, 43, 0, 0, 0, 41, 0, 0, 0,
      48, 0, 0, 0, 43, 0, 0, 0, 45, 0, 0, 0, 48, 0, 0, 0,
    ],
    rhythm: Array(32).fill(0),
  },
  {
    id: 'eclipse_astral',
    title: 'สุริยคราสโบราณกาล',
    mood: 'แดนสุริยคราส · เยือกเย็นลึกลับดุจโบราณสถานเหนือห้วงดารา',
    bpm: 68,
    leadStyle: 'bell',
    drumStyle: 'taiko',
    darkDrone: true,
    melody: [
      69, 0, 0, 72, 75, 0, 72, 0, 69, 0, 66, 0, 64, 0, 0, 0,
      72, 0, 75, 0, 78, 0, 75, 72, 69, 0, 66, 64, 69, 0, 0, 0,
    ],
    harp: [
      45, 0, 57, 0, 48, 0, 60, 0, 51, 0, 57, 0, 40, 0, 52, 0,
      48, 0, 60, 0, 54, 0, 60, 0, 51, 0, 57, 0, 45, 0, 52, 0,
    ],
    bass: [
      33, 0, 0, 0, 33, 0, 0, 0, 36, 0, 0, 0, 32, 0, 0, 0,
      36, 0, 0, 0, 39, 0, 0, 0, 32, 0, 0, 0, 33, 0, 0, 0,
    ],
    rhythm: [
      2, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0,
      2, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 2, 0, 0, 0,
    ],
  },
  {
    id: 'demonic_corruption',
    title: 'เงามารกลืนจิต',
    mood: 'วิถีมาร & จิตมารครอบงำ · ดาร์ก กดดัน หลอนลึกด้วยซอหม่นและกลองชีพจร',
    bpm: 74,
    leadStyle: 'dark_erhu',
    drumStyle: 'taiko',
    darkDrone: true,
    // D Phrygian + tritone tension (D=62, Eb=63, F=65, G=67, Ab=68, A=69, Bb=70)
    melody: [
      62, 0, 63, 0, 65, 63, 62, 0, 68, 0, 67, 65, 63, 0, 62, 0,
      69, 0, 68, 65, 63, 0, 62, 58, 63, 0, 62, 0, 57, 0, 0, 0,
    ],
    harp: [
      50, 0, 51, 0, 56, 0, 50, 0, 46, 0, 51, 0, 45, 0, 50, 0,
      50, 0, 56, 0, 51, 0, 50, 0, 46, 0, 45, 0, 38, 0, 45, 0,
    ],
    bass: [
      38, 0, 0, 0, 39, 0, 0, 0, 34, 0, 0, 0, 33, 0, 39, 0,
      38, 0, 0, 0, 32, 0, 0, 0, 34, 0, 33, 0, 38, 0, 0, 0,
    ],
    rhythm: [
      2, 0, 1, 0, 0, 0, 0, 0, 2, 0, 1, 0, 0, 0, 1, 0,
      2, 0, 1, 0, 0, 0, 0, 0, 2, 0, 1, 0, 2, 0, 0, 0,
    ],
  },
];

export interface BgmContextHint {
  inLobby: boolean;
  locationId?: string;
  canvasTheme?: string;
  sceneOverride?: string | null;
  isTraveling?: boolean;
  lifestyleId?: string;
  cultivationPath?: 'orthodox' | 'demonic';
  karma?: number;
  isDemonicCrisis?: boolean;
  isBreakthroughCeremony?: boolean;
}

export function resolveAutoBgmTrackId(hint: BgmContextHint): BgmTrackId {
  if (hint.inLobby) return 'title_dawn';

  // Priority 1: Demonic Path soundtrack, demonic possession/crisis, or practicing demonic arts
  if (hint.cultivationPath === 'demonic') {
    if (
      hint.isBreakthroughCeremony ||
      hint.locationId === 'crimson_abyss' ||
      hint.canvasTheme === 'abyss'
    ) {
      return 'abyss_tribulation';
    }
    return 'demonic_corruption';
  }
  if (hint.isDemonicCrisis) return 'demonic_corruption';
  if (hint.lifestyleId === 'demonic_cultivation') return 'demonic_corruption';
  if (typeof hint.karma === 'number' && hint.karma <= -45) {
    return 'demonic_corruption';
  }

  // Priority 2: Temporary special scene overrides
  if (hint.sceneOverride === 'throne_hall') return 'imperial_majesty';
  if (hint.sceneOverride === 'auction') return 'capital_festive';
  if (hint.sceneOverride === 'exam_hall') return 'academy_jade';
  if (hint.sceneOverride === 'meadow') return 'village_pastoral';
  if (hint.sceneOverride === 'cave' || hint.sceneOverride === 'ruins') {
    if (hint.locationId === 'crimson_abyss' || hint.canvasTheme === 'abyss') {
      return 'abyss_tribulation';
    }
    if (hint.locationId === 'eclipse_realm' || hint.canvasTheme === 'eclipse') {
      return 'eclipse_astral';
    }
    return 'mystic_forest';
  }

  if (hint.isTraveling) return 'immortal_clouds';

  // Priority 3: Distinct track for every single location in the world
  switch (hint.locationId) {
    case 'village':
      return 'village_pastoral';
    case 'bamboo_academy':
      return 'academy_jade';
    case 'moon_sect':
      return 'moon_sect_sword';
    case 'alchemy_valley':
      return 'alchemy_valley_mist';
    case 'golden_capital':
      return 'capital_festive';
    case 'royal_bedchamber':
      return 'royal_chamber_lullaby';
    case 'imperial_palace':
      return 'imperial_majesty';
    case 'purple_forest':
      return 'mystic_forest';
    case 'crimson_abyss':
      return 'abyss_tribulation';
    case 'eclipse_realm':
      return 'eclipse_astral';
    default:
      break;
  }

  switch (hint.canvasTheme) {
    case 'village':
      return 'village_pastoral';
    case 'academy':
      return 'academy_jade';
    case 'capital':
      return 'capital_festive';
    case 'royal_chamber':
      return 'royal_chamber_lullaby';
    case 'palace':
      return 'imperial_majesty';
    case 'sect':
      return 'moon_sect_sword';
    case 'valley':
      return 'alchemy_valley_mist';
    case 'forest':
      return 'mystic_forest';
    case 'abyss':
      return 'abyss_tribulation';
    case 'eclipse':
      return 'eclipse_astral';
    default:
      return 'title_dawn';
  }
}

export function getBgmTrackMeta(id: BgmTrackId): BgmTrackMeta {
  return BGM_TRACKS.find((t) => t.id === id) || BGM_TRACKS[0];
}

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

class XianxiaBgmEngine {
  private bgmBus: GainNode | null = null;
  private reverbDelay: DelayNode | null = null;
  private enabled = false;
  private currentTrackId: BgmTrackId = 'title_dawn';
  private manualTrackId: BgmTrackId | null = null;
  private autoTrackId: BgmTrackId = 'title_dawn';
  private stepIndex = 0;
  private nextStepTime = 0;
  private timerId: number | null = null;
  private listeners = new Set<() => void>();

  private notify() {
    this.listeners.forEach((cb) => {
      try {
        cb();
      } catch {
        // ignore listener failure
      }
    });
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  public getStateSnapshot() {
    return {
      currentTrack: getBgmTrackMeta(this.currentTrackId),
      isManual: this.manualTrackId !== null,
      enabled: this.enabled,
    };
  }

  private ensureBus(): { ctx: AudioContext; dry: GainNode; wet: AudioNode } | null {
    const master = getMasterAudioDestination();
    if (!master) return null;
    const { ctx, destination } = master;

    if (!this.bgmBus) {
      this.bgmBus = ctx.createGain();
      this.bgmBus.gain.setValueAtTime(this.enabled ? 0.24 : 0.0001, ctx.currentTime);
      this.bgmBus.connect(destination);

      // Gentle mountain-hall reverb tail via filtered feedback delay
      this.reverbDelay = ctx.createDelay(1.0);
      this.reverbDelay.delayTime.setValueAtTime(0.28, ctx.currentTime);

      const wetFilter = ctx.createBiquadFilter();
      wetFilter.type = 'lowpass';
      wetFilter.frequency.setValueAtTime(1700, ctx.currentTime);

      const feedback = ctx.createGain();
      feedback.gain.setValueAtTime(0.24, ctx.currentTime);

      const wetGain = ctx.createGain();
      wetGain.gain.setValueAtTime(0.32, ctx.currentTime);

      this.reverbDelay.connect(wetFilter);
      wetFilter.connect(feedback);
      feedback.connect(this.reverbDelay);
      wetFilter.connect(wetGain);
      wetGain.connect(this.bgmBus);
    }

    return { ctx, dry: this.bgmBus, wet: this.reverbDelay || this.bgmBus };
  }

  public setEnabled(nextEnabled: boolean) {
    if (this.enabled === nextEnabled) return;
    this.enabled = nextEnabled;
    const busInfo = this.ensureBus();
    if (busInfo) {
      const { ctx, dry } = busInfo;
      dry.gain.cancelScheduledValues(ctx.currentTime);
      dry.gain.setTargetAtTime(nextEnabled ? 0.24 : 0.0001, ctx.currentTime, 0.14);
    }
    if (nextEnabled) {
      this.startLoop();
    } else {
      this.stopLoop();
    }
    this.notify();
  }

  public updateAutoContext(hint: BgmContextHint) {
    const target = resolveAutoBgmTrackId(hint);
    this.autoTrackId = target;
    if (this.manualTrackId === null && target !== this.currentTrackId) {
      this.switchTrack(target);
    }
  }

  public cycleNextTrack() {
    const currentIdx = BGM_TRACKS.findIndex((t) => t.id === this.currentTrackId);
    const nextTrack = BGM_TRACKS[(currentIdx + 1) % BGM_TRACKS.length];
    this.manualTrackId = nextTrack.id;
    this.switchTrack(nextTrack.id);
  }

  public selectTrack(trackId: BgmTrackId | 'auto') {
    if (trackId === 'auto') {
      this.manualTrackId = null;
      this.switchTrack(this.autoTrackId);
    } else {
      this.manualTrackId = trackId;
      this.switchTrack(trackId);
    }
  }

  public resumeOnGesture() {
    if (!this.enabled) return;
    const busInfo = this.ensureBus();
    if (busInfo && busInfo.ctx.state === 'suspended') {
      busInfo.ctx.resume().catch(() => {});
    }
    if (this.timerId === null) {
      this.startLoop();
    }
  }

  private switchTrack(nextId: BgmTrackId) {
    this.currentTrackId = nextId;
    this.stepIndex = 0;
    const busInfo = this.ensureBus();
    if (busInfo && this.enabled) {
      const { ctx, dry } = busInfo;
      // Soft cross-dip between themes
      dry.gain.cancelScheduledValues(ctx.currentTime);
      dry.gain.setValueAtTime(0.06, ctx.currentTime);
      dry.gain.setTargetAtTime(0.24, ctx.currentTime + 0.06, 0.28);
      this.nextStepTime = ctx.currentTime + 0.08;
    }
    this.notify();
  }

  private startLoop() {
    if (typeof window === 'undefined' || this.timerId !== null) return;
    const busInfo = this.ensureBus();
    if (busInfo) {
      this.nextStepTime = Math.max(this.nextStepTime, busInfo.ctx.currentTime + 0.05);
    }
    this.timerId = window.setInterval(() => {
      this.scheduleAhead();
    }, 70);
  }

  private stopLoop() {
    if (typeof window !== 'undefined' && this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  private scheduleAhead() {
    if (!this.enabled) return;
    if (typeof document !== 'undefined' && document.hidden) return;
    const busInfo = this.ensureBus();
    if (!busInfo) return;
    const { ctx, dry, wet } = busInfo;
    if (ctx.state === 'suspended') return;

    const track = getBgmTrackMeta(this.currentTrackId);
    const stepDur = 60 / track.bpm / 2; // eighth-note duration in seconds

    if (this.nextStepTime < ctx.currentTime - 0.3) {
      this.nextStepTime = ctx.currentTime + 0.04;
    }

    while (this.nextStepTime < ctx.currentTime + 0.2) {
      this.playStep(ctx, dry, wet, track, this.stepIndex, this.nextStepTime, stepDur);
      this.stepIndex = (this.stepIndex + 1) % track.melody.length;
      this.nextStepTime += stepDur;
    }
  }

  private playStep(
    ctx: AudioContext,
    dry: AudioNode,
    wet: AudioNode,
    track: BgmTrackMeta,
    step: number,
    time: number,
    stepDur: number
  ) {
    const melodyMidi = track.melody[step];
    const harpMidi = track.harp[step];
    const bassMidi = track.bass[step];
    const drumHit = track.rhythm[step];

    if (melodyMidi > 0) {
      const freq = midiToFreq(melodyMidi);
      // Look ahead for sustained length if followed by rests
      let holdSteps = 1;
      for (let i = 1; i <= 3; i++) {
        if (track.melody[(step + i) % track.melody.length] === 0) holdSteps += 1;
        else break;
      }
      const dur = Math.min(stepDur * holdSteps * 0.92, 1.35);

      if (track.leadStyle === 'flute') {
        this.playFluteNote(ctx, dry, wet, freq, time, dur, 0.14);
      } else if (track.leadStyle === 'bell') {
        this.playBellNote(ctx, dry, wet, freq, time, dur * 1.2, 0.12);
      } else if (track.leadStyle === 'dark_erhu') {
        this.playDarkErhuNote(ctx, dry, wet, freq, time, dur * 1.18, 0.125);
      } else {
        this.playPluckNote(ctx, dry, wet, freq, time, dur * 1.15, 0.15);
      }
    }

    if (harpMidi > 0) {
      this.playPluckNote(
        ctx,
        dry,
        wet,
        midiToFreq(harpMidi),
        time,
        stepDur * 1.55,
        track.darkDrone ? 0.068 : 0.085
      );
    }

    if (bassMidi > 0) {
      if (track.darkDrone) {
        this.playDarkDroneNote(ctx, dry, wet, midiToFreq(bassMidi), time, stepDur * 4.2, 0.15);
      } else {
        this.playBassNote(ctx, dry, midiToFreq(bassMidi), time, stepDur * 3.4, 0.14);
      }
    }

    if (drumHit > 0 && track.drumStyle !== 'none') {
      if (track.drumStyle === 'woodblock') {
        this.playWoodblock(ctx, dry, time, drumHit === 2 ? 0.075 : 0.042, drumHit === 2 ? 840 : 690);
      } else if (track.drumStyle === 'taiko') {
        this.playTaiko(ctx, dry, time, drumHit === 2 ? 0.19 : 0.11);
      }
    }
  }

  private playFluteNote(
    ctx: AudioContext,
    dry: AudioNode,
    wet: AudioNode,
    freq: number,
    start: number,
    dur: number,
    vol: number
  ) {
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, start);

    // Subtle Chinese dizi vibrato
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.setValueAtTime(5.1, start);
    lfoGain.gain.setValueAtTime(Math.min(4.2, freq * 0.008), start);
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);

    const overtone = ctx.createOscillator();
    overtone.type = 'triangle';
    overtone.frequency.setValueAtTime(freq * 2, start);
    const overGain = ctx.createGain();
    overGain.gain.setValueAtTime(0.08, start);

    const gain = ctx.createGain();
    const attack = Math.min(0.065, dur * 0.22);
    gain.gain.setValueAtTime(0.0005, start);
    gain.gain.linearRampToValueAtTime(vol, start + attack);
    gain.gain.setValueAtTime(vol * 0.88, start + Math.max(attack, dur * 0.65));
    gain.gain.exponentialRampToValueAtTime(0.0005, start + dur);

    osc.connect(gain);
    overtone.connect(overGain);
    overGain.connect(gain);
    gain.connect(dry);
    gain.connect(wet);

    osc.start(start);
    overtone.start(start);
    lfo.start(start);
    osc.stop(start + dur + 0.03);
    overtone.stop(start + dur + 0.03);
    lfo.stop(start + dur + 0.03);
  }

  private playPluckNote(
    ctx: AudioContext,
    dry: AudioNode,
    wet: AudioNode,
    freq: number,
    start: number,
    dur: number,
    vol: number
  ) {
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, start);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.min(3400, freq * 5), start);
    filter.frequency.exponentialRampToValueAtTime(Math.max(240, freq * 1.4), start + dur);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0008, start);
    gain.gain.linearRampToValueAtTime(vol, start + 0.009);
    gain.gain.exponentialRampToValueAtTime(0.0005, start + dur);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(dry);
    gain.connect(wet);

    osc.start(start);
    osc.stop(start + dur + 0.03);
  }

  private playBellNote(
    ctx: AudioContext,
    dry: AudioNode,
    wet: AudioNode,
    freq: number,
    start: number,
    dur: number,
    vol: number
  ) {
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    osc1.type = 'sine';
    osc2.type = 'sine';
    osc1.frequency.setValueAtTime(freq, start);
    osc2.frequency.setValueAtTime(freq * 2.0, start);

    const gain1 = ctx.createGain();
    gain1.gain.setValueAtTime(0.0008, start);
    gain1.gain.linearRampToValueAtTime(vol, start + 0.012);
    gain1.gain.exponentialRampToValueAtTime(0.0005, start + dur);

    const gain2 = ctx.createGain();
    gain2.gain.setValueAtTime(0.0005, start);
    gain2.gain.linearRampToValueAtTime(vol * 0.35, start + 0.01);
    gain2.gain.exponentialRampToValueAtTime(0.0005, start + dur * 0.55);

    osc1.connect(gain1);
    osc2.connect(gain2);
    gain1.connect(dry);
    gain1.connect(wet);
    gain2.connect(dry);

    osc1.start(start);
    osc2.start(start);
    osc1.stop(start + dur + 0.03);
    osc2.stop(start + dur * 0.6 + 0.03);
  }

  private playBassNote(
    ctx: AudioContext,
    dry: AudioNode,
    freq: number,
    start: number,
    dur: number,
    vol: number
  ) {
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, start);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0008, start);
    gain.gain.linearRampToValueAtTime(vol, start + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0005, start + dur);

    osc.connect(gain);
    gain.connect(dry);
    osc.start(start);
    osc.stop(start + dur + 0.03);
  }

  private playDarkErhuNote(
    ctx: AudioContext,
    dry: AudioNode,
    wet: AudioNode,
    freq: number,
    start: number,
    dur: number,
    vol: number
  ) {
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    osc1.type = 'sawtooth';
    osc2.type = 'triangle';
    osc1.frequency.setValueAtTime(freq, start);
    osc2.frequency.setValueAtTime(freq * 1.0045, start);

    // Slow, haunting bowed vibrato
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.setValueAtTime(4.2, start);
    lfoGain.gain.setValueAtTime(Math.min(5.5, freq * 0.013), start);
    lfo.connect(lfoGain);
    lfoGain.connect(osc1.frequency);
    lfoGain.connect(osc2.frequency);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.setValueAtTime(2.6, start);
    filter.frequency.setValueAtTime(Math.min(1250, freq * 2.8), start);
    filter.frequency.exponentialRampToValueAtTime(Math.max(260, freq * 1.3), start + dur);

    const gain = ctx.createGain();
    const attack = Math.min(0.11, dur * 0.28);
    gain.gain.setValueAtTime(0.0005, start);
    gain.gain.linearRampToValueAtTime(vol, start + attack);
    gain.gain.setValueAtTime(vol * 0.82, start + Math.max(attack, dur * 0.68));
    gain.gain.exponentialRampToValueAtTime(0.0005, start + dur);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(dry);
    gain.connect(wet);

    osc1.start(start);
    osc2.start(start);
    lfo.start(start);
    osc1.stop(start + dur + 0.04);
    osc2.stop(start + dur + 0.04);
    lfo.stop(start + dur + 0.04);
  }

  private playDarkDroneNote(
    ctx: AudioContext,
    dry: AudioNode,
    wet: AudioNode,
    freq: number,
    start: number,
    dur: number,
    vol: number
  ) {
    const sub = ctx.createOscillator();
    const fifth = ctx.createOscillator();
    sub.type = 'sawtooth';
    fifth.type = 'sine';
    sub.frequency.setValueAtTime(freq, start);
    fifth.frequency.setValueAtTime(freq * 1.498, start);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.max(160, freq * 2.4), start);
    filter.frequency.exponentialRampToValueAtTime(Math.max(110, freq * 1.4), start + dur);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0008, start);
    gain.gain.linearRampToValueAtTime(vol, start + 0.14);
    gain.gain.exponentialRampToValueAtTime(0.0005, start + dur);

    sub.connect(filter);
    fifth.connect(filter);
    filter.connect(gain);
    gain.connect(dry);
    gain.connect(wet);

    sub.start(start);
    fifth.start(start);
    sub.stop(start + dur + 0.05);
    fifth.stop(start + dur + 0.05);
  }

  private playWoodblock(
    ctx: AudioContext,
    dry: AudioNode,
    start: number,
    vol: number,
    pitch: number
  ) {
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(pitch, start);
    osc.frequency.exponentialRampToValueAtTime(pitch * 0.72, start + 0.04);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, start);
    gain.gain.linearRampToValueAtTime(vol, start + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0005, start + 0.055);

    osc.connect(gain);
    gain.connect(dry);
    osc.start(start);
    osc.stop(start + 0.07);
  }

  private playTaiko(ctx: AudioContext, dry: AudioNode, start: number, vol: number) {
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(112, start);
    osc.frequency.exponentialRampToValueAtTime(44, start + 0.24);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, start);
    gain.gain.linearRampToValueAtTime(vol, start + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0005, start + 0.28);

    osc.connect(gain);
    gain.connect(dry);
    osc.start(start);
    osc.stop(start + 0.3);
  }
}

export const xianxiaBgmEngine = new XianxiaBgmEngine();
