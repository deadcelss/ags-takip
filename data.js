// Sabit veriler: sınav konuları, plan, varsayılan kaynaklar ve konu eşleştirme anahtar kelimeleri.
export const EX=[
 {id:"ags",name:"MEB-AGS",total:80,secs:[
  {id:"soz",n:"Sözel Yetenek",q:15,t:["Sözcükte Anlam","Cümlede Anlam","Anlatımın Oluşması","Paragrafta Anlam","Sözel Mantık"]},
  {id:"say",n:"Sayısal Yetenek",q:15,t:["Temel Matematik: Sayılar ve İşlemler","Temel Matematik: Problemler","Grafik ve Tablo Yorumlama","Mantıksal Muhakeme Problemleri"]},
  {id:"tar",n:"Tarih",q:6,t:["Osmanlı Öncesi Türk Devletleri","Osmanlı Tarihi","Atatürk İlkeleri ve İnkılap Tarihi","Çağdaş Türk ve Dünya Tarihi"]},
  {id:"cog",n:"Türkiye Coğrafyası",q:6,t:["Konum ve Yer Şekilleri","İklim, Bitki Örtüsü, Su Kaynakları","Nüfus ve Yerleşme","Ekonomik Coğrafya (Tarım, Sanayi, Enerji, Ulaşım)"]},
  {id:"egt",n:"Eğitimin Temelleri ve TMES",q:30,t:["Eğitimin Tarihî, Felsefi, Toplumsal, Ekonomik ve Politik Temelleri","Öğretim Yöntem ve Teknikleri","Sınıf Yönetimi","Program Okuryazarlığı","Ölçme ve Değerlendirme","Öğrenme Psikolojisi","Gelişim Psikolojisi","Rehberlik","Eğitim ve Öğretim Teknolojileri","Türk Millî Eğitim Sisteminin Genel Yapısı","Türkiye Yüzyılı Maarif Modeli"]},
  {id:"mev",n:"Mevzuat",q:8,t:["T.C. Anayasası","1739 sayılı Millî Eğitim Temel Kanunu","222 sayılı İlköğretim ve Eğitim Kanunu","7528 sayılı Öğretmenlik Mesleği Kanunu"]}]},
 {id:"oabt",name:"ÖABT Fen Bilimleri",total:50,secs:[
  {id:"fiz",n:"Fizik",q:16,t:["Vektörler ve Kinematik","Newton’un Hareket Yasaları","İş, Enerji ve Güç","Momentum ve Çarpışmalar","Dönme Hareketi, Tork ve Denge","Basit Harmonik Hareket ve Kütle Çekim","Akışkanlar: Basınç ve Kaldırma","Isı, Sıcaklık ve Termodinamik","Elektrostatik","Elektrik Akımı ve Devreler","Manyetizma ve İndüksiyon","Dalgalar ve Ses","Geometrik Optik","Dalga Optiği (Girişim, Kırınım)","Modern Fizik"]},
  {id:"kim",n:"Kimya",q:15,t:["Madde ve Özellikleri","Atom Yapısı ve Periyodik Sistem","Kimyasal Bağlar ve Etkileşimler","Mol Kavramı ve Tepkimeler","Gazlar","Sıvılar, Katılar ve Çözeltiler","Kimyasal Termodinamik","Tepkime Hızı","Kimyasal Denge","Asitler, Bazlar ve pH","Çözünürlük Dengesi","Elektrokimya","Organik Kimya","Çekirdek Kimyası ve Analitik Kimya"]},
  {id:"biy",n:"Biyoloji",q:13,t:["Canlıların Temel Bileşenleri","Hücre ve Organeller","Hücre Zarı ve Madde Geçişi","Hücre Bölünmeleri (Mitoz, Mayoz)","Fotosentez ve Hücresel Solunum","Kalıtım (Mendel Genetiği)","Moleküler Genetik: DNA, RNA, Protein","Canlıların Sınıflandırılması","Bitki Biyolojisi","Sindirim, Dolaşım, Solunum, Boşaltım","Sinir, Endokrin ve Duyu Sistemleri","Destek-Hareket, Üreme ve Gelişme","Ekoloji ve Popülasyon","Evrim"]},
  {id:"yer",n:"Jeoloji (Yer Bilimi)",q:2,t:["Yerin Yapısı ve Levha Tektoniği","Mineraller ve Kayaçlar","Deprem, Volkanizma ve Dış Kuvvetler"]},
  {id:"ast",n:"Astronomi",q:2,t:["Dünya ve Ay Hareketleri, Mevsimler","Güneş Sistemi","Yıldızlar, Galaksiler ve Evren"]},
  {id:"cev",n:"Çevre Bilimi",q:2,t:["Ekosistem ve Madde Döngüleri","Çevre Sorunları","Biyoçeşitlilik ve Sürdürülebilirlik"]}]}];

export const SECS=Object.fromEntries(EX.flatMap(x=>x.secs.map(s=>[s.id,{...s,ex:x.id}])));
export const topicName=id=>{const m=/^([a-z]+)(\d+)$/.exec(id||"");if(!m||!SECS[m[1]])return "";return SECS[m[1]].t[+m[2]]||""};

export const STG=["K","T","T1","T2"], STGN=["Konu çalışıldı","Test çözüldü","1. tekrar","2. tekrar"];
export const WEEK=[
 ["ÖABT Fizik — konu + 20 soru","AGS Eğitim Bilimleri — konu","Sözel Yetenek — 20 soru"],
 ["ÖABT Kimya — konu + 20 soru","AGS Sayısal Yetenek — 20 soru","Eğitim Bilimleri — kısa tekrar"],
 ["ÖABT Biyoloji — konu + 20 soru","AGS Eğitim Bilimleri — konu","Sözel Yetenek — 20 soru"],
 ["ÖABT Fizik — konu + 20 soru","AGS Tarih / Coğrafya — konu","Sayısal Yetenek — 20 soru"],
 ["ÖABT Kimya — konu + 20 soru","AGS Eğitim Bilimleri — konu","Mevzuat — konu"],
 ["ÖABT Biyoloji + Yer bilimi / Astronomi / Çevre","AGS Sözel + Sayısal karma — 40 soru"],
 ["Haftalık tekrar ve yanlış defteri","Mart’tan itibaren: deneme sınavı"]];
export const PH=[
 {n:"Temel kurulum",a:"2026-12-01",b:"2027-02-28",g:"Bütün konuları bir kez bitir; her konunun ardından en az bir test çöz. AGS'de Eğitim Bilimleri her hafta en az üç gün."},
 {n:"Pekiştirme",a:"2027-03-01",b:"2027-04-11",g:"1. tekrarı tamamla, zayıf işaretli konuları kapat; haftada bir AGS ve bir ÖABT denemesi. Başvuruyu unutma."},
 {n:"Deneme dönemi",a:"2027-04-12",b:"2027-05-07",g:"Haftada 2–3 deneme, 2. tekrar ve yanlış defteri. Yeni konuya girme, süre yönetimine çalış."}];
export const KEYS=[["2026-12-01","Çalışmaya başlangıç"],["2027-03-19","MEB-AGS başvuruları başlıyor"],["2027-03-29","Son başvuru günü"],["2027-04-06","Geç başvuru günü"],["2027-05-08","MEB-AGS (Cumartesi)"],["2027-05-09","ÖABT (Pazar)"],["2027-06-11","Sonuçlar açıklanıyor"]];

// Önemli işaretli konular (kimya: mol ve periyodik tablo)
export const IMP=["kim1","kim3"];

// Fotoğraftaki kaynaklar. q: YouTube'da oynatma listesi ararken kullanılacak öneri.
export const DEFAULT_SOURCES=[
 {id:"tytfiz",o:1,label:"TYT Fizik",teacher:"Özcan Aykın",sec:"fiz",role:"ana",camp:55,plan:55,q:"Özcan Aykın 55 günde TYT fizik kampı",note:""},
 {id:"aytfiz",o:2,label:"AYT Fizik",teacher:"Özcan Aykın",sec:"fiz",role:"ana",camp:88,plan:88,q:"Özcan Aykın 88 günde AYT fizik kampı",note:""},
 {id:"fiztek",o:3,label:"Fizik tekrar",teacher:"VİP Fizik",sec:"fiz",role:"tekrar",camp:0,plan:0,q:"VİP Fizik Checkup",note:"Tekrar kaynağı: konu Özcan Aykın'dan bitince buradan tekrar."},
 {id:"tytkim",o:4,label:"TYT Kimya",teacher:"Sinan İhtiyaroğlu",sec:"kim",role:"ana",camp:29,plan:29,q:"Sinan İhtiyaroğlu 29 günde TYT kimya kampı",note:"Mol ve periyodik tabloya önem ver."},
 {id:"aytkim",o:5,label:"AYT Kimya",teacher:"Sinan İhtiyaroğlu",sec:"kim",role:"ana",camp:45,plan:45,q:"Sinan İhtiyaroğlu 45 günde AYT kimya kampı",note:"Mol ve periyodik tabloya önem ver."},
 {id:"tytbiy",o:6,label:"TYT Biyoloji",teacher:"Betül Biyoloji",sec:"biy",role:"ana",camp:14,plan:28,q:"Betül Biyoloji TYT biyoloji kampı",note:""},
 {id:"aytbiy",o:7,label:"AYT Biyoloji",teacher:"Biyosem",sec:"biy",role:"ana",camp:42,plan:42,q:"Biyosem AYT biyoloji kampı",note:""},
 {id:"oyer",o:8,label:"Jeoloji (Yer Bilimi)",teacher:"",sec:"yer",role:"ana",camp:0,plan:0,q:"ÖABT fen bilgisi yer bilimi jeoloji konu anlatımı",note:""},
 {id:"oast",o:9,label:"Astronomi",teacher:"",sec:"ast",role:"ana",camp:0,plan:0,q:"ÖABT fen bilgisi astronomi konu anlatımı",note:""},
 {id:"ocev",o:10,label:"Çevre Bilimi",teacher:"",sec:"cev",role:"ana",camp:0,plan:0,q:"ÖABT fen bilgisi çevre bilimi konu anlatımı",note:""},
 {id:"aegt",o:11,label:"Eğitim Bilimleri",teacher:"",sec:"egt",role:"ana",camp:0,plan:0,q:"MEB AGS eğitim bilimleri konu anlatımı",note:"AGS'nin en ağır bölümü: 30 soru."},
 {id:"asoz",o:12,label:"Sözel Yetenek",teacher:"",sec:"soz",role:"ana",camp:0,plan:0,q:"MEB AGS sözel yetenek konu anlatımı",note:""},
 {id:"asay",o:13,label:"Sayısal Yetenek",teacher:"",sec:"say",role:"ana",camp:0,plan:0,q:"MEB AGS sayısal yetenek konu anlatımı",note:""},
 {id:"atar",o:14,label:"Tarih",teacher:"",sec:"tar",role:"ana",camp:0,plan:0,q:"MEB AGS tarih konu anlatımı",note:""},
 {id:"acog",o:15,label:"Türkiye Coğrafyası",teacher:"",sec:"cog",role:"ana",camp:0,plan:0,q:"MEB AGS Türkiye coğrafyası konu anlatımı",note:""},
 {id:"amev",o:16,label:"Mevzuat",teacher:"",sec:"mev",role:"ana",camp:0,plan:0,q:"MEB AGS mevzuat konu anlatımı",note:""}];
// Sonradan eklenen varsayılan kaynaklar (eski hesaplara bir kez eklenir)
export const SOURCES_V2=["oyer","oast","ocev","aegt","asoz","asay","atar","acog","amev"];

// Video başlığından konu önerisi: en uzun eşleşen anahtar kelime kazanır.
export const KW={
 fiz0:["vektör","vektörler","kinematik","doğrusal hareket","bağıl hareket","atış","atışlar","yatay atış","eğik atış","serbest düşme","ivmeli hareket","hareket grafikleri"],
 fiz1:["newton","newton yasaları","newtonun hareket yasaları","kuvvet ve hareket","dinamik","sürtünme","kuvvet"],
 fiz2:["iş güç enerji","iş ve enerji","enerji","güç","iş","enerji korunumu"],
 fiz3:["momentum","itme","çarpışma","itme ve momentum"],
 fiz4:["tork","denge","ağırlık merkezi","kütle merkezi","dönme","çembersel hareket","basit makine","basit makineler","açısal momentum","tork ve denge"],
 fiz5:["basit harmonik hareket","harmonik","kütle çekim","kütle çekimi","kepler","sarkaç","yay sarkacı"],
 fiz6:["basınç","kaldırma kuvveti","akışkan","akışkanlar","sıvı basıncı","gaz basıncı","bernoulli","madde ve özellikleri","özkütle"],
 fiz7:["ısı","sıcaklık","ısı ve sıcaklık","genleşme","termodinamik","hal değişimi"],
 fiz8:["elektrostatik","elektriklenme","elektrik alan","coulomb","sığa","kondansatör","elektriksel potansiyel"],
 fiz9:["elektrik akımı","elektrik devreleri","devre","devreler","direnç","ohm","elektrik enerjisi","elektrik"],
 fiz10:["manyetizma","manyetik alan","indüksiyon","alternatif akım","transformatör","mıknatıs","manyetik kuvvet"],
 fiz11:["dalga","dalgalar","ses","ses dalgaları","yay dalgaları","su dalgaları","deprem dalgaları"],
 fiz12:["optik","ayna","aynalar","düz ayna","küresel aynalar","mercek","mercekler","kırılma","yansıma","gölge","aydınlanma","renk","prizma","ışık"],
 fiz13:["girişim","kırınım","young deneyi","dalga optiği","çift yarık","tek yarık"],
 fiz14:["modern fizik","atom fiziği","fotoelektrik","compton","özel görelilik","radyoaktivite","çekirdek fiziği","kuantum","büyük patlama","atom modelleri"],
 kim0:["kimya bilimi","madde ve özellikleri","karışım","karışımlar","ayırma teknikleri","saf madde","kimya her yerde","fiziksel ve kimyasal değişim"],
 kim1:["atom","atom modelleri","periyodik","periyodik sistem","periyodik tablo","elektron dizilimi","kuantum sayıları","modern atom teorisi"],
 kim2:["bağ","bağlar","kimyasal bağ","kimyasal türler","kimyasal türler arası etkileşimler","etkileşim","etkileşimler","iyonik bağ","kovalent bağ","hidrojen bağı","molekül geometrisi","hibritleşme"],
 kim3:["mol","mol kavramı","kimyasal tepkime","kimyasal tepkimeler","tepkimeler","kimyanın temel kanunları","temel kanunlar","denklem denkleştirme","kimyasal hesaplamalar","stokiyometri"],
 kim4:["gaz","gazlar","ideal gaz","kinetik teori","gerçek gazlar"],
 kim5:["sıvı","katı","çözelti","çözeltiler","sıvı çözeltiler","derişim","koligatif","çözünme"],
 kim6:["termokimya","entalpi","entropi","gibbs","kimyasal tepkimelerde enerji","termodinamik"],
 kim7:["tepkime hızı","tepkime hızları","hız","aktivasyon enerjisi","katalizör"],
 kim8:["kimyasal denge","denge","le chatelier"],
 kim9:["asit","baz","asitler","bazlar","asitler ve bazlar","asit baz","ph","tuz","tuzlar","tampon","titrasyon","hidroliz","sulu çözelti dengeleri"],
 kim10:["çözünürlük","çözünürlük dengesi","kçç","çökelme"],
 kim11:["elektrokimya","pil","piller","elektroliz","redoks","yükseltgenme","indirgenme","korozyon","kimya ve elektrik"],
 kim12:["organik","organik kimya","hidrokarbon","hidrokarbonlar","alkan","alkanlar","alken","alkin","aromatik","fonksiyonel grup","alkol","alkoller","eter","karbonil","karboksilik","ester","karbon kimyası","polimer"],
 kim13:["çekirdek kimyası","radyoaktif","analitik"],
 biy0:["canlıların ortak özellikleri","temel bileşenler","inorganik bileşikler","organik bileşikler","karbonhidrat","karbonhidratlar","lipit","lipitler","protein","proteinler","enzim","enzimler","vitamin","vitaminler","nükleik asit","nükleik asitler","yaşam bilimi biyoloji"],
 biy1:["hücre","organel","organeller","hücre yapısı"],
 biy2:["madde geçişi","hücre zarı","difüzyon","osmoz","zardan madde geçişi"],
 biy3:["mitoz","mayoz","hücre bölünmesi","hücre bölünmeleri","eşeyli üreme","eşeysiz üreme"],
 biy4:["fotosentez","hücresel solunum","enerji dönüşümleri","kemosentez","fermantasyon","oksijenli solunum","oksijensiz solunum","atp"],
 biy5:["kalıtım","mendel","genetik","çaprazlama","eş baskınlık","kan grupları","eşeye bağlı kalıtım","soy ağacı","kalıtımın genel ilkeleri"],
 biy6:["dna","rna","protein sentezi","replikasyon","genetik şifre","biyoteknoloji","genden proteine","nükleik asitler ve protein sentezi"],
 biy7:["sınıflandırma","canlıların sınıflandırılması","canlılar dünyası","alem","âlem","bakteri","bakteriler","virüs","virüsler","mantar","mantarlar","protist","hayvanlar alemi","bitkiler alemi","canlıların çeşitliliği"],
 biy8:["bitki","bitkiler","bitki biyolojisi","çiçek","tohum","bitkilerde taşıma","bitki hormonları"],
 biy9:["sindirim","sindirim sistemi","dolaşım","dolaşım sistemi","bağışıklık","solunum sistemi","boşaltım","boşaltım sistemi","üriner sistem","kalp","kan"],
 biy10:["sinir","sinir sistemi","endokrin","endokrin sistem","hormon","hormonlar","duyu","duyu organları","göz","kulak"],
 biy11:["destek ve hareket","destek ve hareket sistemi","iskelet","kas","kaslar","üreme sistemi","embriyonik gelişim","gelişim"],
 biy12:["ekoloji","ekosistem","ekosistem ekolojisi","popülasyon","komünite","komünite ve popülasyon ekolojisi","madde döngüleri","besin zinciri","güncel çevre sorunları","çevre"],
 biy13:["evrim","adaptasyon","doğal seçilim","canlılık ve evrim"]};
