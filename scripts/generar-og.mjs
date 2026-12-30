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
const logo = await readFile(join(publicDir, 'img/logo.svg'));
const logoPng = await sharp(logo).resize(76, 76).png().toBuffer();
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
function titleMarkup(title, maxWidth, maxLines, y, center = false) {
  let font = 64, lines;
  do { lines = wrap(title, maxWidth, font); if (lines.length <= maxLines) break; font -= 2; } while (font > 30);
  const lineHeight = font * 1.13;
  return `<text x="${center ? 600 : 62}" y="${y}" font-family="Georgia, DejaVu Serif, serif" font-size="${font}" font-weight="bold" fill="#fffaf0" ${center ? 'text-anchor="middle"' : ''}>${lines.map((l, i) => `<tspan x="${center ? 600 : 62}" dy="${i ? lineHeight : 0}">${esc(l)}</tspan>`).join('')}</text>`;
}

async function makeCard({ file, title, label, subtitle, colors = palette.Atlas, art, transparentArt = false, book, montage = [] }) {
  const fingerprint = createHash('sha256').update(template).update(logo).update(JSON.stringify({ file, title, label, subtitle, colors, art, transparentArt, book, montage }));
  for (const image of [art, ...montage].filter(Boolean)) fingerprint.update(await readFile(join(publicDir, image.replace(/^\//, ''))));
  const hash = fingerprint.digest('hex');
  manifest[file] = hash;
  if (cached && previous[file] === hash && existsSync(join(out, file))) return;
  const hasArt = Boolean(art || book || montage.length);
  const [dark, light] = colors;
  const background = svg(`<defs><linearGradient id="bg" x1="0" x2="1" y1="1" y2="0"><stop stop-color="${dark}"/><stop offset="1" stop-color="${light}"/></linearGradient></defs>
    <rect width="1200" height="630" fill="url(#bg)"/>
    <g fill="none" stroke="#e6c77a" opacity=".14"><polygon points="${star(1055, 280, 350)}" stroke-width="2"/><polygon points="${star(1055, 280, 322)}" stroke-width="1"/><circle cx="1055" cy="280" r="240"/></g>
    <rect x="24" y="24" width="1152" height="582" rx="4" fill="none" stroke="#d7b569" stroke-opacity=".55"/>
    <text x="151" y="84" font-family="Arial, sans-serif" font-size="26" font-weight="bold" fill="#fffaf0">Estudiantes del Islam</text>
    <text x="151" y="113" font-family="Arial, sans-serif" font-size="20" letter-spacing="3" fill="#e6c77a">EN MÉXICO</text>
    <text x="62" y="186" font-family="Arial, sans-serif" font-size="23" font-weight="bold" fill="#e6c77a" letter-spacing="1.5">${esc(label.toUpperCase())}</text>
    ${titleMarkup(title, transparentArt ? 544 : hasArt ? 591 : 1045, hasArt ? 4 : 3, 265)}
    <path d="M62 535H${hasArt ? 610 : 1138}" stroke="#d7b569" stroke-opacity=".6"/>
    <text x="62" y="575" font-family="Arial, sans-serif" font-size="23" fill="#f0e5ce">${esc(subtitle)}</text>`);
  const layers = [{ input: logoPng, left: 60, top: 50 }];
  if (art) {
    const input = join(publicDir, art.replace(/^\//, ''));
    // Las ilustraciones con transparencia se componen directamente sobre el fondo de la tarjeta.
    // Convertirlas primero a JPEG perdería el canal alfa y rellenaría con negro.
    const fitted = transparentArt
      ? await sharp(input).resize(486, 418, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer()
      : await sharp(input).resize(486, 418, { fit: 'contain', background: dark }).flatten({ background: dark }).jpeg({ quality: 90 }).toBuffer();
    layers.push({ input: fitted, left: 669, top: 145 });
  } else if (book) {
    const [a, b] = colors;
    const short = book.tituloCorto || book.title;
    const bookLines = wrap(short, 300, 32);
    const subLines = wrap(book.subtitulo || '', 290, 20);
    const cover = svg(`<rect width="340" height="442" rx="4" fill="${a}"/><rect x="8" y="8" width="324" height="426" rx="2" fill="none" stroke="#d8b35a" stroke-width="3"/><rect x="18" y="18" width="304" height="406" rx="2" fill="none" stroke="#d8b35a"/><rect x="27" y="27" width="286" height="388" rx="2" fill="${b}" fill-opacity=".35" stroke="#d8b35a"/>
      <polygon points="${star(170, 150, 109)}" fill="${a}" stroke="#d8b35a"/><circle cx="170" cy="150" r="70" fill="none" stroke="#d8b35a"/>
      <text x="170" y="158" font-family="Arial, DejaVu Sans, sans-serif" font-size="36" fill="#e6c77a" text-anchor="middle">${esc(book.arabe || '')}</text>
      <text x="170" y="272" font-family="Georgia, serif" font-size="32" font-weight="bold" fill="#fff8df" text-anchor="middle">${bookLines.map((l, i) => `<tspan x="170" dy="${i ? 36 : 0}">${esc(l)}</tspan>`).join('')}</text>
      <text x="170" y="${272 + bookLines.length * 36 + 12}" font-family="Arial, sans-serif" font-size="20" fill="#e6c77a" text-anchor="middle">${subLines.map((l, i) => `<tspan x="170" dy="${i ? 24 : 0}">${esc(l)}</tspan>`).join('')}</text>`, 340, 442);
    layers.push({ input: await sharp(cover).png().toBuffer(), left: 740, top: 134 });
  } else if (montage.length) {
    for (const [i, p] of montage.entries()) {
      const input = await sharp(join(publicDir, p.replace(/^\//, ''))).resize(350, 233, { fit: 'cover' }).jpeg().toBuffer();
      layers.push({ input, left: 680 + i * 55, top: 142 + i * 82 });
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
  { file: 'nuestro-sheij.jpg', title: 'Mullah Khalid', label: 'Nuestro Sheij', subtitle: 'Estudiantes del Islam en México', art: '/img/sheij/foto_principal.jpg' },
  { file: 'jutba.jpg', title: 'Juṭba del viernes', label: 'Escucha la juṭba', subtitle: 'Estudiantes del Islam en México', art: '/img/jutba/foto_principal.jpg' },
];
for (const p of pages) await makeCard(p);
await writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
console.log(`Generadas ${generated} de ${descargas.length + pages.length} tarjetas Open Graph.`);
