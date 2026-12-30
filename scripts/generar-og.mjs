import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import sharp from 'sharp';
import { descargas } from '../data/descargas.js';

// Tarjetas de redes sociales independientes de las páginas y de los PDF.
// Se regeneran antes de compilar el sitio, también para las nuevas descargas.
const publicDir = join(process.cwd(), 'public');
const out = join(publicDir, 'og');
const manifestPath = join(process.cwd(), 'scripts', 'og-manifest.json');
const cached = process.argv.includes('--cache');
const previous = existsSync(manifestPath) ? JSON.parse(await readFile(manifestPath, 'utf8')) : {};
const manifest = {};
let generated = 0;
const W = 1200, H = 630;
const ART = { left: 652, top: 122, width: 516, height: 466 };
const logo = await readFile(join(publicDir, 'img/logo.svg'));
const logoPng = await sharp(logo).resize(108, 108).png().toBuffer();
const template = (await readFile(new URL(import.meta.url), 'utf8')).replace(/\r\n/g, '\n');
const esc = (s = '') => String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const svg = (body, w = W, h = H) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`);
const palette = {
  'Corán y tafsīr': ['#122d50', '#1e5270'], Oración: ['#10372d', '#26654b'], Fiqh: ['#441c2c', '#7f3745'], Atlas: ['#152c43', '#36556d'], negro: ['#19191e', '#4a2c32'],
};
const star = (x, y, r) => Array.from({length: 16}, (_, i) => {
  const a = Math.PI * i / 8, rr = i % 2 ? r * .66 : r;
  return `${x + Math.sin(a) * rr},${y - Math.cos(a) * rr}`;
}).join(' ');

// Anchura aproximada según la tipografía, con ajuste para los títulos largos.
const width = (s, font) => [...s].reduce((v, c) => v + (/[ilI.,:!ʼʿ]/.test(c) ? .29 : /[MWÁÑ]/.test(c) ? .85 : /\s/.test(c) ? .28 : .56), 0) * font;
function wrap(s, max, font) {
  const result = []; let line = '';
  for (const word of s.split(/\s+/)) {
    if (line && width(`${line} ${word}`, font) > max) { result.push(line); line = word; }
    else line += `${line ? ' ' : ''}${word}`;
  }
  if (line) result.push(line);
  return result;
}
const measuredWidths = new Map();
async function measureText(text, font, family) {
  const key = `${family}|${font}|${text}`;
  if (!measuredWidths.has(key)) {
    const m = await sharp({ text: { text: esc(text), font: `${family} ${font}`, dpi: 72, rgba: true } }).metadata();
    measuredWidths.set(key, m.width || 0);
  }
  return measuredWidths.get(key);
}
async function wrapMeasured(s, max, font, family = 'Georgia Bold') {
  const result = []; let line = '';
  for (const word of s.split(/\s+/).filter(Boolean)) {
    if (line && await measureText(`${line} ${word}`, font, family) > max) { result.push(line); line = word; }
    else line += `${line ? ' ' : ''}${word}`;
  }
  if (line) result.push(line);
  return result;
}
async function titleMarkup(title, maxWidth, maxLines, y, center = false) {
  let font = 64, lines;
  do {
    lines = await wrapMeasured(title, maxWidth, font);
    if (lines.length <= maxLines && (await Promise.all(lines.map(line => measureText(line, font, 'Georgia Bold')))).every(w => w <= maxWidth)) break;
    font -= 2;
  } while (font > 30);
  const lineHeight = font * 1.13;
  return `<text x="${center ? 600 : 62}" y="${y}" font-family="Georgia, DejaVu Serif, serif" font-size="${font}" font-weight="bold" fill="#fffaf0" ${center ? 'text-anchor="middle"' : ''}>${lines.map((l, i) => `<tspan x="${center ? 600 : 62}" dy="${i ? lineHeight : 0}">${esc(l)}</tspan>`).join('')}</text>`;
}

// La misma idea de la tarjeta de Descargas: tapa inclinada, lomo y canto
// de papel. Se conserva la portada original; la escena es una imagen estática.
async function bookVolume(cover, maxWidth, maxHeight) {
  const metadata = await sharp(cover).metadata();
  const aspect = metadata.width / metadata.height;
  const depth = Math.round(Math.min(38, Math.max(17, maxWidth * .078)));
  const tilt = Math.round(maxWidth * .045);
  // El bloque de papel se proyecta hacia la derecha y hacia abajo: se ven
  // tanto el canto delantero como el inferior, unidos en una misma esquina.
  const offset = Math.round(depth * .55);
  const h = Math.floor(Math.min(maxHeight - tilt - offset - 16, (maxWidth - depth - 16) / (aspect * .93)));
  const w = Math.round(h * aspect * .93);
  const x = 7, y = 6, right = x + w, bottom = y + h, outer = right + depth;
  const coverPng = await sharp(cover).resize({ width: w * 2, height: h * 2, fit: 'fill' }).png().toBuffer();
  const leafCount = Math.floor(depth / 2.5);
  const paperLines = Array.from({ length: leafCount }, (_, i) => {
    const k = (i + 1) / (leafCount + 1);
    const px = right + depth * k, py = y + offset * k;
    return `<path d="M${px.toFixed(2)} ${(py + 5).toFixed(2)}V${(py + h - 5).toFixed(2)}" stroke="#b5a990" stroke-width=".8" opacity=".85"/>`;
  }).join('');
  const bottomFace = `${x},${bottom + tilt - 3} ${right},${bottom - 3} ${outer},${bottom + offset - 3} ${x + depth},${bottom + tilt + offset - 3}`;
  const bottomLines = Array.from({ length: leafCount }, (_, i) => {
    const k = (i + 1) / (leafCount + 1), dx = depth * k, dy = offset * k;
    return `<path d="M${(x + dx).toFixed(2)} ${(bottom + tilt - 3 + dy).toFixed(2)}L${(right + dx).toFixed(2)} ${(bottom - 3 + dy).toFixed(2)}" stroke="#a99b80" stroke-width=".7" opacity=".78"/>`;
  }).join('');
  const book = svg(`<defs>
      <linearGradient id="paper" x1="0" y1="0" x2="1" y2="0"><stop stop-color="#d9d0b9"/><stop offset=".3" stop-color="#f7f2df"/><stop offset="1" stop-color="#d0c3a6"/></linearGradient>
      <linearGradient id="paperBottom" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#c5b89e"/><stop offset=".42" stop-color="#eee4ca"/><stop offset="1" stop-color="#d4c6a6"/></linearGradient>
      <linearGradient id="spine" x1="0" y1="0" x2="1" y2="0"><stop stop-color="#000" stop-opacity=".38"/><stop offset=".55" stop-color="#fff" stop-opacity=".07"/><stop offset="1" stop-color="#000" stop-opacity="0"/></linearGradient>
      <clipPath id="bottomClip"><polygon points="${bottomFace}"/></clipPath>
    </defs>
    <polygon points="${x},${bottom + tilt} ${right},${bottom} ${outer + 3},${bottom + offset + 3} ${x + depth + 3},${bottom + tilt + offset + 3}" fill="#41352b"/>
    <polygon points="${bottomFace}" fill="url(#paperBottom)" stroke="#f2e8d0" stroke-width="1"/>
    <g clip-path="url(#bottomClip)">${bottomLines}</g>
    <path d="M${x + depth + 3} ${bottom + tilt + offset + 2}L${outer + 3} ${bottom + offset + 2}" stroke="#b6a27b" stroke-width="2.2" fill="none"/>
    <polygon points="${right},${y} ${outer + 3},${y + offset - 1} ${outer + 3},${bottom + offset + 3} ${right},${bottom + 1}" fill="#41352b"/>
    <polygon points="${right},${y + 4} ${outer},${y + offset + 4} ${outer},${bottom + offset - 4} ${right},${bottom - 4}" fill="url(#paper)" stroke="#f5eedb" stroke-width="1"/>
    ${paperLines}
    <path d="M${right} ${y + 1}L${outer + 3} ${y + offset - 1}M${right} ${bottom + 1}L${outer + 3} ${bottom + offset + 3}" stroke="#b6a27b" stroke-width="2.2" fill="none"/>
    <g transform="matrix(1 ${(-tilt / w).toFixed(6)} 0 1 ${x} ${y + tilt})">
      <image href="data:image/png;base64,${coverPng.toString('base64')}" width="${w}" height="${h}" preserveAspectRatio="none"/>
      <rect width="${Math.max(9, Math.round(w * .065))}" height="${h}" fill="url(#spine)"/>
      <rect x=".5" y=".5" width="${w - 1}" height="${h - 1}" fill="none" stroke="#f7deb5" stroke-opacity=".4" stroke-width="1"/>
    </g>`, w + depth + 15, h + tilt + offset + 15);
  return sharp(book).png().toBuffer({ resolveWithObject: true });
}

function centerLayer(render, left, top, width, height) {
  return { input: render.data, left: left + Math.round((width - render.info.width) / 2), top: top + Math.round((height - render.info.height) / 2) };
}

// Recorta el retrato a la abertura transparente interna del marco. Se identifica
// por conectividad desde su centro para que nunca aparezca foto fuera de las columnas.
async function framedPortrait(photoPath, framePath, maxWidth, maxHeight) {
  const { data: frame, info } = await sharp(framePath).resize(maxWidth, maxHeight, { fit: 'inside' }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;
  const mask = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);
  const seed = Math.floor(h / 2) * w + Math.floor(w / 2);
  let tail = 0, head = 0, x0 = w, x1 = 0, y0 = h, y1 = 0;
  function visit(i) {
    if (i < 0 || i >= mask.length || mask[i] || frame[i * 4 + 3] >= 128) return;
    mask[i] = 1;
    queue[tail++] = i;
  }
  visit(seed);
  while (head < tail) {
    const i = queue[head++], x = i % w, y = Math.floor(i / w);
    if (x === 0 || x === w - 1 || y === 0 || y === h - 1) throw new Error('El hueco del marco debe ser una región cerrada.');
    x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
    visit(i - 1); visit(i + 1); visit(i - w); visit(i + w);
  }
  if (!tail) throw new Error('No se encontró el hueco transparente del marco.');
  // Solapa un píxel detrás de la piedra, cerrando cualquier pequeña junta sin desbordar.
  x0--; x1++; y0--; y1++;
  const pw = x1 - x0 + 1, ph = y1 - y0 + 1;
  const photo = await sharp(photoPath).resize(pw, ph, { fit: 'cover', position: 'centre' }).ensureAlpha().raw().toBuffer();
  for (let y = 0; y < ph; y++) for (let x = 0; x < pw; x++) {
    const i = (y + y0) * w + x + x0;
    const inside = mask[i] || mask[i - 1] || mask[i + 1] || mask[i - w] || mask[i + w];
    photo[(y * pw + x) * 4 + 3] = inside ? 255 : 0;
  }
  const portrait = await sharp(photo, { raw: { width: pw, height: ph, channels: 4 } }).png().toBuffer();
  const stone = await sharp(frame, { raw: { width: w, height: h, channels: 4 } }).png().toBuffer();
  return sharp({ create: { width: w, height: h, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite([{ input: portrait, left: x0, top: y0 }, { input: stone, left: 0, top: 0 }]).png().toBuffer({ resolveWithObject: true });
}

async function makeCard({ file, title, label, subtitle, colors = palette.Atlas, art, frame, transparentArt = false, book, montage = [] }) {
  const fingerprint = createHash('sha256').update(template).update(logo).update(JSON.stringify({ file, title, label, subtitle, colors, art, frame, transparentArt, book, montage }));
  for (const image of [art, frame, ...montage].filter(Boolean)) fingerprint.update(await readFile(join(publicDir, image.replace(/^\//, ''))));
  const hash = fingerprint.digest('hex');
  manifest[file] = hash;
  if (cached && previous[file] === hash && existsSync(join(out, file))) return;
  const hasArt = Boolean(art || book || montage.length);
  const [dark, light] = colors.map((hex, i) => hex.replace(/[a-f0-9]{2}/gi, pair => {
    const value = parseInt(pair, 16);
    return Math.round(i ? value + (255 - value) * 0.09 : value * 0.8).toString(16).padStart(2, '0');
  }));
  const subtitleWidth = hasArt ? 590 : 1060;
  let subtitleLines = wrap(subtitle, subtitleWidth, 30);
  const subtitleParts = subtitle.split(' · ');
  if (subtitleLines.length > 1 && subtitleParts.length === 2 && subtitleParts.every(part => width(part, 30) <= subtitleWidth)) {
    subtitleLines = subtitleParts;
  }
  const subtitleY = subtitleLines.length > 1 ? 562 : 577;
  const background = svg(`<defs><linearGradient id="bg" x1="0" x2="1" y1="1" y2="0"><stop stop-color="${dark}"/><stop offset="1" stop-color="${light}"/></linearGradient></defs>
    <rect width="1200" height="630" fill="url(#bg)"/>
    <g fill="none" stroke="#e6c77a" opacity=".42" stroke-width="2.2"><polygon points="${star(1055, 280, 350)}" stroke-width="3.5"/><polygon points="${star(1055, 280, 322)}" stroke-width="2.5"/><circle cx="1055" cy="280" r="240"/></g>
    <rect x="24" y="24" width="1152" height="582" rx="4" fill="none" stroke="#d7b569" stroke-opacity=".55"/>
    <text x="185" y="88" font-family="Arial, sans-serif" font-size="38" font-weight="bold" fill="#fffaf0">Estudiantes del Islam</text>
    <text x="185" y="128" font-family="Arial, sans-serif" font-size="27" letter-spacing="3" fill="#e6c77a">EN MÉXICO</text>
    <text x="62" y="195" font-family="Arial, sans-serif" font-size="23" font-weight="bold" fill="#e6c77a" letter-spacing="1.5">${esc(label.toUpperCase())}</text>
    ${await titleMarkup(title, hasArt ? 565 : 1045, hasArt ? 4 : 3, 265)}
    <path d="M62 535H${hasArt ? 610 : 1138}" stroke="#d7b569" stroke-opacity=".6"/>
    <text x="62" y="${subtitleY}" font-family="Arial, sans-serif" font-size="30" fill="#fffaf0">${subtitleLines.map((line, i) => `<tspan x="62" dy="${i ? 32 : 0}">${esc(line)}</tspan>`).join('')}</text>`);
  const layers = [{ input: logoPng, left: 56, top: 43 }];
  if (art) {
    const input = join(publicDir, art.replace(/^\//, ''));
    // Escalar conservando la proporción, sin agregar bandas ni un marco opaco.
    // La imagen (y su alfa, si existe) se compone centrada en el área disponible.
    const fitted = frame
      ? await framedPortrait(input, join(publicDir, frame.replace(/^\//, '')), ART.width, 546)
      : art.startsWith('/img/portadas/')
      ? await bookVolume(input, ART.width, ART.height)
      : await sharp(input).resize(ART.width, 442, { fit: 'inside' }).png().toBuffer({ resolveWithObject: true });
    layers.push(centerLayer(fitted, ART.left, frame ? 42 : ART.top, ART.width, frame ? 546 : ART.height));
  } else if (book) {
    const [a, b] = colors;
    const short = book.tituloCorto || book.title;
    const bookLines = await wrapMeasured(short, 275, 32);
    const subLines = await wrapMeasured(book.subtitulo || '', 275, 20, 'Arial');
    const cover = svg(`<rect width="340" height="442" rx="4" fill="${a}"/><rect x="8" y="8" width="324" height="426" rx="2" fill="none" stroke="#d8b35a" stroke-width="3"/><rect x="18" y="18" width="304" height="406" rx="2" fill="none" stroke="#d8b35a"/><rect x="27" y="27" width="286" height="388" rx="2" fill="${b}" fill-opacity=".35" stroke="#d8b35a"/>
      <polygon points="${star(170, 150, 109)}" fill="${a}" stroke="#d8b35a"/><circle cx="170" cy="150" r="70" fill="none" stroke="#d8b35a"/>
      <text x="170" y="158" font-family="Arial, DejaVu Sans, sans-serif" font-size="36" fill="#e6c77a" text-anchor="middle">${esc(book.arabe || '')}</text>
      <text x="170" y="272" font-family="Georgia, serif" font-size="32" font-weight="bold" fill="#fff8df" text-anchor="middle">${bookLines.map((l, i) => `<tspan x="170" dy="${i ? 36 : 0}">${esc(l)}</tspan>`).join('')}</text>
      <text x="170" y="${272 + bookLines.length * 36 + 12}" font-family="Arial, sans-serif" font-size="20" fill="#e6c77a" text-anchor="middle">${subLines.map((l, i) => `<tspan x="170" dy="${i ? 24 : 0}">${esc(l)}</tspan>`).join('')}</text>`, 340, 442);
    const rendered = await bookVolume(await sharp(cover).png().toBuffer(), ART.width, ART.height);
    layers.push(centerLayer(rendered, ART.left, ART.top, ART.width, ART.height));
  } else if (montage.length) {
    for (const [i, p] of montage.entries()) {
      const rendered = await bookVolume(join(publicDir, p.replace(/^\//, '')), 460, 318);
      layers.push(centerLayer(rendered, 552 + i * 78, 72 + i * 102, 460, 318));
    }
  }
  await sharp(background).composite(layers).jpeg({ quality: 87, mozjpeg: true }).toFile(join(out, file));
  generated++;
}

await mkdir(join(out, 'descargas'), { recursive: true });
for (const d of descargas) {
  await makeCard({ file: `descargas/${d.slug}.jpg`, title: d.title, label: d.categoria, subtitle: 'Descarga gratuita · PDF', colors: palette[d.tono] || palette[d.categoria] || palette.Atlas, art: d.portada, book: !d.portada ? d : undefined });
}

const pages = [
  { file: 'descargas.jpg', title: 'Libros y descargas', label: 'Biblioteca', subtitle: 'Atlas, tafsīr, oración y fiqh · PDF gratuitos', montage: ['/img/portadas/atlas-tariqa-iyadiya.jpg', '/img/portadas/atlas-moises-y-jidr.jpg', '/img/portadas/atlas-ibn-hazm.jpg'] },
  { file: 'salat.jpg', title: 'Aprende a rezar el ṣalāt', label: 'Guía de oración', subtitle: 'El Corán y la Sunna · Paso a paso', colors: palette.Oración, art: '/img/salat/suyud-alfombra-og.webp', transparentArt: true },
  { file: 'wudu.jpg', title: 'Wuḍūʾ: la ablución menor', label: 'Purificación ritual', subtitle: 'Una guía paso a paso', colors: ['#174056', '#2f7b86'] },
  { file: 'gusl.jpg', title: 'Gusl: el baño ritual', label: 'Purificación ritual', subtitle: 'Una guía paso a paso', colors: ['#164837', '#427c6e'] },
  { file: 'fataawa-zahiri-fiqh.jpg', title: 'Fatāwá de fiqh ẓāhirī', label: 'Preguntas y respuestas', subtitle: 'El Corán, la Sunna y el consenso', colors: palette.Fiqh },
  { file: 'noticias.jpg', title: 'Noticias de actualidad', label: 'Actualidad', subtitle: 'El islam en México y en el mundo', colors: ['#202d48', '#445d7e'] },
  { file: 'nuestra-tariqa.jpg', title: 'Nuestra ṭarīqa', label: 'Tradición espiritual', subtitle: 'Silsila, valores y práctica', art: '/img/portadas/atlas-tariqa-iyadiya.jpg' },
  { file: 'nuestro-maulana.jpg', title: 'Maulana ʿIyad ibn Yusuf', label: 'Nuestro Maulana', subtitle: 'Vida y enseñanza', colors: ['#113c38', '#3b6960'] },
  { file: 'nuestra-recitacion.jpg', title: 'Nuestra recitación del Corán', label: 'Qirāʾa', subtitle: 'Jalaf ʿan Ḥamza', colors: palette['Corán y tafsīr'] },
  { file: 'imam-ibn-hazm.jpg', title: 'Imam Ibn Hazm de Córdoba', label: 'Vida y obra', subtitle: 'El sabio de al-Ándalus', art: '/img/portadas/atlas-ibn-hazm.jpg' },
  { file: 'escuela-zahiri.jpg', title: 'La escuela ẓāhirī', label: 'El método de Ibn Hazm', subtitle: 'Fundamentos de jurisprudencia islámica', colors: palette.Fiqh },
  { file: 'obras-ibn-hazm.jpg', title: 'Las obras de Ibn Hazm', label: 'Biblioteca', subtitle: 'Conoce su legado intelectual', colors: ['#3a2c25', '#73533c'] },
  { file: 'documental-naza.jpg', title: 'NAZA', label: 'Documental', subtitle: 'Documental completo con subtítulos', colors: ['#182934', '#3c4b53'] },
  { file: 'nuestro-sheij.jpg', title: 'Mullah Khalid', label: 'Nuestro Sheij', subtitle: 'Estudiantes del Islam en México', art: '/img/sheij/foto_principal.jpg', frame: '/img/sheij/marco-omeya-og.webp' },
  { file: 'jutba.jpg', title: 'Juṭba del viernes', label: 'Escucha la juṭba', subtitle: 'Estudiantes del Islam en México', art: '/img/jutba/foto_principal.jpg' },
];
for (const p of pages) await makeCard(p);
await writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
console.log(`Generadas ${generated} de ${descargas.length + pages.length} tarjetas Open Graph.`);
