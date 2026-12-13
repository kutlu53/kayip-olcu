import { oku, okumaSuruyor, sozcukHaritasi, vurguSonu, HARF_HIZI } from '../systems/SesliOkuma.js';
import { zemin as zeminRengi } from '../config/colors.js';

// Karaoke okuma (uygulama geri bildirimi, Aralik 2026): anlatici yonergeyi ve sorulari okur, okunan kisim sariya doner.
// Vurgu, ayni bicemle cizilen sari bir kopya yazidir: Phaser'in sozcuk kaydirmasi acgozlu oldugu icin metnin basindan
// bir sozcuk sinirina kadar olan kismi, tam metindeki yerlerine birebir oturur.
export const VURGU_RENGI = '#FFD23F';

function vurguYazisi(sahne, yazi) {
  const s = yazi.style;
  const v = sahne.add.text(0, 0, '', {
    fontFamily: s.fontFamily,
    fontSize: s.fontSize,
    fontStyle: s.fontStyle,
    color: VURGU_RENGI,
    align: s.align,
    wordWrap: s.wordWrapWidth ? { width: s.wordWrapWidth, useAdvancedWrap: s.wordWrapUseAdvanced } : null
  });
  v.setLineSpacing(yazi.lineSpacing).setPadding(yazi.padding).setScale(yazi.scaleX, yazi.scaleY).setScrollFactor(yazi.scrollFactorX, yazi.scrollFactorY);
  // Sol ust kose: koken farkli olsa da (or. secenek kartlarinda dikey orta) satirlar ust ustte gelir
  v.setPosition(yazi.x - yazi.originX * yazi.displayWidth, yazi.y - yazi.originY * yazi.displayHeight);
  const kap = yazi.parentContainer;
  if (kap) kap.addAt(v, kap.getIndex(yazi) + 1);
  else v.setDepth(yazi.depth);
  return v;
}

// ogeler: [{ yazi: Phaser.Text, metin?: okunacak metin (varsayilan yazi.text) }]. Sirayla okunur.
// Anlatici karakterlerin onune gecmez: her oge, o an okunan konusma (ARGE, Elif) bitince baslar. Beklerken
// gecerli() false olursa (ogrenci yeni bir soruya gecti) ya da yazi silinirse okuma birakilir.
// Okuma kapaliysa ya da Turkce ses yoksa hicbir sey yapmaz.
export function karaokeOku(sahne, ogeler, { gecerli = () => true } = {}, i = 0) {
  while (i < ogeler.length && !(ogeler[i].yazi && ogeler[i].yazi.active)) i += 1;
  if (i >= ogeler.length || !sahne.sys.isActive() || !gecerli()) return;
  if (okumaSuruyor()) {
    sahne.time.delayedCall(150, () => karaokeOku(sahne, ogeler, { gecerli }, i));
    return;
  }
  const yazi = ogeler[i].yazi;
  const metin = ogeler[i].metin || yazi.text;
  const harita = sozcukHaritasi(metin);
  let vurgu = null;
  let olay = null;
  let sinirGeldi = false;
  let sonIndeks = -1;
  const goster = (charIndex) => {
    if (!vurgu || !vurgu.active || !yazi.active) return;
    const son = vurguSonu(harita, charIndex);
    if (son !== sonIndeks) {
      sonIndeks = son;
      vurgu.setText(metin.slice(0, son));
    }
  };
  oku('Anlatici', metin, {
    kuyruk: true,
    basladi: (hiz) => {
      if (!yazi.active || !sahne.sys.isActive()) return;
      vurgu = vurguYazisi(sahne, yazi);
      const v = vurgu;
      yazi.once('destroy', () => v.destroy());
      goster(0);
      // Sozcuk siniri olayi gondermeyen seslerde vurgu tahmini okuma hiziyla ilerler
      const bas = sahne.time.now;
      olay = sahne.time.addEvent({ delay: 80, loop: true, callback: () => !sinirGeldi && goster(((sahne.time.now - bas) / 1000) * HARF_HIZI * hiz) });
    },
    kelime: (charIndex) => {
      sinirGeldi = true;
      goster(charIndex);
    },
    bitti: (kesildi) => {
      if (olay) olay.remove(false);
      if (vurgu && vurgu.active) {
        const v = vurgu;
        if (!kesildi) v.setText(metin);
        sahne.tweens.add({ targets: v, alpha: 0, duration: 500, delay: kesildi ? 0 : 400, onComplete: () => v.destroy() });
      }
      if (!kesildi) karaokeOku(sahne, ogeler, { gecerli }, i + 1);
    }
  });
}

// Yonergeyi ve soruyu yeniden okutan hoparlor dugmesi (48 px dokunma alani)
export function okuDugmesi(sahne, x, y, fn) {
  const kap = sahne.add.container(x, y);
  const g = sahne.add.graphics();
  const ciz = (vurgu) => {
    g.clear();
    g.fillStyle(zeminRengi('kart'), 0.9).fillCircle(0, 0, 20);
    g.lineStyle(2, 0x5fe3e8, vurgu ? 1 : 0.6).strokeCircle(0, 0, 20);
    // Hoparlor: govde + koni + iki ses dalgasi
    g.fillStyle(vurgu ? 0xffd23f : 0xd8f6ff, 1);
    g.fillRect(-11, -4, 6, 8);
    g.fillPoints([{ x: -5, y: -4 }, { x: 1, y: -9 }, { x: 1, y: 9 }, { x: -5, y: 4 }], true);
    g.lineStyle(2, vurgu ? 0xffd23f : 0xd8f6ff, 1);
    g.beginPath().arc(3, 0, 6, -0.9, 0.9).strokePath();
    g.beginPath().arc(3, 0, 11, -0.9, 0.9).strokePath();
  };
  ciz(false);
  kap.add(g);
  kap.setSize(48, 48).setInteractive({ useHandCursor: true });
  kap.on('pointerover', () => ciz(true));
  kap.on('pointerout', () => ciz(false));
  kap.on('pointerup', () => fn());
  return kap;
}
