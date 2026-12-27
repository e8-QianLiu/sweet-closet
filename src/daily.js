// 每日主题限定委托 —— 12 套四季氛围限定主题，按本地日期确定性刷新。
export const DAILY_REWARD = 80;

export const DAILY_POOL = [
  {
    id: 'daily_sakura', title: '樱花茶歇限定', scene: '樱雨露台', season: 'spring',
    story: '今日限定！春风拂过粉樱树梢，来一套温柔又清新的午后茶歇造型。',
    visibleTags: ['sweet', 'fresh'], hiddenTag: 'elegant',
    palette: ['pink', 'white', 'green'], forbidden: ['sporty'],
    target: 80, badge: '樱花印记',
    hint: '柔粉与纯净白色最衬花影，别忘了带点温婉气质。',
  },
  {
    id: 'daily_campus', title: '春日社团招新', scene: '林荫大道', season: 'spring',
    story: '今日限定！学生会邀请你当形象大使，清爽学院风让你回头率满分。',
    visibleTags: ['preppy', 'cute'], hiddenTag: 'fresh',
    palette: ['blue', 'white', 'amber'], forbidden: ['glam'],
    target: 80, badge: '新芽印记',
    hint: '避免过于隆重，像初春阳光一样干净活泼。',
  },
  {
    id: 'daily_gallery', title: '美术馆画展日', scene: '玻璃穹顶', season: 'spring',
    story: '今日限定！新锐插画展开幕，知性静谧的穿搭最适合在画前合影。',
    visibleTags: ['elegant', 'calm'], hiddenTag: 'dreamy',
    palette: ['purple', 'white', 'black'], forbidden: ['sporty'],
    target: 82, badge: '画框印记',
    hint: '低调高级的紫色或黑白配色，加一点诗意浪漫。',
  },
  {
    id: 'daily_breeze', title: '初夏薄荷野餐', scene: '临海草坪', season: 'summer',
    story: '今日限定！汽水冰块与海风，清爽元气的夏装就是今日最佳答案。',
    visibleTags: ['fresh', 'cute'], hiddenTag: 'sporty',
    palette: ['green', 'blue', 'white'], forbidden: ['glam'],
    target: 80, badge: '薄荷印记',
    hint: '别穿厚重礼服，轻便能奔跑的元气单品最合适。',
  },
  {
    id: 'daily_sunset', title: '落日海滨派对', scene: '橘子海湾', season: 'summer',
    story: '今日限定！晚霞染红海平面，戴上墨镜迎接夏日海岸音乐派对。',
    visibleTags: ['glam', 'fresh'], hiddenTag: 'sporty',
    palette: ['amber', 'red', 'white'], forbidden: ['calm'],
    target: 82, badge: '晚霞印记',
    hint: '暖金和亮色系更上镜，活力感拉满别太拘谨。',
  },
  {
    id: 'daily_starry', title: '仲夏夜游园会', scene: '星灯集市', season: 'summer',
    story: '今日限定！烟火与灯笼亮起，需要一套像夏夜银河般闪耀的甜美造型。',
    visibleTags: ['dreamy', 'sweet'], hiddenTag: 'cute',
    palette: ['purple', 'pink', 'gold'], forbidden: ['cozy'],
    target: 82, badge: '星火印记',
    hint: '别太随意休闲，加点星星与丝带的俏皮光感。',
  },
  {
    id: 'daily_latte', title: '秋日咖啡探店', scene: '复古街角', season: 'autumn',
    story: '今日限定！焦糖玛奇朵配格纹毛呢，拍出氛围感十足的秋日穿搭大片。',
    visibleTags: ['cozy', 'preppy'], hiddenTag: 'sweet',
    palette: ['amber', 'white', 'red'], forbidden: ['sporty'],
    target: 82, badge: '咖啡印记',
    hint: '暖棕与奶油色很契合秋光，加一抹甜美配饰更好看。',
  },
  {
    id: 'daily_moon', title: '中秋月影雅集', scene: '竹影庭院', season: 'autumn',
    story: '今日限定！银月高悬庭院，一袭温婉古风或仙气长裙正合今宵。',
    visibleTags: ['elegant', 'calm'], hiddenTag: 'sweet',
    palette: ['green', 'blue', 'gold'], forbidden: ['sporty'],
    target: 84, badge: '桂月印记',
    hint: '清雅端庄，带点温润珠宝与柔和甜意。',
  },
  {
    id: 'daily_opera', title: '秋夜歌剧院', scene: '金色包厢', season: 'autumn',
    story: '今日限定！交响乐即将奏响，华丽丝绒与璀璨珠宝是今夜的主角。',
    visibleTags: ['glam', 'elegant'], hiddenTag: 'dreamy',
    palette: ['black', 'gold', 'red'], forbidden: ['sporty'],
    target: 84, badge: '音阶印记',
    hint: '经典黑金酒红最显高级，别忘了营造梦幻气场。',
  },
  {
    id: 'daily_firstsnow', title: '初雪许愿日', scene: '落雪钟楼', season: 'winter',
    story: '今日限定！今年第一场雪落下，毛茸茸的冬装与暖白围巾最配许愿时刻。',
    visibleTags: ['cozy', 'sweet'], hiddenTag: 'cute',
    palette: ['white', 'pink', 'amber'], forbidden: ['glam'],
    target: 82, badge: '初雪印记',
    hint: '软糯保暖又乖巧可爱，别太冷硬隆重。',
  },
  {
    id: 'daily_christmas', title: '红绒圣诞市集', scene: '圣诞树下', season: 'winter',
    story: '今日限定！铃铛声里飘着热红酒香气，酒红丝绒配奶油白毛边超应景。',
    visibleTags: ['sweet', 'dreamy'], hiddenTag: 'elegant',
    palette: ['red', 'white', 'gold'], forbidden: ['sporty'],
    target: 84, badge: '冬铃印记',
    hint: '红白金是圣诞定番，优雅中带着童话般的梦幻感。',
  },
  {
    id: 'daily_iceball', title: '冰晶冬夜舞会', scene: '水晶宫殿', season: 'winter',
    story: '今日限定！冰雪女王的邀请函已送达，星钻配饰与渐变裙摆定能惊艳全场。',
    visibleTags: ['dreamy', 'glam'], hiddenTag: 'elegant',
    palette: ['blue', 'purple', 'white'], forbidden: ['sporty'],
    target: 86, badge: '冰晶印记',
    hint: '蓝紫星河配色加璀璨水晶发饰，高贵又梦幻。',
  },
];

export function todayKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function hashDate(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function getDailyChallenge(dateKey = todayKey()) {
  const idx = hashDate(String(dateKey)) % DAILY_POOL.length;
  return { ...DAILY_POOL[idx], dateKey, isDaily: true };
}

export function isCheckedInToday(dailyState, dateKey = todayKey()) {
  return !!(dailyState && Array.isArray(dailyState.dates) && dailyState.dates.includes(dateKey));
}

function prevDayKey(dateKey) {
  const [y, m, d] = dateKey.split('-').map((n) => parseInt(n, 10));
  const dt = new Date(y, (m || 1) - 1, (d || 1) - 1);
  return todayKey(dt);
}

export function computeStreak(dates, dateKey = todayKey()) {
  if (!Array.isArray(dates) || !dates.length) return 0;
  const set = new Set(dates);
  let cur = set.has(dateKey) ? dateKey : prevDayKey(dateKey);
  if (!set.has(cur)) return 0;
  let count = 0;
  while (set.has(cur)) {
    count++;
    cur = prevDayKey(cur);
  }
  return count;
}

export function recordDailyWin(dailyState, score, dateKey = todayKey()) {
  const prev = dailyState && typeof dailyState === 'object' ? dailyState : { dates: [], streak: 0, bestByDate: {} };
  const dates = Array.isArray(prev.dates) ? [...new Set(prev.dates)] : [];
  const bestByDate = { ...(prev.bestByDate || {}) };
  const firstToday = !dates.includes(dateKey);
  if (firstToday) dates.push(dateKey);
  bestByDate[dateKey] = Math.max(bestByDate[dateKey] || 0, score);
  const streak = computeStreak(dates, dateKey);
  return {
    firstToday,
    reward: firstToday ? DAILY_REWARD : 0,
    nextState: { dates, streak, bestByDate },
  };
}
