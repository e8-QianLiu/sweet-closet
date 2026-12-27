// 自由模式「写真馆」—— 零穿模整图构图、电影色彩滤镜、杂志/拍立得相框、氛围贴纸与星钻解锁。
const BODY_W = 1152, BODY_H = 2048;

export const STUDIO_FRAMINGS = [
  { id: 'full',         label: '全身定妆', price: 0, sx: 0,   sy: 0,   sw: BODY_W, sh: BODY_H, angle: 0 },
  { id: 'threeQuarter', label: '七分画报', price: 0, sx: 140, sy: 42,  sw: 872,    sh: 1460,   angle: 0 },
  { id: 'bust',         label: '半身肖像', price: 0, sx: 260, sy: 76,  sw: 632,    sh: 980,    angle: 0 },
  { id: 'tilt',         label: '微倾大片', price: 0, sx: 0,   sy: 0,   sw: BODY_W, sh: BODY_H, angle: -0.056 },
];

export const STUDIO_FILTERS = [
  { id: 'none',   label: '原片',     price: 0 },
  { id: 'sakura', label: '樱花柔雾', price: 0 },
  { id: 'snow',   label: '初雪清冷', price: 0 },
  { id: 'film',   label: '胶片暖调', price: 30 },
  { id: 'sunset', label: '落日琥珀', price: 30 },
  { id: 'starry', label: '星河微醺', price: 40 },
];

export const STUDIO_FRAMES = [
  { id: 'none',      label: '无框',     price: 0 },
  { id: 'polaroid',  label: '奶油拍立得', price: 0 },
  { id: 'magazine',  label: '杂志封面', price: 40 },
  { id: 'goldArch',  label: '鎏金拱门', price: 35 },
  { id: 'filmstrip', label: '复古胶卷', price: 35 },
];

export const STUDIO_STICKERS = [
  { id: 'sparkle',   label: '鎏金星芒', price: 0 },
  { id: 'petals',    label: '轻盈樱瓣', price: 0 },
  { id: 'snow',      label: '细腻雪晶', price: 0 },
  { id: 'hearts',    label: '柔雾粉心', price: 0 },
  { id: 'dateStamp', label: '胶片日期', price: 25 },
  { id: 'signature', label: '高定签章', price: 30 },
];

export const DEFAULT_STUDIO = {
  active: false,
  framing: 'full',
  filter: 'none',
  frame: 'none',
  stickers: [],
};

const MAPS = {
  filter: new Map(STUDIO_FILTERS.map((x) => [x.id, x])),
  frame: new Map(STUDIO_FRAMES.map((x) => [x.id, x])),
  sticker: new Map(STUDIO_STICKERS.map((x) => [x.id, x])),
};

export const studioKey = (kind, id) => `${kind}:${id}`;

export function studioItemMeta(kind, id) {
  return MAPS[kind] ? (MAPS[kind].get(id) || null) : null;
}

export function studioItemPrice(kind, id) {
  const m = studioItemMeta(kind, id);
  return m ? m.price : 0;
}

export function isStudioUnlocked(kind, id, unlockedStudio) {
  const price = studioItemPrice(kind, id);
  if (price <= 0) return true;
  return Array.isArray(unlockedStudio) && unlockedStudio.includes(studioKey(kind, id));
}

function seededRand(seed) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function drawFourPointStar(ctx, cx, cy, r, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(cx, cy - r);
  ctx.quadraticCurveTo(cx + r * 0.16, cy - r * 0.16, cx + r, cy);
  ctx.quadraticCurveTo(cx + r * 0.16, cy + r * 0.16, cx, cy + r);
  ctx.quadraticCurveTo(cx - r * 0.16, cy + r * 0.16, cx - r, cy);
  ctx.quadraticCurveTo(cx - r * 0.16, cy - r * 0.16, cx, cy - r);
  ctx.fill();
}

function drawHeart(ctx, cx, cy, s, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(cx, cy + s * 0.65);
  ctx.bezierCurveTo(cx - s, cy + s * 0.05, cx - s, cy - s * 0.65, cx, cy - s * 0.18);
  ctx.bezierCurveTo(cx + s, cy - s * 0.65, cx + s, cy + s * 0.05, cx, cy + s * 0.65);
  ctx.fill();
}

function applyFilterGrading(ctx, x, y, w, h, filterId) {
  if (!filterId || filterId === 'none') return;
  ctx.save();
  ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  if (filterId === 'sakura') {
    const g = ctx.createLinearGradient(x, y, x, y + h);
    g.addColorStop(0, 'rgba(255, 214, 232, 0.24)');
    g.addColorStop(1, 'rgba(255, 236, 244, 0.14)');
    ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
    ctx.globalCompositeOperation = 'screen';
    const bloom = ctx.createRadialGradient(x + w * 0.5, y + h * 0.24, 0, x + w * 0.5, y + h * 0.24, Math.max(w, h) * 0.62);
    bloom.addColorStop(0, 'rgba(255, 240, 248, 0.30)');
    bloom.addColorStop(1, 'rgba(255, 215, 235, 0)');
    ctx.fillStyle = bloom; ctx.fillRect(x, y, w, h);
  } else if (filterId === 'snow') {
    ctx.fillStyle = 'rgba(216, 234, 255, 0.20)'; ctx.fillRect(x, y, w, h);
    ctx.globalCompositeOperation = 'soft-light';
    ctx.fillStyle = 'rgba(200, 224, 255, 0.28)'; ctx.fillRect(x, y, w, h);
  } else if (filterId === 'film') {
    ctx.fillStyle = 'rgba(232, 198, 148, 0.18)'; ctx.fillRect(x, y, w, h);
    ctx.globalCompositeOperation = 'multiply';
    const vig = ctx.createRadialGradient(x + w * 0.5, y + h * 0.45, Math.min(w, h) * 0.28, x + w * 0.5, y + h * 0.5, Math.max(w, h) * 0.72);
    vig.addColorStop(0, 'rgba(255, 250, 242, 0)');
    vig.addColorStop(1, 'rgba(116, 86, 62, 0.38)');
    ctx.fillStyle = vig; ctx.fillRect(x, y, w, h);
  } else if (filterId === 'sunset') {
    const g = ctx.createLinearGradient(x, y, x + w, y + h);
    g.addColorStop(0, 'rgba(255, 192, 118, 0.26)');
    g.addColorStop(1, 'rgba(212, 112, 138, 0.22)');
    ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
    ctx.globalCompositeOperation = 'screen';
    const glow = ctx.createRadialGradient(x + w * 0.8, y + h * 0.18, 0, x + w * 0.8, y + h * 0.18, Math.max(w, h) * 0.65);
    glow.addColorStop(0, 'rgba(255, 218, 152, 0.34)');
    glow.addColorStop(1, 'rgba(255, 180, 120, 0)');
    ctx.fillStyle = glow; ctx.fillRect(x, y, w, h);
  } else if (filterId === 'starry') {
    const g = ctx.createLinearGradient(x, y, x, y + h);
    g.addColorStop(0, 'rgba(98, 72, 168, 0.22)');
    g.addColorStop(1, 'rgba(168, 122, 218, 0.14)');
    ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
    ctx.globalCompositeOperation = 'screen';
    const halo = ctx.createRadialGradient(x + w * 0.5, y + h * 0.32, 0, x + w * 0.5, y + h * 0.32, Math.max(w, h) * 0.55);
    halo.addColorStop(0, 'rgba(222, 200, 255, 0.24)');
    halo.addColorStop(1, 'rgba(140, 100, 210, 0)');
    ctx.fillStyle = halo; ctx.fillRect(x, y, w, h);
  }
  ctx.restore();
}

function drawStickers(ctx, x, y, w, h, stickers, meta) {
  if (!Array.isArray(stickers) || !stickers.length) return;
  const s = Math.min(w, h);
  ctx.save();
  ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();

  if (stickers.includes('sparkle')) {
    const rnd = seededRand(4219);
    for (let i = 0; i < 16; i++) {
      const px = x + w * (0.06 + rnd() * 0.88);
      const py = y + h * (0.06 + rnd() * 0.84);
      // Avoid cluttering center face
      if (px > x + w * 0.36 && px < x + w * 0.64 && py > y + h * 0.16 && py < y + h * 0.42) continue;
      const r = s * (0.016 + rnd() * 0.024);
      drawFourPointStar(ctx, px, py, r, i % 3 === 0 ? 'rgba(255,244,196,0.92)' : 'rgba(255,255,255,0.86)');
    }
  }
  if (stickers.includes('petals')) {
    const rnd = seededRand(7711);
    for (let i = 0; i < 14; i++) {
      const px = x + w * (0.04 + rnd() * 0.92);
      const py = y + h * (0.05 + rnd() * 0.90);
      if (px > x + w * 0.38 && px < x + w * 0.62 && py > y + h * 0.18 && py < y + h * 0.38) continue;
      ctx.save();
      ctx.translate(px, py); ctx.rotate(rnd() * Math.PI * 2);
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,192,216,0.80)' : 'rgba(255,224,236,0.78)';
      ctx.beginPath();
      ctx.ellipse(0, 0, s * (0.018 + rnd() * 0.012), s * (0.009 + rnd() * 0.006), 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
  if (stickers.includes('snow')) {
    const rnd = seededRand(9031);
    for (let i = 0; i < 34; i++) {
      const px = x + w * rnd();
      const py = y + h * rnd();
      const r = s * (0.004 + rnd() * 0.010);
      ctx.fillStyle = `rgba(255,255,255,${(0.45 + rnd() * 0.48).toFixed(2)})`;
      ctx.beginPath(); ctx.arc(px, py, r, 0, Math.PI * 2); ctx.fill();
    }
  }
  if (stickers.includes('hearts')) {
    const rnd = seededRand(5153);
    for (let i = 0; i < 10; i++) {
      const px = x + w * (0.08 + rnd() * 0.84);
      const py = y + h * (0.08 + rnd() * 0.78);
      if (px > x + w * 0.35 && px < x + w * 0.65 && py > y + h * 0.16 && py < y + h * 0.48) continue;
      drawHeart(ctx, px, py, s * (0.018 + rnd() * 0.016), i % 2 === 0 ? 'rgba(255,148,186,0.74)' : 'rgba(255,196,216,0.72)');
    }
  }
  if (stickers.includes('dateStamp')) {
    const dateStr = (meta && meta.date) || '2026 · 12 · 26';
    ctx.font = `700 ${Math.max(10, Math.round(s * 0.036))}px ui-monospace, monospace`;
    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(255, 138, 66, 0.92)';
    ctx.shadowColor = 'rgba(255, 86, 20, 0.55)';
    ctx.shadowBlur = 4;
    ctx.fillText(dateStr, x + w - s * 0.045, y + h - s * 0.042);
    ctx.shadowBlur = 0;
  }
  if (stickers.includes('signature')) {
    ctx.font = `italic 600 ${Math.max(11, Math.round(s * 0.042))}px Georgia, "Times New Roman", serif`;
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(255, 250, 240, 0.92)';
    ctx.shadowColor = 'rgba(72, 48, 86, 0.48)';
    ctx.shadowBlur = 6;
    ctx.fillText('Atelier Couture', x + s * 0.05, y + h - s * 0.042);
    ctx.shadowBlur = 0;
  }
  ctx.restore();
}

function drawFrameOverlay(ctx, w, h, frameId, meta) {
  const s = Math.min(w, h);
  const dateStr = (meta && meta.date) || '2026.12.26';
  const titleStr = (meta && meta.title) || '甜心衣橱 · 私人高定';

  if (frameId === 'goldArch') {
    const pad = Math.max(8, Math.round(s * 0.038));
    ctx.save();
    ctx.strokeStyle = 'rgba(218, 182, 112, 0.92)';
    ctx.lineWidth = Math.max(1.5, s * 0.006);
    ctx.beginPath();
    const rad = Math.min((w - pad * 2) * 0.45, h * 0.36);
    ctx.moveTo(pad, h - pad);
    ctx.lineTo(pad, pad + rad);
    ctx.arcTo(pad, pad, pad + rad, pad, rad);
    ctx.lineTo(w - pad - rad, pad);
    ctx.arcTo(w - pad, pad, w - pad, pad + rad, rad);
    ctx.lineTo(w - pad, h - pad);
    ctx.closePath();
    ctx.stroke();

    ctx.lineWidth = Math.max(0.8, s * 0.0025);
    ctx.strokeStyle = 'rgba(255, 244, 212, 0.72)';
    const p2 = pad + Math.max(4, s * 0.016);
    ctx.strokeRect(p2, p2, w - p2 * 2, h - p2 * 2);
    drawFourPointStar(ctx, w * 0.5, pad, Math.max(6, s * 0.025), 'rgba(248, 224, 152, 0.96)');
    drawFourPointStar(ctx, w * 0.5, h - pad, Math.max(5, s * 0.020), 'rgba(248, 224, 152, 0.92)');
    ctx.restore();
  } else if (frameId === 'magazine') {
    ctx.save();
    // Subtle dark gradient top/bottom scrim so editorial serif masthead reads luxuriously
    const tg = ctx.createLinearGradient(0, 0, 0, h * 0.22);
    tg.addColorStop(0, 'rgba(34, 22, 46, 0.52)');
    tg.addColorStop(1, 'rgba(34, 22, 46, 0)');
    ctx.fillStyle = tg; ctx.fillRect(0, 0, w, h * 0.22);

    const bg = ctx.createLinearGradient(0, h * 0.78, 0, h);
    bg.addColorStop(0, 'rgba(34, 22, 46, 0)');
    bg.addColorStop(1, 'rgba(34, 22, 46, 0.56)');
    ctx.fillStyle = bg; ctx.fillRect(0, h * 0.78, w, h * 0.22);

    ctx.strokeStyle = 'rgba(232, 202, 138, 0.85)';
    ctx.lineWidth = Math.max(1.2, s * 0.004);
    const pad = Math.max(8, s * 0.028);
    ctx.strokeRect(pad, pad, w - pad * 2, h - pad * 2);

    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255, 248, 232, 0.96)';
    ctx.font = `700 ${Math.max(14, Math.round(w * 0.115))}px Georgia, "Songti SC", serif`;
    ctx.fillText('ATELIER', w * 0.5, pad + Math.max(18, w * 0.11));
    ctx.font = `600 ${Math.max(7, Math.round(w * 0.028))}px system-ui, sans-serif`;
    ctx.fillStyle = 'rgba(244, 218, 158, 0.95)';
    ctx.fillText(`SWEET CLOSET  ·  ${dateStr}`, w * 0.5, pad + Math.max(30, w * 0.155));

    ctx.textAlign = 'left';
    ctx.fillStyle = '#fff9f2';
    ctx.font = `700 ${Math.max(9, Math.round(w * 0.038))}px "Songti SC", Georgia, serif`;
    ctx.fillText(titleStr.slice(0, 14), pad * 1.8, h - pad * 2.1);
    ctx.font = `500 ${Math.max(7, Math.round(w * 0.025))}px system-ui, sans-serif`;
    ctx.fillStyle = 'rgba(255, 240, 212, 0.86)';
    ctx.fillText('SPECIAL LOOKBOOK EDITION', pad * 1.8, h - pad * 1.15);

    // Mini decorative barcode on bottom right
    const bx = w - pad * 1.6 - s * 0.09, by = h - pad * 2.1, bw = s * 0.09, bh = s * 0.04;
    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    for (let i = 0; i < 12; i++) {
      const lw = (i % 3 === 0 ? 0.08 : 0.04) * bw;
      ctx.fillRect(bx + i * (bw / 12), by, Math.max(1, lw), bh);
    }
    ctx.restore();
  }
}

export function renderStudioComposite(ctx, w, h, drawBgFn, bodyCanvas, studioCfg, meta = {}) {
  const cfg = { ...DEFAULT_STUDIO, ...(studioCfg || {}) };
  const frameId = cfg.frame || 'none';
  const framing = STUDIO_FRAMINGS.find((f) => f.id === cfg.framing) || STUDIO_FRAMINGS[0];

  ctx.clearRect(0, 0, w, h);

  // Outer mat geometry for framed posters (polaroid & filmstrip reserve crisp physical borders)
  let ix = 0, iy = 0, iw = w, ih = h;
  if (frameId === 'polaroid') {
    ctx.fillStyle = '#fdfaf4';
    ctx.fillRect(0, 0, w, h);
    const pad = Math.round(Math.min(w, h) * 0.055);
    const bot = Math.round(h * 0.145);
    ix = pad; iy = pad; iw = w - pad * 2; ih = h - pad - bot;
  } else if (frameId === 'filmstrip') {
    ctx.fillStyle = '#18141c';
    ctx.fillRect(0, 0, w, h);
    const bar = Math.round(w * 0.095);
    ix = bar; iy = Math.round(h * 0.028); iw = w - bar * 2; ih = h - iy * 2;
    // Sprocket holes along both vertical edges
    ctx.fillStyle = '#f6efe8';
    const holeW = Math.max(4, Math.round(bar * 0.46));
    const holeH = Math.max(6, Math.round(h * 0.036));
    const step = Math.round(holeH * 1.65);
    for (let hy = Math.round(step * 0.5); hy < h - holeH; hy += step) {
      ctx.fillRect(Math.round((bar - holeW) / 2), hy, holeW, holeH);
      ctx.fillRect(w - Math.round((bar + holeW) / 2), hy, holeW, holeH);
    }
  }

  // Draw inner photo viewport
  ctx.save();
  ctx.beginPath(); ctx.rect(ix, iy, iw, ih); ctx.clip();
  ctx.translate(ix, iy);
  // 1. Background
  drawBgFn(ctx, iw, ih);

  // 2. Whole-canvas zero-penetration framing & tilt transform
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  if (framing.angle) {
    ctx.translate(iw * 0.5, ih * 0.5);
    ctx.rotate(framing.angle);
    ctx.translate(-iw * 0.5, -ih * 0.5);
  }
  const sc = Math.min(iw / framing.sw, ih / framing.sh) * (framing.angle ? 1.04 : 1.0);
  const dw = framing.sw * sc;
  const dh = framing.sh * sc;
  ctx.drawImage(
    bodyCanvas,
    framing.sx, framing.sy, framing.sw, framing.sh,
    (iw - dw) / 2, (ih - dh) / 2, dw, dh,
  );
  ctx.restore();

  // 3. Optical color-grading filter
  applyFilterGrading(ctx, 0, 0, iw, ih, cfg.filter);

  // 4. Deterministic atmosphere stickers
  drawStickers(ctx, 0, 0, iw, ih, cfg.stickers, meta);
  ctx.restore();

  // 5. Outer border / typography overlays
  if (frameId === 'polaroid') {
    ctx.save();
    ctx.strokeStyle = 'rgba(210, 198, 182, 0.72)';
    ctx.lineWidth = 1;
    ctx.strokeRect(ix, iy, iw, ih);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#533c59';
    ctx.font = `700 ${Math.max(10, Math.round(w * 0.044))}px "Songti SC", Georgia, serif`;
    ctx.fillText((meta && meta.title) || '我的高定穿搭', w * 0.5, iy + ih + (h - iy - ih) * 0.44);
    ctx.fillStyle = '#a08b9d';
    ctx.font = `600 ${Math.max(8, Math.round(w * 0.029))}px ui-monospace, monospace`;
    ctx.fillText((meta && meta.date) || '2026.12.26', w * 0.5, iy + ih + (h - iy - ih) * 0.74);
    ctx.restore();
  } else if (frameId === 'goldArch' || frameId === 'magazine') {
    drawFrameOverlay(ctx, w, h, frameId, meta);
  }
}
