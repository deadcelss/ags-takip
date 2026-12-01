// Haftalık planlar. Her hafta bittikten sonra bir sonraki hafta buraya eklenir.
// Görev işaretleri DB.S.wp["<gün>"]["<sıra>"] alanında tutulur (hazırlık listesi için gün = "<hafta id>-hz").
const B1="Blok 1 · 90 dk",B2="Blok 2 · 90 dk",B3="Blok 3 · 90 dk",B4="Blok 4 · 60 dk",B5="Blok 5 · 60 dk",TK="30 dk";

export const WEEKS=[
 {id:"h1",n:"1. Hafta",a:"2026-12-01",b:"2026-12-06",
  lead:"Sınavı tanı, günlük düzeni oturt, her dersten ilk konuları bitir. Günde yaklaşık 7 saat: 30 dk arı tekrar + 5 blok. Videoyu bilgisayarda izle, ders notu PDF'ini tablette açıp üzerine not al, soruyu tablette çöz.",
  goals:[
   ["Fizik","Fizik bilimine giriş ve birimler; madde ve özellikleri",90],
   ["Kimya","Kimya bilimi; atom modelleri; atomun yapısı ve periyodik sisteme giriş",90],
   ["Biyoloji","Canlıların ortak özellikleri; inorganik bileşikler; karbonhidratlar ve yağlar",90],
   ["Eğitim bilimleri","Gelişim psikolojisi: temel kavramlar ve gelişim ilkeleri",45],
   ["Tarih","İslamiyet öncesi Türk devletleri (1. bölüm)",15],
   ["Mevzuat","1739 sayılı Millî Eğitim Temel Kanunu'na giriş",10],
   ["Sözel + sayısal","Her gün 15 paragraf + 15 matematik veya mantık",150]],
  note:"Kitaplar gelmediyse soruları videonun sonundaki testlerden ve çıkmış soru PDF'lerinde o konuya ait sorulardan çöz.",
  prep:{t:"Hazırlık · 30 Kasım",items:[
   ["","Pegem Fen ÖABT soru bankası, Pegem AGS 5'li set ve Dizgi çıkmış soruları sipariş et"],
   ["","ÖSYM'den 2025 ve 2026 Fen ÖABT ile AGS soru kitapçıklarını tablete indir"],
   ["","Samsung Notes'ta ders klasörlerini ve Yanlış Defteri'ni aç"],
   ["","Videolar sekmesine bu haftanın listelerini ekle (VİP Fizik, Sinan İhtiyaroğlu, Betül Biyoloji, İndeks Akademi); VİP Fizik ve İndeks Akademi ders notu PDF'lerini ders klasörlerine koy"]]},
  days:{
   "2026-12-01":{t:"Sınavı tanı + fizik",items:[
    [TK,"Dünkü hazırlık listesinde kalanları bitir"],
    [B1,"2026 Fen ÖABT sorularını süresiz incele: her sorunun yanına dersini ve konusunu yaz, hiç bilmediklerini işaretle. Net önemli değil."],
    [B2,"Fizik — fizik bilimine giriş, birimler ve büyüklükler (VİP Fizik, ders notu yanında açık) + 30 soru"],
    [B3,"2026 AGS kitapçığında eğitim bilimleri ve mevzuat sorularına göz at; ardından İndeks Akademi eğitim bilimleri giriş videosu"],
    [B4,"Biyoloji — canlıların ortak özellikleri (Betül Biyoloji kampının ilk parçası) + 15 soru"],
    [B5,"15 paragraf + 15 temel matematik"]]},
   "2026-12-02":{t:"Kimya + eğitim bilimleri",items:[
    [TK,"Arı tekrar: dünkü fizik ve biyoloji notları"],
    [B1,"Kimya — kimya bilimi, laboratuvar güvenliği, atom modelleri (Sinan İhtiyaroğlu)"],
    [B2,"Kimya 40 soru; yanlışları Yanlış Defteri'ne"],
    [B3,"Eğitim bilimleri — gelişimin temel kavramları: büyüme, olgunlaşma, öğrenme, hazırbulunuşluk, kritik dönem (İndeks Akademi) + 15 soru"],
    [B4,"Fizik ek — birimler ve büyüklükler 20 soru"],
    [B5,"15 paragraf + 15 mantık"]]},
   "2026-12-03":{t:"Biyoloji + eğitim bilimleri",items:[
    [TK,"Arı tekrar: kimya notları"],
    [B1,"Biyoloji — inorganik bileşikler: su, mineraller, asit-baz-tuz (Betül Biyoloji kampı)"],
    [B2,"Biyoloji 40 soru + analiz"],
    [B3,"Eğitim bilimleri — gelişim ilkeleri ve gelişimi etkileyen faktörler (İndeks Akademi) + 15 soru"],
    [B4,"Kimya ek — atom modelleri 20 soru"],
    [B5,"15 paragraf + 15 temel matematik"]]},
   "2026-12-04":{t:"Fizik + tarih",items:[
    [TK,"Arı tekrar: biyoloji notları + Salı'nın fiziği"],
    [B1,"Fizik — madde ve özellikleri: kütle, hacim, özkütle, dayanıklılık, adezyon-kohezyon (VİP Fizik)"],
    [B2,"Fizik 40 soru + analiz"],
    [B3,"Tarih — İslamiyet öncesi Türk devletleri: Asya Hun, Kök Türkler, Uygurlar + 15 soru"],
    [B4,"Biyoloji — organik bileşiklere giriş: karbonhidratlar + 15 soru"],
    [B5,"15 paragraf + 15 mantık"]]},
   "2026-12-05":{t:"Kimya + biyoloji",items:[
    [TK,"Arı tekrar: fizik ve tarih notları"],
    [B1,"Kimya — atomun yapısı ve periyodik sisteme giriş. Periyodik sistem ileride mol konusunun temeli; acele etme."],
    [B2,"Kimya 30 soru + analiz"],
    [B3,"Mevzuat — 1739 sayılı Millî Eğitim Temel Kanunu'na giriş + 10 soru; kalan sürede haftanın eğitim bilimleri notlarını tekrar et"],
    [B4,"Biyoloji — yağlar + 15 soru"],
    [B5,"15 paragraf + 15 temel matematik"]]},
   "2026-12-06":{t:"Haftalık değerlendirme · yaklaşık 2 saat",items:[
    ["45 dk","Yanlış Defteri'ni baştan oku"],
    ["60 dk","Haftanın her konusu için tek sayfalık özet kartı hazırla"],
    ["","Haftanın toplam soru, doğru ve yanlış sayılarını gir; en çok zorlandığın 2 konuyu not et"],
    ["15 dk","2. haftanın konularına bak; gerisi dinlenme"]]}},
  end:"Hafta sonunda soru hedeflerinin çoğuna ulaştıysan tempo doğru. Yarısının altında kaldıysan blokları kısaltırız; program sana uymalı."}
];

// Bir günün plan görevleri (yoksa null)
export function dayPlan(d){for(const w of WEEKS){const x=w.days[d];if(x)return {w,...x}}return null}
// Bugünü içeren hafta; yoksa en yakın gelecek hafta, o da yoksa son hafta
export function currentWeek(today){
 return WEEKS.find(w=>today>=w.a&&today<=w.b)||WEEKS.find(w=>w.a>today)||WEEKS[WEEKS.length-1];
}
