// Deterministic outfit scoring for the 3D closet. No randomness, no hidden state.
import { CATALOG, MAKEUP, resolveMakeup, makeupPseudoItem } from './wardrobe3d.js';

const SLOT_WEIGHT = { dress: 2.7, hair: 1, top: 1.5, bottom: 1.2, shoes: 1, accessory: 0.8, bg: 0.8, makeup: 0.8 };
const WARDROBE_KEYS = ['hair', 'top', 'bottom', 'shoes', 'accessory', 'bg'];
const SUGGEST_KEYS = ['dress', ...WARDROBE_KEYS];
const clamp = (n, min, max) => Math.max(min, Math.min(max, n));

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
  if (hasDress) {
    add(CATALOG.dress[selection.dress], SLOT_WEIGHT.dress, true, 2);
  }
  for (const key of WARDROBE_KEYS) {
    if (hasDress && (key === 'top' || key === 'bottom')) continue;
    add(CATALOG[key][selection[key]], SLOT_WEIGHT[key], true, 1);
  }
  const mk = makeupPseudoItem(resolveMakeup(makeup));
  add({ tags: mk.tags, colorKey: mk.colorKey }, SLOT_WEIGHT.makeup, false, 1);

  const themeScore = weight ? (theme / weight) * 100 : 0;
  const colorScore = weight ? (color / weight) * 100 : 0;
  const completeness = (valid / (WARDROBE_KEYS.length + 1)) * 100;
  const maxSet = Math.max(0, ...Object.values(collections));
  const setBonus = maxSet >= 6 ? 12 : maxSet >= 4 ? 8 : maxSet >= 3 ? 4 : 0;
  const penalty = forbiddenHits * 8;
  const total = clamp(Math.round(themeScore * 0.52 + colorScore * 0.25 + completeness * 0.15 + setBonus - penalty), 0, 100);
  const stars = total >= 90 ? 5 : total >= 80 ? 4 : total >= 70 ? 3 : total >= 55 ? 2 : 1;

  return {
    total, stars, passed: total >= challenge.target,
    breakdown: {
      theme: Math.round(themeScore), color: Math.round(colorScore),
      completeness: Math.round(completeness), setBonus, penalty: -penalty,
    },
    matchedTags: [...matchedTags], hiddenTag: challenge.hiddenTag, forbiddenHits,
  };
}

export function suggestItems(challenge) {
  const required = [...challenge.visibleTags, challenge.hiddenTag];
  const suggestion = {};
  for (const key of SUGGEST_KEYS) {
    let best = null, bestScore = -1;
    for (const [id, item] of Object.entries(CATALOG[key] || {})) {
      const tagHits = item.tags.filter((t) => required.includes(t)).length;
      const colorHit = challenge.palette.includes(item.colorKey) ? 1 : 0;
      const forbidden = item.tags.some((t) => challenge.forbidden.includes(t)) ? -2 : 0;
      const score = tagHits * 2 + colorHit + forbidden;
      if (score > bestScore) { bestScore = score; best = id; }
    }
    suggestion[key] = best;
  }
  return suggestion;
}

export function suggestLipstick(challenge) {
  for (const opt of MAKEUP['唇色'].options) if (challenge.palette.includes(opt.colorKey)) return opt.id;
  return null;
}