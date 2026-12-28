import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatStrictSpeakerAccountContext,
  validateUtteranceAgainstAccountAndGame,
  type GroundableAccountSnapshot,
} from './botAccountGrounding';

function makeMortalAccount(): GroundableAccountSnapshot {
  return {
    characterName: 'อาเป่า',
    cultivationUnlocked: false,
    cultivationPath: 'orthodox',
    realmIndex: 0,
    realmName: 'ชาวบ้านธรรมดา',
    officialRank: 0,
    titleId: 'title_wanderer',
    title: 'ผู้ฝึกตนพเนจร',
    unlockedTitleIds: ['title_wanderer'],
    equippedWeaponId: null,
    inventory: [{ itemId: 'qi_pill', quantity: 1 }],
    techniques: [],
    silver: 45,
    spiritStones: 0,
    fame: 10,
    health: 100,
    maxHealth: 100,
    qi: 0,
    locationId: 'village',
    originId: 'village_youth',
    visualAge: 18,
  };
}

function makeCultivatorAccount(): GroundableAccountSnapshot {
  return {
    characterName: 'หลินชิง',
    cultivationUnlocked: true,
    cultivationPath: 'orthodox',
    realmIndex: 4, // สร้างฐานปราณ
    realmName: 'สร้างฐานปราณ ขั้นกลาง',
    officialRank: 0,
    titleId: 'title_wanderer',
    title: 'ผู้ฝึกตนพเนจร',
    unlockedTitleIds: ['title_wanderer'],
    equippedWeaponId: 'iron_sword',
    inventory: [
      { itemId: 'iron_sword', quantity: 1 },
      { itemId: 'pill_qi_gathering', quantity: 3 },
    ],
    techniques: [{ id: 'crescent_sword', level: 3 }],
    silver: 620,
    spiritStones: 28,
    fame: 85,
    health: 180,
    maxHealth: 180,
    qi: 380,
    locationId: 'moon_sect',
    originId: 'village_youth',
    visualAge: 34,
  };
}

test('formatStrictSpeakerAccountContext exposes exact real inventory, techniques, and currency', () => {
  const ctx = formatStrictSpeakerAccountContext(makeCultivatorAccount(), 0);
  assert.ok(ctx.includes('หลินชิง'));
  assert.ok(ctx.includes('สร้างฐานปราณ'));
  assert.ok(ctx.includes('620'));
  assert.ok(ctx.includes('28'));
});

test('validateUtteranceAgainstAccountAndGame blocks non-existent game features (gacha, pvp, raid, vip)', () => {
  const acc = makeCultivatorAccount();
  assert.equal(validateUtteranceAgainstAccountAndGame('เมื่อกี้กดสุ่มกาชาได้ของทองเลย', acc).valid, false);
  assert.equal(validateUtteranceAgainstAccountAndGame('คืนนี้มีกิลด์วอร์กับลงดันเจี้ยนบอสโลกไหม', acc).valid, false);
  assert.equal(validateUtteranceAgainstAccountAndGame('เติมเงินซื้อบัตร VIP แล้วเก่งขึ้นเยอะ', acc).valid, false);
});

test('validateUtteranceAgainstAccountAndGame blocks mortals claiming cultivation or breakthroughs', () => {
  const mortal = makeMortalAccount();
  const res = validateUtteranceAgainstAccountAndGame('วันนี้เราเพิ่งทะลวงขั้นสร้างฐานปราณสำเร็จแล้ว', mortal);
  assert.equal(res.valid, false);

  const okRes = validateUtteranceAgainstAccountAndGame('วันนี้รับจ้างช่วยงานแถวหมู่บ้านชิงซานได้เงินมานิดหน่อย', mortal);
  assert.equal(okRes.valid, true);
});

test('validateUtteranceAgainstAccountAndGame blocks claiming unowned realms, items, or demonic path', () => {
  const cult = makeCultivatorAccount();
  // Claiming Nirvana/Step-up realm when only Foundation
  assert.equal(
    validateUtteranceAgainstAccountAndGame('เราอยู่ขั้นนิพพานแล้ว กำลังจะเหาะขึ้นสวรรค์', cult).valid,
    false
  );
  // Non-demonic bot claiming demonic path
  assert.equal(
    validateUtteranceAgainstAccountAndGame('ตัวนี้กำลังเดินสายมารเข้าวิถีมารอยู่', cult).valid,
    false
  );
  // Mentioning unowned item in inventory is blocked
  assert.equal(
    validateUtteranceAgainstAccountAndGame('เพิ่งได้โอสถหยกสมานแผลติดตัวไว้ในกระเป๋าเลย', cult).valid,
    false
  );
  // Mentioning own actual location & owned pill passes
  assert.equal(
    validateUtteranceAgainstAccountAndGame('ตอนนี้เก็บตัวอยู่สำนักกระบี่จันทรา พกโอสถรวมปราณติดตัวไว้เผื่อทะลวงขั้น', cult).valid,
    true
  );
  // Asking a question about another realm is allowed
  assert.equal(
    validateUtteranceAgainstAccountAndGame('มีใครไปถึงหลอมแก่นปราณแล้วบ้าง ยากไหมครับ', cult).valid,
    true
  );
});

test('validateUtteranceAgainstAccountAndGame blocks commoners & low-rank clerks from claiming imperial palace or petitions', () => {
  // Exact real-world regression: Rank 9 County Clerk (เสมียนศาลมณฑล) claiming to clear imperial petitions in the palace
  const rank9Clerk: GroundableAccountSnapshot = {
    ...makeMortalAccount(),
    characterName: 'ข้าวเหนียวหมูปิ้ง',
    officialRank: 9,
    locationId: 'village',
    isRoyal: false,
  };
  const clerkPetitionRes = validateUtteranceAgainstAccountAndGame(
    'ส่วนผมนั่งเคลียร์ฎีกาอยู่ในวังยาวไป ยังไม่ได้แตะเซียนเลย',
    rank9Clerk
  );
  assert.equal(clerkPetitionRes.valid, false);
  assert.ok(clerkPetitionRes.reason?.startsWith('non_high_court_claimed_imperial_petitions'));

  // Low-rank clerk talking about local clerk work outside palace IS allowed
  const clerkLocalRes = validateUtteranceAgainstAccountAndGame(
    'วันนี้ผมนั่งทำเอกสารที่ศาลมณฑลจนมึนเลย ยังไม่ได้แตะสายเซียนเลย',
    rank9Clerk
  );
  assert.equal(clerkLocalRes.valid, true);

  // Commoner claiming to stroll inside the imperial palace or doing official magistrate work is blocked
  const commoner = makeMortalAccount();
  assert.equal(
    validateUtteranceAgainstAccountAndGame('โห ไวจัดท่าน ผมยังเดินเที่ยวพระราชวังอยู่เลย', commoner).valid,
    false
  );
  assert.equal(
    validateUtteranceAgainstAccountAndGame('ตัวนี้ผมรับราชการอยู่ ตัดสินคดีรับเบี้ยหวัดเพลินดี', commoner).valid,
    false
  );

  // Genuine High Court Official (Rank 2) or Royal CAN talk about imperial petitions in the palace
  const highOfficial: GroundableAccountSnapshot = {
    ...makeMortalAccount(),
    characterName: 'เสนาบดีจาง',
    officialRank: 2,
    locationId: 'imperial_palace',
    isRoyal: false,
  };
  assert.equal(
    validateUtteranceAgainstAccountAndGame('วันนี้เคลียร์ฎีกาในท้องพระโรงยาวเลย เหนื่อยจัด', highOfficial).valid,
    true
  );
  // But Rank 2 official STILL cannot claim to be Emperor
  assert.equal(
    validateUtteranceAgainstAccountAndGame('ผมเพิ่งขึ้นครองราชย์แล้ว เป็นจักรพรรดิสบายมาก', highOfficial).valid,
    false
  );

  // Genuine Royal can talk about palace/petitions
  const royal: GroundableAccountSnapshot = {
    ...makeMortalAccount(),
    characterName: 'องค์ชายหลง',
    officialRank: 0,
    isRoyal: true,
    royalRole: 'prince',
    locationId: 'imperial_palace',
  };
  assert.equal(
    validateUtteranceAgainstAccountAndGame('วันนี้นั่งตรวจฎีกาอยู่ในวังทั้งวันเลย', royal).valid,
    true
  );

  // Prompt context explicitly forbids low-rank clerks from palace/petition claims
  const clerkPrompt = formatStrictSpeakerAccountContext(rank9Clerk, 0);
  assert.ok(clerkPrompt.includes('ห้ามอ้างว่าอยู่ในพระราชวัง'));
});
