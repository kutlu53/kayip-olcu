import { describe, it, expect } from 'vitest';
import { konusmaMetni } from '../src/systems/SesliOkuma.js';

describe('Sesli okuma metni', () => {
  it('birimler Türkçe okunur', () => {
    expect(konusmaMetni('Newton… kilogram: 1 N = 1 kg·m/s²')).toBe('Newton… kilogram: 1 newton = 1 kilogram çarpı metre bölü saniye kare');
    expect(konusmaMetni('Kapsül saatte 500 km/h ile gidiyor, 30 dk sonra 250 km uzakta.')).toBe('Kapsül saatte 500 kilometre bölü saat ile gidiyor, 30 dakika sonra 250 kilometre uzakta.');
    expect(konusmaMetni('g = 9,8 m/s², sürat 7660 m/s, 293 K, 3 A')).toBe('g = 9,8 metre bölü saniye kare, sürat 7660 metre bölü saniye, 293 kelvin, 3 amper');
    expect(konusmaMetni('6 kN ileri, 2 m²')).toBe('6 kilonewton ileri, 2 metrekare');
  });

  it('tek harf birimler yalnızca sayıdan sonra çevrilir', () => {
    expect(konusmaMetni('A oku ile B oku')).toBe('A oku ile B oku');
    expect(konusmaMetni('3 m + 4 m')).toBe('3 metre + 4 metre');
    expect(konusmaMetni('4 metre')).toBe('4 metre');
  });

  it('üsler, yüzde, açı ve semboller', () => {
    expect(konusmaMetni('≈10⁻¹⁵ m')).toBe('yaklaşık 10 üzeri eksi 15 metre');
    expect(konusmaMetni('%90')).toBe('yüzde 90');
    expect(konusmaMetni('2,8 kN, 45°')).toBe('2,8 kilonewton, 45 derece');
    expect(konusmaMetni('101 300 Pa')).toBe('101300 paskal');
    expect(konusmaMetni('3 600 000 J')).toBe('3600000 jul');
    expect(konusmaMetni('Fx = 5 · cos 37°')).toBe('Fx = 5 çarpı cos 37 derece');
    expect(konusmaMetni('293 K yaklaşık 20 °C.')).toBe('293 kelvin yaklaşık 20 santigrat derece.');
  });

  it('birimden sonraki ekler okunan sözcüğe uyar', () => {
    expect(konusmaMetni("400 km'de")).toBe('400 kilometrede');
    expect(konusmaMetni("6 kN'den fazla")).toBe('6 kilonewtondan fazla');
    expect(konusmaMetni("5 N'lik kuvvet")).toBe('5 newtonluk kuvvet');
    expect(konusmaMetni("400 m'lik")).toBe('400 metrelik');
    expect(konusmaMetni('293 K mı?')).toBe('293 kelvin mi?');
    expect(konusmaMetni("12 s'de")).toBe('12 saniyede');
  });

  it('sahne notları okunmaz', () => {
    expect(konusmaMetni('[sinyal kesildi]')).toBe('');
    expect(konusmaMetni('Stajyer! Sen ve Komutan… [parazit]')).toBe('Stajyer! Sen ve Komutan…');
  });
});

import { sozcukHaritasi, vurguSonu } from '../src/systems/SesliOkuma.js';

describe('Karaoke sözcük eşlemesi', () => {
  it('birimler uzasa da vurgu doğru sözcüğe düşer', () => {
    const metin = 'İstasyonun sürati 7660 m/s ve kütlesi 7200 kg.';
    const okunan = konusmaMetni(metin);
    const h = sozcukHaritasi(metin);
    expect(vurguSonu(h, 0)).toBe('İstasyonun'.length);
    // "ve" sözcüğünün okunan metindeki başı
    const ve = okunan.indexOf(' ve ') + 1;
    expect(metin.slice(0, vurguSonu(h, ve))).toBe('İstasyonun sürati 7660 m/s ve');
    expect(vurguSonu(h, okunan.length)).toBe(metin.length);
  });

  it('vurgu hiç geri gitmez', () => {
    const h = sozcukHaritasi('3 600 000 J enerji, 101 300 Pa basınç');
    for (let i = 1; i < h.length; i++) expect(h[i].konusmaBas).toBeGreaterThanOrEqual(h[i - 1].konusmaBas);
  });
});

import { sesCinsiyeti, sesSecListeden, perdeHesapla, PROFILLER } from '../src/systems/SesliOkuma.js';

// Cihazlarda gorulen Turkce ses listeleri (ad, yerel mi)
const ses = (name, localService = true) => ({ name, lang: 'tr-TR', localService });
const CIHAZLAR = {
  edge: [ses('Microsoft Tolga - Turkish (Turkey)'), ses('Microsoft Ahmet Online (Natural) - Turkish (Turkey)', false), ses('Microsoft Emel Online (Natural) - Turkish (Turkey)', false)],
  windowsChrome: [ses('Microsoft Tolga - Turkish (Turkey)')],
  mac: [ses('Yelda')],
  android: [ses('Türkçe Türkiye')],
  linux: [ses('Turkish')]
};

describe('Ses cinsiyeti', () => {
  it('bilinen sesleri adından tanır', () => {
    expect(sesCinsiyeti('Microsoft Tolga - Turkish (Turkey)')).toBe('erkek');
    expect(sesCinsiyeti('Microsoft Ahmet Online (Natural) - Turkish (Turkey)')).toBe('erkek');
    expect(sesCinsiyeti('Microsoft Emel Online (Natural) - Turkish (Turkey)')).toBe('kadin');
    expect(sesCinsiyeti('Yelda')).toBe('kadin');
    expect(sesCinsiyeti('Yelda (Enhanced)')).toBe('kadin');
    expect(sesCinsiyeti('Turkish female')).toBe('kadin');
    expect(sesCinsiyeti('Turkish male')).toBe('erkek');
    expect(sesCinsiyeti('eSpeak Turkish')).toBe('erkek');
    expect(sesCinsiyeti('Turkish+f2')).toBe('kadin');
  });
  it('adı bilinmeyen Google sesini kadın sayar', () => {
    expect(sesCinsiyeti('Türkçe Türkiye')).toBe('kadin');
    expect(sesCinsiyeti('tr-tr-x-abc-local')).toBe('kadin');
  });
});

describe('Karakterlere ses seçimi', () => {
  it('her karakterin bir cinsiyeti var: Elif kadın, ötekiler erkek', () => {
    expect(PROFILLER.Elif.cinsiyet).toBe('kadin');
    for (const k of ['Kerem', 'Feza', 'ARGE', 'Anlatici']) expect(PROFILLER[k].cinsiyet).toBe('erkek');
  });
  it('Edge: anlatıcı Ahmet, Elif Emel, ARGE Tolga; hepsi kendi cinsiyetinde', () => {
    const l = CIHAZLAR.edge;
    expect(sesSecListeden(l, 'Anlatici').ses.name).toMatch(/Ahmet/);
    expect(sesSecListeden(l, 'Elif').ses.name).toMatch(/Emel/);
    expect(sesSecListeden(l, 'ARGE').ses.name).toMatch(/Tolga/);
    for (const k of Object.keys(PROFILLER)) expect(sesSecListeden(l, k).uyumlu).toBe(true);
  });
  it('Edge çevrim dışı (yalnızca Tolga): erkekler Tolga, Elif perdeyle', () => {
    const l = CIHAZLAR.windowsChrome;
    expect(sesSecListeden(l, 'Anlatici')).toMatchObject({ uyumlu: true });
    expect(sesSecListeden(l, 'Kerem')).toMatchObject({ uyumlu: true });
    expect(sesSecListeden(l, 'Elif')).toMatchObject({ uyumlu: false });
    expect(perdeHesapla('Elif', false)).toBeGreaterThan(1.3);
  });
  it('Mac / Android (yalnızca kadın ses): anlatıcı ve erkek karakterler kalın perdeyle', () => {
    for (const l of [CIHAZLAR.mac, CIHAZLAR.android]) {
      expect(sesSecListeden(l, 'Elif').uyumlu).toBe(true);
      for (const k of ['Anlatici', 'Kerem', 'Feza', 'ARGE']) {
        const s = sesSecListeden(l, k);
        expect(s.ses).toBeTruthy();
        expect(s.uyumlu).toBe(false);
        expect(perdeHesapla(k, s.uyumlu)).toBeLessThan(0.75);
      }
    }
  });
  it('Linux eSpeak (erkek): anlatıcı kendi sesinde', () => {
    expect(sesSecListeden(CIHAZLAR.linux, 'Anlatici').uyumlu).toBe(true);
  });
  it('aynı sesi paylaşan erkekler perdeyle ayrışır; perde tarayıcı sınırında', () => {
    for (const uyumlu of [true, false]) {
      const p = ['Kerem', 'Anlatici', 'Feza', 'ARGE'].map((k) => perdeHesapla(k, uyumlu));
      expect(new Set(p).size).toBe(4);
      for (const x of p) expect(x).toBeGreaterThanOrEqual(0.3);
    }
    expect(perdeHesapla('ARGE', true, { bozuk: true })).toBeLessThan(perdeHesapla('ARGE', true, { gucDegeri: 7 }));
    expect(perdeHesapla('ARGE', true, { gucDegeri: 7 })).toBeLessThanOrEqual(2);
  });
});
