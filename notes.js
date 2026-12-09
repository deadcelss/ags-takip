// Notlarım: ders → TYT/AYT kategorili kişisel notlar, Samsung Notes gidiş-dönüş, paylaşım seçici
import {EX,SECS,topicName} from "./data.js";
import * as U from "./util.js";
import {DB,putIn,saveImg,loadImg,newId} from "./store.js?v=6";
const {esc,fmt,ymd}=U;
const $=s=>document.querySelector(s);
const today=()=>ymd(new Date());
let ctx={};
export const initNotes=c=>{ctx=c};
const flash=(id,t,err)=>ctx.flash(id,t,err);

/* ---------- kategoriler ---------- */
const SPLIT=["fiz","kim","biy"]; // TYT / AYT diye ayrılanlar
export const CATS=[
 ...SPLIT.flatMap(s=>[{sec:s,lvl:"TYT"},{sec:s,lvl:"AYT"}]),
 ...["yer","ast","cev"].map(s=>({sec:s,lvl:""})),
 ...EX.find(x=>x.id==="ags").secs.map(s=>({sec:s.id,lvl:""})),
 {sec:"",lvl:""}];
const secName=s=>s?SECS[s]?.n||s:"Genel";
export const catName=(sec,lvl)=>sec?`${secName(sec)}${lvl?" · "+lvl:""}`:"Genel";
const catKey=(sec,lvl)=>`${sec||""}|${lvl||""}`;
const PEND="agsTakip.notePending";
const ls={get(k){try{return JSON.parse(localStorage.getItem(k)||"null")}catch(e){return null}},set(k,v){try{v==null?localStorage.removeItem(k):localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const nlist=()=>Object.entries(DB.MYNOTES).map(([id,n])=>({id,...n}));
const pageKey=(id,i)=>`n_${id}_${i}`;

/* ---------- liste ---------- */
let nf={sec:null};
export function vNotlarim(){
 const all=nlist();
 const order=[...SPLIT,"yer","ast","cev",...EX.find(x=>x.id==="ags").secs.map(s=>s.id),""];
 const secs=order.filter(s=>all.some(n=>(n.sec||"")===s));
 if(nf.sec!==null&&!secs.includes(nf.sec))nf.sec=null;
 const shown=nf.sec===null?secs:[nf.sec];
 const card=n=>`<div class="wcard card"><a href="#not/${n.id}" class="wlink">${n.thumb?`<img src="${n.thumb}" alt="" loading="lazy">`:`<div class="noimg ntext">${esc((n.text||n.title||"Boş not").slice(0,140))}</div>`}
   <div class="small"><b>${esc(n.title||"Başlıksız not")}</b><br><span class="mut">${n.tid?esc(topicName(n.tid))+" · ":""}${fmt(n.date)}${n.pages?` · ${n.pages} sayfa`:""}</span></div></a>
   <div class="row wact"><a class="btn ghost sm" href="#not/${n.id}">Düzenle</a><button class="btn warn sm" data-ndelc="${n.id}">Sil</button></div></div>`;
 const group=s=>{
  const ns=all.filter(n=>(n.sec||"")===s);
  const lv=SPLIT.includes(s)?["TYT","AYT",""].filter(l=>ns.some(n=>(n.lvl||"")===l)):[null];
  return `<section class="stack" style="gap:12px"><h3 style="margin:0">${esc(secName(s))} <span class="small mut">${ns.length}</span></h3>
   ${lv.map(l=>{const g=(l==null?ns:ns.filter(n=>(n.lvl||"")===l)).sort((a,b)=>(b.upd||b.at)-(a.upd||a.at));
    return `${l!=null?`<h4 class="lvl">${l||"Seviye seçilmemiş"} <span class="small mut">${g.length}</span></h4>`:""}<div class="wgrid">${g.map(card).join("")}</div>`}).join("")}</section>`};
 return `<section class="band"><div class="wrap stack" style="gap:20px">
  <div class="row" style="justify-content:space-between;align-items:flex-end"><p class="mut" style="margin:0">${all.length} not · fizik, kimya ve biyoloji TYT / AYT diye ayrılır</p>
   <div class="row"><a class="btn" href="#not/yeni">+ Yeni not</a></div></div>
  ${secs.length>1?`<div class="seg wsecs" style="margin:0"><button data-nsec="*" class="${nf.sec===null?"on":""}">Tüm dersler · ${all.length}</button>${secs.map(s=>`<button data-nsec="${s||"_"}" class="${nf.sec===s?"on":""}">${esc(secName(s))} · ${all.filter(n=>(n.sec||"")===s).length}</button>`).join("")}</div>`:""}
  ${all.length?shown.map(group).join(""):`<div class="card empty stack" style="gap:10px;text-align:left"><b>Henüz not yok.</b>
    <span>1. “+ Yeni not”a bas, kategoriyi seç, “Samsung Notes'ta yaz” de.<br>2. Samsung Notes'ta notunu yaz, sonra <b>Paylaş → Görüntü dosyası</b> (ya da PDF / Metin) → <b>ÖABT Takip</b>.<br>3. Uygulama notu hangi kategoriye ekleyeceğini sorar; onaylayınca buraya düşer.</span></div>`}
 </div></section>`;
}

/* ---------- düzenleyici ---------- */
let N=null; // {id,isNew,meta,pages:[{src,key?,dirty}],removed:[]}
export function vNot(args,q){
 const isNew=args[0]==="yeni",id=isNew?"n"+newId():args[0];
 const n=isNew?null:DB.MYNOTES[id];
 if(!isNew&&!n)return `<section class="band"><div class="wrap"><p>Not bulunamadı. <a href="#notlarim">Notlarım</a></p></div></section>`;
 const pend=ls.get(PEND);const fresh=pend&&Date.now()-pend.at<12*3600e3?pend:null;
 const meta=n?{...n}:{sec:fresh?.sec??null,lvl:fresh?.lvl||"",tid:fresh?.tid||"",title:fresh?.title||"",text:"",date:today()};
 if(isNew&&q.get("tid")){const t=q.get("tid");meta.tid=t;meta.sec=(/^([a-z]+)/.exec(t)||[])[1]||meta.sec}
 N={id,isNew,meta,pages:[],removed:[],shared:isNew&&q.get("shared")==="1",fromPend:!!fresh};
 const m=meta;
 return `<section class="band"><div class="wrap stack" style="gap:16px">
  <div class="small"><a href="#notlarim">Notlarım</a> › ${isNew?"Yeni not":"Düzenle"}</div>
  <div class="card stack" style="gap:12px">
   <h3 style="margin:0">${isNew?"Bu notu hangi kategoriye ekleyelim?":"Kategori"}</h3>
   ${N.shared&&N.fromPend?`<p class="small mut" style="margin:0">Samsung Notes'a gönderirken seçtiğin kategori işaretli; değiştirebilirsin.</p>`:""}
   <div class="cats" id="ncats">${catButtons(m.sec,m.lvl)}</div>
   <div class="formgrid" style="margin:0">
    <label class="f">Konu (isteğe bağlı)<select id="ntid">${topicOpts(m.sec,m.tid)}</select></label>
    <label class="f">Başlık<input type="text" id="ntitle" value="${esc(m.title||"")}" placeholder="ör. Newton yasaları özet"></label>
   </div>
  </div>
  <div class="nedit">
   <div class="card stack" style="gap:12px">
    <div class="xh"><h3 style="margin:0">Sayfalar</h3><span class="small mut" id="npcount"></span></div>
    <div class="npages" id="npages"><p class="mut small" id="nload">${N.shared?"Paylaşılan not yükleniyor…":"Henüz sayfa yok."}</p></div>
    <div class="row"><label class="btn ghost sm" style="cursor:pointer">+ Görsel / PDF ekle<input type="file" accept="image/*,application/pdf" multiple id="nfile" hidden></label></div>
   </div>
   <div class="card stack" style="gap:12px;align-self:start">
    <label class="f">Yazılı not<textarea id="ntext" rows="8" placeholder="İstersen buraya da yazabilirsin; Samsung Notes'tan metin olarak paylaşırsan buraya gelir.">${esc(m.text||"")}</textarea></label>
    <div class="row">
     <button class="btn" data-nsave="1">Kaydet</button>
     <button class="btn ghost" data-nsamsung="1">✎ Samsung Notes'ta yaz</button>
     ${isNew?`<button class="btn warn" data-ndiscard="1">Vazgeç</button>`:`<button class="btn warn" data-ndel="1">Sil</button>`}
    </div>
    <span class="msg" id="nmsg"></span>
    <p class="small mut" style="margin:0">Samsung Notes'ta yazdıktan sonra notu <b>Paylaş → Görüntü dosyası / PDF / Metin → ÖABT Takip</b> ile geri gönder. ${isNew?"":"Bu nota eklemek istersen gelen ekranda “Mevcut nota ekle”yi seç."}</p>
   </div>
  </div>
 </div></section>`;
}
const catButtons=(sec,lvl)=>{
 const groups=[["ÖABT",CATS.filter(c=>SPLIT.includes(c.sec)||["yer","ast","cev"].includes(c.sec))],["AGS",CATS.filter(c=>c.sec&&SECS[c.sec]?.ex==="ags")],["",[{sec:"",lvl:""}]]];
 return groups.map(([g,cs])=>`<div class="catg">${g?`<span class="small mut">${g}</span>`:""}<div class="row">${cs.map(c=>`<button data-ncat="${catKey(c.sec,c.lvl)}" class="${sec!=null&&catKey(sec,lvl)===catKey(c.sec,c.lvl)?"on":""}">${esc(catName(c.sec,c.lvl))}</button>`).join("")}</div></div>`).join("");
};
const topicOpts=(sec,cur)=>`<option value="">— konu seç</option>`+(SECS[sec]?.t||[]).map((n,i)=>`<option value="${sec+i}" ${cur===sec+i?"selected":""}>${esc(n)}</option>`).join("");
function drawPages(){
 const box=$("#npages");if(!box||!N)return;
 box.innerHTML=N.pages.length?N.pages.map((p,i)=>`<figure class="npage"><img src="${p.src}" alt="Sayfa ${i+1}" data-nview="${i}"><figcaption class="row"><span class="small mut">Sayfa ${i+1}</span>${i>0?`<button class="x" data-nup="${i}" title="Yukarı taşı">↑</button>`:""}<button class="x" data-nrm="${i}" title="Sayfayı kaldır">×</button></figcaption></figure>`).join(""):`<p class="mut small">Henüz sayfa yok.</p>`;
 const c=$("#npcount");if(c)c.textContent=N.pages.length?`${N.pages.length} sayfa`:"";
}
export async function mountNot(){
 if(!N)return;const me=N;
 if(N.shared){try{await loadShared();}catch(e){flash("nmsg","Paylaşılan not okunamadı: "+e.message,true)}}
 else if(!N.isNew&&N.meta.pages){try{for(let i=0;i<N.meta.pages;i++){const d=await loadImg(pageKey(N.id,i));if(N!==me)return;if(d?.img)N.pages.push({src:d.img,key:pageKey(N.id,i)})}}catch(e){flash("nmsg","Sayfalar yüklenemedi: "+e.message,true)}}
 if(N===me)drawPages();
}
/* ---- paylaşımla gelenler ---- */
async function sharedFiles(){
 const c=await caches.open("ags-share");const metaR=await c.match("shared-meta");
 const meta=metaR?await metaR.json():{n:0,title:"",text:""};
 const files=[];for(let i=0;i<(meta.n||0);i++){const r=await c.match("shared-"+i);if(r)files.push(await r.blob())}
 if(!meta.n){const r=await c.match("shared-image");if(r)files.push(await r.blob())}
 return {meta,files,c};
}
async function clearShared(c){c=c||await caches.open("ags-share");const ks=await c.keys();await Promise.all(ks.map(k=>c.delete(k)))}
async function loadShared(){
 const {meta,files,c}=await sharedFiles();
 const txt=String(meta.text||"").trim();
 for(const f of files){
  if((f.type||"").startsWith("text/")){const t=stripHead(await f.text());N.meta.text=[N.meta.text,t].filter(Boolean).join("\n\n")}
  else await addFile(f);
 }
 const tx=stripHead(txt);if(tx)N.meta.text=[N.meta.text,tx].filter(Boolean).join("\n\n");
 const ta=$("#ntext");if(ta)ta.value=N.meta.text||"";
 if(meta.title&&!$("#ntitle").value)$("#ntitle").value=stripHead(meta.title);
 await clearShared(c);
 if(!files.length&&!txt)flash("nmsg","Paylaşılan içerik bulunamadı. “+ Görsel / PDF ekle” ile seçebilirsin.",true);
}
const stripHead=t=>String(t||"").split("\n").filter(l=>!/^\s*📒/.test(l)).join("\n").trim();
const loadImage=src=>new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=()=>rej(new Error("görsel açılamadı"));i.src=src});
function toJpeg(source,w,h){
 let max=1400,q=.78,out="";
 for(let k=0;k<5;k++){const s=Math.min(1,max/w),c=document.createElement("canvas");c.width=Math.round(w*s);c.height=Math.round(h*s);
  const x=c.getContext("2d");x.fillStyle="#fff";x.fillRect(0,0,c.width,c.height);x.drawImage(source,0,0,c.width,c.height);
  out=c.toDataURL("image/jpeg",q);if(out.length<850000)break;max*=.8;q-=.08}
 return out;
}
async function addFile(f){
 if(f.type==="application/pdf"||/\.pdf$/i.test(f.name||"")){await addPdf(f);return}
 const u=URL.createObjectURL(f);try{const im=await loadImage(u);N.pages.push({src:toJpeg(im,im.naturalWidth,im.naturalHeight),dirty:true})}finally{URL.revokeObjectURL(u)}
 drawPages();
}
let pdfjs=null;
async function addPdf(f){
 flash("nmsg","PDF sayfalara çevriliyor…");
 if(!pdfjs){pdfjs=await import("https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.min.mjs");pdfjs.GlobalWorkerOptions.workerSrc="https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.worker.min.mjs"}
 const doc=await pdfjs.getDocument({data:await f.arrayBuffer()}).promise;
 const n=Math.min(doc.numPages,30);
 for(let i=1;i<=n;i++){const pg=await doc.getPage(i);const v0=pg.getViewport({scale:1}),sc=Math.min(2.5,1400/v0.width),v=pg.getViewport({scale:sc});
  const c=document.createElement("canvas");c.width=Math.round(v.width);c.height=Math.round(v.height);
  const x=c.getContext("2d");x.fillStyle="#fff";x.fillRect(0,0,c.width,c.height);await pg.render({canvasContext:x,viewport:v}).promise;
  N.pages.push({src:toJpeg(c,c.width,c.height),dirty:true});drawPages()}
 flash("nmsg",doc.numPages>30?`İlk 30 sayfa eklendi (${doc.numPages} sayfa vardı).`:`${n} sayfa eklendi.`);
}
async function thumbOf(src){const im=await loadImage(src);const w=360,s=w/im.naturalWidth,c=document.createElement("canvas");c.width=w;c.height=Math.round(im.naturalHeight*s);c.getContext("2d").drawImage(im,0,0,c.width,c.height);return c.toDataURL("image/jpeg",.6)}
async function nSave(){
 const m=N.meta;
 if(m.sec==null){flash("nmsg","Önce bir kategori seç.",true);$("#ncats")?.scrollIntoView({behavior:"smooth",block:"center"});return}
 m.tid=$("#ntid").value;m.title=$("#ntitle").value.trim();m.text=$("#ntext").value;
 flash("nmsg","Kaydediliyor…");
 try{
  // sayfalar: sırası değiştiyse ya da yeniyse yeniden yaz
  const old=+(DB.MYNOTES[N.id]?.pages||0);
  for(let i=0;i<N.pages.length;i++){const p=N.pages[i],key=pageKey(N.id,i);if(p.dirty||p.key!==key){await saveImg(key,{img:p.src});p.key=key;p.dirty=false}}
  for(let i=N.pages.length;i<old;i++)await saveImg(pageKey(N.id,i),null).catch(()=>{});
  const thumb=N.pages[0]?await thumbOf(N.pages[0].src):"";
  const meta={sec:m.sec,lvl:SPLIT.includes(m.sec)?m.lvl||"":"",tid:m.tid,title:m.title,text:m.text,pages:N.pages.length,thumb,date:m.date||today(),at:m.at||Date.now(),upd:Date.now()};
  putIn("MYNOTES",N.id,meta,false);ls.set(PEND,null);
  nf.sec=null;location.hash="#notlarim";
 }catch(e){flash("nmsg","Kaydedilemedi: "+(e.code||e.message),true)}
}
async function sendToSamsung(){
 const m=N.meta;
 if(m.sec==null){flash("nmsg","Önce kategoriyi seç; not geri geldiğinde bu kategori hazır işaretli olur.",true);return}
 m.title=$("#ntitle").value.trim();m.tid=$("#ntid").value;
 const head=`📒 ${catName(m.sec,m.lvl)}${m.tid?" — "+topicName(m.tid):""}`;
 ls.set(PEND,{sec:m.sec,lvl:m.lvl,tid:m.tid,title:m.title,at:Date.now(),id:N.isNew?null:N.id});
 if(!navigator.share){flash("nmsg","Bu cihazın tarayıcısı paylaşımı desteklemiyor. Tablette uygulamadan dene.",true);return}
 try{await navigator.share({title:m.title||head,text:`${head}\n${m.title?m.title+"\n":""}\n`});flash("nmsg","Samsung Notes'ta yazıp bitirince Paylaş → Görüntü dosyası → ÖABT Takip.")}
 catch(e){if(e.name!=="AbortError")flash("nmsg","Paylaşım açılamadı: "+e.message,true)}
}

/* ---------- paylaşım seçici (#paylas) ---------- */
export function vPaylas(){
 const pend=ls.get(PEND);const fresh=pend&&Date.now()-pend.at<12*3600e3?pend:null;
 return `<section class="band"><div class="wrap stack" style="gap:18px;max-width:900px">
  <h2 style="margin:0">Paylaşılan içerik geldi</h2>
  <div class="card" id="shprev"><p class="mut small" style="margin:0">Yükleniyor…</p></div>
  <h3 style="margin:0">Nereye ekleyelim?</h3>
  <div class="shchoose">
   <a class="panel ${fresh?"hl":""}" href="#not/yeni?shared=1"><b>📒 Notlarıma ekle</b><span class="small mut">${fresh?`Önerilen kategori: ${esc(catName(fresh.sec,fresh.lvl))}`:"Kategoriyi sonraki ekranda seçeceksin."}</span></a>
   ${fresh?.id&&DB.MYNOTES[fresh.id]?`<a class="panel" href="#not/${fresh.id}" data-shappend="${fresh.id}"><b>➕ Mevcut nota ekle</b><span class="small mut">${esc(DB.MYNOTES[fresh.id].title||"Başlıksız not")}</span></a>`:""}
   <a class="panel" href="#yanlis/yeni?shared=1" id="shwrong"><b>✗ Yanlış defterine ekle</b><span class="small mut">Soru görseli olarak; kalemle üzerine yazabilirsin.</span></a>
  </div>
  <button class="upto" data-shcancel="1">Hiçbirine ekleme, sil</button>
 </div></section>`;
}
export async function mountPaylas(){
 try{const {meta,files}=await sharedFiles();const box=$("#shprev");if(!box)return;
  const imgs=files.filter(f=>(f.type||"").startsWith("image/")),pdf=files.filter(f=>f.type==="application/pdf"),txt=files.filter(f=>(f.type||"").startsWith("text/"));
  const urls=imgs.slice(0,4).map(f=>URL.createObjectURL(f));
  box.innerHTML=`<div class="row" style="gap:10px">${urls.map(u=>`<img src="${u}" alt="" style="height:120px;border-radius:8px;border:1px solid var(--line)">`).join("")}</div>
   <p class="small mut" style="margin:8px 0 0">${[imgs.length?imgs.length+" görsel":"",pdf.length?pdf.length+" PDF":"",txt.length||meta.text?"metin":""].filter(Boolean).join(" · ")||"İçerik bulunamadı"}</p>`;
  if(!imgs.length){const w=$("#shwrong");if(w)w.style.display="none"}
 }catch(e){}
}
async function appendShared(id){
 // mevcut nota ekle: editörü aç, paylaşılanları sona ekle
 location.hash="#not/"+id+"?append=1";
}
export async function mountAppend(){
 if(!N||N.isNew)return;
 try{const {meta,files,c}=await sharedFiles();for(const f of files){if((f.type||"").startsWith("text/")){N.meta.text=[N.meta.text,stripHead(await f.text())].filter(Boolean).join("\n\n")}else await addFile(f)}
  const tx=stripHead(meta.text);if(tx)N.meta.text=[N.meta.text,tx].filter(Boolean).join("\n\n");
  const ta=$("#ntext");if(ta)ta.value=N.meta.text||"";await clearShared(c);flash("nmsg","Paylaşılanlar eklendi; kaydetmeyi unutma.")}catch(e){flash("nmsg","Eklenemedi: "+e.message,true)}
}

/* ---------- olaylar ---------- */
export const liveNotes=v=>v==="not"||v==="paylas";
export async function afterNotes(v,r){
 if(v==="not"){await mountNot();if(r.q.get("append")==="1")mountAppend()}
 if(v==="paylas")mountPaylas();
}
document.addEventListener("click",async e=>{
 const b=e.target.closest("button,[data-shappend],img[data-nview]");if(!b)return;const d=b.dataset;
 if(d.nsec!=null){nf.sec=d.nsec==="*"?null:d.nsec==="_"?"":d.nsec;ctx.rerender();return}
 if(d.ndelc){if(d.arm){const n=DB.MYNOTES[d.ndelc];putIn("MYNOTES",d.ndelc,null);for(let i=0;i<(n?.pages||0);i++)saveImg(pageKey(d.ndelc,i),null).catch(()=>{});ctx.rerender()}else{d.arm=1;b.textContent="Emin misin?"}return}
 if(!N&&!d.shcancel&&!d.shappend)return;
 if(d.ncat!=null){const[sec,lvl]=d.ncat.split("|");N.meta.sec=sec;N.meta.lvl=lvl;document.querySelectorAll("[data-ncat]").forEach(x=>x.classList.toggle("on",x===b));
  const t=$("#ntid");if(t){t.innerHTML=topicOpts(sec,"");N.meta.tid=""}return}
 if(d.nsave){nSave();return}
 if(d.nsamsung){sendToSamsung();return}
 if(d.ndiscard){N=null;await clearShared().catch(()=>{});location.hash="#notlarim";return}
 if(d.ndel){if(d.arm){const n=DB.MYNOTES[N.id];putIn("MYNOTES",N.id,null);for(let i=0;i<(n?.pages||0);i++)saveImg(pageKey(N.id,i),null).catch(()=>{});location.hash="#notlarim"}else{d.arm=1;b.textContent="Emin misin? Sil"}return}
 if(d.nrm!=null){N.pages.splice(+d.nrm,1);N.pages.forEach(p=>p.dirty=true);drawPages();return}
 if(d.nup!=null){const i=+d.nup;[N.pages[i-1],N.pages[i]]=[N.pages[i],N.pages[i-1]];N.pages.forEach(p=>p.dirty=true);drawPages();return}
 if(d.nview!=null){const w=window.open();if(w){w.document.write(`<title>Sayfa</title><body style="margin:0;background:#111"><img src="${N.pages[+d.nview].src}" style="width:100%">`)}return}
 if(d.shcancel){await clearShared().catch(()=>{});location.hash="#notlarim";return}
 if(d.shappend){e.preventDefault();appendShared(d.shappend);return}
});
document.addEventListener("change",async e=>{
 const el=e.target;if(!N)return;
 if(el.id==="nfile"&&el.files.length){try{for(const f of el.files)await addFile(f);flash("nmsg","")}catch(err){flash("nmsg",err.message,true)}el.value="";return}
 if(el.id==="ntid"){N.meta.tid=el.value;return}
});
