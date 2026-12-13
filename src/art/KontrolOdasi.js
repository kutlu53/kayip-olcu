import { dokuCiz, yumusakDaire, yuvarlakDikdortgen, poligon } from './Tuval.js';
import { rastgele } from './Rastgele.js';
import { MONO } from '../ui/tipografi.js';
import { canliMi } from '../config/colors.js';

// Bolum 1 kontrol odasi: birinci sahis gorunum icin koridor, oda katmanlari ve gercek gostergeler
// (uygulama geri bildirimi madde 7). Ana isik: acil durum kirmizisi + gostergelerin kendi isigi (§10.1).
// Ayrilmis renkler (turuncu, doygun mavi, yesil) kullanilmaz (§10.5).

export const KORIDOR = { w: 880, h: 400, kapi: { x: 440, y: 196, w: 124, h: 150 } };
export const ODA = { orta: 1700, arka: 1495, on: 1946, h: 400, pencere: { x: 747, y: 150, w: 440, h: 210 } };

// Canli gorunumde duvarlar daha aydinlik
const ton = () =>
  canliMi()
    ? { duvarA: '#2b3157', duvarB: '#3a4272', koyu: '#1b2042', panel: '#454f82', cizgi: 'rgba(190,205,255,0.22)', kenar: 'rgba(170,235,240,0.35)' }
    : { duvarA: '#111824', duvarB: '#1c2636', koyu: '#0a0f17', panel: '#243041', cizgi: 'rgba(170,200,230,0.12)', kenar: 'rgba(170,235,240,0.2)' };

function gradyan(ctx, x0, y0, x1, y1, duraklar) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  duraklar.forEach(([o, r]) => g.addColorStop(o, r));
  return g;
}

function cizgi(ctx, noktalar, renk, kalinlik = 1.5) {
  ctx.strokeStyle = renk;
  ctx.lineWidth = kalinlik;
  ctx.beginPath();
  ctx.moveTo(noktalar[0][0], noktalar[0][1]);
  for (let i = 1; i < noktalar.length; i++) ctx.lineTo(noktalar[i][0], noktalar[i][1]);
  ctx.stroke();
}

function yildizlar(ctx, x, y, w, h, tohum, sayi) {
  const r = rastgele(tohum);
  for (let i = 0; i < sayi; i++) {
    ctx.globalAlpha = 0.35 + r() * 0.6;
    ctx.fillStyle = '#e8eefc';
    const b = r() < 0.9 ? 1 : 2;
    ctx.fillRect(x + r() * w, y + r() * h, b, b);
  }
  ctx.globalAlpha = 1;
}

// ---------- Koridor (kacis noktasi kapinin ortasinda) ----------
export function koridorDokusu(sahne) {
  const t = ton();
  return dokuCiz(sahne, `koridor_${canliMi() ? 'c' : 's'}`, KORIDOR.w, KORIDOR.h, (ctx, W, H) => {
    const { x: kx, y: ky, w: kw, h: kh } = KORIDOR.kapi;
    // Uzak duvar (kapinin cevresi)
    const U = { x0: kx - 120, x1: kx + 120, y0: ky - 112, y1: ky + 100 };
    // Tavan, taban, yan duvarlar
    poligon(ctx, [[0, 0], [W, 0], [U.x1, U.y0], [U.x0, U.y0]], gradyan(ctx, 0, 0, 0, U.y0, [[0, t.koyu], [1, t.duvarB]]));
    poligon(ctx, [[0, H], [W, H], [U.x1, U.y1], [U.x0, U.y1]], gradyan(ctx, 0, H, 0, U.y1, [[0, t.koyu], [1, t.duvarA]]));
    poligon(ctx, [[0, 0], [U.x0, U.y0], [U.x0, U.y1], [0, H]], gradyan(ctx, 0, 0, U.x0, 0, [[0, t.koyu], [1, t.duvarB]]));
    poligon(ctx, [[W, 0], [U.x1, U.y0], [U.x1, U.y1], [W, H]], gradyan(ctx, W, 0, U.x1, 0, [[0, t.koyu], [1, t.duvarB]]));
    ctx.fillStyle = t.duvarA;
    ctx.fillRect(U.x0, U.y0, U.x1 - U.x0, U.y1 - U.y0);

    // Derinlik bantlari: duvar panellerinin eklem yerleri kacis noktasina dogru sikisir
    const BANT = [0, 0.32, 0.55, 0.71, 0.82, 0.9, 0.95];
    const ara = (f, a, b) => a + (b - a) * f;
    for (const f of BANT) {
      const x0 = ara(f, 0, U.x0), x1 = ara(f, W, U.x1), y0 = ara(f, 0, U.y0), y1 = ara(f, H, U.y1);
      cizgi(ctx, [[x0, y0], [x0, y1]], 'rgba(0,0,0,0.5)', 3);
      cizgi(ctx, [[x1, y0], [x1, y1]], 'rgba(0,0,0,0.5)', 3);
      cizgi(ctx, [[x0 + 2, y0], [x0 + 2, y1]], t.cizgi, 1);
      cizgi(ctx, [[x1 - 2, y0], [x1 - 2, y1]], t.cizgi, 1);
    }
    // Tutunma raylari (iki duvarda) ve tavan isik seritleri (sonuk)
    for (const v of [0.48, 0.62]) {
      cizgi(ctx, [[0, H * v], [U.x0, ara(v, U.y0, U.y1)]], '#5d6878', 5);
      cizgi(ctx, [[W, H * v], [U.x1, ara(v, U.y0, U.y1)]], '#5d6878', 5);
      cizgi(ctx, [[0, H * v - 3], [U.x0, ara(v, U.y0, U.y1) - 1]], t.kenar, 1.5);
      cizgi(ctx, [[W, H * v - 3], [U.x1, ara(v, U.y0, U.y1) - 1]], t.kenar, 1.5);
    }
    poligon(ctx, [[W * 0.34, 0], [W * 0.42, 0], [kx - 14, U.y0], [kx - 24, U.y0]], 'rgba(200,215,235,0.16)');
    poligon(ctx, [[W * 0.58, 0], [W * 0.66, 0], [kx + 24, U.y0], [kx + 14, U.y0]], 'rgba(200,215,235,0.16)');

    // Kapi cercevesi ve tabela
    ctx.fillStyle = '#0a0e15';
    ctx.fillRect(kx - kw / 2 - 10, ky - kh / 2 - 10, kw + 20, kh + 20);
    ctx.strokeStyle = 'rgba(160,230,236,0.55)';
    ctx.lineWidth = 2;
    ctx.strokeRect(kx - kw / 2 - 10, ky - kh / 2 - 10, kw + 20, kh + 20);
    ctx.fillStyle = 'rgba(95,227,232,0.85)';
    ctx.font = `bold 11px ${MONO}`;
    ctx.textAlign = 'center';
    ctx.fillText('KONTROL ODASI', kx, ky - kh / 2 - 18);

    // Acil durum isiklari (kirmizi) ve suzulen toz
    yumusakDaire(ctx, 60, 70, 120, '214,69,69', 0.35);
    yumusakDaire(ctx, W - 60, 70, 120, '214,69,69', 0.35);
    yumusakDaire(ctx, kx, ky, 110, '95,227,232', 0.1);
    const r = rastgele(17);
    for (let i = 0; i < 40; i++) {
      ctx.globalAlpha = 0.15 + r() * 0.3;
      ctx.fillStyle = '#d8e4f0';
      ctx.beginPath();
      ctx.arc(r() * W, r() * H, 0.6 + r() * 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  });
}

// Kapi kanatlari: duvarin icine kayar (cebe kayan kapi). Graphics'in konumu kanadin DIS kenaridir;
// scaleX 1 -> 0 olunca kanat duvara cekilir. yon: -1 sol kanat, 1 sag kanat
export function kapiKanadiCiz(g, yon) {
  const { w, h } = KORIDOR.kapi;
  const yw = w / 2;
  const x0 = yon < 0 ? 0 : -yw;
  g.fillStyle(0x4a5668, 1).fillRect(x0, -h / 2, yw, h);
  g.fillStyle(0x5d6878, 1).fillRect(x0 + 6, -h / 2 + 8, yw - 12, h - 16);
  g.lineStyle(1.5, 0xa9b6c6, 0.6).strokeRect(x0 + 6, -h / 2 + 8, yw - 12, h - 16);
  // Kapi isigi (ic kenarda): kilitliyken kirmizi
  g.fillStyle(0xd64545, 1).fillRect(yon < 0 ? yw - 12 : -yw + 6, -8, 6, 16);
  g.lineStyle(2, 0x2a3240, 1).lineBetween(yon < 0 ? yw : -yw, -h / 2, yon < 0 ? yw : -yw, h / 2);
}

// ---------- Oda katmanlari ----------
// Arka duvar: pencere (Dunya'nin gece ufku), duvar panelleri, acil durum isiklari
export function odaArkaDokusu(sahne) {
  const t = ton();
  return dokuCiz(sahne, `oda_arka_${canliMi() ? 'c' : 's'}`, ODA.arka, ODA.h, (ctx, W, H) => {
    ctx.fillStyle = gradyan(ctx, 0, 0, 0, H, [[0, t.koyu], [0.12, t.duvarB], [1, t.duvarA]]);
    ctx.fillRect(0, 0, W, H);
    // Tavan bandi
    ctx.fillStyle = t.koyu;
    ctx.fillRect(0, 0, W, 34);
    for (let x = 60; x < W; x += 260) {
      ctx.fillStyle = 'rgba(200,215,235,0.14)';
      ctx.fillRect(x, 12, 150, 8);
    }
    // Duvar panelleri
    for (let x = 0; x < W; x += 124) {
      cizgi(ctx, [[x, 34], [x, H]], 'rgba(0,0,0,0.45)', 3);
      cizgi(ctx, [[x + 2, 34], [x + 2, H]], t.cizgi, 1);
    }
    cizgi(ctx, [[0, 290], [W, 290]], 'rgba(0,0,0,0.4)', 3);
    const r = rastgele(5);
    const LED = ['#d64545', '#c9d6e6', '#5fe3e8'];
    for (let i = 0; i < 70; i++) {
      const lx = r() * W, ly = 60 + r() * 300;
      if (Math.abs(lx - ODA.pencere.x) < ODA.pencere.w / 2 + 20 && ly < 270) continue;
      ctx.fillStyle = LED[(r() * LED.length) | 0];
      ctx.globalAlpha = 0.7;
      ctx.fillRect(lx, ly, 3, 3);
    }
    ctx.globalAlpha = 1;

    // Pencere: uzay + Dunya'nin gece ufku (alcak yorungeden kavisli, kadraji kaplayan ufuk; §10.7)
    const { x: px, y: py, w: pw, h: ph } = ODA.pencere;
    ctx.save();
    yuvarlakDikdortgen(ctx, px - pw / 2, py - ph / 2, pw, ph, 26);
    ctx.clip();
    ctx.fillStyle = '#03050a';
    ctx.fillRect(px - pw / 2, py - ph / 2, pw, ph);
    yildizlar(ctx, px - pw / 2, py - ph / 2, pw, ph, 9, 120);
    const R = 900;
    const ox = px, oy = py + ph / 2 + R - 70;
    ctx.fillStyle = gradyan(ctx, 0, oy - R, 0, oy - R + 90, [[0, '#1a2540'], [1, '#070b14']]);
    ctx.beginPath();
    ctx.arc(ox, oy, R, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(150,200,230,0.55)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(ox, oy, R + 2, Math.PI * 1.3, Math.PI * 1.7);
    ctx.stroke();
    const rs = rastgele(23);
    for (let i = 0; i < 90; i++) {
      const a = Math.PI * (1.36 + rs() * 0.28);
      const d = R - 6 - rs() * 60;
      ctx.fillStyle = 'rgba(255,214,150,0.8)';
      ctx.fillRect(ox + Math.cos(a) * d, oy + Math.sin(a) * d, 1.5, 1.5);
    }
    ctx.restore();
    ctx.strokeStyle = '#5d6878';
    ctx.lineWidth = 8;
    yuvarlakDikdortgen(ctx, px - pw / 2, py - ph / 2, pw, ph, 26);
    ctx.stroke();
    ctx.strokeStyle = t.kenar;
    ctx.lineWidth = 1.5;
    yuvarlakDikdortgen(ctx, px - pw / 2 - 5, py - ph / 2 - 5, pw + 10, ph + 10, 30);
    ctx.stroke();

    // Acil durum isiklari
    yumusakDaire(ctx, 160, 34, 170, '214,69,69', 0.4);
    yumusakDaire(ctx, W - 160, 34, 170, '214,69,69', 0.4);
  });
}

// Orta katman: yan duvarlar ve konsol (gostergeler bu katmana takilir); arka plani saydam
export function odaOrtaDokusu(sahne) {
  const t = ton();
  return dokuCiz(sahne, `oda_orta_${canliMi() ? 'c' : 's'}`, ODA.orta, ODA.h, (ctx, W, H) => {
    // Sol ve sag duvar (perspektifte yaklasan duvar)
    poligon(ctx, [[0, 0], [300, 46], [300, 336], [0, H]], gradyan(ctx, 0, 0, 300, 0, [[0, t.koyu], [1, t.duvarB]]));
    poligon(ctx, [[W, 0], [W - 300, 46], [W - 300, 336], [W, H]], gradyan(ctx, W, 0, W - 300, 0, [[0, t.koyu], [1, t.duvarB]]));
    for (const [a, b] of [[0, 300], [W, W - 300]]) {
      for (const f of [0.35, 0.65, 0.88]) {
        const x = a + (b - a) * f;
        cizgi(ctx, [[x, 46 * f], [x, H + (336 - H) * f]], 'rgba(0,0,0,0.45)', 3);
      }
      cizgi(ctx, [[a, 230], [b, 215]], '#5d6878', 6);
      cizgi(ctx, [[a, 226], [b, 212]], t.kenar, 1.5);
    }
    // Konsol: ust yuzey (isik alir) + on yuz
    poligon(ctx, [[250, 318], [W - 250, 318], [W - 190, 352], [190, 352]], gradyan(ctx, 0, 318, 0, 352, [[0, t.panel], [1, t.duvarA]]));
    ctx.fillStyle = t.koyu;
    ctx.fillRect(190, 352, W - 380, H - 352);
    cizgi(ctx, [[250, 318], [W - 250, 318]], t.kenar, 1.5);
    const r = rastgele(11);
    for (let x = 230; x < W - 230; x += 26) {
      ctx.fillStyle = r() < 0.2 ? 'rgba(214,69,69,0.8)' : 'rgba(170,190,210,0.18)';
      ctx.fillRect(x, 368, 14, 6);
    }
    // Konsoldaki kucuk sonuk ekranlar ve tuslar (gosterge yerleri bos birakilir)
    for (const x of [420, 820, 1260]) {
      ctx.fillStyle = '#080c13';
      yuvarlakDikdortgen(ctx, x - 50, 324, 100, 22, 4);
      ctx.fill();
      ctx.strokeStyle = t.cizgi;
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  });
}

// On plan: koltuk sirtlari, suzulen kablo, tutunma kolu (koyu siluet + kenar isigi)
export function odaOnDokusu(sahne) {
  return dokuCiz(sahne, `oda_on_${canliMi() ? 'c' : 's'}`, ODA.on, ODA.h, (ctx, W, H) => {
    const siluet = canliMi() ? '#151935' : '#05080d';
    for (const x of [420, 1520]) {
      ctx.fillStyle = siluet;
      yuvarlakDikdortgen(ctx, x - 90, 330, 180, 120, 40);
      ctx.fill();
      ctx.strokeStyle = 'rgba(214,69,69,0.45)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, 370, 88, Math.PI * 1.15, Math.PI * 1.5);
      ctx.stroke();
    }
    // Mikro yercekiminde gevsek kivrilan kablo
    ctx.strokeStyle = siluet;
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(960, -10);
    ctx.bezierCurveTo(900, 70, 1080, 90, 1010, 40);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(170,235,240,0.25)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    // Tutunma kolu (ust sol)
    ctx.fillStyle = siluet;
    yuvarlakDikdortgen(ctx, -20, 18, 260, 18, 9);
    ctx.fill();
  });
}

// Cozulen gostergenin cevresinde yanan isik
export function odaIsikDokusu(sahne) {
  return dokuCiz(sahne, 'oda_isik', 256, 256, (ctx) => yumusakDaire(ctx, 128, 128, 128, '230,245,255', 0.9));
}

// ---------- Gercek gostergeler ----------
// Her gosterge kendi olcu aletini gosterir; sayi gorunur ama birim plakasi "??" yanip soner.
// Taban cerceve 200×150; w ile olceklenir (odada kucuk, yakin planda buyuk).
const ALET = {
  // Cam tup termometre: sivi seviyesi, olcek cizgileri
  termometre(g, k, renk, o) {
    const x0 = -78 * k, x1 = 70 * k, y = -8 * k;
    g.lineStyle(2 * k, renk, 1).strokeRoundedRect(x0, y - 6 * k, x1 - x0, 12 * k, 6 * k);
    g.strokeCircle(x0, y, 11 * k);
    g.fillStyle(renk, 0.9).fillCircle(x0, y, 7 * k);
    g.fillRect(x0, y - 3 * k, (x1 - x0) * o.dolu, 6 * k);
    for (let i = 0; i <= 10; i++) {
      const x = x0 + 14 * k + i * 13 * k;
      g.lineBetween(x, y - 12 * k, x, y - (i % 5 === 0 ? 22 : 16) * k);
    }
  },
  // Yuk hucreli terazi: platform, uzerinde kapsul, altta yay
  terazi(g, k, renk) {
    g.lineStyle(2 * k, renk, 1);
    g.strokeRoundedRect(-34 * k, -34 * k, 68 * k, 26 * k, 10 * k);
    g.lineBetween(-60 * k, -4 * k, 60 * k, -4 * k);
    g.lineBetween(-60 * k, -1 * k, 60 * k, -1 * k);
    for (let i = 0; i < 5; i++) g.lineBetween((-20 + i * 10) * k, 4 * k, (-15 + i * 10) * k, 14 * k);
    g.lineBetween(-70 * k, 18 * k, 70 * k, 18 * k);
    g.fillStyle(renk, 0.25).fillRoundedRect(-34 * k, -34 * k, 68 * k, 26 * k, 10 * k);
  },
  // Lazer uzaklik olcer: cihaz, kesikli isin, hedef ve cetvel seridi
  cetvel(g, k, renk) {
    g.lineStyle(2 * k, renk, 1).strokeRoundedRect(-84 * k, -24 * k, 26 * k, 18 * k, 4 * k);
    for (let x = -54; x < 64; x += 10) g.lineBetween(x * k, -15 * k, (x + 5) * k, -15 * k);
    g.strokeCircle(72 * k, -15 * k, 6 * k);
    g.lineBetween(-84 * k, 8 * k, 80 * k, 8 * k);
    for (let i = 0; i <= 16; i++) g.lineBetween((-84 + i * 10.25) * k, 8 * k, (-84 + i * 10.25) * k, (i % 4 === 0 ? 20 : 14) * k);
  },
  // Yorunge periyodu: kadran + Dunya cevresinde donen istasyon
  saat(g, k, renk, o) {
    const cx = -40 * k, cy = -6 * k, r = 28 * k;
    g.lineStyle(2 * k, renk, 1).strokeCircle(cx, cy, r);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      g.lineBetween(cx + Math.cos(a) * r * 0.78, cy + Math.sin(a) * r * 0.78, cx + Math.cos(a) * r, cy + Math.sin(a) * r);
    }
    const a = o.faz * Math.PI * 2 - Math.PI / 2;
    g.lineBetween(cx, cy, cx + Math.cos(a) * r * 0.8, cy + Math.sin(a) * r * 0.8);
    g.fillStyle(renk, 1).fillCircle(cx, cy, 3 * k);
    const ex = 44 * k;
    g.fillStyle(renk, 0.35).fillCircle(ex, cy, 12 * k);
    g.strokeEllipse(ex, cy, 70 * k, 44 * k);
    g.fillStyle(renk, 1).fillCircle(ex + Math.cos(a) * 35 * k, cy + Math.sin(a) * 22 * k, 3.5 * k);
  },
  // Hiz gostergesi: yay olcek + ibre
  hizGostergesi(g, k, renk, o) {
    const cx = 0, cy = 22 * k, r = 50 * k;
    g.lineStyle(2 * k, renk, 1);
    g.beginPath();
    g.arc(cx, cy, r, Math.PI, Math.PI * 2);
    g.strokePath();
    for (let i = 0; i <= 8; i++) {
      const a = Math.PI + (i / 8) * Math.PI;
      const ic = i % 4 === 0 ? 0.7 : 0.82;
      g.lineBetween(cx + Math.cos(a) * r * ic, cy + Math.sin(a) * r * ic, cx + Math.cos(a) * r, cy + Math.sin(a) * r);
    }
    const a = Math.PI + o.dolu * Math.PI;
    g.lineStyle(3 * k, renk, 1).lineBetween(cx, cy, cx + Math.cos(a) * r * 0.86, cy + Math.sin(a) * r * 0.86);
    g.fillStyle(renk, 1).fillCircle(cx, cy, 4 * k);
  },
  // Itici kuvvet: yuk cubugu (bolmeli) + itici agzi
  itici(g, k, renk, o) {
    g.lineStyle(2 * k, renk, 1);
    g.strokeTriangle(-84 * k, -18 * k, -84 * k, 2 * k, -66 * k, -8 * k);
    const n = 10;
    for (let i = 0; i < n; i++) {
      const x = (-56 + i * 13.5) * k;
      g.strokeRect(x, -22 * k, 10 * k, 28 * k);
      if (i < Math.round(o.dolu * n)) g.fillStyle(renk, 0.85).fillRect(x + 2 * k, -20 * k, 6 * k, 24 * k);
    }
    g.lineBetween(-56 * k, 14 * k, 78 * k, 14 * k);
  },
  // Manometre: 270° kadran + ibre
  manometre(g, k, renk, o) {
    const cx = 0, cy = -6 * k, r = 30 * k;
    g.lineStyle(2 * k, renk, 1).strokeCircle(cx, cy, r);
    for (let i = 0; i <= 10; i++) {
      const a = Math.PI * 0.75 + (i / 10) * Math.PI * 1.5;
      g.lineBetween(cx + Math.cos(a) * r * 0.75, cy + Math.sin(a) * r * 0.75, cx + Math.cos(a) * r * 0.95, cy + Math.sin(a) * r * 0.95);
    }
    const a = Math.PI * 0.75 + o.dolu * Math.PI * 1.5;
    g.lineStyle(3 * k, renk, 1).lineBetween(cx, cy, cx + Math.cos(a) * r * 0.8, cy + Math.sin(a) * r * 0.8);
    g.fillStyle(renk, 1).fillCircle(cx, cy, 4 * k);
    g.lineStyle(4 * k, renk, 1).lineBetween(cx + r, cy, cx + r + 40 * k, cy);
  },
  // Pil: bolmeli doluluk
  pil(g, k, renk, o) {
    g.lineStyle(2 * k, renk, 1).strokeRoundedRect(-70 * k, -26 * k, 130 * k, 40 * k, 6 * k);
    g.fillStyle(renk, 1).fillRect(60 * k, -14 * k, 8 * k, 16 * k);
    for (let i = 0; i < 5; i++) if (i < Math.round(o.dolu * 5)) g.fillStyle(renk, 0.85).fillRect((-64 + i * 25) * k, -20 * k, 21 * k, 28 * k);
  }
};

// t: { ad, alet, deger, dolu (0–1, ibre/doluluk) }, w: genislik
export function gosterge(sahne, t, w) {
  const k = w / 200;
  const kap = sahne.add.container(0, 0);
  const cerceve = sahne.add.graphics();
  const alet = sahne.add.graphics();
  const baslik = sahne.add.text(-90 * k, -68 * k, t.ad, { fontFamily: MONO, fontSize: `${Math.max(8, Math.round(11 * k))}px`, color: '#A9B6C6', wordWrap: { width: 180 * k }, lineSpacing: 1 });
  const deger = sahne.add.text(-88 * k, 49 * k, t.deger, { fontFamily: MONO, fontSize: `${Math.round(21 * k)}px`, fontStyle: 'bold', color: '#FF6B6B' }).setOrigin(0, 0.5);
  const birim = sahne.add.text(67 * k, 49 * k, '??', { fontFamily: MONO, fontSize: `${Math.round(19 * k)}px`, fontStyle: 'bold', color: '#FF6B6B' }).setOrigin(0.5);
  kap.add([cerceve, alet, baslik, deger, birim]);
  kap.k = k;
  kap.baslik = baslik;
  kap.durum = 'bos';

  const cerceveCiz = () => {
    const d = kap.durum;
    const kenar = { bos: [0x8a96a6, 0.7], secili: [0x5fe3e8, 1], dogru: [0x5fe3e8, 0.9], yanlis: [0xd64545, 1] }[d];
    cerceve.clear();
    cerceve.fillStyle(0x070b12, 0.96).fillRoundedRect(-100 * k, -75 * k, 200 * k, 150 * k, 10 * k);
    cerceve.lineStyle(Math.max(1.5, 2.5 * k), kenar[0], kenar[1]).strokeRoundedRect(-100 * k, -75 * k, 200 * k, 150 * k, 10 * k);
    // Alt okuma seridi ve birim plakasi
    cerceve.fillStyle(0x0d1420, 1).fillRoundedRect(-94 * k, 32 * k, 188 * k, 34 * k, 6 * k);
    const plaka = d === 'dogru' ? 0x5fe3e8 : 0xd64545;
    cerceve.lineStyle(Math.max(1, 2 * k), plaka, 0.9).strokeRoundedRect(40 * k, 35 * k, 54 * k, 28 * k, 5 * k);
    // Vida baslari (gercek panel gorunumu)
    cerceve.fillStyle(0x5d6878, 1);
    for (const [vx, vy] of [[-92, -67], [92, -67], [-92, 24], [92, 24]]) cerceve.fillCircle(vx * k, vy * k, 2.2 * k);
  };

  let faz = Math.random();
  kap.ciz = (zaman = 0) => {
    const canli = kap.durum === 'dogru';
    const renk = canli ? 0x5fe3e8 : 0x7f93a8;
    // Cozulen gosterge "canlanir": ibre hafif titrer, yorunge isareti doner
    const titresim = canli ? Math.sin(zaman / 180) * 0.012 : 0;
    faz = (faz + (canli ? 0.004 : 0.0008)) % 1;
    alet.clear();
    ALET[t.alet](alet, k, renk, { dolu: Math.min(1, (t.dolu ?? 0.6) + titresim), faz });
  };
  kap.durumAyarla = (d, secilen = null) => {
    kap.durum = d;
    cerceveCiz();
    kap.ciz();
    if (d === 'dogru') {
      birim.setText(secilen).setColor('#5FE3E8').setAlpha(1);
      deger.setColor('#5FE3E8');
    } else if (d === 'yanlis') {
      birim.setText(secilen).setColor('#FF8A8A').setAlpha(1);
      deger.setColor('#FF8A8A');
    } else if (secilen === null) {
      birim.setText('??').setColor('#FF6B6B');
      deger.setColor('#FF6B6B');
    }
    return kap;
  };
  // Cozulmemis plakadaki "??" yanip soner (saniyede bir; §10.6 flas siniri icinde)
  kap.guncelle = (zaman) => {
    if (kap.durum === 'bos' || kap.durum === 'secili') birim.setAlpha(Math.floor(zaman / 600) % 2 ? 0.35 : 1);
    if (t.alet === 'saat' || t.alet === 'hizGostergesi' || t.alet === 'manometre' || kap.durum === 'dogru') kap.ciz(zaman);
  };
  kap.durumAyarla('bos');
  return kap;
}
