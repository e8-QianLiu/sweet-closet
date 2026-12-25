// 纸娃娃渲染核心：把 AI 生成的服装图层按部位叠加渲染到 2D canvas
//  - 舞台视图：全身纸娃娃
//  - 妆造台视图：脸部放大特写（与全身共用同一张合成图，所见即所得）
// 妆容通过「瞳色 / 唇色 / 腮红 / 眼影 / 睫型」五组五官实时着色，无需实时 3D 渲染。
const BODY = './assets/doll/body.webp';
const MASK_IRIS = './assets/doll/makeup/mask_iris.webp';
const MASK_LIPS = './assets/doll/makeup/mask_lips.webp';
const FACE_JSON = './assets/doll/makeup/face.json';
const LAYER_DIR = './assets/doll/layers/';
const BG_DIR = './assets/doll/bg/';          // 实景背景图（bg_<id>.webp）
const BG_SCENES = ['heart', 'star', 'garden', 'candy', 'sea', 'rainbow', 'castle', 'moon'];

// 叠放顺序：先下装再上装，发型压住肩部，配饰在最上层
export const LAYER_ORDER = ['bottom', 'shoes', 'top', 'hair', 'accessory'];
const BODY_W = 1152, BODY_H = 2048;
// 妆造台取景框（身体坐标系 1152x2048）
const ZOOM = { x: 396, y: 118, w: 404, h: 442 };

// ---------- 五官 / 脸型 / 表情：像素位移场局部形变 ----------
// 不重画五官，而是对底板做平滑的「液化」采样：保留 AI 原图的 3D 质感与光影。
// 所有参数 = 视觉位移（px，+x 右 / +y 下）或倍率（>1 放大 / 变厚）。
const GEOM = {
  // 轮廓锚点（由清洗后的 body.webp 实测）
  faceL: { cx: 495, cy: 385 }, faceR: { cx: 662, cy: 385 },
  jawL: { cx: 518, cy: 418 }, jawR: { cx: 639, cy: 418 },
  chin: { cx: 579, cy: 438 },
  // 眼睛锚点取 mask_iris 实测中心
  eyes: [{ cx: 525.7, cy: 331.8, dir: -1 }, { cx: 624.8, cy: 329.9, dir: 1 }],
  // 眉毛实测 y≈293
  brows: [{ cx: 523, cy: 293, dir: -1 }, { cx: 634, cy: 293, dir: 1 }],
  browArch: [{ cx: 512, cy: 290 }, { cx: 646, cy: 290 }],
  // 唇心取 mask_lips 实测中心
  lips: { cx: 578.8, cy: 408.6, cornerL: { cx: 544, cy: 410 }, cornerR: { cx: 614, cy: 410 } },
  // 苹果肌位于眼下颧骨内侧
  cheeks: [{ cx: 518, cy: 372 }, { cx: 640, cy: 372 }],
};

const SHAPE_DEF = {
  faceW: 0, faceJaw: 0, faceChin: 0, eyeSx: 1, eyeSy: 1, eyeTilt: 0,
  browLift: 0, browTilt: 0, browArch: 0, browSy: 1, cheekLift: 0,
  lipSx: 1, lipSy: 1, lipSmile: 0, blush: 1,
};
const SHAPE_MUL = { eyeSx: 1, eyeSy: 1, browSy: 1, lipSx: 1, lipSy: 1, blush: 1 };
const SHAPE_LIMIT = { faceW: 7, faceJaw: 7, faceChin: 6, browLift: 6.5, browTilt: 0.20, browArch: 5.5, cheekLift: 5.5, lipSmile: 9.0, eyeTilt: 0.16 };
const SHAPE_GEOM_KEYS = ['faceW', 'faceJaw', 'faceChin', 'eyeSx', 'eyeSy', 'eyeTilt', 'browLift', 'browTilt', 'browArch', 'browSy', 'cheekLift', 'lipSx', 'lipSy', 'lipSmile'];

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
    eyeSx: [0.88, 1.14], eyeSy: [0.78, 1.16],
    browSy: [0.85, 1.22],
    lipSx: [0.82, 1.16], lipSy: [0.82, 1.22],
    blush: [0.4, 2.0],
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
const FILE_PREFIX = { hair: 'hair', top: 'top', bottom: 'bottom', shoes: 'shoes', accessory: 'acc' };
const layerSrc = (slot, id) => `${LAYER_DIR}L_${FILE_PREFIX[slot] || slot}_${id}.webp`;

export function createDoll(canvas) {
  const st = {
    selection: { hair: 'twin', top: 'sailor', bottom: 'pleat', shoes: 'canvas', accessory: 'bow' },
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
    layerIds: { hair: [], top: [], bottom: [], shoes: [], accessory: [] },
    // 面部形变
    shape: null,
    geoKey: null,
    ops: null,
    warpBox: null,
    bodyWarp: null,
    bodyWarpHD: null,
    bodyPix: null,
    bodyPixHD: null,
    canWarp: false,
    tintWarp: null,
    tintWarpCanvas: null,
    tintCtx: null,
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

  // 采样链：每个 op 描述「某个局部区域里，输出像素该回到源图的哪个位置」
  function buildOps(sh) {
    const ops = [];
    const add = (cx, cy, rx, ry, fn) => ops.push({ x0: cx - rx, y0: cy - ry, x1: cx + rx, y1: cy + ry, w: ellipseW(cx, cy, rx, ry), fn });

    // 脸宽：颧侧轮廓外扩/内收（正 = 更宽）
    if (sh.faceW) {
      add(GEOM.faceL.cx, GEOM.faceL.cy, 44, 46, (p, w) => { p.x += sh.faceW * w; });
      add(GEOM.faceR.cx, GEOM.faceR.cy, 44, 46, (p, w) => { p.x -= sh.faceW * w; });
    }
    // 下颌（正 = 更宽）
    if (sh.faceJaw) {
      add(GEOM.jawL.cx, GEOM.jawL.cy, 38, 36, (p, w) => { p.x += sh.faceJaw * w; });
      add(GEOM.jawR.cx, GEOM.jawR.cy, 38, 36, (p, w) => { p.x -= sh.faceJaw * w; });
    }
    // 下巴长度（正 = 更长）
    if (sh.faceChin) add(GEOM.chin.cx, GEOM.chin.cy, 52, 30, (p, w) => { p.y -= sh.faceChin * w; });

    // 眉毛：抬眉 / 挑眉 / 加粗
    if (sh.browLift || sh.browTilt || sh.browSy !== 1) {
      for (const b of GEOM.brows) {
        add(b.cx, b.cy, 44, 16, (p, w) => {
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
      for (const a of GEOM.browArch) add(a.cx, a.cy, 22, 12, (p, w) => { p.y += sh.browArch * w; });
    }

    // 眼睛：大小 + 眼尾上挑/下垂
    if (sh.eyeSx !== 1 || sh.eyeSy !== 1 || sh.eyeTilt) {
      for (const e of GEOM.eyes) {
        add(e.cx, e.cy, 48, 30, (p, w) => {
          const dx = p.x - e.cx;
          let dy = p.y - e.cy;
          if (sh.eyeTilt) dy += sh.eyeTilt * (dx * e.dir) * w;
          const ax = dx * (1 + (1 / sh.eyeSx - 1) * w);
          dy *= 1 + (1 / sh.eyeSy - 1) * w;
          p.x = e.cx + ax; p.y = e.cy + dy;
        });
      }
    }

    // 苹果肌微提（不牵扯下眼睑与嘴角）
    if (sh.cheekLift) {
      for (const c of GEOM.cheeks) add(c.cx, c.cy, 34, 26, (p, w) => { p.y += sh.cheekLift * w; });
    }

    // 唇形：宽窄厚薄 + 嘴角上扬/下压
    if (sh.lipSx !== 1 || sh.lipSy !== 1) {
      const L = GEOM.lips;
      add(L.cx, L.cy, 46, 24, (p, w) => {
        p.x = L.cx + (p.x - L.cx) * (1 + (1 / sh.lipSx - 1) * w);
        p.y = L.cy + (p.y - L.cy) * (1 + (1 / sh.lipSy - 1) * w);
      });
    }
    // 嘴角上扬/下压：整段唇部做平滑抛物线弧
    if (sh.lipSmile) {
      const L = GEOM.lips;
      add(L.cx, L.cy + 1, 56, 26, (p, w) => {
        const t = Math.min(1, Math.abs(p.x - L.cx) / 36);
        p.y += sh.lipSmile * t * t * w;
      });
    }
    return ops;
  }

  function applyOps(x, y) {
    P.x = x; P.y = y;
    const list = st.ops;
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

  // Catmull-Rom 双三次权重（放大眼/唇时不发糊，比双线性锐利得多）
  function cubicW(f, out) {
    const f2 = f * f, f3 = f2 * f;
    out[0] = -0.5 * f3 + f2 - 0.5 * f;
    out[1] = 1.5 * f3 - 2.5 * f2 + 1;
    out[2] = -1.5 * f3 + 2 * f2 + 0.5 * f;
    out[3] = 0.5 * f3 - 0.5 * f2;
  }

  // 把 srcData 的 box 区域按当前采样链重采样（支持 1x 全身与 2x 高清面部）
  function warpBox(srcData, box, scale = 1, offX = 0, offY = 0) {
    const bw = box.w * scale, bh = box.h * scale;
    const out = new ImageData(bw, bh);
    const src = srcData.data, SW = srcData.width, SH = srcData.height;
    const od = out.data;
    const wx = new Float32Array(4), wy = new Float32Array(4);
    let o = 0;
    for (let j = 0; j < bh; j++) {
      const y = box.y + j / scale;
      for (let i = 0; i < bw; i++) {
        const p = applyOps(box.x + i / scale, y);
        let sx = (p.x - offX) * scale, sy = (p.y - offY) * scale;
        if (sx < 0) sx = 0; else if (sx > SW - 1) sx = SW - 1;
        if (sy < 0) sy = 0; else if (sy > SH - 1) sy = SH - 1;
        const x0 = sx | 0, y0 = sy | 0;
        cubicW(sx - x0, wx);
        cubicW(sy - y0, wy);
        let ar = 0, ag = 0, ab = 0, aa = 0;
        for (let ky = 0; ky < 4; ky++) {
          const yy = y0 - 1 + ky;
          if (yy < 0 || yy >= SH) continue;
          const wyv = wy[ky];
          if (wyv === 0) continue;
          const row = yy * SW;
          for (let kx = 0; kx < 4; kx++) {
            const xx = x0 - 1 + kx;
            if (xx < 0 || xx >= SW) continue;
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
        o += 4;
      }
    }
    return out;
  }

  // 参数变化时重建：采样链 + 底板形变块（缓存，重复渲染零开销）
  function refreshShape() {
    const sh = shapeOf(st.makeup);
    st.shape = sh;
    const key = SHAPE_GEOM_KEYS.map((k) => sh[k]).join('|');
    if (key === st.geoKey) return;
    st.geoKey = key;
    st.tintWarp = null;
    const ops = buildOps(sh);
    if (!st.canWarp || !ops.length) { st.ops = null; st.bodyWarp = null; st.bodyWarpHD = null; st.warpBox = null; return; }
    st.ops = ops;
    let x0 = BODY_W, y0 = BODY_H, x1 = 0, y1 = 0;
    for (const op of ops) {
      if (op.x0 < x0) x0 = op.x0; if (op.y0 < y0) y0 = op.y0;
      if (op.x1 > x1) x1 = op.x1; if (op.y1 > y1) y1 = op.y1;
    }
    x0 = Math.max(0, Math.floor(x0) - 4); y0 = Math.max(0, Math.floor(y0) - 4);
    x1 = Math.min(BODY_W - 1, Math.ceil(x1) + 4); y1 = Math.min(BODY_H - 1, Math.ceil(y1) + 4);
    const box = { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
    st.warpBox = box;
    st.bodyWarp = warpBox(st.bodyPix, box, 1, 0, 0);
    st.bodyWarpHD = null; // 按需在 face 视图下生成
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

  // 睫型：底图已经画好眼线与睫毛，这里只在眼尾「接长」几根 ——
  // 自然款不动、洋娃娃款更翘更密、锐利款更长更直。锚点与长度跟随眼部形变。
  function drawLash(x, scale = 1, ox = 0, oy = 0) {
    const style = mkValue('睫型');
    if (!style || style === 'natural' || !st.face) return;
    const g = st.face, s = BODY_W / g.imgW;
    const sh = st.shape || SHAPE_DEF;
    x.save();
    x.translate(ox, oy);
    x.scale(scale, scale);
    x.lineCap = 'round';
    x.strokeStyle = 'rgba(58,34,46,0.62)';
    g.iris.forEach((ir, i) => {
      const cx = ir.cx * s, cy = ir.cy * s, r = ir.r * s;
      const dir = i === 0 ? -1 : 1;                       // 外侧方向（左眼 -x / 右眼 +x）
      const c0 = applyOps(cx, cy);
      const ex = c0.x, ey = c0.y;
      const dxr = applyOps(cx + r, cy).x - ex;
      const dyr = applyOps(cx, cy + r).y - ey;
      const ax = Math.abs(dxr) > 1e-3 ? (r * r) / Math.abs(dxr) : r;
      const ay = Math.abs(dyr) > 1e-3 ? (r * r) / Math.abs(dyr) : r;
      const lift = (sh.eyeTilt || 0) * ax;
      const n = style === 'doll' ? 3 : 2;
      const reach = style === 'doll' ? 0.56 : 0.72;
      const curl = style === 'doll' ? 0.48 : 0.24;
      for (let k = 0; k < n; k++) {
        const u = k / Math.max(1, n - 1);
        const sx0 = ex + dir * ax * (1.28 + 0.18 * u);
        const sy0 = ey - ay * (0.56 + 0.12 * u) - lift * 1.2;
        const len = reach * ax * (1 - 0.20 * u);
        const x1 = sx0 + dir * len * 0.86;
        const y1 = sy0 - ay * curl * (1 - 0.16 * u);
        const mx = sx0 + dir * len * 0.5;
        const my = sy0 - ay * curl * 0.16;
        x.lineWidth = Math.max(0.8, r * (style === 'doll' ? 0.075 : 0.065) * (1 - 0.22 * u));
        x.beginPath();
        x.moveTo(sx0, sy0);
        x.quadraticCurveTo(mx, my, x1, y1);
        x.stroke();
      }
    });
    x.restore();
  }

  // 表情细节：全脸协同（眼睑弯度/半眯、眼神星光高光、眉间神态、害羞腮红线与嘴型）
  function drawExpressionFX(x, scale = 1, ox = 0, oy = 0) {
    const mood = mkValue('表情');
    if (!mood || mood === 'calm') return;
    const L = GEOM.lips;
    const s = st.face ? BODY_W / st.face.imgW : 0.5;
    x.save();
    x.translate(ox, oy);
    x.scale(scale, scale);

    // 眼部辅助：计算形变后的左右眼中心与半宽/半高
    const eyes = (st.face ? st.face.iris : []).map((ir, i) => {
      const cx = ir.cx * s, cy = ir.cy * s, r = ir.r * s;
      const c0 = applyOps(cx, cy);
      const dxr = applyOps(cx + r, cy).x - c0.x;
      const dyr = applyOps(cx, cy + r).y - c0.y;
      const ax = Math.abs(dxr) > 1e-3 ? (r * r) / Math.abs(dxr) : r;
      const ay = Math.abs(dyr) > 1e-3 ? (r * r) / Math.abs(dyr) : r;
      return { ex: c0.x, ey: c0.y, ax, ay, dir: i === 0 ? -1 : 1 };
    });

    // 1. 眼睑与眼神高光（决定情绪的灵魂）
    for (const e of eyes) {
      const { ex, ey, ax, ay, dir } = e;
      if (mood === 'smile' || mood === 'happy') {
        // 下眼睑向上弯起（笑眼卧蚕），开心大笑幅度更明显
        const lift = mood === 'happy' ? ay * 0.44 : ay * 0.24;
        const grd = x.createLinearGradient(ex, ey + ay * 0.2, ex, ey + ay * 1.45);
        grd.addColorStop(0, 'rgba(241, 207, 202, 0.94)');
        grd.addColorStop(0.55, 'rgba(244, 214, 209, 0.88)');
        grd.addColorStop(1, 'rgba(244, 214, 209, 0)');
        x.fillStyle = grd;
        x.beginPath();
        x.moveTo(ex - ax * 1.55, ey + ay * 1.35);
        x.quadraticCurveTo(ex, ey + ay * 0.85 - lift, ex + ax * 1.55, ey + ay * 1.35);
        x.quadraticCurveTo(ex, ey + ay * 1.75, ex - ax * 1.55, ey + ay * 1.35);
        x.fill();
        // 细腻笑眼下睑弧线
        x.strokeStyle = mood === 'happy' ? 'rgba(130, 68, 78, 0.42)' : 'rgba(130, 68, 78, 0.24)';
        x.lineWidth = mood === 'happy' ? 1.5 : 1.0;
        x.lineCap = 'round';
        x.beginPath();
        x.moveTo(ex - ax * 1.28, ey + ay * 1.15);
        x.quadraticCurveTo(ex, ey + ay * 0.82 - lift, ex + ax * 1.28, ey + ay * 1.15);
        x.stroke();
        // 亮晶晶的笑眼高光
        x.fillStyle = 'rgba(255, 255, 255, 0.82)';
        x.beginPath();
        x.arc(ex - ax * 0.36, ey - ay * 0.36, ax * (mood === 'happy' ? 0.22 : 0.16), 0, Math.PI * 2);
        x.fill();
      } else if (mood === 'wow') {
        // 惊喜：瞳孔内闪亮星光 + 双高光点
        x.fillStyle = 'rgba(255, 255, 255, 0.92)';
        const sx = ex - ax * 0.35, sy = ey - ay * 0.32, sr = ax * 0.28;
        x.beginPath();
        x.moveTo(sx, sy - sr);
        x.quadraticCurveTo(sx + sr * 0.22, sy - sr * 0.22, sx + sr, sy);
        x.quadraticCurveTo(sx + sr * 0.22, sy + sr * 0.22, sx, sy + sr);
        x.quadraticCurveTo(sx - sr * 0.22, sy + sr * 0.22, sx - sr, sy);
        x.quadraticCurveTo(sx - sr * 0.22, sy - sr * 0.22, sx, sy - sr);
        x.fill();
        x.beginPath();
        x.arc(ex + ax * 0.36, ey + ay * 0.28, ax * 0.14, 0, Math.PI * 2);
        x.fill();
      } else if (mood === 'cool') {
        // 高冷：上眼睑自然下垂半眯约 28%，带清晰上睫毛线
        const grd = x.createLinearGradient(ex, ey - ay * 1.35, ex, ey - ay * 0.15);
        grd.addColorStop(0, 'rgba(235, 198, 194, 0)');
        grd.addColorStop(0.28, 'rgba(238, 204, 199, 0.95)');
        grd.addColorStop(1, 'rgba(236, 200, 195, 0.97)');
        x.fillStyle = grd;
        x.beginPath();
        x.moveTo(ex - ax * 1.55, ey - ay * 1.2);
        x.quadraticCurveTo(ex, ey - ay * 1.5, ex + ax * 1.55, ey - ay * 1.2);
        x.lineTo(ex + ax * 1.55, ey - ay * 0.28);
        x.quadraticCurveTo(ex, ey - ay * 0.16, ex - ax * 1.55, ey - ay * 0.28);
        x.closePath();
        x.fill();
        x.strokeStyle = 'rgba(64, 34, 46, 0.72)';
        x.lineWidth = 1.9;
        x.lineCap = 'round';
        x.beginPath();
        x.moveTo(ex - ax * 1.36, ey - ay * 0.28);
        x.quadraticCurveTo(ex, ey - ay * 0.16, ex + ax * 1.36, ey - ay * 0.28);
        x.stroke();
      } else if (mood === 'pouty') {
        // 小情绪：内眼角上睑微压阴影（不画穿过虹膜的双重睫毛线）
        const grd = x.createLinearGradient(ex, ey - ay * 1.25, ex, ey - ay * 0.55);
        grd.addColorStop(0, 'rgba(236, 200, 196, 0.92)');
        grd.addColorStop(0.65, 'rgba(236, 200, 196, 0.65)');
        grd.addColorStop(1, 'rgba(236, 200, 196, 0)');
        x.fillStyle = grd;
        x.beginPath();
        x.ellipse(ex - dir * ax * 0.25, ey - ay * 0.92, ax * 1.15, ay * 0.42, dir * 0.14, 0, Math.PI * 2);
        x.fill();
      } else if (mood === 'shy') {
        // 害羞：眼睑微垂 + 脸颊细腻斜向腮红纹与水润高光
        const grd = x.createLinearGradient(ex, ey - ay * 1.2, ex, ey - ay * 0.35);
        grd.addColorStop(0, 'rgba(240, 208, 204, 0)');
        grd.addColorStop(0.45, 'rgba(240, 208, 204, 0.85)');
        grd.addColorStop(1, 'rgba(240, 208, 204, 0.92)');
        x.fillStyle = grd;
        x.beginPath();
        x.moveTo(ex - ax * 1.45, ey - ay * 1.1);
        x.lineTo(ex + ax * 1.45, ey - ay * 1.1);
        x.lineTo(ex + ax * 1.45, ey - ay * 0.44);
        x.quadraticCurveTo(ex, ey - ay * 0.32, ex - ax * 1.45, ey - ay * 0.44);
        x.closePath();
        x.fill();
        // 水润双高光
        x.fillStyle = 'rgba(255, 255, 255, 0.75)';
        x.beginPath();
        x.arc(ex - ax * 0.32, ey + ay * 0.26, ax * 0.16, 0, Math.PI * 2);
        x.fill();
        // 动漫害羞斜线腮红纹
        x.strokeStyle = 'rgba(232, 108, 134, 0.34)';
        x.lineWidth = 1.35;
        x.lineCap = 'round';
        const bx = ex + dir * ax * 1.42, by = ey + ay * 2.05;
        for (const off of [-6.5, 0, 6.5]) {
          x.beginPath();
          x.moveTo(bx + off - 2.5, by + 5);
          x.lineTo(bx + off + 2.5, by - 5);
          x.stroke();
        }
      }
    }

    // 2. 眉间与唇部细节
    if (mood === 'smile' || mood === 'happy' || mood === 'shy') {
      const a = mood === 'happy' ? 0.34 : 0.20;
      x.strokeStyle = `rgba(128, 52, 68, ${a})`;
      x.lineWidth = mood === 'happy' ? 1.6 : 1.15;
      x.lineCap = 'round';
      for (const side of [-1, 1]) {
        const cx0 = L.cx + side * 26;
        const cy0 = L.cy + (mood === 'happy' ? -3.0 : -1.4);
        x.beginPath();
        x.moveTo(cx0, cy0 + 2);
        x.quadraticCurveTo(cx0 + side * 4.5, cy0, cx0 + side * 7.5, cy0 - 4.0);
        x.stroke();
      }
      if (mood === 'happy') {
        x.fillStyle = 'rgba(130, 42, 60, 0.44)';
        x.beginPath();
        x.ellipse(L.cx, L.cy + 1.5, 11.5, 2.6, 0, 0, Math.PI * 2);
        x.fill();
      }
    } else if (mood === 'wow') {
      x.fillStyle = 'rgba(118, 36, 54, 0.62)';
      x.beginPath();
      x.ellipse(L.cx, L.cy + 1.8, 7.8, 5.5, 0, 0, Math.PI * 2);
      x.fill();
      x.strokeStyle = 'rgba(215, 110, 128, 0.38)';
      x.lineWidth = 1.2;
      x.stroke();
    } else if (mood === 'pouty') {
      x.fillStyle = 'rgba(120, 62, 76, 0.22)';
      x.beginPath();
      x.ellipse(L.cx, L.cy + 7.5, 14.5, 3.4, 0, 0, Math.PI * 2);
      x.fill();
      for (const b of GEOM.brows) {
        x.strokeStyle = 'rgba(115, 68, 76, 0.32)';
        x.lineWidth = 1.4;
        x.lineCap = 'round';
        x.beginPath();
        x.moveTo(b.cx - b.dir * 24, b.cy + 3.5);
        x.lineTo(b.cx - b.dir * 8, b.cy + 0.5);
        x.stroke();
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

  function getLayerOrder() {
    if (st.selection.bottom === 'long' && st.selection.shoes === 'boot') {
      return ['shoes', 'bottom', 'top', 'hair', 'accessory'];
    }
    if (st.selection.bottom === 'overall' && st.selection.top !== 'blazer' && st.selection.top !== 'knit') {
      return ['shoes', 'top', 'bottom', 'hair', 'accessory'];
    }
    return LAYER_ORDER;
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
    if (st.bodyWarp && st.warpBox) bctx.putImageData(st.bodyWarp, st.warpBox.x, st.warpBox.y);
    // 妆容与睫毛画在素体之上、刘海与眼镜之下，避免遮挡或染脏刘海/镜框
    if (st.tint) {
      if (st.ops && !st.tintWarp) refreshTintWarp();
      bctx.save();
      bctx.globalCompositeOperation = 'color';
      bctx.drawImage(st.tintWarp || st.tint, 0, 0);
      bctx.restore();
    }
    drawExpressionFX(bctx);
    drawLash(bctx);
    for (const slot of getLayerOrder()) {
      const id = st.selection[slot];
      if (!id || id === 'none') continue;
      const im = st.images.get(`${slot}:${id}`);
      if (im) bctx.drawImage(im, 0, 0, BODY_W, BODY_H);
    }
    st.dirty = false;
    return true;
  }

  // ---------- 2x 高清面部特写合成 ----------
  function composeFaceHD(srcH) {
    const body = st.images.get('body');
    const fw = ZOOM.w * 2, fh = Math.round(srcH * 2);
    if (faceCanvas.width !== fw || faceCanvas.height !== fh) {
      faceCanvas.width = fw; faceCanvas.height = fh;
    }
    fctx.clearRect(0, 0, fw, fh);
    fctx.imageSmoothingEnabled = true;
    fctx.imageSmoothingQuality = 'high';
    fctx.drawImage(body, ZOOM.x * 2, ZOOM.y * 2, ZOOM.w * 2, srcH * 2, 0, 0, fw, fh);
    if (st.ops && st.warpBox && st.bodyPixHD) {
      if (!st.bodyWarpHD) st.bodyWarpHD = warpBox(st.bodyPixHD, st.warpBox, 2, HD_BOX.x, HD_BOX.y);
      fctx.putImageData(st.bodyWarpHD, (st.warpBox.x - ZOOM.x) * 2, (st.warpBox.y - ZOOM.y) * 2);
    }
    if (st.tint) {
      if (st.ops && !st.tintWarp) refreshTintWarp();
      fctx.save();
      fctx.globalCompositeOperation = 'color';
      fctx.drawImage(st.tintWarp || st.tint, ZOOM.x, ZOOM.y, ZOOM.w, srcH, 0, 0, fw, fh);
      fctx.restore();
    }
    drawExpressionFX(fctx, 2, -ZOOM.x * 2, -ZOOM.y * 2);
    drawLash(fctx, 2, -ZOOM.x * 2, -ZOOM.y * 2);
    for (const slot of getLayerOrder()) {
      const id = st.selection[slot];
      if (!id || id === 'none') continue;
      const im = st.images.get(`${slot}:${id}`);
      if (im) fctx.drawImage(im, ZOOM.x, ZOOM.y, ZOOM.w, srcH, 0, 0, fw, fh);
    }
  }

  // ---------- 渲染入口 ----------
  function renderTo(x, w, h, view) {
    x.clearRect(0, 0, w, h);
    drawBackground(x, w, h);
    if (!composeBody()) return;
    x.imageSmoothingEnabled = true;
    x.imageSmoothingQuality = 'high';
    if (view === 'face') {
      const z = ZOOM;
      const scale = Math.min(w / z.w, h / z.h);
      const dw = z.w * scale;
      // 向下延伸裁剪区以贴合画布底部，避免特写模式下胸口悬空截断
      const srcH = Math.min(BODY_H - z.y, Math.max(z.h, h / scale));
      const dh = srcH * scale;
      if (st.bodyPixHD) {
        composeFaceHD(srcH);
        x.drawImage(faceCanvas, 0, 0, faceCanvas.width, faceCanvas.height, (w - dw) / 2, Math.max(0, (h - dh) / 2), dw, dh);
      } else {
        x.drawImage(bodyCanvas, z.x, z.y, z.w, srcH, (w - dw) / 2, Math.max(0, (h - dh) / 2), dw, dh);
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
    // 画布可能被污染：不透明源（opaque origin）沙箱下加载的任何图片都会让 canvas 变脏，
    // 此时 toDataURL 会抛 SecurityError。导出不可用时优雅降级，绝不让调用方崩掉。
    try {
      return c.toDataURL('image/png');
    } catch (err) {
      st.exportError = String(err && err.message ? err.message : err);
      st.exportable = false;
      return null;
    }
  }

  const markDirty = () => { st.dirty = true; st.tintDirty = true; };

  // 直接插入 DOM 的造型画布：只渲染、不导出像素，因此不受画布污染影响。
  // 用于结算页「搭配效果图」——在不透明源沙箱下也能正常显示角色。
  function previewCanvas(view = st.view, width = 236, height = 352) {
    if (!st.ready) return null;
    const c = document.createElement('canvas');
    c.width = width; c.height = height;
    renderTo(c.getContext('2d'), width, height, view);
    return c;
  }

  return {
    load, render, snapshot, resize, setLayerIds, previewCanvas,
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
    invalidate() { markDirty(); render(); },
    stats() {
      const layers = LAYER_ORDER.reduce((n, s) => n + (st.images.get(`${s}:${st.selection[s]}`) ? 1 : 0), 0);
      const loaded = LAYER_ORDER.reduce((n, s) => n + (st.layerIds[s] || []).filter((id) => st.images.has(`${s}:${id}`)).length, 0);
      return { fps: 0, triangles: 0, calls: layers + 2, layers, loaded, draws: st.draws, ready: st.ready, view: st.view, faceWarp: !!st.bodyWarp, shape: st.geoKey || '' };
    },
  };
}
