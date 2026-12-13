import { describe, it, expect } from 'vitest';
import b1 from '../src/data/bolum1.json';
import b2 from '../src/data/bolum2.json';
import b3 from '../src/data/bolum3.json';
import b4 from '../src/data/bolum4.json';
import b5 from '../src/data/bolum5.json';
import b6 from '../src/data/bolum6.json';
import b7 from '../src/data/bolum7.json';

// Ogeye gore ipuclari (CLAUDE.md §5): her liste 3 kademe; ipucu kesif bitmeden kavramin adini vermez.

const ucKademe = (liste, ad) => {
  expect(Array.isArray(liste), ad).toBe(true);
  expect(liste.length, ad).toBe(3);
  for (const m of liste) expect(typeof m === 'string' && m.trim().length > 10, ad).toBe(true);
};
const hepsi = (sozluk, ad) => Object.entries(sozluk).forEach(([k, v]) => ucKademe(v, `${ad}.${k}`));
const adYok = (listeler, yasak, ad) => {
  const metin = listeler.flat().join(' ').toLocaleLowerCase('tr');
  for (const y of yasak) expect(metin.includes(y), `${ad}: "${y}"`).toBe(false);
};

describe('Öğeye göre ipuçları', () => {
  it('Bölüm 1: her sensör, birim ve Newton sorusu', () => {
    const k = b1.kesif1;
    for (const s of k.sensorler) ucKademe(k.sensorIpuclari[s.nicelik], s.nicelik);
    ucKademe(k.newtonIpuclari, 'newton');
    for (const b of b1.kesif2.birimler) ucKademe(b1.kesif2.birimIpuclari[b.birim], b.birim);
    // Her gostergenin odada bir yeri ve olcu aleti var
    for (const s of k.sensorler) expect(k.gostergeler[s.nicelik], s.nicelik).toBeTruthy();
    adYok([Object.values(k.sensorIpuclari), Object.values(b1.kesif2.birimIpuclari)], ['temel', 'türetilmiş'], 'Bölüm 1 keşif');
  });

  it('Bölüm 2: her deney ve rota niceliği', () => {
    b2.kesif2.deneyler.forEach((d, i) => ucKademe(d.ipuclari, `deney ${i + 1}`));
    for (const n of b2.gorev.nicelikler) ucKademe(b2.gorev.nicelikIpuclari[n.id || n.ad], n.id || n.ad);
    adYok([b2.kesif1.ipuclari, b2.kesif2.deneyler.map((d) => d.ipuclari)], ['skaler', 'vektörel'], 'Bölüm 2 keşif');
  });

  it('Bölüm 3: her deney ve senaryo', () => {
    b3.kesif.deneyler.forEach((d, i) => ucKademe(d.ipuclari, `deney ${i + 1}`));
    b3.gorev.senaryolar.forEach((s, i) => ucKademe(s.ipuclari, `senaryo ${i + 1}`));
    adYok([b3.kesif.deneyler[0].ipuclari], ['bileşke'], 'Bölüm 3 ilk deney');
  });

  it('Bölüm 4: tahminler, ıska türleri, bileşen ve kenetlenme hataları', () => {
    b4.kesif1.ornekler.filter((o) => o.tahmin).forEach((o, i) => ucKademe(o.ipuclari, `örnek ${i + 1}`));
    ucKademe(b4.kesif2.ipuclariTahmin, 'kesif2 tahmin');
    hepsi(b4.kesif2.iskaIpuclari, 'iska');
    hepsi(b4.gorev.bilesenIpuclari, 'bilesen');
    expect(Object.keys(b4.gorev.iticiIpuclari).sort()).toEqual(['hizli', 'sapmaAlt', 'sapmaUst', 'yavas']);
    hepsi(b4.gorev.iticiIpuclari, 'itici');
    adYok([b4.kesif1.ornekler[0].ipuclari], ['bileşke'], 'Bölüm 4 ilk örnek');
  });

  it('Bölüm 5: her alarm, Kerem, şiddet, her kuvvet ve karşılaştırma', () => {
    for (const o of b5.kesif1.olaylar) ucKademe(b5.kesif1.alarmIpuclari[o.id], o.id);
    ucKademe(b5.kesif1.keremIpuclari, 'kerem');
    ucKademe(b5.kesif2.siddet.ipuclari, 'siddet');
    for (const id of Object.keys(b5.kuvvetler)) ucKademe(b5.gorev.kuvvetIpuclari[id], id);
    hepsi(b5.gorev.karsilastirmaIpuclari, 'karsilastirma');
  });

  it('Bölüm 6: tahminli rotalar, altı tanım, iki senaryo', () => {
    b6.kesif1.rotalar.filter((r) => r.tahmin).forEach((r) => ucKademe(r.ipuclari, `rota ${r.ad}`));
    b6.genelleme.tanimlar.forEach((t) => ucKademe(t.ipuclari, t.terim));
    b6.gorev.senaryolar.forEach((s, i) => ucKademe(s.ipuclari, `senaryo ${i + 1}`));
    adYok([b6.kesif1.rotalar[0].ipuclari], ['alınan yol', 'yer değiştirme'], 'Bölüm 6 Rota A');
  });

  it('Bölüm 7: keşif ve görev parçaları, kontrol kartları, itici hataları', () => {
    b7.kesif.parcalar.forEach((p) => ucKademe(p.ipuclari, p.id));
    b7.gorev.parcalar.forEach((p) => ucKademe(p.ipuclari, p.id));
    b7.final.kontroller.forEach((c, i) => ucKademe(c.ipuclari, `kontrol ${i + 1}`));
    hepsi(b7.final.iticiIpuclari, 'itici');
    adYok([b7.kesif.parcalar.map((p) => p.ipuclari)], ['öteleme', 'dönme ', 'titreşim'], 'Bölüm 7 keşif');
  });
});
