// 纸娃娃渲染核心：把 AI 生成的服装图层按声明式防穿模规则叠加渲染到 2D canvas
//  - 舞台视图：全身纸娃娃 / 自由模式写真馆
//  - 妆造台视图：脸部放大特写（与全身共用同一张合成图，所见即所得）
// 妆容通过「瞳色 / 唇色 / 腮红 / 眼影 / 睫型」五组五官实时着色，无需实时 3D 渲染。
import { CATALOG } from './wardrobe3d.js';
import { renderStudioComposite, DEFAULT_STUDIO } from './studio.js';

const BODY = './assets/doll/body.webp';
const MASK_IRIS = './assets/doll/makeup/mask_iris.webp';
const MASK_LIPS = './assets/doll/makeup/mask_lips.webp';
const FACE_JSON = './assets/doll/makeup/face.json';
const LAYER_DIR = './assets/doll/layers/';
const BG_DIR = './assets/doll/bg/';          // 实景背景图（bg_<id>.webp）
const BG_SCENES = Object.keys(CATALOG.bg);

// 叠放顺序：先下装再上装，发型压住肩部，配饰在最上层（dress 与 top/bottom 互斥）
export const LAYER_ORDER = ['bottom', 'shoes', 'top', 'dress', 'hair', 'accessory'];
const BODY_W = 1152, BODY_H = 2048;
// 妆造台取景框（身体坐标系 1152x2048）
const ZOOM = { x: 396, y: 118, w: 404, h: 442 };

// ---------- 五官 / 脸型 / 表情：像素位移场局部形变 ----------
// 不重画五官，而是对底板做平滑的「液化」采样：保留 AI 原图的 3D 质感与光影。
// 所有参数 = 视觉位移（px，+x 右 / +y 下）或倍率（>1 放大 / 变厚）。
const GEOM = {
  // 轮廓锚点（由清洗后的 body.webp 1152x2048 实测）
  faceL: { cx: 492, cy: 374 }, faceR: { cx: 665, cy: 374 },
  jawL: { cx: 514, cy: 414 }, jawR: { cx: 643, cy: 414 },
  chin: { cx: 579, cy: 440 },
  // 眼睛锚点取 mask_iris 实测中心
  eyes: [{ cx: 525.6, cy: 331.7, dir: -1 }, { cx: 624.9, cy: 329.6, dir: 1 }],
  // 眉毛实测 y≈293
  brows: [{ cx: 522, cy: 293, dir: -1 }, { cx: 635, cy: 293, dir: 1 }],
  browArch: [{ cx: 515, cy: 291 }, { cx: 642, cy: 291 }],
  // 唇心与嘴角取 body.webp & mask_lips 实测坐标（半宽 27px）
  lips: { cx: 579, cy: 408.5, cornerL: { cx: 552, cy: 409 }, cornerR: { cx: 606, cy: 409 } },
  // 苹果肌位于眼下颧骨内侧
  cheeks: [{ cx: 516, cy: 374 }, { cx: 641, cy: 374 }],
};

const SHAPE_DEF = {
  faceW: 0, faceJaw: 0, faceChin: 0, eyeSx: 1, eyeSy: 1, eyeTilt: 0,
  eyelidTop: 0, eyelidBot: 0,
  browLift: 0, browTilt: 0, browArch: 0, browSy: 1, cheekLift: 0,
  lipSx: 1, lipSy: 1, lipSmile: 0, lipBow: 0, blush: 1,
};
const SHAPE_MUL = { eyeSx: 1, eyeSy: 1, browSy: 1, lipSx: 1, lipSy: 1, blush: 1 };
const SHAPE_LIMIT = {
  faceW: 9, faceJaw: 9, faceChin: 7,
  browLift: 7.5, browTilt: 0.22, browArch: 6,
  cheekLift: 6.5, lipSmile: 11, lipBow: 2.2,
  eyeTilt: 0.20, eyelidTop: 5.5, eyelidBot: 6.5,
};
const SHAPE_GEOM_KEYS = [
  'faceW', 'faceJaw', 'faceChin',
  'eyeSx', 'eyeSy', 'eyeTilt', 'eyelidTop', 'eyelidBot',
  'browLift', 'browTilt', 'browArch', 'browSy',
  'cheekLift', 'lipSx', 'lipSy', 'lipSmile', 'lipBow',
];

// 把 resolveMakeup 后的各分组 shape 合并：倍率相乘、位移相加
function shapeOf(mk) {
  const out = { ...SHAPE_DEF };
  if (mk) {
    for (const k of Object.keys(mk)) {
      const s = mk[k] && mk[k].shape;
      if (!s) continue;
      for (const kk of Object.keys(s)) {
        if (!(kk in out)) continue;
        const v = Number(s[kk]);
        if (!Number.isFinite(v)) continue;
        if (kk in SHAPE_MUL) out[kk] *= v || 1;
        else out[kk] += v;
      }
    }
  }
  // 安全钳制：极端参数也不把脸拉歪
  for (const k of Object.keys(SHAPE_LIMIT)) out[k] = Math.max(-SHAPE_LIMIT[k], Math.min(SHAPE_LIMIT[k], out[k]));
  const mulBounds = {
    eyeSx: [0.89, 1.13], eyeSy: [0.82, 1.14],
    browSy: [0.82, 1.42],
    lipSx: [0.83, 1.16], lipSy: [0.85, 1.20],
    blush: [0.4, 2.1],
  };
  for (const k of Object.keys(SHAPE_MUL)) {
    const [lo, hi] = mulBounds[k] || [0.9, 1.1];
    out[k] = Math.max(lo, Math.min(hi, out[k]));
  }
  return out;
}

const loadImage = (src) => new Promise((resolve, reject) => {
  const im = new Image();
  im.onload = () => resolve(im);
  im.onerror = () => reject(new Error('asset failed: ' + src));
  im.src = src;
});
// 图层文件前缀（accessory 在磁盘上用 acc 命名）
const FILE_PREFIX = { dress: 'dress', hair: 'hair', top: 'top', bottom: 'bottom', shoes: 'shoes', accessory: 'acc' };
const layerSrc = (slot, id) => `${LAYER_DIR}L_${FILE_PREFIX[slot] || slot}_${id}.webp`;

export function createDoll(canvas) {
  const st = {
    selection: { dress: null, hair: 'twin', top: 'sailor', bottom: 'pleat', shoes: 'canvas', accessory: 'bow' },
    makeup: {},
    bgSpec: null,
    bgId: null,
    bgImages: new Map(),       // 实景背景图缓存
    view: 'full',
    ready: false,
    error: null,
    dirty: true,
    images: new Map(),
    face: null,
    masks: {},
    tint: null,
    tintDirty: true,
    draws: 0,
    exportable: true,
    exportError: null,
    layerIds: { dress: [], hair: [], top: [], bottom: [], shoes: [], accessory: [] },
    // 面部形变
    shape: null,
    geoKey: null,
    ops: null,
    outlineOps: null,
    outlineBox: null,
    outlineKey: null,
    layerWarpCache: new Map(),
    warpBox: null,
    bodyWarp: null,
    bodyWarpHD: null,
    bodyPix: null,
    bodyPixHD: null,
    canWarp: false,
    tintWarp: null,
    tintWarpCanvas: null,
    tintCtx: null,
    studio: { ...DEFAULT_STUDIO, stickers: [] },
    studioMeta: {},
  };

  const HD_BOX = { x: 360, y: 100, w: 460, h: 520 };
  const ctx = canvas.getContext('2d');
  const bodyCanvas = document.createElement('canvas');
  bodyCanvas.width = BODY_W; bodyCanvas.height = BODY_H;
  const bctx = bodyCanvas.getContext('2d');
  const faceCanvas = document.createElement('canvas');
  const fctx = faceCanvas.getContext('2d');

  // ---------- 资源加载 ----------
  async function load() {
    try {
      const body = await loadImage(BODY);
      st.images.set('body', body);
      st.face = await fetch(FACE_JSON).then((r) => r.json());
      const [iris, lips] = await Promise.all([loadImage(MASK_IRIS), loadImage(MASK_LIPS)]);
      st.masks.iris = iris; st.masks.lips = lips;
      const jobs = [];
      for (const slot of LAYER_ORDER) {
        for (const id of st.layerIds[slot] || []) {
          jobs.push(loadImage(layerSrc(slot, id))
            .then((im) => st.images.set(`${slot}:${id}`, im)).catch(() => {}));
        }
      }
      // 实景背景图：预加载全部 8 张（失败则回退纯色渐变，不影响启动）
      for (const id of BG_SCENES) {
        jobs.push(loadImage(`${BG_DIR}bg_${id}.webp`)
          .then((im) => st.bgImages.set(id, im)).catch(() => {}));
      }
      await Promise.all(jobs);
      readBodyPixels();
      st.ready = true;
      st.dirty = true;
      render();
      return true;
    } catch (err) {
      st.error = String(err && err.message ? err.message : err);
      st.ready = false;
      return false;
    }
  }

  function setLayerIds(map) {
    st.layerIds = { ...st.layerIds, ...map };
  }

  // ---------- 妆容取值（兼容原始 id 与 resolveMakeup 后的对象） ----------
  const mkValue = (group, mk) => {
    const src = mk || st.makeup;
    const v = src[group];
    if (!v) return null;
    return typeof v === 'string' ? v : (v.id || null);
  };
  const mkColor = (group, mk) => {
    const src = mk || st.makeup;
    const v = src[group];
    if (!v) return null;
    return typeof v === 'string' ? null : (v.color || null);
  };

  // ---------- 面部形变引擎 ----------
  const P = { x: 0, y: 0 };

  // 读取底板像素作为形变采样源（同时缓存 2x 高清面部区用于妆造台锐利放大）
  function readBodyPixels() {
    try {
      const body = st.images.get('body');
      const c = document.createElement('canvas');
      c.width = BODY_W; c.height = BODY_H;
      const x = c.getContext('2d', { willReadFrequently: true });
      x.drawImage(body, 0, 0, BODY_W, BODY_H);
      st.bodyPix = x.getImageData(0, 0, BODY_W, BODY_H);
      if (body.naturalWidth >= BODY_W * 2) {
        const hc = document.createElement('canvas');
        hc.width = HD_BOX.w * 2; hc.height = HD_BOX.h * 2;
        const hx = hc.getContext('2d', { willReadFrequently: true });
        hx.drawImage(body, HD_BOX.x * 2, HD_BOX.y * 2, HD_BOX.w * 2, HD_BOX.h * 2, 0, 0, hc.width, hc.height);
        st.bodyPixHD = hx.getImageData(0, 0, hc.width, hc.height);
      } else {
        st.bodyPixHD = null;
      }
      st.canWarp = true;
    } catch (err) {
      st.bodyPix = null; st.bodyPixHD = null; st.canWarp = false;
    }
  }

  // 椭圆权重：平滑衰减，中心移动更明显且无折痕
  const ellipseW = (cx, cy, rx, ry) => (x, y) => {
    const u = (x - cx) / rx, v = (y - cy) / ry;
    const d2 = u * u + v * v;
    if (d2 >= 1) return 0;
    return Math.pow(1 - d2, 1.4);
  };

  // 轮廓形变（脸宽 / 下颌 / 下巴）：同时作用在素体与头发/耳饰图层，避免换脸出现黑边或缝隙
  function buildOutlineOps(sh) {
    const ops = [];
    const add = (cx, cy, rx, ry, fn) => ops.push({ x0: cx - rx, y0: cy - ry, x1: cx + rx, y1: cy + ry, w: ellipseW(cx, cy, rx, ry), fn });
    // 脸宽：颧侧轮廓外扩/内收（正 = 更宽）
    if (sh.faceW) {
      add(GEOM.faceL.cx, GEOM.faceL.cy, 58, 56, (p, w) => { p.x += sh.faceW * w; });
      add(GEOM.faceR.cx, GEOM.faceR.cy, 58, 56, (p, w) => { p.x -= sh.faceW * w; });
    }
    // 下颌（正 = 更宽）
    if (sh.faceJaw) {
      add(GEOM.jawL.cx, GEOM.jawL.cy, 50, 42, (p, w) => { p.x += sh.faceJaw * w; });
      add(GEOM.jawR.cx, GEOM.jawR.cy, 50, 42, (p, w) => { p.x -= sh.faceJaw * w; });
    }
    // 下巴长度（正 = 更长）
    if (sh.faceChin) add(GEOM.chin.cx, GEOM.chin.cy, 58, 34, (p, w) => { p.y -= sh.faceChin * w; });
    return ops;
  }

  // 采样链：每个 op 描述「某个局部区域里，输出像素该回到源图的哪个位置」
  function buildOps(sh, outlineOps = null) {
    const ops = outlineOps ? [...outlineOps] : buildOutlineOps(sh);
    const add = (cx, cy, rx, ry, fn) => ops.push({ x0: cx - rx, y0: cy - ry, x1: cx + rx, y1: cy + ry, w: ellipseW(cx, cy, rx, ry), fn });

    // 眉毛：抬眉 / 挑眉 / 加粗
    if (sh.browLift || sh.browTilt || sh.browSy !== 1) {
      for (const b of GEOM.brows) {
        add(b.cx, b.cy, 52, 22, (p, w) => {
          let dy = p.y - b.cy;
          if (sh.browTilt) dy += sh.browTilt * (p.x - b.cx) * b.dir * w;   // 外侧上挑
          if (sh.browSy !== 1) dy *= 1 + (1 / sh.browSy - 1) * w;          // 粗细
          if (sh.browLift) dy += sh.browLift * w;                          // 整体抬高
          p.y = b.cy + dy;
        });
      }
    }
    // 眉峰
    if (sh.browArch) {
      for (const a of GEOM.browArch) add(a.cx, a.cy, 28, 18, (p, w) => { p.y += sh.browArch * w; });
    }

    // 眼睛：大小 + 眼尾上挑/下垂
    if (sh.eyeSx !== 1 || sh.eyeSy !== 1 || sh.eyeTilt) {
      for (const e of GEOM.eyes) {
        add(e.cx, e.cy, 56, 38, (p, w) => {
          const dx = p.x - e.cx;
          let dy = p.y - e.cy;
          if (sh.eyeTilt) dy += sh.eyeTilt * (dx * e.dir) * w;
          const ax = dx * (1 + (1 / sh.eyeSx - 1) * w);
          dy *= 1 + (1 / sh.eyeSy - 1) * w;
          p.x = e.cx + ax; p.y = e.cy + dy;
        });
      }
    }
    // 真实 3D 上眼睑液化（正=半眯下压，负=睁大上抬）
    if (sh.eyelidTop) {
      for (const e of GEOM.eyes) {
        add(e.cx, e.cy - 14, 48, 22, (p, w) => {
          p.y -= sh.eyelidTop * w;
        });
      }
    }
    // 真实 3D 下眼睑液化（正=笑眼上提，消除假眼袋色块）
    if (sh.eyelidBot) {
      for (const e of GEOM.eyes) {
        add(e.cx, e.cy + 14, 46, 19, (p, w) => {
          p.y += sh.eyelidBot * w;
        });
      }
    }

    // 苹果肌微提（不牵扯下眼睑与嘴角）
    if (sh.cheekLift) {
      for (const c of GEOM.cheeks) add(c.cx, c.cy, 38, 28, (p, w) => { p.y += sh.cheekLift * w; });
    }

    // 唇形：宽窄厚薄
    if (sh.lipSx !== 1 || sh.lipSy !== 1) {
      const L = GEOM.lips;
      add(L.cx, L.cy, 52, 26, (p, w) => {
        p.x = L.cx + (p.x - L.cx) * (1 + (1 / sh.lipSx - 1) * w);
        p.y = L.cy + (p.y - L.cy) * (1 + (1 / sh.lipSy - 1) * w);
      });
    }
    // 嘴角上扬/下压：按实测半宽做平滑抛物线弧（下撇时放宽分母避免尖锐倒 V）
    if (sh.lipSmile) {
      const L = GEOM.lips;
      const div = sh.lipSmile < 0 ? 30 : 26;
      add(L.cx, L.cy + 1, 64, 32, (p, w) => {
        const t = Math.min(1, Math.abs(p.x - L.cx) / div);
        p.y += sh.lipSmile * t * t * w;
      });
    }
    // 唇峰（M 唇）：双峰微挑、唇珠中心轻压，放宽范围避免波浪扭曲
    if (sh.lipBow) {
      const L = GEOM.lips;
      add(L.cx - 10, L.cy - 6, 13, 11, (p, w) => { p.y += sh.lipBow * w; });
      add(L.cx + 10, L.cy - 6, 13, 11, (p, w) => { p.y += sh.lipBow * w; });
      add(L.cx, L.cy - 5, 9, 10, (p, w) => { p.y -= sh.lipBow * 0.5 * w; });
    }
    return ops;
  }

  function applyOps(x, y, opsOverride = null) {
    P.x = x; P.y = y;
    const list = opsOverride || st.ops;
    if (!list) return P;
    for (let i = 0; i < list.length; i++) {
      const o = list[i];
      const px = P.x, py = P.y;
      if (px < o.x0 || px > o.x1 || py < o.y0 || py > o.y1) continue;
      const w = o.w(px, py);
      if (w > 0) o.fn(P, w);
    }
    return P;
  }

  // 正向映射（源图五官坐标 -> 形变后输出坐标），供睫毛与高光精确贴合
  function forwardMap(sx, sy) {
    if (!st.ops) return { x: sx, y: sy };
    let ox = sx, oy = sy;
    for (let i = 0; i < 4; i++) {
      const p = applyOps(ox, oy);
      ox += sx - p.x;
      oy += sy - p.y;
    }
    return { x: ox, y: oy };
  }

  // Catmull-Rom 双三次权重（放大眼/唇时不发糊，比双线性锐利得多）
  function cubicW(f, out) {
    const f2 = f * f, f3 = f2 * f;
    out[0] = -0.5 * f3 + f2 - 0.5 * f;
    out[1] = 1.5 * f3 - 2.5 * f2 + 1;
    out[2] = -1.5 * f3 + 2 * f2 + 0.5 * f;
    out[3] = 0.5 * f3 - 0.5 * f2;
  }

  // 把 srcData 的 box 区域按当前采样链重采样（支持 1x 全身与 2x 高清面部）
  // 透明边界像素改用非负双线性预乘 alpha 插值，消除 Catmull-Rom 负旁瓣造成的黑边/振铃
  function warpBox(srcData, box, scale = 1, offX = 0, offY = 0, opsOverride = null) {
    const bw = box.w * scale, bh = box.h * scale;
    const out = new ImageData(bw, bh);
    const src = srcData.data, SW = srcData.width, SH = srcData.height;
    const od = out.data;
    const wx = new Float32Array(4), wy = new Float32Array(4);
    let o = 0;
    for (let j = 0; j < bh; j++) {
      const y = box.y + j / scale;
      for (let i = 0; i < bw; i++) {
        const p = applyOps(box.x + i / scale, y, opsOverride);
        let sx = (p.x - offX) * scale, sy = (p.y - offY) * scale;
        if (sx < 0) sx = 0; else if (sx > SW - 1) sx = SW - 1;
        if (sy < 0) sy = 0; else if (sy > SH - 1) sy = SH - 1;
        const x0 = sx | 0, y0 = sy | 0;
        let minA = 255;
        for (let ky = -1; ky <= 2; ky++) {
          const yy = y0 + ky;
          if (yy < 0 || yy >= SH) { minA = 0; break; }
          const row = yy * SW;
          for (let kx = -1; kx <= 2; kx++) {
            const xx = x0 + kx;
            if (xx < 0 || xx >= SW) { minA = 0; break; }
            const a = src[(row + xx) * 4 + 3];
            if (a < minA) minA = a;
          }
          if (minA < 250) break;
        }
        if (minA < 250) {
          // 边缘平滑双线性预乘 alpha 插值（零振铃/零黑边）
          const fx = sx - x0, fy = sy - y0;
          const x1 = x0 + 1 < SW ? x0 + 1 : x0;
          const y1 = y0 + 1 < SH ? y0 + 1 : y0;
          const q00 = (y0 * SW + x0) * 4, q10 = (y0 * SW + x1) * 4;
          const q01 = (y1 * SW + x0) * 4, q11 = (y1 * SW + x1) * 4;
          const w00 = (1 - fx) * (1 - fy), w10 = fx * (1 - fy);
          const w01 = (1 - fx) * fy, w11 = fx * fy;
          const a00 = src[q00 + 3] * w00, a10 = src[q10 + 3] * w10;
          const a01 = src[q01 + 3] * w01, a11 = src[q11 + 3] * w11;
          const aa = a00 + a10 + a01 + a11;
          if (aa > 0.5) {
            od[o] = Math.max(0, Math.min(255, Math.round((src[q00] * a00 + src[q10] * a10 + src[q01] * a01 + src[q11] * a11) / aa)));
            od[o + 1] = Math.max(0, Math.min(255, Math.round((src[q00 + 1] * a00 + src[q10 + 1] * a10 + src[q01 + 1] * a01 + src[q11 + 1] * a11) / aa)));
            od[o + 2] = Math.max(0, Math.min(255, Math.round((src[q00 + 2] * a00 + src[q10 + 2] * a10 + src[q01 + 2] * a01 + src[q11 + 2] * a11) / aa)));
            od[o + 3] = Math.max(0, Math.min(255, Math.round(aa)));
          }
        } else {
          // 实心内部保留锐利 Catmull-Rom 双三次插值
          cubicW(sx - x0, wx);
          cubicW(sy - y0, wy);
          let ar = 0, ag = 0, ab = 0, aa = 0;
          for (let ky = 0; ky < 4; ky++) {
            const yy = y0 - 1 + ky;
            const wyv = wy[ky];
            if (wyv === 0) continue;
            const row = yy * SW;
            for (let kx = 0; kx < 4; kx++) {
              const xx = x0 - 1 + kx;
              const w = wyv * wx[kx];
              if (w === 0) continue;
              const q = (row + xx) * 4;
              const a = src[q + 3] * w;
              ar += src[q] * a; ag += src[q + 1] * a; ab += src[q + 2] * a; aa += a;
            }
          }
          if (aa > 0.5) {
            od[o] = Math.max(0, Math.min(255, (ar / aa) | 0));
            od[o + 1] = Math.max(0, Math.min(255, (ag / aa) | 0));
            od[o + 2] = Math.max(0, Math.min(255, (ab / aa) | 0));
            od[o + 3] = Math.max(0, Math.min(255, aa | 0));
          }
        }
        o += 4;
      }
    }
    return out;
  }

  function calcOpsBox(ops) {
    let x0 = BODY_W, y0 = BODY_H, x1 = 0, y1 = 0;
    for (const op of ops) {
      if (op.x0 < x0) x0 = op.x0; if (op.y0 < y0) y0 = op.y0;
      if (op.x1 > x1) x1 = op.x1; if (op.y1 > y1) y1 = op.y1;
    }
    x0 = Math.max(HD_BOX.x, Math.floor(x0) - 4); y0 = Math.max(HD_BOX.y, Math.floor(y0) - 4);
    x1 = Math.min(HD_BOX.x + HD_BOX.w - 1, Math.ceil(x1) + 4); y1 = Math.min(HD_BOX.y + HD_BOX.h - 1, Math.ceil(y1) + 4);
    return { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
  }

  // 参数变化时重建：采样链 + 底板形变块（缓存，重复渲染零开销）
  function refreshShape() {
    const sh = shapeOf(st.makeup);
    st.shape = sh;
    const oKey = `${sh.faceW}|${sh.faceJaw}|${sh.faceChin}`;
    if (oKey !== st.outlineKey) {
      st.outlineKey = oKey;
      st.layerWarpCache.clear();
      const oOps = buildOutlineOps(sh);
      st.outlineOps = (st.canWarp && oOps.length) ? oOps : null;
      st.outlineBox = st.outlineOps ? calcOpsBox(st.outlineOps) : null;
    }
    const key = SHAPE_GEOM_KEYS.map((k) => sh[k]).join('|');
    if (key === st.geoKey) return;
    st.geoKey = key;
    st.tintWarp = null;
    const ops = buildOps(sh, st.outlineOps || []);
    if (!st.canWarp || !ops.length) { st.ops = null; st.bodyWarp = null; st.bodyWarpHD = null; st.warpBox = null; return; }
    st.ops = ops;
    const box = calcOpsBox(ops);
    st.warpBox = box;
    st.bodyWarp = warpBox(st.bodyPix, box, 1, 0, 0);
    st.bodyWarpHD = null; // 按需在 face 视图下生成
  }

  // 对头发与耳饰同步应用脸部轮廓液化，确保换脸（瘦脸/尖下巴）时发际与下颌严丝合缝
  function getWarpedLayer(slot, id, im, scale = 1, srcX = 0, srcY = 0, srcW = BODY_W, srcH = BODY_H) {
    const isEar = slot === 'accessory' && CATALOG.accessory[id]?.spec?.category === 'ear';
    if (!st.canWarp || !st.outlineOps || !st.outlineBox || (slot !== 'hair' && !isEar)) return null;
    const hatClip = (slot === 'hair' && st.selection.accessory.includes('furhat')) ? 1 : 0;
    const regionKey = scale === 2 ? `${Math.round(srcX)},${Math.round(srcY)},${Math.round(srcW)},${Math.round(srcH)}` : '1x';
    const cacheKey = `${slot}:${id}|${st.outlineKey}|${scale}|${hatClip}|${regionKey}`;
    if (st.layerWarpCache.has(cacheKey)) return st.layerWarpCache.get(cacheKey);
    const c = document.createElement('canvas');
    try {
      if (scale === 1) {
        c.width = BODY_W; c.height = BODY_H;
        const cx = c.getContext('2d', { willReadFrequently: true });
        cx.drawImage(im, 0, 0, BODY_W, BODY_H);
        const box = st.outlineBox;
        const src = cx.getImageData(0, 0, BODY_W, BODY_H);
        cx.putImageData(warpBox(src, box, 1, 0, 0, st.outlineOps), box.x, box.y);
      } else {
        const fw = Math.round(srcW * 2), fh = Math.round(srcH * 2);
        c.width = fw; c.height = fh;
        const cx = c.getContext('2d', { willReadFrequently: true });
        cx.imageSmoothingEnabled = true;
        cx.imageSmoothingQuality = 'high';
        cx.drawImage(im, srcX, srcY, srcW, srcH, 0, 0, fw, fh);
        const ob = st.outlineBox;
        const ix0 = Math.max(srcX, ob.x), iy0 = Math.max(srcY, ob.y);
        const ix1 = Math.min(srcX + srcW - 1, ob.x + ob.w - 1);
        const iy1 = Math.min(srcY + Math.floor(srcH) - 1, ob.y + ob.h - 1);
        if (ix1 >= ix0 && iy1 >= iy0) {
          const ibox = { x: ix0, y: iy0, w: ix1 - ix0 + 1, h: iy1 - iy0 + 1 };
          const src = cx.getImageData(0, 0, fw, fh);
          cx.putImageData(warpBox(src, ibox, 2, srcX, srcY, st.outlineOps), (ix0 - srcX) * 2, (iy0 - srcY) * 2);
        }
      }
      st.layerWarpCache.set(cacheKey, c);
      if (st.layerWarpCache.size > 24) {
        const first = st.layerWarpCache.keys().next().value;
        st.layerWarpCache.delete(first);
      }
      return c;
    } catch (err) {
      return null;
    }
  }

  // 妆容着色层同步形变（唇色/瞳色/腮红跟着五官走，不会错位）
  function refreshTintWarp() {
    if (!st.ops || !st.warpBox || !st.tintCtx || !st.tint) { st.tintWarp = null; return; }
    let src;
    try {
      src = st.tintCtx.getImageData(0, 0, BODY_W, BODY_H);
    } catch (err) {
      st.tintWarp = null; st.ops = null; st.bodyWarp = null; st.canWarp = false;
      return;
    }
    const box = st.warpBox;
    const warped = warpBox(src, box);
    const c = st.tintWarpCanvas || (st.tintWarpCanvas = document.createElement('canvas'));
    c.width = BODY_W; c.height = BODY_H;
    const x = c.getContext('2d');
    x.clearRect(0, 0, BODY_W, BODY_H);
    x.drawImage(st.tint, 0, 0);
    x.putImageData(warped, box.x, box.y);
    st.tintWarp = c;
  }

  // ---------- 妆容着色层 ----------
  function buildTint() {
    const c = document.createElement('canvas');
    c.width = BODY_W; c.height = BODY_H;
    const x = c.getContext('2d', { willReadFrequently: true });
    st.tintCtx = x;
    x.clearRect(0, 0, BODY_W, BODY_H);
    if (!st.face) { st.tint = c; st.tintDirty = false; return; }
    const s = BODY_W / st.face.imgW;        // 4K -> 2K
    const g = st.face;

    const tintMask = (maskImg, color, alpha) => {
      if (!maskImg || !color) return;
      const t = document.createElement('canvas');
      t.width = BODY_W; t.height = BODY_H;
      const tc = t.getContext('2d');
      tc.drawImage(maskImg, 0, 0, maskImg.naturalWidth, maskImg.naturalHeight, 0, 0, BODY_W, BODY_H);
      tc.globalCompositeOperation = 'source-in';
      tc.fillStyle = color;
      tc.fillRect(0, 0, BODY_W, BODY_H);
      x.globalAlpha = alpha == null ? 1 : alpha;
      x.drawImage(t, 0, 0);
      x.globalAlpha = 1;
    };

    // 虹膜 / 唇部：直接着色
    tintMask(st.masks.iris, mkColor('瞳色'), 1);
    tintMask(st.masks.lips, mkColor('唇色'), 1);

    // 腮红 / 眼影：柔和径向渐变
    const soft = (cx, cy, r, color, alpha) => {
      if (!color || r <= 0) return;
      const grd = x.createRadialGradient(cx, cy, 0, cx, cy, r);
      grd.addColorStop(0, color);
      grd.addColorStop(0.55, color);
      grd.addColorStop(1, 'rgba(0,0,0,0)');
      x.save();
      x.globalAlpha = alpha;
      x.fillStyle = grd;
      x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.fill();
      x.restore();
    };
    const blush = mkColor('腮红'), shadow = mkColor('眼影');
    const blushMul = st.shape ? st.shape.blush : 1;   // 表情（害羞）可让腮红加倍
    g.iris.forEach((ir, i) => {
      const ex = ir.cx * s, ey = ir.cy * s, r = ir.r * s;
      const dir = i === 0 ? -1 : 1; // 仅在每只眼睛外下方画 1 团腮红，不画到鼻梁上
      soft(ex + dir * r * 1.45, ey + r * 2.1, r * 1.75, blush, Math.min(0.75, 0.38 * blushMul));
      if (shadow) {
        x.save();
        x.globalAlpha = 0.32;
        const grd = x.createRadialGradient(ex, ey - r * 1.0, 0, ex, ey - r * 1.0, r * 1.45);
        grd.addColorStop(0, shadow);
        grd.addColorStop(0.62, shadow);
        grd.addColorStop(1, 'rgba(0,0,0,0)');
        x.fillStyle = grd;
        x.beginPath(); x.ellipse(ex, ey - r * 1.0, r * 1.45, r * 0.72, 0, 0, Math.PI * 2); x.fill();
        x.restore();
      }
    });
    // 英气浓眉：在眉毛上叠加一层柔和低透明暖棕底色（随后随形变层同步移动）
    if (mkValue('眉型') === 'bold') {
      x.save();
      x.globalAlpha = 0.22;
      x.fillStyle = '#5c3c36';
      for (const b of GEOM.brows) {
        const grd = x.createRadialGradient(b.cx, b.cy, 2, b.cx, b.cy, 26);
        grd.addColorStop(0, '#4f312c');
        grd.addColorStop(0.6, '#6e4942');
        grd.addColorStop(1, 'rgba(79,49,44,0)');
        x.fillStyle = grd;
        x.beginPath();
        x.ellipse(b.cx, b.cy, 26, 4.5, b.dir * -0.05, 0, Math.PI * 2);
        x.fill();
      }
      x.restore();
    }
    // 裁切到底板 alpha 内，防止腮红/眼影溢出脸颊轮廓
    const body = st.images.get('body');
    if (body) {
      x.save();
      x.globalCompositeOperation = 'destination-in';
      x.drawImage(body, 0, 0, BODY_W, BODY_H);
      x.restore();
    }
    st.tint = c;
    st.tintDirty = false;
  }

  // 真实人眼质感层：上睑投影、深邃角膜缘环、真实黑瞳孔与湿润高光（作用于所有眼型）
  function drawRealisticEyes(x, scale = 1, ox = 0, oy = 0) {
    if (!st.face) return;
    x.save();
    x.translate(ox, oy);
    x.scale(scale, scale);

    for (const e of GEOM.eyes) {
      const { cx, cy } = e;
      const c = forwardMap(cx, cy);
      const rx = Math.max(8, Math.abs(forwardMap(cx + 15.5, cy).x - c.x));
      const ry = Math.max(8, Math.abs(forwardMap(cx, cy + 15.5).y - c.y));

      // 1. 虹膜外缘角膜缘暗环（Limbal ring）与立体景深
      x.save();
      x.translate(c.x, c.y);
      x.scale(1, ry / rx);
      const irisGrd = x.createRadialGradient(0, 0, rx * 0.35, 0, 0, rx * 1.02);
      irisGrd.addColorStop(0, 'rgba(0, 0, 0, 0)');
      irisGrd.addColorStop(0.68, 'rgba(22, 14, 18, 0.14)');
      irisGrd.addColorStop(0.88, 'rgba(20, 12, 16, 0.44)');
      irisGrd.addColorStop(1, 'rgba(18, 10, 14, 0.62)');
      x.fillStyle = irisGrd;
      x.beginPath();
      x.arc(0, 0, rx * 1.02, 0, Math.PI * 2);
      x.fill();

      // 2. 下半部柔和通透折光（真实人眼虹膜受光）
      const bounce = x.createRadialGradient(0, rx * 0.36, 0, 0, rx * 0.36, rx * 0.62);
      bounce.addColorStop(0, 'rgba(255, 244, 232, 0.18)');
      bounce.addColorStop(1, 'rgba(255, 244, 232, 0)');
      x.fillStyle = bounce;
      x.beginPath();
      x.arc(0, rx * 0.36, rx * 0.62, 0, Math.PI * 2);
      x.fill();

      // 3. 上眼睑自然投下的真实阴影（减弱动漫塑料反光）
      const topSh = x.createLinearGradient(0, -rx * 1.05, 0, rx * 0.08);
      topSh.addColorStop(0, 'rgba(30, 18, 24, 0.56)');
      topSh.addColorStop(0.45, 'rgba(34, 20, 26, 0.24)');
      topSh.addColorStop(1, 'rgba(34, 20, 26, 0)');
      x.fillStyle = topSh;
      x.beginPath();
      x.arc(0, 0, rx * 1.0, Math.PI * 0.95, Math.PI * 2.05);
      x.closePath();
      x.fill();

      // 4. 真实深邃黑瞳孔（约占虹膜半径 34%）
      const pr = rx * 0.34;
      const pupGrd = x.createRadialGradient(0, 0, pr * 0.45, 0, 0, pr * 1.15);
      pupGrd.addColorStop(0, 'rgba(14, 10, 14, 0.92)');
      pupGrd.addColorStop(0.75, 'rgba(18, 12, 18, 0.86)');
      pupGrd.addColorStop(1, 'rgba(22, 14, 20, 0)');
      x.fillStyle = pupGrd;
      x.beginPath();
      x.arc(0, 0, pr * 1.15, 0, Math.PI * 2);
      x.fill();

      // 5. 湿润角膜主高光 + 微弱对侧反光点
      x.fillStyle = 'rgba(255, 252, 248, 0.86)';
      x.beginPath();
      x.ellipse(-rx * 0.30, -rx * 0.26, rx * 0.14, rx * 0.10, -0.35, 0, Math.PI * 2);
      x.fill();
      x.fillStyle = 'rgba(255, 250, 246, 0.45)';
      x.beginPath();
      x.arc(rx * 0.28, rx * 0.26, rx * 0.06, 0, Math.PI * 2);
      x.fill();
      x.restore();
    }
    x.restore();
  }

  // 特定眼型妆效：柔和 3D 双眼皮折痕、立体暗色卧蚕（无生硬横线）、拉长眼尾与根根分明纤长睫毛
  function drawEyeStyleFX(x, scale = 1, ox = 0, oy = 0) {
    if (mkValue('眼型') !== 'slender' || !st.face) return;
    x.save();
    x.translate(ox, oy);
    x.scale(scale, scale);
    x.lineCap = 'round';
    x.lineJoin = 'round';

    for (const e of GEOM.eyes) {
      const { cx, cy, dir } = e;

      // 1. 柔和 3D 双眼皮折痕（中间略深、两端自然虚化消失，绝不画生硬细线）
      const creasePts = [];
      for (let i = 0; i <= 8; i++) {
        const t = i / 8;
        const lx = cx + dir * (-18 + t * 44);
        const ly = cy - 23.0 + (t - 0.36) * (t - 0.36) * 15;
        creasePts.push(forwardMap(lx, ly));
      }
      x.save();
      x.shadowColor = 'rgba(78, 42, 48, 0.38)';
      x.shadowBlur = 2.4 * scale;
      for (let i = 0; i < creasePts.length - 1; i++) {
        const u = (i + 0.5) / (creasePts.length - 1);
        const fade = Math.sin(u * Math.PI); // 两端柔和淡出为 0
        x.strokeStyle = `rgba(92, 50, 56, ${(0.34 * fade).toFixed(3)})`;
        x.lineWidth = 1.0 + 0.5 * fade;
        x.beginPath();
        x.moveTo(creasePts[i].x, creasePts[i].y);
        x.lineTo(creasePts[i + 1].x, creasePts[i + 1].y);
        x.stroke();
      }
      x.restore();

      // 2. 立体暗色卧蚕：先铺一层柔和提亮卧蚕枕，再在下缘用椭圆径向渐变铺暗色卧蚕阴影（零线条）
      const pill = forwardMap(cx + dir * 2, cy + 16.5);
      x.save();
      x.translate(pill.x, pill.y);
      x.rotate(dir * -0.06);
      x.scale(1, 0.24);
      const pGrd = x.createRadialGradient(0, 0, 1, 0, 0, 20);
      pGrd.addColorStop(0, 'rgba(255, 242, 238, 0.26)');
      pGrd.addColorStop(0.65, 'rgba(255, 238, 234, 0.12)');
      pGrd.addColorStop(1, 'rgba(255, 238, 234, 0)');
      x.fillStyle = pGrd;
      x.beginPath();
      x.arc(0, 0, 20, 0, Math.PI * 2);
      x.fill();
      x.restore();

      const sh = forwardMap(cx + dir * 2.5, cy + 21.5);
      x.save();
      x.translate(sh.x, sh.y);
      x.rotate(dir * -0.05);
      x.scale(1, 0.22);
      const sGrd = x.createRadialGradient(0, 0, 1.5, 0, 0, 23);
      sGrd.addColorStop(0, 'rgba(88, 52, 58, 0.30)');
      sGrd.addColorStop(0.55, 'rgba(92, 56, 62, 0.14)');
      sGrd.addColorStop(1, 'rgba(92, 56, 62, 0)');
      x.fillStyle = sGrd;
      x.beginPath();
      x.arc(0, 0, 23, 0, Math.PI * 2);
      x.fill();
      x.restore();

      // 3. 眼尾较长：顺着真实上眼尾自然拉出渐细的深棕眼线
      const lashPt = (t) => forwardMap(cx + dir * (10 + t * 21), cy - 17.5 + t * t * 11.5);
      const s0 = lashPt(0.45);
      const s1 = lashPt(0.85);
      const s2 = lashPt(1.0);
      const tip = { x: s2.x + dir * 10.5, y: s2.y - 2.4 };
      x.fillStyle = 'rgba(46, 24, 32, 0.72)';
      x.beginPath();
      x.moveTo(s0.x, s0.y - 0.6);
      x.quadraticCurveTo(s1.x, s1.y - 1.0, tip.x, tip.y);
      x.quadraticCurveTo(s2.x + dir * 4.0, s2.y + 0.8, s0.x, s0.y + 0.9);
      x.closePath();
      x.fill();

      // 4. 睫毛较长：根粗梢细的弯曲自然上睫毛 + 极细稀疏下尾睫
      x.fillStyle = 'rgba(42, 22, 28, 0.66)';
      for (let k = 0; k < 9; k++) {
        const t = k / 8;
        const p0 = lashPt(0.06 + t * 0.94);
        const len = 5.6 + t * 6.0;
        const ang = dir * (0.18 + t * 0.56);
        const x1 = p0.x + Math.sin(ang) * len;
        const y1 = p0.y - Math.cos(ang) * len * 0.84;
        const mx = p0.x + dir * len * 0.34 * (0.5 + t * 0.5);
        const my = p0.y - len * 0.34;
        const rw = 0.68 - t * 0.18;
        x.beginPath();
        x.moveTo(p0.x - rw, p0.y);
        x.quadraticCurveTo(mx, my, x1, y1);
        x.quadraticCurveTo(mx + rw * 0.5, my + rw * 0.4, p0.x + rw, p0.y);
        x.closePath();
        x.fill();
      }
      x.strokeStyle = 'rgba(54, 30, 38, 0.38)';
      for (let k = 0; k < 4; k++) {
        const t = k / 3;
        const p0 = forwardMap(cx + dir * (12 + t * 13), cy + 12.2 - t * 1.4);
        const len = 2.8 + t * 1.6;
        x.lineWidth = 0.65;
        x.beginPath();
        x.moveTo(p0.x, p0.y);
        x.quadraticCurveTo(p0.x + dir * len * 0.35, p0.y + len * 0.55, p0.x + dir * len * 0.65, p0.y + len * 0.9);
        x.stroke();
      }
    }
    x.restore();
  }

  // 睫型：严格锚定在经 forwardMap 正向映射后的真实上睫毛外缘弧线上
  function drawLash(x, scale = 1, ox = 0, oy = 0) {
    const style = mkValue('睫型');
    if (!style || style === 'natural' || !st.face) return;
    x.save();
    x.translate(ox, oy);
    x.scale(scale, scale);
    x.lineCap = 'round';
    x.lineJoin = 'round';

    for (const e of GEOM.eyes) {
      const { cx, cy, dir } = e;
      const lashPt = (t) => forwardMap(cx + dir * (10 + t * 20), cy - 19 + t * t * 11);
      if (style === 'doll') {
        // 洋娃娃款：5 根细腻翘卷睫毛，直接从真实上睫毛线向外上翘
        x.strokeStyle = 'rgba(56, 30, 44, 0.68)';
        for (let k = 0; k < 5; k++) {
          const t = k / 4;
          const p0 = lashPt(0.18 + t * 0.80);
          const len = 5.2 + t * 4.4;
          const ang = dir * (0.28 + t * 0.42);
          const x1 = p0.x + Math.sin(ang) * len;
          const y1 = p0.y - Math.cos(ang) * len * 0.88;
          const mx = p0.x + dir * (len * 0.34 * (0.6 + t * 0.5));
          const my = p0.y - len * 0.32;
          x.lineWidth = Math.max(0.9, 1.6 - t * 0.65);
          x.beginPath();
          x.moveTo(p0.x, p0.y);
          x.quadraticCurveTo(mx, my, x1, y1);
          x.stroke();
        }
      } else if (style === 'sharp') {
        // 锐利上扬：沿上眼尾顺势拉出微渐细眼线 + 3 根修长上挑尾睫
        const s0 = lashPt(0.55);
        const s1 = lashPt(0.88);
        const s2 = lashPt(1.0);
        const tip = { x: s2.x + dir * 11.5, y: s2.y - 5.2 };
        x.fillStyle = 'rgba(52, 26, 40, 0.72)';
        x.beginPath();
        x.moveTo(s0.x, s0.y - 0.8);
        x.quadraticCurveTo(s1.x, s1.y - 1.2, tip.x, tip.y);
        x.quadraticCurveTo(s2.x + dir * 4.5, s2.y + 0.6, s0.x, s0.y + 1.0);
        x.closePath();
        x.fill();
        x.strokeStyle = 'rgba(52, 26, 40, 0.66)';
        for (let k = 0; k < 3; k++) {
          const t = k / 2;
          const p0 = lashPt(0.62 + t * 0.34);
          const len = 7.5 + t * 4.0;
          const x1 = p0.x + dir * len * 0.92;
          const y1 = p0.y - len * 0.56;
          x.lineWidth = Math.max(0.85, 1.45 - t * 0.5);
          x.beginPath();
          x.moveTo(p0.x, p0.y);
          x.quadraticCurveTo(p0.x + dir * len * 0.48, p0.y - len * 0.16, x1, y1);
          x.stroke();
        }
      }
    }
    x.restore();
  }

  // 表情细节：完全依靠底层真实 3D 液化表达眼睑与唇角变化，这里仅叠加光学高光与柔化阴影
  function drawExpressionFX(x, scale = 1, ox = 0, oy = 0) {
    const mood = mkValue('表情');
    if (!mood || mood === 'calm') return;
    const L = GEOM.lips;
    x.save();
    x.translate(ox, oy);
    x.scale(scale, scale);

    // 1. 眼部光学细节（高光 / 睫线加深），绝不在眼球上贴色块
    for (const e of GEOM.eyes) {
      const { cx, cy, dir } = e;
      if (mood === 'smile' || mood === 'happy') {
        const hi = forwardMap(cx - 5.5, cy - 5.5);
        const r = mood === 'happy' ? 3.2 : 2.5;
        const grd = x.createRadialGradient(hi.x, hi.y, 0, hi.x, hi.y, r * 1.6);
        grd.addColorStop(0, 'rgba(255,255,255,0.92)');
        grd.addColorStop(0.55, 'rgba(255,255,255,0.55)');
        grd.addColorStop(1, 'rgba(255,255,255,0)');
        x.fillStyle = grd;
        x.beginPath();
        x.arc(hi.x, hi.y, r * 1.6, 0, Math.PI * 2);
        x.fill();
      } else if (mood === 'wow') {
        // 惊喜：左上象限 4 角星光高光 + 右下辅高光点（不遮挡瞳孔中心）
        const stPt = forwardMap(cx - 6, cy - 5);
        const sr = 4.8;
        x.fillStyle = 'rgba(255, 255, 255, 0.94)';
        x.beginPath();
        x.moveTo(stPt.x, stPt.y - sr);
        x.quadraticCurveTo(stPt.x + sr * 0.22, stPt.y - sr * 0.22, stPt.x + sr, stPt.y);
        x.quadraticCurveTo(stPt.x + sr * 0.22, stPt.y + sr * 0.22, stPt.x, stPt.y + sr);
        x.quadraticCurveTo(stPt.x - sr * 0.22, stPt.y + sr * 0.22, stPt.x - sr, stPt.y);
        x.quadraticCurveTo(stPt.x - sr * 0.22, stPt.y - sr * 0.22, stPt.x, stPt.y - sr);
        x.fill();
        const g2 = forwardMap(cx + 6.5, cy + 5.5);
        x.fillStyle = 'rgba(255, 255, 255, 0.80)';
        x.beginPath();
        x.arc(g2.x, g2.y, 1.9, 0, Math.PI * 2);
        x.fill();
      } else if (mood === 'shy') {
        // 水润下瞳孔微光
        const g2 = forwardMap(cx - 3.5, cy + 5.5);
        x.fillStyle = 'rgba(255, 255, 255, 0.72)';
        x.beginPath();
        x.arc(g2.x, g2.y, 2.2, 0, Math.PI * 2);
        x.fill();
      } else if (mood === 'cool') {
        // 顺着真实液化后的上睫毛弧线轻描加深，凸显半眯冷艳眼神
        const pts = [];
        for (let i = 0; i <= 6; i++) {
          const t = i / 6;
          pts.push(forwardMap(cx + dir * (-18 + t * 44), cy - 17 + (t - 0.35) * (t - 0.35) * 18));
        }
        x.strokeStyle = 'rgba(48, 24, 38, 0.45)';
        x.lineWidth = 1.6;
        x.lineCap = 'round';
        x.beginPath();
        x.moveTo(pts[0].x, pts[0].y);
        for (let i = 1; i < pts.length; i++) x.lineTo(pts[i].x, pts[i].y);
        x.stroke();
      }
    }

    // 2. 脸颊害羞斜纹（随苹果肌形变走）
    if (mood === 'shy') {
      x.strokeStyle = 'rgba(235, 112, 138, 0.30)';
      x.lineWidth = 1.3;
      x.lineCap = 'round';
      for (const c of GEOM.cheeks) {
        const bp = forwardMap(c.cx, c.cy);
        for (const off of [-7, 0, 7]) {
          x.beginPath();
          x.moveTo(bp.x + off - 2.4, bp.y + 4.8);
          x.lineTo(bp.x + off + 2.4, bp.y - 4.8);
          x.stroke();
        }
      }
    }

    // 3. 唇部与眉间柔化光学阴影（绝不贴生硬纯色椭圆）
    if (mood === 'smile') {
      for (const corner of [L.cornerL, L.cornerR]) {
        const p = forwardMap(corner.cx, corner.cy);
        const grd = x.createRadialGradient(p.x, p.y, 0, p.x, p.y, 4.5);
        grd.addColorStop(0, 'rgba(138, 56, 72, 0.24)');
        grd.addColorStop(1, 'rgba(138, 56, 72, 0)');
        x.fillStyle = grd;
        x.beginPath();
        x.arc(p.x, p.y, 4.5, 0, Math.PI * 2);
        x.fill();
      }
    } else if (mood === 'happy') {
      const m = forwardMap(L.cx, L.cy + 0.5);
      x.save();
      x.translate(m.x, m.y);
      x.scale(1, 0.32);
      const grd = x.createRadialGradient(0, 0, 1.5, 0, 0, 10.5);
      grd.addColorStop(0, 'rgba(128, 38, 56, 0.52)');
      grd.addColorStop(0.65, 'rgba(148, 54, 72, 0.34)');
      grd.addColorStop(1, 'rgba(148, 54, 72, 0)');
      x.fillStyle = grd;
      x.beginPath();
      x.arc(0, 0, 10.5, 0, Math.PI * 2);
      x.fill();
      x.restore();
      // 上内缘柔和微白齿光
      const tg = x.createRadialGradient(m.x, m.y - 1.3, 0, m.x, m.y - 1.3, 6.2);
      tg.addColorStop(0, 'rgba(255, 248, 246, 0.55)');
      tg.addColorStop(1, 'rgba(255, 248, 246, 0)');
      x.fillStyle = tg;
      x.beginPath();
      x.ellipse(m.x, m.y - 1.3, 6.2, 1.3, 0, 0, Math.PI * 2);
      x.fill();
      // 下唇柔和水光高光
      const hl = forwardMap(L.cx, L.cy + 6.5);
      x.fillStyle = 'rgba(255, 242, 246, 0.34)';
      x.beginPath();
      x.ellipse(hl.x, hl.y, 5.5, 1.6, 0, 0, Math.PI * 2);
      x.fill();
    } else if (mood === 'wow') {
      const m = forwardMap(L.cx, L.cy + 1);
      x.save();
      x.translate(m.x, m.y);
      x.scale(1, 0.77);
      const grd = x.createRadialGradient(0, 0, 1.0, 0, 0, 6.8);
      grd.addColorStop(0, 'rgba(116, 30, 48, 0.60)');
      grd.addColorStop(0.65, 'rgba(142, 46, 66, 0.36)');
      grd.addColorStop(1, 'rgba(142, 46, 66, 0)');
      x.fillStyle = grd;
      x.beginPath();
      x.arc(0, 0, 6.8, 0, Math.PI * 2);
      x.fill();
      x.restore();
      const hl = forwardMap(L.cx, L.cy + 6.8);
      x.fillStyle = 'rgba(255, 244, 246, 0.38)';
      x.beginPath();
      x.ellipse(hl.x, hl.y, 4.2, 1.4, 0, 0, Math.PI * 2);
      x.fill();
    } else if (mood === 'pouty') {
      const m = forwardMap(L.cx, L.cy + 9);
      const grd = x.createRadialGradient(m.x, m.y, 1, m.x, m.y, 11);
      grd.addColorStop(0, 'rgba(128, 66, 80, 0.24)');
      grd.addColorStop(1, 'rgba(128, 66, 80, 0)');
      x.fillStyle = grd;
      x.beginPath();
      x.ellipse(m.x, m.y, 11, 3.6, 0, 0, Math.PI * 2);
      x.fill();
      for (const b of GEOM.brows) {
        const bp = forwardMap(b.cx - b.dir * 22, b.cy + 2);
        const bg = x.createRadialGradient(bp.x, bp.y, 0.5, bp.x, bp.y, 6.5);
        bg.addColorStop(0, 'rgba(124, 70, 78, 0.24)');
        bg.addColorStop(1, 'rgba(124, 70, 78, 0)');
        x.fillStyle = bg;
        x.beginPath();
        x.arc(bp.x, bp.y, 6.5, 0, Math.PI * 2);
        x.fill();
      }
    }
    x.restore();
  }

  // ---------- 背景 ----------
  function drawBackground(x, w, h) {
    const spec = st.bgSpec || { sky: ['#ffd7e8', '#ffb3cd'], floor: '#ffeaf3', accent: '#ff8fb0' };
    // 实景背景优先：cover 铺满、等比不变形；无图时回退纯色渐变
    const realBg = st.bgId && st.bgImages.get(st.bgId);
    if (realBg) {
      const iw = realBg.naturalWidth, ih = realBg.naturalHeight;
      const scale = Math.max(w / iw, h / ih);
      const dw = iw * scale, dh = ih * scale;
      x.drawImage(realBg, (w - dw) / 2, (h - dh) / 2, dw, dh);
      return;
    }
    const sky = spec.sky || ['#f6e8ff', '#e2d2ff'];
    const grd = x.createLinearGradient(0, 0, 0, h);
    grd.addColorStop(0, sky[0]);
    grd.addColorStop(1, sky[1] || sky[0]);
    x.fillStyle = grd;
    x.fillRect(0, 0, w, h);
    // 顶部柔光：只提亮背景层次，不在人物脸/身体后方堆白
    // （这层画在人物之前，不会遮挡，但强度过高会让背景中间发脏）
    const glow = x.createRadialGradient(w * 0.5, h * 0.26, 0, w * 0.5, h * 0.26, Math.max(w, h) * 0.55);
    glow.addColorStop(0, 'rgba(255,255,255,0.22)');
    glow.addColorStop(0.55, 'rgba(255,255,255,0.07)');
    glow.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = glow;
    x.fillRect(0, 0, w, h);
    if (spec.floor) {
      const fg = x.createLinearGradient(0, h * 0.74, 0, h);
      fg.addColorStop(0, 'rgba(255,255,255,0)');
      fg.addColorStop(1, spec.floor);
      x.fillStyle = fg;
      x.fillRect(0, h * 0.74, w, h * 0.26);
    }
    if (spec.accent) {
      x.save();
      x.globalAlpha = 0.15;
      x.fillStyle = spec.accent;
      for (const [px, py, pr] of [[0.12, 0.18, 0.09], [0.86, 0.14, 0.06], [0.2, 0.66, 0.05], [0.9, 0.58, 0.08], [0.5, 0.08, 0.05]]) {
        x.beginPath(); x.arc(w * px, h * py, Math.min(w, h) * pr, 0, Math.PI * 2); x.fill();
      }
      x.restore();
    }
  }

  function shouldHideShoes() {
    if (st.selection.dress && st.selection.dress !== 'none') {
      return !!CATALOG.dress[st.selection.dress]?.spec?.hideShoes;
    }
    return !!CATALOG.bottom[st.selection.bottom]?.spec?.hideShoes;
  }

  function getLayerOrder() {
    const hideShoes = shouldHideShoes();
    if (st.selection.dress && st.selection.dress !== 'none') {
      return hideShoes ? ['dress', 'hair', 'accessory'] : ['shoes', 'dress', 'hair', 'accessory'];
    }
    const topSpec = CATALOG.top[st.selection.top]?.spec || {};
    const botSpec = CATALOG.bottom[st.selection.bottom]?.spec || {};
    if (botSpec.isOverall && !topSpec.outerwear) {
      return hideShoes ? ['top', 'bottom', 'hair', 'accessory'] : ['shoes', 'top', 'bottom', 'hair', 'accessory'];
    }
    if (botSpec.overShoes || st.selection.shoes === 'boot') {
      return hideShoes ? ['bottom', 'top', 'hair', 'accessory'] : ['shoes', 'bottom', 'top', 'hair', 'accessory'];
    }
    return hideShoes ? ['bottom', 'top', 'hair', 'accessory'] : ['bottom', 'shoes', 'top', 'hair', 'accessory'];
  }

  function getRenderItems() {
    const base = getLayerOrder();
    const out = [];
    const accMap = st.selection.accessories && typeof st.selection.accessories === 'object'
      ? st.selection.accessories
      : null;
    const legacyAccId = !accMap && st.selection.accessory && st.selection.accessory !== 'none'
      ? st.selection.accessory
      : null;
    const legacyIsEar = !!legacyAccId && CATALOG.accessory[legacyAccId]?.spec?.category === 'ear';
    // 露耳发型（bun / braid，发丝别在耳后）：耳饰置于头发之后以正常显示在耳垂上；
    // 遮耳发型（twin / long / bob / pony / hime / wavy）：耳饰置于头发之前避免穿模压在发丝上。
    const earOverHair = CATALOG.hair[st.selection.hair]?.spec?.earCover === 'none';
    const hasDress = !!(st.selection.dress && st.selection.dress !== 'none');
    const wearSpec = hasDress
      ? (CATALOG.dress[st.selection.dress]?.spec || {})
      : (CATALOG.top[st.selection.top]?.spec || {});
    const neckId = accMap && accMap.neck && accMap.neck !== 'none' ? accMap.neck : null;
    const neckSpec = neckId ? (CATALOG.accessory[neckId]?.spec || {}) : {};
    const neckUnderHair = !!neckId && neckSpec.layerPos === 'underHair';
    // 高领/毛领斗篷下若佩戴锁骨项链，将其置于领口衣物之下防止穿模硬叠
    const neckUnderGarment = neckUnderHair && !!wearSpec.highCollar && !!neckSpec.isCollarbone;

    for (const slot of base) {
      if (slot === 'dress' || slot === 'top') {
        if (neckUnderGarment && neckId) out.push(['accessory', neckId]);
        const id = st.selection[slot];
        if (id && id !== 'none') out.push([slot, id]);
      } else if (slot === 'hair') {
        if (neckUnderHair && !neckUnderGarment && neckId) out.push(['accessory', neckId]);
        if (!earOverHair) {
          if (accMap && accMap.ear && accMap.ear !== 'none') {
            out.push(['accessory', accMap.ear]);
          } else if (legacyIsEar) {
            out.push(['accessory', legacyAccId]);
          }
        }
        const hid = st.selection.hair;
        if (hid && hid !== 'none') out.push(['hair', hid]);
      } else if (slot === 'accessory') {
        if (accMap) {
          if (neckId && !neckUnderHair) out.push(['accessory', neckId]);
          if (earOverHair && accMap.ear && accMap.ear !== 'none') {
            out.push(['accessory', accMap.ear]);
          }
          if (accMap.face && accMap.face !== 'none') out.push(['accessory', accMap.face]);
          if (accMap.head && accMap.head !== 'none') out.push(['accessory', accMap.head]);
        } else if (legacyAccId && (!legacyIsEar || earOverHair)) {
          out.push(['accessory', legacyAccId]);
        }
      } else {
        const id = st.selection[slot];
        if (id && id !== 'none') out.push([slot, id]);
      }
    }
    return out;
  }

  const hairClipCanvas = document.createElement('canvas');
  hairClipCanvas.width = BODY_W; hairClipCanvas.height = BODY_H;
  const hctx = hairClipCanvas.getContext('2d');

  // 戴上「雪绒冬日帽」时，仅裁掉高发型穿出帽顶上方（y<155）的发髻/顶结，保留完整刘海与双马尾自然弧度
  function clippedHairImage(im) {
    const headAcc = (st.selection.accessories && st.selection.accessories.head) || st.selection.accessory;
    const hId = st.selection.hair;
    if (headAcc !== 'furhat' || !['twin', 'bun', 'pony'].includes(hId)) return im;
    hctx.clearRect(0, 0, BODY_W, BODY_H);
    hctx.drawImage(im, 0, 0, BODY_W, BODY_H);
    hctx.save();
    hctx.globalCompositeOperation = 'destination-out';
    if (hId === 'bun') {
      hctx.fillRect(460, 0, 235, 115);
    } else if (hId === 'pony') {
      hctx.fillRect(360, 0, 390, 200);
      const grd = hctx.createLinearGradient(0, 200, 0, 235);
      grd.addColorStop(0, 'rgba(0,0,0,1)');
      grd.addColorStop(1, 'rgba(0,0,0,0)');
      hctx.fillStyle = grd;
      hctx.fillRect(360, 200, 390, 35);
    } else if (hId === 'twin') {
      // 仅擦除帽冠上方漏出的蝴蝶结尖角（x 438..714, y 0..155），绝不碰刘海或双马尾侧边
      hctx.fillRect(438, 0, 276, 155);
    }
    hctx.restore();
    return hairClipCanvas;
  }

  // 帽檐压发接触阴影：让冬日帽自然贴合在头发/刘海上方，消除悬浮贴图感
  function drawFurhatShadow(x, scale = 1, ox = 0, oy = 0) {
    const headAcc = (st.selection.accessories && st.selection.accessories.head) || st.selection.accessory;
    if (headAcc !== 'furhat') return;
    x.save();
    x.translate(ox, oy);
    x.scale(scale, scale);
    x.translate(576, 266);
    x.scale(1, 0.22);
    const grd = x.createRadialGradient(0, 0, 0, 0, 0, 170);
    grd.addColorStop(0, 'rgba(58, 34, 50, 0.16)');
    grd.addColorStop(0.65, 'rgba(58, 34, 50, 0.08)');
    grd.addColorStop(1, 'rgba(58, 34, 50, 0)');
    x.fillStyle = grd;
    x.beginPath();
    x.arc(0, 0, 170, 0, Math.PI * 2);
    x.fill();
    x.restore();
  }

  // ---------- 主体合成（底板形变 + 妆容着色 + 表情细节 + 睫型 + 智能叠放） ----------
  function composeBody() {
    const body = st.images.get('body');
    if (!body) return false;
    const tintWasDirty = st.tintDirty;
    refreshShape();                      // 五官/脸型/表情 → 采样链 + 底板形变块（带缓存）
    if (st.tintDirty) buildTint();
    if (tintWasDirty) st.tintWarp = null;
    bctx.clearRect(0, 0, BODY_W, BODY_H);
    bctx.drawImage(body, 0, 0, BODY_W, BODY_H);
    if (shouldHideShoes()) bctx.clearRect(400, 1945, 352, BODY_H - 1945);
    if (st.bodyWarp && st.warpBox) bctx.putImageData(st.bodyWarp, st.warpBox.x, st.warpBox.y);
    // 妆容与睫毛画在素体之上、刘海与眼镜之下，避免遮挡或染脏刘海/镜框
    if (st.tint) {
      if (st.ops && !st.tintWarp) refreshTintWarp();
      bctx.save();
      bctx.globalCompositeOperation = 'color';
      bctx.drawImage(st.tintWarp || st.tint, 0, 0);
      bctx.restore();
    }
    drawRealisticEyes(bctx);
    drawEyeStyleFX(bctx);
    drawExpressionFX(bctx);
    drawLash(bctx);
    for (const [slot, id] of getRenderItems()) {
      if (slot === 'accessory' && id === 'furhat') drawFurhatShadow(bctx);
      const rawIm = st.images.get(`${slot}:${id}`);
      if (!rawIm) continue;
      const im = slot === 'hair' ? clippedHairImage(rawIm) : rawIm;
      const wIm = getWarpedLayer(slot, id, im, 1, 0, 0, BODY_W, BODY_H);
      bctx.drawImage(wIm || im, 0, 0, BODY_W, BODY_H);
    }
    st.dirty = false;
    return true;
  }

  // ---------- 2x 高清面部特写合成 ----------
  function composeFaceHD(srcX, srcY, srcW, srcH) {
    const body = st.images.get('body');
    const fw = Math.round(srcW * 2), fh = Math.round(srcH * 2);
    if (faceCanvas.width !== fw || faceCanvas.height !== fh) {
      faceCanvas.width = fw; faceCanvas.height = fh;
    }
    fctx.clearRect(0, 0, fw, fh);
    fctx.imageSmoothingEnabled = true;
    fctx.imageSmoothingQuality = 'high';
    fctx.drawImage(body, srcX * 2, srcY * 2, srcW * 2, srcH * 2, 0, 0, fw, fh);
    if (st.ops && st.warpBox && st.bodyPixHD) {
      if (!st.bodyWarpHD) st.bodyWarpHD = warpBox(st.bodyPixHD, st.warpBox, 2, HD_BOX.x, HD_BOX.y);
      fctx.putImageData(st.bodyWarpHD, (st.warpBox.x - srcX) * 2, (st.warpBox.y - srcY) * 2);
    }
    if (st.tint) {
      if (st.ops && !st.tintWarp) refreshTintWarp();
      fctx.save();
      fctx.globalCompositeOperation = 'color';
      fctx.drawImage(st.tintWarp || st.tint, srcX, srcY, srcW, srcH, 0, 0, fw, fh);
      fctx.restore();
    }
    drawRealisticEyes(fctx, 2, -srcX * 2, -srcY * 2);
    drawEyeStyleFX(fctx, 2, -srcX * 2, -srcY * 2);
    drawExpressionFX(fctx, 2, -srcX * 2, -srcY * 2);
    drawLash(fctx, 2, -srcX * 2, -srcY * 2);
    for (const [slot, id] of getRenderItems()) {
      if (slot === 'accessory' && id === 'furhat') drawFurhatShadow(fctx, 2, -srcX * 2, -srcY * 2);
      const rawIm = st.images.get(`${slot}:${id}`);
      if (!rawIm) continue;
      const im = slot === 'hair' ? clippedHairImage(rawIm) : rawIm;
      const wIm = getWarpedLayer(slot, id, im, 2, srcX, srcY, srcW, srcH);
      if (wIm) fctx.drawImage(wIm, 0, 0);
      else fctx.drawImage(im, srcX, srcY, srcW, srcH, 0, 0, fw, fh);
    }
  }

  // ---------- 渲染入口 ----------
  function renderTo(x, w, h, view, studioOverride = null) {
    const stu = studioOverride || st.studio;
    if (stu && stu.active && view !== 'face') {
      if (!composeBody()) return;
      renderStudioComposite(x, w, h, drawBackground, bodyCanvas, stu, st.studioMeta);
      st.draws++;
      return;
    }
    x.clearRect(0, 0, w, h);
    drawBackground(x, w, h);
    if (!composeBody()) return;
    x.imageSmoothingEnabled = true;
    x.imageSmoothingQuality = 'high';
    if (view === 'face') {
      const z = ZOOM;
      const scale = Math.min(w / z.w, h / z.h);
      const srcY = Math.max(0, z.y - 46);
      const srcW = Math.min(BODY_W, Math.max(z.w, w / scale));
      const srcX = Math.max(0, Math.min(BODY_W - srcW, z.x + z.w / 2 - srcW / 2));
      const srcH = Math.min(BODY_H - srcY, Math.max(z.h + 46, h / scale));
      const dw = srcW * scale, dh = srcH * scale;
      if (st.bodyPixHD) {
        composeFaceHD(srcX, srcY, srcW, srcH);
        x.drawImage(faceCanvas, 0, 0, faceCanvas.width, faceCanvas.height, (w - dw) / 2, Math.max(0, (h - dh) / 2), dw, dh);
      } else {
        x.drawImage(bodyCanvas, srcX, srcY, srcW, srcH, (w - dw) / 2, Math.max(0, (h - dh) / 2), dw, dh);
      }
    } else {
      const scale = Math.min(w / BODY_W, h / BODY_H);
      const dw = BODY_W * scale, dh = BODY_H * scale;
      x.drawImage(bodyCanvas, (w - dw) / 2, (h - dh) / 2, dw, dh);
    }
    st.draws++;
  }

  function resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(1, Math.round(rect.width * dpr));
    const h = Math.max(1, Math.round(rect.height * dpr));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; st.dirty = true; }
    return { w, h };
  }

  function render(force) {
    if (!st.ready) return false;
    const { w, h } = resize();
    if (!force && !st.dirty) return true;
    renderTo(ctx, w, h, st.view);
    return true;
  }

  function snapshot(width = 720) {
    const c = document.createElement('canvas');
    const face = st.view === 'face';
    const ratio = face ? ZOOM.h / ZOOM.w : BODY_H / BODY_W;
    const w = width, h = Math.round(width * ratio);
    c.width = w; c.height = h;
    renderTo(c.getContext('2d'), w, h, st.view);
    try {
      return c.toDataURL('image/png');
    } catch (err) {
      st.exportError = String(err && err.message ? err.message : err);
      st.exportable = false;
      return null;
    }
  }

  function previewStudioCanvas(width = 480, height = 720, meta = null) {
    if (!st.ready) return null;
    if (meta) st.studioMeta = { ...meta };
    const c = document.createElement('canvas');
    c.width = width; c.height = height;
    renderTo(c.getContext('2d'), width, height, 'full', { ...st.studio, active: true });
    return c;
  }

  function exportPoster(width = 900, meta = null) {
    const height = Math.round(width * 1.5);
    const c = previewStudioCanvas(width, height, meta);
    if (!c) return null;
    try {
      return c.toDataURL('image/png');
    } catch (err) {
      st.exportError = String(err && err.message ? err.message : err);
      st.exportable = false;
      return null;
    }
  }

  const markDirty = () => { st.dirty = true; st.tintDirty = true; };

  function previewCanvas(view = st.view, width = 236, height = 352) {
    if (!st.ready) return null;
    const c = document.createElement('canvas');
    c.width = width; c.height = height;
    renderTo(c.getContext('2d'), width, height, view, { active: false });
    return c;
  }

  return {
    load, render, snapshot, resize, setLayerIds, previewCanvas, previewStudioCanvas, exportPoster,
    get ready() { return st.ready; },
    get error() { return st.error; },
    get view() { return st.view; },
    get draws() { return st.draws; },
    get exportable() { return st.exportable; },
    get exportError() { return st.exportError; },
    setView(v) { st.view = v === 'face' ? 'face' : 'full'; st.dirty = true; render(); },
    setSelection(sel) { st.selection = { ...st.selection, ...sel }; st.dirty = true; render(); },
    setMakeup(mk) { st.makeup = { ...mk }; st.tintDirty = true; st.dirty = true; render(); },
    setBackground(spec) { st.bgSpec = spec; st.dirty = true; render(); },
    setScene(id) { st.bgId = BG_SCENES.includes(id) ? id : null; st.dirty = true; render(); },
    setStudio(cfg, meta) {
      st.studio = { ...DEFAULT_STUDIO, ...(cfg || {}), stickers: Array.isArray(cfg?.stickers) ? [...cfg.stickers] : [] };
      if (meta) st.studioMeta = { ...meta };
      st.dirty = true; render();
    },
    invalidate() { markDirty(); render(); },
    stats() {
      const items = getRenderItems();
      const layers = items.reduce((n, [s, id]) => n + (st.images.get(`${s}:${id}`) ? 1 : 0), 0);
      const loaded = LAYER_ORDER.reduce((n, s) => n + (st.layerIds[s] || []).filter((id) => st.images.has(`${s}:${id}`)).length, 0);
      return { fps: 0, triangles: 0, calls: layers + 2, layers, loaded, draws: st.draws, ready: st.ready, view: st.view, faceWarp: !!st.bodyWarp, shape: st.geoKey || '' };
    },
  };
}
