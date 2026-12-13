import { dokuCiz, yumusakDaire } from './Tuval.js';
import { rastgele } from './Rastgele.js';

// Canli gorunumde ekranin renkli zemini: renk gecisi + yumusak bulutsular + kenar golgesi.
// Her ekranin kendi rengi var (CLAUDE.md §10.4 baskin renklerinin canli hali). Ayrilmis renk kurali (§10.5):
// turuncu, doygun mavi ve yesil kullanilmaz; renkler mor, eflatun, pembe, camgobegi ve kizil arasindadir.
const TEMALAR = {
  menu: { ust: '#26306e', alt: '#3b1f63', bulut: ['123,82,214', '64,170,196', '196,74,160'] },
  harita: { ust: '#1f2f6b', alt: '#33215e', bulut: ['86,120,214', '64,170,196', '150,90,210'] },
  // 1 kontrol odasi: civit-mor
  bolum1: { ust: '#262a6e', alt: '#3f2470', bulut: ['130,100,235', '96,104,214', '170,90,210'] },
  // 2 navigasyon koprusu: petrol mavisi
  bolum2: { ust: '#0f4a5c', alt: '#183a66', bulut: ['50,180,190', '40,140,170', '80,160,190'] },
  // 3 dis govde, gunes: gumus-lila ve pembe
  bolum3: { ust: '#3a2a5e', alt: '#5a2350', bulut: ['220,110,170', '180,150,220', '240,170,200'] },
  // 4 kenetlenme portu: celik
  bolum4: { ust: '#2a3a5e', alt: '#3a2f5e', bulut: ['120,140,190', '160,130,210', '90,170,200'] },
  // 5 reaktor: mor-eflatun
  bolum5: { ust: '#3a1f72', alt: '#5e1f66', bulut: ['150,110,245', '210,80,190', '120,70,210'] },
  // 6 donen halka: sicak gul
  bolum6: { ust: '#5a2448', alt: '#3a2258', bulut: ['230,120,150', '240,170,180', '190,100,170'] },
  // 7 final: kizil
  bolum7: { ust: '#5e1a30', alt: '#341c56', bulut: ['230,70,100', '200,80,150', '250,120,130'] }
};

export function canliZeminDokusu(sahne, tema = 'harita') {
  const t = TEMALAR[tema] || TEMALAR.harita;
  return dokuCiz(sahne, `canliZemin_${tema}`, 1280, 720, (ctx, W, H) => {
    const g = ctx.createLinearGradient(0, 0, W * 0.3, H);
    g.addColorStop(0, t.ust);
    g.addColorStop(1, t.alt);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    // Bulutsular: tohumlu rastgele, her acilista ayni goruntu
    const r = rastgele(tema.length * 97 + tema.charCodeAt(tema.length - 1));
    for (let i = 0; i < 14; i++) {
      const renk = t.bulut[i % t.bulut.length];
      yumusakDaire(ctx, r() * W, r() * H, 160 + r() * 320, renk, 0.16 + r() * 0.14);
    }
    // Ince isik serpintisi
    for (let i = 0; i < 260; i++) {
      ctx.globalAlpha = 0.25 + r() * 0.5;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(r() * W, r() * H, 0.5 + r() * 1.1, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    // Kenar golgesi: yazilar ortada okunur kalsin
    const v = ctx.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, W * 0.75);
    v.addColorStop(0, 'rgba(5,7,20,0)');
    v.addColorStop(1, 'rgba(5,7,20,0.55)');
    ctx.fillStyle = v;
    ctx.fillRect(0, 0, W, H);
  });
}
