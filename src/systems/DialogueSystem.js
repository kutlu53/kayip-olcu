import { aktifOyuncu } from './SaveSystem.js';
import { durdur as okumaDurdur, okumaSuresi } from './SesliOkuma.js';

// Metin sablonlari: {ad} oyuncunun takma adi, {kuralN} oyuncunun N. bolumde deftere yazdigi kural.
// ARGE kurali oyuncunun kendi cumlesiyle tekrar eder: ogreterek ogrenme (CLAUDE.md §4)
export function sablonDoldur(metin) {
  const oyuncu = aktifOyuncu();
  return metin
    .replace(/\{ad\}/g, oyuncu ? oyuncu.takmaAd : 'stajyer')
    .replace(/\{kural(\d)\}/g, (_, n) => {
      const kayit = oyuncu && (oyuncu.defter || []).filter((k) => k.bolum === Number(n) && k.tur === 'kural').pop();
      return kayit ? kayit.metin : '…';
    });
}

// Sirali replikler: [{ kim: 'ARGE' | 'Elif' | 'Kerem', metin, bekle, goster }]. Yeni bir dizi oncekini iptal eder.
// Her konusan kendi cinsiyetinde sesle okunur (SesliOkuma.js PROFILLER)
export class Diyalog {
  constructor(sahne, panel) {
    this.sahne = sahne;
    this.panel = panel;
    this.zamanlayicilar = [];
  }

  // Dogrudan konusma, siradaki (oynat ile kurulmus) replikleri iptal eder: oyuncuya verilen yanit ezilmesin
  // Kerem: goster false ise yalnizca sesi duyulur (sozu bolum ekraninda zaten yaziyor), yoksa telsizde yazar
  soyle(kim, metin, siradan = false, { goster = true } = {}) {
    if (!siradan) {
      this.durdur();
      okumaDurdur();
    }
    const m = sablonDoldur(metin);
    if (kim === 'ARGE') this.panel.argeSoyle(m);
    else if (kim === 'Kerem') this.panel.keremSoyle(m, { goster });
    else this.panel.elifSoyle(m);
  }

  // Sesli okuma aciksa sonraki replik oncekinin okunmasi bitmeden gelmez (yazi sesin onune gecmesin)
  oynat(replikler = []) {
    this.durdur();
    let t = 0;
    for (const r of replikler) {
      const sure = t;
      this.zamanlayicilar.push(this.sahne.time.delayedCall(sure, () => this.soyle(r.kim, r.metin, true, r)));
      const yazma = r.bekle !== undefined ? r.bekle : 900 + r.metin.length * 30;
      const okuma = okumaSuresi(r.kim, sablonDoldur(r.metin));
      t += Math.max(yazma, okuma ? okuma + 400 : 0);
    }
    return t;
  }

  // Gecikmeli replik: ayni konusanin onceki cumlesi okunup bitince gelir; adim degisince (durdur) iptal edilir.
  // Dondurdugu sure (ms) replik gelene kadar gecen zamandir
  sonra(ms, kim, metin) {
    const mesgul = ({ ARGE: this.panel.argeMesgul, Kerem: this.panel.keremMesgul }[kim] ?? this.panel.elifMesgul) || 0;
    ms = Math.max(ms, mesgul - this.sahne.time.now);
    const z = this.sahne.time.delayedCall(ms, () => {
      this.zamanlayicilar = this.zamanlayicilar.filter((x) => x !== z);
      this.soyle(kim, metin, true);
    });
    this.zamanlayicilar.push(z);
    return ms;
  }

  // Siradaki (henuz soylenmemis) replik var mi: anlatici yonergeyi bunlar bitince okur
  bekleyenVar() {
    return this.zamanlayicilar.some((z) => !z.hasDispatched);
  }

  durdur() {
    for (const z of this.zamanlayicilar) z.remove(false);
    this.zamanlayicilar = [];
  }
}
