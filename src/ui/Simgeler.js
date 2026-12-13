// Kartlardaki olcu aleti ve nicelik simgeleri (Canli gorunum; uygulama geri bildirimi, Aralik 2026).
// Simge, niceligin hangi aletle olculdugunu hatirlatir (Bolum 1 ipuclariyla ayni dil). Vektor renkleri
// (turuncu, mavi, yesil) kullanilmaz; ok cizilmez (yon kavrami Bolum 2'de kesfedilir).
// g: Phaser.Graphics, (x, y): simgenin merkezi, s: simgenin boyu (px)

const CIZIMLER = {
  // Termometre: hazne + boru + cizgiler
  termometre(g, x, y, s, r) {
    const w = s * 0.2;
    g.strokeRoundedRect(x - w / 2, y - s / 2, w, s * 0.72, w / 2);
    g.fillCircle(x, y + s * 0.32, s * 0.17);
    g.fillRect(x - w * 0.2, y - s * 0.1, w * 0.4, s * 0.4);
    for (let i = 0; i < 3; i++) g.lineBetween(x + w / 2 + 2, y - s * 0.38 + i * s * 0.14, x + w / 2 + s * 0.14, y - s * 0.38 + i * s * 0.14);
  },
  // Esit kollu terazi
  terazi(g, x, y, s) {
    g.lineBetween(x, y - s * 0.42, x, y + s * 0.38);
    g.lineBetween(x - s * 0.24, y + s * 0.42, x + s * 0.24, y + s * 0.42);
    g.lineBetween(x - s * 0.44, y - s * 0.3, x + s * 0.44, y - s * 0.3);
    for (const k of [-1, 1]) {
      const kx = x + k * s * 0.36;
      g.lineBetween(kx, y - s * 0.3, kx - s * 0.12, y + s * 0.05);
      g.lineBetween(kx, y - s * 0.3, kx + s * 0.12, y + s * 0.05);
      g.beginPath().arc(kx, y + s * 0.05, s * 0.13, 0, Math.PI).strokePath();
    }
  },
  // Cetvel: capraz dikdortgen ve centikler
  cetvel(g, x, y, s) {
    const w = s, h = s * 0.32;
    g.strokeRect(x - w / 2, y - h / 2, w, h);
    for (let i = 1; i < 6; i++) {
      const cx = x - w / 2 + (i * w) / 6;
      g.lineBetween(cx, y - h / 2, cx, y - h / 2 + (i % 2 ? h * 0.45 : h * 0.7));
    }
  },
  // Saat: kadran + iki akrep
  saat(g, x, y, s) {
    g.strokeCircle(x, y, s * 0.44);
    g.lineBetween(x, y, x, y - s * 0.3);
    g.lineBetween(x, y, x + s * 0.22, y + s * 0.08);
    g.fillCircle(x, y, s * 0.05);
  },
  // Hiz gostergesi: yarim kadran + ibre
  hizGostergesi(g, x, y, s) {
    g.beginPath().arc(x, y + s * 0.15, s * 0.45, Math.PI, 0).strokePath();
    for (let i = 0; i <= 4; i++) {
      const a = Math.PI + (i * Math.PI) / 4;
      g.lineBetween(x + Math.cos(a) * s * 0.36, y + s * 0.15 + Math.sin(a) * s * 0.36, x + Math.cos(a) * s * 0.45, y + s * 0.15 + Math.sin(a) * s * 0.45);
    }
    g.lineBetween(x, y + s * 0.15, x + s * 0.24, y - s * 0.12);
    g.fillCircle(x, y + s * 0.15, s * 0.06);
  },
  // Itici: meme + puskurme bulutu
  itici(g, x, y, s, r) {
    g.strokeRect(x - s * 0.45, y - s * 0.18, s * 0.34, s * 0.36);
    g.beginPath().moveTo(x - s * 0.11, y - s * 0.12).lineTo(x + s * 0.1, y - s * 0.24).lineTo(x + s * 0.1, y + s * 0.24).lineTo(x - s * 0.11, y + s * 0.12).closePath().strokePath();
    g.fillStyle(r.renk, 0.45);
    g.fillCircle(x + s * 0.24, y, s * 0.1).fillCircle(x + s * 0.38, y - s * 0.08, s * 0.07).fillCircle(x + s * 0.38, y + s * 0.09, s * 0.06);
    g.fillStyle(r.renk, 1);
  },
  // Manometre: tam kadran + ibre + baglanti borusu
  manometre(g, x, y, s) {
    g.strokeCircle(x, y - s * 0.08, s * 0.36);
    g.lineBetween(x, y - s * 0.08, x - s * 0.2, y - s * 0.24);
    g.fillCircle(x, y - s * 0.08, s * 0.05);
    g.fillRect(x - s * 0.06, y + s * 0.28, s * 0.12, s * 0.2);
  },
  // Pil: govde + kutup + dolu cubuklar
  pil(g, x, y, s) {
    g.strokeRoundedRect(x - s * 0.42, y - s * 0.22, s * 0.76, s * 0.44, 3);
    g.fillRect(x + s * 0.34, y - s * 0.1, s * 0.08, s * 0.2);
    for (let i = 0; i < 3; i++) g.fillRect(x - s * 0.34 + i * s * 0.22, y - s * 0.14, s * 0.16, s * 0.28);
  },
  // Simsek: elektrik akimi
  simsek(g, x, y, s) {
    g.fillPoints([
      { x: x + s * 0.08, y: y - s * 0.46 },
      { x: x - s * 0.24, y: y + s * 0.06 },
      { x: x - s * 0.02, y: y + s * 0.06 },
      { x: x - s * 0.1, y: y + s * 0.46 },
      { x: x + s * 0.24, y: y - s * 0.08 },
      { x: x + s * 0.02, y: y - s * 0.08 }
    ], true);
  },
  // Molekul: madde miktari (mol)
  molekul(g, x, y, s) {
    const n = [[0, -0.22], [-0.24, 0.18], [0.24, 0.18]];
    for (const [a, b] of n) g.lineBetween(x, y, x + a * s, y + b * s);
    for (const [a, b] of n) g.fillCircle(x + a * s, y + b * s, s * 0.13);
    g.strokeCircle(x, y, s * 0.1);
  },
  // Ampul: isik siddeti
  ampul(g, x, y, s) {
    g.strokeCircle(x, y - s * 0.1, s * 0.28);
    g.strokeRect(x - s * 0.13, y + s * 0.2, s * 0.26, s * 0.18);
    for (const a of [-2.4, -1.57, -0.74]) g.lineBetween(x + Math.cos(a) * s * 0.36, y - s * 0.1 + Math.sin(a) * s * 0.36, x + Math.cos(a) * s * 0.48, y - s * 0.1 + Math.sin(a) * s * 0.48);
  },
  // Alan: metrekare izgara
  alan(g, x, y, s) {
    const w = s * 0.76;
    g.strokeRect(x - w / 2, y - w / 2, w, w);
    g.lineBetween(x, y - w / 2, x, y + w / 2);
    g.lineBetween(x - w / 2, y, x + w / 2, y);
  }
};

// Nicelik adi -> simge (Bolum 1 sensorleri `nicelik`, SI cekirdegi kartlari `id`)
export const NICELIK_SIMGESI = {
  sıcaklık: 'termometre', sicaklik: 'termometre',
  kütle: 'terazi', kutle: 'terazi',
  uzunluk: 'cetvel',
  zaman: 'saat',
  sürat: 'hizGostergesi', surat: 'hizGostergesi',
  kuvvet: 'itici',
  basınç: 'manometre', basinc: 'manometre',
  enerji: 'pil',
  akim: 'simsek',
  madde: 'molekul',
  isik: 'ampul',
  alan: 'alan'
};

export function simgeCiz(g, ad, x, y, s, renk = 0xd8f6ff, alfa = 1) {
  const f = CIZIMLER[ad];
  if (!f) return g;
  g.lineStyle(Math.max(1.5, s / 16), renk, alfa);
  g.fillStyle(renk, alfa);
  f(g, x, y, s, { renk, alfa });
  return g;
}
