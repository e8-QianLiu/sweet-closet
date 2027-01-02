// 穿搭图鉴（10 套主题风尚套装）与成就徽章墙（12 项里程碑 + 可佩戴专属称号）
import { isItemUnlocked, GACHA_POOL } from './gacha.js';

export const SET_REWARD = 50;

export const STYLE_SETS = [
  {
    id: 'winter_snow', name: '冬日雪国套', season: 'winter', desc: '蓬松羽绒配毛绒耳罩，初雪街角最暖软的少女。',
    items: [
      { slot: 'top', id: 'downjacket' },
      { slot: 'bottom', id: 'tweedskirt' },
      { slot: 'shoes', id: 'snowboot' },
      { slot: 'accessory', id: 'earmuff' },
      { slot: 'accessory', id: 'knit_scarf' },
    ],
    hair: 'bun', bg: 'castle',
  },
  {
    id: 'autumn_preppy', name: '复古学院套', season: 'autumn', desc: '燕麦毛呢配格纹围巾，像秋日书店走出的知性学姐。',
    items: [
      { slot: 'top', id: 'woolcoat' },
      { slot: 'bottom', id: 'tweedskirt' },
      { slot: 'shoes', id: 'brownloaf' },
      { slot: 'accessory', id: 'plaid_scarf' },
      { slot: 'accessory', id: 'chainbag' },
    ],
    hair: 'bob', bg: 'garden',
  },
  {
    id: 'strawberry_tea', name: '草莓茶会套', season: 'spring', desc: '甜粉奶油洛丽塔与蝴蝶结流苏，满溢草莓奶油香气。',
    items: [
      { slot: 'dress', id: 'lolita' },
      { slot: 'shoes', id: 'lolita_shoe' },
      { slot: 'accessory', id: 'berry' },
      { slot: 'accessory', id: 'bow_ear' },
    ],
    hair: 'twin', bg: 'heart',
  },
  {
    id: 'celadon_hanfu', name: '青瓷雅韵套', season: 'spring', desc: '清冷青瓷云纱配步摇发簪，古韵悠然如入画境。',
    items: [
      { slot: 'dress', id: 'hanfu' },
      { slot: 'shoes', id: 'embroidered' },
      { slot: 'accessory', id: 'hairpin' },
      { slot: 'accessory', id: 'pearl_ear' },
    ],
    hair: 'hime', bg: 'moon',
  },
  {
    id: 'starlight_gala', name: '星河高定套', season: 'autumn', desc: '紫蓝渐变丝绸长裙遇上星冠发饰与海洋星钻，全场焦点。',
    items: [
      { slot: 'dress', id: 'silkgrad' },
      { slot: 'shoes', id: 'crystalheel' },
      { slot: 'accessory', id: 'starhalo' },
      { slot: 'accessory', id: 'crystal_neck' },
      { slot: 'accessory', id: 'goldmoon_ear' },
    ],
    hair: 'long', bg: 'star',
  },
  {
    id: 'night_rose', name: '暗夜蔷薇套', season: 'autumn', desc: '哥特蕾丝与酒红丝绒手包碰撞出神秘华贵的午夜玫瑰。',
    items: [
      { slot: 'dress', id: 'gothic' },
      { slot: 'shoes', id: 'boot' },
      { slot: 'accessory', id: 'laceberet' },
      { slot: 'accessory', id: 'choker' },
      { slot: 'accessory', id: 'velvetbag' },
    ],
    hair: 'hime', bg: 'castle',
  },
  {
    id: 'velvet_winter', name: '雪夜丝绒套', season: 'winter', desc: '深红毛边斗篷冬裙搭珍珠丝绒手包，节日仪式感满分。',
    items: [
      { slot: 'dress', id: 'wintercloak' },
      { slot: 'shoes', id: 'snowboot' },
      { slot: 'accessory', id: 'choker' },
      { slot: 'accessory', id: 'velvetbag' },
    ],
    hair: 'bun', bg: 'star',
  },
  {
    id: 'starry_dream', name: '星穹流光套', season: 'winter', desc: '酒红高领配星空渐变百褶纱裙，把整个银河穿在身上。',
    items: [
      { slot: 'top', id: 'turtleneck' },
      { slot: 'bottom', id: 'starryskirt' },
      { slot: 'shoes', id: 'crystalheel' },
      { slot: 'accessory', id: 'goldmoon_ear' },
      { slot: 'accessory', id: 'starhalo' },
    ],
    hair: 'wavy', bg: 'moon',
  },
  {
    id: 'miao_silver', name: '苗疆银蝶套', season: 'autumn', desc: '靛蓝绯红苗族盛装与银角凤冠相映，步履生风铃声清脆。',
    items: [
      { slot: 'dress', id: 'miao' },
      { slot: 'shoes', id: 'ethnicboot' },
      { slot: 'accessory', id: 'miao_crown' },
      { slot: 'accessory', id: 'miao_ear' },
    ],
    hair: 'hime', bg: 'moon',
  },
  {
    id: 'silkroad_dance', name: '西域霓裳套', season: 'summer', desc: '艾德莱斯丝绸舞裙配金绣小花帽，宛若丝路月色中的飞天舞者。',
    items: [
      { slot: 'dress', id: 'uyghur' },
      { slot: 'shoes', id: 'ethnicboot' },
      { slot: 'accessory', id: 'uyghur_cap' },
      { slot: 'accessory', id: 'miao_ear' },
    ],
    hair: 'wavy', bg: 'castle',
  },
];

export function setProgress(setDef, unlockedGacha) {
  const total = setDef.items.length;
  let owned = 0;
  for (const it of setDef.items) {
    if (isItemUnlocked(it.slot, it.id, unlockedGacha)) owned++;
  }
  return { owned, total, complete: owned >= total };
}

export const ACHIEVEMENTS = [
  {
    id: 'first_daily', title: '初次打卡', desc: '完成 1 次每日限定主题委托', icon: '📅',
    reward: 40, playerTitle: '晨光打卡官',
    progress: (c) => ({ cur: Math.min(1, (c.daily?.dates?.length || 0)), max: 1 }),
  },
  {
    id: 'daily_3', title: '闪耀坚持', desc: '累计完成 3 天每日限定打卡', icon: '🌟',
    reward: 60, playerTitle: '自律缪斯',
    progress: (c) => ({ cur: Math.min(3, (c.daily?.dates?.length || 0)), max: 3 }),
  },
  {
    id: 'first_draw', title: '盲盒奇遇', desc: '解锁第 1 件高定限定单品', icon: '🎁',
    reward: 30, playerTitle: '星钻赏味家',
    progress: (c) => ({ cur: Math.min(1, (c.unlockedGacha?.length || 0)), max: 1 }),
  },
  {
    id: 'gacha_half', title: '典藏初具', desc: '收集 3 件高定限定单品', icon: '💎',
    reward: 50, playerTitle: '轻奢藏家',
    progress: (c) => ({ cur: Math.min(3, (c.unlockedGacha?.length || 0)), max: 3 }),
  },
  {
    id: 'gacha_all', title: '臻品大满贯', desc: `集齐全部 ${GACHA_POOL.length} 件高定限定单品`, icon: '👑',
    reward: 80, playerTitle: '高定主理人',
    progress: (c) => ({ cur: Math.min(GACHA_POOL.length, (c.unlockedGacha?.length || 0)), max: GACHA_POOL.length }),
  },
  {
    id: 'multi_acc4', title: '细节控大师', desc: '同时叠戴全部 4 类配饰（头/耳/颈/眼镜包）', icon: '✨',
    reward: 35, playerTitle: '配饰魔法师',
    progress: (c) => ({ cur: c.everFourAcc ? 1 : 0, max: 1 }),
  },
  {
    id: 'score_90', title: '九十分惊艳', desc: '任意委托挑战得分达到 90 分以上', icon: '💯',
    reward: 40, playerTitle: '满分新星',
    progress: (c) => {
      const mx = Math.max(0, ...Object.values(c.bestScores || {}));
      return { cur: Math.min(90, mx), max: 90 };
    },
  },
  {
    id: 'four_seasons', title: '四季巡礼', desc: '春、夏、秋、冬委托各通关至少 1 关', icon: '🍂',
    reward: 60, playerTitle: '四季风尚官',
    progress: (c) => ({ cur: Math.min(4, (c.seasonsCleared?.length || 0)), max: 4 }),
  },
  {
    id: 'badges_5', title: '徽章收集者', desc: '在随机委托中赢得 5 枚挑战徽章', icon: '🏅',
    reward: 50, playerTitle: '甜心设计师',
    progress: (c) => ({ cur: Math.min(5, (c.badges?.length || 0)), max: 5 }),
  },
  {
    id: 'studio_snap', title: '杂志首拍', desc: '在自由模式写真馆冲印 1 张大片', icon: '📸',
    reward: 35, playerTitle: '封面缪斯',
    progress: (c) => ({ cur: Math.min(1, c.studioShots || 0), max: 1 }),
  },
  {
    id: 'studio_unlock', title: '暗房收藏家', desc: '使用星钻解锁 1 件写真馆限定素材', icon: '🎞️',
    reward: 30, playerTitle: '胶片诗人',
    progress: (c) => ({ cur: Math.min(1, c.studioUnlockedCount || 0), max: 1 }),
  },
  {
    id: 'outfits_20', title: '百变衣橱', desc: '累计尝试搭配 20 次', icon: '👗',
    reward: 30, playerTitle: '灵感织梦者',
    progress: (c) => ({ cur: Math.min(20, c.outfits || 0), max: 20 }),
  },
];

export function evalAchievement(ach, ctx) {
  const p = ach.progress(ctx);
  return { ...p, done: p.cur >= p.max };
}
