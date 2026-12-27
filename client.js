// Sweet Closet 3D — 高定主题搭配 + 每日打卡/星钻盲盒直兑 + 图鉴成就 + 自由模式写真馆
import { createDoll } from './src/doll.js';
import {
  CATALOG, SLOTS, DEFAULT_SELECTION, DEFAULT_MAKEUP, MAKEUP, MAKEUP_FAMILIES, COLOR_HEX, resolveMakeup, LAYER_IDS,
  LEFT_SLOTS, RIGHT_SLOTS, RAIL_STYLE, thumbFor,
  SEASONS, SEASON_BADGE, ACCESSORY_CATEGORIES, accessoryCategoryOf,
} from './src/wardrobe3d.js';
import { CHALLENGES, TAGS, shuffleOrder } from './src/challenges.js';
import { scoreOutfit, suggestItems, suggestLipstick } from './src/scoring.js';
import { GameAudio } from './src/audio.js';
import { DAILY_REWARD, todayKey, getDailyChallenge, isCheckedInToday, recordDailyWin } from './src/daily.js';
import {
  INITIAL_DIAMONDS, DRAW_COST, PASS_FIRST_REWARD, PASS_REPEAT_REWARD,
  GACHA_POOL, itemKey, isGachaItem, isItemUnlocked, drawBlindBox, redeemDirect,
} from './src/gacha.js';
import { SET_REWARD, STYLE_SETS, setProgress, ACHIEVEMENTS, evalAchievement } from './src/collection.js';
import {
  DEFAULT_STUDIO, STUDIO_FRAMINGS, STUDIO_FILTERS, STUDIO_FRAMES, STUDIO_STICKERS,
  studioKey, studioItemPrice, isStudioUnlocked,
} from './src/studio.js';

const $ = (s) => document.querySelector(s);
const el = {
  game: $('#game'), stage: $('#stage'), canvas: $('#scene'),
  closetTabs: $('#closetTabs'), closetItems: $('#closetItems'),
  vanityTabs: $('#vanityTabs'), vanityItems: $('#vanityItems'),
  submit: $('#submit'), hint: $('#hint'), nextRand: $('#nextRand'),
  random: $('#random'), studioBtn: $('#studioBtn'), reset: $('#reset'), save: $('#save'),
  dailyBtn: $('#dailyBtn'), gachaBtn: $('#gachaBtn'), diamondCount: $('#diamondCount'), collectionBtn: $('#collectionBtn'),
  mute: $('#mute'), theme: $('#theme'), card: $('#card'), start: $('#start'), startDaily: $('#startDaily'),
  cardStats: $('#cardStats'), hud: $('#hud'),
  toast: $('#toast'), sparkle: $('#sparkle'), counter: $('#counter'), titleBadge: $('#titleBadge'), fallback: $('#sceneFallback'),
  zoomBtn: $('#zoomBtn'), resetView: $('#resetView'),
  toggleDrawer: $('#toggleDrawer'), mobileTabs: $('#mobileTabs'),
  challengePanel: $('#challengePanel'), challengeToggle: $('#challengeToggle'),
  modeChallenge: $('#modeChallenge'), modeFree: $('#modeFree'),
  levelNo: $('#levelNo'), dailyBadge: $('#dailyBadge'), seasonChip: $('#seasonChip'), exitDaily: $('#exitDaily'),
  challengeTitle: $('#challengeTitle'), challengeStory: $('#challengeStory'),
  targetChip: $('#targetChip'), challengeTags: $('#challengeTags'), paletteRow: $('#paletteRow'), hintLine: $('#hintLine'),
  overlay: $('#resultOverlay'), stars: $('#resultStars'), resultTitle: $('#resultTitle'), resultScore: $('#resultScore'),
  resultReward: $('#resultReward'), breakdown: $('#resultBreakdown'), resultNote: $('#resultNote'),
  retry: $('#retry'), next: $('#next'), closeResult: $('#closeResult'),
  resultShotWrap: $('#resultShotWrap'), resultManifest: $('#resultManifest'), resultShotDom: $('#resultShotDom'),
  // Modals & Studio
  gachaOverlay: $('#gachaOverlay'), closeGacha: $('#closeGacha'), modalDiamonds: $('#modalDiamonds'), gachaBody: $('#gachaBody'),
  collectionOverlay: $('#collectionOverlay'), closeCollection: $('#closeCollection'), collDiamonds: $('#collDiamonds'), collectionBody: $('#collectionBody'),
  studioPanel: $('#studioPanel'), studioTabs: $('#studioTabs'), studioOptions: $('#studioOptions'),
  printPoster: $('#printPoster'), closeStudio: $('#closeStudio'),
  posterOverlay: $('#posterOverlay'), closePoster: $('#closePoster'), closePosterBtn: $('#closePosterBtn'),
  posterCanvasWrap: $('#posterCanvasWrap'), downloadPoster: $('#downloadPoster'),
};

const THEMES = {
  sweet: { accent: '#a06ad4', accent2: '#ff8fb0', ink: '#4a3556', icon: '🍬', name: '甜心' },
  mint:  { accent: '#48a98a', accent2: '#a8e6d0', ink: '#1f5a4a', icon: '🌿', name: '薄荷' },
  dusk:  { accent: '#6f63c9', accent2: '#b9a3ef', ink: '#3b3266', icon: '🌙', name: '暮光' },
  cream: { accent: '#cf8a44', accent2: '#f6d3a0', ink: '#6a4820', icon: '🍮', name: '奶油' },
};
const COLOR_NAME = { pink: '粉', blue: '蓝', purple: '紫', green: '绿', amber: '暖黄', white: '白', black: '黑', red: '红', gold: '金' };
const GLYPH = { dress: '👗', hair: '💇', top: '👚', bottom: '👖', shoes: '👟', accessory: '🎀', makeup: '💄', bg: '🖼️' };
const CONFIG = { sparkleCount: 18, toastMs: 1700 };
const STORE = 'om-sweet-closet-3d-v1';
const CLIENT_VERSION = 'doll-3-atelier';
const SEASON_SLOTS = new Set(['dress', 'top', 'bottom', 'shoes']);
const actionLog = [];

const emptyAcc = () => ({ head: null, ear: null, neck: null, face: null });
const cloneDefaultSelection = () => ({ ...DEFAULT_SELECTION, accessories: { ...DEFAULT_SELECTION.accessories } });
const syncLegacyAcc = (sel) => {
  const a = sel.accessories || {};
  sel.accessory = a.head || a.ear || a.neck || a.face || null;
};

let selection = cloneDefaultSelection();
let makeup = { ...DEFAULT_MAKEUP };
let makeupFamily = 'color';
let makeupGroup = '唇色';
let seasonFilter = 'all';
let accCat = 'head';
let closetSlot = 'dress';
let vanitySlot = 'accessory';
let activeSlot = 'dress';
let drawerCollapsed = false;
let challengeExpanded = false;
let theme = 'sweet';
let mode = 'challenge';
let challengeOrder = shuffleOrder(CHALLENGES.length);
let orderPos = 0;
let challengeIndex = challengeOrder[0];
let isDailyMode = false;
let unlocked = 1;
let badges = [];
let bestScores = {};
let outfits = 0;
let phase = 'loading';
let result = null;
let terminal = null;
let revealedHint = false;
let hintPick = null;
let doll = null;
let dollError = null;
let tick = 0, fps = 0, frames = 0, fpsT = performance.now();

// New Atelier progression state
let diamonds = INITIAL_DIAMONDS;
let unlockedGacha = [];
let unlockedStudio = [];
let daily = { dates: [], streak: 0, bestByDate: {} };
let claimedSets = [];
let claimedAchievements = [];
let activeTitle = '';
let everFourAcc = false;
let seasonsCleared = [];
let studioShots = 0;
let studio = { ...DEFAULT_STUDIO, stickers: [] };
let studioTab = 'framing';
let gachaTab = 'box';
let collectionTab = 'sets';
let lastDrawnReveal = null;

const audio = new GameAudio();

const challenge = () => (isDailyMode ? getDailyChallenge(todayKey()) : CHALLENGES[Math.min(challengeIndex, CHALLENGES.length - 1)]);
const unlockedCheck = (slot, id) => isItemUnlocked(slot, id, unlockedGacha);
const achContext = () => ({
  daily, unlockedGacha, everFourAcc, bestScores, seasonsCleared, badges,
  studioShots, studioUnlockedCount: unlockedStudio.length, outfits,
});
function studioMeta() {
  const parts = [];
  if (selection.dress && CATALOG.dress[selection.dress]) parts.push(CATALOG.dress[selection.dress].label);
  else if (CATALOG.top[selection.top]) parts.push(CATALOG.top[selection.top].label);
  return {
    title: parts[0] || (activeTitle || '甜心高定穿搭'),
    date: todayKey().replace(/-/g, '.'),
  };
}
function checkFourAcc() {
  const a = selection.accessories || {};
  if (a.head && a.ear && a.neck && a.face) everFourAcc = true;
}
function ensureDeck(forceShuffle = false) {
  const valid = Array.isArray(challengeOrder)
    && challengeOrder.length === CHALLENGES.length
    && challengeOrder.every((i) => Number.isInteger(i) && i >= 0 && i < CHALLENGES.length)
    && new Set(challengeOrder).size === CHALLENGES.length;
  if (forceShuffle || !valid) {
    challengeOrder = shuffleOrder(CHALLENGES.length, challengeIndex);
    orderPos = 0;
    challengeIndex = challengeOrder[0];
  } else {
    const pos = challengeOrder.indexOf(challengeIndex);
    orderPos = pos >= 0 ? pos : 0;
  }
}

// ---------- persistence ----------
function load() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORE) || '{}');
    if (Array.isArray(raw.unlockedGacha)) unlockedGacha = raw.unlockedGacha.filter((x) => typeof x === 'string');
    if (Array.isArray(raw.unlockedStudio)) unlockedStudio = raw.unlockedStudio.filter((x) => typeof x === 'string');
    if (Number.isFinite(raw.diamonds)) diamonds = Math.max(0, Math.floor(raw.diamonds));
    if (raw.daily && typeof raw.daily === 'object') {
      daily = {
        dates: Array.isArray(raw.daily.dates) ? raw.daily.dates.filter((d) => typeof d === 'string') : [],
        streak: Number.isFinite(raw.daily.streak) ? raw.daily.streak : 0,
        bestByDate: raw.daily.bestByDate && typeof raw.daily.bestByDate === 'object' ? raw.daily.bestByDate : {},
      };
    }
    if (Array.isArray(raw.claimedSets)) claimedSets = raw.claimedSets.filter((x) => typeof x === 'string');
    if (Array.isArray(raw.claimedAchievements)) claimedAchievements = raw.claimedAchievements.filter((x) => typeof x === 'string');
    if (typeof raw.activeTitle === 'string') activeTitle = raw.activeTitle;
    if (raw.everFourAcc) everFourAcc = true;
    if (Array.isArray(raw.seasonsCleared)) seasonsCleared = [...new Set(raw.seasonsCleared.filter((s) => typeof s === 'string'))];
    if (Number.isFinite(raw.studioShots)) studioShots = raw.studioShots;

    if (raw.selection) {
      for (const k of Object.keys(CATALOG)) {
        if (k === 'dress') {
          if (raw.selection.dress === null) selection.dress = null;
          else if (raw.selection.dress && CATALOG.dress[raw.selection.dress] && unlockedCheck('dress', raw.selection.dress)) selection.dress = raw.selection.dress;
        } else if (k === 'accessory') {
          continue;
        } else if (raw.selection[k] && CATALOG[k][raw.selection[k]] && unlockedCheck(k, raw.selection[k])) {
          selection[k] = raw.selection[k];
        }
      }
      const acc = emptyAcc();
      if (raw.selection.accessories && typeof raw.selection.accessories === 'object') {
        for (const cat of ACCESSORY_CATEGORIES) {
          const val = raw.selection.accessories[cat.key];
          if (val === null) acc[cat.key] = null;
          else if (val && CATALOG.accessory[val] && accessoryCategoryOf(val) === cat.key && unlockedCheck('accessory', val)) acc[cat.key] = val;
        }
      } else if (raw.selection.accessory && CATALOG.accessory[raw.selection.accessory] && unlockedCheck('accessory', raw.selection.accessory)) {
        acc[accessoryCategoryOf(raw.selection.accessory)] = raw.selection.accessory;
      } else {
        acc.head = DEFAULT_SELECTION.accessories.head;
      }
      selection.accessories = acc;
      syncLegacyAcc(selection);
    }
    if (raw.makeup) for (const g of Object.keys(MAKEUP)) {
      const def = MAKEUP[g];
      if (raw.makeup[g] && def.options.some((o) => o.id === raw.makeup[g])) makeup[g] = raw.makeup[g];
    }
    if (raw.theme && THEMES[raw.theme]) theme = raw.theme;
    if (raw.mode === 'free' || raw.mode === 'challenge') mode = raw.mode;
    if (Array.isArray(raw.challengeOrder) && raw.challengeOrder.length === CHALLENGES.length) challengeOrder = raw.challengeOrder.slice();
    if (Number.isInteger(raw.challengeIndex)) challengeIndex = Math.max(0, Math.min(CHALLENGES.length - 1, raw.challengeIndex));
    if (Number.isInteger(raw.orderPos)) orderPos = raw.orderPos;
    ensureDeck(false);
    if (Number.isInteger(raw.unlocked)) unlocked = Math.max(1, Math.min(CHALLENGES.length, raw.unlocked));
    if (Array.isArray(raw.badges)) badges = raw.badges.filter((b) => typeof b === 'string');
    if (raw.bestScores && typeof raw.bestScores === 'object') bestScores = raw.bestScores;
    if (Number.isFinite(raw.outfits)) outfits = raw.outfits;
    if (raw.terminal === 'win') terminal = 'win';
  } catch {}
  checkFourAcc();
}
function save() {
  try {
    localStorage.setItem(STORE, JSON.stringify({
      selection, makeup, theme, mode, challengeIndex, challengeOrder, orderPos,
      unlocked, badges, bestScores, outfits, terminal,
      diamonds, unlockedGacha, unlockedStudio, daily, claimedSets, claimedAchievements,
      activeTitle, everFourAcc, seasonsCleared, studioShots,
    }));
  } catch {}
}

// ---------- 纸娃娃舞台 ----------
async function initDoll() {
  try {
    doll = createDoll(el.canvas);
    doll.setLayerIds(LAYER_IDS);
    await doll.load();
    if (!doll.ready) throw new Error(doll.error || 'asset load failed');
    syncDoll();
    el.fallback.hidden = true;
    const ro = new ResizeObserver(() => doll && doll.render(true));
    ro.observe(el.stage);
    addEventListener('resize', () => doll && doll.render(true));
  } catch (err) {
    doll = null;
    dollError = String(err && err.message ? err.message : err);
    el.fallback.hidden = false;
    el.fallback.querySelector('p').textContent = '⚠️ 造型资源加载失败';
    el.fallback.querySelector('small').textContent = String(dollError || '');
  }
}
function specOf(key) {
  const item = CATALOG[key][selection[key]];
  return item ? item.spec : null;
}
function syncDoll() {
  if (!doll) return;
  syncLegacyAcc(selection);
  doll.setSelection({
    dress: selection.dress, hair: selection.hair, top: selection.top, bottom: selection.bottom,
    shoes: selection.shoes, accessory: selection.accessory,
    accessories: { ...selection.accessories },
  });
  doll.setBackground(specOf('bg'));
  doll.setScene(selection.bg);
  doll.setMakeup(resolveMakeup(makeup));
  doll.setStudio(studio, studioMeta());
}

// ---------- 进度与首页状态同步 ----------
function refreshEconomyUI() {
  if (el.diamondCount) el.diamondCount.textContent = String(diamonds);
  if (el.modalDiamonds) el.modalDiamonds.textContent = String(diamonds);
  if (el.collDiamonds) el.collDiamonds.textContent = String(diamonds);

  const dailyDone = isCheckedInToday(daily);
  const canDraw = diamonds >= DRAW_COST && unlockedGacha.length < GACHA_POOL.length;
  const ctx = achContext();
  const hasClaimableSet = STYLE_SETS.some((s) => !claimedSets.includes(s.id) && setProgress(s, unlockedGacha).complete);
  const hasClaimableAch = ACHIEVEMENTS.some((a) => !claimedAchievements.includes(a.id) && evalAchievement(a, ctx).done);

  if (el.dailyBtn) el.dailyBtn.classList.toggle('has-dot', !dailyDone);
  if (el.gachaBtn) el.gachaBtn.classList.toggle('has-dot', canDraw);
  if (el.collectionBtn) el.collectionBtn.classList.toggle('has-dot', hasClaimableSet || hasClaimableAch);

  if (el.titleBadge) {
    el.titleBadge.textContent = activeTitle ? `✦ ${activeTitle}` : '';
    el.titleBadge.hidden = !activeTitle;
  }
  renderHomeStats();
}
function renderHomeStats() {
  if (!el.cardStats) return;
  const dailyDone = isCheckedInToday(daily);
  const totalWearable = Object.values(LAYER_IDS).reduce((n, arr) => n + arr.length, 0);
  const lockedCount = GACHA_POOL.length - unlockedGacha.length;
  const ownedWearable = totalWearable - Math.max(0, lockedCount);
  const titleChip = activeTitle ? `<span class='c-stat gold'>✦ ${activeTitle}</span>` : '';
  el.cardStats.innerHTML =
    `<span class='c-stat gold'>💎 ${diamonds} 星钻</span>`
    + `<span class='c-stat'>📖 图鉴 ${ownedWearable}/${totalWearable}</span>`
    + `<span class='c-stat'>${dailyDone ? `✅ 今日已打卡 (${daily.streak}天)` : `📅 今日未打卡 +${DAILY_REWARD}💎`}</span>`
    + titleChip;
  if (el.startDaily) {
    el.startDaily.textContent = dailyDone ? '✅ 查看今日委托' : `📅 今日限定打卡 +${DAILY_REWARD}💎`;
  }
}

// ---------- render ----------
function applyTheme() {
  const t = THEMES[theme];
  document.documentElement.style.setProperty('--accent', t.accent);
  document.documentElement.style.setProperty('--accent2', t.accent2);
  document.documentElement.style.setProperty('--ink', t.ink);
  el.theme.innerHTML = `<span class='ico'>${t.icon}</span><span class='lbl'>${t.name}</span>`;
}
function setMode(next) {
  if (next !== 'challenge' && next !== 'free') return;
  mode = next; result = null; revealedHint = false; hintPick = null;
  if (mode === 'challenge') {
    studio.active = false;
    if (el.studioPanel) el.studioPanel.hidden = true;
    if (doll) doll.setStudio(studio, studioMeta());
  } else {
    isDailyMode = false;
  }
  setChallengeExpanded(false);
  el.overlay.hidden = true;
  el.game.classList.toggle('mode-challenge', mode === 'challenge');
  el.game.classList.toggle('mode-free', mode === 'free');
  el.modeChallenge.classList.toggle('active', mode === 'challenge');
  el.modeFree.classList.toggle('active', mode === 'free');
  el.modeChallenge.setAttribute('aria-selected', String(mode === 'challenge'));
  el.modeFree.setAttribute('aria-selected', String(mode === 'free'));
  renderChallenge(); syncMobilePanel(); paintTabs(); paintItems(); refreshEconomyUI(); save(); audio.tab();
}
function renderChallenge() {
  const c = challenge();
  if (isDailyMode) {
    el.levelNo.hidden = true;
    if (el.dailyBadge) {
      el.dailyBadge.textContent = isCheckedInToday(daily) ? '✅ 今日已打卡' : `✨ 今日限定 +${DAILY_REWARD}💎`;
      el.dailyBadge.hidden = false;
    }
    if (el.exitDaily) el.exitDaily.hidden = false;
  } else {
    el.levelNo.hidden = false;
    el.levelNo.textContent = String(challengeIndex + 1).padStart(2, '0');
    if (el.dailyBadge) el.dailyBadge.hidden = true;
    if (el.exitDaily) el.exitDaily.hidden = true;
  }
  if (el.seasonChip) {
    const badge = c.season ? (SEASON_BADGE[c.season] || '') : '';
    el.seasonChip.textContent = badge;
    el.seasonChip.hidden = !badge;
  }
  el.challengeTitle.textContent = c.title;
  el.challengeStory.textContent = c.story;
  el.targetChip.textContent = `目标 ${c.target}`;
  const tags = c.visibleTags.map((t) => `<span class='tag'>${TAGS[t] || t}</span>`).join('');
  const hidden = revealedHint ? `<span class='tag'>${TAGS[c.hiddenTag]}</span>` : `<span class='tag ghost'>隐藏线索 ?</span>`;
  el.challengeTags.innerHTML = `<span class='tag-label'>属性</span>${tags}${hidden}`;
  el.paletteRow.innerHTML = `<span class='tag-label'>配色</span>${c.palette.map((p) => `<span class='tag'><i class='dot' style='background:${COLOR_HEX[p] || '#fff'}'></i>${COLOR_NAME[p] || TAGS[p] || p}</span>`).join('')}`;
  el.hintLine.textContent = revealedHint ? `💡 ${c.hint}` : '';
}
function syncMobilePanel() {
  el.game.classList.toggle('mobile-vanity', RIGHT_SLOTS.includes(activeSlot));
}
function setDrawerCollapsed(collapsed) {
  drawerCollapsed = !!collapsed;
  el.game.classList.toggle('drawer-collapsed', drawerCollapsed);
  if (el.toggleDrawer) {
    el.toggleDrawer.textContent = drawerCollapsed ? '⌃ 换装' : '⌄ 收起';
    el.toggleDrawer.setAttribute('aria-label', drawerCollapsed ? '展开衣橱' : '收起衣橱');
  }
  requestAnimationFrame(() => doll && doll.render(true));
}
function setChallengeExpanded(expanded) {
  challengeExpanded = !!expanded;
  if (el.challengePanel) el.challengePanel.classList.toggle('expanded', challengeExpanded);
  if (el.challengeToggle) {
    el.challengeToggle.textContent = challengeExpanded ? '收起 ▴' : '详情 ▾';
    el.challengeToggle.setAttribute('aria-expanded', String(challengeExpanded));
    el.challengeToggle.setAttribute('aria-label', challengeExpanded ? '收起委托详情' : '展开委托详情');
  }
}
function selectSlot(key, silent = false) {
  const wasFace = !!doll && doll.view === 'face';
  if (LEFT_SLOTS.includes(key)) closetSlot = key; else vanitySlot = key;
  activeSlot = key; hintPick = null;
  if (!silent) audio.tab();
  setDrawerCollapsed(false);
  if (key === 'makeup') { setStageView('face'); flashDragHint(); }
  else if (key === 'accessory') {
    hideDragHint();
    if (accCat === 'ear' || (accCat === 'face' && !['chainbag', 'velvetbag'].includes(selection.accessories.face))) setStageView('face');
    else if (!wasFace) setStageView('full');
  } else { hideDragHint(); setStageView('full'); }
  syncMobilePanel();
  paintTabs(); paintItems();
}
function setStageView(view) {
  if (!doll) return;
  doll.setView(view);
  el.zoomBtn.textContent = view === 'face' ? '🔍 全身' : '🔍 妆造';
  el.zoomBtn.setAttribute('aria-label', view === 'face' ? '切回全身视图' : '妆造台特写');
  el.zoomBtn.classList.toggle('on', view === 'face');
}
function flashDragHint() {
  const h = $('#dragHint');
  if (!h) return;
  h.classList.add('show');
  clearTimeout(flashDragHint._t);
  flashDragHint._t = setTimeout(() => h.classList.remove('show'), 2200);
}
function hideDragHint() {
  const h = $('#dragHint');
  if (!h) return;
  clearTimeout(flashDragHint._t);
  h.classList.remove('show');
}
function paintTabs() {
  const build = (host, keys, current) => {
    if (!host) return;
    host.innerHTML = '';
    for (const key of keys) {
      const s = SLOTS.find((x) => x.key === key);
      if (!s) continue;
      const b = document.createElement('button');
      const isActive = key === current;
      b.className = 'tab' + (isActive ? ' active' : '');
      b.textContent = `${GLYPH[s.key] || ''} ${s.label}`.trim();
      b.dataset.slot = s.key;
      b.setAttribute('role', 'tab');
      b.setAttribute('aria-selected', String(isActive));
      b.setAttribute('aria-label', `分类：${s.label}`);
      b.addEventListener('click', () => selectSlot(key));
      host.appendChild(b);
    }
  };
  build(el.closetTabs, LEFT_SLOTS, closetSlot);
  build(el.vanityTabs, RIGHT_SLOTS, vanitySlot);
  build(el.mobileTabs, [...LEFT_SLOTS, ...RIGHT_SLOTS], activeSlot);
}
function paintItems() {
  paintPanel(el.closetItems, closetSlot);
  paintPanel(el.vanityItems, vanitySlot);
}

const RAIL_CLASS = { hanger: ' hanger', shelf: ' shelf', compart: ' compart', mirror: ' mirror', swatch: ' swatch' };

function paintPanel(host, slot) {
  host.innerHTML = '';
  const style = RAIL_STYLE[slot] || '';
  host.className = (slot === 'makeup' ? 'drawer' : 'rail') + (RAIL_CLASS[style] || '');

  if (slot === 'makeup') { paintMakeup(host); return; }
  if (slot === 'bg') { paintBackgrounds(host); return; }

  let entries = Object.entries(CATALOG[slot]);
  if (SEASON_SLOTS.has(slot)) {
    const bar = document.createElement('div');
    bar.className = 'season-bar';
    bar.setAttribute('role', 'tablist');
    bar.setAttribute('aria-label', '按季节筛选');
    for (const s of SEASONS) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 's-btn' + (seasonFilter === s.key ? ' active' : '');
      b.textContent = s.label;
      b.dataset.season = s.key;
      b.setAttribute('aria-selected', String(seasonFilter === s.key));
      b.addEventListener('click', () => { seasonFilter = s.key; audio.tab(); paintItems(); });
      bar.appendChild(b);
    }
    host.appendChild(bar);
    if (seasonFilter !== 'all') {
      entries = entries.filter(([, item]) => (item.seasons || []).includes(seasonFilter));
    }
  }

  if (slot === 'accessory') {
    const bar = document.createElement('div');
    bar.className = 'acc-cats';
    bar.setAttribute('role', 'tablist');
    bar.setAttribute('aria-label', '配饰分类');
    for (const c of ACCESSORY_CATEGORIES) {
      const b = document.createElement('button');
      b.type = 'button';
      const worn = !!selection.accessories[c.key];
      b.className = 'acc-cat' + (accCat === c.key ? ' active' : '') + (worn ? ' has-item' : '');
      b.textContent = c.glyph ? `${c.glyph} ${c.label}` : c.label;
      b.dataset.cat = c.key;
      b.setAttribute('aria-selected', String(accCat === c.key));
      b.addEventListener('click', () => {
        accCat = c.key; audio.tab();
        if (c.key === 'ear') setStageView('face');
        else if (c.key === 'face') setStageView(['chainbag', 'velvetbag'].includes(selection.accessories.face) ? 'full' : 'face');
        else setStageView('full');
        paintItems();
      });
      bar.appendChild(b);
    }
    const clr = document.createElement('button');
    clr.type = 'button';
    clr.className = 'acc-clear';
    clr.textContent = '✕ 不戴';
    clr.disabled = !selection.accessories[accCat];
    clr.setAttribute('aria-label', '取下当前类别配饰');
    clr.addEventListener('click', () => clearAccessoryCat(accCat));
    bar.appendChild(clr);
    host.appendChild(bar);
    entries = entries.filter(([id]) => accessoryCategoryOf(id) === accCat);
  }

  if (!entries.length) {
    const empty = document.createElement('div');
    empty.className = 'season-empty';
    empty.textContent = '该季节暂无单品，试试切换「全部」~';
    host.appendChild(empty);
    return;
  }

  // 未解锁限定单品排到当前列表末尾
  entries.sort((a, b) => Number(!unlockedCheck(slot, a[0])) - Number(!unlockedCheck(slot, b[0])));

  for (const [id, item] of entries) {
    const locked = !unlockedCheck(slot, id);
    const b = document.createElement('button');
    const isChosen = !locked && (slot === 'dress'
      ? selection.dress === id
      : (slot === 'top' || slot === 'bottom')
        ? (!selection.dress && selection[slot] === id)
        : slot === 'accessory'
          ? selection.accessories[accessoryCategoryOf(id)] === id
          : selection[slot] === id);
    const isHint = !locked && hintPick && (typeof hintPick === 'string'
      ? hintPick === id
      : (hintPick.slot === slot && hintPick.id === id));
    b.className = 'garment' + (isChosen ? ' chosen' : '') + (isHint ? ' hint' : '') + (locked ? ' locked' : '');
    b.dataset.id = id;
    b.setAttribute('aria-label', `${slot}：${item.label}${locked ? '（待解锁）' : ''}`);
    const swatch = item.spec.color || (item.spec.sky && item.spec.sky[0]) || COLOR_HEX[item.colorKey] || '#ffb3c8';
    b.style.setProperty('--chip', swatch);
    if (item.rarity) {
      const rt = document.createElement('span');
      rt.className = 'rarity-tag' + (item.rarity === 'SSR' ? ' ssr' : '');
      rt.textContent = item.rarity;
      b.appendChild(rt);
    }
    if (locked) {
      const lb = document.createElement('span');
      lb.className = 'lock-badge';
      lb.textContent = '🎁 限定';
      b.appendChild(lb);
    }
    const img = document.createElement('img');
    img.src = thumbFor(slot, id);
    img.alt = item.label;
    img.loading = 'lazy';
    img.decoding = 'async';
    img.addEventListener('error', () => { img.style.display = 'none'; b.classList.add('no-thumb'); });
    b.appendChild(img);
    const lab = document.createElement('span');
    lab.className = 'item-label';
    lab.textContent = item.label;
    b.appendChild(lab);
    const tg = document.createElement('span');
    tg.className = 'item-tags';
    tg.textContent = locked
      ? `💎 ${item.price} 直兑 / 盲盒`
      : (slot === 'dress' && item.spec.style
        ? `${item.spec.style} · ${TAGS[item.tags[0]] || item.tags[0]}`
        : item.tags.slice(0, 2).map((t) => TAGS[t] || t).join(' · '));
    b.appendChild(tg);
    b.addEventListener('click', () => wear(slot, id));
    host.appendChild(b);
  }
}

function paintBackgrounds(host) {
  for (const [id, item] of Object.entries(CATALOG.bg)) {
    const b = document.createElement('button');
    b.className = 'bg-card' + (selection.bg === id ? ' chosen' : '');
    b.dataset.id = id;
    b.setAttribute('aria-label', `场景：${item.label}`);
    const sky = item.spec.sky || ['#ffd7e8', '#ffb3cd'];
    const floor = item.spec.floor || '#ffeaf3';
    b.innerHTML = `<span class='bg-sky' style='background:linear-gradient(180deg,${sky[0]},${sky[1] || sky[0]} 74%,${floor})'></span>`
      + `<img class='bg-img' src='./assets/doll/bg/bg_${id}.webp' alt='${item.label}' loading='lazy' decoding='async' onerror="this.style.display='none'">`
      + `<span class='bg-name'>${item.label}</span>`;
    b.addEventListener('click', () => wear('bg', id));
    host.appendChild(b);
  }
}

function familyOf(group) {
  const f = MAKEUP_FAMILIES.find((x) => x.groups.includes(group));
  return f ? f.key : MAKEUP_FAMILIES[0].key;
}
function paintMakeup(host) {
  const famRow = document.createElement('div');
  famRow.className = 'mk-group mk-fams';
  const curFam = MAKEUP_FAMILIES.find((f) => f.key === makeupFamily) || MAKEUP_FAMILIES[0];
  if (!curFam.groups.includes(makeupGroup)) makeupGroup = curFam.groups[0];
  for (const f of MAKEUP_FAMILIES) {
    const b = document.createElement('button');
    b.className = 'mk-tab mk-fam' + (f.key === curFam.key ? ' active' : '');
    b.textContent = f.label;
    b.setAttribute('aria-label', `妆造类别：${f.label}`);
    b.addEventListener('click', () => { makeupFamily = f.key; makeupGroup = f.groups[0]; audio.tab(); paintItems(); });
    famRow.appendChild(b);
  }
  host.appendChild(famRow);

  const group = document.createElement('div');
  group.className = 'mk-group mk-subs';
  for (const g of curFam.groups) {
    const b = document.createElement('button');
    b.className = 'mk-tab mk-sub' + (g === makeupGroup ? ' active' : '');
    b.textContent = g;
    b.setAttribute('aria-label', `妆造分类：${g}`);
    b.addEventListener('click', () => { makeupGroup = g; audio.tab(); paintItems(); });
    group.appendChild(b);
  }
  host.appendChild(group);

  const def = MAKEUP[makeupGroup];
  const shape = def.kind === 'shape';
  const row = document.createElement('div');
  row.className = 'mk-row' + (shape ? ' mk-pills' : '');
  for (const opt of def.options) {
    const b = document.createElement('button');
    const chosen = makeup[makeupGroup] === opt.id;
    if (shape) {
      b.className = 'mk-pill' + (chosen ? ' chosen' : '');
      b.style.setProperty('--c', opt.color || '#c9a4e0');
      b.innerHTML = `<i class='mk-dot'></i><span>${opt.label}</span>`;
    } else {
      b.className = 'mk-swatch' + (chosen ? ' chosen' : '');
      b.style.setProperty('--c', opt.color);
      b.dataset.label = opt.label;
    }
    if (opt.desc) b.title = opt.desc;
    b.dataset.id = opt.id;
    b.setAttribute('aria-label', `${makeupGroup}：${opt.label}`);
    b.addEventListener('click', () => applyMakeup(makeupGroup, opt.id));
    row.appendChild(b);
  }
  host.appendChild(row);

  const cur = def.options.find((o) => o.id === makeup[makeupGroup]);
  if (cur && cur.desc) {
    const note = document.createElement('div');
    note.className = 'mk-note';
    note.innerHTML = `<b>${cur.label}</b><span>${cur.desc}</span>`;
    host.appendChild(note);
  }
}
function updateHud() { el.counter.textContent = `已搭配 ${outfits} 次`; }

// ---------- actions ----------
function clearAccessoryCat(cat) {
  if (!ACCESSORY_CATEGORIES.some((c) => c.key === cat)) return false;
  const cur = selection.accessories[cat];
  if (!cur) { audio.tab(); return true; }
  const label = CATALOG.accessory[cur]?.label || cur;
  selection.accessories[cat] = null;
  syncLegacyAcc(selection);
  outfits++; hintPick = null;
  syncDoll(); paintItems(); updateHud(); refreshEconomyUI(); save();
  audio.tab(); toast(`已取下「${label}」`);
  return true;
}
function wear(slot, id) {
  if (slot === 'dress' && (id === null || id === 'none')) {
    if (!selection.dress) { audio.tab(); return true; }
    selection.dress = null; outfits++; hintPick = null;
    syncDoll(); paintItems(); updateHud(); save();
    audio.tab(); toast('已脱下套装，恢复上下装搭配');
    return true;
  }
  if (!CATALOG[slot] || !CATALOG[slot][id]) return false;
  if (!unlockedCheck(slot, id)) {
    openGacha('shop');
    toast(`「${CATALOG[slot][id].label}」为高定限定，可用星钻抽盲盒或直兑 ✨`);
    return false;
  }
  if (slot === 'dress') {
    if (selection.dress === id) {
      selection.dress = null; outfits++; hintPick = null;
      syncDoll(); paintItems(); updateHud(); save();
      audio.tab(); toast('已脱下套装，恢复上下装搭配');
      return true;
    }
    selection.dress = id;
  } else if (slot === 'top' || slot === 'bottom') {
    if (!selection.dress && selection[slot] === id) { audio.tab(); return true; }
    selection.dress = null;
    selection[slot] = id;
  } else if (slot === 'accessory') {
    const cat = accessoryCategoryOf(id);
    if (selection.accessories[cat] === id) return clearAccessoryCat(cat);
    selection.accessories[cat] = id;
    syncLegacyAcc(selection);
    accCat = cat;
    if (cat === 'ear') {
      setStageView('face');
      if (CATALOG.hair[selection.hair]?.spec?.earCover !== 'none') {
        toast('✨ 耳饰已戴在耳垂上（换丸子头/侧编发等露耳发型可完整展示）');
      }
    } else if (id === 'glass' || id === 'sunglass') setStageView('face');
    else if (['chainbag', 'velvetbag', 'plaid_scarf', 'knit_scarf'].includes(id)) setStageView('full');
  } else {
    if (selection[slot] === id) { audio.tab(); return true; }
    selection[slot] = id;
  }
  checkFourAcc();
  outfits++; hintPick = null;
  syncDoll(); paintItems(); updateHud(); refreshEconomyUI(); save();
  popSparkles(); audio.dress();
  return true;
}
function applyMakeup(group, id) {
  const def = MAKEUP[group];
  const opt = def && def.options.find((o) => o.id === id);
  if (!opt) return false;
  if (makeup[group] === id && !opt.preset && !(group === '换脸' && id === 'original')) { audio.tab(); return true; }
  let changed = makeup[group] !== id;
  if (opt.preset) {
    for (const [g, v] of Object.entries(opt.preset)) {
      if (MAKEUP[g] && MAKEUP[g].options.some((o) => o.id === v) && makeup[g] !== v) { makeup[g] = v; changed = true; }
    }
    makeup[group] = id;
  } else if (group === '换脸' && id === 'original') {
    const base = { '脸型': 'oval', '眼型': 'round', '眉型': 'soft', '唇型': 'natural', '表情': 'calm' };
    for (const [g, v] of Object.entries(base)) {
      if (MAKEUP[g] && makeup[g] !== v) { makeup[g] = v; changed = true; }
    }
    makeup[group] = id;
  } else {
    makeup[group] = id;
    if (group !== '换脸' && MAKEUP['换脸']) makeup['换脸'] = 'original';
  }
  if (!changed) { audio.tab(); return true; }
  outfits++;
  if (doll) doll.setMakeup(resolveMakeup(makeup));
  paintItems(); updateHud(); refreshEconomyUI(); save();
  if (studio.active) renderStudioOptions();
  popSparkles(); audio.dress();
  return true;
}
function shuffle() {
  const useDress = !!(CATALOG.dress && Math.random() < 0.5);
  for (const k of Object.keys(CATALOG)) {
    if (k === 'dress' || k === 'accessory') continue;
    const keys = Object.keys(CATALOG[k]).filter((id) => unlockedCheck(k, id));
    if (keys.length) selection[k] = keys[Math.floor(Math.random() * keys.length)];
  }
  const acc = emptyAcc();
  const pickCat = (catKey) => {
    const ids = Object.keys(CATALOG.accessory).filter((id) => accessoryCategoryOf(id) === catKey && unlockedCheck('accessory', id));
    return ids.length ? ids[Math.floor(Math.random() * ids.length)] : null;
  };
  acc.head = pickCat('head');
  if (Math.random() < 0.70) acc.ear = pickCat('ear');
  if (Math.random() < 0.55) acc.neck = pickCat('neck');
  if (Math.random() < 0.45) acc.face = pickCat('face');
  selection.accessories = acc;
  syncLegacyAcc(selection);
  if (useDress) {
    const dk = Object.keys(CATALOG.dress).filter((id) => unlockedCheck('dress', id));
    selection.dress = dk[Math.floor(Math.random() * dk.length)];
  } else {
    selection.dress = null;
  }
  for (const g of Object.keys(MAKEUP)) {
    const opts = MAKEUP[g].options;
    makeup[g] = opts[Math.floor(Math.random() * opts.length)].id;
  }
  if (makeup['换脸']) makeup['换脸'] = 'original';
  checkFourAcc();
  outfits++; hintPick = null;
  syncDoll(); paintItems(); updateHud(); refreshEconomyUI(); save();
  popSparkles(); audio.shuffle(); toast('✨ 随机搭配完成');
}
function reset() {
  selection = cloneDefaultSelection(); makeup = { ...DEFAULT_MAKEUP }; outfits++; hintPick = null;
  syncDoll(); paintItems(); updateHud(); refreshEconomyUI(); save(); audio.reset(); toast('已恢复初始造型');
}
function cycleTheme() {
  const keys = Object.keys(THEMES);
  theme = keys[(keys.indexOf(theme) + 1) % keys.length];
  applyTheme(); save(); audio.tab(); toast(`主题：${THEMES[theme].name}`);
}
function toggleMute() {
  audio.setMuted(!audio.muted);
  el.mute.textContent = audio.muted ? '🔇' : '🔊';
  el.mute.setAttribute('aria-label', audio.muted ? '开启声音' : '静音');
}
function giveHint() {
  const c = challenge();
  revealedHint = true;
  const suggestion = suggestItems(c, unlockedCheck);
  if (activeSlot === 'makeup') {
    hintPick = suggestLipstick(c);
  } else if (activeSlot === 'accessory') {
    const targetAcc = suggestion.accessories && suggestion.accessories[accCat];
    if (targetAcc) hintPick = { slot: 'accessory', id: targetAcc };
    else {
      const firstCat = ACCESSORY_CATEGORIES.find((cat) => suggestion.accessories && suggestion.accessories[cat.key]);
      if (firstCat) {
        accCat = firstCat.key;
        hintPick = { slot: 'accessory', id: suggestion.accessories[firstCat.key] };
      } else {
        hintPick = suggestion.accessory ? { slot: 'accessory', id: suggestion.accessory } : null;
      }
    }
  } else {
    const sugId = suggestion[activeSlot] || null;
    if (sugId && SEASON_SLOTS.has(activeSlot) && seasonFilter !== 'all') {
      const item = CATALOG[activeSlot][sugId];
      if (!item || !(item.seasons || []).includes(seasonFilter)) seasonFilter = 'all';
    }
    hintPick = sugId ? { slot: activeSlot, id: sugId } : null;
  }
  renderChallenge(); paintItems(); save(); audio.hint();
  const hId = hintPick && typeof hintPick === 'object' ? hintPick.id : hintPick;
  const label = activeSlot === 'makeup'
    ? (MAKEUP['唇色'].options.find((o) => o.id === hId)?.label || '试试别的色号')
    : (CATALOG[activeSlot][hId]?.label || '试试别的单品');
  toast(`提示：${TAGS[c.hiddenTag]} · ${SLOTS.find((s) => s.key === activeSlot).label}选「${label}」`);
}
function enterDailyChallenge() {
  if (phase === 'loading') begin();
  isDailyMode = true;
  setMode('challenge');
  const c = challenge();
  toast(`📅 今日限定：${SEASON_BADGE[c.season] || ''} ${c.title}`);
}
function exitDailyChallenge() {
  isDailyMode = false;
  result = null; revealedHint = false; hintPick = null;
  renderChallenge(); paintTabs(); paintItems(); save(); audio.tab();
  toast('已返回四季随机委托');
}
function submit() {
  if (mode !== 'challenge') return;
  const c = challenge();
  const score = scoreOutfit(selection, makeup, c);
  let earnedDiamonds = 0;
  let firstDaily = false;
  result = { ...score, challengeId: c.id, target: c.target, isDaily: !!c.isDaily };
  revealedHint = true;
  bestScores[c.id] = Math.max(bestScores[c.id] || 0, score.total);
  if (score.passed) {
    if (c.season && !seasonsCleared.includes(c.season)) seasonsCleared.push(c.season);
    if (c.isDaily) {
      const rec = recordDailyWin(daily, score.total, c.dateKey || todayKey());
      daily = rec.nextState;
      earnedDiamonds = rec.reward;
      firstDaily = rec.firstToday;
    } else {
      const isNewBadge = !badges.includes(c.badge);
      if (isNewBadge) {
        badges.push(c.badge);
        earnedDiamonds = PASS_FIRST_REWARD;
      } else {
        earnedDiamonds = PASS_REPEAT_REWARD;
      }
      unlocked = Math.max(unlocked, Math.min(CHALLENGES.length, badges.length + 1));
      if (badges.length >= CHALLENGES.length) terminal = 'win';
    }
    diamonds += earnedDiamonds;
    audio.win(); popSparkles();
  } else audio.fail();
  result.earnedDiamonds = earnedDiamonds;
  result.firstDaily = firstDaily;
  refreshEconomyUI(); save(); showResult();
}
function showResult() {
  const r = result;
  const c = r.isDaily ? getDailyChallenge(todayKey()) : (CHALLENGES.find((x) => x.id === r.challengeId) || challenge());
  const preview = doll && doll.previewCanvas ? doll.previewCanvas('full', 236, 352) : null;
  if (el.resultShotDom) { el.resultShotDom.innerHTML = ''; if (preview) el.resultShotDom.appendChild(preview); }
  if (el.resultShotWrap) el.resultShotWrap.hidden = !preview;
  if (el.resultManifest) { el.resultManifest.hidden = !!preview; el.resultManifest.innerHTML = preview ? '' : outfitManifestHTML(); }
  el.stars.textContent = '★'.repeat(r.stars) + '☆'.repeat(5 - r.stars);
  el.resultTitle.textContent = r.passed ? (r.isDaily ? '打卡成功' : '挑战成功') : '还差一点';
  el.resultScore.innerHTML = `${r.total} <small>/ 目标 ${c.target}</small>`;
  if (el.resultReward) {
    if (r.passed && r.earnedDiamonds > 0) {
      el.resultReward.textContent = `💎 +${r.earnedDiamonds} 星钻${r.firstDaily ? `（连续打卡 ${daily.streak} 天）` : ''}`;
      el.resultReward.hidden = false;
    } else if (r.passed && r.isDaily) {
      el.resultReward.textContent = '✅ 今日星钻已领取（可刷新更高分）';
      el.resultReward.hidden = false;
    } else {
      el.resultReward.hidden = true;
    }
  }
  const b = r.breakdown;
  const bar = (label, value) => `<div class='bar-row'><span>${label}</span><span class='bar'><i style='width:${Math.max(0, Math.min(100, value))}%'></i></span><span>${value}</span></div>`;
  el.breakdown.innerHTML = bar('主题', b.theme) + bar('配色', b.color) + bar('完整', b.completeness) +
    `<div class='bar-row'><span>套装</span><span>+${b.setBonus}</span><span></span></div>` +
    `<div class='bar-row'><span>扣分</span><span>${b.penalty}</span><span></span></div>`;
  el.resultNote.textContent = `隐藏属性是「${TAGS[c.hiddenTag]}」。${r.passed ? `获得「${c.badge}」！` : c.hint}`;
  el.next.hidden = !r.passed;
  el.next.textContent = r.isDaily ? '🎲 去随机关' : '🎲 下一关';
  el.retry.textContent = r.passed ? '再玩一次' : '再试一次';
  el.overlay.hidden = false;
}
function retry() { el.overlay.hidden = true; result = null; revealedHint = true; renderChallenge(); audio.tab(); }
function randomChallenge() {
  isDailyMode = false;
  ensureDeck(false);
  orderPos++;
  if (orderPos >= challengeOrder.length) {
    challengeOrder = shuffleOrder(CHALLENGES.length, challengeIndex);
    orderPos = 0;
  }
  challengeIndex = challengeOrder[orderPos];
  result = null; revealedHint = false; hintPick = null;
  setChallengeExpanded(false);
  el.overlay.hidden = true;
  renderChallenge(); paintTabs(); paintItems(); save(); audio.star();
  const c = challenge();
  toast(`🎲 随机切换委托：${SEASON_BADGE[c.season] || ''} ${c.title}`);
}
function nextChallenge() { randomChallenge(); }
function setLevel(action) {
  isDailyMode = false;
  let idx = null;
  const numeric = action.index ?? action.level ?? action.idx ?? action.challengeIndex ?? action.value;
  if (typeof numeric === 'number' && Number.isInteger(numeric)) idx = numeric;
  else if (typeof numeric === 'string' && /^-?\d{1,3}$/.test(numeric.trim())) idx = parseInt(numeric.trim(), 10);
  if (idx === null) {
    const byId = action.id ?? action.challengeId ?? action.challenge;
    if (typeof byId === 'string') {
      const hit = CHALLENGES.findIndex((c) => c.id === byId);
      if (hit >= 0) idx = hit;
    }
  }
  if (idx === null) return false;
  challengeIndex = Math.max(0, Math.min(CHALLENGES.length - 1, idx));
  result = null; revealedHint = false; hintPick = null;
  setChallengeExpanded(false);
  el.overlay.hidden = true;
  renderChallenge(); paintTabs(); paintItems(); save();
  return true;
}

// ---------- 星钻盲盒 & 精品直兑弹窗 ----------
function openGacha(tab = 'box') {
  if (!el.gachaOverlay) return;
  gachaTab = tab === 'shop' ? 'shop' : 'box';
  el.gachaOverlay.hidden = false;
  renderGachaModal();
  audio.tab();
}
function closeGacha() { if (el.gachaOverlay) el.gachaOverlay.hidden = true; }
function doBlindBoxDraw() {
  const res = drawBlindBox(diamonds, unlockedGacha);
  if (!res.ok) { toast(res.message); audio.fail(); return res; }
  diamonds = res.nextDiamonds;
  unlockedGacha = res.nextUnlocked;
  lastDrawnReveal = res.item;
  audio.gachaOpen(); popSparkles();
  refreshEconomyUI(); paintItems(); renderGachaModal(true); save();
  const item = CATALOG[res.item.slot][res.item.id];
  toast(`🎁 获得 ${res.item.rarity} 限定「${item.label}」！`);
  return res;
}
function doRedeemDirect(slot, id) {
  const res = redeemDirect(slot, id, diamonds, unlockedGacha);
  if (!res.ok) { toast(res.message); audio.fail(); return res; }
  diamonds = res.nextDiamonds;
  unlockedGacha = res.nextUnlocked;
  audio.badgeUnlock(); popSparkles();
  refreshEconomyUI(); paintItems(); renderGachaModal(); save();
  const item = CATALOG[slot][id];
  toast(`🛍️ 已直兑「${item.label}」！`);
  return res;
}
function renderGachaModal(justDrew = false) {
  if (!el.gachaBody) return;
  el.gachaOverlay.querySelectorAll('.m-tab').forEach((b) => b.classList.toggle('active', b.dataset.gtab === gachaTab));
  if (el.modalDiamonds) el.modalDiamonds.textContent = String(diamonds);
  el.gachaBody.innerHTML = '';

  if (gachaTab === 'box') {
    const remaining = GACHA_POOL.length - unlockedGacha.length;
    const stage = document.createElement('div');
    stage.className = 'box-stage';
    stage.innerHTML = `<div class='gift-box${justDrew ? ' shaking' : ''}'>🎁</div>`
      + `<p class='box-sub'>未拥有优先不重复保底 · 剩余限定 <b>${remaining} / ${GACHA_POOL.length}</b> 件<br>每抽消耗 <b>${DRAW_COST} 💎</b></p>`
      + `<button id='drawBoxBtn' class='box-draw-btn' type='button' ${remaining === 0 || diamonds < DRAW_COST ? 'disabled' : ''}>`
      + `${remaining === 0 ? '👑 已集齐全部限定' : `开启星钻盲盒（${DRAW_COST} 💎）`}</button>`;
    el.gachaBody.appendChild(stage);
    const btn = stage.querySelector('#drawBoxBtn');
    if (btn) btn.addEventListener('click', doBlindBoxDraw);

    if (lastDrawnReveal) {
      const cat = CATALOG[lastDrawnReveal.slot][lastDrawnReveal.id];
      const rev = document.createElement('div');
      rev.className = 'box-reveal';
      rev.innerHTML = `<span class='rarity-tag${lastDrawnReveal.rarity === 'SSR' ? ' ssr' : ''}' style='position:static'>${lastDrawnReveal.rarity} 限定</span>`
        + `<img src='${thumbFor(lastDrawnReveal.slot, lastDrawnReveal.id)}' alt='${cat.label}'>`
        + `<strong>🎉 ${cat.label}</strong>`
        + `<button class='chip-btn active' type='button'>✨ 立刻试穿</button>`;
      rev.querySelector('button').addEventListener('click', () => {
        wear(lastDrawnReveal.slot, lastDrawnReveal.id);
        selectSlot(lastDrawnReveal.slot, true);
        closeGacha();
      });
      el.gachaBody.appendChild(rev);
    }
  } else {
    const grid = document.createElement('div');
    grid.className = 'shop-grid';
    for (const g of GACHA_POOL) {
      const cat = CATALOG[g.slot][g.id];
      const owned = unlockedCheck(g.slot, g.id);
      const card = document.createElement('div');
      card.className = 'shop-card';
      card.innerHTML = `<span class='rarity-tag${g.rarity === 'SSR' ? ' ssr' : ''}'>${g.rarity}</span>`
        + `<img src='${thumbFor(g.slot, g.id)}' alt='${cat.label}'>`
        + `<strong>${cat.label}</strong>`
        + `<small>${cat.tags.slice(0, 2).map((t) => TAGS[t] || t).join(' · ')}</small>`
        + `<button class='shop-btn${owned ? ' owned' : ''}' type='button'>${owned ? '已拥有 · 试穿' : `💎 ${g.price} 直兑`}</button>`;
      card.querySelector('button').addEventListener('click', () => {
        if (owned) { wear(g.slot, g.id); selectSlot(g.slot, true); closeGacha(); }
        else doRedeemDirect(g.slot, g.id);
      });
      grid.appendChild(card);
    }
    el.gachaBody.appendChild(grid);
  }
}

// ---------- 图鉴 & 成就徽章弹窗 ----------
function openCollection(tab = 'sets') {
  if (!el.collectionOverlay) return;
  collectionTab = ['sets', 'ach', 'log'].includes(tab) ? tab : 'sets';
  el.collectionOverlay.hidden = false;
  renderCollectionModal();
  audio.tab();
}
function closeCollection() { if (el.collectionOverlay) el.collectionOverlay.hidden = true; }
function claimSetReward(setId) {
  const s = STYLE_SETS.find((x) => x.id === setId);
  if (!s || claimedSets.includes(setId) || !setProgress(s, unlockedGacha).complete) return false;
  claimedSets.push(setId);
  diamonds += SET_REWARD;
  audio.badgeUnlock(); popSparkles();
  refreshEconomyUI(); renderCollectionModal(); save();
  toast(`🎉 「${s.name}」集齐奖励 +${SET_REWARD} 💎！`);
  return true;
}
function applyStyleSet(setId) {
  const s = STYLE_SETS.find((x) => x.id === setId);
  if (!s) return false;
  selection.dress = null;
  selection.accessories = emptyAcc();
  if (s.hair && CATALOG.hair[s.hair]) selection.hair = s.hair;
  if (s.bg && CATALOG.bg[s.bg]) selection.bg = s.bg;
  for (const it of s.items) {
    if (!unlockedCheck(it.slot, it.id)) continue;
    if (it.slot === 'accessory') selection.accessories[accessoryCategoryOf(it.id)] = it.id;
    else selection[it.slot] = it.id;
  }
  syncLegacyAcc(selection);
  checkFourAcc();
  outfits++;
  syncDoll(); paintItems(); updateHud(); refreshEconomyUI(); save();
  closeCollection(); setStageView('full'); popSparkles(); audio.dress();
  toast(`✨ 已换上「${s.name}」`);
  return true;
}
function claimAchievement(achId) {
  const ach = ACHIEVEMENTS.find((x) => x.id === achId);
  if (!ach || claimedAchievements.includes(achId) || !evalAchievement(ach, achContext()).done) return false;
  claimedAchievements.push(achId);
  diamonds += ach.reward;
  if (!activeTitle) activeTitle = ach.playerTitle;
  audio.badgeUnlock(); popSparkles();
  refreshEconomyUI(); renderCollectionModal(); save();
  toast(`🏆 解锁成就「${ach.title}」+${ach.reward} 💎`);
  return true;
}
function equipTitle(title) {
  activeTitle = title || '';
  refreshEconomyUI(); renderCollectionModal(); save(); audio.tab();
  toast(activeTitle ? `✦ 已佩戴称号「${activeTitle}」` : '已卸下称号');
}
function renderCollectionModal() {
  if (!el.collectionBody) return;
  el.collectionOverlay.querySelectorAll('.m-tab').forEach((b) => b.classList.toggle('active', b.dataset.ctab === collectionTab));
  if (el.collDiamonds) el.collDiamonds.textContent = String(diamonds);
  el.collectionBody.innerHTML = '';

  if (collectionTab === 'sets') {
    for (const s of STYLE_SETS) {
      const pr = setProgress(s, unlockedGacha);
      const claimed = claimedSets.includes(s.id);
      const card = document.createElement('div');
      card.className = 'set-card';
      card.innerHTML = `<div class='set-info'>`
        + `<strong>${SEASON_BADGE[s.season] || ''} ${s.name}</strong>`
        + `<small>${s.desc}</small>`
        + `<div class='mini-bar'><i style='width:${Math.round((pr.owned / pr.total) * 100)}%'></i></div>`
        + `<small>已收集 ${pr.owned} / ${pr.total}</small></div>`
        + `<div class='set-actions'></div>`;
      const acts = card.querySelector('.set-actions');
      if (pr.complete && !claimed) {
        const cb = document.createElement('button');
        cb.type = 'button'; cb.className = 'chip-btn gold'; cb.textContent = `领取 +${SET_REWARD}💎`;
        cb.addEventListener('click', () => claimSetReward(s.id));
        acts.appendChild(cb);
      }
      const wb = document.createElement('button');
      wb.type = 'button'; wb.className = 'chip-btn' + (pr.complete ? ' active' : '');
      wb.textContent = pr.complete ? '✨ 一键换装' : '去收集';
      wb.addEventListener('click', () => { if (pr.complete) applyStyleSet(s.id); else { closeCollection(); openGacha('shop'); } });
      acts.appendChild(wb);
      el.collectionBody.appendChild(card);
    }
  } else if (collectionTab === 'ach') {
    const ctx = achContext();
    for (const a of ACHIEVEMENTS) {
      const pr = evalAchievement(a, ctx);
      const claimed = claimedAchievements.includes(a.id);
      const worn = activeTitle === a.playerTitle;
      const card = document.createElement('div');
      card.className = 'ach-card';
      card.innerHTML = `<div class='ach-icon'>${a.icon}</div>`
        + `<div class='ach-info'><strong>${a.title}</strong><small>${a.desc} · 称号「${a.playerTitle}」</small>`
        + `<div class='mini-bar'><i style='width:${Math.round((pr.cur / pr.max) * 100)}%'></i></div>`
        + `<small>${pr.cur} / ${pr.max} · 奖励 +${a.reward}💎</small></div>`
        + `<div class='ach-actions'></div>`;
      const acts = card.querySelector('.ach-actions');
      if (claimed) {
        const tb = document.createElement('button');
        tb.type = 'button'; tb.className = 'chip-btn' + (worn ? ' active' : '');
        tb.textContent = worn ? '已佩戴' : '佩戴称号';
        tb.addEventListener('click', () => equipTitle(a.playerTitle));
        acts.appendChild(tb);
      } else if (pr.done) {
        const cb = document.createElement('button');
        cb.type = 'button'; cb.className = 'chip-btn gold'; cb.textContent = `领 +${a.reward}💎`;
        cb.addEventListener('click', () => claimAchievement(a.id));
        acts.appendChild(cb);
      } else {
        const sp = document.createElement('span');
        sp.className = 'chip-btn'; sp.style.opacity = '0.55'; sp.textContent = '进行中';
        acts.appendChild(sp);
      }
      el.collectionBody.appendChild(card);
    }
  } else {
    const dailyRec = getDailyChallenge(todayKey());
    const dRow = document.createElement('div');
    dRow.className = 'log-row';
    dRow.innerHTML = `<b>📅 今日限定 · ${dailyRec.title}</b><span>${isCheckedInToday(daily) ? `✅ 最高 ${daily.bestByDate[todayKey()] || 0} 分` : '未打卡'}</span>`;
    el.collectionBody.appendChild(dRow);
    for (const c of CHALLENGES) {
      const sc = bestScores[c.id];
      const row = document.createElement('div');
      row.className = 'log-row';
      row.innerHTML = `<b>${SEASON_BADGE[c.season] || ''} ${c.title}</b><span>${badges.includes(c.badge) ? `🏅 ${sc} 分` : (sc ? `最高 ${sc} 分` : '未挑战')}</span>`;
      el.collectionBody.appendChild(row);
    }
  }
}

// ---------- 自由模式「写真馆」 ----------
function toggleStudio(forceOpen = null) {
  if (mode !== 'free') setMode('free');
  const open = forceOpen === null ? el.studioPanel.hidden : !!forceOpen;
  el.studioPanel.hidden = !open;
  studio.active = open;
  if (open) setStageView('full');
  if (doll) doll.setStudio(studio, studioMeta());
  if (open) renderStudioOptions();
  requestAnimationFrame(() => doll && doll.render(true));
  audio.tab();
}
function unlockStudioItem(kind, id) {
  const price = studioItemPrice(kind, id);
  if (isStudioUnlocked(kind, id, unlockedStudio)) return true;
  if (diamonds < price) {
    toast(`星钻不足（解锁需要 ${price} 💎），去每日打卡或领成就攒星钻吧！`);
    audio.fail();
    return false;
  }
  diamonds -= price;
  unlockedStudio.push(studioKey(kind, id));
  audio.badgeUnlock(); popSparkles();
  refreshEconomyUI(); save();
  return true;
}
function renderStudioOptions() {
  if (!el.studioOptions) return;
  el.studioTabs.querySelectorAll('.st-tab').forEach((b) => b.classList.toggle('active', b.dataset.stab === studioTab));
  el.studioOptions.innerHTML = '';

  const addBtn = (label, active, lockedPrice, onClick) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'st-opt' + (active ? ' active' : '') + (lockedPrice > 0 ? ' locked' : '');
    b.textContent = lockedPrice > 0 ? `🔒 ${label} (${lockedPrice}💎)` : label;
    b.addEventListener('click', onClick);
    el.studioOptions.appendChild(b);
  };

  if (studioTab === 'framing') {
    for (const f of STUDIO_FRAMINGS) {
      addBtn(f.label, studio.framing === f.id, 0, () => {
        studio.framing = f.id;
        if (doll) doll.setStudio(studio, studioMeta());
        renderStudioOptions(); audio.tab();
      });
    }
  } else if (studioTab === 'filter') {
    for (const f of STUDIO_FILTERS) {
      const unlockedF = isStudioUnlocked('filter', f.id, unlockedStudio);
      addBtn(f.label, studio.filter === f.id, unlockedF ? 0 : f.price, () => {
        if (!unlockedF && !unlockStudioItem('filter', f.id)) return;
        studio.filter = f.id;
        if (doll) doll.setStudio(studio, studioMeta());
        renderStudioOptions(); audio.dress();
      });
    }
  } else if (studioTab === 'frame') {
    for (const f of STUDIO_FRAMES) {
      const unlockedF = isStudioUnlocked('frame', f.id, unlockedStudio);
      addBtn(f.label, studio.frame === f.id, unlockedF ? 0 : f.price, () => {
        if (!unlockedF && !unlockStudioItem('frame', f.id)) return;
        studio.frame = f.id;
        if (doll) doll.setStudio(studio, studioMeta());
        renderStudioOptions(); audio.dress();
      });
    }
  } else if (studioTab === 'sticker') {
    for (const st of STUDIO_STICKERS) {
      const unlockedS = isStudioUnlocked('sticker', st.id, unlockedStudio);
      const on = studio.stickers.includes(st.id);
      addBtn(st.label, on, unlockedS ? 0 : st.price, () => {
        if (!unlockedS && !unlockStudioItem('sticker', st.id)) return;
        studio.stickers = on ? studio.stickers.filter((x) => x !== st.id) : [...studio.stickers, st.id];
        if (doll) doll.setStudio(studio, studioMeta());
        renderStudioOptions(); audio.tab();
      });
    }
  } else if (studioTab === 'mood') {
    for (const opt of MAKEUP['表情'].options) {
      addBtn(opt.label, makeup['表情'] === opt.id, 0, () => applyMakeup('表情', opt.id));
    }
  }
}
function openPosterPreview() {
  if (!doll) { toast('⚠️ 造型资源未就绪'); return; }
  const c = doll.previewStudioCanvas(600, 900, studioMeta());
  if (!c) return;
  el.posterCanvasWrap.innerHTML = '';
  el.posterCanvasWrap.appendChild(c);
  el.posterOverlay.hidden = false;
  studioShots++;
  refreshEconomyUI(); save(); audio.photo();
}
function downloadPosterPng() {
  if (!doll) return;
  const url = doll.exportPoster(900, studioMeta());
  if (!url) { toast('⚠️ 当前环境不允许导出图片'); return; }
  const a = document.createElement('a');
  a.href = url; a.download = `甜心衣橱-写真-${Date.now()}.png`; a.click();
  toast('📥 高清写真已保存');
}

// ---------- 镜头控制 ----------
function cycleZoom() {
  const next = doll && doll.view === 'face' ? 'full' : 'face';
  setStageView(next);
  toast(next === 'face' ? '妆造台：脸部特写' : '舞台：全身造型');
}
function resetView() {
  setStageView(activeSlot === 'makeup' ? 'face' : 'full');
  toast('视角已复位');
}

// ---------- feedback ----------
function popSparkles() {
  for (let i = 0; i < CONFIG.sparkleCount; i++) {
    const s = document.createElement('span');
    s.className = 'sparkle';
    s.textContent = ['✨', '💖', '⭐', '🌸'][i % 4];
    s.style.left = `${12 + Math.random() * 76}%`;
    s.style.top = `${18 + Math.random() * 62}%`;
    s.style.setProperty('--dx', `${(Math.random() - 0.5) * 120}px`);
    s.style.setProperty('--dy', `${-40 - Math.random() * 90}px`);
    s.style.animationDelay = `${Math.random() * 0.12}s`;
    el.sparkle.appendChild(s);
    setTimeout(() => s.remove(), 900);
  }
}
function toast(msg) {
  el.toast.textContent = msg; el.toast.classList.add('show');
  clearTimeout(toast._t); toast._t = setTimeout(() => el.toast.classList.remove('show'), CONFIG.toastMs);
}
function outfitSummary() {
  const parts = [];
  const summarySlots = selection.dress ? ['hair', 'dress', 'shoes'] : ['hair', 'top', 'bottom', 'shoes'];
  for (const k of summarySlots) {
    const item = CATALOG[k][selection[k]];
    if (item) parts.push(item.label);
  }
  for (const cat of ACCESSORY_CATEGORIES) {
    const id = selection.accessories && selection.accessories[cat.key];
    const item = id && CATALOG.accessory[id];
    if (item) parts.push(item.label);
  }
  const lip = MAKEUP['唇色'].options.find((o) => o.id === makeup['唇色']);
  if (lip) parts.push(`${lip.label}唇`);
  const look = makeup['换脸'] && makeup['换脸'] !== 'original'
    ? MAKEUP['换脸'].options.find((o) => o.id === makeup['换脸'])
    : MAKEUP['表情'].options.find((o) => o.id === makeup['表情']);
  if (look) parts.push(look.label);
  return parts.join(' · ');
}
function outfitManifestHTML() {
  const rows = [];
  const manifestSlots = selection.dress ? ['hair', 'dress', 'shoes'] : ['hair', 'top', 'bottom', 'shoes'];
  for (const k of manifestSlots) {
    const item = CATALOG[k] && CATALOG[k][selection[k]];
    if (!item) continue;
    const swatch = item.spec.color || (item.spec.sky && item.spec.sky[0]) || COLOR_HEX[item.colorKey] || '#ffb3c8';
    const label = (SLOTS.find((s) => s.key === k) || { label: k }).label;
    rows.push(`<li><i style='background:${swatch}'></i><b>${label}</b><span>${item.label}</span></li>`);
  }
  for (const cat of ACCESSORY_CATEGORIES) {
    const id = selection.accessories && selection.accessories[cat.key];
    const item = id && CATALOG.accessory[id];
    if (!item) continue;
    const swatch = item.spec.color || COLOR_HEX[item.colorKey] || '#ffb3c8';
    rows.push(`<li><i style='background:${swatch}'></i><b>${cat.label}</b><span>${item.label}</span></li>`);
  }
  for (const group of Object.keys(MAKEUP)) {
    const opt = MAKEUP[group].options.find((o) => o.id === makeup[group]);
    if (!opt) continue;
    rows.push(`<li><i style='background:${opt.color}'></i><b>${group}</b><span>${opt.label}</span></li>`);
  }
  return `<ul class='manifest'>${rows.join('')}</ul>`;
}
function saveOutfit() {
  if (studio.active) { openPosterPreview(); return; }
  if (!doll) { toast('⚠️ 造型资源未就绪，无法保存'); return; }
  const url = doll.snapshot();
  if (!url) { toast('⚠️ 当前环境不允许导出图片（画布被沙箱隔离）'); return; }
  const img = new Image();
  img.onload = () => {
    const W = 720;
    const H = Math.max(1, Math.round(W * (img.height / img.width)));
    const c = document.createElement('canvas');
    c.width = W; c.height = H + 104;
    const ctx = c.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 0, c.height);
    g.addColorStop(0, '#fff6fb'); g.addColorStop(1, '#ecdcf2');
    ctx.fillStyle = g; ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(img, 0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#4a3556';
    ctx.font = '900 34px system-ui,"PingFang SC",sans-serif';
    ctx.fillText('甜心衣橱 · 我的 3D 造型', W / 2, H + 46);
    ctx.fillStyle = '#8d7391';
    ctx.font = '600 19px system-ui,"PingFang SC",sans-serif';
    ctx.fillText(outfitSummary(), W / 2, H + 78);
    try {
      const a = document.createElement('a');
      a.href = c.toDataURL('image/png'); a.download = `甜心衣橱-${Date.now()}.png`; a.click();
      audio.photo(); toast('📷 造型已保存到相册');
    } catch { toast('保存失败，请重试'); }
  };
  img.onerror = () => toast('保存失败，请重试');
  img.src = url;
}

// ---------- lifecycle & input ----------
function begin() {
  if (phase === 'loading') {
    phase = 'playing'; el.card.hidden = true; audio.unlock();
  }
}
function debug() { return new URLSearchParams(location.search).has('debug'); }

el.start.addEventListener('click', (e) => { e.stopPropagation(); begin(); });
if (el.startDaily) el.startDaily.addEventListener('click', (e) => { e.stopPropagation(); enterDailyChallenge(); });
el.modeChallenge.addEventListener('click', () => setMode('challenge'));
el.modeFree.addEventListener('click', () => setMode('free'));
if (el.dailyBtn) el.dailyBtn.addEventListener('click', enterDailyChallenge);
if (el.exitDaily) el.exitDaily.addEventListener('click', exitDailyChallenge);
if (el.gachaBtn) el.gachaBtn.addEventListener('click', () => openGacha('box'));
if (el.collectionBtn) el.collectionBtn.addEventListener('click', () => openCollection('sets'));
if (el.closeGacha) el.closeGacha.addEventListener('click', closeGacha);
if (el.closeCollection) el.closeCollection.addEventListener('click', closeCollection);
if (el.gachaOverlay) el.gachaOverlay.querySelectorAll('.m-tab').forEach((b) => b.addEventListener('click', () => { gachaTab = b.dataset.gtab; renderGachaModal(); audio.tab(); }));
if (el.collectionOverlay) el.collectionOverlay.querySelectorAll('.m-tab').forEach((b) => b.addEventListener('click', () => { collectionTab = b.dataset.ctab; renderCollectionModal(); audio.tab(); }));
if (el.studioBtn) el.studioBtn.addEventListener('click', () => toggleStudio());
if (el.closeStudio) el.closeStudio.addEventListener('click', () => toggleStudio(false));
if (el.printPoster) el.printPoster.addEventListener('click', openPosterPreview);
if (el.closePoster) el.closePoster.addEventListener('click', () => { el.posterOverlay.hidden = true; });
if (el.closePosterBtn) el.closePosterBtn.addEventListener('click', () => { el.posterOverlay.hidden = true; });
if (el.downloadPoster) el.downloadPoster.addEventListener('click', downloadPosterPng);
if (el.studioTabs) el.studioTabs.querySelectorAll('.st-tab').forEach((b) => b.addEventListener('click', () => { studioTab = b.dataset.stab; renderStudioOptions(); audio.tab(); }));

el.submit.addEventListener('click', submit);
el.hint.addEventListener('click', giveHint);
if (el.nextRand) el.nextRand.addEventListener('click', randomChallenge);
el.retry.addEventListener('click', retry);
el.next.addEventListener('click', nextChallenge);
el.closeResult.addEventListener('click', () => { el.overlay.hidden = true; result = null; });
el.random.addEventListener('click', shuffle);
el.reset.addEventListener('click', reset);
el.save.addEventListener('click', saveOutfit);
el.mute.addEventListener('click', toggleMute);
el.theme.addEventListener('click', cycleTheme);
el.zoomBtn.addEventListener('click', () => { cycleZoom(); audio.tab(); });
el.resetView.addEventListener('click', () => { resetView(); audio.tab(); });
if (el.toggleDrawer) el.toggleDrawer.addEventListener('click', () => { setDrawerCollapsed(!drawerCollapsed); audio.tab(); });
if (el.challengeToggle) el.challengeToggle.addEventListener('click', (e) => {
  e.stopPropagation(); setChallengeExpanded(!challengeExpanded); audio.tab();
});
const challengeHead = el.challengePanel && el.challengePanel.querySelector('.challenge-head');
if (challengeHead) challengeHead.addEventListener('click', (e) => {
  if (e.target && e.target.id === 'exitDaily') return;
  if (el.challengeToggle && getComputedStyle(el.challengeToggle).display !== 'none') {
    setChallengeExpanded(!challengeExpanded); audio.tab();
  }
});
addEventListener('keydown', (e) => {
  if (['Space', 'Enter'].includes(e.code) && phase === 'loading') { e.preventDefault(); begin(); return; }
  if (e.code === 'Enter' && phase === 'playing' && mode === 'challenge' && el.overlay.hidden && el.gachaOverlay.hidden && el.collectionOverlay.hidden) { e.preventDefault(); submit(); return; }
  if (e.code === 'KeyR') shuffle();
  if (e.code === 'KeyC') reset();
  if (e.code === 'KeyS') saveOutfit();
  if (e.code === 'KeyT') cycleTheme();
  if (e.code === 'KeyM') toggleMute();
  if (e.code === 'KeyH' && mode === 'challenge') giveHint();
  if (e.code === 'KeyZ') cycleZoom();
});
document.addEventListener('visibilitychange', () => { if (document.hidden && audio.ctx) audio.ctx.suspend(); else if (audio.ctx && !audio.muted) audio.ctx.resume(); });

let last = performance.now();
function frame(now) {
  last = now; frames++;
  if (now - fpsT > 1000) { fps = frames; frames = 0; fpsT = now; }
  tick++;
  if (doll) doll.render();
  if (debug()) {
    const st = doll ? doll.stats() : null;
    el.hud.textContent = `fps ${fps} · tick ${tick} · ${outfits} outfits · layers ${st ? st.layers : 0}`;
  }
  requestAnimationFrame(frame);
}

// ---------- test hook ----------
window.__omGame = {
  getState() {
    return {
      selfId: 'player-1',
      players: { 'player-1': { connected: true, x: 0, z: 0 } },
      phase, result: terminal,
      outfitResult: result ? { ...result } : null,
      selection: { ...selection, accessories: { ...selection.accessories } },
      accessories: { ...selection.accessories },
      seasonFilter, accCat, challengeOrder: [...challengeOrder], orderPos,
      isDailyMode, daily: { ...daily, dates: [...daily.dates] },
      diamonds, unlockedGacha: [...unlockedGacha], unlockedStudio: [...unlockedStudio],
      claimedSets: [...claimedSets], claimedAchievements: [...claimedAchievements], activeTitle,
      studio: { ...studio, stickers: [...studio.stickers] },
      makeup: { ...makeup }, activeSlot, theme, mode, challengeIndex,
      challengeId: challenge().id, unlocked, badges: [...badges], bestScores: { ...bestScores },
      revealedHint, outfits, muted: audio.muted,
      dollReady: !!(doll && doll.ready), dollError,
      clientVersion: CLIENT_VERSION, lastAction: actionLog[actionLog.length - 1] || null,
      actionLog: actionLog.slice(-12),
    };
  },
  getStats() {
    const entities = Object.values(CATALOG).reduce((n, g) => n + Object.keys(g).length, 0);
    const makeupOptions = Object.values(MAKEUP).reduce((n, g) => n + g.options.length, 0);
    const current = scoreOutfit(selection, makeup, challenge());
    const st = doll ? doll.stats() : { fps: 0, layers: 0, calls: 0, loaded: 0 };
    return {
      fps: st.fps || fps, tick, entities, makeupOptions, currentScore: current.total,
      badges: badges.length, layers: st.layers, drawCalls: st.calls, dollReady: !!(doll && doll.ready),
      faceWarp: !!(st && st.faceWarp), makeupGroups: Object.keys(MAKEUP).length,
      diamonds, unlockedGachaCount: unlockedGacha.length,
    };
  },
  sendAction(action) {
    if (phase === 'loading' && action?.type !== 'daily') begin();
    if (!action || typeof action !== 'object') return;
    actionLog.push({ t: action.type, keys: Object.keys(action).join(','), v: JSON.stringify(action).slice(0, 160) });
    if (actionLog.length > 40) actionLog.shift();
    switch (action.type) {
      case 'wear': wear(action.slot, action.id); break;
      case 'clearAccessory': clearAccessoryCat(action.cat || accCat); break;
      case 'season': if (SEASONS.some((s) => s.key === action.season)) { seasonFilter = action.season; paintItems(); } break;
      case 'accCat': if (ACCESSORY_CATEGORIES.some((c) => c.key === action.cat)) { accCat = action.cat; paintItems(); } break;
      case 'makeup': applyMakeup(action.group, action.id); break;
      case 'makeupTab':
        if (action.family && MAKEUP_FAMILIES.some((f) => f.key === action.family)) {
          makeupFamily = action.family;
          makeupGroup = MAKEUP_FAMILIES.find((f) => f.key === action.family).groups[0];
        }
        if (action.group && MAKEUP[action.group]) { makeupGroup = action.group; makeupFamily = familyOf(action.group); }
        vanitySlot = 'makeup'; activeSlot = 'makeup';
        setDrawerCollapsed(false); syncMobilePanel(); paintTabs(); paintItems(); break;
      case 'tab': if (SLOTS.some((s) => s.key === action.slot)) selectSlot(action.slot, true); break;
      case 'random': shuffle(); break;
      case 'randomChallenge': randomChallenge(); break;
      case 'daily': enterDailyChallenge(); break;
      case 'exitDaily': exitDailyChallenge(); break;
      case 'openGacha': openGacha(action.tab || 'box'); break;
      case 'gachaDraw': doBlindBoxDraw(); break;
      case 'redeemDirect': doRedeemDirect(action.slot, action.id); break;
      case 'openCollection': openCollection(action.tab || 'sets'); break;
      case 'claimSet': claimSetReward(action.id); break;
      case 'claimAchievement': claimAchievement(action.id); break;
      case 'equipTitle': equipTitle(action.title); break;
      case 'studio': toggleStudio(action.open !== undefined ? !!action.open : true); break;
      case 'unlockStudio': unlockStudioItem(action.kind, action.id); break;
      case 'exportPoster': openPosterPreview(); break;
      case 'reset': reset(); break;
      case 'theme': if (THEMES[action.theme]) { theme = action.theme; applyTheme(); save(); } break;
      case 'mute': toggleMute(); break;
      case 'mode': setMode(action.mode || action.value); break;
      case 'level': setLevel(action); break;
      case 'challenge': setLevel(action); break;
      case 'submit': submit(); break;
      case 'hint': giveHint(); break;
      case 'retry': retry(); break;
      case 'next': nextChallenge(); break;
      case 'close':
        el.overlay.hidden = true; result = null;
        closeGacha(); closeCollection();
        if (el.posterOverlay) el.posterOverlay.hidden = true;
        break;
      case 'zoom': cycleZoom(); break;
      case 'view': setStageView(action.view === 'face' ? 'face' : 'full'); break;
      case 'resetView': resetView(); break;
      case 'begin': begin(); break;
      default: break;
    }
  },
  runSelfTests() {
    const missing = Object.keys(CATALOG).filter((k) => {
      if (k === 'dress') return selection.dress !== null && selection.dress !== undefined && !CATALOG.dress[selection.dress];
      if (k === 'accessory') {
        const acc = selection.accessories;
        if (!acc || typeof acc !== 'object') return true;
        return ACCESSORY_CATEGORIES.some((c) => {
          const val = acc[c.key];
          return val !== null && val !== undefined && (!CATALOG.accessory[val] || accessoryCategoryOf(val) !== c.key);
        });
      }
      return !selection[k] || !CATALOG[k][selection[k]];
    }).map((k) => k);
    const st = doll ? doll.stats() : null;
    const sceneOk = !!(doll && doll.ready && st && st.layers >= 4);
    const makeupMissing = Object.keys(MAKEUP).filter((g) => !makeup[g] || !MAKEUP[g].options.some((o) => o.id === makeup[g]));
    const makeupShapeGroups = Object.keys(MAKEUP).filter((g) => MAKEUP[g].kind === 'shape');
    const shapeKitOk = makeupShapeGroups.length >= 5
      && makeupShapeGroups.every((g) => MAKEUP[g].options.length >= 2 && MAKEUP[g].options.every((o) => o.shape || 'preset' in o));
    const faceWarpField = !!st && Object.prototype.hasOwnProperty.call(st, 'faceWarp');
    const challengesValid = CHALLENGES.length >= 6 && CHALLENGES.every((c) => c.visibleTags.length === 2 && TAGS[c.hiddenTag] && c.palette.length >= 3 && c.target > 0 && !!c.season);
    const a = scoreOutfit(selection, makeup, challenge()), b = scoreOutfit(selection, makeup, challenge());
    const scoreDeterministic = JSON.stringify(a) === JSON.stringify(b);
    const scoreRange = a.total >= 0 && a.total <= 100 && a.stars >= 1 && a.stars <= 5;
    const modeValid = ['challenge', 'free'].includes(mode);
    const phaseValid = ['loading', 'playing'].includes(phase);
    const resultContract = terminal === null || ['win', 'loss'].includes(terminal);
    const totalItems = Object.values(CATALOG).reduce((n, g) => n + Object.keys(g).length, 0);
    return {
      wardrobeValid: { pass: missing.length === 0, detail: missing.length ? `invalid: ${missing.join(',')}` : `${totalItems} items across ${Object.keys(CATALOG).length} slots` },
      sceneRendered: { pass: sceneOk, detail: st ? `${st.layers} paper-doll layers / ${st.loaded} assets loaded / view=${st.view}` : `assets unavailable${dollError ? `: ${dollError}` : ''}` },
      makeupValid: { pass: makeupMissing.length === 0, detail: makeupMissing.length ? `invalid: ${makeupMissing.join(',')}` : `${Object.keys(MAKEUP).length} makeup groups applied` },
      shapeKitValid: { pass: shapeKitOk, detail: `${makeupShapeGroups.length} shape groups (${makeupShapeGroups.join('/')}) — 脸型/眼型/眉型/唇型/表情/换脸` },
      faceWarpReady: { pass: faceWarpField, detail: st ? `warp=${st.faceWarp ? 'active' : 'idle'}${st.shape ? ' key=' + st.shape : ''}` : 'doll unavailable' },
      challengesValid: { pass: challengesValid, detail: `${CHALLENGES.length} challenges with visible + hidden tags` },
      scoreDeterministic: { pass: scoreDeterministic, detail: `score=${a.total}` },
      scoreRange: { pass: scoreRange, detail: `${a.total} pts / ${a.stars} stars` },
      modeValid: { pass: modeValid, detail: `mode=${mode}` },
      phaseValid: { pass: phaseValid, detail: `phase=${phase}` },
      resultContract: { pass: resultContract, detail: terminal ? `result='${terminal}' (all ${CHALLENGES.length} challenges cleared)` : 'result=null (no terminal state; outcome in outfitResult)' },
    };
  },
};

// ---------- boot ----------
load(); applyTheme(); setMode(mode); initDoll(); updateHud(); refreshEconomyUI();
el.mute.textContent = audio.muted ? '🔇' : '🔊';
document.title = '甜心衣橱 · 3D 高定搭配挑战';
document.documentElement.dataset.orientation = 'portrait';
if (new URLSearchParams(location.search).has('autostart')) begin();
requestAnimationFrame(frame);
