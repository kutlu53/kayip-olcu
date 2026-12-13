import { ayarlar } from '../config/settings.js';
import { guc } from './SaveSystem.js';
import { muzikKis } from './Ses.js';

// Sesli okuma: tarayicinin konusma motoru (Web Speech API). Kayit ya da dosya gerekmez.
// Sesler cihaza baglidir: Edge cevrim ici "Natural" sesler (Emel kadin, Ahmet erkek), Windows'ta cevrim disi Tolga,
// Android'de Google Turkce sesleri. Turkce ses yoksa ya da ayar kapaliysa altyazi tek basina kalir.

const destek = () => typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined';
const cevrimici = () => typeof navigator === 'undefined' || navigator.onLine !== false;

// ---------------- Metni konusmaya hazirlama (saf fonksiyon, tests/SesliOkuma.test.js) ----------------
const UST = { '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9' };
// Uzun olan once: "kg·m/s²" "m/s"den once eslesmeli
const BILESIK = [
  ['kg·m²/s²', 'kilogram çarpı metre kare bölü saniye kare'],
  ['kg·m/s²', 'kilogram çarpı metre bölü saniye kare'],
  ['N·m', 'newton çarpı metre'],
  ['km/h', 'kilometre bölü saat'],
  ['km/s', 'kilometre bölü saniye'],
  ['m/s²', 'metre bölü saniye kare'],
  ['m/s', 'metre bölü saniye'],
  ['N/m²', 'newton bölü metre kare'],
  ['J/s', 'jul bölü saniye'],
  ['kg/m³', 'kilogram bölü metreküp']
];
// Tek basina belirsiz birimler yalnizca bir sayidan sonra cevrilir ("5 N" -> "5 newton", ama "A oku" degismez)
const SAYIDAN_SONRA = { kN: 'kilonewton', km: 'kilometre', kg: 'kilogram', 'm²': 'metrekare', 'm³': 'metreküp', Pa: 'paskal', mol: 'mol', cd: 'kandela', dk: 'dakika', m: 'metre', s: 'saniye', N: 'newton', J: 'jul', W: 'vat', K: 'kelvin', A: 'amper' };
const kacir = (s) => s.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');

// Unlu uyumu: ekin unlulerini sozcugun son unlusune, d/t'yi son sese gore ayarlar ("kilonewton" + "den" -> "dan")
const KALIN = 'aıou';
function ekUydur(sozcuk, ek) {
  const unluler = sozcuk.toLocaleLowerCase('tr').match(/[aeıioöuü]/g);
  if (!unluler) return ek;
  const son = unluler[unluler.length - 1];
  const kalin = KALIN.includes(son);
  const yuvarlak = 'oöuü'.includes(son);
  const dar = kalin ? (yuvarlak ? 'u' : 'ı') : yuvarlak ? 'ü' : 'i';
  const sert = /[fstkçşhp]$/i.test(sozcuk);
  return ek
    .replace(/[ae]/g, kalin ? 'a' : 'e')
    .replace(/[ıiuü]/g, dar)
    .replace(/^[dt]/, (h) => (sert ? 't' : h === 't' ? 'd' : h));
}

export function konusmaMetni(metin) {
  let s = String(metin || '');
  s = s.replace(/\[[^\]]*\]/g, ' '); // [sinyal kesildi] gibi sahne notlari okunmaz
  for (const [b, o] of BILESIK) s = s.replace(new RegExp(kacir(b), 'g'), o);
  // Ust simgeler: 10⁻¹⁵ -> 10 üzeri eksi 15
  s = s.replace(/(\d)\s?([⁻]?)([⁰¹²³⁴⁵⁶⁷⁸⁹]+)/g, (_, d, eksi, us) => `${d} üzeri ${eksi ? 'eksi ' : ''}${[...us].map((c) => UST[c]).join('')}`);
  // Binlik bosluk: "3 600 000" -> "3600000"
  s = s.replace(/(?<=\d) (?=\d{3}(?!\d))/g, '');
  s = s.replace(/%\s?(\d)/g, 'yüzde $1');
  // Formulde carpma: "5 · cos 37°"
  s = s.replace(/(\d)\s*·\s*(?=\d|sin|cos)/g, '$1 çarpı ');
  const birimler = Object.keys(SAYIDAN_SONRA).sort((a, b) => b.length - a.length).map(kacir).join('|');
  // Birimden sonraki ek okunan sozcuge uydurulur: "6 kN'den" -> "6 kilonewtondan", "293 K mı" -> "293 kelvin mi"
  s = s.replace(new RegExp(`(\\d)\\s?(${birimler})(?:'(\\p{L}+)|(?![\\p{L}\\d²³]))(\\s+m[ıiuü](?!\\p{L}))?`, 'gu'), (_, d, b, ek, soru) => {
    const sozcuk = SAYIDAN_SONRA[b];
    return `${d} ${sozcuk}${ek ? ekUydur(sozcuk, ek) : ''}${soru ? ` ${ekUydur(sozcuk + (ek ? ekUydur(sozcuk, ek) : ''), soru.trim())}` : ''}`;
  });
  s = s.replace(/(\d)\s?°C/g, '$1 santigrat derece').replace(/°C/g, 'santigrat derece');
  s = s.replace(/(\d)\s?°/g, '$1 derece');
  s = s
    .replace(/≈/g, ' yaklaşık ')
    .replace(/÷/g, ' bölü ')
    .replace(/×/g, ' çarpı ')
    .replace(/[→←]/g, ', ')
    .replace(/·/g, ', ')
    .replace(/[“”"«»]/g, '');
  return s.replace(/\s+/g, ' ').replace(/\s+([,.!?…])/g, '$1').trim();
}

// ---------------- Sesler ve karakterler ----------------
let sesler = [];
const bozukSesler = new Set();
let dinleniyor = false;

export function sesleriYukle() {
  if (!destek()) return Promise.resolve([]);
  const al = () => (sesler = speechSynthesis.getVoices().filter((v) => /^tr/i.test(v.lang)));
  // Edge cevrim ici sesleri yerel seslerden sonra ikinci bir voiceschanged ile gelir: surekli dinlenir
  if (!dinleniyor) {
    speechSynthesis.addEventListener('voiceschanged', al);
    dinleniyor = true;
  }
  return new Promise((coz) => {
    if (al().length) return coz(sesler);
    const bitti = () => coz(al());
    speechSynthesis.addEventListener('voiceschanged', bitti, { once: true });
    setTimeout(bitti, 3000);
  });
}

// Her karakter kendi cinsiyetinde sesle okunur (karar, 13 Aralik 2026): Elif kadin; Kerem, Dr. Feza ve anlatici erkek;
// ARGE erkek tinili makine sesi. tercih: ses adinda aranan sozcukler (sirayla). perde: o cinsiyetten bir seste perde.
// Cihazda o cinsiyetten ses yoksa karsi cinsiyetten ses perdeyle yaklastirilir (PERDE_CEVIR).
// Okuma hizi butun karakterlerde ve butun bolumlerde aynidir (ayarlar.okumaHizi); karakterler yalnizca ses ve perdeyle
// ayrisir (uygulama geri bildirimi, Aralik 2026: hiz bolum gecislerinde degismesin)
export const PROFILLER = {
  Elif: { cinsiyet: 'kadin', tercih: ['Emel', 'Yelda', 'Filiz', 'Seda'], perde: 1.05 },
  Kerem: { cinsiyet: 'erkek', tercih: ['Ahmet', 'Tolga'], perde: 1.12 },
  Feza: { cinsiyet: 'erkek', tercih: ['Ahmet', 'Tolga'], perde: 0.9 },
  // ARGE: Tolga'nin mekanik tinisi; sistemler acildikca (guc) perdesi dogallasir (CLAUDE.md §4, §10.2)
  ARGE: { cinsiyet: 'erkek', tercih: ['Tolga', 'Ahmet'], perde: 0.75 },
  // Anlatici: yonergeleri, sorulari ve ara sahne basliklarini okuyan erkek ses
  Anlatici: { cinsiyet: 'erkek', tercih: ['Ahmet', 'Tolga'], perde: 1 }
};
// Ses karakterin cinsiyetinden degilse perde carpani: kadin sesi kalinlasir, erkek sesi incelir
export const PERDE_CEVIR = { erkek: 0.62, kadin: 1.4 };

export const OKUMA_HIZLARI = { yavas: 0.85, normal: 1, hizli: 1.15 };
export const okumaHizi = () => OKUMA_HIZLARI[ayarlar.okumaHizi] || 1;

export const ADLAR = { Elif: 'Elif', Kerem: 'Kerem', Feza: 'Dr. Feza', ARGE: 'ARGE', Anlatici: 'Anlatıcı' };

// Web Speech API sesin cinsiyetini bildirmez: bilinen Turkce seslerin adina bakilir (saf fonksiyon, tests/SesliOkuma.test.js).
// Windows: Tolga (erkek, yerel). Edge cevrim ici: Ahmet (erkek), Emel (kadin). macOS / iOS: Yelda (kadin).
// Linux / Pardus eSpeak: varsayilan varyanti erkek ("+f1".."+f5" kadin). Adi bilinmeyen ses (Android ve ChromeOS'ta
// Google sesleri) kadin sayilir: bu cihazlarin varsayilan Turkce sesi kadindir.
const KADIN_ADLARI = ['emel', 'yelda', 'filiz', 'seda', 'female', 'woman', 'kadın'];
const ERKEK_ADLARI = ['tolga', 'ahmet', 'cem', 'erkek'];
export function sesCinsiyeti(ad) {
  const a = String(ad || '').toLocaleLowerCase('tr');
  if (KADIN_ADLARI.some((k) => a.includes(k)) || /\+f\d/.test(a)) return 'kadin';
  if (ERKEK_ADLARI.some((k) => a.includes(k)) || /\bmale\b/.test(a) || /\+m\d/.test(a)) return 'erkek';
  if (/google|tr-tr-x-|türkçe/.test(a)) return 'kadin';
  if (/espeak|turkish|^tr$/.test(a)) return 'erkek';
  return 'kadin';
}

// Konusana ses secimi (saf fonksiyon): once tercih edilen adlar, sonra karakterin cinsiyetinden herhangi bir ses
// (yerel ses once: internet kesilince degismesin), en son karsi cinsiyetten ses (uyumlu: false, perde cevrilir).
export function sesSecListeden(liste, konusan) {
  const p = PROFILLER[konusan];
  if (!p) return { ses: null };
  const kucuk = (s) => s.toLocaleLowerCase('tr');
  for (const t of p.tercih) {
    const v = liste.find((x) => kucuk(x.name).includes(kucuk(t)));
    if (v) return { ses: v, tercihli: true, uyumlu: sesCinsiyeti(v.name) === p.cinsiyet };
  }
  const ayni = liste.filter((v) => sesCinsiyeti(v.name) === p.cinsiyet);
  const v = ayni.find((x) => x.localService) || ayni[0];
  if (v) return { ses: v, tercihli: false, uyumlu: true };
  return { ses: liste.find((x) => x.localService) || liste[0] || null, tercihli: false, uyumlu: false };
}

export function sesSec(konusan) {
  return sesSecListeden(sesler.filter((v) => !bozukSesler.has(v.name) && (v.localService || cevrimici())), konusan);
}

// Karakterin perdesi: ses karakterin cinsiyetinden degilse cevrilir; ARGE bozukken kalinlasir, guc arttikca dogallasir
export function perdeHesapla(konusan, uyumlu, { bozuk = false, gucDegeri = 0 } = {}) {
  const p = PROFILLER[konusan];
  const carpan = uyumlu ? 1 : PERDE_CEVIR[p.cinsiyet];
  let perde = p.perde;
  if (konusan === 'ARGE') perde = bozuk ? 0.55 : perde + gucDegeri * 0.035;
  return Math.min(2, Math.max(0.3, perde * carpan));
}

export const sesAdi = (v) => (v ? `${v.name.replace(/^Microsoft /, '').replace(/ - .*$/, '').replace(/ Online \(Natural\)/, '')}${v.localService ? '' : ' (çevrim içi)'}` : 'yok');

let konusuyor = 0;
const bitti = () => {
  konusuyor = Math.max(0, konusuyor - 1);
  if (!konusuyor) muzikKis(false);
};

// kaynak: 'sahne' (ara sahne altyazisi) | 'bolum' (sag panel, yonerge, soru) | 'deneme' (ayarlar). kuyruk: oncekini kesmeden sona ekle.
const okunurMu = (kaynak) => destek() && (kaynak === 'deneme' || !(ayarlar.sesliOkuma === 'kapali' || (kaynak === 'bolum' && ayarlar.sesliOkuma === 'sahneler')));

// Konusanin sesi, hizi ve perdesi; okunamayacaksa null. Hiz herkes icin aynidir: ara sahnede altyazi
// sureye sigmazsa okuma hizlanmaz, panel uzar (CutsceneScene)
function okumaAyari(konusan, temiz, { bozuk = false } = {}) {
  const p = PROFILLER[konusan];
  if (!p || !temiz) return null;
  if (!sesler.length) sesleriYukle();
  const { ses, uyumlu } = sesSec(konusan);
  if (!ses) return null;
  return { ses, hiz: okumaHizi(), perde: perdeHesapla(konusan, uyumlu, { bozuk, gucDegeri: konusan === 'ARGE' ? guc() : 0 }) };
}

// Turkce konusma motoru hiz 1'de saniyede ~14 harf okur
export const HARF_HIZI = 14;

// Kuyrukta bekleyen okumalarin tahmini bitis ani (performance.now, ms): sirali replikler buna gore bekler
let kuyrukBitisi = 0;
const acikOkumalar = new Set();
const simdi = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
export const kuyrukKalan = () => Math.max(0, kuyrukBitisi - simdi());
// Baslamis ya da kuyrukta bekleyen okuma var mi (tahmin degil, tarayicinin bitti olayina gore)
export const okumaSuruyor = () => acikOkumalar.size > 0;

// Sirali replikler (DialogueSystem) bir sonrakine okuma bitmeden gecmesin: tahmini okuma suresi (ms), okunmayacaksa 0
export function okumaSuresi(konusan, metin, { kaynak = 'bolum' } = {}) {
  if (!okunurMu(kaynak)) return 0;
  const temiz = konusmaMetni(metin);
  const a = okumaAyari(konusan, temiz);
  return a ? Math.round((temiz.length / (HARF_HIZI * a.hiz)) * 1000) : 0;
}

// Geri cagrilar (karaoke vurgusu icin): basladi(hiz), kelime(charIndex: okunan metinde sozcugun basi), bitti(kesildi).
// bitti her durumda bir kez cagrilir: okuma bitti (kesildi = false), durduruldu ya da hic okunamadi (kesildi = true)
export function oku(konusan, metin, { bozuk = false, kuyruk = false, kaynak = 'bolum', basladi = null, kelime = null, bitti: bittiCb = null } = {}) {
  const sonlandi = (kesildi) => bittiCb && bittiCb(kesildi);
  if (!okunurMu(kaynak)) return sonlandi(true);
  const temiz = konusmaMetni(metin);
  const a = okumaAyari(konusan, temiz, { bozuk });
  if (!a) return sonlandi(true);
  const { ses, hiz, perde } = a;
  if (!kuyruk) durdur();
  const sure = (temiz.length / (HARF_HIZI * hiz)) * 1000;
  kuyrukBitisi = Math.max(simdi(), kuyrukBitisi) + sure + 150;
  const u = new SpeechSynthesisUtterance(temiz);
  u.voice = ses;
  u.lang = ses.lang;
  u.rate = hiz;
  u.pitch = perde;
  let basladiMi = false;
  let bittiMi = false;
  // Bazi tarayicilar cancel() sonrasi bekleyen okumalar icin olay gondermez: durdur() acik kalanlari kapatir
  const kapat = (kesildi = true) => {
    if (bittiMi) return;
    bittiMi = true;
    acikOkumalar.delete(kapat);
    sonlandi(kesildi);
  };
  acikOkumalar.add(kapat);
  u.onstart = () => {
    basladiMi = true;
    konusuyor += 1;
    muzikKis(true);
    if (basladi) basladi(hiz);
  };
  if (kelime) u.onboundary = (e) => (!e.name || e.name === 'word') && kelime(e.charIndex);
  u.onend = () => {
    if (basladiMi) bitti();
    kapat(!basladiMi);
  };
  u.onerror = (e) => {
    if (basladiMi) bitti();
    // Cevrim ici ses (ag yok) baslayamadiysa bu oturumda birakilir, yerel sesle yeniden denenir
    if (!basladiMi && !ses.localService && e.error !== 'interrupted' && e.error !== 'canceled') {
      bozukSesler.add(ses.name);
      bittiMi = true;
      acikOkumalar.delete(kapat);
      oku(konusan, metin, { bozuk, kuyruk: true, kaynak, basladi, kelime, bitti: bittiCb });
      return;
    }
    kapat();
  };
  speechSynthesis.speak(u);
}

export function durdur() {
  if (!destek()) return;
  speechSynthesis.cancel();
  konusuyor = 0;
  kuyrukBitisi = 0;
  [...acikOkumalar].forEach((k) => k());
  muzikKis(false);
}

// Ayarlar penceresindeki "Sesleri dene"
export function sesleriDene() {
  durdur();
  [
    ['ARGE', 'Ben ARGE. Sistemler yeniden çevrim içi.'],
    ['Elif', 'Beni duyuyor musun? 72 saatimiz var.'],
    ['Kerem', 'Stajyer! Kapsül saatte 250 km ile gidiyor, beni bulun!'],
    ['Feza', 'Merhaba, ben Dr. Feza, yer kontrolden.'],
    ['Anlatici', 'Her ekranda bir ölçüm var ama birimi kayıp.']
  ].forEach(([k, m]) => oku(k, m, { kuyruk: true, kaynak: 'deneme' }));
}

// ---------------- Karaoke vurgusu icin sozcuk eslemesi (saf fonksiyonlar, tests/SesliOkuma.test.js) ----------------
// Ekrandaki metin ("7660 m/s") ile okunan metin ("7660 metre bölü saniye") farklidir. Her sozcugun okunan metindeki
// baslangici, ekrandaki metnin o sozcuge kadarki kisminin okunusundan bulunur.
export function sozcukHaritasi(metin) {
  const liste = [];
  const re = /\S+/g;
  let m;
  let enAz = 0;
  while ((m = re.exec(metin))) {
    const once = konusmaMetni(metin.slice(0, m.index));
    const konusmaBas = Math.max(enAz, once.length ? once.length + 1 : 0);
    liste.push({ bas: m.index, son: m.index + m[0].length, konusmaBas });
    enAz = konusmaBas;
  }
  return liste;
}

// Okunan metinde charIndex'e gelindiginde ekrandaki metnin kacinci karakterine kadar vurgulanacagi
export function vurguSonu(harita, charIndex) {
  let son = 0;
  for (const s of harita) {
    if (s.konusmaBas > charIndex) break;
    son = s.son;
  }
  return son;
}
