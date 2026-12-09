// Hap bilgi kartları, ders bazında deneme analizi, konu tekrar takvimi, Bugün tekrar şeridi
import {EX,SECS,topicName} from "./data.js";
import * as U from "./util.js";
import {DB,INC,setState,putIn,newId} from "./store.js?v=6";
const {esc,fmt,ymd,addD,diff,nf}=U;
const $=s=>document.querySelector(s);
const today=()=>ymd(new Date());
let ctx={};
export const initExtra=c=>{ctx=c};
const flash=(id,t,err)=>ctx.flash(id,t,err);
const secName=s=>SECS[s]?.n||"Ders seçilmemiş";
const secOf=tid=>(/^([a-z]+)\d+$/.exec(tid||"")||[])[1]||"";
const tIdx=t=>{const m=/(\d+)$/.exec(t||"");return m?+m[1]:999};
const secOptions=(cur,empty)=>(empty?`<option value="">— ders seç</option>`:"")+EX.map(x=>`<optgroup label="${x.name}">${x.secs.map(s=>`<option value="${s.id}" ${s.id===cur?"selected":""}>${esc(s.n)}</option>`).join("")}</optgroup>`).join("");
const topicOptions=(sec,cur)=>`<option value="">— konu seç (isteğe bağlı)</option>`+(SECS[sec]?.t||[]).map((n,i)=>`<option value="${sec+i}" ${cur===sec+i?"selected":""}>${esc(n)}</option>`).join("");
const br=t=>esc(t).replace(/\n/g,"<br>");
const ls={get(k){try{return JSON.parse(localStorage.getItem(k)||"null")}catch(e){return null}},set(k,v){try{v==null?localStorage.removeItem(k):localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};

/* ================= 1. Hap bilgi kartları ================= */
const RVC=[1,3,7,14,30]; // başarılı tekrar sonrası gün aralıkları; 5. başarıdan sonra öğrenildi
const clist=()=>Object.entries(DB.CARDS).map(([id,c])=>({id,...c}));
export const dueCards=()=>clist().filter(c=>!c.done&&c.due&&c.due<=today());
const newest=(a,b)=>(b.at||0)-(a.at||0);
let cf={sec:"",tid:null,st:"acik"};
export function vKartlar(args,q){
 if(args[0]==="calis")return vStudy(q);
 if(args[0]==="toplu")return vBulk(q);
 const all=clist(),open=all.filter(c=>!c.done),due=dueCards();
 const inSt=all.filter(c=>cf.st==="all"||(cf.st==="acik"?!c.done:!!c.done));
 const order=[...Object.keys(SECS),""],cnt=k=>inSt.filter(c=>(c.sec||"")===k).length,secs=order.filter(k=>cnt(k)>0);
 if(cf.sec&&!secs.includes(cf.sec)){cf.sec="";cf.tid=null}
 const inSec=cf.sec?inSt.filter(c=>(c.sec||"")===cf.sec):[];
 const tids=[...new Set(inSec.map(c=>c.tid||""))].sort((a,b)=>tIdx(a)-tIdx(b));
 if(cf.tid!=null&&!tids.includes(cf.tid))cf.tid=null;
 const passT=c=>cf.tid==null||(c.tid||"")===cf.tid;
 const fq=`sec=${cf.sec||""}${cf.tid?"&tid="+cf.tid:""}`;
 const dueF=due.filter(c=>(!cf.sec||(c.sec||"")===cf.sec)&&passT(c)).length;
 const tile=c=>`<div class="fcard card"><a href="#kart/${c.id}" class="wlink"><div class="ff">${br((c.f||"").slice(0,160))}</div>
   <div class="small mut">${c.done?`<span class="tag ok">öğrenildi</span>`:c.due<=today()?`<span class="tag ac">bugün</span>`:`sonraki: ${fmt(c.due)}`} · ${c.rv||0}/${RVC.length}</div></a>
   <div class="row wact"><a class="btn ghost sm" href="#kart/${c.id}">Düzenle</a><button class="btn warn sm" data-cdel="${c.id}">Sil</button></div></div>`;
 const block=k=>{const cs=inSt.filter(c=>(c.sec||"")===k&&passT(c));if(!cs.length)return "";
  const ts=[...new Set(cs.map(c=>c.tid||""))].sort((a,b)=>tIdx(a)-tIdx(b));
  return `<section class="stack" style="gap:12px"><h3 style="margin:0">${esc(k?secName(k):"Ders seçilmemiş")} <span class="small mut">${cs.length}</span></h3>${ts.map(t=>{const g=cs.filter(c=>(c.tid||"")===t).sort(newest);
   return `<div class="stack" style="gap:8px"><h4 class="lvl tsub">${t?`<a href="#konu/${t}">${esc(topicName(t))}</a>`:"Konu seçilmemiş"} <span class="small mut">${g.length}</span></h4><div class="fgrid">${g.map(tile).join("")}</div></div>`}).join("")}</section>`};
 return `<section class="band"><div class="wrap stack" style="gap:18px">
  <div class="row" style="justify-content:space-between;align-items:flex-end"><p class="mut" style="margin:0">${open.length} kart · ${due.length} tanesi bugün tekrar bekliyor · ${all.length-open.length} öğrenildi</p>
   <div class="row">${dueF?`<a class="btn" href="#kartlar/calis?${fq}">Çalış · ${dueF}</a>`:""}<a class="btn ghost" href="#kartlar/toplu?${fq}">Toplu ekle</a><a class="btn ${dueF?"ghost":""}" href="#kart/yeni?${fq}">+ Kart ekle</a></div></div>
  <div class="row" style="gap:10px"><div class="seg" style="margin:0">${[["acik","Çalışılıyor"],["done","Öğrenildi"],["all","Tümü"]].map(([k,n])=>`<button data-cst="${k}" class="${cf.st===k?"on":""}">${n}</button>`).join("")}</div>
   ${inSt.length?`<a class="btn ghost sm" href="#kartlar/calis?${fq}&all=1">Filtredekilerin hepsini çalış</a>`:""}</div>
  ${secs.length?`<div class="seg wsecs" style="margin:0"><button data-csec="" class="${cf.sec?"":"on"}">Tüm dersler · ${inSt.length}</button>${secs.map(k=>`<button data-csec="${k}" class="${cf.sec===k?"on":""}">${esc(k?secName(k):"Ders seçilmemiş")} · ${cnt(k)}</button>`).join("")}</div>`:""}
  ${cf.sec&&tids.length>1?`<div class="chips"><button data-ctid="*" class="${cf.tid==null?"on":""}">Tüm konular · ${inSec.length}</button>${tids.map(t=>`<button data-ctid="${t||"_"}" class="${cf.tid===t?"on":""}">${esc(topicName(t)||"Konu seçilmemiş")} · ${inSec.filter(c=>(c.tid||"")===t).length}</button>`).join("")}</div>`:""}
  ${inSt.length?(cf.sec?[cf.sec]:secs).map(block).join(""):`<div class="card empty stack" style="gap:8px;text-align:left"><b>${all.length?"Bu filtrede kart yok.":"Henüz kart yok."}</b><span>Formül, kavram, kanun maddesi gibi ezberlemen gerekenleri kart yap: ön yüze soruyu, arka yüze cevabı yaz. Her “Bildim”den sonra kart 1, 3, 7, 14 ve 30 gün sonra geri gelir; hepsini bilince öğrenildi sayılır. “Bilemedim” ertesi güne atar.<br>Çok kart için <b>Toplu ekle</b>: her satıra <code>ön yüz | arka yüz</code>.</span></div>`}
 </div></section>`;
}
let C=null;
export function vKart(args,q){
 const isNew=args[0]==="yeni",id=isNew?"c"+newId():args[0],c=isNew?null:DB.CARDS[id];
 if(!isNew&&!c)return `<section class="band"><div class="wrap"><p>Kart bulunamadı. <a href="#kartlar">Kartlar</a></p></div></section>`;
 let sec=c?.sec??(q.get("sec")||cf.sec||""),tid=c?.tid??(q.get("tid")||cf.tid||"");if(tid&&!sec)sec=secOf(tid);
 C={id,isNew};
 return `<section class="band"><div class="wrap stack" style="gap:16px;max-width:1000px">
  <div class="small"><a href="#kartlar">Kartlar</a> › ${isNew?"Yeni kart":"Düzenle"}</div>
  <div class="card stack" style="gap:12px">
   <div class="formgrid" style="margin:0"><label class="f">Ders<select id="csec">${secOptions(sec,true)}</select></label><label class="f">Konu<select id="ctid">${topicOptions(sec,tid)}</select></label></div>
   <div class="fedit"><label class="f">Ön yüz (soru)<textarea id="cf" rows="5" placeholder="ör. Kaldırma kuvveti formülü?">${esc(c?.f||"")}</textarea></label>
    <label class="f">Arka yüz (cevap)<textarea id="cb" rows="5" placeholder="ör. Fk = V_batan · d_sıvı · g">${esc(c?.b||"")}</textarea></label></div>
   <div class="row"><button class="btn" data-csave="0">Kaydet</button>${isNew?`<button class="btn ghost" data-csave="1">Kaydet ve yenisini ekle</button>`:`<button class="btn warn" data-cdel="${id}">Sil</button>${c.done?`<button class="btn ghost" data-creset="${id}">Tekrar çalışılanlara al</button>`:""}`}<span class="msg" id="cmsg"></span></div>
   ${isNew?"":`<p class="small mut" style="margin:0">${c.done?"Öğrenildi.":`Sonraki tekrar: ${fmt(c.due)} · ${c.rv||0}/${RVC.length} başarılı tekrar`}</p>`}
  </div>
 </div></section>`;
}
function cSave(again){
 const f=$("#cf").value.trim(),b=$("#cb").value.trim();if(!f||!b){flash("cmsg","Ön ve arka yüzü doldur.",true);return}
 const sec=$("#csec").value,tid=$("#ctid").value,old=DB.CARDS[C.id];
 putIn("CARDS",C.id,old?{...old,sec,tid,f,b,upd:Date.now()}:{sec,tid,f,b,at:Date.now(),upd:Date.now(),due:today(),rv:0,done:0},false);
 if(again){C.id="c"+newId();$("#cf").value="";$("#cb").value="";$("#cf").focus();flash("cmsg","Kaydedildi. Sıradaki kartı yaz.")}
 else{cf.sec=sec;cf.tid=null;location.hash="#kartlar"}
}
function vBulk(q){
 const sec=q.get("sec")||cf.sec||"",tid=q.get("tid")||"";
 return `<section class="band"><div class="wrap stack" style="gap:16px;max-width:1000px">
  <div class="small"><a href="#kartlar">Kartlar</a> › Toplu ekle</div>
  <div class="card stack" style="gap:12px">
   <div class="formgrid" style="margin:0"><label class="f">Ders<select id="csec">${secOptions(sec,true)}</select></label><label class="f">Konu<select id="ctid">${topicOptions(sec,tid)}</select></label></div>
   <label class="f">Her satıra bir kart: <code>ön yüz | arka yüz</code><textarea id="cbulk" rows="12" placeholder="1739 sayılı kanunun adı | Millî Eğitim Temel Kanunu&#10;Fotosentezin ışığa bağlı evresi nerede gerçekleşir? | Granada (tilakoit zar)&#10;Mol sayısı formülü | n = m / M"></textarea></label>
   <div class="row"><button class="btn" data-cbulk="1">Kartları ekle</button><span class="small mut" id="cbn"></span><span class="msg" id="cmsg"></span></div>
   <p class="small mut" style="margin:0"><code>|</code> yerine <code>::</code> ya da sekme de kullanabilirsin. Ayıracı olmayan satırlar atlanır.</p>
  </div>
 </div></section>`;
}
const parseBulk=t=>String(t||"").split("\n").map(l=>l.split(/\s*(?:\||::|\t)\s*/)).filter(p=>p.length>=2&&p[0].trim()&&p.slice(1).join(" | ").trim()).map(p=>[p[0].trim(),p.slice(1).join(" | ").trim()]);
/* çalışma */
const SK="agsTakip.cardStudy";
let S=ls.get(SK);
function vStudy(q){
 const key=q.toString();
 if(!S||S.key!==key){
  const sec=q.get("sec")||"",tid=q.get("tid")||"",all=q.get("all")==="1";
  const pool=clist().filter(c=>(!sec||(c.sec||"")===sec)&&(!tid||c.tid===tid)&&(all?(cf.st==="all"||(cf.st==="done"?c.done:!c.done)):(!c.done&&c.due&&c.due<=today())));
  for(let i=pool.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[pool[i],pool[j]]=[pool[j],pool[i]]}
  S={key,q:pool.map(c=>c.id),i:0,flip:false,ok:0,bad:0,seen:{},all};ls.set(SK,S);
 }
 if(!S.q.length)return `<section class="band"><div class="wrap stack" style="gap:12px"><div class="small"><a href="#kartlar">Kartlar</a> ›</div><h2 style="margin:0">Çalışılacak kart yok</h2><p class="mut">Bugün tekrar zamanı gelen kart kalmadı.</p><a class="btn" href="#kartlar">Kartlara dön</a></div></section>`;
 if(S.i>=S.q.length){const n=S.ok+S.bad;
  return `<section class="band"><div class="wrap stack" style="gap:16px;max-width:800px"><div class="small"><a href="#kartlar">Kartlar</a> ›</div>
   <div class="card stack" style="gap:6px;text-align:center"><span class="kl">Bitti</span><b style="font:700 54px 'Space Grotesk',sans-serif">%${Math.round(100*S.ok/Math.max(1,n))}</b><span class="mut">${n} cevaptan ${S.ok} tanesini bildin</span></div>
   <div class="row"><a class="btn" href="#kartlar">Kartlara dön</a><button class="btn ghost" data-crestart="1">Baştan çalış</button></div></div></section>`}
 const c=DB.CARDS[S.q[S.i]];if(!c){S.i++;ls.set(SK,S);return vStudy(q)}
 return `<section class="band"><div class="wrap stack" style="gap:14px;max-width:900px">
  <div class="row" style="justify-content:space-between"><div class="small"><a href="#kartlar">Kartlar</a> › Çalış</div><span class="small mut">${S.i+1}/${S.q.length} · ${S.ok} bildin</span></div>
  <div class="bar thin"><i style="width:${100*S.i/S.q.length}%"></i></div>
  <span class="small mut">${esc(topicName(c.tid)||secName(c.sec))}</span>
  <button class="flip card ${S.flip?"on":""}" data-cflip="1" aria-label="Kartı çevir"><span class="side">${S.flip?"Cevap":"Soru"}</span><div class="txt">${br(S.flip?c.b:c.f)}</div>${S.flip?`<div class="q small mut">${br(c.f)}</div>`:`<span class="small mut">Dokun ya da boşluk tuşu: çevir</span>`}</button>
  <div class="row" style="justify-content:center">${S.flip?`<button class="btn warn" data-cans="0">✗ Bilemedim <span class="kbd">1</span></button><button class="btn" data-cans="1">✓ Bildim <span class="kbd">2</span></button>`:`<button class="btn" data-cflip="1">Cevabı göster</button>`}</div>
  <div style="text-align:center"><button class="upto" data-cquit="1">Çalışmayı bitir</button></div>
 </div></section>`;
}
function cAnswer(ok){
 const id=S.q[S.i],c=DB.CARDS[id];if(!c)return;
 const first=!S.seen[id];S.seen[id]=1;
 if(first){ok?S.ok++:S.bad++;setState({[`logs.${today()}.cr`]:INC(1),...(ok?{[`logs.${today()}.crk`]:INC(1)}:{})})}
 if(!S.all||first){
  if(ok&&first){const rv=(c.rv||0)+1;putIn("CARDS",id,rv>RVC.length?{rv,done:1,due:null}:{rv,due:addD(today(),RVC[rv-1])})}
  else if(!ok)putIn("CARDS",id,{rv:0,done:0,due:addD(today(),1)});
 }
 if(!ok)S.q.push(id); // aynı oturumda sona tekrar ekle
 S.i++;S.flip=false;ls.set(SK,S);ctx.rerender();
}

/* ================= 2. Ders bazında deneme ================= */
export const EXS={"AGS":EX.find(x=>x.id==="ags"),"ÖABT":EX.find(x=>x.id==="oabt")};
let EF={t:"AGS",edit:null,split:true};
const enet=x=>(+x?.D||0)-(+x?.Y||0)/4;
export function examForm(){
 const e=EF.edit?DB.S.exams.find(x=>x.id===EF.edit):null,t=e?.t||EF.t,X=EXS[t];
 return `<form class="card stack" data-form="exam2" style="gap:14px">
  ${e?`<div class="pin">Düzenleniyor: <b>${esc(e.name||e.t+" denemesi")}</b> · ${fmt(e.d)} <button type="button" class="upto" data-ecancel="1">vazgeç</button></div>`:""}
  <div class="exform" style="grid-template-columns:repeat(4,minmax(0,1fr))">
   <label class="f">Tarih<input type="date" id="ed" value="${e?.d||today()}" required></label>
   <label class="f">Sınav<select id="et">${Object.keys(EXS).map(k=>`<option value="${k}" ${k===t?"selected":""}>${k} (${EXS[k].total})</option>`).join("")}</select></label>
   <label class="f wide">Yayın / deneme adı<input type="text" id="en" value="${esc(e?.name||"")}" placeholder="ör. 3. genel deneme"></label>
  </div>
  <label class="row small" style="gap:8px"><input type="checkbox" id="esplit" ${EF.split?"checked":""}> Ders ders gir <span class="mut">(önerilir; ders netlerin ayrı takip edilir)</span></label>
  ${EF.split?`<div class="ebreak">${X.secs.map(s=>{const b=e?.by?.[s.id]||{};return `<div class="eb"><span><b>${esc(s.n)}</b><br><span class="small mut">${s.q} soru</span></span><input type="number" min="0" max="${s.q}" inputmode="numeric" data-eb="${s.id}:D" value="${b.D??""}" placeholder="D"><input type="number" min="0" max="${s.q}" inputmode="numeric" data-eb="${s.id}:Y" value="${b.Y??""}" placeholder="Y"><span class="n small" id="ebn-${s.id}">${b.D!=null?nf(enet(b)):""}</span></div>`}).join("")}</div>
   <p class="small mut" style="margin:0" id="etot">Toplam: ${e?`${e.D} D · ${e.Y} Y · ${nf(enet(e))} net`:"–"}</p>`
  :`<div class="exform" style="grid-template-columns:repeat(4,minmax(0,1fr))"><label class="f">Doğru<input type="number" inputmode="numeric" min="0" id="eD" value="${e?.D??""}" required></label><label class="f">Yanlış<input type="number" inputmode="numeric" min="0" id="eY" value="${e?.Y??0}"></label></div>`}
  <div class="row"><button class="btn" type="submit">${e?"Değişiklikleri kaydet":"Denemeyi ekle"}</button><span class="msg" id="emsg"></span></div>
 </form>`;
}
function ebTotals(){const X=EXS[$("#et")?.value||EF.t];let D=0,Y=0,any=false;
 for(const s of X.secs){const d=+document.querySelector(`[data-eb="${s.id}:D"]`)?.value||0,y=+document.querySelector(`[data-eb="${s.id}:Y"]`)?.value||0;
  const dv=document.querySelector(`[data-eb="${s.id}:D"]`)?.value,yv=document.querySelector(`[data-eb="${s.id}:Y"]`)?.value;if(dv!==""||yv!=="")any=true;D+=d;Y+=y;
  const o=$("#ebn-"+s.id);if(o)o.textContent=dv!==""||yv!==""?nf(d-y/4):"";}
 const tt=$("#etot");if(tt)tt.textContent=any?`Toplam: ${D} D · ${Y} Y · ${nf(D-Y/4)} net`:"Toplam: –";return {D,Y,any};
}
function examSubmit(){
 const t=$("#et").value,X=EXS[t],tot=X.total;let D,Y,by=null;
 if(EF.split){const r=ebTotals();if(!r.any){flash("emsg","En az bir dersin doğru/yanlışını gir.",true);return}
  by={};for(const s of X.secs){const d=+document.querySelector(`[data-eb="${s.id}:D"]`).value||0,y=+document.querySelector(`[data-eb="${s.id}:Y"]`).value||0;
   if(d+y>s.q){flash("emsg",`${s.n}: doğru + yanlış ${s.q}'i geçemez.`,true);return}by[s.id]={D:d,Y:y}}
  D=r.D;Y=r.Y}
 else{D=Math.max(0,+$("#eD").value||0);Y=Math.max(0,+$("#eY").value||0)}
 if(D+Y>tot){flash("emsg",`Doğru + yanlış ${tot}'i geçemez.`,true);return}
 const rec={d:$("#ed").value||today(),t,name:$("#en").value.trim().slice(0,80),D,Y,...(by?{by}:{})};
 if(EF.edit){setState({exams:DB.S.exams.map(x=>x.id===EF.edit?{...x,...rec,...(by?{}:{by:x.by})}:x)});EF.edit=null;ctx.rerender();flash("emsg","Güncellendi.")}
 else{setState({exams:[...DB.S.exams,{id:Date.now().toString(36),...rec}]});ctx.rerender();flash("emsg","Eklendi: "+nf(D-Y/4)+" net")}
}
export function examAnalysis(){
 return Object.entries(EXS).map(([t,X])=>{
  const ex=DB.S.exams.filter(e=>e.t===t&&e.by).sort((a,b)=>a.d<b.d?-1:1);if(!ex.length)return "";
  const last=ex.slice(-6);
  const rows=X.secs.map(s=>{const ns=ex.map(e=>e.by[s.id]?enet(e.by[s.id]):null).filter(v=>v!=null);
   const avg=ns.length?ns.reduce((a,b)=>a+b,0)/ns.length:null,rate=avg==null?null:avg/s.q;
   const l3=ns.slice(-3),p3=ns.slice(-6,-3),trend=l3.length&&p3.length?(l3.reduce((a,b)=>a+b,0)/l3.length)-(p3.reduce((a,b)=>a+b,0)/p3.length):null;
   return {s,ns,avg,rate,trend}});
  const weak=rows.filter(r=>r.avg!=null).map(r=>({...r,lost:r.s.q-r.avg})).sort((a,b)=>b.lost-a.lost).slice(0,2);
  return `<div class="card stack" style="gap:12px"><div class="xh"><h3 style="margin:0">${t} · ders bazında</h3><span class="small mut">${ex.length} deneme ders ders girildi</span></div>
   ${weak.length?`<div class="pin">En çok net kaybettiğin: ${weak.map(r=>`<b>${esc(r.s.n)}</b> (ortalama ${nf(Math.round(r.avg*10)/10)}/${r.s.q} net · deneme başına ~${nf(Math.round(r.lost*10)/10)} net kayıp)`).join(" · ")}</div>`:""}
   <div class="scroll"><table class="etab"><thead><tr><th>Ders</th>${last.map(e=>`<th class="n" title="${esc(e.name||"")}">${fmt(e.d)}</th>`).join("")}<th class="n">Ortalama</th><th class="n">Oran</th><th>Gidişat</th></tr></thead><tbody>
    ${rows.map(r=>`<tr><td><b>${esc(r.s.n)}</b> <span class="small mut">/${r.s.q}</span></td>${last.map(e=>{const b=e.by[r.s.id];return `<td class="n">${b?nf(enet(b)):"–"}</td>`}).join("")}<td class="n"><b>${r.avg==null?"–":nf(Math.round(r.avg*10)/10)}</b></td>
     <td class="n"><span class="rate" style="--r:${r.rate==null?0:Math.max(0,Math.min(1,r.rate))}">${r.rate==null?"–":"%"+Math.round(r.rate*100)}</span></td>
     <td>${spark(r.ns,r.s.q)}${r.trend==null?"":`<span class="${r.trend>=0?"up":"down"}">${r.trend>=0?"↑":"↓"}${nf(Math.round(Math.abs(r.trend)*10)/10)}</span>`}</td></tr>`).join("")}
   </tbody></table></div>
   <p class="small mut" style="margin:0">Oran = ortalama net ÷ soru sayısı. Gidişat: son 3 denemenin ortalaması, önceki 3 denemeyle kıyaslanır.</p></div>`}).join("");
}
function spark(vals,max){if(vals.length<2)return "";const W=90,H=26,pts=vals.slice(-8).map((v,i,a)=>[i*W/(a.length-1),H-3-(H-6)*Math.max(0,v)/max]);
 return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" style="vertical-align:middle;margin-right:6px" aria-hidden="true"><path d="${pts.map((p,i)=>(i?"L":"M")+p[0].toFixed(1)+" "+p[1].toFixed(1)).join(" ")}" fill="none" stroke="var(--co)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`}
export const examEditBtn=e=>`<button class="wk" data-eedit="${esc(e.id)}">${e.by?"Düzenle":"Ders netleri ekle"}</button>`;

/* ================= 3. Konu tekrar takvimi ================= */
export const R1=7,R2=21; // 1. tekrar konu bitiminden 7 gün, 2. tekrar 1. tekrardan 21 gün sonra
export function topicSchedule(id){
 const t=DB.S.topics[id];if(!t||!t.s||!t.s[0])return null;
 if(!t.s[2])return {stage:1,due:addD(t.kd||today(),R1)};
 if(!t.s[3])return {stage:2,due:addD(t.r1||addD(t.kd||today(),R1),R2)};
 return null;
}
export function topicReviews(){
 const out=[];for(const id in DB.S.topics){const r=topicSchedule(id);if(r&&topicName(id))out.push({id,...r})}
 return out.sort((a,b)=>a.due<b.due?-1:1);
}
export const dueTopics=()=>topicReviews().filter(r=>r.due<=today());
export function topicReviewCard(){
 const all=topicReviews(),due=all.filter(r=>r.due<=today()),soon=all.filter(r=>r.due>today()&&r.due<=addD(today(),7));
 if(!all.length)return `<div class="card small mut">Konu tekrar takvimi: bir konuyu bitirip <b>K</b> işaretlediğinde 1. tekrarı ${R1} gün sonraya, 1. tekrardan sonra 2. tekrarı ${R2} gün sonraya planlanır; zamanı gelenler burada ve Bugün ekranında görünür.</div>`;
 const row=r=>{const late=diff(r.due,today());return `<li><span class="ck ${r.stage===2?"d":""}">T${r.stage}</span><span><a href="#konu/${r.id}">${esc(topicName(r.id))}</a><br><span class="small mut">${esc(secName(secOf(r.id)))} · ${r.stage}. tekrar · ${late>0?`<b style="color:var(--rd)">${late} gün gecikti</b>`:late===0?"bugün":fmt(r.due)}</span></span>${r.due<=today()?`<button class="btn sm" data-trev="${r.id}:${r.stage}">Tekrar ettim</button>`:`<span class="small mut">${diff(today(),r.due)} gün sonra</span>`}</li>`};
 return `<div class="card stack" style="gap:10px;margin-bottom:20px"><div class="xh"><h3 style="margin:0">Konu tekrarları</h3><span class="small mut">${due.length} konu tekrar bekliyor</span></div>
  ${due.length?`<ul class="klist">${due.map(row).join("")}</ul>`:`<p class="small mut" style="margin:0">Bugün tekrar zamanı gelen konu yok.</p>`}
  ${soon.length?`<details><summary class="small mut">Önümüzdeki 7 gün · ${soon.length} konu</summary><ul class="klist">${soon.map(row).join("")}</ul></details>`:""}
 </div>`;
}
export function topicNextLine(id){const r=topicSchedule(id);if(!r)return "";const late=diff(r.due,today());
 return `<span class="small ${late>=0?"":"mut"}" style="${late>=0?"color:var(--rd)":""}">${r.stage}. tekrar: ${late>0?`${late} gün gecikti`:late===0?"bugün":fmt(r.due)}</span>`}
// K / T1 / T2 işaretlenirken tarihleri yaz
export function stampTopic(id,t){
 const o=DB.S.topics[id]?.s||[];
 if(t.s[0]&&!o[0])t.kd=today();if(!t.s[0])t.kd=null;
 if(t.s[2]&&!o[2])t.r1=today();if(!t.s[2])t.r1=null;
 if(t.s[3]&&!o[3])t.r2=today();
 return t;
}

/* ================= Bugün: tekrar şeridi ================= */
export function dueStrip(dueWrongs){
 const w=dueWrongs,c=dueCards().length,t=dueTopics().length;
 if(!w&&!c&&!t)return "";
 return `<div class="duestrip"><b>Bugün tekrar:</b>${w?`<a href="#yanlislar/tekrar">${w} yanlış</a>`:""}${c?`<a href="#kartlar/calis?sec=">${c} kart</a>`:""}${t?`<a href="#konular">${t} konu</a>`:""}</div>`;
}

/* ================= göç: K işaretli ama tarihi olmayan konular ================= */
let mig=false;
export function migrateExtra(){
 if(mig||!DB.ready||DB.S.seeded3)return;mig=true;
 const f={seeded3:1};for(const id in DB.S.topics){const t=DB.S.topics[id];if(t?.s?.[0]&&!t.kd)f[`topics.${id}.kd`]=today();if(t?.s?.[2]&&!t.r1)f[`topics.${id}.r1`]=today()}
 setState(f);
}

/* ================= olaylar ================= */
export const liveExtra=v=>v==="kart"||(v==="kartlar"&&location.hash.startsWith("#kartlar/"));
export function afterExtra(v){if(v==="kartlar"&&location.hash.startsWith("#kartlar/calis")){/* klavye odak */}}
document.addEventListener("click",e=>{
 const b=e.target.closest("button");if(!b)return;const d=b.dataset;
 if(d.cst){cf.st=d.cst;ctx.rerender();return}
 if(d.csec!=null){cf.sec=d.csec;cf.tid=null;ctx.rerender();return}
 if(d.ctid!=null){cf.tid=d.ctid==="*"?null:d.ctid==="_"?"":d.ctid;ctx.rerender();return}
 if(d.cdel){if(d.arm){putIn("CARDS",d.cdel,null);if(location.hash.startsWith("#kart/"))location.hash="#kartlar";else ctx.rerender()}else{d.arm=1;b.textContent="Emin misin?"}return}
 if(d.creset){putIn("CARDS",d.creset,{done:0,rv:0,due:today()});location.hash="#kartlar";return}
 if(d.csave!=null){cSave(d.csave==="1");return}
 if(d.cbulk){const rows=parseBulk($("#cbulk").value);if(!rows.length){flash("cmsg","Ayıraçlı satır bulunamadı (ör. soru | cevap).",true);return}
  const sec=$("#csec").value,tid=$("#ctid").value,now=Date.now();rows.forEach(([f,bk],i)=>putIn("CARDS","c"+newId()+i,{sec,tid,f,b:bk,at:now+i,upd:now,due:today(),rv:0,done:0},false));
  cf.sec=sec;cf.tid=null;location.hash="#kartlar";return}
 if(d.cflip){S.flip=!S.flip;ls.set(SK,S);ctx.rerender();return}
 if(d.cans!=null){cAnswer(d.cans==="1");return}
 if(d.cquit){S.i=S.q.length;ls.set(SK,S);ctx.rerender();return}
 if(d.crestart){S=null;ls.set(SK,null);ctx.rerender();return}
 if(d.eedit){EF.edit=d.eedit;const ex=DB.S.exams.find(x=>x.id===d.eedit);EF.t=ex?.t||EF.t;EF.split=true;ctx.rerender();scrollTo(0,0);return}
 if(d.ecancel){EF.edit=null;ctx.rerender();return}
 if(d.trev){const[id,st]=d.trev.split(":");const t=ctx.tp(id);t.s[+st===1?2:3]=1;ctx.saveTopic(id,t);ctx.rerender();return}
});
document.addEventListener("change",e=>{
 const el=e.target;
 if(el.id==="csec"){const s=$("#ctid");if(s)s.innerHTML=topicOptions(el.value,"");return}
 if(el.id==="et"){EF.t=el.value;ctx.rerender();return}
 if(el.id==="esplit"){EF.split=el.checked;ctx.rerender();return}
});
document.addEventListener("input",e=>{
 const el=e.target;
 if(el.dataset.eb){ebTotals();return}
 if(el.id==="cbulk"){const n=parseBulk(el.value).length;const o=$("#cbn");if(o)o.textContent=n?`${n} kart eklenecek`:""}
});
document.addEventListener("submit",e=>{if(e.target.dataset.form!=="exam2")return;e.preventDefault();examSubmit()});
document.addEventListener("keydown",e=>{
 if(!location.hash.startsWith("#kartlar/calis")||e.target.matches("input,textarea,select")||!S||S.i>=S.q.length)return;
 if(e.key===" "){e.preventDefault();S.flip=!S.flip;ls.set(SK,S);ctx.rerender()}
 else if(S.flip&&e.key==="1")cAnswer(false);else if(S.flip&&e.key==="2")cAnswer(true);
});
