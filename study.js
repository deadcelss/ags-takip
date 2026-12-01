// Tablet için: test modu (dijital optik), yanlış defteri (görsel + kalem), pomodoro, ekranı açık tutma
import {EX,SECS,topicName} from "./data.js";
import * as U from "./util.js";
import {DB,INC,setState,putIn,saveImg,loadImg,newId} from "./store.js?v=5";
const {esc,addD,fmt,nf,fmtT,ymd}=U;
const $=s=>document.querySelector(s);
const today=()=>ymd(new Date());
let ctx={};
export const initStudy=c=>{ctx=c};
const ls={get(k){try{return JSON.parse(localStorage.getItem(k)||"null")}catch(e){return null}},set(k,v){try{v==null?localStorage.removeItem(k):localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const OPTS=["A","B","C","D","E"];
const WHY={bilgi:"Bilgi eksikliği",islem:"İşlem hatası",dikkat:"Dikkat / yanlış okuma",sure:"Süre yetmedi"};
const RVD=[1,7,30];
const secName=s=>SECS[s]?.n||"";
const secOptions=(cur,withEmpty)=>(withEmpty?`<option value="">— ders seç</option>`:"")+EX.map(x=>`<optgroup label="${x.name}">${x.secs.map(s=>`<option value="${s.id}" ${s.id===cur?"selected":""}>${esc(s.n)}</option>`).join("")}</optgroup>`).join("");
const topicOptions=(sec,cur)=>`<option value="">— konu seç (isteğe bağlı)</option>`+(SECS[sec]?.t||[]).map((n,i)=>`<option value="${sec+i}" ${cur===sec+i?"selected":""}>${esc(n)}</option>`).join("");

/* ================= Ekranı açık tutma + uyarı sesi ================= */
let wl=null;
async function wakeSync(){
 const need=(P.run||(T&&T.rs&&T.stage==="run"))&&document.visibilityState==="visible";
 try{if(need&&!wl&&navigator.wakeLock){wl=await navigator.wakeLock.request("screen");wl.addEventListener("release",()=>{wl=null})}
  else if(!need&&wl){const w=wl;wl=null;await w.release()}}catch(e){}
}
document.addEventListener("visibilitychange",wakeSync);
function alarm(){
 try{navigator.vibrate&&navigator.vibrate([300,150,300,150,600])}catch(e){}
 try{const a=new (window.AudioContext||window.webkitAudioContext)();[0,.45,.9].forEach(t=>{const o=a.createOscillator(),g=a.createGain();o.frequency.value=880;o.connect(g);g.connect(a.destination);
  g.gain.setValueAtTime(.0001,a.currentTime+t);g.gain.exponentialRampToValueAtTime(.35,a.currentTime+t+.02);g.gain.exponentialRampToValueAtTime(.0001,a.currentTime+t+.35);o.start(a.currentTime+t);o.stop(a.currentTime+t+.4)})}catch(e){}
}

/* ================= Pomodoro ================= */
const PK="agsTakip.pomo";
const PMODE={w:"Çalışma",s:"Kısa mola",l:"Uzun mola"};
const pcfg=()=>({w:25,s:5,l:15,n:4,...(DB.SET.pomo||{})});
const pdur=m=>Math.round(pcfg()[m]*60);
let P={mode:"w",run:false,end:0,left:null,cyc:0,last:0,pend:0,day:today(),...(ls.get(PK)||{})};
if(P.day!==today()){P.cyc=0;P.day=today()}
const psave=()=>ls.set(PK,P);
const prem=()=>P.run?Math.max(0,(P.end-Date.now())/1000):(P.left??pdur(P.mode));
function pflush(){if(P.pend>=1){const s=Math.round(P.pend);P.pend=0;setState({[`logs.${today()}.ps`]:INC(s)})}psave()}
function pstart(){const r=prem();P.end=Date.now()+r*1000;P.run=true;P.last=Date.now();P.left=null;psave();wakeSync();pui()}
function ppause(){if(!P.run)return;paccount();P.left=prem();P.run=false;pflush();wakeSync();pui()}
function paccount(){const now=Date.now();if(P.run&&P.mode==="w")P.pend+=Math.max(0,(Math.min(now,P.end)-P.last)/1000);P.last=now}
function pnext(done){
 if(P.mode==="w"&&done)P.cyc++;
 P.mode=P.mode==="w"?(P.cyc>0&&P.cyc%pcfg().n===0?"l":"s"):"w";
 P.run=false;P.left=pdur(P.mode);P.day=today();pflush();wakeSync();pui();
}
function ptick(){
 if(!P.run)return;paccount();if(P.pend>=60)pflush();
 if(prem()<=0){P.run=false;pflush();alarm();
  const was=P.mode;pnext(true);
  const m=$("#pmsg");if(m)m.textContent=was==="w"?"Çalışma bitti, mola zamanı.":"Mola bitti, hazır olunca başlat.";
  if(document.visibilityState!=="visible"&&"Notification" in window&&Notification.permission==="granted"){try{new Notification(was==="w"?"Mola zamanı":"Mola bitti",{body:"ÖABT Takip",icon:"icons/icon-192.png"})}catch(e){}}
 }
}
function pui(){
 const big=$("#pbig");if(big){big.textContent=fmtT(prem());
  document.querySelectorAll("[data-pmode]").forEach(b=>b.classList.toggle("on",b.dataset.pmode===P.mode));
  const tg=$("#ptg");if(tg)tg.textContent=P.run?"Duraklat":prem()<pdur(P.mode)?"Devam et":"Başlat";
  const dots=$("#pdots");if(dots){const n=pcfg().n,k=P.cyc%n||(P.cyc&&P.mode==="l"?n:0);dots.innerHTML=Array.from({length:n},(_,i)=>`<i class="${i<k?"on":""}"></i>`).join("")+` <span class="small mut">bugün ${P.cyc} pomodoro</span>`}
  const ring=$("#pring");if(ring){const f=1-prem()/pdur(P.mode);ring.style.setProperty("--p",Math.max(0,Math.min(1,f)))}
 }
 chip();
}
function chip(){
 const c=$("#pchip");if(!c)return;
 let t="";
 if(T&&T.stage==="run"){const e=tEl();t=`📝 ${fmtT(T.lim?Math.max(0,T.lim-e):e)}${T.rs?"":" ❚❚"}`;c.href="#test"}
 else if(P.run||prem()<pdur(P.mode)){t=`${P.mode==="w"?"🍅":"☕"} ${fmtT(prem())}${P.run?"":" ❚❚"}`;c.href="#calis"}
 c.hidden=!t;c.textContent=t;
}

/* ================= Test modu ================= */
const TK="agsTakip.test";
let T=ls.get(TK);
const tsave=()=>ls.set(TK,T);
const tEl=()=>T?T.acc+(T.rs?(Date.now()-T.rs)/1000:0):0;
const DENEME={ags:{n:80,lim:110,name:"MEB-AGS",t:"AGS"},oabt:{n:50,lim:90,name:"ÖABT Fen Bilimleri",t:"ÖABT"}};
let setup={kind:"konu",sec:"fiz",tid:"",n:20,name:"",lim:"",dex:"oabt"};
function tStart(){
 const id="t"+newId();
 if(setup.kind==="deneme"){const d=DENEME[setup.dex];
  T={id,kind:"deneme",ex:setup.dex,sec:"",tid:"",name:setup.name||d.name+" denemesi",n:d.n,lim:d.lim*60};}
 else{const n=Math.max(1,Math.min(200,+setup.n||20));
  T={id,kind:"konu",ex:SECS[setup.sec]?.ex||"oabt",sec:setup.sec,tid:setup.tid,name:setup.name||(setup.tid?topicName(setup.tid):secName(setup.sec))+" testi",n,lim:(+setup.lim||0)*60}}
 Object.assign(T,{acc:0,rs:Date.now(),ans:Array(T.n).fill(""),tm:Array(T.n).fill(0),fl:Array(T.n).fill(0),lastE:0,stage:"run",date:today(),key:"",self:false,ok:Array(T.n).fill(1),warned:0});
 tsave();wakeSync();location.hash="#test";
}
function tToggleRun(){if(!T)return;if(T.rs){T.acc=tEl();T.rs=null}else T.rs=Date.now();tsave();wakeSync();ctx.rerender()}
function tMark(i,o){
 if(!T||T.stage!=="run")return;
 if(!T.rs){T.rs=Date.now()}
 const e=tEl();T.tm[i]+=Math.max(0,e-T.lastE);T.lastE=e;
 T.ans[i]=T.ans[i]===o?"":o;tsave();
 const row=$("#oq-"+i);if(row){row.querySelectorAll("[data-oa]").forEach(b=>b.classList.toggle("on",b.dataset.oa===`${i}:${T.ans[i]}`));row.classList.toggle("done",!!T.ans[i])}
 const c=$("#tcount");if(c)c.textContent=T.ans.filter(Boolean).length;
}
function tFlag(i){T.fl[i]=T.fl[i]?0:1;tsave();$("#oq-"+i)?.classList.toggle("fl",!!T.fl[i])}
function tTick(){
 if(!T||T.stage!=="run")return;const e=tEl(),el=$("#tclock");
 if(el){el.textContent=fmtT(T.lim?Math.max(0,T.lim-e):e);el.classList.toggle("late",!!T.lim&&T.lim-e<600)}
 if(T.lim&&e>=T.lim&&!T.warned){T.warned=1;tsave();alarm();const b=$("#tbanner");if(b)b.innerHTML=`<div class="pin">Süre doldu. İstersen devam edebilirsin; sonuçta süre aşımı görünür.</div>`}
}
const parseKey=s=>String(s||"").toLocaleUpperCase("tr").replace(/[^A-E]/g,"");
function tGrade(){
 const key=parseKey(T.key);let D=0,Y=0,B=0;const res=[];
 for(let i=0;i<T.n;i++){const a=T.ans[i];
  if(!a){B++;res.push("B");continue}
  const ok=T.self?!!T.ok[i]:a===key[i];
  ok?(D++,res.push("D")):(Y++,res.push("Y"))}
 return {D,Y,B,res:res.join(""),key:T.self?"":key,net:D-Y/4};
}
function tFinish(){
 if(!T.self){const k=parseKey(T.key);if(k.length<T.n){ctx.flash("kmsg2",`Anahtarda ${k.length} harf var, ${T.n} gerekli. Bilmediğin yerlere herhangi bir harf koyma; tüm anahtarı gir ya da “Kendim işaretleyeceğim”i seç.`,true);return}}
 const g=tGrade(),dur=Math.round(T.acc);
 const rec={at:Date.now(),date:T.date,kind:T.kind,ex:T.ex,sec:T.sec,tid:T.tid,name:T.name,n:T.n,lim:T.lim,dur,ans:T.ans.map(a=>a||"-").join(""),key:g.key,res:g.res,tm:T.tm.map(x=>Math.round(x)),fl:T.fl.join(""),D:g.D,Y:g.Y,B:g.B,net:Math.round(g.net*100)/100};
 putIn("TESTS",T.id,rec,false);
 const f={[`logs.${today()}.q`]:INC(T.n),[`logs.${today()}.ts`]:INC(dur)};
 if(T.kind==="deneme"){const d=DENEME[T.ex];f.exams=[...DB.S.exams,{id:T.id,d:T.date,t:d.t,name:T.name.slice(0,80),D:g.D,Y:g.Y}]}
 setState(f);
 if(T.kind==="konu"&&T.tid){const t=ctx.tp(T.tid);t.q+=T.n;t.d+=g.D;t.s[1]=1;ctx.saveTopic(T.tid,t)}
 const id=T.id;T=null;tsave();wakeSync();location.hash="#test/r/"+id;
}

/* ---- görünümler ---- */
export function vCalis(){
 const tests=Object.entries(DB.TESTS).map(([id,t])=>({id,...t})).sort((a,b)=>b.at-a.at).slice(0,12);
 const c=pcfg(),pm=Math.round((+DB.S.logs[today()]?.ps||0)/60);
 return `<section class="band"><div class="wrap stack" style="gap:24px">
  <div class="cols">
   <div class="card stack" style="gap:14px">
    <div class="xh"><h3 style="margin:0">Pomodoro</h3><span class="small mut">bugün ${pm} dk odak</span></div>
    <div class="seg" style="margin:0">${Object.entries(PMODE).map(([k,n])=>`<button data-pmode="${k}" class="${P.mode===k?"on":""}">${n}</button>`).join("")}</div>
    <div class="pring" id="pring"><b id="pbig" class="num">${fmtT(prem())}</b></div>
    <div class="row" style="justify-content:center"><button class="btn" id="ptg" data-ptg="1">Başlat</button><button class="btn ghost" data-pskip="1">Atla ›</button><button class="btn ghost" data-preset="1">Sıfırla</button></div>
    <div class="row" id="pdots" style="justify-content:center"></div>
    <span class="msg" id="pmsg" style="text-align:center"></span>
    <details><summary class="small mut">Süreler ve bildirim</summary>
     <form class="formgrid" data-form="pomo">
      <label class="f">Çalışma (dk)<input type="number" min="1" name="w" value="${c.w}"></label><label class="f">Kısa mola (dk)<input type="number" min="1" name="s" value="${c.s}"></label>
      <label class="f">Uzun mola (dk)<input type="number" min="1" name="l" value="${c.l}"></label><label class="f">Kaç çalışmada bir uzun mola<input type="number" min="1" name="n" value="${c.n}"></label>
      <div class="row" style="grid-column:1/-1"><button class="btn sm" type="submit">Kaydet</button>${"Notification" in window&&Notification.permission!=="granted"?`<button class="btn ghost sm" type="button" data-pnotif="1">Bitince bildirim gönder</button>`:""}</div>
     </form>
    </details>
    <p class="small mut" style="margin:0">Sayaç çalışırken ekran kapanmaz. Çalışma süreleri o günün kaydına kendiliğinden eklenir.</p>
   </div>
   <div class="card stack" style="gap:14px">
    <h3 style="margin:0">Test çöz</h3>
    ${T?`<div class="pin">Yarım kalan bir test var: <b>${esc(T.name)}</b> (${T.ans.filter(Boolean).length}/${T.n}). <a href="#test">Devam et</a> · <button class="upto" data-tcancel="1">iptal et</button></div>`:""}
    <div class="seg" style="margin:0"><button data-tkind="konu" class="${setup.kind==="konu"?"on":""}">Konu testi</button><button data-tkind="deneme" class="${setup.kind==="deneme"?"on":""}">Deneme</button></div>
    ${setup.kind==="konu"?`
     <div class="formgrid" style="margin:0">
      <label class="f">Ders<select data-ts="sec">${secOptions(setup.sec)}</select></label>
      <label class="f">Konu<select data-ts="tid" id="tsTid">${topicOptions(setup.sec,setup.tid)}</select></label>
      <label class="f">Soru sayısı<input type="number" min="1" max="200" inputmode="numeric" data-ts="n" value="${setup.n}"></label>
      <label class="f">Süre sınırı (dk, isteğe bağlı)<input type="number" min="0" inputmode="numeric" data-ts="lim" value="${setup.lim}"></label>
      <label class="f" style="grid-column:1/-1">Kitap / test adı<input type="text" data-ts="name" value="${esc(setup.name)}" placeholder="ör. 3D Fizik — Test 4"></label>
     </div>
     <div class="row small">${[10,12,13,16,20,24,30,40].map(n=>`<button class="btn ghost sm" data-tn="${n}">${n}</button>`).join("")}</div>`
    :`<div class="stack" style="gap:8px">${Object.entries(DENEME).map(([k,d])=>`<label class="opt"><input type="radio" name="dex" data-ts="dex" value="${k}" ${setup.dex===k?"checked":""}> <span><b>${d.name}</b><br><span class="small mut">${d.n} soru · ${d.lim} dakika (gerçek sınav süresi)</span></span></label>`).join("")}
      <label class="f">Deneme adı<input type="text" data-ts="name" value="${esc(setup.name)}" placeholder="ör. Yayın X — 3. deneme"></label></div>`}
    <button class="btn" data-tstart="1" ${T?"disabled":""}>Başla</button>
    <p class="small mut" style="margin:0">Bitirince cevap anahtarını girersin; net, konudaki soru/doğru sayısı ve günün kaydı kendiliğinden güncellenir.</p>
   </div>
  </div>
  <div class="card"><h3>Son testler</h3>
   ${tests.length?`<div class="scroll"><table><thead><tr><th>Tarih</th><th>Test</th><th class="n">D</th><th class="n">Y</th><th class="n">B</th><th class="n">Net</th><th class="n">Süre</th></tr></thead><tbody>
    ${tests.map(t=>`<tr><td style="white-space:nowrap">${fmt(t.date)}</td><td><a href="#test/r/${t.id}">${esc(t.name)}</a>${t.tid?`<br><span class="small mut">${esc(topicName(t.tid))}</span>`:""}</td><td class="n">${t.D}</td><td class="n">${t.Y}</td><td class="n">${t.B}</td><td class="n"><b>${nf(t.net)}</b></td><td class="n">${fmtT(t.dur)}</td></tr>`).join("")}
   </tbody></table></div>`:`<p class="mut" style="margin:0">Henüz test çözmedin.</p>`}
  </div>
 </div></section>`;
}
export function vTest(args){
 if(args[0]==="r")return vResult(args[1]);
 if(!T)return `<section class="band"><div class="wrap"><p>Devam eden test yok. <a href="#calis">Yeni test başlat</a></p></div></section>`;
 if(T.stage==="key")return vKey();
 const e=tEl();
 return `<section class="band" style="padding-top:18px"><div class="wrap stack" style="gap:14px">
  <div class="trun-h">
   <div><b>${esc(T.name)}</b><br><span class="small mut">${T.tid?esc(topicName(T.tid))+" · ":""}<span id="tcount">${T.ans.filter(Boolean).length}</span>/${T.n} işaretli</span></div>
   <span class="tclock num" id="tclock">${fmtT(T.lim?Math.max(0,T.lim-e):e)}</span>
   <div class="row"><button class="btn ${T.rs?"ghost":""}" data-trun="1">${T.rs?"❚❚ Duraklat":"▶ Devam"}</button><button class="btn" data-tend="1">Bitir</button></div>
  </div>
  <div id="tbanner">${T.lim&&e>=T.lim?`<div class="pin">Süre doldu. İstersen devam edebilirsin.</div>`:""}</div>
  ${T.rs?"":`<div class="pin">Duraklatıldı. Bir şık işaretlersen sayaç kaldığı yerden devam eder.</div>`}
  <div class="optik">${T.ans.map((a,i)=>`<div class="oq ${a?"done":""} ${T.fl[i]?"fl":""}" id="oq-${i}"><b>${i+1}</b>${OPTS.map(o=>`<button data-oa="${i}:${o}" class="${a===o?"on":""}">${o}</button>`).join("")}<button class="flag" data-ofl="${i}" title="Emin değilim" aria-label="${i+1}. soruyu işaretle">?</button></div>`).join("")}</div>
  <p class="small mut">Aynı şıkka tekrar dokunursan işaret kalkar. <b>?</b> ile emin olmadığın soruları işaretle; sonuçta ayrıca görünür. Soru başına süre, işaretlemeler arasındaki zamandan hesaplanır.</p>
  <div><button class="upto" data-tcancel="1">Testi iptal et</button></div>
 </div></section>`;
}
function vKey(){
 const answered=T.ans.filter(Boolean).length,k=parseKey(T.key);
 return `<section class="band"><div class="wrap stack" style="gap:16px;max-width:900px">
  <div class="small"><a href="#calis">Çalış</a> ›</div>
  <h2 style="margin:0">${esc(T.name)} · sonuç</h2>
  <p class="mut" style="margin:0">${answered}/${T.n} soru işaretli · süre ${fmtT(T.acc)}${T.lim?` / ${fmtT(T.lim)}`:""}</p>
  <div class="seg" style="margin:0"><button data-tself="0" class="${T.self?"":"on"}">Cevap anahtarı gir</button><button data-tself="1" class="${T.self?"on":""}">Kendim işaretleyeceğim</button></div>
  ${T.self?`<div class="card"><p class="small mut" style="margin-top:0">Hepsi doğru sayıldı; yanlış olanlara dokun.</p><div class="optik">${T.ans.map((a,i)=>a?`<div class="oq"><b>${i+1}</b><span class="mine">${a}</span><button data-tok="${i}" class="okb ${T.ok[i]?"d":"y"}">${T.ok[i]?"✓ Doğru":"✗ Yanlış"}</button></div>`:"").join("")}</div></div>`
  :`<div class="card stack" style="gap:8px"><label class="f">Cevap anahtarı (${T.n} harf; boşluk ve rakamlar yok sayılır)<textarea id="tkey" rows="3" placeholder="ör. BCADE ACDBE …" style="font:600 18px/1.6 'Space Grotesk',monospace;letter-spacing:.08em;text-transform:uppercase">${esc(T.key)}</textarea></label><span class="small mut" id="tkeyn">${k.length}/${T.n} harf</span></div>`}
  <div class="row"><button class="btn" data-tsave="1">Sonucu hesapla ve kaydet</button><button class="btn ghost" data-tback="1">‹ Teste dön</button><span class="msg" id="kmsg2"></span></div>
 </div></section>`;
}
function vResult(id){
 const t=DB.TESTS[id];if(!t)return `<section class="band"><div class="wrap"><p>Test bulunamadı. <a href="#calis">Çalış</a></p></div></section>`;
 const tm=t.tm||[],ans=t.ans||"",res=t.res||"",key=t.key||"",fl=t.fl||"";
 const avg=t.dur/Math.max(1,t.D+t.Y),slow=tm.map((s,i)=>[s,i]).filter(x=>ans[x[1]]!=="-"&&x[0]>=1).sort((a,b)=>b[0]-a[0]).slice(0,5);
 const added=new Set(Object.values(DB.WRONGS).filter(w=>w.src?.test===id).map(w=>w.src.q));
 const wrongIdx=[...res].map((r,i)=>r==="Y"?i:-1).filter(i=>i>=0);
 return `<section class="band"><div class="wrap stack" style="gap:18px">
  <div class="small"><a href="#calis">Çalış</a> ›</div>
  <div><h2 style="margin:0">${esc(t.name)}</h2><p class="mut" style="margin:6px 0 0">${fmt(t.date)}${t.tid?" · "+esc(topicName(t.tid)):""}${t.kind==="deneme"?" · deneme sonuçlarına eklendi":""}</p></div>
  <div class="hstats rs"><div><b>${nf(t.net)}</b><span>net</span></div><div><b>${t.D}/${t.Y}/${t.B}</b><span>doğru / yanlış / boş</span></div><div><b>${fmtT(t.dur)}</b><span>süre${t.lim?` (sınır ${fmtT(t.lim)})`:""}</span></div><div><b>${Math.round(avg)} sn</b><span>soru başına</span></div></div>
  <div class="card"><h3>Sorular</h3><div class="optik res">${[...res].map((r,i)=>`<div class="oq r${r} ${fl[i]==="1"?"fl":""}"><b>${i+1}</b><span class="mine">${ans[i]==="-"?"–":ans[i]}</span>${key?`<span class="small mut">${key[i]||""}</span>`:""}<span class="small mut">${tm[i]?Math.round(tm[i])+" sn":""}</span>${r==="Y"||fl[i]==="1"?(added.has(i)?`<span class="tag ok">defterde</span>`:`<a class="tag ac" href="#yanlis/yeni?t=${id}&q=${i}">+ deftere</a>`):""}</div>`).join("")}</div>
   <p class="small mut">Kırmızı yanlış, gri boş. <b>?</b> ile işaretlediklerin turuncu çerçeveli.</p></div>
  ${slow.length?`<div class="card"><h3>En uzun süren sorular</h3><p style="margin:0">${slow.map(([s,i])=>`${i+1}. soru · ${Math.round(s)} sn`).join(" · ")}</p></div>`:""}
  <div class="row">${wrongIdx.some(i=>!added.has(i))?`<button class="btn" data-tallw="${id}">Tüm yanlışları deftere ekle (${wrongIdx.filter(i=>!added.has(i)).length})</button>`:""}<a class="btn ghost" href="#calis">Yeni test</a><button class="btn warn" data-tdel="${id}">Sil</button></div>
  <p class="small mut">Silmek konu ve gün kayıtlarına eklenen sayıları geri almaz.</p>
 </div></section>`;
}

/* ================= Yanlış defteri ================= */
let wf={sec:"",st:"acik",tid:null,view:"konu"};
const wlist=()=>Object.entries(DB.WRONGS).map(([id,w])=>({id,...w}));
const newest=(a,b)=>(b.at||0)-(a.at||0)||(b.date||"").localeCompare(a.date||"");
const tIdx=t=>{const m=/(\d+)$/.exec(t||"");return m?+m[1]:999};
export const dueWrongs=()=>wlist().filter(w=>!w.done&&w.due&&w.due<=today()).sort((a,b)=>a.due<b.due?-1:1);
export function vYanlislar(args){
 if(args[0]==="tekrar")return vReview();
 const all=wlist(),open=all.filter(w=>!w.done),due=dueWrongs();
 const st=w=>wf.st==="all"||(wf.st==="acik"?!w.done:!!w.done);
 const inSt=all.filter(st);
 const order=[...Object.keys(SECS),""];
 const cnt=k=>inSt.filter(w=>(w.sec||"")===k).length;
 const secs=order.filter(k=>cnt(k)>0);
 if(wf.sec&&!secs.includes(wf.sec)){wf.sec="";wf.tid=null}
 const shown=wf.sec?[wf.sec]:secs;
 // seçili dersin konu çipleri
 const inSec=wf.sec?inSt.filter(w=>(w.sec||"")===wf.sec):[];
 const tids=[...new Set(inSec.map(w=>w.tid||""))].sort((a,b)=>tIdx(a)-tIdx(b));
 if(wf.tid!=null&&!tids.includes(wf.tid))wf.tid=null;
 const passT=w=>wf.tid==null||(w.tid||"")===wf.tid;
 const byWhy=Object.keys(WHY).map(k=>[k,open.filter(w=>(!wf.sec||(w.sec||"")===wf.sec)&&passT(w)&&w.why===k).length]),mx=Math.max(1,...byWhy.map(x=>x[1]));
 const card=(w,showSec)=>`<div class="wcard card"><a href="#yanlis/${w.id}" class="wlink">${w.thumb?`<img src="${w.thumb}" alt="" loading="lazy">`:`<div class="noimg">${w.src?.q!=null?`${w.src.q+1}. soru`:"Görsel yok"}</div>`}
    <div class="small">${showSec?`<span class="tag">${esc(secName(w.sec)||"Ders yok")}</span><br>`:""}<b>${esc(topicName(w.tid)||"Konu seçilmedi")}</b><br><span class="mut">${w.why?WHY[w.why]:"neden seçilmedi"} · ${fmt(w.date)}</span><br>${w.done?`<span class="tag ok">öğrenildi</span>`:w.due<=today()?`<span class="tag ac">tekrar zamanı</span>`:`<span class="mut">tekrar: ${fmt(w.due)}</span>`}</div></a>
    <div class="row wact"><a class="btn ghost sm" href="#yanlis/${w.id}">Düzenle</a><button class="btn warn sm" data-wdelc="${w.id}">Sil</button></div></div>`;
 const grid=(ws,showSec)=>`<div class="wgrid">${ws.map(w=>card(w,showSec)).join("")}</div>`;
 const secBlock=k=>{
  const ws=inSt.filter(w=>(w.sec||"")===k&&passT(w));if(!ws.length)return "";
  const head=`<h3 style="margin:0">${esc(k?secName(k):"Ders seçilmemiş")} <span class="small mut">${ws.length}</span></h3>`;
  if(!k)return `<section class="stack" style="gap:10px">${head}${grid(ws.sort(newest))}</section>`;
  const ts=[...new Set(ws.map(w=>w.tid||""))].sort((a,b)=>tIdx(a)-tIdx(b));
  return `<section class="stack" style="gap:12px">${head}${ts.map(t=>{const g=ws.filter(w=>(w.tid||"")===t).sort(newest);
   return `<div class="stack" style="gap:8px"><h4 class="lvl tsub">${t?`<a href="#konu/${t}">${esc(topicName(t))}</a>`:"Konu seçilmemiş"} <span class="small mut">${g.length} · son: ${fmt(g[0].date)}</span></h4>${grid(g)}</div>`}).join("")}</section>`;
 };
 const list=inSt.filter(w=>(!wf.sec||(w.sec||"")===wf.sec)&&passT(w)).sort(newest);
 return `<section class="band"><div class="wrap stack" style="gap:18px">
  <div class="row" style="justify-content:space-between;align-items:flex-end"><div><p class="mut" style="margin:0">${open.length} açık · ${all.length-open.length} öğrenildi</p></div>
   <div class="row">${due.length?`<a class="btn" href="#yanlislar/tekrar">Tekrara başla · ${due.length}</a>`:""}${open.length?`<a class="btn ghost" href="#karisik${wf.tid?"?tid="+wf.tid:""}">Karışık test</a>`:""}<a class="btn ${due.length?"ghost":""}" href="#yanlis/yeni">+ Yanlış ekle</a></div></div>
  <div class="row" style="gap:10px"><div class="seg" style="margin:0">${[["acik","Açık"],["done","Öğrenildi"],["all","Tümü"]].map(([k,n])=>`<button data-wst="${k}" class="${wf.st===k?"on":""}">${n}</button>`).join("")}</div>
   <div class="seg" style="margin:0"><button data-wview="konu" class="${wf.view==="konu"?"on":""}">Konulara göre</button><button data-wview="yeni" class="${wf.view==="yeni"?"on":""}">En yeniden eskiye</button></div></div>
  ${secs.length?`<div class="seg wsecs" style="margin:0"><button data-wsec="" class="${wf.sec?"":"on"}">Tüm dersler · ${inSt.length}</button>${secs.map(k=>`<button data-wsec="${k}" class="${wf.sec===k?"on":""}">${esc(k?secName(k):"Ders seçilmemiş")} · ${cnt(k)}</button>`).join("")}</div>`:""}
  ${wf.sec&&tids.length>1?`<div class="chips"><button data-wtid="*" class="${wf.tid==null?"on":""}">Tüm konular · ${inSec.length}</button>${tids.map(t=>`<button data-wtid="${t||"_"}" class="${wf.tid===t?"on":""}">${esc(topicName(t)||"Konu seçilmemiş")} · ${inSec.filter(w=>(w.tid||"")===t).length}</button>`).join("")}</div>`:""}
  ${open.length?`<details class="card"><summary>Neden yanlış yapıyorum?${wf.sec?" · "+esc(secName(wf.sec)):""}${wf.tid?" · "+esc(topicName(wf.tid)):""}</summary><div style="margin-top:12px">${byWhy.map(([k,n])=>`<div class="prog" style="margin:0 0 8px"><div class="h"><span>${WHY[k]}</span><b>${n}</b></div><div class="bar thin"><i style="width:${100*n/mx}%"></i></div></div>`).join("")}</div></details>`:""}
  ${!inSt.length?`<p class="empty">${all.length?"Bu filtrede kayıt yok.":"Henüz yanlış eklemedin. PDF'te yanlış yaptığın sorunun ekran görüntüsünü al, Paylaş → ÖABT Takip de; ya da buradan “+ Yanlış ekle”."}</p>`
   :wf.view==="yeni"?grid(list,!wf.sec):shown.map(secBlock).join("")}
 </div></section>`;
}

/* ---- düzenleyici (görsel + kalem) ---- */
let E=null; // {id,isNew,meta,img:HTMLImageElement|null,W,H,strokes,baseInk,pen,finger,color,size,eraser,hideInk}
const COLORS=["#e5262b","#1f4fd8","#111111","#0f9d58"];
export function vYanlis(args,q){
 const isNew=args[0]==="yeni",id=isNew?"w"+newId():args[0];
 const w=isNew?null:DB.WRONGS[id];
 if(!isNew&&!w)return `<section class="band"><div class="wrap"><p>Kayıt bulunamadı. <a href="#yanlislar">Yanlış defteri</a></p></div></section>`;
 let meta=w?{...w}:{sec:"",tid:"",why:"",note:"",date:today(),rv:0};
 if(isNew&&q.get("t")){const t=DB.TESTS[q.get("t")],qi=+q.get("q");if(t){meta={...meta,sec:t.sec,tid:t.tid,src:{test:q.get("t"),q:qi,name:t.name,ans:t.ans[qi],key:t.key?.[qi]||""}}}}
 if(isNew&&!meta.sec&&wf.sec){meta.sec=wf.sec;if(wf.tid)meta.tid=wf.tid}
 if(isNew&&q.get("tid")){const t=q.get("tid");meta.tid=t;meta.sec=(/^([a-z]+)/.exec(t)||[])[1]||meta.sec}
 E={id,isNew,meta,img:null,W:1200,H:900,strokes:[],baseInk:null,pen:false,finger:false,color:COLORS[0],size:3,eraser:false,hideInk:!isNew&&args[1]!=="duzenle"?false:false,dirty:false,shared:isNew&&q.get("shared")==="1"};
 const m=meta;
 return `<section class="band" style="padding-top:18px"><div class="wrap stack" style="gap:14px">
  <div class="small"><a href="#yanlislar">Yanlış defteri</a> › ${isNew?"Yeni":"Kayıt"}</div>
  <div class="weditor">
   <div class="stack" style="gap:10px">
    <div class="tools row">
     <label class="btn ghost sm" style="cursor:pointer">🖼 Görsel<input type="file" accept="image/*" id="wfile" hidden></label>
     ${COLORS.map((c,i)=>`<button class="sw ${i===0?"on":""}" data-wc="${c}" style="--c:${c}" aria-label="Renk"></button>`).join("")}
     <span class="rates">${[[2,"İnce"],[3,"Orta"],[6,"Kalın"]].map(([s,n])=>`<button data-wsz="${s}" class="${s===3?"on":""}">${n}</button>`).join("")}</span>
     <button class="btn ghost sm" data-wer="1" id="wer">Silgi</button><button class="btn ghost sm" data-wundo="1">↶ Geri al</button><button class="btn ghost sm" data-wclr="1">Temizle</button>
     <label class="small row" style="gap:6px"><input type="checkbox" id="wfinger"> parmakla da çiz</label>
     ${isNew?"":`<label class="small row" style="gap:6px"><input type="checkbox" id="whide"> çözümü gizle</label>`}
    </div>
    <div class="cvwrap" id="cvwrap"><canvas id="cvImg"></canvas><canvas id="cvInk"></canvas><div class="cvload" id="cvload">${isNew&&!E.shared?"Görsel eklemek istersen “🖼 Görsel”e dokun ya da doğrudan kalemle yaz.":"Yükleniyor…"}</div></div>
    <p class="small mut" style="margin:0">Kalem algılanınca parmak dokunuşları çizmez (avuç içi yanlışlıkla çizmesin diye). Kalemin basıncı çizgi kalınlığına yansır.</p>
   </div>
   <div class="card stack" style="gap:12px;align-self:start">
    ${m.src?`<div class="pin small">${esc(m.src.name)} · ${m.src.q+1}. soru · senin cevabın <b>${esc(m.src.ans||"–")}</b>${m.src.key?` · doğrusu <b>${esc(m.src.key)}</b>`:""}</div>`:""}
    <label class="f">Ders<select id="wsec">${secOptions(m.sec,true)}</select></label>
    <label class="f">Konu<select id="wtid">${topicOptions(m.sec,m.tid)}</select></label>
    <div class="f">Neden yanlış?<div class="whys">${Object.entries(WHY).map(([k,n])=>`<button data-why="${k}" class="${m.why===k?"on":""}">${n}</button>`).join("")}</div></div>
    <label class="f">Not<textarea id="wnote" rows="3" placeholder="Nerede takıldın, doğrusu ne?">${esc(m.note||"")}</textarea></label>
    ${isNew?"":`<p class="small mut" style="margin:0">${m.done?"Öğrenildi olarak işaretli.":`Sonraki tekrar: ${fmt(m.due)} · ${m.rv||0}/3 tekrar`}</p>`}
    <div class="row"><button class="btn" data-wsave="1">Kaydet</button>${isNew?`<button class="btn warn" data-wdiscard="1">Vazgeç, kaydetme</button>`:`<button class="btn ghost" data-wdone="1">${m.done?"Tekrar listesine al":"Öğrendim, kapat"}</button><button class="btn warn" data-wdel="1">Sil</button>`}<span class="msg" id="wmsg"></span></div>
   </div>
  </div>
 </div></section>`;
}
export async function mountYanlis(){
 if(!E)return;const ci=$("#cvImg"),ck=$("#cvInk");if(!ci)return;
 const myE=E;
 const setSize=(W,H)=>{E.W=W;E.H=H;ci.width=ck.width=W;ci.height=ck.height=H};
 setSize(1200,900);drawBase();
 if(E.shared){try{const c=await caches.open("ags-share");const r=await c.match("shared-image");if(r){await loadBlob(await r.blob());await c.delete("shared-image")}else $("#cvload").textContent="Paylaşılan görsel bulunamadı; “🖼 Görsel”den seçebilirsin."}catch(e){$("#cvload").textContent="Paylaşılan görsel okunamadı."}}
 else if(!E.isNew){try{const d=await loadImg(E.id);if(E!==myE)return;
   if(d?.img){const im=await loadImage(d.img);fit(im)}
   if(d?.ink){E.baseInk=await loadImage(d.ink)}
   redrawInk();$("#cvload").hidden=true}catch(e){$("#cvload").textContent="Görsel yüklenemedi: "+e.message}}
 bindCanvas(ck);
}
const loadImage=src=>new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=()=>rej(new Error("görsel açılamadı"));i.src=src});
async function loadBlob(b){const u=URL.createObjectURL(b);try{fit(await loadImage(u));E.dirty=true}finally{setTimeout(()=>URL.revokeObjectURL(u),3000)}}
function fit(im){
 const max=1400,sc=Math.min(1,max/im.naturalWidth);const W=Math.round(im.naturalWidth*sc),H=Math.round(im.naturalHeight*sc);
 E.img=im;const ci=$("#cvImg"),ck=$("#cvInk");
 const keep=E.strokes.length||E.baseInk;
 ci.width=ck.width=W;ci.height=ck.height=H;E.W=W;E.H=H;if(keep&&E.isNew){E.strokes=[];E.baseInk=null}
 drawBase();redrawInk();$("#cvload").hidden=true;
}
function drawBase(){const c=$("#cvImg");if(!c)return;const x=c.getContext("2d");x.fillStyle="#fff";x.fillRect(0,0,c.width,c.height);if(E.img)x.drawImage(E.img,0,0,c.width,c.height)}
function drawStroke(x,s){
 x.save();x.globalCompositeOperation=s.er?"destination-out":"source-over";x.strokeStyle=s.c;x.lineCap="round";x.lineJoin="round";
 const p=s.pts;for(let i=1;i<p.length;i++){x.lineWidth=s.w*(s.er?4:1)*(.45+p[i][2]);x.beginPath();x.moveTo(p[i-1][0],p[i-1][1]);x.lineTo(p[i][0],p[i][1]);x.stroke()}
 if(p.length===1){x.fillStyle=s.c;x.beginPath();x.arc(p[0][0],p[0][1],s.w*(.45+p[0][2])/2,0,7);x.fill()}
 x.restore();
}
function redrawInk(){const c=$("#cvInk");if(!c)return;const x=c.getContext("2d");x.clearRect(0,0,c.width,c.height);if(E.hideInk)return;if(E.baseInk)x.drawImage(E.baseInk,0,0,c.width,c.height);E.strokes.forEach(s=>drawStroke(x,s))}
function bindCanvas(c){
 let cur=null;const x=c.getContext("2d");
 const pt=e=>{const r=c.getBoundingClientRect(),k=c.width/r.width;const pr=e.pointerType==="pen"?(e.pressure||.5):.55;return [(e.clientX-r.left)*k,(e.clientY-r.top)*k,pr]};
 const allowed=e=>e.pointerType==="pen"||e.pointerType==="mouse"||(e.pointerType==="touch"&&(E.finger||!E.pen));
 c.addEventListener("pointerdown",e=>{if(e.pointerType==="pen")E.pen=true;if(!allowed(e)||E.hideInk)return;e.preventDefault();c.setPointerCapture(e.pointerId);
  cur={c:E.color,w:E.size*(c.width/1200)*2,er:E.eraser,pts:[pt(e)],id:e.pointerId};E.strokes.push(cur);E.dirty=true;$("#cvload").hidden=true;drawStroke(x,cur)});
 c.addEventListener("pointermove",e=>{if(!cur||e.pointerId!==cur.id)return;e.preventDefault();
  const evs=e.getCoalescedEvents?e.getCoalescedEvents():[e];for(const ev of evs){const p=pt(ev),l=cur.pts[cur.pts.length-1];cur.pts.push(p);drawStroke(x,{...cur,pts:[l,p]})}});
 const end=e=>{if(cur&&e.pointerId===cur.id)cur=null};
 c.addEventListener("pointerup",end);c.addEventListener("pointercancel",e=>{if(cur&&e.pointerId===cur.id){E.strokes.pop();cur=null;redrawInk()}});
}
const toJpeg=(c,q)=>c.toDataURL("image/jpeg",q);
function composite(w){const s=w/E.W,c=document.createElement("canvas");c.width=w;c.height=Math.round(E.H*s);const x=c.getContext("2d");x.drawImage($("#cvImg"),0,0,c.width,c.height);x.drawImage($("#cvInk"),0,0,c.width,c.height);return c}
async function wSave(){
 const m=E.meta;m.sec=$("#wsec").value;m.tid=$("#wtid").value;m.note=$("#wnote").value.trim();
 const hasInk=E.strokes.length||E.baseInk;
 const wasHidden=E.hideInk;if(wasHidden){E.hideInk=false;redrawInk()}
 const data={};
 if(E.img||E.isNew===false||hasInk){
  let img=E.img?toJpeg($("#cvImg"),.72):"";
  let ink=hasInk?$("#cvInk").toDataURL("image/png"):"";
  if(img.length+ink.length>950000){ // Firestore belge sınırı ~1 MB: küçült
   const s=Math.sqrt(900000/(img.length+ink.length));const W=Math.round(E.W*s),H=Math.round(E.H*s);
   const a=document.createElement("canvas");a.width=W;a.height=H;a.getContext("2d").drawImage($("#cvImg"),0,0,W,H);img=E.img?toJpeg(a,.65):"";
   if(ink){const b=document.createElement("canvas");b.width=W;b.height=H;b.getContext("2d").drawImage($("#cvInk"),0,0,W,H);ink=b.toDataURL("image/png")}
  }
  if(img)data.img=img;if(ink)data.ink=ink;
 }
 const thumb=(E.img||hasInk)?toJpeg(composite(320),.6):"";
 if(wasHidden){E.hideInk=true;redrawInk()}
 const meta={...m,at:m.at||Date.now(),date:m.date||today(),thumb,hasImg:!!(data.img||data.ink)};
 if(E.isNew){meta.rv=0;meta.done=0;meta.due=addD(today(),1)}
 delete meta.id;
 flash("wmsg","Kaydediliyor…");
 try{if(meta.hasImg&&(E.dirty||E.isNew))await saveImg(E.id,data);putIn("WRONGS",E.id,meta,false);E.dirty=false;
  location.hash="#yanlislar"}
 catch(e){flash("wmsg","Kaydedilemedi: "+(e.code||e.message),true)}
}
const flash=(id,t,err)=>ctx.flash(id,t,err);

/* ---- tekrar kartları ---- */
let RV={i:0,show:false};
function vReview(){
 const due=dueWrongs();
 if(!due.length)return `<section class="band"><div class="wrap stack" style="gap:12px"><div class="small"><a href="#yanlislar">Yanlış defteri</a> ›</div><h2>Bugünlük bu kadar</h2><p class="mut">Tekrar zamanı gelen yanlış kalmadı.</p><a class="btn" href="#yanlislar">Deftere dön</a></div></section>`;
 const w=due[Math.min(RV.i,due.length-1)];
 return `<section class="band" style="padding-top:18px"><div class="wrap stack" style="gap:14px;max-width:1000px">
  <div class="row" style="justify-content:space-between"><div class="small"><a href="#yanlislar">Yanlış defteri</a> › Tekrar</div><span class="small mut">${due.length} kart kaldı</span></div>
  <div><b>${esc(topicName(w.tid)||secName(w.sec)||"")}</b> <span class="small mut">· ${w.why?WHY[w.why]:""} · ${fmt(w.date)} · ${w.rv||0}/3</span></div>
  ${w.src?`<div class="small mut">${esc(w.src.name)} · ${w.src.q+1}. soru</div>`:""}
  <div class="cvwrap rv" id="rvbox" data-wid="${w.id}">${w.hasImg?`<img id="rvimg" alt="Soru"><img id="rvink" alt="" style="position:absolute;inset:0;${RV.show?"":"display:none"}">`:`<div class="empty">${w.src?`${w.src.q+1}. soruyu kitaptan/PDF'ten yeniden çöz.`:"Görsel yok."}</div>`}</div>
  ${RV.show?(w.note?`<div class="pin">${esc(w.note)}</div>`:""):""}
  <div class="row">${RV.show?"":`<button class="btn ghost" data-rvshow="1">Çözümü / notu göster</button>`}<button class="btn warn" data-rvans="0">✗ Bilemedim</button><button class="btn" data-rvans="1">✓ Bildim</button><a class="btn ghost" href="#yanlis/${w.id}">Düzenle</a></div>
  <p class="small mut">Önce kendin çöz, sonra çözümü aç. “Bildim” derken 1 gün → 1 hafta → 1 ay sonra tekrar gelir; üçüncüde öğrenildi sayılır. “Bilemedim” ertesi güne atar.</p>
 </div></section>`;
}
export async function mountReview(){
 const box=$("#rvbox");if(!box||!$("#rvimg"))return;const id=box.dataset.wid;
 try{const d=await loadImg(id);if($("#rvbox")?.dataset.wid!==id)return;
  if(d?.img)$("#rvimg").src=d.img;else if(d?.ink){$("#rvimg").src="data:image/svg+xml,"+encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='4' height='3'><rect width='4' height='3' fill='white'/></svg>`)}
  if(d?.ink)$("#rvink").src=d.ink;}catch(e){}
}
function rvAnswer(ok){
 const due=dueWrongs(),w=due[Math.min(RV.i,due.length-1)];if(!w)return;
 let p;if(ok){const rv=(w.rv||0)+1;p=rv>=RVD.length?{rv,done:1,due:null}:{rv,due:addD(today(),RVD[rv])}}else p={rv:0,due:addD(today(),1)};
 putIn("WRONGS",w.id,p);setState({[`logs.${today()}.wr`]:INC(1),...(ok?{[`logs.${today()}.wk`]:INC(1)}:{})});RV={i:0,show:false};ctx.rerender();
}

/* ================= Bugün kartı ================= */
export function todayStudy(){
 const l=DB.S.logs[today()]||{},pm=Math.round((+l.ps||0)/60),tm=Math.round((+l.ts||0)/60),dw=dueWrongs().length;
 const tt=Object.values(DB.TESTS).filter(t=>t.date===today());
 return `<div class="card stack" style="margin-bottom:24px;gap:10px">
  <div class="xh"><h3 style="margin:0">Çalışma</h3><a class="small" href="#calis">Çalış →</a></div>
  <div class="row small"><span class="tag">🍅 ${pm} dk odak</span><span class="tag">📝 ${tt.length} test · ${tt.reduce((a,t)=>a+t.n,0)} soru · ${tm} dk</span>${dw?`<a class="tag ac" href="#yanlislar/tekrar">${dw} yanlış tekrar bekliyor</a>`:`<span class="tag ok">yanlış tekrarı yok</span>`}</div>
 </div>`;
}

/* ================= olaylar ================= */
export const liveView=v=>(v==="test"&&T&&T.stage==="run")||v==="yanlis";
export function afterRender(v){
 if(v==="calis")pui();
 if(v==="yanlis")mountYanlis();
 if(v==="yanlislar")mountReview();
 chip();
}
setInterval(()=>{ptick();tTick();if($("#pbig"))pui();else chip()},1000);
wakeSync();

document.addEventListener("click",async e=>{
 const b=e.target.closest("button");if(!b)return;const d=b.dataset;
 // pomodoro
 if(d.pmode){if(P.run)ppause();P.mode=d.pmode;P.left=pdur(P.mode);psave();pui();return}
 if(d.ptg){P.run?ppause():pstart();return}
 if(d.pskip){if(P.run)ppause();pnext(false);return}
 if(d.preset){if(P.run)ppause();P.left=pdur(P.mode);psave();pui();return}
 if(d.pnotif){try{await Notification.requestPermission()}catch(_){}ctx.rerender();return}
 // test
 if(d.tkind){setup.kind=d.tkind;ctx.rerender();return}
 if(d.tn){setup.n=+d.tn;const i=document.querySelector('[data-ts="n"]');if(i)i.value=d.tn;return}
 if(d.tstart){if(!T)tStart();return}
 if(d.oa){const[i,o]=d.oa.split(":");tMark(+i,o);return}
 if(d.ofl!=null){tFlag(+d.ofl);return}
 if(d.trun){tToggleRun();return}
 if(d.tend){if(d.arm){T.acc=tEl();T.rs=null;T.stage="key";tsave();wakeSync();ctx.rerender();scrollTo(0,0)}else{d.arm=1;b.textContent="Emin misin? Bitir";}return}
 if(d.tback){T.stage="run";tsave();ctx.rerender();return}
 if(d.tself!=null){T.self=d.tself==="1";tsave();ctx.rerender();return}
 if(d.tok!=null){const i=+d.tok;T.ok[i]=T.ok[i]?0:1;tsave();b.className="okb "+(T.ok[i]?"d":"y");b.textContent=T.ok[i]?"✓ Doğru":"✗ Yanlış";return}
 if(d.tsave){tFinish();return}
 if(d.tcancel){if(d.arm){T=null;tsave();wakeSync();location.hash="#calis";ctx.rerender()}else{d.arm=1;b.textContent="Emin misin? Test silinecek"}return}
 if(d.tdel){if(d.arm){putIn("TESTS",d.tdel,null);location.hash="#calis"}else{d.arm=1;b.textContent="Emin misin?"}return}
 if(d.tallw){const t=DB.TESTS[d.tallw];const have=new Set(Object.values(DB.WRONGS).filter(w=>w.src?.test===d.tallw).map(w=>w.src.q));
  [...t.res].forEach((r,i)=>{if(r!=="Y"||have.has(i))return;putIn("WRONGS","w"+newId()+i,{sec:t.sec,tid:t.tid,why:"",note:"",date:today(),at:Date.now(),rv:0,done:0,due:addD(today(),1),thumb:"",hasImg:false,src:{test:d.tallw,q:i,name:t.name,ans:t.ans[i],key:t.key?.[i]||""}},false)});
  ctx.rerender();return}
 // yanlış defteri
 if(d.wst){wf.st=d.wst;ctx.rerender();return}
 if(d.wsec!=null){wf.sec=d.wsec;wf.tid=null;ctx.rerender();return}
 if(d.wtid!=null){wf.tid=d.wtid==="*"?null:d.wtid==="_"?"":d.wtid;ctx.rerender();return}
 if(d.wview){wf.view=d.wview;ctx.rerender();return}
 if(d.wc){E.color=d.wc;E.eraser=false;document.querySelectorAll("[data-wc]").forEach(x=>x.classList.toggle("on",x===b));$("#wer")?.classList.remove("on");return}
 if(d.wsz){E.size=+d.wsz;document.querySelectorAll("[data-wsz]").forEach(x=>x.classList.toggle("on",x===b));return}
 if(d.wer){E.eraser=!E.eraser;b.classList.toggle("on",E.eraser);return}
 if(d.wundo){E.strokes.pop();E.dirty=true;redrawInk();return}
 if(d.wclr){if(d.arm){E.strokes=[];E.baseInk=null;E.dirty=true;redrawInk();delete d.arm;b.textContent="Temizle"}else{d.arm=1;b.textContent="Kalem izleri silinsin mi?"}return}
 if(d.why){E.meta.why=E.meta.why===d.why?"":d.why;document.querySelectorAll("[data-why]").forEach(x=>x.classList.toggle("on",x.dataset.why===E.meta.why));return}
 if(d.wsave){wSave();return}
 if(d.wdone){const done=E.meta.done?0:1;putIn("WRONGS",E.id,done?{done:1,due:null}:{done:0,rv:0,due:addD(today(),1)});E.meta.done=done;location.hash="#yanlislar";return}
 if(d.wdel){if(d.arm){putIn("WRONGS",E.id,null);saveImg(E.id,null).catch(()=>{});location.hash="#yanlislar"}else{d.arm=1;b.textContent="Emin misin? Sil"}return}
 if(d.wdiscard){if(E){E.dirty=false;E.strokes=[]}try{const c=await caches.open("ags-share");await c.delete("shared-image")}catch(_){}location.hash="#yanlislar";return}
 if(d.wdelc){if(d.arm){putIn("WRONGS",d.wdelc,null);saveImg(d.wdelc,null).catch(()=>{});ctx.rerender()}else{d.arm=1;b.textContent="Emin misin?"}return}
 if(d.rvshow){RV.show=true;ctx.rerender();return}
 if(d.rvans!=null){rvAnswer(d.rvans==="1");return}
});
document.addEventListener("change",async e=>{
 const el=e.target,d=el.dataset;
 if(d.ts){setup[d.ts]=el.value;if(d.ts==="sec"){setup.tid="";const s=$("#tsTid");if(s)s.innerHTML=topicOptions(setup.sec,"")}return}
 if(el.id==="wsec"){E.meta.sec=el.value;E.meta.tid="";$("#wtid").innerHTML=topicOptions(el.value,"");return}
 if(el.id==="wtid"){E.meta.tid=el.value;return}
 if(el.id==="wfinger"){E.finger=el.checked;return}
 if(el.id==="whide"){E.hideInk=el.checked;redrawInk();return}
 if(el.id==="wfile"&&el.files[0]){try{await loadBlob(el.files[0])}catch(err){flash("wmsg",err.message,true)}el.value="";return}
});
document.addEventListener("input",e=>{
 const el=e.target;
 if(el.dataset.ts==="name"||el.dataset.ts==="n"||el.dataset.ts==="lim"){setup[el.dataset.ts]=el.value;return}
 if(el.id==="tkey"&&T){T.key=el.value;tsave();const n=$("#tkeyn");if(n)n.textContent=`${parseKey(T.key).length}/${T.n} harf`;return}
});
document.addEventListener("submit",e=>{
 if(e.target.dataset.form!=="pomo")return;e.preventDefault();const F=Object.fromEntries(new FormData(e.target));
 const p={w:Math.max(1,+F.w||25),s:Math.max(1,+F.s||5),l:Math.max(1,+F.l||15),n:Math.max(1,+F.n||4)};
 ctx.putSettings({pomo:p});if(!P.run){P.left=pdur(P.mode);psave()}pui();
});
addEventListener("beforeunload",e=>{if(E&&E.dirty&&location.hash.startsWith("#yanlis/")){e.preventDefault();e.returnValue=""}});
