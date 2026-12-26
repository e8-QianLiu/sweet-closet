// Sweet Closet 3D — challenge + free dress-up client with a 3D anime paper-doll avatar.
import { createDoll } from './src/doll.js';
import {
  CATALOG, SLOTS, DEFAULT_SELECTION, DEFAULT_MAKEUP, MAKEUP, MAKEUP_FAMILIES, COLOR_HEX, resolveMakeup, LAYER_IDS,
  LEFT_SLOTS, RIGHT_SLOTS, RAIL_STYLE, thumbFor,
} from './src/wardrobe3d.js';
import { CHALLENGES, TAGS } from './src/challenges.js';
import { scoreOutfit, suggestItems, suggestLipstick } from './src/scoring.js';
import { GameAudio } from './src/audio.js';

const $ = (s) => document.querySelector(s);
const el = {
  game: $('#game'), stage: $('#stage'), canvas: $('#scene'),
  closetTabs: $('#closetTabs'), closetItems: $('#closetItems'),
  vanityTabs: $('#vanityTabs'), vanityItems: $('#vanityItems'),
  submit: $('#submit'), hint: $('#hint'), random: $('#random'), reset: $('#reset'), save: $('#save'),
  mute: $('#mute'), theme: $('#theme'), card: $('#card'), start: $('#start'), hud: $('#hud'),
  toast: $('#toast'), sparkle: $('#sparkle'), counter: $('#counter'), fallback: $('#sceneFallback'),
  zoomBtn: $('#zoomBtn'), resetView: $('#resetView'),
  toggleDrawer: $('#toggleDrawer'), mobileTabs: $('#mobileTabs'),
  challengePanel: $('#challengePanel'), challengeToggle: $('#challengeToggle'),
  modeChallenge: $('#modeChallenge'), modeFree: $('#modeFree'),
  levelNo: $('#levelNo'), challengeTitle: $('#challengeTitle'), challengeStory: $('#challengeStory'),
  targetChip: $('#targetChip'), challengeTags: $('#challengeTags'), paletteRow: $('#paletteRow'), hintLine: $('#hintLine'),
  overlay: $('#resultOverlay'), stars: $('#resultStars'), resultTitle: $('#resultTitle'), resultScore: $('#resultScore'),
  breakdown: $('#resultBreakdown'), resultNote: $('#resultNote'), retry: $('#retry'), next: $('#next'), closeResult: $('#closeResult'),
  resultShotWrap: $('#resultShotWrap'), resultManifest: $('#resultManifest'), resultShotDom: $('#resultShotDom'),
};

const THEMES = {
  sweet: { accent: '#a06ad4', accent2: '#ff8fb0', ink: '#4a3556', label: '🍬 甜心' },
  mint:  { accent: '#48a98a', accent2: '#a8e6d0', ink: '#1f5a4a', label: '🌿 薄荷' },
  dusk:  { accent: '#6f63c9', accent2: '#b9a3ef', ink: '#3b3266', label: '🌙 暮光' },
  cream: { accent: '#cf8a44', accent2: '#f6d3a0', ink: '#6a4820', label: '🍮 奶油' },
};
const COLOR_NAME = { pink: '粉', blue: '蓝', purple: '紫', green: '绿', amber: '暖黄', white: '白', black: '黑', red: '红', gold: '金' };
const GLYPH = { dress: '👗', hair: '💇', top: '👚', bottom: '👖', shoes: '👟', accessory: '🎀', makeup: '💄', bg: '🖼️' };
const CONFIG = { sparkleCount: 18, toastMs: 1500 };
const STORE = 'om-sweet-closet-3d-v1';
const CLIENT_VERSION = 'doll-2';
const actionLog = [];

let selection = { ...DEFAULT_SELECTION };
let makeup = { ...DEFAULT_MAKEUP };
let makeupFamily = 'color';
let makeupGroup = '唇色';
// 左栏（衣橱）与右栏（妆造台）各自记住自己的分类 —— 真实衣橱里两边是一直挂着的，
// 不会因为你看了右边就把左边的衣服收起来。
let closetSlot = 'dress';
let vanitySlot = 'accessory';
let activeSlot = 'dress';
let drawerCollapsed = false;
let challengeExpanded = false;
let theme = 'sweet';
let mode = 'challenge';
let challengeIndex = 0;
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
const audio = new GameAudio();

const challenge = () => CHALLENGES[Math.min(challengeIndex, CHALLENGES.length - 1)];

// ---------- persistence ----------
function load() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORE) || '{}');
    if (raw.selection) {
      for (const k of Object.keys(CATALOG)) {
        if (k === 'dress') {
          if (raw.selection.dress === null) selection.dress = null;
          else if (raw.selection.dress && CATALOG.dress[raw.selection.dress]) selection.dress = raw.selection.dress;
        } else if (raw.selection[k] && CATALOG[k][raw.selection[k]]) {
          selection[k] = raw.selection[k];
        }
      }
    }
    if (raw.makeup) for (const g of Object.keys(MAKEUP)) {
      const def = MAKEUP[g];
      if (raw.makeup[g] && def.options.some((o) => o.id === raw.makeup[g])) makeup[g] = raw.makeup[g];
    }
    if (raw.theme && THEMES[raw.theme]) theme = raw.theme;
    if (raw.mode === 'free' || raw.mode === 'challenge') mode = raw.mode;
    if (Number.isInteger(raw.challengeIndex)) challengeIndex = Math.max(0, Math.min(CHALLENGES.length - 1, raw.challengeIndex));
    if (Number.isInteger(raw.unlocked)) unlocked = Math.max(1, Math.min(CHALLENGES.length, raw.unlocked));
    if (Array.isArray(raw.badges)) badges = raw.badges.filter((b) => typeof b === 'string');
    if (raw.bestScores && typeof raw.bestScores === 'object') bestScores = raw.bestScores;
    if (Number.isFinite(raw.outfits)) outfits = raw.outfits;
    if (raw.terminal === 'win') terminal = 'win';
  } catch {}
}
function save() {
  try {
    localStorage.setItem(STORE, JSON.stringify({ selection, makeup, theme, mode, challengeIndex, unlocked, badges, bestScores, outfits, terminal }));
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
  doll.setSelection({
    dress: selection.dress, hair: selection.hair, top: selection.top, bottom: selection.bottom,
    shoes: selection.shoes, accessory: selection.accessory,
  });
  doll.setBackground(specOf('bg'));
  doll.setScene(selection.bg);
  doll.setMakeup(resolveMakeup(makeup));
}

// ---------- render ----------
function applyTheme() {
  const t = THEMES[theme];
  document.documentElement.style.setProperty('--accent', t.accent);
  document.documentElement.style.setProperty('--accent2', t.accent2);
  document.documentElement.style.setProperty('--ink', t.ink);
  el.theme.textContent = t.label;
}
function setMode(next) {
  if (next !== 'challenge' && next !== 'free') return;
  mode = next; result = null; revealedHint = false; hintPick = null;
  setChallengeExpanded(false);
  el.overlay.hidden = true;
  el.game.classList.toggle('mode-challenge', mode === 'challenge');
  el.game.classList.toggle('mode-free', mode === 'free');
  el.modeChallenge.classList.toggle('active', mode === 'challenge');
  el.modeFree.classList.toggle('active', mode === 'free');
  el.modeChallenge.setAttribute('aria-selected', String(mode === 'challenge'));
  el.modeFree.setAttribute('aria-selected', String(mode === 'free'));
  renderChallenge(); syncMobilePanel(); paintTabs(); paintItems(); save(); audio.tab();
}
function renderChallenge() {
  const c = challenge();
  el.levelNo.textContent = String(challengeIndex + 1).padStart(2, '0');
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
  // 选中妆容 → 切到妆造台特写；换配饰时若本来在看脸则保留特写；
  // 切回衣服/发型/场景时自动回到全身视图，避免手机端卡在脸部放大。
  if (key === 'makeup') { setStageView('face'); flashDragHint(); }
  else if (key === 'accessory') { hideDragHint(); if (!wasFace) setStageView('full'); }
  else { hideDragHint(); setStageView('full'); }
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
// 引导条只在切到「妆容」时闪一下，不长期占着舞台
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
  // 左右两栏各管各的分类：点哪边的标签，就只切换那一栏的货品，
  // 另一栏保持原样 —— 就像真的站在衣橱前，左边挂着衣服，右边摆着妆造。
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

// 单品图例：直接显示与预览同像素的真实缩略图，一眼可见效果，无需逐个试穿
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

  for (const [id, item] of Object.entries(CATALOG[slot])) {
    const b = document.createElement('button');
    const isChosen = slot === 'dress'
      ? selection.dress === id
      : (slot === 'top' || slot === 'bottom')
        ? (!selection.dress && selection[slot] === id)
        : selection[slot] === id;
    b.className = 'garment' + (isChosen ? ' chosen' : '') + (hintPick === id ? ' hint' : '');
    b.dataset.id = id;
    b.setAttribute('aria-label', `${slot}：${item.label}`);
    const swatch = item.spec.color || (item.spec.sky && item.spec.sky[0]) || COLOR_HEX[item.colorKey] || '#ffb3c8';
    b.style.setProperty('--chip', swatch);
    const tagText = slot === 'dress' && item.spec.style
      ? `${item.spec.style} · ${TAGS[item.tags[0]] || item.tags[0]}`
      : item.tags.slice(0, 2).map((t) => TAGS[t] || t).join(' · ');
    const img = document.createElement('img');
    img.src = thumbFor(slot, id);
    img.alt = item.label;
    img.loading = 'lazy';
    img.decoding = 'async';
    // 缩略图缺失时降级为纯色卡，不留空白
    img.addEventListener('error', () => { img.style.display = 'none'; b.classList.add('no-thumb'); });
    b.appendChild(img);
    const lab = document.createElement('span');
    lab.className = 'item-label';
    lab.textContent = item.label;
    b.appendChild(lab);
    const tg = document.createElement('span');
    tg.className = 'item-tags';
    tg.textContent = tagText || '经典款';
    b.appendChild(tg);
    b.addEventListener('click', () => wear(slot, id));
    host.appendChild(b);
  }
}

// 场景：实景缩略图（与舞台背景同款，图片加载失败时回退渐变色卡）
function paintBackgrounds(host) {
  for (const [id, item] of Object.entries(CATALOG.bg)) {
    const b = document.createElement('button');
    b.className = 'bg-card' + (selection.bg === id ? ' chosen' : '');
    b.dataset.id = id;
    b.setAttribute('aria-label', `场景：${item.label}`);
    const sky = item.spec.sky || ['#ffd7e8', '#ffb3cd'];
    const floor = item.spec.floor || '#ffeaf3';
    b.innerHTML = `<span class='bg-sky' style='background:linear-gradient(180deg,${sky[0]},${sky[1]||sky[0]} 74%,${floor})'></span>`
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
  // 第一层：色彩 / 五官 / 表情
  const famRow = document.createElement('div');
  famRow.className = 'mk-group mk-fams';
  const curFam = MAKEUP_FAMILIES.find((f) => f.key === makeupFamily) || MAKEUP_FAMILIES[0];
  if (!curFam.groups.includes(makeupGroup)) makeupGroup = curFam.groups[0];
  for (const f of MAKEUP_FAMILIES) {
    const b = document.createElement('button');
    b.className = 'mk-tab mk-fam' + (f.key === curFam.key ? ' active' : '');
    b.textContent = f.label;
    b.setAttribute('aria-label', `妆造类别：${f.label}`);
    b.addEventListener('click', () => {
      makeupFamily = f.key; makeupGroup = f.groups[0]; audio.tab(); paintItems();
    });
    famRow.appendChild(b);
  }
  host.appendChild(famRow);

  // 第二层：该类别下的细分（瞳色/唇色/… 或 脸型/眼型/眉型/唇型）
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

  // 第三层：色号（圆形色块）或 形变选项（胶囊按钮，带说明）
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

  // 当前选中项说明：让玩家知道这个选项改变了什么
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
function wear(slot, id) {
  if (slot === 'dress' && (id === null || id === 'none')) {
    if (!selection.dress) { audio.tab(); return true; }
    selection.dress = null; outfits++; hintPick = null;
    syncDoll(); paintItems(); updateHud(); save();
    audio.tab(); toast('已脱下套装，恢复上下装搭配');
    return true;
  }
  if (!CATALOG[slot] || !CATALOG[slot][id]) return false;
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
  } else {
    if (selection[slot] === id) { audio.tab(); return true; }
    selection[slot] = id;
  }
  outfits++; hintPick = null;
  syncDoll(); paintItems(); updateHud(); save();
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
    // 一键换脸：把预设里的脸型/五官/表情/色号整套换掉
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
    // 手动调整任一五官/色号后，就不再是整套预设脸
    if (group !== '换脸' && MAKEUP['换脸']) makeup['换脸'] = 'original';
  }
  if (!changed) { audio.tab(); return true; }
  outfits++;
  if (doll) doll.setMakeup(resolveMakeup(makeup));
  paintItems(); updateHud(); save();
  popSparkles(); audio.dress();
  return true;
}
function shuffle() {
  const useDress = !!(CATALOG.dress && Math.random() < 0.5);
  for (const k of Object.keys(CATALOG)) {
    if (k === 'dress') continue;
    const keys = Object.keys(CATALOG[k]);
    selection[k] = keys[Math.floor(Math.random() * keys.length)];
  }
  if (useDress) {
    const dk = Object.keys(CATALOG.dress);
    selection.dress = dk[Math.floor(Math.random() * dk.length)];
  } else {
    selection.dress = null;
  }
  for (const g of Object.keys(MAKEUP)) {
    const opts = MAKEUP[g].options;
    makeup[g] = opts[Math.floor(Math.random() * opts.length)].id;
  }
  if (makeup['换脸']) makeup['换脸'] = 'original';   // 随机五官后不再标记为整套预设脸
  outfits++; hintPick = null;
  syncDoll(); paintItems(); updateHud(); save();
  popSparkles(); audio.shuffle(); toast('✨ 随机搭配完成');
}
function reset() {
  selection = { ...DEFAULT_SELECTION }; makeup = { ...DEFAULT_MAKEUP }; outfits++; hintPick = null;
  syncDoll(); paintItems(); updateHud(); save(); audio.reset(); toast('已恢复初始造型');
}
function cycleTheme() {
  const keys = Object.keys(THEMES);
  theme = keys[(keys.indexOf(theme) + 1) % keys.length];
  applyTheme(); save(); audio.tab(); toast(`主题：${THEMES[theme].label.replace(/^\S+\s/, '')}`);
}
function toggleMute() {
  audio.setMuted(!audio.muted);
  el.mute.textContent = audio.muted ? '🔇' : '🔊';
  el.mute.setAttribute('aria-label', audio.muted ? '开启声音' : '静音');
}
function giveHint() {
  const c = challenge();
  revealedHint = true;
  const suggestion = suggestItems(c);
  hintPick = activeSlot === 'makeup' ? suggestLipstick(c) : (suggestion[activeSlot] || null);
  renderChallenge(); paintItems(); save(); audio.hint();
  const label = activeSlot === 'makeup'
    ? (MAKEUP['唇色'].options.find((o) => o.id === hintPick)?.label || '试试别的色号')
    : (CATALOG[activeSlot][hintPick]?.label || '试试别的单品');
  toast(`提示：${TAGS[c.hiddenTag]} · ${SLOTS.find((s) => s.key === activeSlot).label}选「${label}」`);
}
function submit() {
  if (mode !== 'challenge') return;
  const c = challenge();
  const score = scoreOutfit(selection, makeup, c);
  result = { ...score, challengeId: c.id, target: c.target };
  revealedHint = true;
  bestScores[c.id] = Math.max(bestScores[c.id] || 0, score.total);
  if (score.passed) {
    if (!badges.includes(c.badge)) badges.push(c.badge);
    unlocked = Math.max(unlocked, Math.min(CHALLENGES.length, challengeIndex + 2));
    // Only a fully cleared run is a terminal state — everything else keeps playing,
    // so `phase` stays 'playing' and the harness never misreads the outfit score as a phase.
    if (challengeIndex === CHALLENGES.length - 1 && unlocked >= CHALLENGES.length) terminal = 'win';
    audio.win(); popSparkles();
  } else audio.fail();
  save(); showResult();
}
function showResult() {
  const r = result;
  const c = CHALLENGES.find((x) => x.id === r.challengeId) || challenge();
// 结算页的「搭配效果图」用内嵌渲染画布实现（只渲染不导出像素）：
// 在 CSP sandbox 造成的不透明源下 canvas 被污染、无法 toDataURL，但依然可以正常显示。
const preview = doll && doll.previewCanvas ? doll.previewCanvas('full', 236, 352) : null;
if (el.resultShotDom) { el.resultShotDom.innerHTML = ''; if (preview) el.resultShotDom.appendChild(preview); }
if (el.resultShotWrap) el.resultShotWrap.hidden = !preview;
if (el.resultManifest) { el.resultManifest.hidden = !!preview; el.resultManifest.innerHTML = preview ? '' : outfitManifestHTML(); }
  el.stars.textContent = '★'.repeat(r.stars) + '☆'.repeat(5 - r.stars);
  el.resultTitle.textContent = r.passed ? '挑战成功' : '还差一点';
  el.resultScore.innerHTML = `${r.total} <small>/ 目标 ${c.target}</small>`;
  const b = r.breakdown;
  const bar = (label, value) => `<div class='bar-row'><span>${label}</span><span class='bar'><i style='width:${Math.max(0, Math.min(100, value))}%'></i></span><span>${value}</span></div>`;
  el.breakdown.innerHTML = bar('主题', b.theme) + bar('配色', b.color) + bar('完整', b.completeness) +
    `<div class='bar-row'><span>套装</span><span>+${b.setBonus}</span><span></span></div>` +
    `<div class='bar-row'><span>扣分</span><span>${b.penalty}</span><span></span></div>`;
  el.resultNote.textContent = `隐藏属性是「${TAGS[c.hiddenTag]}」。${r.passed ? `获得「${c.badge}」！` : c.hint}`;
  const hasNext = r.passed && challengeIndex + 1 < CHALLENGES.length && unlocked > challengeIndex + 1;
  el.next.hidden = !hasNext;
  el.retry.textContent = r.passed ? '再玩一次' : '再试一次';
  el.overlay.hidden = false;
}
function retry() {
  el.overlay.hidden = true; result = null;
  revealedHint = true; renderChallenge(); audio.tab();
}
function nextChallenge() {
  if (challengeIndex + 1 >= CHALLENGES.length || unlocked <= challengeIndex + 1) return;
  challengeIndex++; result = null; revealedHint = false; hintPick = null;
  setChallengeExpanded(false);
  el.overlay.hidden = true;
  renderChallenge(); paintTabs(); paintItems(); save(); audio.star();
  toast(`新委托：${challenge().title}`);
}
// Accepts a level switch from the test hook in several shapes:
// {index|level|idx|challengeIndex|value:<number|"number">} or {id|challengeId:<challenge id>}
function setLevel(action) {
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

// ---------- 镜头控制（全身 ⇄ 妆造台） ----------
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
  const summarySlots = selection.dress ? ['hair', 'dress', 'shoes', 'accessory'] : ['hair', 'top', 'bottom', 'shoes', 'accessory'];
  for (const k of summarySlots) {
    const item = CATALOG[k][selection[k]];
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

// 快照不可用时的替代展示：逐件列出造型与妆容（带色卡），信息量不打折
function outfitManifestHTML() {
  const rows = [];
  const manifestSlots = selection.dress ? ['hair', 'dress', 'shoes', 'accessory'] : ['hair', 'top', 'bottom', 'shoes', 'accessory'];
  for (const k of manifestSlots) {
    const item = CATALOG[k] && CATALOG[k][selection[k]];
    if (!item) continue;
    const swatch = item.spec.color || (item.spec.sky && item.spec.sky[0]) || COLOR_HEX[item.colorKey] || '#ffb3c8';
    const label = (SLOTS.find((s) => s.key === k) || { label: k }).label;
    rows.push(`<li><i style='background:${swatch}'></i><b>${label}</b><span>${item.label}</span></li>`);
  }
  for (const group of Object.keys(MAKEUP)) {
    const opt = MAKEUP[group].options.find((o) => o.id === makeup[group]);
    if (!opt) continue;
    rows.push(`<li><i style='background:${opt.color}'></i><b>${group}</b><span>${opt.label}</span></li>`);
  }
  return `<ul class='manifest'>${rows.join('')}</ul>`;
}
function saveOutfit() {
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

el.start.addEventListener('click', begin);
el.card.addEventListener('click', begin);
el.modeChallenge.addEventListener('click', () => setMode('challenge'));
el.modeFree.addEventListener('click', () => setMode('free'));
el.submit.addEventListener('click', submit);
el.hint.addEventListener('click', giveHint);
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
if (challengeHead) challengeHead.addEventListener('click', () => {
  if (el.challengeToggle && getComputedStyle(el.challengeToggle).display !== 'none') {
    setChallengeExpanded(!challengeExpanded); audio.tab();
  }
});
addEventListener('keydown', (e) => {
  if (['Space', 'Enter'].includes(e.code) && phase === 'loading') { e.preventDefault(); begin(); return; }
  if (e.code === 'Enter' && phase === 'playing' && mode === 'challenge' && el.overlay.hidden) { e.preventDefault(); submit(); return; }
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
  const dt = now - last; last = now; frames++;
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
      // `result` stays a phase-like string ('win' | null) so the OpenGame playtest
      // harness can read it as a phase; the outfit score payload lives in `outfitResult`.
      phase, result: terminal,
      outfitResult: result ? { ...result } : null,
      selection: { ...selection }, makeup: { ...makeup }, activeSlot, theme, mode, challengeIndex,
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
      faceWarp: !!(st && st.faceWarp),
      makeupGroups: Object.keys(MAKEUP).length,
    };
  },
  sendAction(action) {
    if (phase === 'loading') begin();
    if (!action || typeof action !== 'object') return;
    actionLog.push({ t: action.type, keys: Object.keys(action).join(','), v: JSON.stringify(action).slice(0, 160) });
    if (actionLog.length > 40) actionLog.shift();
    switch (action.type) {
      case 'wear': wear(action.slot, action.id); break;
      case 'makeup': applyMakeup(action.group, action.id); break;
      case 'makeupTab':
        if (action.family && MAKEUP_FAMILIES.some((f) => f.key === action.family)) {
          makeupFamily = action.family;
          makeupGroup = MAKEUP_FAMILIES.find((f) => f.key === action.family).groups[0];
        }
        if (action.group && MAKEUP[action.group]) { makeupGroup = action.group; makeupFamily = familyOf(action.group); }
        vanitySlot = 'makeup'; activeSlot = 'makeup';
        setDrawerCollapsed(false); syncMobilePanel(); paintTabs(); paintItems(); break;
      case 'tab': if (SLOTS.some((s) => s.key === action.slot)) {
        selectSlot(action.slot, true);
      } break;
      case 'random': shuffle(); break;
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
      case 'close': el.overlay.hidden = true; result = null; break;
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
      return !selection[k] || !CATALOG[k][selection[k]];
    }).map((k) => k);
    const st = doll ? doll.stats() : null;
    const sceneOk = !!(doll && doll.ready && st && st.layers >= 4);
    const makeupMissing = Object.keys(MAKEUP).filter((g) => !makeup[g] || !MAKEUP[g].options.some((o) => o.id === makeup[g]));
    const makeupShapeGroups = Object.keys(MAKEUP).filter((g) => MAKEUP[g].kind === 'shape');
    const shapeKitOk = makeupShapeGroups.length >= 5
      && makeupShapeGroups.every((g) => MAKEUP[g].options.length >= 2 && MAKEUP[g].options.every((o) => o.shape || 'preset' in o));
    const faceWarpField = !!st && Object.prototype.hasOwnProperty.call(st, 'faceWarp');
    const challengesValid = CHALLENGES.length === 6 && CHALLENGES.every((c) => c.visibleTags.length === 2 && TAGS[c.hiddenTag] && c.palette.length >= 3 && c.target > 0);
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
load(); applyTheme(); setMode(mode); initDoll(); updateHud();
el.mute.textContent = audio.muted ? '🔇' : '🔊';
document.title = '甜心衣橱 · 3D 主题搭配挑战';
document.documentElement.dataset.orientation = 'portrait';
if (new URLSearchParams(location.search).has('autostart')) begin();
requestAnimationFrame(frame);
