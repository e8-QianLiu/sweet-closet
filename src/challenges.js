// Theme challenges inspired by attribute-tag scoring in Nikki-style games
// and daily style challenges in Covet Fashion. All data is local.

export const TAGS = {
  cute: '可爱', elegant: '优雅', sweet: '甜美', fresh: '清新', sporty: '活力',
  dreamy: '梦幻', glam: '华丽', cozy: '休闲', preppy: '学院', calm: '静谧',
};

export const CHALLENGES = [
  {
    id: 'picnic', title: '草莓园野餐', scene: '阳光草地',
    story: '小满约你去草莓园野餐，篮子里装满粉白色甜点。',
    visibleTags: ['cute', 'fresh'], hiddenTag: 'sweet',
    palette: ['pink', 'white', 'green'], forbidden: ['glam'],
    target: 78, badge: '草莓徽章',
    hint: '风里都是糖果味，裙摆也要软软甜甜的。',
  },
  {
    id: 'school', title: '校园开学日', scene: '明亮教室',
    story: '开学第一天要见新同学，制服要清爽，还要舒服地上一整天课。',
    visibleTags: ['preppy', 'fresh'], hiddenTag: 'cozy',
    palette: ['blue', 'white', 'black'], forbidden: ['glam'],
    target: 80, badge: '书本徽章',
    hint: '别只顾着好看，久坐和跑操都需要轻松自在。',
  },
  {
    id: 'seaside', title: '海边假日', scene: '蓝色海岸',
    story: '浪花、贝壳和冰淇淋，今天要在沙滩上跑跑跳跳。',
    visibleTags: ['fresh', 'sporty'], hiddenTag: 'cute',
    palette: ['blue', 'white', 'amber'], forbidden: ['elegant'],
    target: 80, badge: '贝壳徽章',
    hint: '太正式的礼服在沙滩上可不方便，要带一点孩子气。',
  },
  {
    id: 'gala', title: '星光舞会', scene: '水晶大厅',
    story: '夜幕降临，裙摆要像星河一样闪光，成为舞会焦点。',
    visibleTags: ['elegant', 'glam'], hiddenTag: 'dreamy',
    palette: ['purple', 'gold', 'red', 'black'], forbidden: ['sporty'],
    target: 84, badge: '星冠徽章',
    hint: '华丽之外，还要像从童话梦里走出来。',
  },
  {
    id: 'teatime', title: '月光茶会', scene: '静谧庭院',
    story: '安静的庭院里红茶冒着热气，说话和穿衣都要轻轻的。',
    visibleTags: ['elegant', 'sweet'], hiddenTag: 'calm',
    palette: ['purple', 'pink', 'amber', 'white'], forbidden: ['sporty'],
    target: 84, badge: '茶杯徽章',
    hint: '不要抢眼，要像月光一样柔和安宁。',
  },
  {
    id: 'candyland', title: '糖果乐园', scene: '旋转木马',
    story: '棉花糖和旋转木马，颜色越明亮越好，心情要飞起来。',
    visibleTags: ['cute', 'dreamy'], hiddenTag: 'sweet',
    palette: ['pink', 'amber', 'purple', 'red'], forbidden: ['calm'],
    target: 86, badge: '糖果王冠',
    hint: '安静的配色会拖后腿，要甜到发光。',
  },
];
