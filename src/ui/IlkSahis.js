import Phaser from 'phaser';
import { ayarlar } from '../config/settings.js';
import { MONO, aralikli } from './tipografi.js';
import { efekt } from '../systems/Ses.js';

// Birinci sahis "derinlikli 2D" gorunum (uygulama geri bildirimi madde 7, secenek A; CLAUDE.md §7 Bolum 1).
// Ogrenci kaskinin vizorunden bakar. Katmanlar farkli hizda kayar (parallax): uzak duvar yavas, on plan hizli.
// Bir noktaya "suzulurken" yakin katmanlar daha cok buyur; boylece duz cizimler derinlik kazanir.
// Mikro yercekiminde yurunmez: tutunma rayindan cekerek suzulunur (adim sallantisi yok, yumusak hizlanma).
//
// alan: { x, y, genislik, yukseklik } ekrandaki pencere; dunyaGenislik: orta katmanin genisligi (> genislik ise
// ◀ ▶, surukleme ve ok tuslariyla bakilir); etiket: vizordeki konum yazisi.
export function ilkSahis(sahne, { x, y, genislik, yukseklik, dunyaGenislik = genislik, baslangic = 0.5, etiket = '' }) {
  const VX = x, VY = y, VW = genislik, VH = yukseklik;
  const enFazla = Math.max(0, dunyaGenislik - VW);
  const nesneler = [];
  const ekle = (n) => (nesneler.push(n), n);
  const kam = { bakis: enFazla * baslangic, z: 1, fx: VX + VW / 2, fy: VY + VH / 2 };
  const katmanlar = [];
  let kilitli = false;
  let isaretlerFn = null;

  const maskeG = sahne.make.graphics({}, false);
  maskeG.fillStyle(0xffffff).fillRect(VX, VY, VW, VH);
  const maske = maskeG.createGeometryMask();
  nesneler.push(maskeG);

  const icerde = (px, py) => px >= VX && px <= VX + VW && py >= VY && py <= VY + VH;

  const uygula = () => {
    for (const k of katmanlar) {
      const zl = 1 + (kam.z - 1) * k.zf;
      k.kap.setScale(zl);
      k.kap.x = kam.fx + (VX - kam.bakis * k.f - kam.fx) * zl;
      k.kap.y = kam.fy + (VY - kam.fy) * zl;
    }
    haritaCiz();
  };

  // f: kayma orani (uzak < 1 < yakin), zf: suzulurken buyume orani
  const katman = (f = 1, zf = 1) => {
    const kap = ekle(sahne.add.container(0, 0));
    kap.setMask(maske);
    katmanlar.push({ kap, f, zf });
    uygula();
    return kap;
  };

  // Yalnizca pencerenin icinde gorunen nesneye dokunulur (maske dokunmayi kesmez; disarida kalan
  // gostergeler sag paneldeki dugmelerin onune gecmesin)
  const dokunulur = (nesne, w, h) => {
    const alan = new Phaser.Geom.Rectangle(-w / 2, -h / 2, w, h);
    const nokta = new Phaser.Math.Vector2();
    nesne.setInteractive({
      hitArea: alan,
      hitAreaCallback: (a, lx, ly, go) => {
        if (!Phaser.Geom.Rectangle.Contains(a, lx, ly)) return false;
        go.getWorldTransformMatrix().transformPoint(lx, ly, nokta);
        return icerde(nokta.x, nokta.y);
      },
      useHandCursor: true
    });
    return nesne;
  };

  // Surukleyerek bakma; suruklenen dokunus bir nesneye "tiklama" sayilmaz
  let surukle = null;
  let surukledi = false;
  const asagi = (p) => {
    surukledi = false;
    surukle = icerde(p.x, p.y) && enFazla > 0 && !kilitli ? { x: p.x, bakis: kam.bakis } : null;
  };
  const hareket = (p) => {
    if (!surukle || !p.isDown) return;
    const dx = p.x - surukle.x;
    if (Math.abs(dx) > 10) surukledi = true;
    if (surukledi) {
      kam.bakis = Phaser.Math.Clamp(surukle.bakis - dx, 0, enFazla);
      uygula();
    }
  };
  const yukari = () => (surukle = null);
  sahne.input.on('pointerdown', asagi);
  sahne.input.on('pointermove', hareket);
  sahne.input.on('pointerup', yukari);

  let tween = null;
  const kay = (dx) => {
    if (kilitli || enFazla === 0) return;
    const hedef = Phaser.Math.Clamp(kam.bakis + dx, 0, enFazla);
    if (tween) tween.stop();
    tween = sahne.tweens.add({ targets: kam, bakis: hedef, duration: ayarlar.hareketiAzalt ? 1 : 520, ease: 'Sine.easeInOut', onUpdate: uygula });
  };
  const tus = (e) => {
    if (e.key === 'ArrowLeft') kay(-300);
    if (e.key === 'ArrowRight') kay(300);
  };
  sahne.input.keyboard?.on('keydown', tus);

  // Vizor: ince cerceve, kose isaretleri, konum yazisi (kask camindan bakiliyor)
  // Vizor, oklar ve serit katmanlarin ustunde kalir (katmanlar sonradan eklenir)
  const UST = 40;
  const vizor = ekle(sahne.add.graphics().setDepth(UST));
  vizor.lineStyle(2, 0x5fe3e8, 0.35).strokeRoundedRect(VX, VY, VW, VH, 14);
  vizor.lineStyle(3, 0x9fe9ec, 0.8);
  const K = 26;
  for (const [cx, cy, sx, sy] of [[VX, VY, 1, 1], [VX + VW, VY, -1, 1], [VX, VY + VH, 1, -1], [VX + VW, VY + VH, -1, -1]]) {
    vizor.beginPath();
    vizor.moveTo(cx + sx * 8, cy + sy * (8 + K));
    vizor.lineTo(cx + sx * 8, cy + sy * 8);
    vizor.lineTo(cx + sx * (8 + K), cy + sy * 8);
    vizor.strokePath();
  }
  const vizorYazi = ekle(sahne.add.text(VX + 20, VY + 14, etiket ? aralikli(`VİZÖR · ${etiket}`) : '', { fontFamily: MONO, fontSize: '11px', color: '#9FE9EC' }).setAlpha(0.85).setDepth(UST));

  // Bakis dugmeleri ve konum seridi (yalnizca etrafa bakilabiliyorsa)
  const okDugme = (ox, yon) => {
    const kap = ekle(sahne.add.container(ox, VY + VH - 44).setDepth(UST));
    const g = sahne.add.graphics();
    g.fillStyle(0x05070d, 0.55).fillCircle(0, 0, 28);
    g.lineStyle(2, 0x9fe9ec, 0.8).strokeCircle(0, 0, 28);
    g.fillStyle(0xd8f6ff, 0.95).fillTriangle(yon * 10, 0, -yon * 6, -11, -yon * 6, 11);
    kap.add(g);
    kap.setSize(60, 60).setInteractive({ useHandCursor: true });
    kap.on('pointerup', () => {
      efekt('tik');
      kay(yon * 300);
    });
    return kap;
  };
  const oklar = enFazla > 0 ? [okDugme(VX + 44, -1), okDugme(VX + VW - 44, 1)] : [];
  const harita = ekle(sahne.add.graphics().setDepth(UST));
  const HX = VX + VW / 2 - 160, HY = VY + VH + 16, HW = 320;
  function haritaCiz() {
    harita.clear();
    if (enFazla === 0) return;
    harita.fillStyle(0x05070d, 0.6).fillRoundedRect(HX - 6, HY - 7, HW + 12, 14, 7);
    const oran = VW / dunyaGenislik;
    const pw = HW * oran;
    const px = HX + (HW - pw) * (kam.bakis / enFazla);
    harita.lineStyle(2, 0x9fe9ec, 0.8).strokeRoundedRect(px, HY - 6, pw, 12, 6);
    for (const is of isaretlerFn ? isaretlerFn() : []) {
      const renk = { dogru: 0x5fe3e8, yanlis: 0xd64545 }[is.durum] || 0x8a96a6;
      harita.fillStyle(renk, 1).fillCircle(HX + HW * is.oran, HY, 3.5);
    }
  }

  const gorunum = {
    katman,
    dokunulur,
    uygula,
    // Son dokunus bir surukleme miydi? (suruklenen dokunus nesneyi secmez)
    tiklamaGecerli: () => !surukledi && !kilitli,
    // Bir katmandaki (kayma orani f) noktanin konum seridindeki yeri (0–1)
    seritOrani: (wx, f = 1) => (enFazla === 0 ? 0.5 : Phaser.Math.Clamp((wx - VW / 2) / f / enFazla, 0, 1)),
    isaretler: (fn) => {
      isaretlerFn = fn;
      haritaCiz();
    },
    etiket: (m) => vizorYazi.setText(aralikli(`VİZÖR · ${m}`)),
    // Bir katmandaki (f) noktaya suzul: bakis o noktayi ortalar, sonra o noktaya dogru buyunur
    suzul: (wx, wy, { f = 1, z = 1.7, sure = 950, bitti } = {}) => {
      kilitli = true;
      oklar.forEach((o) => o.setVisible(false));
      vizorYazi.setVisible(false);
      const bakis = Phaser.Math.Clamp((wx - VW / 2) / f, 0, enFazla);
      const fx = VX + wx - bakis * f;
      const fy = VY + wy;
      if (tween) tween.stop();
      if (ayarlar.hareketiAzalt) sure = 1;
      tween = sahne.tweens.add({ targets: kam, bakis, z, fx, fy, duration: sure, ease: 'Sine.easeInOut', onUpdate: uygula, onComplete: () => bitti && bitti() });
    },
    geri: ({ sure = 650, bitti } = {}) => {
      if (tween) tween.stop();
      tween = sahne.tweens.add({
        targets: kam,
        z: 1,
        duration: ayarlar.hareketiAzalt ? 1 : sure,
        ease: 'Sine.easeInOut',
        onUpdate: uygula,
        onComplete: () => {
          kilitli = false;
          oklar.forEach((o) => o.setVisible(true));
          vizorYazi.setVisible(true);
          if (bitti) bitti();
        }
      });
    },
    kilitle: (k) => {
      kilitli = k;
      oklar.forEach((o) => o.setVisible(!k));
    },
    kam,
    alan: { x: VX, y: VY, genislik: VW, yukseklik: VH },
    destroy: () => {
      if (tween) tween.stop();
      sahne.input.off('pointerdown', asagi);
      sahne.input.off('pointermove', hareket);
      sahne.input.off('pointerup', yukari);
      sahne.input.keyboard?.off('keydown', tus);
      maske.destroy();
      for (const n of nesneler) if (n && n.active !== false) n.destroy();
    }
  };
  uygula();
  return gorunum;
}
