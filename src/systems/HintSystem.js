import { olayKaydet } from './Telemetry.js';
import { durdur as okumaDurdur } from './SesliOkuma.js';

// Komutan Elif'in 3 kademeli ipucu (CLAUDE.md §5):
// (1) yonlendirici soru -> (2) benzer bir ornek -> (3) cozumun ilk adimi.
// Ipucu kullanimi ogretmene raporlanir ama puan dusurmez. Iki ardisik hatadan sonra Elif ilk ipucunu kendisi onerir.
export class IpucuSistemi {
  constructor(panel, { bolum, cikti }) {
    this.panel = panel;
    this.bolum = bolum;
    this.cikti = cikti;
    this.adimAyarla(null, []);
  }

  adimAyarla(adim, ipuclari) {
    this.surum = (this.surum || 0) + 1;
    this.adim = adim;
    this.ipuclari = ipuclari || [];
    this.baglam = null;
    this.baglamAnahtari = null;
    this.kademe = 0;
    this.ardisikHata = 0;
    this.panel.ipucuAyarla(this.ipuclari.length ? () => this.ver() : null);
  }

  // Baglama gore ipucu (uygulama geri bildirimi, Aralik 2026): fn o an ogrencinin ugrastigi oge icin
  // { anahtar, ipuclari } dondurur (or. secili sensor, gecerli deney). Oge degisince kademe yeniden 1'den baslar.
  // fn null ya da bos liste dondururse adimin genel ipuclari verilir.
  baglamAyarla(fn) {
    this.baglam = fn;
  }

  ver() {
    const b = this.baglam ? this.baglam() : null;
    const ozel = b && b.ipuclari && b.ipuclari.length;
    const liste = ozel ? b.ipuclari : this.ipuclari;
    if (!liste.length) return;
    const anahtar = ozel ? b.anahtar : null;
    if (anahtar !== this.baglamAnahtari) {
      this.baglamAnahtari = anahtar;
      this.kademe = 0;
    }
    this.kademe = Math.min(this.kademe + 1, liste.length);
    okumaDurdur();
    this.panel.elifSoyle(liste[this.kademe - 1]);
    olayKaydet('ipucu', { bolum: this.bolum, cikti: this.cikti, ipucuKademesi: this.kademe, ayrinti: anahtar ? `${this.adim}: ${anahtar}` : this.adim });
  }

  // Oneri, bolumun bu cevaba verdigi tepkiden (ARGE/Elif) sonra gelir; yoksa tepki onu hemen ezer ve okunmaz
  hata() {
    this.ardisikHata += 1;
    // Kademe, baska bir oge icin alinmis ipucundan geliyorsa bu oge icin yine ipucu alinmamis sayilir
    const ipucuYok = () => {
      const b = this.baglam ? this.baglam() : null;
      return this.kademe === 0 || !!(b && b.ipuclari && b.ipuclari.length && b.anahtar !== this.baglamAnahtari);
    };
    if (this.ardisikHata === 2 && ipucuYok() && this.ipuclari.length) {
      const surum = this.surum;
      const sahne = this.panel.scene;
      // Konusmalar susunca soyler; bu arada yeni bir cumle baslamissa yeniden bekler
      const dene = () => {
        // Arada dogru cevap verildiyse (ardisikHata sifirlanir) ya da ipucu istendiyse oneri gereksiz
        if (this.surum !== surum || !ipucuYok() || this.ardisikHata < 2) return;
        const bekle = Math.max((this.panel.elifMesgul || 0) - sahne.time.now, (this.panel.argeMesgul || 0) - sahne.time.now);
        if (bekle > 50) return sahne.time.delayedCall(bekle, dene);
        // Ogrencinin ugrastigi ogeye ozel ipucu varsa ilk kademe dogrudan verilir (yalnizca oneri ogrenciyi yonlendirmiyordu)
        const b = this.baglam ? this.baglam() : null;
        if (b && b.ipuclari && b.ipuclari.length) {
          this.baglamAnahtari = b.anahtar;
          this.kademe = 1;
          this.panel.elifSoyle(`Zorlanıyor musun? İlk ipucum: ${b.ipuclari[0]} Daha fazlası için "İpucu iste" düğmesine dokun.`);
          olayKaydet('ipucu', { bolum: this.bolum, cikti: this.cikti, ipucuKademesi: 1, ayrinti: `${this.adim}: ${b.anahtar} (kendiliğinden)` });
        } else this.panel.elifSoyle('Zorlanıyor musun? İstersen sana bir ipucu vereyim: "İpucu iste" düğmesine dokun.');
      };
      sahne.time.delayedCall(0, dene);
    }
  }

  dogru() {
    this.ardisikHata = 0;
  }
}
