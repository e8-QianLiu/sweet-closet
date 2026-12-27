// 星钻盲盒机 & 精品直兑店 —— 100% 未拥有优先不重复机制
export const INITIAL_DIAMONDS = 120;
export const DRAW_COST = 50;
export const PASS_FIRST_REWARD = 40;
export const PASS_REPEAT_REWARD = 15;

export const GACHA_POOL = [
  { slot: 'bottom',    id: 'starryskirt',  rarity: 'SR',  price: 90,  weight: 1.0 },
  { slot: 'shoes',     id: 'crystalheel',  rarity: 'SR',  price: 90,  weight: 1.0 },
  { slot: 'accessory', id: 'goldmoon_ear', rarity: 'SR',  price: 90,  weight: 1.0 },
  { slot: 'accessory', id: 'velvetbag',    rarity: 'SR',  price: 90,  weight: 1.0 },
  { slot: 'accessory', id: 'crystal_neck', rarity: 'SSR', price: 120, weight: 0.65 },
  { slot: 'accessory', id: 'starhalo',     rarity: 'SSR', price: 120, weight: 0.65 },
];

export const itemKey = (slot, id) => `${slot}:${id}`;

const GACHA_MAP = new Map(GACHA_POOL.map((g) => [itemKey(g.slot, g.id), g]));

export function getGachaMeta(slot, id) {
  return GACHA_MAP.get(itemKey(slot, id)) || null;
}

export function isGachaItem(slot, id) {
  return GACHA_MAP.has(itemKey(slot, id));
}

export function isItemUnlocked(slot, id, unlockedGacha) {
  if (!isGachaItem(slot, id)) return true;
  if (!Array.isArray(unlockedGacha)) return false;
  return unlockedGacha.includes(itemKey(slot, id));
}

export function drawBlindBox(diamonds, unlockedGacha) {
  const owned = new Set(Array.isArray(unlockedGacha) ? unlockedGacha : []);
  const unowned = GACHA_POOL.filter((g) => !owned.has(itemKey(g.slot, g.id)));
  if (!unowned.length) {
    return { ok: false, error: 'all_owned', message: '已集齐全部高定限定单品啦！' };
  }
  if (diamonds < DRAW_COST) {
    return { ok: false, error: 'insufficient', message: `星钻不足（需要 ${DRAW_COST} 💎），快去挑战或每日打卡攒星钻吧！` };
  }
  const totalW = unowned.reduce((s, g) => s + g.weight, 0);
  let r = Math.random() * totalW;
  let picked = unowned[unowned.length - 1];
  for (const g of unowned) {
    r -= g.weight;
    if (r <= 0) { picked = g; break; }
  }
  const key = itemKey(picked.slot, picked.id);
  const nextUnlocked = [...owned, key];
  return {
    ok: true,
    item: picked,
    key,
    remaining: unowned.length - 1,
    nextDiamonds: diamonds - DRAW_COST,
    nextUnlocked,
  };
}

// 星钻用法一：精品店直兑（直接指定解锁任意心仪单品）
export function redeemDirect(slot, id, diamonds, unlockedGacha) {
  const meta = getGachaMeta(slot, id);
  if (!meta) return { ok: false, error: 'not_found', message: '该单品不在精品直兑列表' };
  const owned = new Set(Array.isArray(unlockedGacha) ? unlockedGacha : []);
  const key = itemKey(slot, id);
  if (owned.has(key)) return { ok: false, error: 'owned', message: '你已经拥有这件单品啦' };
  if (diamonds < meta.price) {
    return { ok: false, error: 'insufficient', message: `星钻不足（直兑需要 ${meta.price} 💎）` };
  }
  return {
    ok: true,
    item: meta,
    key,
    nextDiamonds: diamonds - meta.price,
    nextUnlocked: [...owned, key],
  };
}
