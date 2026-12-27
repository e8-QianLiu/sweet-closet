// Deterministic outfit scoring for the 3D closet. Supports multi-category accessories and seasonal bonus.
import { CATALOG, MAKEUP, ACCESSORY_CATEGORIES, resolveMakeup, makeupPseudoItem, accessoryCategoryOf } from './wardrobe3d.js';

const SLOT_WEIGHT = { dress: 2.7, hair: 1, top: 1.5, bottom: 1.2, shoes: 1, accessory: 0.8, bg: 0.8, makeup: 0.8 };
const WARDROBE_KEYS = ['hair', 'top', 'bottom', 'shoes', 'bg'];
const SUGGEST_KEYS = ['dress', ...WARDROBE_KEYS];
const clamp = (n, min, max) => Math.max(min, Math.min(max, n));

function activeAccessoryIds(selection) {
  if (selection.accessories && typeof selection.accessories === 'object') {
    const out = [];
    for (const cat of ACCESSORY_CATEGORIES) {
      const id = selection.accessories[cat.key];
      if (id && id !== 'none' && CATALOG.accessory[id]) out.push(id);
    }
    return out;
  }
  if (selection.accessory && selection.accessory !== 'none' && CATALOG.accessory[selection.accessory]) {
    return [selection.accessory];
  }
  return [];
}

export function scoreOutfit(selection, makeup, challenge) {
  const required = [...challenge.visibleTags, challenge.hiddenTag];
  let theme = 0, color = 0, weight = 0, valid = 0, forbiddenHits = 0;
  const collections = {};
  const matchedTags = new Set();

  const add = (item, w, keepCollection, countSlot = 1) => {
    if (!item) return;
    weight += w; valid += countSlot;
    const hits = item.tags.filter((t) => required.includes(t));
    hits.forEach((t) => matchedTags.add(t));
    theme += (hits.length / required.length) * w;
    color += (challenge.palette.includes(item.colorKey) ? 1 : 0) * w;
    if (item.tags.some((t) => challenge.forbidden.includes(t))) forbiddenHits++;
    if (keepCollection && item.collection) collections[item.collection] = (collections[item.collection] || 0) + countSlot;
  };

  const hasDress = !!(selection.dress && CATALOG.dress && CATALOG.dress[selection.dress]);
  let seasonBonus = 0;
  if (hasDress) {
    const d = CATALOG.dress[selection.dress];
    add(d, SLOT_WEIGHT.dress, true, 2);
    if (challenge.season && d.seasons && d.seasons.includes(challenge.season)) seasonBonus = 4;
  } else if (challenge.season) {
    const t = CATALOG.top[selection.top];
    const b = CATALOG.bottom[selection.bottom];
    if (t && t.seasons && t.seasons.includes(challenge.season)) seasonBonus += 2;
    if (b && b.seasons && b.seasons.includes(challenge.season)) seasonBonus += 2;
  }

  for (const key of WARDROBE_KEYS) {
    if (hasDress && (key === 'top' || key === 'bottom')) continue;
    add(CATALOG[key][selection[key]], SLOT_WEIGHT[key], true, 1);
  }

  // Score all equipped accessory categories together (rewarding coordinated layering!)
  const accIds = activeAccessoryIds(selection);
  if (accIds.length > 0) {
    const totalAccW = Math.min(1.55, SLOT_WEIGHT.accessory + (accIds.length - 1) * 0.25);
    const eachW = totalAccW / accIds.length;
    const eachSlot = 1 / accIds.length;
    for (const id of accIds) {
      add(CATALOG.accessory[id], eachW, true, eachSlot);
    }
  }

  const mk = makeupPseudoItem(resolveMakeup(makeup));
  add({ tags: mk.tags, colorKey: mk.colorKey }, SLOT_WEIGHT.makeup, false, 1);

  const themeScore = weight ? (theme / weight) * 100 : 0;
  const colorScore = weight ? (color / weight) * 100 : 0;
  const completeness = (valid / (WARDROBE_KEYS.length + 2)) * 100;
  const maxSet = Math.max(0, ...Object.values(collections));
  const rawSetBonus = maxSet >= 6 ? 12 : maxSet >= 4 ? 8 : maxSet >= 3 ? 4 : 0;
  const setBonus = Math.min(16, rawSetBonus + seasonBonus);
  const penalty = forbiddenHits * 8;
  const total = clamp(Math.round(themeScore * 0.52 + colorScore * 0.25 + completeness * 0.15 + setBonus - penalty), 0, 100);
  const stars = total >= 90 ? 5 : total >= 80 ? 4 : total >= 70 ? 3 : total >= 55 ? 2 : 1;

  return {
    total, stars, passed: total >= challenge.target,
    breakdown: {
      theme: Math.round(themeScore), color: Math.round(colorScore),
      completeness: Math.round(completeness), setBonus, seasonBonus, penalty: -penalty,
    },
    matchedTags: [...matchedTags], hiddenTag: challenge.hiddenTag, forbiddenHits,
  };
}

export function suggestItems(challenge, isUnlockedFn = () => true) {
  const required = [...challenge.visibleTags, challenge.hiddenTag];
  const scoreItem = (item) => {
    const tagHits = item.tags.filter((t) => required.includes(t)).length;
    const colorHit = challenge.palette.includes(item.colorKey) ? 1 : 0;
    const seasonHit = challenge.season && item.seasons && item.seasons.includes(challenge.season) ? 1 : 0;
    const forbidden = item.tags.some((t) => challenge.forbidden.includes(t)) ? -2 : 0;
    return tagHits * 2 + colorHit + seasonHit + forbidden;
  };
  const suggestion = {};
  for (const key of SUGGEST_KEYS) {
    let best = null, bestScore = -99;
    for (const [id, item] of Object.entries(CATALOG[key] || {})) {
      if (!isUnlockedFn(key, id)) continue;
      const sc = scoreItem(item);
      if (sc > bestScore) { bestScore = sc; best = id; }
    }
    suggestion[key] = best;
  }
  // Best accessory per category
  const accessories = {};
  for (const cat of ACCESSORY_CATEGORIES) {
    let best = null, bestScore = -99;
    for (const [id, item] of Object.entries(CATALOG.accessory || {})) {
      if (accessoryCategoryOf(id) !== cat.key) continue;
      if (!isUnlockedFn('accessory', id)) continue;
      const sc = scoreItem(item);
      if (sc > bestScore) { bestScore = sc; best = id; }
    }
    accessories[cat.key] = best;
  }
  suggestion.accessories = accessories;
  suggestion.accessory = accessories.head || accessories.ear || accessories.neck || accessories.face || null;
  return suggestion;
}

export function suggestLipstick(challenge) {
  for (const opt of MAKEUP['唇色'].options) if (challenge.palette.includes(opt.colorKey)) return opt.id;
  return null;
}