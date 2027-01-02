// 甜心衣橱 · 衣橱目录（与 AI 生成 / 3D 渲染图层一一对应）
// 每个单品都带标签（用于主题挑战评分）、季节标签（四季筛选）与图层文件名（用于纸娃娃渲染）

export const COLOR_HEX = {
  pink: '#ff8fb0', blue: '#6ba8dc', purple: '#a684e0', green: '#7fc79a',
  amber: '#e8bd63', white: '#f6f2f8', black: '#4a3b52', red: '#e46a78', gold: '#e8bd63',
};

export const SEASONS = [
  { key: 'all',    label: '全部' },
  { key: 'spring', label: '🌸 春' },
  { key: 'summer', label: '☀️ 夏' },
  { key: 'autumn', label: '🍁 秋' },
  { key: 'winter', label: '❄️ 冬' },
];

export const SEASON_BADGE = {
  spring: '🌸 春', summer: '☀️ 夏', autumn: '🍁 秋', winter: '❄️ 冬',
};

export const ACCESSORY_CATEGORIES = [
  { key: 'head', label: '头饰' },
  { key: 'ear',  label: '耳饰' },
  { key: 'neck', label: '颈饰' },
  { key: 'face', label: '眼镜·包' },
];

// 三大属性标签集合，每件单品覆盖一组，挑战要求命中其中一组
const DRESS = {
  hanfu:       { label: '青瓷云纱汉服',   tags: ['elegant', 'calm', 'dreamy'],   colorKey: 'green',  collection: 'tea',    color: '#8fd3bd', accent: '#f5efe0', style: '新中式',   seasons: ['spring', 'autumn'] },
  lolita:      { label: '草莓奶油洛丽塔', tags: ['cute', 'sweet', 'dreamy'],     colorKey: 'pink',   collection: 'candy',  color: '#ff9fc2', accent: '#fff6ec', style: '洛丽塔',   seasons: ['spring', 'summer'] },
  gothic:      { label: '暗夜蔷薇哥特裙', tags: ['glam', 'elegant', 'dreamy'],   colorKey: 'black',  collection: 'gala',   color: '#2b2233', accent: '#9e2a47', style: '哥特风',   seasons: ['autumn', 'winter'] },
  floral:      { label: '法式碎花茶歇裙', tags: ['fresh', 'sweet', 'cute'],      colorKey: 'amber',  collection: 'picnic', color: '#f7d88b', accent: '#b7c9f2', style: '法式田园', seasons: ['spring', 'summer'] },
  cyber:       { label: '霓虹机能潮酷套', tags: ['sporty', 'fresh', 'glam'],     colorKey: 'blue',   collection: 'sea',    color: '#2b3248', accent: '#36e2ff', style: '赛博机能', seasons: ['spring', 'summer', 'autumn'] },
  gown:        { label: '星辉梦境晚礼服', tags: ['glam', 'elegant', 'dreamy'],   colorKey: 'purple', collection: 'gala',   color: '#6b56b8', accent: '#e8d8ff', style: '星空礼服', seasons: ['spring', 'autumn', 'winter'] },
  vintage:     { label: '焦糖英伦风衣套', tags: ['preppy', 'cozy', 'elegant'],   colorKey: 'amber',  collection: 'campus', color: '#c48a54', accent: '#5a3e2b', style: '复古学院', seasons: ['autumn', 'winter'] },
  tennis:      { label: '薄荷元气网球套', tags: ['sporty', 'fresh', 'cute'],     colorKey: 'green',  collection: 'sea',    color: '#7bd8b8', accent: '#ffffff', style: '活力运动', seasons: ['spring', 'summer'] },
  silkgrad:    { label: '紫蓝渐变丝绸裙', tags: ['dreamy', 'elegant', 'glam'],   colorKey: 'purple', collection: 'gala',   color: '#a994e8', accent: '#fff7ea', style: '华丽礼服', seasons: ['spring', 'summer', 'autumn'] },
  lemonwhite:  { label: '淡黄白双拼短裙', tags: ['fresh', 'cute', 'sweet'],      colorKey: 'amber',  collection: 'picnic', color: '#f9eb9c', accent: '#ffffff', style: '清新学院', seasons: ['spring', 'summer'] },
  wintercloak:       { label: '雪绒红斗篷冬裙',   tags: ['sweet', 'elegant', 'dreamy'],  colorKey: 'red',    collection: 'gala',   color: '#9e2136', accent: '#fcf6ee', style: '冬日斗篷', seasons: ['winter'], highCollar: true },
  miao:              { label: '银蝶苗族盛装',     tags: ['glam', 'elegant', 'dreamy'],   colorKey: 'blue',   collection: 'gala',   color: '#243458', accent: '#dfe4ee', style: '苗族盛装', seasons: ['spring', 'autumn', 'winter'], highCollar: true },
  tibetan:           { label: '雪域藏锦长袍',     tags: ['elegant', 'glam', 'cozy'],     colorKey: 'red',    collection: 'gala',   color: '#8f1f2f', accent: '#e8bd63', style: '雪域藏服', seasons: ['autumn', 'winter'], highCollar: true },
  dai:               { label: '碧羽傣族孔雀裙',   tags: ['elegant', 'fresh', 'dreamy'],  colorKey: 'green',  collection: 'tea',    color: '#2ea89c', accent: '#e8c468', style: '傣族风情', seasons: ['spring', 'summer'] },
  uyghur:            { label: '石榴艾德莱斯裙',   tags: ['glam', 'sweet', 'fresh'],      colorKey: 'red',    collection: 'candy',  color: '#c82b44', accent: '#f2b94c', style: '西域风情', seasons: ['spring', 'summer', 'autumn'] },
  emeraldgown:       { label: '暗绿丝绸薄纱晚礼服', hideShoes: true, tags: ['elegant', 'glam', 'dreamy'], colorKey: 'green',  collection: 'gala',   color: '#134736', accent: '#e8bd63', style: '华丽礼服', seasons: ['spring', 'autumn', 'winter'] },
  blackballoon:      { label: '黑色花苞连衣裙',   tags: ['glam', 'cute', 'elegant'],     colorKey: 'black',  collection: 'gala',   color: '#221f26', accent: '#4a4452', style: '法式甜酷', seasons: ['spring', 'summer', 'autumn'] },
  redfloral:         { label: '红碎花大圆领白长裙', tags: ['fresh', 'sweet', 'cute'],    colorKey: 'white',  collection: 'picnic', color: '#fbf8f6', accent: '#d94f5c', style: '法式田园', seasons: ['spring', 'summer'] },
  lightdenimoverall: { label: '浅蓝牛仔背带裙套', tags: ['preppy', 'fresh', 'cute'],     colorKey: 'blue',   collection: 'campus', color: '#94b8dc', accent: '#ffffff', style: '青春学院', seasons: ['spring', 'summer', 'autumn'] },
};

const HAIR = {
  twin:  { label: '粉色双马尾',   earCover: 'full',    tags: ['cute', 'fresh', 'sweet'],   colorKey: 'pink',   collection: 'picnic', color: '#f08cb4' },
  long:  { label: '银紫长直发',   earCover: 'full',    tags: ['elegant', 'glam', 'dreamy'], colorKey: 'purple', collection: 'gala',   color: '#c9b6ee' },
  bob:   { label: '深棕波波头',   earCover: 'full',    tags: ['preppy', 'fresh', 'cozy'],   colorKey: 'black',  collection: 'campus', color: '#5b4550' },
  bun:   { label: '亚麻丸子头',   earCover: 'none',    tags: ['elegant', 'sweet', 'calm'],  colorKey: 'amber',  collection: 'tea',    color: '#e0c08a' },
  pony:  { label: '薄荷高马尾',   earCover: 'full',    tags: ['fresh', 'sporty', 'cute'],   colorKey: 'blue',   collection: 'sea',    color: '#8fd8bd' },
  braid: { label: '深蓝侧编发',   earCover: 'none',    tags: ['cute', 'dreamy', 'sweet'],   colorKey: 'amber',  collection: 'candy',  color: '#6f7fc4' },
  hime:        { label: '乌黑姬发直发', earCover: 'full',    tags: ['elegant', 'glam', 'calm'],   colorKey: 'black',  collection: 'tea',    color: '#25222b' },
  wavy:        { label: '蜜糖大波浪卷', earCover: 'full',    tags: ['sweet', 'dreamy', 'glam'],   colorKey: 'amber',  collection: 'candy',  color: '#c88b52' },
  sidepony:    { label: '黑发侧低马尾', earCover: 'none',    tags: ['elegant', 'sweet', 'calm'],  colorKey: 'black',  collection: 'tea',    color: '#221f28' },
  wolfcut:     { label: '酷帅黑鲫鱼头', earCover: 'full',    tags: ['sporty', 'glam', 'fresh'],   colorKey: 'black',  collection: 'sea',    color: '#1e1c24' },
  brownbraids: { label: '咖色双麻花辫', earCover: 'none',    tags: ['cute', 'sweet', 'cozy'],     colorKey: 'amber',  collection: 'picnic', color: '#6b452e' },
};

const TOP = {
  sailor:     { label: '水手领上衣',       tags: ['preppy', 'fresh', 'cozy'],   colorKey: 'blue',   collection: 'campus', color: '#ffffff', accent: '#5b8fd0', seasons: ['spring', 'summer'] },
  knit:       { label: '麻花针织衫',       outerwear: true, tags: ['fresh', 'sporty', 'cute'],   colorKey: 'amber',  collection: 'sea',    color: '#f2c063', accent: '#d99f3c', seasons: ['spring', 'autumn', 'winter'] },
  tee:        { label: '星星印花T',        tags: ['cute', 'fresh', 'sweet'],    colorKey: 'white',  collection: 'picnic', color: '#ffffff', accent: '#ffd166', seasons: ['summer'] },
  blouse:     { label: '雪纺系带衬衫',     tags: ['elegant', 'sweet', 'calm'],  colorKey: 'purple', collection: 'tea',    color: '#e3cdf7', accent: '#b18adf', seasons: ['spring', 'summer'] },
  blazer:     { label: '垫肩学院西装',     outerwear: true, tags: ['elegant', 'glam', 'dreamy'], colorKey: 'black',  collection: 'gala',   color: '#7a3040', accent: '#e8bd63', seasons: ['spring', 'autumn', 'winter'] },
  cami:       { label: '缎面细带吊带',     tags: ['cute', 'dreamy', 'sweet'],   colorKey: 'red',    collection: 'candy',  color: '#c0284a', accent: '#ff9ec4', seasons: ['summer'] },
  hoodie:     { label: '奶蓝连帽卫衣',     outerwear: true, highCollar: true, tags: ['sporty', 'cozy', 'fresh'],   colorKey: 'blue',   collection: 'sea',    color: '#9ec8f0', accent: '#ffffff', seasons: ['spring', 'autumn'] },
  qipao:      { label: '绯红盘扣中式衫',   highCollar: true, tags: ['elegant', 'sweet', 'cute'],  colorKey: 'red',    collection: 'tea',    color: '#c9384a', accent: '#e8bd63', seasons: ['spring', 'autumn'] },
  leather:    { label: '酷黑机车皮夹克',   outerwear: true, tags: ['glam', 'sporty', 'cozy'],    colorKey: 'black',  collection: 'gala',   color: '#2c2934', accent: '#c9c6d4', seasons: ['autumn', 'winter'] },
  cardigan:   { label: '樱花软糯开衫',     outerwear: true, tags: ['sweet', 'cozy', 'calm'],     colorKey: 'pink',   collection: 'picnic', color: '#f9b8cf', accent: '#fff4f8', seasons: ['spring', 'autumn'] },
  creamknit:  { label: '米白针织短毛衣',   outerwear: true, tags: ['cozy', 'sweet', 'calm'],     colorKey: 'white',  collection: 'picnic', color: '#f6efe2', accent: '#dfd2bc', seasons: ['autumn', 'winter'] },
  dollcollar: { label: '浅灰娃娃领衬衫',   tags: ['preppy', 'cute', 'fresh'],   colorKey: 'white',  collection: 'campus', color: '#d4d7de', accent: '#ffffff', seasons: ['spring', 'autumn'] },
  brownzip:   { label: '棕色拉链连帽卫衣', outerwear: true, highCollar: true, tags: ['sporty', 'cozy', 'fresh'],   colorKey: 'amber',  collection: 'campus', color: '#704a33', accent: '#c9ccd4', seasons: ['spring', 'autumn', 'winter'] },
  downjacket: { label: '奶白蓬松羽绒服',   outerwear: true, highCollar: true, tags: ['cozy', 'cute', 'fresh'],     colorKey: 'white',  collection: 'picnic', color: '#f7f2ea', accent: '#d8d2ca', seasons: ['winter'] },
  woolcoat:   { label: '燕麦毛领呢大衣',   outerwear: true, tags: ['elegant', 'cozy', 'calm'],   colorKey: 'amber',  collection: 'campus', color: '#bfa07e', accent: '#fcf6ec', seasons: ['autumn', 'winter'] },
  turtleneck:    { label: '酒红高领麻花毛衣', outerwear: true, highCollar: true, tags: ['elegant', 'cozy', 'sweet'],  colorKey: 'red',    collection: 'tea',    color: '#7e1c30', accent: '#b84054', seasons: ['autumn', 'winter'] },
  icecoat:       { label: '冬季奶蓝毛绒外套', outerwear: true, highCollar: true, tags: ['cozy', 'cute', 'sweet'],     colorKey: 'blue',   collection: 'picnic', color: '#a9cde8', accent: '#ffffff', seasons: ['winter'] },
  stripesweater: { label: '白棕条纹翻领毛衣', tags: ['preppy', 'cozy', 'calm'],   colorKey: 'amber',  collection: 'campus', color: '#f6f2ec', accent: '#8c6244', seasons: ['spring', 'autumn', 'winter'] },
};

const BOTTOM = {
  pleat:       { label: '粉色百褶裙',     tags: ['cute', 'fresh', 'sweet'],    colorKey: 'pink',   collection: 'picnic', color: '#ff9fbe', accent: '#ffffff', seasons: ['spring', 'summer'] },
  denim:       { label: '牛仔短裤',       tags: ['fresh', 'sporty', 'cute'],   colorKey: 'blue',   collection: 'sea',    color: '#6b9fd0', accent: '#3f6f9c', seasons: ['summer'] },
  tutu:        { label: '淡紫蓬蓬裙',     tags: ['cute', 'dreamy', 'sweet'],   colorKey: 'pink',   collection: 'candy',  color: '#e3b6f0', accent: '#ffffff', seasons: ['spring', 'summer'] },
  long:        { label: '酒红长纱裙',     overShoes: true, tags: ['elegant', 'sweet', 'calm'],  colorKey: 'purple', collection: 'tea',    color: '#7e2748', accent: '#efe4ff', seasons: ['spring', 'autumn'] },
  overall:     { label: '工装背带裙',     isOverall: true, tags: ['preppy', 'fresh', 'cozy'],   colorKey: 'green',  collection: 'campus', color: '#6f8f5e', accent: '#e8bd63', seasons: ['spring', 'autumn'] },
  plaid:       { label: '红绿格纹裙',     tags: ['elegant', 'glam', 'dreamy'], colorKey: 'red',    collection: 'gala',   color: '#b03a3a', accent: '#3f7a4a', seasons: ['autumn', 'winter'] },
  mamian:      { label: '黛蓝织金马面裙', overShoes: true, tags: ['elegant', 'calm', 'glam'],   colorKey: 'blue',   collection: 'tea',    color: '#2d4570', accent: '#e8bd63', seasons: ['spring', 'autumn', 'winter'] },
  jeans:       { label: '浅蓝微喇牛仔裤', overShoes: true, tags: ['fresh', 'preppy', 'cozy'],   colorKey: 'blue',   collection: 'picnic', color: '#8ab4dc', accent: '#567fa8', seasons: ['spring', 'autumn', 'winter'] },
  cargo:       { label: '机能工装裤',     overShoes: true, tags: ['sporty', 'cozy', 'fresh'],   colorKey: 'black',  collection: 'sea',    color: '#3b424c', accent: '#9aa4b2', seasons: ['spring', 'autumn', 'winter'] },
  lace:        { label: '奶油蕾丝蛋糕裙', tags: ['sweet', 'cute', 'dreamy'],   colorKey: 'white',  collection: 'candy',  color: '#fff4ec', accent: '#f7c6d4', seasons: ['spring', 'summer'] },
  greypants:   { label: '灰色阔腿长裤',   overShoes: true, tags: ['preppy', 'cozy', 'calm'],    colorKey: 'black',  collection: 'campus', color: '#90959f', accent: '#6b707a', seasons: ['spring', 'autumn', 'winter'] },
  plaidpants:  { label: '黑格纹阔腿裤',   overShoes: true, tags: ['preppy', 'glam', 'cozy'],    colorKey: 'black',  collection: 'gala',   color: '#2b2c33', accent: '#c9ccd4', seasons: ['autumn', 'winter'] },
  starpants:   { label: '奶白星纹棕边裤', overShoes: true, tags: ['cute', 'cozy', 'sweet'],     colorKey: 'white',  collection: 'picnic', color: '#faf3e6', accent: '#8b5a3c', seasons: ['spring', 'autumn', 'winter'] },
  khakipleat:  { label: '卡其色百褶裙',   tags: ['preppy', 'cozy', 'cute'],    colorKey: 'amber',  collection: 'campus', color: '#c4a47a', accent: '#8e6c49', seasons: ['spring', 'summer', 'autumn'] },
  blackpencil: { label: '黑色优雅包臀裙', tags: ['elegant', 'glam', 'calm'],   colorKey: 'black',  collection: 'gala',   color: '#26232f', accent: '#d8b468', seasons: ['spring', 'autumn', 'winter'] },
  tweedskirt:  { label: '焦糖毛呢A字裙',  tags: ['preppy', 'cozy', 'elegant'], colorKey: 'amber',  collection: 'campus', color: '#a8764a', accent: '#f4ebe0', seasons: ['autumn', 'winter'] },
  starryskirt:  { label: '星空渐变百褶纱裙', overShoes: true, gacha: true, rarity: 'SR', price: 90, tags: ['dreamy', 'glam', 'elegant'], colorKey: 'purple', collection: 'gala', color: '#4c3d8f', accent: '#f2d698', seasons: ['spring', 'autumn', 'winter'] },
  graymini:     { label: '浅灰棉质无褶短裙', tags: ['calm', 'preppy', 'cozy'],    colorKey: 'white',  collection: 'campus', color: '#c4c7ce', accent: '#9ea2aa', seasons: ['spring', 'summer', 'autumn'] },
  graymermaid:  { label: '灰色包臀鱼尾长裙', overShoes: true, hideShoes: true, tags: ['elegant', 'glam', 'calm'],   colorKey: 'black',  collection: 'gala',   color: '#7d828c', accent: '#5a5f68', seasons: ['spring', 'autumn', 'winter'] },
  brownculotte: { label: '宽松棕色长裙裤',   overShoes: true, tags: ['cozy', 'calm', 'preppy'],    colorKey: 'amber',  collection: 'tea',    color: '#734e37', accent: '#523624', seasons: ['spring', 'autumn', 'winter'] },
  denimculotte: { label: '牛仔七分裙裤',     overShoes: true, tags: ['fresh', 'sporty', 'cozy'],   colorKey: 'blue',   collection: 'sea',    color: '#5a7ea8', accent: '#3d5a7c', seasons: ['spring', 'summer', 'autumn'] },
};

const SHOES = {
  canvas:      { label: '白色帆布鞋',       tags: ['cute', 'fresh', 'sweet'],    colorKey: 'white',  collection: 'picnic', color: '#ffffff', seasons: ['spring', 'summer', 'autumn'] },
  mary:        { label: '黑色玛丽珍',       tags: ['preppy', 'fresh', 'cozy'],   colorKey: 'black',  collection: 'campus', color: '#3a3340', seasons: ['spring', 'autumn'] },
  sneak:       { label: '拼色运动鞋',       tags: ['fresh', 'sporty', 'cute'],   colorKey: 'blue',   collection: 'sea',    color: '#ff8f6b', seasons: ['spring', 'summer', 'autumn'] },
  boot:        { label: '黑色过膝长靴',     tags: ['elegant', 'sweet', 'calm'],  colorKey: 'purple', collection: 'tea',    color: '#4a3b52', seasons: ['autumn', 'winter'] },
  heel:        { label: '红色细跟高跟',     tags: ['elegant', 'glam', 'dreamy'], colorKey: 'gold',   collection: 'gala',   color: '#c0392f', seasons: ['spring', 'summer', 'autumn'] },
  embroidered: { label: '云纹绣花鞋',       tags: ['elegant', 'calm', 'sweet'],  colorKey: 'green',  collection: 'tea',    color: '#cde6dc', seasons: ['spring', 'autumn'] },
  lolita_shoe: { label: '蝴蝶结玛丽珍',     tags: ['cute', 'sweet', 'dreamy'],   colorKey: 'pink',   collection: 'candy',  color: '#f9a8c4', seasons: ['spring', 'summer'] },
  martin:      { label: '酷黑马丁靴',       tags: ['glam', 'sporty', 'cozy'],    colorKey: 'black',  collection: 'gala',   color: '#2b2832', seasons: ['autumn', 'winter'] },
  brownloaf:   { label: '深棕厚底鞋堆堆袜', tags: ['preppy', 'cozy', 'cute'],    colorKey: 'amber',  collection: 'campus', color: '#54301f', seasons: ['spring', 'autumn', 'winter'] },
  creamheel:   { label: '奶白厚底高跟皮鞋', tags: ['elegant', 'sweet', 'dreamy'], colorKey: 'white', collection: 'candy',  color: '#f3ebdd', seasons: ['spring', 'summer', 'autumn'] },
  snowboot:    { label: '焦糖毛绒雪地靴',   tags: ['cozy', 'cute', 'sweet'],     colorKey: 'amber',  collection: 'picnic', color: '#a86e42', seasons: ['winter'] },
  crystalheel: { label: '水晶丝带芭蕾高跟', gacha: true, rarity: 'SR', price: 90, tags: ['glam', 'elegant', 'dreamy'], colorKey: 'white', collection: 'gala', color: '#dce4f4', seasons: ['spring', 'summer', 'autumn', 'winter'] },
  ethnicboot:  { label: '织金民族绣花靴',   tags: ['elegant', 'glam', 'cozy'],   colorKey: 'red',    collection: 'gala',   color: '#9b1f32', seasons: ['spring', 'autumn', 'winter'] },
};

const ACCESSORY = {
  // 头饰 (head)
  bow:         { label: '粉色大蝴蝶结',     category: 'head', tags: ['cute', 'fresh', 'sweet'],    colorKey: 'pink',  collection: 'picnic', color: '#ff6b8a', seasons: ['spring', 'summer', 'autumn'] },
  berry:       { label: '草莓发箍',         category: 'head', tags: ['fresh', 'sporty', 'cute'],   colorKey: 'red',   collection: 'sea',    color: '#ff5d73', seasons: ['spring', 'summer'] },
  beret:       { label: '黑色羊毛贝雷帽',   category: 'head', tags: ['elegant', 'sweet', 'calm'],  colorKey: 'black', collection: 'tea',    color: '#2f2a38', seasons: ['autumn', 'winter'] },
  crown:       { label: '缀钻小皇冠',       category: 'head', tags: ['elegant', 'glam', 'dreamy'], colorKey: 'gold',  collection: 'gala',   color: '#e8bd63', seasons: ['spring', 'summer', 'autumn', 'winter'] },
  hairpin:     { label: '珍珠步摇发簪',     category: 'head', tags: ['elegant', 'calm', 'dreamy'], colorKey: 'gold',  collection: 'tea',    color: '#ebd08a', seasons: ['spring', 'summer', 'autumn'] },
  headphone:   { label: '霓虹猫耳耳机',     category: 'head', tags: ['sporty', 'fresh', 'cute'],   colorKey: 'blue',  collection: 'sea',    color: '#7be4ff', seasons: ['spring', 'summer', 'autumn', 'winter'] },
  brownband:   { label: '棕色发箍',         category: 'head', tags: ['cozy', 'preppy', 'cute'],    colorKey: 'amber', collection: 'campus', color: '#8a5a3c', seasons: ['spring', 'autumn', 'winter'] },
  silverclip:  { label: '银色小卡子',       category: 'head', tags: ['fresh', 'cute', 'calm'],     colorKey: 'white', collection: 'sea',    color: '#d6dbe6', seasons: ['spring', 'summer', 'autumn', 'winter'] },
  redcap:      { label: '深红色鸭舌帽',     category: 'head', tags: ['sporty', 'fresh', 'glam'],   colorKey: 'red',   collection: 'sea',    color: '#8c1d2c', seasons: ['spring', 'summer', 'autumn'] },
  laceberet:   { label: '蕾丝羽毛白贝雷帽', category: 'head', tags: ['elegant', 'glam', 'dreamy'], colorKey: 'white', collection: 'gala',   color: '#f5f2f7', seasons: ['autumn', 'winter'] },
  earmuff:     { label: '奶白毛绒耳罩',     category: 'head', tags: ['cozy', 'cute', 'sweet'],     colorKey: 'white', collection: 'picnic', color: '#faf3ea', seasons: ['winter'] },
  furhat:      { label: '雪绒冬日帽',       category: 'head', tags: ['elegant', 'cozy', 'sweet'],  colorKey: 'white', collection: 'tea',    color: '#f7f3f0', seasons: ['autumn', 'winter'] },
  starhalo:    { label: '星冠鎏金水晶发饰', category: 'head', gacha: true, rarity: 'SSR', price: 120, tags: ['glam', 'dreamy', 'elegant'], colorKey: 'gold', collection: 'gala', color: '#ecd084', seasons: ['spring', 'summer', 'autumn', 'winter'] },
  miao_crown:  { label: '苗银蝶凤冠',       category: 'head', tags: ['glam', 'elegant', 'dreamy'], colorKey: 'white', collection: 'gala',   color: '#dde3ee', seasons: ['spring', 'summer', 'autumn', 'winter'] },
  uyghur_cap:  { label: '金绣花帽朵帕',     category: 'head', tags: ['sweet', 'glam', 'fresh'],    colorKey: 'red',   collection: 'candy',  color: '#9e1c34', seasons: ['spring', 'summer', 'autumn', 'winter'] },
  // 耳饰 (ear)
  pearl_ear:   { label: '珍珠吊坠耳环',     category: 'ear',  tags: ['elegant', 'sweet', 'calm'],  colorKey: 'white', collection: 'tea',    color: '#f8f3ec', seasons: ['spring', 'summer', 'autumn', 'winter'] },
  star_ear:    { label: '银色星月耳坠',     category: 'ear',  tags: ['dreamy', 'fresh', 'glam'],   colorKey: 'blue',  collection: 'gala',   color: '#dbe2f2', seasons: ['spring', 'summer', 'autumn', 'winter'] },
  heart_ear:   { label: '红宝石爱心耳钉',   category: 'ear',  tags: ['sweet', 'cute', 'glam'],     colorKey: 'red',   collection: 'candy',  color: '#c9223e', seasons: ['spring', 'summer', 'autumn', 'winter'] },
  bow_ear:     { label: '蝴蝶结流苏耳饰',   category: 'ear',  tags: ['cute', 'sweet', 'dreamy'],   colorKey: 'pink',  collection: 'picnic', color: '#f7aec8', seasons: ['spring', 'summer', 'autumn'] },
  goldmoon_ear:{ label: '星月鎏金流苏耳坠', category: 'ear',  gacha: true, rarity: 'SR', price: 90, tags: ['dreamy', 'glam', 'elegant'], colorKey: 'gold', collection: 'gala', color: '#f0cc74', seasons: ['spring', 'summer', 'autumn', 'winter'] },
  miao_ear:    { label: '苗银铃铛流苏耳坠', category: 'ear',  tags: ['elegant', 'glam', 'dreamy'], colorKey: 'white', collection: 'gala',   color: '#dce2ec', seasons: ['spring', 'summer', 'autumn', 'winter'] },
  // 颈饰 (neck)
  pearl_neck:  { label: '珍珠锁骨项链',     category: 'neck', layerPos: 'underHair', isCollarbone: true, tags: ['elegant', 'dreamy', 'calm'], colorKey: 'white', collection: 'gala',   color: '#f7f1e8', seasons: ['spring', 'summer', 'autumn', 'winter'] },
  choker:      { label: '丝绒红钻颈链',     category: 'neck', layerPos: 'underHair', tags: ['glam', 'elegant', 'sweet'],  colorKey: 'black', collection: 'gala',   color: '#2c2230', seasons: ['spring', 'autumn', 'winter'] },
  plaid_scarf: { label: '格纹羊绒围巾',     category: 'neck', layerPos: 'overHair',  tags: ['preppy', 'cozy', 'calm'],    colorKey: 'amber', collection: 'campus', color: '#b47850', seasons: ['autumn', 'winter'] },
  knit_scarf:  { label: '奶白毛绒围巾',     category: 'neck', layerPos: 'overHair',  tags: ['cozy', 'cute', 'sweet'],     colorKey: 'white', collection: 'picnic', color: '#f7f2e8', seasons: ['winter'] },
  crystal_neck:{ label: '海洋星钻双层锁骨链', category: 'neck', layerPos: 'underHair', isCollarbone: true, gacha: true, rarity: 'SSR', price: 120, tags: ['elegant', 'glam', 'dreamy'], colorKey: 'blue', collection: 'gala', color: '#9ed2ff', seasons: ['spring', 'summer', 'autumn', 'winter'] },
  // 眼镜·包 (face)
  glass:       { label: '金丝圆框眼镜',     category: 'face', view: 'face', tags: ['preppy', 'fresh', 'cozy'],   colorKey: 'black', collection: 'campus', color: '#e8bd63', seasons: ['spring', 'summer', 'autumn', 'winter'] },
  sunglass:    { label: '茶色复古墨镜',     category: 'face', view: 'face', tags: ['glam', 'sporty', 'fresh'],   colorKey: 'amber', collection: 'sea',    color: '#7c4e2c', seasons: ['spring', 'summer', 'autumn'] },
  chainbag:    { label: '菱格链条斜挎包',   category: 'face', view: 'full', tags: ['elegant', 'sweet', 'preppy'], colorKey: 'pink', collection: 'candy',  color: '#f5e4de', seasons: ['spring', 'summer', 'autumn', 'winter'] },
  velvetbag:   { label: '酒红丝绒珍珠手包', category: 'face', view: 'full', gacha: true, rarity: 'SR', price: 90, tags: ['elegant', 'sweet', 'glam'], colorKey: 'red', collection: 'gala', color: '#8f1e36', seasons: ['spring', 'autumn', 'winter'] },
};

const BG = {
  heart:   { label: '粉心甜品屋', tags: ['cute', 'fresh', 'sweet'],    colorKey: 'pink',   collection: 'picnic', sky: ['#ffd7e8', '#ffb3cd'], floor: '#ffeaf3', accent: '#ff8fb0' },
  star:    { label: '星河舞会厅', tags: ['elegant', 'glam', 'dreamy'], colorKey: 'purple', collection: 'gala',   sky: ['#4a3f7a', '#8f7ad0'], floor: '#3a3160', accent: '#ffe9a8' },
  garden:  { label: '午后花园',   tags: ['preppy', 'fresh', 'cozy'],   colorKey: 'green',  collection: 'campus', sky: ['#dff5e4', '#b6e3c6'], floor: '#cdeed8', accent: '#ffb3c8' },
  candy:   { label: '糖果乐园',   tags: ['cute', 'dreamy', 'sweet'],   colorKey: 'pink',   collection: 'candy',  sky: ['#fff0d4', '#ffd6ea'], floor: '#ffe9f2', accent: '#ffd166' },
  sea:     { label: '海风栈桥',   tags: ['fresh', 'sporty', 'cute'],   colorKey: 'blue',   collection: 'sea',    sky: ['#d9f1fb', '#a9d9f0'], floor: '#cdeaf7', accent: '#ffd166' },
  rainbow: { label: '彩虹露台',   tags: ['cute', 'fresh', 'sweet'],    colorKey: 'amber',  collection: 'candy',  sky: ['#f6ecff', '#ffe3f0'], floor: '#efe4ff', accent: '#9be3b0' },
  castle:   { label: '云端城堡',   tags: ['elegant', 'glam', 'dreamy'], colorKey: 'purple', collection: 'gala',   sky: ['#efe8ff', '#cdbcf3'], floor: '#e5dcfb', accent: '#e8bd63' },
  moon:     { label: '月下庭院',   tags: ['elegant', 'sweet', 'calm'],  colorKey: 'purple', collection: 'tea',    sky: ['#4c4675', '#9c8fd0'], floor: '#3b3660', accent: '#fff3c4' },
  snow:     { label: '冬日初雪街', tags: ['cozy', 'dreamy', 'sweet'],   colorKey: 'white',  collection: 'gala',   sky: ['#cfe4f8', '#e7effa'], floor: '#eef5fc', accent: '#ffffff', seasons: ['winter'] },
  maple:    { label: '秋日枫林道', tags: ['preppy', 'cozy', 'elegant'], colorKey: 'amber',  collection: 'campus', sky: ['#fce3c0', '#f7be86'], floor: '#f4dcc0', accent: '#e06d44', seasons: ['autumn'] },
  sakura:   { label: '春樱水榭庭', tags: ['elegant', 'sweet', 'fresh'], colorKey: 'pink',   collection: 'tea',    sky: ['#ffe8f2', '#ffd6e6'], floor: '#f7ecec', accent: '#ff9ec4', seasons: ['spring'] },
  highland: { label: '雪山彩幡谷', tags: ['glam', 'elegant', 'fresh'],  colorKey: 'blue',   collection: 'gala',   sky: ['#a8d6f6', '#e4eef8'], floor: '#e8e2d8', accent: '#e8bd63', seasons: ['spring', 'autumn', 'winter'] },
};

const toItem = (kind) => (map) => Object.fromEntries(
  Object.entries(map).map(([id, v]) => {
    const { label, tags, colorKey, collection, seasons, gacha, rarity, price, ...spec } = v;
    return [id, {
      id, label, tags, colorKey, collection,
      seasons: seasons || ['spring', 'summer', 'autumn', 'winter'],
      gacha: !!gacha, rarity: rarity || null, price: price || 0,
      spec: { kind, ...spec },
    }];
  }),
);

export const CATALOG = {
  dress: toItem('dress')(DRESS),
  hair: toItem('hair')(HAIR),
  top: toItem('top')(TOP),
  bottom: toItem('bottom')(BOTTOM),
  shoes: toItem('shoes')(SHOES),
  accessory: toItem('accessory')(ACCESSORY),
  bg: toItem('bg')(BG),
};

export function accessoryCategoryOf(id) {
  const item = CATALOG.accessory && CATALOG.accessory[id];
  return (item && item.spec && item.spec.category) || 'head';
}

// 各部位可用的图层 id（与 assets/doll/layers/L_<部位>_<id>.webp 对应）
export const LAYER_IDS = {
  dress: Object.keys(DRESS),
  hair: Object.keys(HAIR),
  top: Object.keys(TOP),
  bottom: Object.keys(BOTTOM),
  shoes: Object.keys(SHOES),
  accessory: Object.keys(ACCESSORY),
};

export const SLOTS = [
  { key: 'dress', label: '套装' },
  { key: 'hair', label: '发型' },
  { key: 'top', label: '上装' },
  { key: 'bottom', label: '下装' },
  { key: 'shoes', label: '鞋子' },
  { key: 'accessory', label: '配饰' },
  { key: 'makeup', label: '妆容' },
  { key: 'bg', label: '场景' },
];

// 横版三栏：左侧衣橱放「挂衣杆上的衣服」，右侧妆造台放「妆造与场景」
export const LEFT_SLOTS = ['dress', 'top', 'bottom', 'shoes', 'hair'];
export const RIGHT_SLOTS = ['accessory', 'makeup', 'bg'];

// 图例样式：挂衣杆 / 层板 / 抽屉格 —— 决定卡片外套的视觉语言
export const RAIL_STYLE = {
  dress: 'hanger', top: 'hanger', bottom: 'hanger', shoes: 'shelf', hair: 'hanger',
  accessory: 'compart', makeup: 'mirror', bg: 'swatch',
};

// 缩略图路径
export const THUMB_DIR = './assets/doll/thumbs/';
export const thumbFor = (slot, id) => `${THUMB_DIR}${slot}_${id}.webp`;

export const DEFAULT_SELECTION = {
  dress: null, hair: 'twin', top: 'tee', bottom: 'pleat', shoes: 'canvas',
  accessory: 'bow',
  accessories: { head: 'bow', ear: null, neck: null, face: null },
  bg: 'heart',
};

// 妆造：色彩上色（5 组）+ 五官 / 脸型 / 表情 的形变（6 组），与妆造台脸部放大一一对应
export const MAKEUP = {
  '瞳色': {
    kind: 'color',
    options: [
      { id: 'darkbrown', label: '深邃黑棕', color: '#4b342a', colorKey: 'black',  tags: ['calm', 'elegant'] },
      { id: 'amber',     label: '琥珀棕',   color: '#8e5a32', colorKey: 'gold',   tags: ['cozy'] },
      { id: 'grey',      label: '灰蓝调',   color: '#53647d', colorKey: 'black',  tags: ['preppy'] },
      { id: 'blue',      label: '海雾蓝',   color: '#4e7ca8', colorKey: 'blue',   tags: ['fresh', 'calm'] },
      { id: 'mint',      label: '松石绿',   color: '#528d76', colorKey: 'green',  tags: ['fresh'] },
      { id: 'violet',    label: '暮夜紫',   color: '#6e5796', colorKey: 'purple', tags: ['dreamy'] },
      { id: 'pink',      label: '柔雾粉',   color: '#b86c8e', colorKey: 'pink',   tags: ['sweet'] },
    ],
  },
  '唇色': {
    kind: 'color',
    options: [
      { id: 'coral', label: '珊瑚粉',   color: '#f2738c', colorKey: 'pink',  tags: ['cute'] },
      { id: 'rose',  label: '玫瑰红',   color: '#d94f70', colorKey: 'red',   tags: ['glam'] },
      { id: 'nude',  label: '裸粉调',   color: '#dfa887', colorKey: 'amber', tags: ['calm'] },
      { id: 'berry', label: '莓果红',   color: '#a8395c', colorKey: 'red',   tags: ['glam', 'elegant'] },
      { id: 'plum',  label: '莓果紫',   color: '#b45c7c', colorKey: 'purple', tags: ['dreamy'] },
      { id: 'sherbet', label: '蜜桃橘', color: '#f2a77f', colorKey: 'amber', tags: ['cute', 'sweet'] },
    ],
  },
  '腮红': {
    kind: 'color',
    options: [
      { id: 'peach', label: '蜜桃粉', color: '#ffa9bd', colorKey: 'pink',   tags: ['cute'] },
      { id: 'coral', label: '珊瑚调', color: '#ff8a86', colorKey: 'red',    tags: ['sporty'] },
      { id: 'rose',  label: '玫瑰调', color: '#f78fb0', colorKey: 'pink',   tags: ['sweet'] },
      { id: 'lilac', label: '丁香紫', color: '#c6a8e6', colorKey: 'purple', tags: ['dreamy'] },
    ],
  },
  '眼影': {
    kind: 'color',
    options: [
      { id: 'cocoa', label: '可可棕', color: '#8a5f52', colorKey: 'black',  tags: ['elegant'] },
      { id: 'lilac', label: '紫罗兰', color: '#a98ad6', colorKey: 'purple', tags: ['dreamy'] },
      { id: 'gold',  label: '蜜桃金', color: '#e8bd63', colorKey: 'gold',   tags: ['glam'] },
      { id: 'mint',  label: '薄荷绿', color: '#8fd0b0', colorKey: 'green',  tags: ['fresh'] },
      { id: 'peach', label: '蜜桃橘', color: '#f2a77f', colorKey: 'amber',  tags: ['cute'] },
    ],
  },
  '睫型': {
    kind: 'color',
    options: [
      { id: 'natural', label: '自然款',   color: '#4a3b52', colorKey: 'black',  tags: ['cozy'] },
      { id: 'doll',    label: '洋娃娃款', color: '#4a3b52', colorKey: 'black',  tags: ['cute', 'sweet'] },
      { id: 'sharp',   label: '锐利上扬', color: '#4a3b52', colorKey: 'black',  tags: ['glam', 'elegant'] },
    ],
  },
  '脸型': {
    kind: 'shape',
    options: [
      { id: 'oval',  label: '鹅蛋脸',   color: '#f7d7d0', colorKey: 'white',  tags: ['calm'],              desc: '标准自然脸型，百搭', shape: {} },
      { id: 'slim',  label: '清秀脸',   color: '#f7d7d0', colorKey: 'white',  tags: ['elegant'],           desc: '脸颊微收、下颌轻提，清爽利落', shape: { faceW: -6.5, faceJaw: -7, cheekLift: 2.0, lipSx: 0.96 } },
      { id: 'round', label: '甜圆脸',   color: '#f7d7d0', colorKey: 'pink',   tags: ['cute', 'sweet'],     desc: '脸颊柔和饱满、腮红更显甜', shape: { faceW: 6.5, faceJaw: 6.5, faceChin: -3.0, blush: 1.28 } },
      { id: 'sharp', label: '立体脸',   color: '#f7d7d0', colorKey: 'white',  tags: ['glam', 'elegant'],   desc: '下巴微尖、眉眼更有气场', shape: { faceW: -3.5, faceJaw: -6.5, faceChin: 5.5, eyeTilt: 0.03, browTilt: 0.03 } },
    ],
  },
  '眼型': {
    kind: 'shape',
    options: [
      { id: 'round', label: '小鹿圆眼', color: '#e7b7d6', colorKey: 'pink',  tags: ['cute'],            desc: '细长而圆润的鹿眼，灵动清澈', shape: {} },
      { id: 'big',   label: '水汪汪大眼', color: '#e7b7d6', colorKey: 'pink', tags: ['cute', 'dreamy'], desc: '整只眼睛放大，显得天真水灵', shape: { eyeSx: 1.09, eyeSy: 1.10, eyelidTop: -1.6 } },
      { id: 'cat',   label: '猫眼上挑', color: '#e7b7d6', colorKey: 'purple', tags: ['glam', 'elegant'], desc: '眼尾上扬、眼型微眯，冷艳勾人', shape: { eyeSx: 1.06, eyeSy: 0.92, eyeTilt: 0.15, eyelidTop: 1.2 } },
      { id: 'puppy', label: '狗狗下垂眼', color: '#e7b7d6', colorKey: 'amber', tags: ['cute', 'calm'],  desc: '眼尾下垂、眼睛圆大，无辜感十足', shape: { eyeSx: 1.04, eyeSy: 1.07, eyeTilt: -0.15 } },
      { id: 'narrow',  label: '丹凤细长眼', color: '#e7b7d6', colorKey: 'red',   tags: ['elegant'],          desc: '眼裂变窄拉长，东方古典韵味', shape: { eyeSx: 1.08, eyeSy: 0.87, eyeTilt: 0.10, eyelidTop: 1.8 } },
      { id: 'slender', label: '深邃细长眼', color: '#8a6672', colorKey: 'black', tags: ['elegant', 'glam', 'calm'], desc: '细长眼裂、双眼皮褶皱、暗色卧蚕、纤长睫毛与拉长眼尾', shape: { eyeSx: 1.12, eyeSy: 0.84, eyeTilt: 0.10, eyelidTop: 2.2, eyelidBot: 0.8 } },
    ],
  },
  '眉型': {
    kind: 'shape',
    options: [
      { id: 'soft',     label: '柔和弯眉', color: '#8a6a72', colorKey: 'black', tags: ['calm', 'sweet'],   desc: '眉峰轻挑，温柔自然', shape: { browArch: 1.5 } },
      { id: 'straight', label: '一字平眉', color: '#8a6a72', colorKey: 'black', tags: ['fresh', 'preppy'], desc: '平直顺滑，干净的学生气', shape: { browArch: -4.0, browTilt: -0.04, browLift: 1.0, browSy: 1.12 } },
      { id: 'arch',     label: '高挑眉',   color: '#8a6a72', colorKey: 'black', tags: ['glam', 'elegant'], desc: '眉峰高挑、眉尾上扬，气场全开', shape: { browArch: 5.0, browTilt: 0.15, browLift: 2.0, browSy: 0.92 } },
      { id: 'sad',      label: '无辜八字眉', color: '#8a6a72', colorKey: 'black', tags: ['cute', 'cozy'], desc: '眉尾下垂，楚楚可怜', shape: { browTilt: -0.19, browLift: 1.5, browArch: -2.2 } },
      { id: 'bold',     label: '英气浓眉', color: '#8a6a72', colorKey: 'black', tags: ['sporty', 'preppy'], desc: '眉毛加粗压低，英气飒爽', shape: { browSy: 1.35, browLift: -1.8, browTilt: 0.08 } },
    ],
  },
  '唇型': {
    kind: 'shape',
    options: [
      { id: 'natural', label: '自然唇', color: '#f2738c', colorKey: 'pink', tags: ['calm'],             desc: '天生唇形，厚薄适中', shape: {} },
      { id: 'smile',   label: '微笑唇', color: '#f2738c', colorKey: 'pink', tags: ['sweet', 'cute'],    desc: '嘴角自然上扬，不笑也像在笑', shape: { lipSmile: 6.5, lipSx: 1.05, lipSy: 0.97 } },
      { id: 'pout',    label: '嘟嘟唇', color: '#f2738c', colorKey: 'red',  tags: ['cute', 'dreamy'],   desc: '唇形收小、唇珠嘟起，少女感', shape: { lipSx: 0.86, lipSy: 1.14, lipSmile: -2.0 } },
      { id: 'full',    label: '饱满唇', color: '#f2738c', colorKey: 'red',  tags: ['glam', 'elegant'],  desc: '唇形加厚加宽，性感饱满', shape: { lipSx: 1.10, lipSy: 1.16 } },
      { id: 'bow',     label: '唇峰唇', color: '#f2738c', colorKey: 'pink', tags: ['elegant'],          desc: '唇峰明显、唇线清晰', shape: { lipSx: 1.04, lipSy: 1.04, lipSmile: 3.0, lipBow: 1.6 } },
    ],
  },
  '表情': {
    kind: 'shape',
    options: [
      { id: 'calm',  label: '平静',     color: '#f0c7d8', colorKey: 'white',  tags: ['calm'],                     desc: '面无表情，淡定从容', shape: {} },
      { id: 'smile', label: '甜甜微笑', color: '#ffb3c8', colorKey: 'pink',   tags: ['sweet', 'cute'],            desc: '嘴角轻扬、眉眼柔和，甜甜地笑', shape: { lipSmile: 6.5, lipSx: 1.04, eyelidBot: 3.0, cheekLift: 3.0, browLift: 2.0 } },
      { id: 'happy', label: '开心大笑', color: '#ffd166', colorKey: 'amber',  tags: ['cute', 'sporty'],           desc: '眉眼弯弯、嘴角扬起', shape: { lipSmile: 10.0, lipSx: 1.08, lipSy: 1.05, eyelidBot: 5.8, cheekLift: 4.5, browLift: 3.0 } },
      { id: 'wow',   label: '惊喜',     color: '#ffe08a', colorKey: 'amber',  tags: ['dreamy', 'fresh'],          desc: '眼睛睁大、眉毛微扬、嘴巴微张', shape: { eyeSx: 1.07, eyeSy: 1.09, eyelidTop: -2.0, browLift: 5.5, browArch: 2.0, lipSx: 0.85, lipSy: 1.15, cheekLift: 1.5 } },
      { id: 'shy',   label: '害羞',     color: '#ffc0cb', colorKey: 'pink',   tags: ['cute', 'sweet'],            desc: '眼神微垂、脸颊泛红，腮红加倍', shape: { eyelidTop: 3.2, eyeTilt: -0.07, browTilt: -0.10, browLift: 1.5, lipSmile: 3.5, lipSx: 0.93, cheekLift: 2.5, blush: 1.90 } },
      { id: 'pouty', label: '小情绪',   color: '#f6a6c1', colorKey: 'pink',   tags: ['cute'],                     desc: '八字眉、嘴角轻撇，气鼓鼓的', shape: { eyelidTop: 2.0, browTilt: -0.16, browLift: -2.5, lipSmile: -5.5, lipSx: 0.89, lipSy: 1.08, faceW: 1.8 } },
      { id: 'cool',  label: '高冷',     color: '#c9c2e0', colorKey: 'purple', tags: ['elegant', 'glam'],          desc: '眼睛微眯、眉毛微压，生人勿近', shape: { eyelidTop: 4.5, eyeTilt: 0.06, browTilt: 0.10, browLift: -2.0, lipSmile: -2.5, blush: 0.45 } },
    ],
  },
  '换脸': {
    kind: 'shape',
    options: [
      { id: 'original', label: '原装脸',   color: '#f7d7d0', colorKey: 'white',  tags: [],                       desc: '当前自定义的脸（自己搭配五官的组合）', preset: null },
      { id: 'sweet',    label: '甜心少女', color: '#ffb3c8', colorKey: 'pink',   tags: ['cute', 'sweet'],        desc: '圆脸 + 鹿眼 + 微笑唇，初恋甜妹', preset: { 脸型: 'round', 眼型: 'round', 眉型: 'soft', 唇型: 'smile', 表情: 'smile', 瞳色: 'pink', 唇色: 'coral' } },
      { id: 'cool',     label: '清冷御姐', color: '#a684e0', colorKey: 'purple', tags: ['elegant', 'glam'],      desc: '瓜子脸 + 猫眼 + 高挑眉，气场清冷', preset: { 脸型: 'slim', 眼型: 'cat', 眉型: 'arch', 唇型: 'natural', 表情: 'cool', 瞳色: 'violet', 唇色: 'rose' } },
      { id: 'loli',     label: '元气萝莉', color: '#ffe08a', colorKey: 'amber',  tags: ['cute', 'fresh'],        desc: '圆脸 + 大眼 + 嘟嘟唇，元气满满', preset: { 脸型: 'round', 眼型: 'big', 眉型: 'straight', 唇型: 'pout', 表情: 'happy', 瞳色: 'amber', 唇色: 'coral' } },
      { id: 'muse',     label: '温柔学姐', color: '#9ec9ee', colorKey: 'blue',   tags: ['calm', 'sweet'],        desc: '鹅蛋脸 + 下垂眼 + 饱满唇，温柔安静', preset: { 脸型: 'oval', 眼型: 'puppy', 眉型: 'soft', 唇型: 'full', 表情: 'shy', 瞳色: 'blue', 唇色: 'rose' } },
      { id: 'idol',     label: '舞台偶像', color: '#e46a78', colorKey: 'red',    tags: ['glam', 'dreamy'],       desc: '菱形脸 + 细长眼 + 浓眉，舞台焦点', preset: { 脸型: 'sharp', 眼型: 'narrow', 眉型: 'bold', 唇型: 'bow', 表情: 'cool', 瞳色: 'grey', 唇色: 'berry' } },
      { id: 'doll',     label: '混血娃娃', color: '#c9e8dc', colorKey: 'green',  tags: ['dreamy', 'cute'],       desc: '圆脸 + 大眼 + 八字眉，娃娃感混血', preset: { 脸型: 'round', 眼型: 'big', 眉型: 'sad', 唇型: 'pout', 表情: 'wow', 瞳色: 'mint', 唇色: 'coral' } },
    ],
  },
};

export const MAKEUP_FAMILIES = [
  { key: 'color',   label: '色彩', groups: ['瞳色', '唇色', '腮红', '眼影', '睫型'] },
  { key: 'feature', label: '五官', groups: ['脸型', '眼型', '眉型', '唇型'] },
  { key: 'mood',    label: '表情', groups: ['表情', '换脸'] },
];

export const DEFAULT_MAKEUP = {
  '瞳色': 'darkbrown', '唇色': 'coral', '腮红': 'peach', '眼影': 'lilac', '睫型': 'doll',
  '脸型': 'oval', '眼型': 'round', '眉型': 'soft', '唇型': 'natural', '表情': 'calm', '换脸': 'original',
};

export function resolveMakeup(makeup) {
  const out = {};
  for (const [group, def] of Object.entries(MAKEUP)) {
    const opt = def.options.find((o) => o.id === makeup[group]) || def.options[0];
    out[group] = opt;
  }
  return out;
}

export function makeupPseudoItem(resolved) {
  const tags = [];
  let colorKey = 'pink';
  for (const [group, opt] of Object.entries(resolved)) {
    tags.push(...opt.tags);
    if (group === '唇色') colorKey = opt.colorKey;
  }
  return { tags: [...new Set(tags)], colorKey };
}
