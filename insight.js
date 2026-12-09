// Konu sayfası, yanlışlardan karışık test, zayıf konular paneli, haftalık rapor
import {EX,SECS,topicName,STG,STGN} from "./data.js";
import * as U from "./util.js";
import {DB,INC,setState,putIn,loadImg} from "./store.js?v=6";
import {topicNextLine,dueCards} from "./extra.js?v=1";
const {esc,fmt,ymd,addD,diff,nf,fmtT,fmtDur}=U;
const $=s=>document.querySelector(s);
const today=()=>ymd(new Date());
let ctx={};
export const initInsight=c=>{ctx=c};
const WHY={bilgi:"Bilgi eksikliği",islem:"İşlem hatası",dikkat:"Dikkat / yanlış okuma",sure:"Süre yetmedi"};
const secName=s=>SECS[s]?.n||"Ders seçilmemiş";
const secOf=tid=>{const m=/^([a-z]+)\d+$/.exec(tid||"");return m?m[1]:""};
const wlist=()=>Object.entries(DB.WRONGS).map(([id,w])=>({id,...w}));
const nlist=()=>Object.entries(DB.MYNOTES).map(([id,n])=>({id,...n}));
const newest=(a,b)=>(b.at||0)-(a.at||0);
const ls={get(k){try{return JSON.parse(localStorage.getItem(k)||"null")}catch(e){return null}},set(k,v){try{v==null?localStorage.removeItem(k):localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const wcard=w=>`<a class="wcard card wlink" href="#yanlis/${w.id}">${w.thumb?`<img src="${w.thumb}" alt="" loading="lazy">`:`<div class="noimg">${w.src?.q!=null?`${w.src.q+1}. soru`:"Görsel yok"}</div>`}<div class="small"><span class="mut">${w.why?WHY[w.why]:"neden seçilmedi"} · ${fmt(w.date)}</span><br>${w.done?`<span class="tag ok">öğrenildi</span>`:w.due<=today()?`<span class="tag ac">tekrar zamanı</span>`:`<span class="mut">tekrar: ${fmt(w.due)}</span>`}</div></a>`;

/* ================= 1. Konu sayfası ================= */
export function vKonu(tid){
 const name=topicName(tid);if(!name)return `<section class="band"><div class="wrap"><p>Konu bulunamadı. <a href="#konular">Konular</a></p></div></section>`;
 const sec=secOf(tid),ex=SECS[sec]?.ex,t=ctx.tp(tid),imp=(DB.S.imp||[]).includes(tid);
 const ws=wlist().filter(w=>w.tid===tid).sort(newest),open=ws.filter(w=>!w.done);
 const ns=nlist().filter(n=>n.tid===tid).sort((a,b)=>(b.upd||b.at)-(a.upd||a.at));
 const vids=ctx.topicVids(tid);const tests=Object.entries(DB.TESTS).map(([id,x])=>({id,...x})).filter(x=>x.tid===tid).sort((a,b)=>b.at-a.at);
 const vnotes=vids.reduce((a,o)=>a+Object.values(DB.NOTES).filter(n=>n.vid===o.v.id).length,0);
 const vdone=vids.filter(o=>DB.PROG[o.v.id]?.done).length;
 const acc=t.q?Math.round(100*t.d/t.q):null;
 const sib=(SECS[sec]?.t||[]).length,idx=+tid.slice(sec.length);
 return `<section class="band"><div class="wrap stack" style="gap:18px">
  <div class="row small" style="justify-content:space-between"><span><a href="#konular">Konular</a> › ${ex==="ags"?"AGS":"ÖABT"} · ${esc(secName(sec))}</span>
   <span class="row" style="gap:6px">${idx>0?`<a class="btn ghost sm" href="#konu/${sec}${idx-1}">‹ Önceki konu</a>`:""}${idx<sib-1?`<a class="btn ghost sm" href="#konu/${sec}${idx+1}">Sonraki konu ›</a>`:""}</span></div>
  <div class="row" style="gap:12px;align-items:center"><h2 style="margin:0">${esc(name)}</h2><button class="x star" data-kimp="${tid}" style="font-size:24px;${imp?"color:var(--gold)":"color:var(--line)"}" title="Önemli">★</button></div>
  <div class="kgrid4">
   <div class="card ks"><span class="kl">Adımlar</span><div class="st">${STG.map((s,k)=>`<button data-kst="${tid}:${k}" class="${t.s[k]?"on":""}" title="${STGN[k]}">${s}</button>`).join("")}</div>${topicNextLine(tid)}</div>
   <div class="card ks"><span class="kl">Soru / doğru</span><b>${t.q} / ${t.d}</b><span class="small mut">${acc==null?"henüz soru yok":"%"+acc+" başarı"}</span></div>
   <div class="card ks"><span class="kl">Yanlışlar</span><b>${open.length} açık</b><span class="small mut">${ws.length-open.length} öğrenildi</span></div>
   <div class="card ks"><span class="kl">Videolar</span><b>${vdone} / ${vids.length}</b><span class="small mut">${vnotes} video notu</span></div>
  </div>
  <div class="row">${open.length?`<a class="btn" href="#karisik?tid=${tid}">Bu konudan karışık test (${Math.min(open.length,15)})</a>`:""}<a class="btn ghost" href="#yanlis/yeni?tid=${tid}">+ Yanlış ekle</a><a class="btn ghost" href="#not/yeni?tid=${tid}">+ Not ekle</a><a class="btn ghost" href="#kart/yeni?tid=${tid}">+ Kart ekle</a>${Object.values(DB.CARDS).some(c=>c.tid===tid)?`<a class="btn ghost" href="#kartlar/calis?sec=${sec}&tid=${tid}&all=1">Bu konunun kartları (${Object.values(DB.CARDS).filter(c=>c.tid===tid).length})</a>`:""}</div>

  <div class="card stack" style="gap:10px"><h3 style="margin:0">Videolar</h3>
   ${vids.length?`<ul class="klist">${vids.map(({s,v})=>{const p=DB.PROG[v.id]||{},nc=Object.values(DB.NOTES).filter(n=>n.vid===v.id).length;return `<li><span class="ck ${p.done?"d":p.p>0.02?"p":""}">${p.done?"✓":""}</span><a href="${ctx.izle(s.id,v.id)}">${esc(v.t)}</a><span class="small mut">${esc(s.label)} · ${fmtT(v.d)}${nc?` · ${nc} not`:""}</span></li>`}).join("")}</ul>`:`<p class="mut small" style="margin:0">Bu konuya bağlı video yok. Videolar → kaynak sayfasında videoların konusunu seçince burada görünür.</p>`}
  </div>
  <div class="stack" style="gap:10px"><h3 style="margin:0">Yanlışlar <span class="small mut">${ws.length}</span></h3>
   ${ws.length?`<div class="wgrid">${ws.map(wcard).join("")}</div>`:`<p class="mut small" style="margin:0">Bu konuda kayıtlı yanlış yok.</p>`}</div>
  <div class="stack" style="gap:10px"><h3 style="margin:0">Notlar <span class="small mut">${ns.length}</span></h3>
   ${ns.length?`<div class="wgrid">${ns.map(n=>`<a class="wcard card wlink" href="#not/${n.id}">${n.thumb?`<img src="${n.thumb}" alt="" loading="lazy">`:`<div class="noimg ntext">${esc((n.text||"").slice(0,140))}</div>`}<div class="small"><b>${esc(n.title||"Başlıksız not")}</b><br><span class="mut">${fmt(n.date)}${n.lvl?" · "+n.lvl:""}</span></div></a>`).join("")}</div>`:`<p class="mut small" style="margin:0">Bu konuya bağlı not yok. Not eklerken konuyu seçersen burada görünür.</p>`}</div>
  <div class="card stack" style="gap:10px"><h3 style="margin:0">Test sonuçları</h3>
   ${tests.length?`<div class="scroll"><table><thead><tr><th>Tarih</th><th>Test</th><th class="n">D/Y/B</th><th class="n">Net</th><th class="n">Başarı</th></tr></thead><tbody>${tests.map(x=>`<tr><td>${fmt(x.date)}</td><td><a href="#test/r/${x.id}">${esc(x.name)}</a></td><td class="n">${x.D}/${x.Y}/${x.B}</td><td class="n"><b>${nf(x.net)}</b></td><td class="n">%${Math.round(100*x.D/Math.max(1,x.n))}</td></tr>`).join("")}</tbody></table></div>`:`<p class="mut small" style="margin:0">Bu konuda test çözmedin. Çalış → Test çöz'de konuyu seçersen sonuçlar burada toplanır.</p>`}
  </div>
 </div></section>`;
}

/* ================= 2. Yanlışlardan karışık test ================= */
const QK="agsTakip.quiz";
let Q=ls.get(QK);
let qs={sec:"",tid:"",n:15,learned:false,show:false};
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const pool=()=>wlist().filter(w=>(qs.learned||!w.done)&&(!qs.sec||(w.sec||"")===qs.sec)&&(!qs.tid||w.tid===qs.tid));
export function vKarisik(q){
 if(q.get("tid")&&!Q){qs.tid=q.get("tid");qs.sec=secOf(qs.tid)}
 if(Q&&Q.i<Q.ids.length)return vQuizCard();
 if(Q&&Q.i>=Q.ids.length)return vQuizEnd();
 const all=wlist(),secs=[...new Set(all.map(w=>w.sec||""))].filter(Boolean);
 const tids=[...new Set(all.filter(w=>!qs.sec||(w.sec||"")===qs.sec).map(w=>w.tid).filter(Boolean))];
 const p=pool(),hist=(DB.S.wq||[]).slice(-6).reverse();
 return `<section class="band"><div class="wrap stack" style="gap:18px;max-width:900px">
  <div class="small"><a href="#yanlislar">Yanlış defteri</a> › Karışık test</div>
  <div class="card stack" style="gap:14px">
   <p class="mut" style="margin:0">Seçtiğin ders ya da konudan yanlışların karışık sırayla gelir. Önce kendin çöz, sonra çözümü aç ve “Bildim / Bilemedim” de. Bilemediklerin ertesi günün tekrar listesine düşer.</p>
   <div class="formgrid" style="margin:0">
    <label class="f">Ders<select data-qs="sec"><option value="">Tüm dersler</option>${secs.map(s=>`<option value="${s}" ${qs.sec===s?"selected":""}>${esc(secName(s))}</option>`).join("")}</select></label>
    <label class="f">Konu<select data-qs="tid"><option value="">Tüm konular</option>${tids.sort().map(t=>`<option value="${t}" ${qs.tid===t?"selected":""}>${esc(topicName(t))}</option>`).join("")}</select></label>
    <label class="f">Soru sayısı<select data-qs="n">${[10,15,20,30,0].map(n=>`<option value="${n}" ${+qs.n===n?"selected":""}>${n||"Hepsi"}</option>`).join("")}</select></label>
    <label class="f row" style="gap:8px;align-items:center;margin-top:24px"><input type="checkbox" data-qs="learned" ${qs.learned?"checked":""}> öğrenilenleri de kat</label>
   </div>
   <div class="row"><button class="btn" data-qstart="1" ${p.length?"":"disabled"}>Başla · ${Math.min(p.length,+qs.n||p.length)} yanlış</button><span class="small mut">Havuzda ${p.length} yanlış var.</span></div>
  </div>
  ${hist.length?`<div class="card"><h3>Son karışık testler</h3><table><tbody>${hist.map(h=>`<tr><td>${fmt(h.d)}</td><td>${esc(h.tid?topicName(h.tid):h.sec?secName(h.sec):"Tüm dersler")}</td><td class="n">${h.k}/${h.n}</td><td class="n"><b>%${Math.round(100*h.k/Math.max(1,h.n))}</b></td></tr>`).join("")}</tbody></table></div>`:""}
 </div></section>`;
}
function vQuizCard(){
 const w=DB.WRONGS[Q.ids[Q.i]];if(!w){Q.i++;ls.set(QK,Q);return vKarisik(new URLSearchParams())}
 const k=Object.values(Q.res).filter(Boolean).length;
 return `<section class="band"><div class="wrap stack" style="gap:14px;max-width:1000px">
  <div class="row" style="justify-content:space-between"><div class="small"><a href="#yanlislar">Yanlış defteri</a> › Karışık test</div><span class="small mut">${Q.i+1}/${Q.ids.length} · ${k} bildin</span></div>
  <div class="bar thin"><i style="width:${100*Q.i/Q.ids.length}%"></i></div>
  <div><b>${esc(topicName(w.tid)||secName(w.sec))}</b> <span class="small mut">· ${esc(secName(w.sec))}${w.src?` · ${esc(w.src.name)} ${w.src.q+1}. soru`:""}</span></div>
  <div class="cvwrap rv" id="qbox" data-wid="${Q.ids[Q.i]}">${w.hasImg?`<img id="qimg" alt="Soru"><img id="qink" alt="" style="position:absolute;inset:0;${qs.show?"":"display:none"}">`:`<div class="empty">${w.src?`${w.src.q+1}. soruyu kitaptan/PDF'ten yeniden çöz.`:"Görsel yok."}</div>`}</div>
  ${qs.show&&w.note?`<div class="pin">${esc(w.note)}</div>`:""}
  <div class="row">${qs.show?"":`<button class="btn ghost" data-qshow="1">Çözümü / notu göster</button>`}<button class="btn warn" data-qans="0">✗ Bilemedim</button><button class="btn" data-qans="1">✓ Bildim</button><button class="upto" data-qquit="1">Testi bitir</button></div>
 </div></section>`;
}
async function mountQuiz(){
 const box=$("#qbox");if(!box||!$("#qimg"))return;const id=box.dataset.wid;
 try{const d=await loadImg(id);if($("#qbox")?.dataset.wid!==id)return;
  if(d?.img)$("#qimg").src=d.img;else if(d?.ink)$("#qimg").src="data:image/svg+xml,"+encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='4' height='3'><rect width='4' height='3' fill='white'/></svg>`);
  if(d?.ink)$("#qink").src=d.ink}catch(e){}
}
function vQuizEnd(){
 const ids=Q.ids.filter(id=>id in Q.res),k=ids.filter(id=>Q.res[id]).length,n=ids.length;
 const by={};ids.forEach(id=>{const w=DB.WRONGS[id];const t=w?.tid||"";(by[t]||(by[t]={n:0,k:0})).n++;if(Q.res[id])by[t].k++});
 const missed=ids.filter(id=>!Q.res[id]&&DB.WRONGS[id]);
 return `<section class="band"><div class="wrap stack" style="gap:18px;max-width:900px">
  <div class="small"><a href="#yanlislar">Yanlış defteri</a> › Karışık test</div>
  <div class="card stack" style="gap:6px;text-align:center"><span class="kl">Sonuç</span><b style="font:700 54px 'Space Grotesk',sans-serif">%${Math.round(100*k/Math.max(1,n))}</b><span class="mut">${n} sorudan ${k} tanesini bildin</span></div>
  <div class="card"><h3>Konulara göre</h3>${Object.entries(by).sort((a,b)=>a[1].k/a[1].n-b[1].k/b[1].n).map(([t,v])=>`<div class="prog" style="margin:0 0 10px"><div class="h"><span>${t?`<a href="#konu/${t}">${esc(topicName(t))}</a>`:"Konu seçilmemiş"}</span><b>${v.k}/${v.n}</b></div><div class="bar thin ${v.k/v.n>=.7?"gr":"rd"}"><i style="width:${100*v.k/v.n}%"></i></div></div>`).join("")}</div>
  ${missed.length?`<div class="stack" style="gap:10px"><h3 style="margin:0">Bilemediklerin <span class="small mut">yarın tekrar listende</span></h3><div class="wgrid">${missed.map(id=>wcard({id,...DB.WRONGS[id]})).join("")}</div></div>`:""}
  <div class="row"><button class="btn" data-qagain="1">Yeni karışık test</button><a class="btn ghost" href="#yanlislar">Yanlış defterine dön</a></div>
 </div></section>`;
}
function qFinish(){
 const ids=Q.ids.filter(id=>id in Q.res),k=ids.filter(id=>Q.res[id]).length;
 if(ids.length&&!Q.saved){Q.saved=1;const h=[...(DB.S.wq||[]),{d:today(),n:ids.length,k,sec:Q.sec||"",tid:Q.tid||""}].slice(-50);
  setState({wq:h,[`logs.${today()}.wq`]:INC(ids.length),[`logs.${today()}.wqk`]:INC(k)})}
 Q.i=Q.ids.length;ls.set(QK,Q);
}

/* ================= 3. Zayıf konular paneli ================= */
export function weakPanel(panelHead){
 const wk=Date.now()-7*864e5,all=wlist();
 let src=all.filter(w=>(w.at||0)>=wk&&w.tid),label="bu hafta eklenen yanlışlara göre";
 if(src.length<3){src=all.filter(w=>!w.done&&w.tid);label="açık yanlışlara göre"}
 const c={};src.forEach(w=>{c[w.tid]=(c[w.tid]||0)+1});
 const top=Object.entries(c).sort((a,b)=>b[1]-a[1]).slice(0,3),mx=top[0]?.[1]||1;
 return `<div class="panel p-weak">${panelHead("target","rd","En çok yanlış","#yanlislar")}
  ${top.length?`<div class="stack" style="gap:12px">${top.map(([t,n],i)=>`<div><div class="row" style="justify-content:space-between;flex-wrap:nowrap;gap:8px"><a href="#konu/${t}" class="ell" style="margin:0;color:var(--ink);text-decoration:none"><b>${i+1}.</b> ${esc(topicName(t))}</a><b>${n}</b></div><span class="small mut">${esc(secName(secOf(t)))}</span><div class="bar thin rd"><i style="width:${100*n/mx}%"></i></div></div>`).join("")}</div>
   <span class="small mut">${label}</span>
   <a class="btn ghost wide" href="#karisik?tid=${top[0][0]}">“${esc(topicName(top[0][0]))}” için karışık test</a>`
  :`<p class="small mut" style="margin:0">Yanlış ekledikçe en çok zorlandığın konular burada sıralanır.</p><a class="btn ghost wide" href="#yanlislar">Yanlış defteri</a>`}
 </div>`;
}

/* ================= 4. Haftalık rapor ================= */
const monday=d=>{const x=new Date(d+"T12:00:00");const k=(x.getDay()+6)%7;return addD(d,-k)};
function weekData(m,len=7){
 const days=Array.from({length:len},(_,i)=>addD(m,i)),end=days[len-1],inW=d=>d&&d>=m&&d<=end;
 const L=days.map(d=>DB.S.logs[d]||{});
 const mins=L.map(l=>ctx.mins(l)),tot=mins.reduce((a,b)=>a+b,0);
 const q=L.reduce((a,l)=>a+(+l.q||0),0);
 const tests=Object.values(DB.TESTS).filter(t=>inW(t.date));
 const tD=tests.reduce((a,t)=>a+t.D,0),tN=tests.reduce((a,t)=>a+t.n,0);
 const wr=wlist().filter(w=>inW(w.date));
 const rev=L.reduce((a,l)=>a+(+l.wr||0)+(+l.wq||0),0),revk=L.reduce((a,l)=>a+(+l.wk||0)+(+l.wqk||0),0);
 const cr=L.reduce((a,l)=>a+(+l.cr||0),0),crk=L.reduce((a,l)=>a+(+l.crk||0),0);
 const vids=Object.values(DB.PROG).filter(p=>p.done&&inW(p.doneAt)).length;
 const vmin=L.reduce((a,l)=>a+(+l.vs||0),0)/60,pmin=L.reduce((a,l)=>a+(+l.ps||0),0)/60;
 const notes=nlist().filter(n=>inW(n.date)).length;
 const exams=DB.S.exams.filter(e=>inW(e.d));
 const active=mins.filter(x=>x>0).length;
 return {m,end,days,mins,tot,q,tests,tD,tN,wr,rev,revk,cr,crk,vids,vmin,pmin,notes,exams,active};
}
export function vRapor(q){
 const cur=monday(today()),m=q.get("w")||cur,isCur=m===cur,W=weekData(m),P=weekData(addD(m,-7),isCur?diff(m,today())+1:7);
 const delta=(a,b,u="")=>{const d=a-b;if(!b&&!a)return "";return `<span class="${d>=0?"up":"down"}">${d>=0?"↑":"↓"} ${nf(Math.round(Math.abs(d)*10)/10)}${u} geçen haftaya göre${isCur?" (aynı günler)":""}</span>`};
 const mx=Math.max(60,...W.mins),wEnd=addD(m,6);
 const bySec={};W.wr.forEach(w=>{const k=w.sec||"";bySec[k]=(bySec[k]||0)+1});
 const byWhy={};W.wr.forEach(w=>{if(w.why)byWhy[w.why]=(byWhy[w.why]||0)+1});
 const byT={};W.wr.forEach(w=>{if(w.tid)byT[w.tid]=(byT[w.tid]||0)+1});
 const tAcc={};W.tests.filter(t=>t.tid).forEach(t=>{const a=tAcc[t.tid]||(tAcc[t.tid]={D:0,n:0});a.D+=t.D;a.n+=t.n});
 const weakT=Object.entries(byT).sort((a,b)=>b[1]-a[1]).slice(0,5);
 const lowAcc=Object.entries(tAcc).map(([t,a])=>[t,a.D/a.n,a.n]).sort((a,b)=>a[1]-b[1]).slice(0,3);
 const DN=["Pzt","Sal","Çar","Per","Cum","Cmt","Paz"];
 return `<section class="band"><div class="wrap stack" style="gap:18px">
  <div class="row" style="justify-content:space-between;align-items:center">
   <div><h2 style="margin:0">${fmt(m)} – ${fmt(wEnd)}</h2><p class="mut" style="margin:4px 0 0">${isCur?"Bu hafta (devam ediyor)":"Haftalık rapor"}</p></div>
   <div class="row"><a class="btn ghost sm" href="#rapor?w=${addD(m,-7)}">‹ Önceki hafta</a>${isCur?"":`<a class="btn ghost sm" href="#rapor?w=${addD(m,7)}">Sonraki hafta ›</a><a class="btn ghost sm" href="#rapor">Bu hafta</a>`}</div>
  </div>
  <div class="kpis">
   <div class="kpi"><div><span class="kl">Toplam çalışma</span><b>${fmtDur(W.tot*60)}</b>${delta(W.tot/60,P.tot/60," sa")}<span class="small mut">${W.active}/7 gün çalıştın</span></div></div>
   <div class="kpi"><div><span class="kl">Çözülen soru</span><b>${W.q}</b>${delta(W.q,P.q)}<span class="small mut">${W.tests.length} test · ${W.tN?`%${Math.round(100*W.tD/W.tN)} doğru`:"test yok"}</span></div></div>
   <div class="kpi"><div><span class="kl">Yanlış defteri</span><b>+${W.wr.length} yeni</b><span class="small mut">${W.rev} tekrar · ${W.rev?`%${Math.round(100*W.revk/W.rev)} bildin`:"tekrar yok"}</span><span class="small mut">${W.cr} kart tekrarı${W.cr?` · %${Math.round(100*W.crk/W.cr)} bildin`:""}</span></div></div>
   <div class="kpi"><div><span class="kl">Video</span><b>${W.vids} bitti</b><span class="small mut">${fmtDur(W.vmin*60)} izleme · ${fmtDur(W.pmin*60)} pomodoro · ${W.notes} yeni not</span></div></div>
  </div>
  <div class="dgrid">
   <div class="panel" style="grid-column:span 7"><h3 style="margin:0">Günlere göre çalışma</h3>
    <div class="wbars">${W.mins.map((v,i)=>`<div><span class="small">${v?nf(Math.round(v/6)/10)+" sa":""}</span><i style="height:${Math.max(3,100*v/mx)}%" class="${W.days[i]===today()?"now":""}"></i><span class="small mut">${DN[i]}</span></div>`).join("")}</div>
   </div>
   <div class="panel" style="grid-column:span 5"><h3 style="margin:0">Yeni yanlışlar</h3>
    ${W.wr.length?`${Object.entries(bySec).sort((a,b)=>b[1]-a[1]).map(([k,n])=>`<div class="prog" style="margin:0"><div class="h"><span>${esc(secName(k))}</span><b>${n}</b></div><div class="bar thin rd"><i style="width:${100*n/W.wr.length}%"></i></div></div>`).join("")}
     ${Object.keys(byWhy).length?`<p class="small mut" style="margin:6px 0 0">En sık neden: <b>${WHY[Object.entries(byWhy).sort((a,b)=>b[1]-a[1])[0][0]]}</b></p>`:""}`:`<p class="small mut" style="margin:0">Bu hafta yanlış eklenmedi.</p>`}
   </div>
   <div class="panel" style="grid-column:span 6"><h3 style="margin:0">Odaklanman gereken konular</h3>
    ${weakT.length||lowAcc.length?`<ul class="klist">${weakT.map(([t,n])=>`<li><span class="ck">${n}</span><a href="#konu/${t}">${esc(topicName(t))}</a><span class="small mut">${n} yeni yanlış</span></li>`).join("")}${lowAcc.filter(([t])=>!byT[t]).map(([t,a,n])=>`<li><span class="ck">%${Math.round(a*100)}</span><a href="#konu/${t}">${esc(topicName(t))}</a><span class="small mut">testlerde ${n} sorudan %${Math.round(a*100)} doğru</span></li>`).join("")}</ul>`:`<p class="small mut" style="margin:0">Bu hafta öne çıkan zayıf konu yok.</p>`}
   </div>
   <div class="panel" style="grid-column:span 6"><h3 style="margin:0">Testler ve denemeler</h3>
    ${W.tests.length||W.exams.length?`<ul class="klist">${W.exams.map(e=>`<li><span class="ck d">D</span><span>${esc(e.name||e.t+" denemesi")}</span><span class="small mut">${e.t} · ${nf(e.D-e.Y/4)} net</span></li>`).join("")}${W.tests.filter(t=>t.kind!=="deneme").slice(0,8).map(t=>`<li><span class="ck">${t.n}</span><a href="#test/r/${Object.keys(DB.TESTS).find(k=>DB.TESTS[k]===t)}">${esc(t.name)}</a><span class="small mut">${t.D}/${t.Y}/${t.B} · %${Math.round(100*t.D/Math.max(1,t.n))}</span></li>`).join("")}</ul>`:`<p class="small mut" style="margin:0">Bu hafta test kaydı yok.</p>`}
   </div>
  </div>
 </div></section>`;
}
export function reportBanner(){
 const d=new Date().getDay();if(d!==0&&d!==1)return "";
 const m=d===1?addD(monday(today()),-7):monday(today());
 return `<a class="pin rbanner" href="#rapor?w=${m}">📊 ${d===1?"Geçen haftanın raporu hazır":"Bu haftanın raporu"} — ${fmt(m)} – ${fmt(addD(m,6))} · aç ›</a>`;
}

/* ================= olaylar ================= */
export const liveInsight=v=>v==="karisik";
export function afterInsight(v){if(v==="karisik")mountQuiz()}
document.addEventListener("click",e=>{
 const b=e.target.closest("button");if(!b)return;const d=b.dataset;
 if(d.kst){const[tid,k]=d.kst.split(":");const t=ctx.tp(tid);t.s[k]=t.s[k]?0:1;ctx.saveTopic(tid,t);ctx.rerender();return}
 if(d.kimp){const s=new Set(DB.S.imp||[]);s.has(d.kimp)?s.delete(d.kimp):s.add(d.kimp);setState({imp:[...s]});b.style.color=s.has(d.kimp)?"var(--gold)":"var(--line)";return}
 if(d.qstart){const p=shuffle(pool().map(w=>w.id));Q={ids:p.slice(0,+qs.n||p.length),i:0,res:{},sec:qs.sec,tid:qs.tid};qs.show=false;ls.set(QK,Q);ctx.rerender();scrollTo(0,0);return}
 if(d.qshow){qs.show=true;ctx.rerender();return}
 if(d.qans!=null){const id=Q.ids[Q.i],ok=d.qans==="1";Q.res[id]=ok;
  if(!ok)putIn("WRONGS",id,{rv:0,done:0,due:addD(today(),1)});
  Q.i++;qs.show=false;if(Q.i>=Q.ids.length)qFinish();ls.set(QK,Q);ctx.rerender();scrollTo(0,0);return}
 if(d.qquit){qFinish();ctx.rerender();return}
 if(d.qagain){Q=null;ls.set(QK,null);ctx.rerender();return}
});
document.addEventListener("change",e=>{
 const el=e.target,k=el.dataset.qs;if(!k)return;
 qs[k]=el.type==="checkbox"?el.checked:el.value;if(k==="sec")qs.tid="";ctx.rerender();
});
