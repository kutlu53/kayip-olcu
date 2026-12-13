import { describe, it, expect } from 'vitest';
import { TEMALAR, DIZILER, dereceYarimTon, akorSesi, desenCoz, temaDenetle } from '../src/systems/Muzik.js';

describe('Müzik temaları', () => {
  it('derece ve akor sesleri doğru yarım tona düşer', () => {
    const M = DIZILER.major;
    expect(dereceYarimTon(M, 1)).toBe(0);
    expect(dereceYarimTon(M, 5)).toBe(7);
    expect(dereceYarimTon(M, 8)).toBe(12);
    expect(dereceYarimTon(M, 0)).toBe(-1); // bir oktav aşağıdaki 7. derece
    // Re majörde V akoru (La): La, Do#, Mi
    expect([akorSesi(M, 5, '1'), akorSesi(M, 5, '3'), akorSesi(M, 5, '5')]).toEqual([7, 11, 14]);
    // La minörde VI akoru (Fa): Fa, La, Do
    expect([akorSesi(DIZILER.minor, 6, '1'), akorSesi(DIZILER.minor, 6, '3'), akorSesi(DIZILER.minor, 6, '5')]).toEqual([8, 12, 15]);
  });

  it('desen uzatmaları okunur', () => {
    expect(desenCoz('1--.5...8-------')).toEqual([
      { adim: 0, karakter: '1', uzunluk: 3 },
      { adim: 4, karakter: '5', uzunluk: 1 },
      { adim: 8, karakter: '8', uzunluk: 8 }
    ]);
  });

  it('her ekranın kendi teması var ve hepsi geçerli', () => {
    for (const ad of ['menu', 'harita', 'bolum1', 'bolum2', 'bolum3', 'bolum4', 'bolum5', 'bolum6', 'bolum7']) {
      expect(TEMALAR[ad], ad).toBeTruthy();
      expect(temaDenetle(TEMALAR[ad]), ad).toEqual([]);
    }
    // Bölüm temaları birbirinden ayrışır: aynı tempo + ton + dizi ikinci kez yok
    const imzalar = Object.entries(TEMALAR).filter(([k]) => !k.startsWith('_')).map(([, t]) => `${t.bpm}/${t.kok}/${t.dizi}`);
    expect(new Set(imzalar).size).toBe(imzalar.length);
  });
});
