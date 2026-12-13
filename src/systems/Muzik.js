import temalar from '../data/muzik.json';

// Kodla calinan hareketli muzik (uygulama geri bildirimi, Aralik 2026): her ekranin ve bolumun kendi temasi var.
// Temalar src/data/muzik.json'da notalarla yazilir; burada WebAudio ile davul, bas, arpej, ped ve melodi calinir.
// Ses dosyasi yok, cevrim disi calisir.

export const TEMALAR = temalar;

export const DIZILER = {
  major: [0, 2, 4, 5, 7, 9, 11],
  minor: [0, 2, 3, 5, 7, 8, 10],
  dorian: [0, 2, 3, 5, 7, 9, 10],
  miksolidyen: [0, 2, 4, 5, 7, 9, 10],
  lidyen: [0, 2, 4, 6, 7, 9, 11]
};

// ---------------- Nota hesaplari (saf fonksiyonlar, tests/Muzik.test.js) ----------------
// Dizinin derecesi (1 tabanli; 8 bir oktav yukaridaki 1, 0 bir oktav asagidaki 7) -> kokten yarim ton
export function dereceYarimTon(dizi, derece) {
  const d = derece - 1;
  const oktav = Math.floor(d / 7);
  return dizi[((d % 7) + 7) % 7] + 12 * oktav;
}

// Akor sesi: akorun derecesi + desen karakteri (1 kok, 3 ucluk, 5 besli, 8 ust oktav kok)
const AKOR_ARALIGI = { 1: 0, 3: 2, 5: 4, 8: 7 };
export const akorSesi = (dizi, akorDerece, ton) => dereceYarimTon(dizi, akorDerece + AKOR_ARALIGI[ton]);

// 16 adimlik deseni olaylara cevirir: [{ adim, karakter, uzunluk (adim) }]. '-' onceki notayi uzatir
export function desenCoz(desen) {
  const olaylar = [];
  for (let i = 0; i < desen.length; i++) {
    const c = desen[i];
    if (c === '.' || c === '-') continue;
    let u = 1;
    while (desen[i + u] === '-') u += 1;
    olaylar.push({ adim: i, karakter: c, uzunluk: u });
  }
  return olaylar;
}

// Temanin yazim denetimi: hatalarin listesi (bos liste = gecerli)
export function temaDenetle(t) {
  const h = [];
  if (!DIZILER[t.dizi]) h.push(`bilinmeyen dizi: ${t.dizi}`);
  if (!(t.bpm >= 60 && t.bpm <= 180)) h.push(`bpm: ${t.bpm}`);
  if (!Array.isArray(t.akorlar) || !t.akorlar.length) h.push('akorlar yok');
  const desen = (ad, d, gecerli) => {
    if (d === undefined) return;
    if (d.length !== 16) h.push(`${ad}: 16 adim olmali (${d.length})`);
    for (const c of d) if (!gecerli.includes(c)) h.push(`${ad}: gecersiz karakter "${c}"`);
  };
  for (const [ad, d] of Object.entries(t.davul || {})) desen(`davul.${ad}`, d, 'x.');
  desen('bas', t.bas, '1358.-');
  desen('arp', t.arp, '1358.-');
  (t.melodi || []).forEach((d, i) => desen(`melodi[${i}]`, d, '0123456789.-'));
  return h;
}

// Kokun calgiya gore oktavi: bas Do2-Si2, arpej La3-Sol#4, melodi La4-Sol#5 araliginda
const aralikta = (kok, alt) => {
  let m = kok;
  while (m > alt + 11) m -= 12;
  while (m < alt) m += 12;
  return m;
};
export const midiFrekans = (m) => 440 * 2 ** ((m - 69) / 12);

// ---------------- Calgilar ----------------
const DALGA = { testere: 'sawtooth', kare: 'square', ucgen: 'triangle', sinus: 'sine' };
const DUZEY = { kick: 0.55, snare: 0.26, hat: 0.07, acik: 0.06, bas: 0.17, arp: 0.05, melodi: 0.07, ped: 0.022 };

function zarf(g, t, tepe, atak, tut, birak) {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(tepe, t + atak);
  if (tut > 0) g.gain.setValueAtTime(tepe, t + atak + tut);
  g.gain.exponentialRampToValueAtTime(0.0001, t + atak + tut + birak);
  return t + atak + tut + birak + 0.05;
}

export class MuzikCalici {
  // hedef: muzik veri yolu (Ses.js), gurultu: dongulu gurultu kaynagi ureten fonksiyon
  constructor(ctx, hedef, gurultu, temaAdi, guc = 0) {
    this.ctx = ctx;
    this.gurultu = gurultu;
    this.tema = TEMALAR[temaAdi];
    this.guc = guc || 0;
    const t = this.tema;
    this.dizi = DIZILER[t.dizi];
    this.adimSure = 60 / t.bpm / 4;
    this.davul = Object.fromEntries(Object.entries(t.davul || {}).map(([k, d]) => [k, [...d].map((c) => c === 'x')]));
    this.bas = t.bas ? desenCoz(t.bas) : [];
    this.arp = t.arp ? desenCoz(t.arp) : [];
    this.melodi = (t.melodi || []).map(desenCoz);
    this.dongu = Math.max(t.akorlar.length, this.melodi.length || 1);
    this.kokler = { bas: aralikta(t.kok, 36), arp: aralikta(t.kok, 57), melodi: aralikta(t.kok, 69), ped: aralikta(t.kok, 57) - 12 };
    this.kat = ctx.createGain();
    this.kat.gain.setValueAtTime(0.0001, ctx.currentTime);
    this.kat.gain.exponentialRampToValueAtTime(1, ctx.currentTime + 1.5);
    this.kat.connect(hedef);
    this.adim = 0;
    this.sonraki = ctx.currentTime + 0.1;
    this.zamanlayici = setInterval(() => this.ilerle(), 50);
  }

  acik(katman) {
    const k = this.tema.katmanlar;
    return !k || k[katman] === undefined || this.guc >= k[katman];
  }

  duzey(ad) {
    const s = this.tema.seviye;
    return DUZEY[ad] * (s && s[ad] !== undefined ? s[ad] : 1);
  }

  ilerle() {
    const c = this.ctx;
    if (c.state !== 'running') return;
    // Sekme arka plandayken zamanlayici yavaslar: kacirilan adimlar topluca calinmaz, ritim simdiden surer
    if (this.sonraki < c.currentTime - 0.1) this.sonraki = c.currentTime + 0.05;
    while (this.sonraki < c.currentTime + 0.2) {
      const salinim = this.adim % 2 === 1 ? (this.tema.salinim || 0) * this.adimSure : 0;
      this.adimCal(this.adim, this.sonraki + salinim);
      this.adim += 1;
      this.sonraki += this.adimSure;
    }
  }

  adimCal(n, t) {
    const T = this.tema;
    const olcu = Math.floor(n / 16);
    const s = n % 16;
    const akor = T.akorlar[olcu % T.akorlar.length];
    const tur = Math.floor(olcu / this.dongu);
    const d = this.davul;
    if (this.acik('davul')) {
      if (d.kick && d.kick[s]) this.kick(t);
      // Her dorduncu olcunun sonunda kisa bir trampet dolgusu
      const dolgu = olcu % 4 === 3 && s >= 12 && d.snare && (s === 12 || s === 14 || s === 15);
      if ((d.snare && d.snare[s]) || dolgu) this.snare(t, dolgu && !d.snare[s] ? 0.6 : 1);
      if (d.hat && d.hat[s]) this.hat(t, false);
      if (d.acik && d.acik[s]) this.hat(t, true);
    }
    const sure = (u) => u * this.adimSure;
    if (this.acik('bas')) {
      for (const o of this.bas) if (o.adim === s) this.nota(t, this.kokler.bas + akorSesi(this.dizi, akor, o.karakter), sure(o.uzunluk), 'bas', { filtre: 700 });
    }
    if (this.acik('arp')) {
      for (const o of this.arp) if (o.adim === s) this.nota(t, this.kokler.arp + akorSesi(this.dizi, akor, o.karakter), Math.min(sure(o.uzunluk), 0.18), 'arp', { filtre: 2600 });
    }
    if (T.ped && this.acik('ped') && s === 0) this.ped(t, akor, sure(16));
    // Melodi her ucuncu turda susar: dinleyen yorulmasin, oyuncu dusunebilsin
    if (this.melodi.length && this.acik('melodi') && tur % 3 !== 2) {
      const olcuDeseni = this.melodi[olcu % this.melodi.length];
      for (const o of olcuDeseni) if (o.adim === s) this.nota(t, this.kokler.melodi + dereceYarimTon(this.dizi, Number(o.karakter)), sure(o.uzunluk), 'melodi', { filtre: 3200, vibrato: true });
    }
  }

  kick(t) {
    const c = this.ctx;
    const o = c.createOscillator();
    const g = c.createGain();
    o.frequency.setValueAtTime(150, t);
    o.frequency.exponentialRampToValueAtTime(45, t + 0.12);
    o.connect(g).connect(this.kat);
    o.start(t);
    o.stop(zarf(g, t, this.duzey('kick'), 0.003, 0, 0.28));
  }

  snare(t, carpan = 1) {
    const c = this.ctx;
    const k = this.gurultu();
    const f = c.createBiquadFilter();
    const g = c.createGain();
    f.type = 'highpass';
    f.frequency.value = 1200;
    k.connect(f).connect(g).connect(this.kat);
    k.start(t);
    k.stop(zarf(g, t, this.duzey('snare') * carpan, 0.002, 0, 0.16));
    const o = c.createOscillator();
    const og = c.createGain();
    o.type = 'triangle';
    o.frequency.setValueAtTime(190, t);
    o.connect(og).connect(this.kat);
    o.start(t);
    o.stop(zarf(og, t, this.duzey('snare') * 0.5 * carpan, 0.002, 0, 0.08));
  }

  hat(t, acik) {
    const c = this.ctx;
    const k = this.gurultu();
    const f = c.createBiquadFilter();
    const g = c.createGain();
    f.type = 'highpass';
    f.frequency.value = 7000;
    k.connect(f).connect(g).connect(this.kat);
    k.start(t);
    k.stop(zarf(g, t, this.duzey(acik ? 'acik' : 'hat'), 0.002, 0, acik ? 0.22 : 0.04));
  }

  nota(t, midi, sure, ad, { filtre = 2000, vibrato = false } = {}) {
    const c = this.ctx;
    const o = c.createOscillator();
    const f = c.createBiquadFilter();
    const g = c.createGain();
    o.type = DALGA[(this.tema.sesler || {})[ad]] || 'triangle';
    o.frequency.setValueAtTime(midiFrekans(midi), t);
    f.type = 'lowpass';
    f.frequency.value = filtre;
    o.connect(f).connect(g).connect(this.kat);
    let bitis;
    if (vibrato && sure > 0.25) {
      const l = c.createOscillator();
      const lg = c.createGain();
      l.frequency.value = 5.5;
      lg.gain.value = midiFrekans(midi) * 0.006;
      l.connect(lg).connect(o.frequency);
      l.start(t + 0.15);
      bitis = zarf(g, t, this.duzey(ad), 0.01, Math.max(0, sure - 0.1), 0.12);
      l.stop(bitis);
    } else bitis = zarf(g, t, this.duzey(ad), 0.005, Math.max(0, sure * 0.6 - 0.005), Math.max(0.05, sure * 0.4));
    o.start(t);
    o.stop(bitis);
  }

  // Ped: akorun uc sesi, iki hafif akort farkli dalgayla; olcu boyunca yavas giris ve cikis
  ped(t, akor, sure) {
    const c = this.ctx;
    const f = c.createBiquadFilter();
    const g = c.createGain();
    f.type = 'lowpass';
    f.frequency.value = 900;
    f.connect(g).connect(this.kat);
    const bitis = zarf(g, t, 1, 0.3, Math.max(0, sure - 0.6), 0.4);
    for (const ton of ['1', '3', '5']) {
      for (const sapma of [-6, 6]) {
        const o = c.createOscillator();
        const og = c.createGain();
        o.type = DALGA[(this.tema.sesler || {}).ped] || 'sawtooth';
        o.frequency.value = midiFrekans(this.kokler.ped + akorSesi(this.dizi, akor, ton));
        o.detune.value = sapma;
        og.gain.value = this.duzey('ped');
        o.connect(og).connect(f);
        o.start(t);
        o.stop(bitis);
      }
    }
  }

  durdur() {
    clearInterval(this.zamanlayici);
    const t = this.ctx.currentTime;
    this.kat.gain.cancelScheduledValues(t);
    this.kat.gain.setValueAtTime(Math.max(this.kat.gain.value, 0.0001), t);
    this.kat.gain.exponentialRampToValueAtTime(0.0001, t + 1);
    const kat = this.kat;
    setTimeout(() => kat.disconnect(), 1500);
  }
}
