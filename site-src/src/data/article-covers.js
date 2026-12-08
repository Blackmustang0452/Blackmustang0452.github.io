import { createHash } from 'node:crypto';

const themes = new Set(['sae', 'diffusion', 'attention', 'cryptography', 'security', 'essays', 'networks']);
const palettes = {
  interpretability: ['#365f50', '#899c87', '#b39863'],
  safety: ['#365c70', '#92a7af', '#b29e73'],
  essays: ['#6b5545', '#aa9d84', '#a88b63'],
};
const descriptions = {
  sae: '稀疏字典与特征连线', diffusion: '点云逐步收敛为轮廓', attention: '词元之间的加权连接',
  cryptography: '交叠的密码学格结构', security: '层层展开的保护边界', essays: '山形、月影与树枝', networks: '生长的神经分支',
};

function classify(text) {
  if (/diffusion|denois|扩散|去噪/i.test(text)) return 'diffusion';
  if (/attention|transformer|注意力/i.test(text)) return 'attention';
  if (/crypt|密码|加密|rsa|aes|格密码|量子/i.test(text)) return 'cryptography';
  if (/sae|sparse|topk|稀疏|字典|叠加/i.test(text)) return 'sae';
  if (/secur|jailbreak|安全|攻防|漏洞|越狱|防护/i.test(text)) return 'security';
}

export function coverTheme(post) {
  if (themes.has(post.coverTheme)) return post.coverTheme;
  return classify([post.title, ...(post.tags || [])].join(' ')) || classify(post.subtitle || '')
    || (post.category === 'safety' ? 'security' : post.category === 'essays' ? 'essays' : 'networks');
}

function identity(post) {
  const variant = Number.isSafeInteger(post.coverVariant) && post.coverVariant >= 0 ? post.coverVariant : 0;
  return `${post.category}/${post.slug}/art-v1/${variant}`;
}

export function usesAutomaticCover(post) {
  return !post.cover && post.coverIndex === undefined;
}

export function coverId(post) {
  return createHash('sha256').update(identity(post) + '/' + coverTheme(post)).digest('hex').slice(0, 20);
}

export function coverUrl(post) { return '/assets/covers/' + coverId(post) + '.svg'; }

export function renderCover(post) {
  const theme = coverTheme(post);
  const [ink, mist, gold] = palettes[post.category] && Object.hasOwn(palettes, post.category) ? palettes[post.category] : palettes.interpretability;
  const seed = createHash('sha256').update(identity(post)).digest();
  let state = seed.readUInt32LE(0);
  const random = () => {
    state += 0x6D2B79F5;
    let value = state;
    value = Math.imul(value ^ value >>> 15, value | 1);
    value ^= value + Math.imul(value ^ value >>> 7, value | 61);
    return ((value ^ value >>> 14) >>> 0) / 4294967296;
  };
  const range = (a, b) => a + random() * (b - a);
  const n = value => Number(value.toFixed(2));
  const point = (x, y) => `${n(x)} ${n(y)}`;
  const pieces = [];
  const path = (d, opacity = .4, width = 1, color = ink) => pieces.push(`<path d="${d}" fill="none" stroke="${color}" stroke-width="${n(width * 1.6)}" opacity="${n(Math.min(1, opacity * 1.5))}" stroke-linecap="round" stroke-linejoin="round"/>`);
  const circle = (x, y, radius, color = ink, opacity = .6) => pieces.push(`<circle cx="${n(x)}" cy="${n(y)}" r="${n(radius)}" fill="${color}" opacity="${n(opacity)}"/>`);
  const ring = (x, y, rx, ry, opacity = .4, color = ink) => pieces.push(`<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(rx)}" ry="${n(ry)}" fill="none" stroke="${color}" opacity="${n(opacity)}"/>`);

  // Fine fixed-structure marks give a paper-like field without filters or scripts.
  for (let i = 0; i < 80; i++) {
    const x = range(30, 770), y = range(25, 575);
    path(`M${point(x, y)}h${n(range(3, 22))}`, .035, .7);
  }

  if (theme === 'sae') {
    const rows = 5 + Math.floor(random() * 3), columns = 5 + Math.floor(random() * 3);
    const lean = range(-24, 24), active = [];
    for (let row = 0; row < rows; row++) for (let col = 0; col < columns; col++) {
      const x = 110 + col * 40 + row * lean / rows, y = 140 + row * 43 - col * 4;
      const selected = random() > .81;
      pieces.push(`<rect x="${n(x)}" y="${n(y)}" width="28" height="30" rx="1" fill="${selected ? ink : mist}" fill-opacity="${selected ? '.7' : '.08'}" stroke="${ink}" stroke-opacity=".22"/>`);
      if (selected) active.push([x + 14, y + 15]);
      else for (let hatch = 0; hatch < 3; hatch++) path(`M${point(x + 5, y + 7 + hatch * 7)}l17 -2`, .12, .7);
    }
    const targets = Array.from({ length: 4 + Math.floor(random() * 4) }, (_, index) => [range(580, 690), 130 + index * 48 + range(-12, 12)]);
    for (const [index, start] of active.entries()) {
      const end = targets[index % targets.length];
      path(`M${point(...start)}C${point(450, start[1] - 30)} ${point(495, end[1] + 45)} ${point(...end)}`, .4, 1.1, index % 3 ? ink : gold);
      circle(...start, 3.5, gold, .9);
    }
    for (const target of targets) { ring(...target, 10, 10, .65); circle(...target, 2.5, ink, .8); }
  } else if (theme === 'diffusion') {
    const phase = range(0, 6.28), lobes = 2 + Math.floor(random() * 4), radius = range(43, 65);
    for (let stage = 0; stage < 4; stage++) {
      const cx = 115 + stage * 190, jitter = [62, 32, 11, 0][stage];
      for (let i = 0; i < 140; i++) {
        const angle = i / 140 * Math.PI * 2;
        const r = radius + Math.sin(angle * lobes + phase) * 13;
        const x = cx + Math.cos(angle) * r + range(-jitter, jitter);
        const y = 300 + Math.sin(angle) * r * 1.65 + range(-jitter, jitter);
        circle(x, y, range(1.3, 2.6), stage === 3 && i % 11 === 0 ? gold : ink, .4 + stage * .13);
      }
      if (stage < 3) for (let line = 0; line < 7; line++) {
        const y = 265 + line * 12;
        path(`M${point(cx + 80, y)}C${point(cx + 115, y - 14)} ${point(cx + 110, y + 13)} ${point(cx + 125, y)}`, .13, .7);
      }
    }
  } else if (theme === 'attention') {
    const count = 5 + Math.floor(random() * 3), bend = range(170, 270);
    const left = Array.from({ length: count }, (_, i) => [range(115, 155), 100 + i * 370 / (count - 1)]);
    const right = Array.from({ length: count }, (_, i) => [range(635, 675), 110 + i * 360 / (count - 1)]);
    for (const a of left) for (const b of right) {
      const weight = random();
      if (weight < .35) continue;
      path(`M${point(...a)}C${point(a[0] + bend, a[1] - 70)} ${point(b[0] - bend, b[1] + 70)} ${point(...b)}`, .08 + weight * .3, .6 + weight * 3, weight > .88 ? gold : ink);
    }
    for (const [x, y] of left) pieces.push(`<rect x="${n(x - 10)}" y="${n(y - 10)}" width="20" height="20" fill="#f4f2ec" stroke="${ink}" stroke-opacity=".6"/>`);
    for (const b of right) { circle(...b, 6, ink, .65); ring(...b, 12, 12, .2); }
  } else if (theme === 'cryptography') {
    const tilt = range(-35, 35), density = 9 + Math.floor(random() * 5);
    const corners = [[130, 180 + tilt], [430, 90], [690, 360 - tilt], [370, 480]];
    const interpolate = (a, b, t, layer) => [a[0] + (b[0] - a[0]) * t - layer * 12, a[1] + (b[1] - a[1]) * t + layer * 15];
    for (let layer = 2; layer >= 0; layer--) {
      for (let i = 0; i <= density; i++) {
        const t = i / density;
        for (const [a, b, c, d] of [[0, 1, 3, 2], [0, 3, 1, 2]]) {
          const start = interpolate(corners[a], corners[b], t, layer), end = interpolate(corners[c], corners[d], t, layer);
          path(`M${point(...start)}L${point(...end)}`, layer ? .13 : .47, layer ? .7 : 1, i % 4 ? ink : gold);
        }
      }
    }
    for (let i = 0; i < 12; i++) {
      const u = random(), v = random();
      const top = interpolate(corners[0], corners[1], u, 0), bottom = interpolate(corners[3], corners[2], u, 0);
      const p = interpolate(top, bottom, v, 0); circle(...p, range(2, 4.5), i % 3 ? ink : gold, .8);
    }
  } else if (theme === 'security') {
    const phase = range(0, 6.28), lobes = 2 + Math.floor(random() * 3), cx = range(345, 440);
    for (let layer = 0; layer < 27; layer++) {
      const coordinates = [];
      for (let i = 0; i <= 100; i++) {
        const angle = i / 100 * Math.PI * 2;
        const radius = 55 + layer * 5.2 + Math.sin(angle * lobes + phase) * (12 + layer * .6);
        coordinates.push(point(cx + Math.cos(angle) * radius * 1.1, 300 + Math.sin(angle) * radius));
      }
      path('M' + coordinates.join('L') + 'Z', layer % 5 ? .2 : .6, .8, layer % 5 ? ink : gold);
    }
    for (let i = 0; i < 32; i++) {
      const angle = random() * Math.PI * 2;
      circle(cx + Math.cos(angle) * range(230, 275), 300 + Math.sin(angle) * range(220, 250), range(1, 2.8), mist, .65);
    }
  } else if (theme === 'essays') {
    const phase = range(0, 6.28), moonX = range(180, 610);
    ring(moonX, range(115, 170), 30, 30, .35, gold);
    for (let line = 0; line < 27; line++) {
      const points = [];
      for (let x = 60; x <= 740; x += 12) {
        const y = 320 + line * 5 + Math.sin(x / 125 + phase + line * .04) * (48 - line * .65) + Math.cos(x / 53 + phase) * 9;
        points.push(point(x, y));
      }
      path('M' + points.join('L'), .12 + (line % 6 === 0 ? .23 : 0), .8);
    }
    const treeX = range(390, 630), lean = range(-25, 25);
    function branch(x, y, angle, length, depth) {
      if (!depth) return;
      const nx = x + Math.cos(angle) * length, ny = y + Math.sin(angle) * length;
      path(`M${point(x, y)}Q${point(x + lean / depth, ny + 12)} ${point(nx, ny)}`, .6, depth * .45);
      branch(nx, ny, angle - range(.24, .7), length * .64, depth - 1);
      branch(nx, ny, angle + range(.25, .68), length * .66, depth - 1);
    }
    branch(treeX, 470, -Math.PI / 2, range(46, 70), 5);
  } else {
    const cells = [[range(220, 310), range(250, 340)], [range(500, 590), range(230, 350)]];
    path(`M${point(...cells[0])}C380 125 425 475 ${point(...cells[1])}`, .4, 2);
    for (const [cx, cy] of cells) {
      ring(cx, cy, 17, 23, .6); circle(cx, cy, 5, gold, .7);
      for (let arm = 0; arm < 12; arm++) {
        const angle = arm / 12 * Math.PI * 2 + range(-.1, .1), length = range(65, 115);
        const x = cx + Math.cos(angle) * length, y = cy + Math.sin(angle) * length;
        path(`M${point(cx, cy)}Q${point(cx + Math.cos(angle - .3) * length * .6, cy + Math.sin(angle - .3) * length * .6)} ${point(x, y)}`, .42, 1.1);
        for (let tip = 0; tip < 3; tip++) {
          const endAngle = angle + (tip - 1) * .46, endX = x + Math.cos(endAngle) * range(20, 45), endY = y + Math.sin(endAngle) * range(20, 45);
          path(`M${point(x, y)}L${point(endX, endY)}`, .3, .7); circle(endX, endY, 1.9, gold, .7);
        }
      }
    }
  }
  // Only constants and bounded numeric geometry enter this markup. Manuscript
  // text influences the theme/seed, never SVG nodes, attributes, URLs or styles.
  const layout = seed[4] % 3;
  const transform = theme === 'sae' && layout === 2 ? 'translate(400 300) rotate(-90) scale(.78) translate(-400 -300)'
    : layout === 1 ? 'translate(800 0) scale(-1 1)' : 'translate(0 0)';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600" width="800" height="600" data-theme="${theme}"><title>${descriptions[theme]}</title><rect width="800" height="600" fill="#f4f2ec"/><g transform="${transform}">${pieces.join('')}</g></svg>`;
}
