import {firebaseConfig} from "./config.js";
import {EX,SECS,topicName,STG,STGN,PH,KEYS,DEFAULT_SOURCES,SOURCES_V2} from "./data.js";
import * as U from "./util.js";
import {DB,DEV,INC,DEL,setHandlers,startLocal,initFirebase,login,logout,setState,setStateLater,replaceState,putSource,putProg,putNote,putSettings,putLive,sendCmd,newId,norm} from "./store.js?v=5";
import * as ST from "./study.js?v=11";
import * as NT from "./notes.js?v=3";
import * as IN from "./insight.js?v=1";
import * as YT from "./yt.js";
import {WEEKS,dayPlan,currentWeek} from "./weeks.js?v=2";
const {esc,pad,ymd,parse,addD,diff,MON,WD,wdi,fmt,nf,fmtT,fmtDur,TYPES}=U;

let TODAY=ymd(new Date());
const rendered={};
const START="2026-11-30",FIRST="2026-12-01",AGS="2027-05-08",OABT="2027-05-09";
const RATES=[1,1.25,1.5,1.75,2];
const $=s=>document.querySelector(s);
let sel=TODAY<FIRST?FIRST:TODAY,curEx="oabt",ros=[],pendingRender=false,curView="",RES=null,noteFilter="all";
const setSync=t=>{const e=$("#sync");if(e)e.textContent=t};
const flash=(id,t,err)=>{const e=$("#"+id);if(e){e.textContent=t;e.classList.toggle("err",!!err)}};

/* ---------- yardımcılar ---------- */
const rate=()=>+DB.SET.rate||1;
const srcList=()=>Object.values(DB.SRC).sort((a,b)=>(a.o||99)-(b.o||99)||String(a.label).localeCompare(b.label,"tr"));
const findV=(sid,vid)=>(DB.SRC[sid]?.videos||[]).find(v=>v.id===vid);
const srcOf=vid=>srcList().find(s=>(s.videos||[]).some(v=>v.id===vid));
const tp=id=>{const t=DB.S.topics[id];return t?{s:(t.s||[0,0,0,0]).slice(),q:+t.q||0,d:+t.d||0,w:+t.w||0}:{s:[0,0,0,0],q:0,d:0,w:0}};
const saveTopic=(id,t)=>setState({["topics."+id]:t});
const tProg=id=>{const t=DB.S.topics[id];return t&&t.s?t.s.reduce((a,b)=>a+(+b||0),0)/4:0};
const sProg=sec=>sec.t.reduce((a,_,i)=>a+tProg(sec.id+i),0)/sec.t.length;
const xProg=ex=>ex.secs.reduce((a,s)=>a+s.q*sProg(s),0)/ex.total;
const pc=x=>Math.round(x*100)+"%";
const lg=d=>DB.S.logs[d]||{};
const mins=l=>(+l.m||0)+((+l.vs||0)+(+l.ts||0)+(+l.ps||0))/60;
const active=d=>{const l=DB.S.logs[d];return !!l&&(mins(l)>0||(+l.q||0)>0||(l.done||[]).length>0)};
const net=e=>e.D-e.Y/4;
const notesOf=vid=>Object.entries(DB.NOTES).filter(([,n])=>n.vid===vid).map(([id,n])=>({id,...n})).sort((a,b)=>a.t-b.t);
const openA=()=>Object.values(DB.NOTES).filter(n=>n.k==="a"&&!n.ok).length;
// Haftalık plan işaretleri
const wpd=k=>(DB.S.wp&&DB.S.wp[k])||{};
const wpCount=(k,n)=>Object.keys(wpd(k)).filter(i=>+i<n).length;
const wpText=([b,t])=>(b?b+" — ":"")+t;
const izle=(sid,vid,t)=>`#izle/${sid}/${vid}${t!=null?"?t="+Math.floor(t):""}`;

// Konuya bağlı videolar
function topicVids(tid,role){const out=[];for(const s of srcList()){if(role&&s.role!==role)continue;for(const v of s.videos||[])if(!v.skip&&(v.tp||[]).includes(tid))out.push({s,v})}return out}
// Bir konunun tüm ana kaynak videoları bitti → "K"; tekrar kaynağınınkiler bitti → "T1"
function autoTopics(sid,vid){
 const s=DB.SRC[sid],v=findV(sid,vid);if(!s||!v)return;
 for(const tid of v.tp||[]){const all=topicVids(tid,s.role);if(!all.length||!all.every(x=>DB.PROG[x.v.id]?.done))continue;
  const i=s.role==="tekrar"?2:0,t=tp(tid);if(!t.s[i]){t.s[i]=1;saveTopic(tid,t)}}
}
function setDone(sid,vid,done){
 const p={done:done?1:0,src:sid};if(done){p.doneAt=TODAY;if(!DB.PROG[vid]?.rv)p.rv=0}else p.doneAt=null;
 putProg(vid,p);
 if(done){const s=DB.SRC[sid];if(s&&!s.start&&s.plan)putSource(sid,{...s,start:TODAY});autoTopics(sid,vid)}
}
function paceText(s){
 const p=U.pace(s,DB.PROG,TODAY);
 if(!p.n)return {p,html:`<span class="pace mut">Henüz oynatma listesi bağlanmadı.</span>`};
 if(p.done>=p.n)return {p,html:`<span class="pace ahead">Tamamlandı 🎉</span>`};
 if(!s.plan)return {p,html:`<span class="pace mut">${s.role==="tekrar"?"Tekrar kaynağı; plan süresi yok.":"Plan süresi girilmedi · kaynak ayarlarından gün sayısı ekleyebilirsin."}</span>`};
 const spread=s.camp&&s.camp!==s.plan?` · ${s.camp} günlük kamp, ${s.plan} güne yayılmış`:"";
 if(p.notStarted)return {p,html:`<span class="pace mut">Başlamadın · günde ~${nf(Math.round(p.n/s.plan*10)/10)} video${spread}</span>`};
 const d=p.delta,cls=d>0?"ahead":d<0?"behind":"";
 const tx=d>0?`plandan ${d} video öndesin`:d<0?`plandan ${-d} video gerideysin`:"plana uygun gidiyorsun";
 return {p,html:`<span class="pace ${cls}">Gün ${Math.min(p.day,s.plan)}/${s.plan} · ${tx}${spread}</span>`};
}
const roleTag=s=>s.role==="tekrar"?`<span class="tag ac">Tekrar</span>`:`<span class="tag">Ana kaynak</span>`;

/* ---------- canlı panel (tablet) ---------- */
const liveOn=()=>{const L=DB.LIVE;if(!L||L.dev===DEV||!L.vid)return false;const age=Date.now()-L.at;return L.playing?age<60000:age<3*3600e3};
const liveT=()=>{const L=DB.LIVE;if(!L)return 0;let t=+L.t||0;if(L.playing)t+=(Date.now()-L.at)/1000*(+L.rate||1);return L.d?Math.min(t,L.d):t};
function liveHTML(){
 if(!liveOn())return "";
 return `<div class="live" id="live">
  <div class="row" style="justify-content:space-between"><span class="small" id="lv-st"></span><a class="small" style="color:#fff" id="lv-open" href="#">Bu cihazda aç</a></div>
  <div class="t1" id="lv-title"></div>
  <div class="row" style="align-items:flex-end;gap:16px"><span class="clock" id="lv-clock">0:00</span><span class="small" id="lv-dur"></span></div>
  <div class="bar thin"><i id="lv-bar" style="width:0"></i></div>
  <div class="row"><button class="btn ghost sm" data-cmd="back">−10 sn</button><button class="btn sm" data-cmd="toggle" id="lv-tg">⏯</button><button class="btn ghost sm" data-cmd="fwd">+10 sn</button></div>
  <div class="row"><input type="text" id="lvx" placeholder="Bu ana not ekle…" style="flex:1;min-width:180px"><button class="btn sm" data-lvnote="n">Not</button><button class="btn ghost sm" data-lvnote="a">Anlamadım</button></div>
  <ul class="notes" id="lv-notes" style="max-height:30vh"></ul>
 </div>`;
}
function updateLive(){
 const box=$("#livebox");if(!box)return;
 if(!!$("#live")!==liveOn()){box.innerHTML=liveHTML();}
 const L=DB.LIVE;if(!liveOn()||!$("#live"))return;
 const s=DB.SRC[L.src];
 $("#lv-st").textContent=(L.playing?"● Bilgisayarda oynatılıyor":"❚❚ Duraklatıldı")+(s?" · "+s.label:"");
 $("#lv-title").textContent=L.title||"";
 $("#lv-open").href=izle(L.src,L.vid,liveT());
 $("#lv-dur").textContent=L.d?"/ "+fmtT(L.d)+" · "+nf(+L.rate||1)+"x":"";
 tickLive();
 $("#lv-notes").innerHTML=notesOf(L.vid).slice().reverse().slice(0,8).map(noteLi).join("")||`<li class="mut small" style="display:block">Bu videoda henüz not yok.</li>`;
}
function tickLive(){if(!$("#live")||!DB.LIVE)return;const t=liveT();$("#lv-clock").textContent=fmtT(t);if(DB.LIVE.d)$("#lv-bar").style.width=Math.min(100,100*t/DB.LIVE.d)+"%"}
setInterval(()=>{tickLive();if($("#livebox")&&!!$("#live")!==liveOn())updateLive()},1000);

function noteLi(n){
 const link=n.src?izle(n.src,n.vid,Math.max(0,n.t-2)):"#";
 const inPlayer=curView==="izle"&&PS.vid===n.vid;
 const ts=inPlayer?`<button class="ts" data-seek="${n.t}">${fmtT(n.t)}</button>`:`<a class="ts" href="${link}">${fmtT(n.t)}</a>`;
 return `<li class="${n.k==="a"?"a":""} ${n.ok?"ok":""}">${ts}<span>${n.k==="a"?`<b style="color:var(--ac)">Anlamadım</b>${n.x?" · ":""}`:""}${esc(n.x)}</span><span class="row" style="gap:0;flex-wrap:nowrap">${n.k==="a"?`<button class="x" data-nok="${n.id}" title="${n.ok?"Açık yap":"Anladım, kapat"}" aria-label="Çözüldü">${n.ok?"↺":"✓"}</button>`:""}<button class="x" data-ndel="${n.id}" title="Sil" aria-label="Notu sil">×</button></span></li>`;
}

/* ---------- Bugün ---------- */
function heat(){
 let m="",h="",lastM=-1;
 for(let w=0;w<23;w++){const mo=parse(addD(START,w*7+6)).getMonth();if(mo!==lastM){m+=`<span style="grid-column:${w+1}/span 3">${MON[mo].slice(0,3)}</span>`;lastM=mo}}
 for(let i=0;i<161;i++){const d=addD(START,i),l=lg(d),q=+l.q||0,mn=Math.round(mins(l));
  let c=d<FIRST?"out":q>=150?"l4":q>=100?"l3":q>=50?"l2":(q>0||mn>0||(l.done||[]).length)?"l1":"";
  if(d===AGS||d===OABT)c="exam";if(d===TODAY)c+=" today";if(d===sel)c+=" sel";
  h+=`<button class="${c}" data-day="${d}" aria-label="${fmt(d)} ${WD[wdi(d)]}: ${q} soru, ${mn} dk" title="${fmt(d)} · ${q} soru · ${mn} dk"></button>`}
 return `<div class="months" aria-hidden="true">${m}</div><div class="heat">${h}</div>`}
function stats(){let q=0,m=0,days=0;for(const k in DB.S.logs){const l=DB.S.logs[k];q+=+l.q||0;m+=mins(l);if(active(k))days++}
 let st=0,d=active(TODAY)?TODAY:addD(TODAY,-1);while(active(d)){st++;d=addD(d,-1)}return{q,m,days,st}}
function todayVideos(){
 const rows=srcList().filter(s=>(s.videos||[]).length&&s.role!=="tekrar").map(s=>{const n=U.nextVideo(s,DB.PROG);return n?{s,n}:null}).filter(Boolean);
 const started=rows.filter(r=>r.s.start||(r.s.videos||[]).some(v=>DB.PROG[v.id]?.p>0));
 const list=(started.length?started:rows).slice(0,4);
 const due=dueReviews().length,oa=openA(),vm=Math.round((+lg(TODAY).vs||0)/60);
 return `<div class="card stack" style="margin-bottom:24px;gap:12px">
  <div class="xh"><h3 style="margin:0">Videolar</h3><span class="small mut">bugün ${vm} dk izlendi</span></div>
  ${list.length?list.map(({s,n})=>`<div class="next" style="border:0;padding:0;display:grid;gap:4px"><div class="row" style="justify-content:space-between"><b>${esc(s.label)}</b>${paceText(s).html}</div><div class="row" style="justify-content:space-between;flex-wrap:nowrap"><span class="small" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">Sıradaki: ${esc(n.t)}</span><a class="btn sm" href="${izle(s.id,n.id)}">İzle</a></div></div>`).join(""):`<p class="mut" style="margin:0">Kamplara oynatma listesi bağlayınca sıradaki videolar burada görünür. <a href="#videolar">Videolar →</a></p>`}
  ${due||oa?`<div class="row small">${due?`<a href="#tekrar" class="tag ac">${due} tekrar zamanı gelen video</a>`:""}${oa?`<a href="#notlar" class="tag ac">${oa} açık “anlamadım”</a>`:""}</div>`:""}
 </div>`;
}
// Küçük çizimler: halka, çizgi, çubuk
const ring=(f,col,label,sub)=>{const r=52,c=2*Math.PI*r,v=Math.max(0,Math.min(1,f||0));return `<svg class="ring" viewBox="0 0 132 132" role="img" aria-label="${label}"><circle cx="66" cy="66" r="${r}" class="rt"/><circle cx="66" cy="66" r="${r}" class="rv" style="stroke:${col}" stroke-dasharray="${c*v} ${c}" transform="rotate(-90 66 66)"/><text x="66" y="${sub?66:72}" text-anchor="middle" class="rl">${label}</text>${sub?`<text x="66" y="86" text-anchor="middle" class="rs">${sub}</text>`:""}</svg>`};
const donut=(parts)=>{const r=52,c=2*Math.PI*r,t=parts.reduce((a,p)=>a+p[0],0)||1;let o=0;return parts.map(([v,col])=>{const l=c*v/t,sv=`<circle cx="66" cy="66" r="${r}" class="rv" style="stroke:${col}" stroke-dasharray="${l} ${c-l}" stroke-dashoffset="${-o}" transform="rotate(-90 66 66)"/>`;o+=l;return sv}).join("")};
const spark=(vals,col)=>{if(vals.length<2||!vals.some(v=>v))return "";const W=110,H=42,mx=Math.max(...vals,1);const pts=vals.map((v,i)=>[i*W/(vals.length-1),H-4-(H-8)*v/mx]);const d=pts.map((p,i)=>(i?"L":"M")+p[0].toFixed(1)+" "+p[1].toFixed(1)).join(" ");
 return `<svg class="spark" viewBox="0 0 ${W} ${H}" aria-hidden="true"><defs><linearGradient id="g${col.slice(1)}" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${col}" stop-opacity=".35"/><stop offset="1" stop-color="${col}" stop-opacity="0"/></linearGradient></defs><path d="${d} L${W} ${H} L0 ${H}Z" fill="url(#g${col.slice(1)})"/><path d="${d}" fill="none" stroke="${col}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`};
const ICN={cal:'<path d="M4 7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z"/><path d="M4 10h16M8 3v4M16 3v4"/>',ok:'<rect x="3" y="3" width="18" height="18" rx="5"/><path d="m8 12 3 3 5-6"/>',cup:'<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M17 5h3a3 3 0 0 1-3 4M7 5H4a3 3 0 0 0 3 4"/>',target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/>',x:'<rect x="3" y="3" width="18" height="18" rx="5"/><path d="m9 9 6 6M15 9l-6 6"/>',play:'<path d="M7 5v14l12-7z"/>',book:'<path d="M3 5a2 2 0 0 1 2-2h5v17H5a2 2 0 0 1-2-2zM21 5a2 2 0 0 0-2-2h-5v17h5a2 2 0 0 0 2-2z"/>',clip:'<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1M9 10h6M9 14h6"/>',gear:'<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',arr:'<path d="m9 6 6 6-6 6"/>'};
const ic=(k,cls="")=>`<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICN[k]}</svg>`;
const panelHead=(k,cls,t,href,extra="")=>`<div class="phd"><span class="pi ${cls}">${ic(k)}</span><h3>${t}</h3>${extra}${href?`<a class="go" href="${href}" aria-label="${t} sayfasını aç">${ic("arr")}</a>`:""}</div>`;
function dash(){
 const s=stats(),days=Array.from({length:14},(_,i)=>addD(TODAY,i-13));
 const dm=days.map(d=>mins(lg(d)));const wk=dm.slice(7).reduce((a,b)=>a+b,0);
 const allT=EX.flatMap(x=>x.secs.flatMap(sc=>sc.t.map((_,i)=>sc.id+i)));const doneT=allT.filter(id=>DB.S.topics[id]?.s?.[0]).length;
 const ex=DB.S.exams.filter(e=>e.t==="ÖABT").sort((a,b)=>a.d<b.d?-1:1),en=ex.map(net);
 const avg=en.length?en.slice(-5).reduce((a,b)=>a+b,0)/Math.min(5,en.length):null,prevAvg=en.length>5?en.slice(-10,-5).reduce((a,b)=>a+b,0)/Math.min(5,en.length-5):null;
 const T=Object.values(DB.TESTS);const td=T.reduce((a,t)=>a+t.D,0),ty=T.reduce((a,t)=>a+t.Y,0),tb=T.reduce((a,t)=>a+t.B,0);
 let qd=0,qq=0;for(const id in DB.S.topics){const t=DB.S.topics[id];qd+=+t.d||0;qq+=+t.q||0}
 const acc=qq?qd/qq:null,goal=+DB.SET.goal||85;
 return `<div class="kpis">
  <div class="kpi"><span class="pi pu">${ic("cal")}</span><div><span class="kl">Toplam çalışma süren</span><b>${nf(Math.round(s.m/6)/10)} sa</b><span class="up" title="son 7 gün">↑ +${nf(Math.round(wk/6)/10)} sa</span></div>${spark(dm,"#8b6cff")}</div>
  <div class="kpi"><span class="pi gr">${ic("ok")}</span><div style="flex:1"><span class="kl">Tamamlanan konular</span><b>${doneT} / ${allT.length}</b><div class="row" style="flex-wrap:nowrap;gap:10px"><div class="bar thin gr" style="flex:1"><i style="width:${pc(doneT/allT.length)}"></i></div><span class="small mut">%${Math.round(100*doneT/allT.length)}</span></div></div></div>
  <div class="kpi"><span class="pi go">${ic("cup")}</span><div><span class="kl">ÖABT deneme ortalaman</span><b>${avg==null?"–":nf(Math.round(avg*10)/10)}</b>${avg!=null&&prevAvg!=null?`<span class="${avg>=prevAvg?"up":"down"}">${avg>=prevAvg?"↑":"↓"} ${nf(Math.round(Math.abs(avg-prevAvg)*10)/10)}</span>`:`<span class="small mut">${en.length?"son "+Math.min(5,en.length)+" deneme":"henüz deneme yok"}</span>`}</div>${spark(en.slice(-10),"#f5b301")}</div>
  <div class="kpi"><span class="pi rd">${ic("target")}</span><div style="flex:1"><span class="kl">Başarı hedefi (soru)</span><b>${acc==null?"–":"%"+Math.round(acc*100)} <small class="mut">/ ≥ %${goal}</small></b><div class="bar thin ${acc!=null&&acc*100>=goal?"gr":"rd"}"><i style="width:${acc==null?0:Math.min(100,100*acc*100/goal)}%"></i></div></div></div>
 </div>`;
}
function vBugun(){
 const l=lg(TODAY),dp=dayPlan(TODAY),blocks=dp?dp.items.map(wpText):DB.S.week[wdi(TODAY)]||[],done=dp?Object.keys(wpd(TODAY)).map(Number):l.done||[];
 const bf=blocks.length?done.filter(i=>i<blocks.length).length/blocks.length:0;
 const now=new Date(),dstr=`${now.getDate()} ${MON[now.getMonth()]} ${now.getFullYear()}, ${["Pazar","Pazartesi","Salı","Çarşamba","Perşembe","Cuma","Cumartesi"][now.getDay()]}`;
 // sıradaki video
 const rows=srcList().filter(s=>(s.videos||[]).length&&s.role!=="tekrar").map(s=>({s,n:U.nextVideo(s,DB.PROG)})).filter(r=>r.n);
 const nx=rows.find(r=>r.s.start)||rows[0];
 const vids=srcList().filter(s=>s.role!=="tekrar").flatMap(s=>(s.videos||[]).filter(v=>!v.skip));const vd=vids.filter(v=>DB.PROG[v.id]?.done).length;
 const T=Object.values(DB.TESTS);const td=T.reduce((a,t)=>a+t.D,0),ty=T.reduce((a,t)=>a+t.Y,0),tb=T.reduce((a,t)=>a+t.B,0),tt=td+ty+tb;
 const allT=EX.flatMap(x=>x.secs.flatMap(sc=>sc.t.map((_,i)=>sc.id+i)));const kd=allT.filter(id=>DB.S.topics[id]?.s?.[0]).length;
 const o=EX.find(x=>x.id==="oabt"),op=xProg(o);
 const ex=DB.S.exams.slice().sort((a,b)=>a.d<b.d?-1:1).slice(-8),le=ex[ex.length-1];
 const dueW=ST.dueWrongs().length,pm=Math.round((+l.ps||0)/60),tst=T.filter(t=>t.date===TODAY);
 const plan=[0,1,2].map(k=>{const d=addD(TODAY,k),p=dayPlan(d);return {d,w:WD[wdi(d)].slice(0,3),b:p?p.t:(DB.S.week[wdi(d)]||[]).slice(0,2).join(" + ")||"—"}});
 const ld=lg(sel),sp=dayPlan(sel),sblocks=sp?sp.items.map(wpText):DB.S.week[wdi(sel)]||[],sdone=sp?Object.keys(wpd(sel)).map(Number):ld.done||[],dl=sel===TODAY?"Bugün":fmt(sel);
 return `<section class="band dash"><div class="wrap stack" style="gap:20px">
  <div id="livebox">${liveHTML()}</div>
  ${IN.reportBanner()}
  ${dash()}
  <div class="dgrid">
   <div class="panel p-today">${panelHead("cal","pu","Bugün","",`<span class="small mut ml">${dstr}</span>`)}
    <div class="today-b">${ring(bf,"#22c55e","%"+Math.round(bf*100),"Tamamlandı")}
     <ul class="checks">${blocks.map((b,i)=>`<li><label class="${done.includes(i)?"done":""}"><input type="checkbox" ${dp?`data-wp="${TODAY}" data-i="${i}"`:`data-blk="${i}" data-today="1"`} ${done.includes(i)?"checked":""}><span>${esc(b)}</span></label></li>`).join("")||`<li class="mut small">Bugün için plan bloğu yok. <a href="#plan">Plan</a>'dan ekle.</li>`}</ul></div>
    <a class="btn wide" href="${nx?izle(nx.s.id,nx.n.id):"#calis"}">${ic("play")} Çalışmaya devam et</a>
   </div>
   <div class="panel">${panelHead("ok","gr","Çalış","#calis")}
    <div class="mini-stats"><div><b>${pm}</b><span>dk odak</span></div><div><b>${tst.length}</b><span>test</span></div><div><b>${tst.reduce((a,t)=>a+t.n,0)}</b><span>soru</span></div></div>
    <p class="small mut" style="text-align:center;margin:0">Pomodoro başlat ya da test çözmeye geç; süreler bugünün kaydına eklenir.</p>
    <div class="row" style="flex-wrap:nowrap"><a class="btn ghost wide" href="#calis">🍅 Pomodoro</a><a class="btn ghost wide" href="#calis">+ Test çöz</a></div>
   </div>
   <div class="panel">${panelHead("x","rd","Yanlışlar","#yanlislar")}
    <div class="donut-b"><svg class="ring" viewBox="0 0 132 132" role="img" aria-label="Test sonuçları"><circle cx="66" cy="66" r="52" class="rt"/>${tt?donut([[td,"#22c55e"],[ty,"#ef4444"],[tb,"#a5a8c8"]]):""}<text x="66" y="72" text-anchor="middle" class="rl">${tt?"%"+Math.round(100*ty/tt):"–"}</text></svg>
     <ul class="legend2"><li><i style="background:#22c55e"></i>Doğru<b>${td}</b></li><li><i style="background:#ef4444"></i>Yanlış<b>${ty}</b></li><li><i style="background:#a5a8c8"></i>Boş<b>${tb}</b></li></ul></div>
    <a class="btn ghost wide" href="${dueW?"#yanlislar/tekrar":"#yanlislar"}">${dueW?`${dueW} yanlışı tekrar et`:"Yanlışları incele"}</a>
   </div>
   <div class="panel">${panelHead("play","pu","Videolar","#videolar")}
    <div class="vid-b">${nx?`<a class="thumb" href="${izle(nx.s.id,nx.n.id)}" style="background-image:url(https://i.ytimg.com/vi/${nx.n.id}/mqdefault.jpg)">${ic("play")}</a>`:`<a class="thumb" href="#videolar">${ic("play")}</a>`}
     <div style="flex:1"><span class="small mut">İzlenen video</span><b class="big2">${vd} / ${vids.length}</b><div class="bar thin"><i style="width:${vids.length?pc(vd/vids.length):0}"></i></div>${nx?`<span class="small mut ell">Sıradaki: ${esc(nx.n.t)}</span>`:""}</div></div>
    <a class="btn ghost wide" href="#videolar">Videolarımı görüntüle</a>
   </div>
   <div class="panel">${panelHead("book","pu","Konular","#konular")}
    <div class="donut-b">${ring(op,"#22c55e","%"+Math.round(op*100))}
     <ul class="legend2"><li><i style="background:#22c55e"></i>Tamamlanan<b>${kd}</b></li><li><i style="background:#ef4444"></i>Kalan<b>${allT.length-kd}</b></li></ul></div>
    <a class="btn ghost wide" href="#konular">Konu listesini aç</a>
   </div>
   <div class="panel">${panelHead("clip","pu","Denemeler","#denemeler")}
    <div class="bars-b"><div class="bars">${ex.length?ex.map(e=>{const mx=e.t==="AGS"?80:50;return `<i style="height:${Math.max(6,100*Math.max(0,net(e))/mx)}%" title="${fmt(e.d)} ${e.t}: ${nf(net(e))}"></i>`}).join(""):Array.from({length:8},()=>`<i class="ph0"></i>`).join("")}</div>
     <div><span class="small mut">Son deneme</span><b class="big2">${le?`${nf(net(le))} / ${le.t==="AGS"?80:50}`:"–"}</b>${le?`<span class="small mut">${le.t} · ${fmt(le.d)}</span>`:`<span class="small mut">henüz yok</span>`}</div></div>
    <a class="btn ghost wide" href="#denemeler">Denemeleri görüntüle</a>
   </div>
   ${IN.weakPanel(panelHead)}
   <div class="panel p-plan">${panelHead("cal","pu","Plan","#plan")}
    <ul class="plan3">${plan.map(p=>`<li><span>${fmt(p.d)}</span><span class="mut">${p.w}</span><span>${esc(p.b)}</span></li>`).join("")}</ul>
    <a class="btn ghost wide" href="#hafta">${ic("cal")} Haftalık planı görüntüle</a>
   </div>
   <div class="panel p-set">${panelHead("gear","pu","Ayarlar","#ayarlar")}
    <div class="setlinks"><a href="#ayarlar">YouTube anahtarı</a><a href="#ayarlar">Varsayılan hız</a><a href="#ayarlar">Veri yedekleme</a><a href="#ayarlar">Eski siteden aktar</a><button data-theme-toggle="1">Görünüm (koyu / açık)</button>${DB.mode==="fb"?`<a href="#ayarlar">Hesap: ${esc(DB.user?.email||"")}</a>`:""}</div>
   </div>
  </div>
  <div class="panel" id="log">
   ${panelHead("cal","pu","Gün kaydı ve hazırlık takvimi")}
   <div class="heatwrap">${heat()}</div>
   <div class="daynav"><button class="btn ghost sm" data-mv="-1" aria-label="Önceki gün">‹</button><b>${dl} · ${WD[wdi(sel)]}</b><button class="btn ghost sm" data-mv="1" aria-label="Sonraki gün">›</button></div>
   ${sel!==TODAY?`<ul class="blocks">${sblocks.map((b,i)=>`<li><label class="${sdone.includes(i)?"done":""}"><input type="checkbox" ${sp?`data-wp="${sel}" data-i="${i}"`:`data-blk="${i}"`} ${sdone.includes(i)?"checked":""}><span>${esc(b)}</span></label></li>`).join("")}</ul>`:""}
   <div class="fields"><label class="f">Çalışma süresi (dk)<input type="number" inputmode="numeric" min="0" id="lm" value="${+ld.m||""}" placeholder="0"></label><label class="f">Çözülen soru<input type="number" inputmode="numeric" min="0" id="lq" value="${+ld.q||""}" placeholder="0"></label></div>
   <p class="small mut" style="margin:8px 0 0">Otomatik eklenen: ${Math.round((+ld.vs||0)/60)} dk video · ${Math.round((+ld.ps||0)/60)} dk pomodoro · ${Math.round((+ld.ts||0)/60)} dk test</p>
   <div class="row quick"><button class="btn ghost sm" data-add="m:30">+30 dk</button><button class="btn ghost sm" data-add="m:60">+1 saat</button><button class="btn ghost sm" data-add="q:10">+10 soru</button><button class="btn ghost sm" data-add="q:20">+20 soru</button></div>
   <label class="f">Günün notu<textarea id="ln" placeholder="Zorlandığın yer, yanlış defterine eklenecekler…">${esc(ld.n||"")}</textarea></label>
  </div>
 </div></section>`}

/* ---------- Videolar ---------- */
function vVideolar(){
 const list=srcList(),due=dueReviews().length,oa=openA();
 const totalRem=list.filter(s=>s.role!=="tekrar").reduce((a,s)=>a+U.remaining(s,DB.PROG,rate()),0);
 return `<section class="band"><div class="wrap stack" style="gap:24px">
  <div id="livebox">${liveHTML()}</div>
  <div class="row" style="justify-content:space-between;align-items:flex-end">
   <div><h2 style="margin:0">Kamplar</h2><p class="mut" style="margin:6px 0 0">Ana kaynaklarda kalan izleme: <b>${fmtDur(totalRem)}</b> (${nf(rate())}x hızla)</p></div>
   <div class="row"><a class="btn ghost" href="#notlar">Notlar${oa?` · ${oa} açık`:""}</a><a class="btn ghost" href="#tekrar">Tekrar${due?` · ${due}`:""}</a><button class="btn" data-newsrc="1">+ Kaynak ekle</button></div>
  </div>
  ${DB.mode==="fb"&&!DB.SET.ytKey?`<div class="pin">Oynatma listelerini bağlamak için önce <a href="#ayarlar">Ayarlar</a>'a YouTube API anahtarını gir.</div>`:""}
  ${campGroups(list)}
  <p class="small mut">Bilgisayarda bir videoyu açtığında tablet ya da telefondan bu sayfayı açarsan üstte canlı panel çıkar: oradan duraklatıp o ana not ekleyebilirsin.</p>
 </div></section>`;
}
function campGroups(list){
 const g=[["ÖABT · Fizik, Kimya, Biyoloji",s=>["fiz","kim","biy"].includes(s.sec)],["ÖABT · Diğer dersler",s=>SECS[s.sec]?.ex==="oabt"&&!["fiz","kim","biy"].includes(s.sec)],["AGS",s=>SECS[s.sec]?.ex==="ags"],["Diğer",s=>!SECS[s.sec]]];
 return g.map(([t,f])=>{const ls=list.filter(f);if(!ls.length)return "";const linked=ls.filter(s=>(s.videos||[]).length).length;
  return `<section class="stack" style="gap:12px"><div class="xh"><h3 style="margin:0">${t}</h3><span class="small mut">${linked}/${ls.length} kaynak bağlı</span></div><div class="camps">${ls.map(campCard).join("")}</div></section>`}).join("");
}
// Eski hesaplara yeni varsayılan kaynakları bir kez ekle
let migrated=false;
function migrate(){
 if(migrated||!DB.ready||DB.S.seeded2)return;migrated=true;
 for(const s of DEFAULT_SOURCES)if(SOURCES_V2.includes(s.id)&&!DB.SRC[s.id])putSource(s.id,{...s,videos:[]});
 setState({seeded2:1});
}
function campCard(s){
 const {p,html}=paceText(s),n=U.nextVideo(s,DB.PROG),rem=U.remaining(s,DB.PROG,rate());
 return `<div class="card camp">
  <div class="hd"><b>${esc(s.label)}</b>${roleTag(s)}</div>
  <div class="small mut">${esc(s.teacher||"")}${s.plTitle?" · "+esc(s.plTitle):""}</div>
  ${s.note?`<div class="pin">${esc(s.note)}</div>`:""}
  ${p.n?`<div class="bar"><i style="width:${pc(p.pct)}"></i></div><div class="row small" style="justify-content:space-between"><span><b>${p.done}</b>/${p.n} video · ${pc(p.pct)}</span><span class="mut">kalan ${fmtDur(rem)}</span></div>`:""}
  ${html}
  ${n?`<div class="next row" style="justify-content:space-between;flex-wrap:nowrap"><span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">Sıradaki: ${esc(n.t)}</span><a class="btn sm" href="${izle(s.id,n.id)}">İzle</a></div>`:""}
  <div class="row"><a class="btn ghost sm" href="#kaynak/${s.id}">${p.n?"Videolar ve ayarlar":"Oynatma listesi bağla"}</a></div>
 </div>`;
}
function vKaynak(sid){
 const s=DB.SRC[sid];if(!s)return `<section class="band"><div class="wrap"><p>Kaynak bulunamadı. <a href="#videolar">Videolar</a></p></div></section>`;
 const {p,html}=paceText(s),vids=s.videos||[];
 const secOpts=Object.values(SECS).map(x=>`<option value="${x.id}" ${x.id===s.sec?"selected":""}>${x.ex==="ags"?"AGS":"ÖABT"} · ${esc(x.n)}</option>`).join("");
 const tOpts=(cur)=>`<option value="">— konu yok</option>`+(SECS[s.sec]?.t||[]).map((n,i)=>`<option value="${s.sec+i}" ${cur===s.sec+i?"selected":""}>${esc(n)}</option>`).join("");
 const res=RES&&RES.sid===sid?RES:null;
 return `<section class="band"><div class="wrap stack" style="gap:20px">
  <div class="small"><a href="#videolar">Videolar</a> ›</div>
  <div><div class="row"><h2 style="margin:0">${esc(s.label)}</h2>${roleTag(s)}</div><p class="mut" style="margin:6px 0 0">${esc(s.teacher||"")}${s.plTitle?` · <a href="https://www.youtube.com/playlist?list=${esc(s.pl)}" target="_blank" rel="noopener">${esc(s.plTitle)}</a>`:""}${s.ch?" · "+esc(s.ch):""}</p></div>
  ${s.note?`<div class="pin">${esc(s.note)}</div>`:""}
  ${p.n?`<div class="card stack" style="gap:8px"><div class="bar"><i style="width:${pc(p.pct)}"></i></div><div class="row" style="justify-content:space-between"><span><b>${p.done}</b>/${p.n} video · ${pc(p.pct)}</span><span class="mut small">kalan ${fmtDur(U.remaining(s,DB.PROG,rate()))} (${nf(rate())}x) · ${fmtDur(U.remaining(s,DB.PROG,1))} (1x)</span></div>${html}</div>`:""}

  <details class="card" ${vids.length?"":"open"}><summary>${vids.length?"Oynatma listesini değiştir / yenile":"Oynatma listesi bağla"}</summary>
   <div class="stack" style="gap:12px;margin-top:12px">
    <form class="row" data-form="search"><input type="search" name="q" value="${esc(res?.q??s.q??"")}" placeholder="Ör. Özcan Aykın 55 günde TYT fizik" style="flex:1;min-width:220px"><button class="btn" type="submit">YouTube'da ara</button></form>
    <form class="row" data-form="link"><input type="text" name="u" placeholder="ya da oynatma listesi / kanal / video bağlantısı yapıştır" style="flex:1;min-width:220px"><button class="btn ghost" type="submit">Getir</button></form>
    ${s.pl?`<div class="row"><button class="btn ghost sm" data-refetch="${sid}">Listeyi yenile (yeni videoları ekler)</button><span class="small mut">Konu eşleştirmelerin korunur.</span></div>`:""}
    <span class="msg" id="kmsg"></span>
    ${res?`${res.channel?`<p class="small mut" style="margin:0">${esc(res.channel)} kanalının oynatma listeleri:</p>`:""}<ul class="results">${res.items.map(r=>`<li>${r.img?`<img src="${esc(r.img)}" alt="" loading="lazy">`:"<span></span>"}<span><b>${esc(r.title)}</b><br><span class="small mut">${esc(r.ch||"")}${r.count!=null?` · ${r.count} video`:""}</span></span><button class="btn sm" data-pick="${esc(r.id)}">Seç</button></li>`).join("")||`<li style="display:block" class="mut">Sonuç yok.</li>`}</ul>`:""}
    <p class="small mut" style="margin:0">Arama günlük kotadan 100 birim harcar (günde 10.000), bağlantı yapıştırmak neredeyse hiç harcamaz.</p>
   </div>
  </details>

  ${vids.length?`<div class="card">
   <div class="xh"><h3 style="margin:0">Videolar</h3><span class="small mut">Konu eşleştirmesi başlıktan önerildi, değiştirebilirsin</span></div>
   ${vids.map((v,i)=>{const pr=DB.PROG[v.id]||{};const pct=pr.done?100:Math.round(100*(pr.p||0));return `<div class="vt" ${v.skip?'style="opacity:.45"':""}>
    <span class="n ix">${i+1}</span><input type="checkbox" data-vdone="${v.id}" ${pr.done?"checked":""} aria-label="İzlendi">
    <span><a href="${izle(sid,v.id)}">${esc(v.t)}</a>${v.e===0?` <span class="tag ac">gömülemez</span>`:""}<br><button class="upto" data-upto="${i}">↥ buraya kadar izlendi</button> · <button class="upto" data-skip="${v.id}">${v.skip?"dahil et":"atla"}</button></span>
    <span class="n">${fmtT(v.d)}</span><span class="n pp">${pct?pct+"%":""}</span>
    <select data-vtp="${v.id}" aria-label="Konu">${tOpts((v.tp||[])[0])}</select>
    <select data-vty="${v.id}" aria-label="Tür">${Object.entries(TYPES).map(([k,n])=>`<option value="${k}" ${v.ty===k?"selected":""}>${n}</option>`).join("")}</select>
   </div>`}).join("")}
  </div>`:""}

  <details class="card"><summary>Kaynak ayarları</summary>
   <form data-form="src" class="formgrid">
    <label class="f">Ad<input type="text" name="label" value="${esc(s.label)}" required></label>
    <label class="f">Hoca / kanal<input type="text" name="teacher" value="${esc(s.teacher||"")}"></label>
    <label class="f">Ders<select name="sec">${secOpts}</select></label>
    <label class="f">Rol<select name="role"><option value="ana" ${s.role!=="tekrar"?"selected":""}>Ana kaynak</option><option value="tekrar" ${s.role==="tekrar"?"selected":""}>Tekrar kaynağı</option></select></label>
    <label class="f">Kamp süresi (gün)<input type="number" min="0" name="camp" value="${s.camp||""}"></label>
    <label class="f">Benim planım (gün)<input type="number" min="0" name="plan" value="${s.plan||""}"></label>
    <label class="f">Başlangıç tarihi<input type="date" name="start" value="${esc(s.start||"")}"></label>
    <label class="f">Arama önerisi<input type="text" name="q" value="${esc(s.q||"")}"></label>
    <label class="f" style="grid-column:1/-1">Sabit not<input type="text" name="note" value="${esc(s.note||"")}" placeholder="ör. Mol ve periyodik tabloya önem ver"></label>
    <div class="row" style="grid-column:1/-1"><button class="btn" type="submit">Kaydet</button><button class="btn warn" type="button" data-delsrc="${sid}">Kaynağı sil</button><span class="msg" id="smsg"></span></div>
   </form>
   <p class="small mut">Başlangıç tarihi boşsa ilk videoyu bitirdiğin gün otomatik yazılır. Plan süresi tempo hesabında kullanılır.</p>
  </details>
 </div></section>`;
}

/* ---------- Oynatıcı ---------- */
let P=null,PS={};
function vIzle(sid,vid){
 const s=DB.SRC[sid],v=findV(sid,vid);
 if(!s||!v)return `<section class="band"><div class="wrap"><p>Video bulunamadı. <a href="#videolar">Videolar</a></p></div></section>`;
 const i=s.videos.findIndex(x=>x.id===vid),prev=s.videos[i-1],next=s.videos[i+1];
 return `<section class="band" style="padding-top:20px"><div class="wrap">
  <div class="small"><a href="#videolar">Videolar</a> › <a href="#kaynak/${sid}">${esc(s.label)}</a> › ${i+1}/${s.videos.length}</div>
  <h2 style="font-size:clamp(20px,2.4vw,28px);margin:8px 0 14px">${esc(v.t)}</h2>
  <div class="player">
   <div>
    <div class="yt" id="ytbox"><div id="ytp"></div></div>
    <div class="ctrl">
     ${prev?`<a class="btn ghost sm" href="${izle(sid,prev.id)}" title="${esc(prev.t)}">‹ Önceki</a>`:""}
     <span class="rates" id="rates">${RATES.map(r=>`<button data-rate="${r}" class="${r===rate()?"on":""}">${nf(r)}x</button>`).join("")}</span>
     <button class="btn sm" id="donebtn" data-tgdone="1"></button>
     ${next?`<a class="btn ghost sm" href="${izle(sid,next.id)}" title="${esc(next.t)}">Sonraki ›</a>`:""}
     <a class="btn ghost sm" id="ytlink" href="https://www.youtube.com/watch?v=${vid}" target="_blank" rel="noopener">YouTube'da aç</a>
     <span class="small mut" id="pt"></span>
    </div>
    <div id="endbox"></div>
    <div class="row small mut" style="margin-top:4px">Konu: <b style="color:var(--ink)">${esc(topicName((v.tp||[])[0])||"—")}</b> · Tür: ${TYPES[v.ty]||"Konu"} · <a href="#kaynak/${sid}">değiştir</a></div>
   </div>
   <aside class="side">
    <div class="card">
     <h3>Notlar</h3>
     <div class="row" style="flex-wrap:nowrap"><input type="text" id="nx" placeholder="Not yaz, Enter ile kaydet" style="flex:1"><button class="btn sm" data-addnote="n">Not</button></div>
     <div class="row" style="margin:8px 0"><button class="btn warn sm" data-addnote="a">Anlamadım (bu an)</button><span class="small mut"><span class="kbd">N</span> not · <span class="kbd">A</span> anlamadım</span></div>
     <ul class="notes" id="notesbox"></ul>
    </div>
    <div class="card"><div class="xh"><h3 style="margin:0">${esc(s.label)}</h3><span class="small mut" id="srcinfo"></span></div><ul class="vlist" id="vlistbox"></ul></div>
   </aside>
  </div>
 </div></section>`;
}
function updateSide(){
 if(curView!=="izle"||!PS.vid)return;
 const s=DB.SRC[PS.sid];if(!s)return;
 const nb=$("#notesbox");if(nb)nb.innerHTML=notesOf(PS.vid).map(noteLi).join("")||`<li class="mut small" style="display:block">Henüz not yok. İzlerken yazmaya başladığın an kaydedilir.</li>`;
 const pr=DB.PROG[PS.vid]||{},db=$("#donebtn");if(db){db.textContent=pr.done?"✓ İzlendi":"İzlendi olarak işaretle";db.className="btn sm"+(pr.done?"":" ghost")}
 const p=U.pace(s,DB.PROG,TODAY);const si=$("#srcinfo");if(si)si.textContent=`${p.done}/${p.n} · kalan ${fmtDur(U.remaining(s,DB.PROG,rate()))}`;
 const vl=$("#vlistbox");if(vl){const st=vl.scrollTop,first=!vl.childElementCount;
  vl.innerHTML=(s.videos||[]).map(v=>{const q=DB.PROG[v.id]||{};const ck=q.done?`<span class="ck d">✓</span>`:q.p>0.02?`<span class="ck p"></span>`:`<span class="ck"></span>`;
   return `<li><a href="${izle(s.id,v.id)}" class="${v.id===PS.vid?"cur":""}" ${v.skip?'style="opacity:.45"':""}>${ck}<span>${esc(v.t)}</span><span class="small mut">${fmtT(v.d)}</span></a></li>`}).join("");
  if(first){const c=vl.querySelector(".cur");if(c)vl.scrollTop=c.offsetTop-vl.clientHeight/2}else vl.scrollTop=st}
}
async function mountPlayer(sid,vid,qt){
 const s=DB.SRC[sid],v=findV(sid,vid);if(!v)return;
 const pr=DB.PROG[vid]||{};
 const start=qt!=null?qt:(pr.done||!pr.t||(pr.d&&pr.t>pr.d-15))?0:Math.max(0,pr.t-3);
 PS={sid,vid,title:v.t,dur:v.d||0,unsW:0,lastFlush:Date.now(),lastLive:0,noteT:null,st:-1,blocked:false,iv:null};
 updateSide();
 if(v.e===0){blocked(start);return}
 try{await YT.loadPlayerAPI()}catch(e){$("#ytbox").innerHTML=`<div class="blocked"><p>${esc(e.message)}</p></div>`;return}
 if(PS.vid!==vid||!$("#ytp"))return;
 P=new window.YT.Player("ytp",{videoId:vid,playerVars:{rel:0,playsinline:1,modestbranding:1,start:Math.floor(start),autoplay:1},
  events:{onReady:e=>{try{e.target.setPlaybackRate(rate())}catch(_){}PS.dur=e.target.getDuration()||PS.dur;showPT()},
   onStateChange:onPS,onError:e=>{if(e.data===101||e.data===150||e.data===100)blocked(start,e.data===100)},
   onPlaybackRateChange:e=>{document.querySelectorAll("#rates button").forEach(b=>b.classList.toggle("on",+b.dataset.rate===e.data))}}});
 PS.iv=setInterval(tickP,1000);
}
function blocked(start,missing){
 PS.blocked=true;
 $("#ytbox").innerHTML=`<div class="blocked"><p>${missing?"Bu video kaldırılmış ya da gizli.":"Kanal bu videonun başka sitelerde oynatılmasını kapatmış."}</p>${missing?"":`<p><a class="btn" style="background:#fff;color:#000" href="https://www.youtube.com/watch?v=${PS.vid}&t=${Math.floor(start)}s" target="_blank" rel="noopener">YouTube'da izle</a></p><p class="small">Bitirince “İzlendi olarak işaretle”ye bas. Notlarını yine buraya yazabilirsin.</p>`}</div>`;
}
const curT=()=>{try{return P&&P.getCurrentTime?P.getCurrentTime():0}catch(e){return 0}};
function showPT(){const t=curT(),d=PS.dur||(P&&P.getDuration?P.getDuration():0);const e=$("#pt");if(e)e.textContent=d?`${fmtT(t)} / ${fmtT(d)}`:""}
function tickP(){
 if(!P||!P.getPlayerState)return;let st;try{st=P.getPlayerState()}catch(e){return}
 showPT();if(st!==1)return;
 PS.unsW++;const now=Date.now();
 if(now-PS.lastFlush>15000)flush();
 if(now-PS.lastLive>10000)sendLive(true);
}
function flush(){
 if(!PS.vid)return;const now=Date.now();PS.lastFlush=now;
 if(PS.unsW>0){setState({[`logs.${TODAY}.vs`]:INC(PS.unsW)});PS.unsW=0}
 if(!P||PS.blocked)return;
 let t,d;try{t=P.getCurrentTime();d=P.getDuration()||PS.dur}catch(e){return}
 if(!d)return;PS.dur=d;
 const old=DB.PROG[PS.vid]||{},pct=Math.min(1,t/d);
 const p={t,d,src:PS.sid,at:now,p:Math.max(old.p||0,pct)};putProg(PS.vid,p);
 if(pct>=0.9&&!old.done)setDone(PS.sid,PS.vid,true);
 updateSide();
}
function sendLive(playing){
 if(!P||PS.blocked)return;let t=0,d=PS.dur,r=1;try{t=P.getCurrentTime();d=P.getDuration()||d;r=P.getPlaybackRate()}catch(e){}
 PS.lastLive=Date.now();putLive({vid:PS.vid,src:PS.sid,title:PS.title,t,d,playing:!!playing,rate:r,at:Date.now(),dev:DEV});
}
function onPS(e){
 PS.st=e.data;
 if(e.data===1){sendLive(true);$("#endbox").innerHTML=""}
 else if(e.data===2){flush();sendLive(false)}
 else if(e.data===0){flush();if(!DB.PROG[PS.vid]?.done)setDone(PS.sid,PS.vid,true);sendLive(false);updateSide();
  const s=DB.SRC[PS.sid],i=s.videos.findIndex(x=>x.id===PS.vid),n=s.videos.slice(i+1).find(x=>!x.skip);
  $("#endbox").innerHTML=n?`<div class="card row" style="justify-content:space-between;margin-top:8px"><span>Sıradaki: <b>${esc(n.t)}</b></span><a class="btn" href="${izle(s.id,n.id)}">Devam et ›</a></div>`:`<div class="card" style="margin-top:8px">Bu kaynaktaki son videoydu. 🎉</div>`}
}
function leavePlayer(){
 if(PS.vid){flush();if(P)sendLive(false)}
 clearInterval(PS.iv);try{P&&P.destroy()}catch(e){}P=null;PS={};
}
function addNote(k,inputSel){
 const inp=$(inputSel);const x=(inp?.value||"").trim();
 if(k==="n"&&!x){inp?.focus();return}
 if(inputSel==="#lvx"){const L=DB.LIVE;if(!L)return;putNote(newId(),{vid:L.vid,src:L.src,t:Math.max(0,liveT()-2),x,k,at:Date.now(),dev:DEV});inp.value="";updateLive();return}
 const t=PS.noteT!=null?PS.noteT:curT();
 putNote(newId(),{vid:PS.vid,src:PS.sid,t,x,k,at:Date.now(),dev:DEV});
 if(inp)inp.value="";PS.noteT=null;updateSide();
}
setHandlers({onCmd:c=>{if(!P||!P.getPlayerState)return;try{const t=P.getCurrentTime();
 if(c.a==="toggle"){P.getPlayerState()===1?P.pauseVideo():P.playVideo()}
 else if(c.a==="back")P.seekTo(Math.max(0,t-10),true);else if(c.a==="fwd")P.seekTo(t+10,true);
 setTimeout(()=>sendLive(P.getPlayerState()===1),400)}catch(e){}}});
document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="hidden"&&PS.vid)flush()});
addEventListener("pagehide",()=>{if(PS.vid)flush()});

/* ---------- Notlar / Tekrar ---------- */
function vNotlar(){
 const all=Object.entries(DB.NOTES).map(([id,n])=>({id,...n})).filter(n=>noteFilter==="all"||(n.k==="a"&&!n.ok));
 const by={};for(const n of all){const k=n.vid;(by[k]||(by[k]=[])).push(n)}
 const groups=Object.entries(by).map(([vid,ns])=>{const s=DB.SRC[ns[0].src]||srcOf(vid);const v=s&&findV(s.id,vid);return {s,v,vid,ns:ns.sort((a,b)=>a.t-b.t),last:Math.max(...ns.map(n=>n.at||0))}}).sort((a,b)=>b.last-a.last);
 return `<section class="band"><div class="wrap stack" style="gap:20px">
  <div class="small"><a href="#videolar">Videolar</a> ›</div>
  <div class="seg"><button data-nf="a" class="${noteFilter==="a"?"on":""}">Açık “anlamadım” (${openA()})</button><button data-nf="all" class="${noteFilter==="all"?"on":""}">Tüm notlar (${Object.keys(DB.NOTES).length})</button></div>
  ${groups.length?groups.map(g=>`<div class="card"><div class="xh"><span><b>${esc(g.v?.t||"Silinmiş video")}</b><br><span class="small mut">${esc(g.s?.label||"")}</span></span>${g.s?`<a class="btn ghost sm" href="${izle(g.s.id,g.vid)}">Videoyu aç</a>`:""}</div><ul class="notes" style="max-height:none">${g.ns.map(noteLi).join("")}</ul></div>`).join(""):`<p class="empty">${noteFilter==="a"?"Açık “anlamadım” işaretin yok.":"Henüz not yok. Video izlerken not ekleyebilirsin."}</p>`}
 </div></section>`;
}
function dueReviews(){
 const out=[];for(const s of srcList()){if(s.role==="tekrar")continue;for(const v of s.videos||[]){const p=DB.PROG[v.id];if(U.dueReview(p,TODAY))out.push({s,v,p})}}
 return out.sort((a,b)=>(a.p.doneAt<b.p.doneAt?-1:1));
}
function checkupQueue(){
 const out=[];for(const s of srcList()){if(s.role!=="tekrar")continue;for(const v of s.videos||[]){if(v.skip||DB.PROG[v.id]?.done||!(v.tp||[]).length)continue;
  if(v.tp.every(t=>DB.S.topics[t]?.s?.[0]))out.push({s,v})}}return out;
}
function vTekrar(){
 const due=dueReviews(),cq=checkupQueue(),lbl=["1. gün","1. hafta","1. ay"];
 return `<section class="band"><div class="wrap stack" style="gap:24px">
  <div class="small"><a href="#videolar">Videolar</a> ›</div>
  <div><p class="mut" style="margin:0">Bitirdiğin her ana kaynak videosu 1 gün, 1 hafta ve 1 ay sonra buraya düşer. Notlarına göz at, gerekiyorsa işaretli anları yeniden izle.</p></div>
  <div class="card"><h3>Tekrar zamanı gelenler (${due.length})</h3>
   ${due.length?`<div>${due.slice(0,40).map(({s,v,p})=>{const nc=notesOf(v.id).length;return `<div class="vt" style="grid-template-columns:minmax(0,1fr) auto auto"><span><a href="${izle(s.id,v.id)}">${esc(v.t)}</a><br><span class="small mut">${esc(s.label)} · ${lbl[p.rv||0]} tekrarı · bitiş ${fmt(p.doneAt)}${nc?` · ${nc} not`:""}</span></span><a class="btn ghost sm" href="${izle(s.id,v.id)}">Aç</a><button class="btn sm" data-rv="${v.id}">Tekrar ettim</button></div>`}).join("")}</div>`:`<p class="mut" style="margin:0">Şimdilik yok.</p>`}
  </div>
  <div class="card"><h3>Sıradaki tekrar videoları (${cq.length})</h3>
   <p class="small mut" style="margin-top:0">Tekrar kaynaklarındaki (ör. VİP Fizik Checkup) videolar, bağlı oldukları konuyu ana kaynaktan bitirince burada açılır.</p>
   ${cq.length?cq.slice(0,40).map(({s,v})=>`<div class="vt" style="grid-template-columns:minmax(0,1fr) auto"><span><a href="${izle(s.id,v.id)}">${esc(v.t)}</a><br><span class="small mut">${esc(s.label)} · ${esc(topicName(v.tp[0]))}</span></span><a class="btn sm" href="${izle(s.id,v.id)}">İzle</a></div>`).join(""):`<p class="mut" style="margin:0">Henüz yok.</p>`}
  </div>
  <div class="row"><a class="btn ghost" href="#notlar">Açık “anlamadım” notları (${openA()})</a></div>
 </div></section>`;
}

/* ---------- Konular ---------- */
function vKonular(){
 const x=EX.find(e=>e.id===curEx);
 return `<section class="band"><div class="wrap">
  <div class="seg">${EX.map(e=>`<button data-ex="${e.id}" class="${e.id===curEx?"on":""}">${e.name}</button>`).join("")}</div>
  <div class="card" style="margin-bottom:24px"><div class="xh"><span>${x.name} · ${x.total} soru</span><b id="xp">${pc(xProg(x))}</b></div><div class="bar"><i id="xb" style="width:${pc(xProg(x))}"></i></div>
  <p class="small mut" style="margin:10px 0 0">${STG.map((s,i)=>`<b>${s}</b> ${STGN[i]}`).join(" · ")}. Bir konunun ana kaynak videolarının hepsini bitirince <b>K</b>, tekrar kaynağınınkileri bitirince <b>T1</b> kendiliğinden işaretlenir. ★ önemli konu.</p></div>
  ${x.secs.map(sc=>`<section class="sec"><div class="sech"><h3>${sc.n}</h3><span class="mut small">≈${sc.q} soru · <b id="sp-${sc.id}">${pc(sProg(sc))}</b></span><div class="bar"><i id="sb-${sc.id}" style="width:${pc(sProg(sc))}"></i></div></div>
   <div class="t thead"><span>Konu</span><span>Adımlar</span><span style="text-align:right">Soru</span><span style="text-align:right">Doğru</span><span style="text-align:right">Başarı</span><span></span></div>
   ${sc.t.map((n,i)=>{const id=sc.id+i,t=tp(id),imp=DB.S.imp.includes(id);const vs=topicVids(id,"ana"),vd=vs.filter(o=>DB.PROG[o.v.id]?.done).length;const nx=vs.find(o=>!DB.PROG[o.v.id]?.done)||vs[0];
    return `<div class="t"><span class="nm"><button class="x star" data-imp="${id}" aria-pressed="${imp}" title="Önemli" style="${imp?"":"color:var(--line)"}">★</button><a class="tlink" href="#konu/${id}">${n}</a>${vs.length?`<a class="vb" href="${izle(nx.s.id,nx.v.id)}" title="Bağlı videolar">🎬 ${vd}/${vs.length}</a>`:""}</span>
    <span class="st">${STG.map((s,k)=>`<button data-st="${id}:${k}" data-sec="${sc.id}" class="${t.s[k]?"on":""}" aria-pressed="${!!t.s[k]}" aria-label="${n}: ${STGN[k]}" title="${STGN[k]}">${s}</button>`).join("")}</span>
    <input type="number" inputmode="numeric" min="0" aria-label="${n}: çözülen soru" data-tq="${id}:q" data-sec="${sc.id}" value="${t.q||""}" placeholder="soru">
    <input type="number" inputmode="numeric" min="0" aria-label="${n}: doğru" data-tq="${id}:d" data-sec="${sc.id}" value="${t.d||""}" placeholder="doğru">
    <span class="pc" id="pc-${id}">${t.q?"%"+Math.round(100*t.d/t.q):"–"}</span>
    <button class="wk ${t.w?"on":""}" data-wk="${id}" aria-pressed="${!!t.w}">Zayıf</button></div>`}).join("")}
  </section>`).join("")}
  <p class="small mut">Ana başlıklar ve ağırlıklar ÖSYM’nin 2026 konu dağılımından; ÖABT alt başlıkları çalışma kolaylığı için ayrıldı. 2027 kılavuzu yayımlanınca kontrol et.</p>
 </div></section>`}

/* ---------- Denemeler / Plan ---------- */
function vDeneme(){
 const list=DB.S.exams.slice().sort((a,b)=>a.d<b.d?1:-1);
 return `<section class="band"><div class="wrap">
  <form class="card exform" data-form="exam">
   <label class="f">Tarih<input type="date" id="ed" value="${TODAY}" required></label>
   <label class="f">Sınav<select id="et"><option value="AGS">AGS (80)</option><option value="ÖABT">ÖABT (50)</option></select></label>
   <label class="f wide">Yayın / deneme adı<input type="text" id="en" placeholder="ör. 3. genel deneme"></label>
   <label class="f">Doğru<input type="number" inputmode="numeric" min="0" id="eD" required></label>
   <label class="f">Yanlış<input type="number" inputmode="numeric" min="0" id="eY" value="0"></label>
   <div class="wide row"><button class="btn" type="submit">Denemeyi ekle</button><span class="msg" id="emsg"></span></div>
  </form>
  <div class="charts">
   <div><h3>AGS net</h3><div class="fig"><svg id="c-AGS" role="img" aria-label="AGS deneme netleri"></svg></div></div>
   <div><h3>ÖABT net</h3><div class="fig"><svg id="c-ÖABT" role="img" aria-label="ÖABT deneme netleri"></svg></div></div>
  </div>
  ${list.length?`<div class="scroll"><table><thead><tr><th>Tarih</th><th>Sınav</th><th>Deneme</th><th class="n">D</th><th class="n">Y</th><th class="n">B</th><th class="n">Net</th><th></th></tr></thead><tbody>
   ${list.map(e=>{const tot=e.t==="AGS"?80:50;return `<tr><td style="white-space:nowrap">${fmt(e.d)}</td><td>${e.t}</td><td>${esc(e.name)||"–"}</td><td class="n">${e.D}</td><td class="n">${e.Y}</td><td class="n">${Math.max(0,tot-e.D-e.Y)}</td><td class="n"><b>${nf(net(e))}</b></td><td class="n"><button class="wk" data-del="${esc(e.id)}">Sil</button></td></tr>`}).join("")}
  </tbody></table></div>`:`<p class="mut">Henüz deneme eklemedin. Net = doğru − yanlış ÷ 4.</p>`}
 </div></section>`}
function vPlan(){
 return `<section class="band"><div class="wrap">
  <h2>Dönemler ve önemli tarihler</h2>
  <div class="phases">${PH.map(p=>{const now=TODAY>=p.a&&TODAY<=p.b;return `<div class="ph ${now?"now":""}"><div class="d">${fmt(p.a)} – ${fmt(p.b)}${now?" · şu an":""}</div><h3 style="margin:4px 0">${p.n}</h3><div>${p.g}</div></div>`}).join("")}</div>
  <ul class="keys">${KEYS.map(([d,t])=>{const k=diff(TODAY,d);return `<li class="${k<0?"past":""}"><span class="d">${fmt(d)}</span><span>${t}</span><span class="mut small" style="white-space:nowrap">${k>0?k+" gün":k===0?"bugün":"geçti"}</span></li>`}).join("")}</ul>
  <p class="small mut" style="margin-top:-18px;margin-bottom:30px">Tarihler ÖSYM’nin 2027 sınav takviminden.</p>
  <h2>Haftalık şablon</h2>
  <p class="mut">Her satır bir çalışma bloğu. Bugün sekmesindeki işaretlenebilir liste buradan gelir; kendi planına göre değiştir.</p>
  <div class="weekgrid">${WD.map((w,i)=>`<label class="f card"><b style="color:var(--ink)">${w}</b><textarea data-wd="${i}" rows="4">${esc((DB.S.week[i]||[]).join("\n"))}</textarea></label>`).join("")}</div>
  <p class="mut">Yedek, hesap ve YouTube ayarları: <a href="#ayarlar">Ayarlar</a></p>
 </div></section>`}

/* ---------- Haftalık plan ---------- */
function vHafta(args){
 const w=WEEKS.find(x=>x.id===args[0])||currentWeek(TODAY),wi=WEEKS.indexOf(w),prev=WEEKS[wi-1],next=WEEKS[wi+1];
 const days=Object.keys(w.days).sort(),pk=w.id+"-hz";
 const parts=[[pk,w.prep.items.length],...days.map(d=>[d,w.days[d].items.length])];
 const tot=parts.reduce((a,[,n])=>a+n,0),dn=parts.reduce((a,[k,n])=>a+wpCount(k,n),0);
 const list=(k,items)=>`<ul class="blocks wk">${items.map(([b,t],i)=>{const on=!!wpd(k)[i];return `<li><label class="${on?"done":""}"><input type="checkbox" data-wp="${k}" data-i="${i}" ${on?"checked":""}><span>${b?`<b class="wb">${esc(b)}</b>`:""}${esc(t)}</span></label></li>`}).join("")}</ul>`;
 const card=(k,title,sub,items,now)=>{const n=items.length,c=wpCount(k,n);
  return `<div class="card wday ${now?"now":""}"><div class="xh"><h3 style="margin:0">${title}${now?' <span class="tag">bugün</span>':""}</h3><span class="small mut">${c} / ${n}</span></div>${sub?`<p class="mut" style="margin:0 0 10px">${esc(sub)}</p>`:""}<div class="bar thin gr" style="margin-bottom:12px"><i style="width:${pc(n?c/n:0)}"></i></div>${list(k,items)}</div>`};
 const prepDone=w.prep.items.every((_,i)=>wpd(pk)[i]);
 return `<section class="band"><div class="wrap stack" style="gap:20px;max-width:980px">
  <div class="row" style="justify-content:space-between">
   ${prev?`<a class="btn ghost sm" href="#hafta/${prev.id}">‹ ${esc(prev.n)}</a>`:"<span></span>"}
   <div style="text-align:center"><h2 style="margin:0">${esc(w.n)}</h2><span class="mut">${fmt(w.a)} – ${fmt(w.b)}</span></div>
   ${next?`<a class="btn ghost sm" href="#hafta/${next.id}">${esc(next.n)} ›</a>`:"<span></span>"}
  </div>
  <div class="card stack" style="gap:12px">
   <div class="xh"><span class="mut">Haftanın ilerlemesi</span><b>${dn} / ${tot}</b></div>
   <div class="bar gr"><i style="width:${pc(tot?dn/tot:0)}"></i></div>
   <p style="margin:0">${esc(w.lead)}</p>
  </div>
  <div class="card"><h3 style="margin-top:0">Haftanın hedefleri</h3>
   <div class="scroll"><table><thead><tr><th>Alan</th><th>Bitecek konular</th><th class="n">Soru</th></tr></thead><tbody>
   ${w.goals.map(([a,k,q])=>`<tr><td><b>${esc(a)}</b></td><td>${esc(k)}</td><td class="n">${q}</td></tr>`).join("")}
   </tbody></table></div>
   ${w.note?`<p class="small mut" style="margin:12px 0 0">${esc(w.note)}</p>`:""}
  </div>
  ${prepDone?`<details class="card"><summary>${esc(w.prep.t)} · tamamlandı</summary>${list(pk,w.prep.items)}</details>`:card(pk,esc(w.prep.t),"",w.prep.items,false)}
  ${days.map(d=>card(d,`${WD[wdi(d)]} · ${fmt(d)}`,w.days[d].t,w.days[d].items,d===TODAY)).join("")}
  ${w.end?`<p class="mut">${esc(w.end)}</p>`:""}
 </div></section>`}

/* ---------- Ayarlar ---------- */
function vAyarlar(){
 return `<section class="band"><div class="wrap stack" style="gap:20px;max-width:820px">
  <div class="card stack" style="gap:10px"><h3 style="margin:0">Hesap</h3>
   ${DB.mode==="fb"?`<p style="margin:0">Google hesabı: <b>${esc(DB.user?.email||"")}</b>. Verilerin bu hesapla tüm cihazlarında eşitlenir.</p><div class="row"><button class="btn ghost" data-logout="1">Çıkış yap</button></div>`:`<p style="margin:0">Firebase henüz ayarlanmadı; veriler <b>yalnızca bu cihazda</b> tutuluyor ve cihazlar arası eşitleme yok.</p>`}
  </div>
  <div class="card stack" style="gap:10px"><h3 style="margin:0">YouTube API anahtarı</h3>
   <p class="small mut" style="margin:0">Oynatma listelerini çekmek için gerekli. Google Cloud'da oluşturduğun, <code>deadcelss.github.io</code> ile kısıtlı anahtarı yapıştır. ${DB.mode==="fb"?"Hesabında saklanır, sitenin kodunda görünmez.":"Bu cihazda saklanır."}</p>
   <form class="row" data-form="key"><input type="password" name="k" value="${esc(DB.SET.ytKey||"")}" placeholder="AIza…" style="flex:1;min-width:220px" autocomplete="off"><button class="btn" type="submit">Kaydet ve dene</button></form>
   <span class="msg" id="kymsg">${DB.SET.ytKey?"Anahtar kayıtlı.":""}</span>
  </div>
  <div class="card stack" style="gap:10px"><h3 style="margin:0">Varsayılan izleme hızı</h3>
   <div class="rates">${RATES.map(r=>`<button data-rate="${r}" class="${r===rate()?"on":""}">${nf(r)}x</button>`).join("")}</div>
   <p class="small mut" style="margin:0">Kalan süre hesapları bu hıza göre yapılır; oynatıcıda değiştirince burası da güncellenir.</p>
  </div>
  <div class="card stack" style="gap:10px"><h3 style="margin:0">Eski siteden aktar</h3>
   <p class="small mut" style="margin:0">Eski “AGS · ÖABT Takip” sayfasında <b>Plan → Veriler → Yedeği kopyala</b>'ya bas, metni buraya yapıştır. Konu, gün kaydı, deneme ve haftalık şablon buraya taşınır (videolar etkilenmez).</p>
   <textarea id="oldimp" rows="3" placeholder='{"v":1,"topics":…}'></textarea>
   <div class="row"><button class="btn" data-oldimp="1">Aktar</button><span class="msg" id="oimsg"></span></div>
  </div>
  <div class="card stack" style="gap:10px"><h3 style="margin:0">Tam yedek</h3>
   <p class="small mut" style="margin:0">Her şeyi (kamplar, ilerleme, notlar dahil) tek dosyaya indir ya da geri yükle.</p>
   <div class="row"><button class="btn ghost" data-export="1">Yedeği indir</button><label class="btn ghost" style="cursor:pointer">Yedekten yükle<input type="file" accept="application/json,.json" id="impfile" hidden></label><span class="msg" id="bkmsg"></span></div>
  </div>
  <div class="card stack" style="gap:10px"><h3 style="margin:0">Sıfırla</h3>
   <p class="small mut" style="margin:0">Konu, gün kaydı ve denemeleri siler. Kamplar ve video ilerlemesi kalır.</p>
   <div class="row"><button class="btn warn" data-reset="1">Çalışma kayıtlarını sıfırla</button></div>
  </div>
 </div></section>`;
}
function vLogin(){return `<div class="login"><h2>AGS · ÖABT Takip</h2><p class="mut" style="max-width:44ch;margin:0 auto">Verilerin bilgisayar, tablet ve telefonda aynı kalsın diye Google hesabınla giriş yap.</p><div><button class="btn" data-login="1">Google ile giriş yap</button></div><span class="msg" id="lgmsg"></span></div>`}

/* ---------- grafik ---------- */
function chart(svg,t){const max=t==="AGS"?80:50,pts=DB.S.exams.filter(e=>e.t===t).sort((a,b)=>a.d<b.d?-1:1);
 const draw=()=>{const W=svg.clientWidth,H=svg.clientHeight;if(!W)return;const L=34,R=16,T=14,B=26;
  const x=i=>pts.length<2?L+(W-L-R)/2:L+i*(W-L-R)/(pts.length-1),y=v=>T+(H-T-B)*(1-Math.max(0,v)/max);
  let g="";[0,max/2,max].forEach(v=>{g+=`<line x1="${L}" x2="${W-R}" y1="${y(v)}" y2="${y(v)}" stroke="currentColor" opacity=".15"/><text x="${L-6}" y="${y(v)+4}" text-anchor="end" font-size="12" fill="currentColor" opacity=".6">${v}</text>`});
  if(!pts.length){svg.innerHTML=g+`<text x="${W/2}" y="${H/2}" text-anchor="middle" font-size="14" fill="currentColor" opacity=".6">Deneme ekledikçe burada çizilecek</text>`;return}
  const p=pts.map((e,i)=>`${x(i)},${y(net(e))}`).join(" ");const le=pts[pts.length-1];
  g+=`<polyline points="${p}" fill="none" stroke="var(--co)" stroke-width="2.5" stroke-linejoin="round"/>`+pts.map((e,i)=>`<circle cx="${x(i)}" cy="${y(net(e))}" r="4" fill="var(--co)"><title>${fmt(e.d)}: ${nf(net(e))} net</title></circle>`).join("");
  g+=`<text x="${Math.min(x(pts.length-1),W-R)}" y="${Math.max(12,y(net(le))-10)}" text-anchor="end" font-size="13" font-weight="600" fill="var(--co)">${nf(net(le))}</text>`;
  g+=`<text x="${L}" y="${H-6}" font-size="12" fill="currentColor" opacity=".6">${fmt(pts[0].d)}</text>`;if(pts.length>1&&W>360)g+=`<text x="${W-R}" y="${H-6}" text-anchor="end" font-size="12" fill="currentColor" opacity=".6">${fmt(le.d)}</text>`;
  svg.innerHTML=g};
 const ro=new ResizeObserver(draw);ro.observe(svg);ros.push(ro)}

/* ---------- yönlendirme ---------- */
function route(){const h=decodeURIComponent(location.hash.slice(1)||"bugun");const [p,q]=h.split("?");const a=p.split("/");return {v:a[0],a:a.slice(1),q:new URLSearchParams(q||"")}}
const TAB={kaynak:"videolar",izle:"videolar",notlar:"videolar",tekrar:"videolar",test:"calis",yanlis:"yanlislar",konu:"konular",karisik:"yanlislar",not:"notlarim",paylas:"notlarim"};
function render(){
 TODAY=ymd(new Date());
 const r=route();
 if(curView==="izle")leavePlayer();
 curView=r.v;ros.forEach(o=>o.disconnect());ros=[];
 document.querySelectorAll("#nav a").forEach(a=>a.classList.toggle("on",a.getAttribute("href")==="#"+(TAB[r.v]||r.v)));
 const v=$("#v");
 if(DB.mode==="fb"&&!DB.authKnown){curView="";v.innerHTML=`<p class="empty">Yükleniyor…</p>`;return}
 if(DB.mode==="fb"&&!DB.user){curView="";v.innerHTML=vLogin();return}
 if(!DB.ready){curView="";v.innerHTML=`<p class="empty">Yükleniyor…</p>`;return}
 v.innerHTML=r.v==="konu"?IN.vKonu(r.a[0]):r.v==="karisik"?IN.vKarisik(r.q):r.v==="rapor"?IN.vRapor(r.q):r.v==="notlarim"?NT.vNotlarim():r.v==="not"?NT.vNot(r.a,r.q):r.v==="paylas"?NT.vPaylas():r.v==="calis"?ST.vCalis():r.v==="test"?ST.vTest(r.a):r.v==="yanlislar"?ST.vYanlislar(r.a):r.v==="yanlis"?ST.vYanlis(r.a,r.q):r.v==="videolar"?vVideolar():r.v==="kaynak"?vKaynak(r.a[0]):r.v==="izle"?vIzle(r.a[0],r.a[1]):r.v==="notlar"?vNotlar():r.v==="tekrar"?vTekrar()
  :r.v==="konular"?vKonular():r.v==="denemeler"?vDeneme():r.v==="plan"?vPlan():r.v==="hafta"?vHafta(r.a):r.v==="ayarlar"?vAyarlar():vBugun();
 if(r.v==="hafta"&&!r.a.length&&!rendered.hafta){rendered.hafta=1;setTimeout(()=>document.querySelector(".wday.now")?.scrollIntoView({block:"start",behavior:"smooth"}),60)}
 if(r.v==="denemeler"){chart($("#c-AGS"),"AGS");chart($("#c-ÖABT"),"ÖABT")}
 if(r.v==="izle")mountPlayer(r.a[0],r.a[1],r.q.has("t")?+r.q.get("t"):null);
 updateLive();
 migrate();
 ST.afterRender(r.v);
 NT.afterNotes(r.v,r);
 IN.afterInsight(r.v);
 chrome(r.v);
}
const TITLES={konu:["Konu","Videolar, yanlışlar, notlar ve testler tek yerde"],karisik:["Karışık test","Yanlışlarından rastgele sorular"],rapor:["Haftalık rapor","Haftanın özeti"],notlarim:["Notlarım","Ders ders, TYT / AYT ayrılmış notların"],not:["Notlarım","Not"],paylas:["Paylaşım","Nereye ekleyelim?"],calis:["Çalış","Pomodoro ve test çözme"],test:["Test","Dijital optik"],yanlislar:["Yanlış defteri","Yanlışlarını ders ders topla, zamanında tekrar et"],yanlis:["Yanlış defteri","Görsel ve kalemle not"],videolar:["Videolar","Kamplar ve izleme takibi"],kaynak:["Videolar","Kaynak"],izle:["Videolar","İzle"],notlar:["Video notları","İzlerken aldığın notlar"],tekrar:["Tekrar","Video tekrarları"],konular:["Konular","Konu takibi"],denemeler:["Denemeler","Deneme sonuçların"],plan:["Plan","Dönemler, tarihler ve haftalık şablon"],hafta:["Haftalık plan","Bu haftanın görevleri, gün gün"],ayarlar:["Ayarlar","Hesap, YouTube ve yedekler"]};
function chrome(v){
 const nm=(DB.user?.name||"").split(" ")[0];
 const [t,sub]=v==="bugun"||!TITLES[v]?[`Merhaba${nm?" "+esc(nm):""}! 👋`,"Planlı çalış, hedefine ulaş."]:TITLES[v];
 const pt=$("#ptitle");if(pt)pt.innerHTML=t;const ps=$("#psub");if(ps)ps.textContent=sub;
 const tg=$("#tagname");if(tg)tg.textContent=nm||"Öğrenci";
 const av=$("#avatar");if(av)av.textContent=(nm||"·")[0].toLocaleUpperCase("tr");
 const g=$("#goalcard");if(g){const left=Math.max(0,diff(TODAY,AGS)),tot=diff("2026-12-01",AGS),f=Math.min(1,Math.max(0,1-left/tot));
  g.innerHTML=`<svg class="ic" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/></svg><span><small>Hedef tarih · ${left} gün</small><b>8 Mayıs 2027</b></span><i class="gbar"><i style="width:${Math.round(f*100)}%"></i></i>`}
}
const rerender=()=>{const y=scrollY;render();scrollTo(0,y)};
function scheduleRender(){
 if(curView==="izle"){updateSide();return}
 if(ST.liveView(curView)||NT.liveNotes(curView)||IN.liveInsight(curView))return;
 if(document.activeElement?.closest?.("#v")&&document.activeElement.matches("input,textarea,select")){pendingRender=true;return}
 rerender();
}
setHandlers({
 onChange:k=>{if(k==="LIVE"){updateLive();return}if(k==="NOTES"&&$("#live"))updateLive();scheduleRender()},
 onSync:setSync,
 onUser:()=>render()});

/* ---------- olaylar ---------- */
const setLog=(k,val)=>setState({[`logs.${sel}.${k}`]:val});
const refreshTopic=(id,sec)=>{const x=EX.find(e=>e.id===curEx),sc=x.secs.find(s=>s.id===sec),t=DB.S.topics[id];
 $("#pc-"+id).textContent=t&&t.q?"%"+Math.round(100*t.d/t.q):"–";$("#sp-"+sec).textContent=pc(sProg(sc));$("#sb-"+sec).style.width=pc(sProg(sc));$("#xp").textContent=pc(xProg(x));$("#xb").style.width=pc(xProg(x))};
function mergeVideos(old,neu){const m=Object.fromEntries((old||[]).map(v=>[v.id,v]));return neu.map(v=>m[v.id]?{...v,tp:m[v.id].tp,ty:m[v.id].ty,skip:m[v.id].skip}:v)}
async function pickPlaylist(sid,pid){
 const s=DB.SRC[sid];flash("kmsg","Videolar getiriliyor…");
 try{const r=await YT.fetchPlaylist(DB.SET.ytKey,pid,s.sec);
  const keep=s.pl===pid?mergeVideos(s.videos,r.videos):r.videos;
  putSource(sid,{...DB.SRC[sid],pl:pid,plTitle:r.title,ch:r.ch,videos:keep});RES=null;rerender();
  flash("kmsg",`${r.videos.length} video eklendi.`);
 }catch(e){flash("kmsg",e.message,true)}
}
async function handleLink(sid,u){
 const ref=U.parseYT(u),s=DB.SRC[sid],key=DB.SET.ytKey;
 if(!ref||ref.kind==="unknown"){flash("kmsg","Bu bağlantıyı tanıyamadım. Oynatma listesi, kanal ya da video bağlantısı olmalı.",true);return}
 try{
  if(ref.kind==="playlist")return pickPlaylist(sid,ref.id);
  if(ref.kind==="video"){flash("kmsg","Video getiriliyor…");const v=await YT.fetchVideo(key,ref.id,s.sec);
   if((s.videos||[]).some(x=>x.id===v.id)){flash("kmsg","Bu video zaten listede.");return}
   putSource(sid,{...s,videos:[...(s.videos||[]),v]});rerender();flash("kmsg","Video eklendi.");return}
  if(ref.kind==="search")return doSearch(sid,ref.q);
  flash("kmsg","Kanalın oynatma listeleri getiriliyor…");const c=await YT.channelPlaylists(key,ref);
  RES={sid,channel:c.channel,items:c.lists};rerender();flash("kmsg","Kamp hangi listedeyse onu seç.");
 }catch(e){flash("kmsg",e.message,true)}
}
async function doSearch(sid,q){
 flash("kmsg","Aranıyor…");
 try{RES={sid,q,items:await YT.searchPlaylists(DB.SET.ytKey,q)};rerender()}catch(e){flash("kmsg",e.message,true)}
}
function download(name,text){const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([text],{type:"application/json"}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)}

document.addEventListener("click",e=>{
 const b=e.target.closest("button,[data-pick]");if(!b)return;const d=b.dataset;
 if(d.themeToggle){const r=document.documentElement,order=["dark","light"],t=order[(order.indexOf(r.dataset.theme)+1)%order.length];r.dataset.theme=t;try{localStorage.setItem("agsTakip.theme",t)}catch(_){}return}
 if(d.login){login().catch(err=>flash("lgmsg","Giriş yapılamadı: "+(err.code||err.message),true));return}
 if(d.logout){logout();return}
 if(d.day){sel=d.day;render();$("#log")?.scrollIntoView({behavior:"smooth",block:"start"});return}
 if(d.mv){const n=addD(sel,+d.mv);if(n>=FIRST&&n<=OABT){sel=n;rerender()}return}
 if(d.add){const[k,v]=d.add.split(":");setLog(k,(+lg(sel)[k]||0)+ +v);rerender();return}
 if(d.ex){curEx=d.ex;render();return}
 if(d.st){const[id,k]=d.st.split(":");const t=tp(id);t.s[k]=t.s[k]?0:1;saveTopic(id,t);b.classList.toggle("on",!!t.s[k]);b.setAttribute("aria-pressed",!!t.s[k]);refreshTopic(id,d.sec);return}
 if(d.wk){const t=tp(d.wk);t.w=t.w?0:1;saveTopic(d.wk,t);b.classList.toggle("on",!!t.w);b.setAttribute("aria-pressed",!!t.w);return}
 if(d.imp){const s=new Set(DB.S.imp);s.has(d.imp)?s.delete(d.imp):s.add(d.imp);setState({imp:[...s]});b.style.color=s.has(d.imp)?"":"var(--line)";b.setAttribute("aria-pressed",s.has(d.imp));return}
 if(d.del){if(d.arm){setState({exams:DB.S.exams.filter(x=>x.id!==d.del)});rerender()}else{d.arm=1;b.textContent="Emin misin?";b.classList.add("on")}return}
 // videolar
 if(d.newsrc){const id="s"+newId();putSource(id,{id,o:Math.max(0,...srcList().map(s=>s.o||0))+1,label:"Yeni kaynak",teacher:"",sec:"fiz",role:"ana",camp:0,plan:0,q:"",note:"",videos:[]});location.hash="#kaynak/"+id;return}
 if(d.pick){pickPlaylist(route().a[0],d.pick);return}
 if(d.refetch){const s=DB.SRC[d.refetch];if(s?.pl)pickPlaylist(d.refetch,s.pl);return}
 if(d.upto!=null){const sid=route().a[0],s=DB.SRC[sid];s.videos.slice(0,+d.upto+1).forEach(v=>{if(!DB.PROG[v.id]?.done&&!v.skip)setDone(sid,v.id,true)});rerender();return}
 if(d.skip){const sid=route().a[0],s=DB.SRC[sid];putSource(sid,{...s,videos:s.videos.map(v=>v.id===d.skip?{...v,skip:v.skip?0:1}:v)});rerender();return}
 if(d.delsrc){if(d.arm){putSource(d.delsrc,null);location.hash="#videolar"}else{d.arm=1;b.textContent="Emin misin? Tekrar bas"}return}
 if(d.rate){const r=+d.rate;putSettings({rate:r});document.querySelectorAll("[data-rate]").forEach(x=>x.classList.toggle("on",+x.dataset.rate===r));if(P)try{P.setPlaybackRate(r)}catch(_){}updateSide();return}
 if(d.tgdone){const done=!DB.PROG[PS.vid]?.done;setDone(PS.sid,PS.vid,done);updateSide();return}
 if(d.seek!=null){if(P)try{P.seekTo(+d.seek,true);P.playVideo()}catch(_){}return}
 if(d.addnote){addNote(d.addnote,"#nx");return}
 if(d.lvnote){addNote(d.lvnote,"#lvx");return}
 if(d.cmd){sendCmd(d.cmd);return}
 if(d.nok){const n=DB.NOTES[d.nok];putNote(d.nok,{ok:n?.ok?0:1});curView==="izle"?updateSide():curView==="notlar"?rerender():updateLive();return}
 if(d.ndel){if(d.arm){putNote(d.ndel,null);curView==="izle"?updateSide():curView==="notlar"?rerender():updateLive()}else{d.arm=1;b.textContent="Sil?";b.style.color="var(--ac)";b.style.fontSize="13px"}return}
 if(d.nf){noteFilter=d.nf;render();return}
 if(d.rv){const p=DB.PROG[d.rv]||{};putProg(d.rv,{rv:(p.rv||0)+1});rerender();return}
 // ayarlar
 if(d.oldimp){try{const r=JSON.parse($("#oldimp").value);if(!r||typeof r!=="object"||!r.topics)throw 0;
   replaceState({...norm(r),imp:DB.S.imp});flash("oimsg","Aktarıldı: "+Object.keys(r.topics).length+" konu, "+Object.keys(r.logs||{}).length+" gün, "+(r.exams||[]).length+" deneme.")}
  catch(err){flash("oimsg","Bu metin geçerli bir yedek değil.",true)}return}
 if(d.export){download(`ags-takip-yedek-${TODAY}.json`,JSON.stringify({app:"ags-takip",v:2,at:Date.now(),S:DB.S,SRC:DB.SRC,PROG:DB.PROG,NOTES:DB.NOTES},null,1));flash("bkmsg","İndirildi.");return}
 if(d.reset){if(d.arm){replaceState({...norm({}),imp:DB.S.imp});flash("bkmsg","");render()}else{d.arm=1;b.textContent="Emin misin? Tekrar bas"}return}
});
document.addEventListener("change",async e=>{const el=e.target,d=el.dataset;
 if(d.wp){const k=d.wp,i=d.i;setState({[`wp.${k}.${i}`]:el.checked?1:DEL});el.closest("label").classList.toggle("done",el.checked);if(curView==="bugun"||curView==="hafta")rerender();return}
 if(d.blk!==undefined){const day=d.today?TODAY:sel,i=+d.blk;const done=(lg(day).done||[]).filter(x=>x!==i);if(el.checked)done.push(i);el.closest("label").classList.toggle("done",el.checked);setState({[`logs.${day}.done`]:done});if(d.today&&curView==="bugun")rerender();return}
 if(el.id==="lm"){setLog("m",Math.max(0,+el.value||0));return}
 if(el.id==="lq"){setLog("q",Math.max(0,+el.value||0));return}
 if(d.tq){const[id,k]=d.tq.split(":");const t=tp(id);t[k]=Math.max(0,+el.value||0);if(t.d>t.q&&t.q)t.d=t.q;saveTopic(id,t);refreshTopic(id,d.sec);return}
 if(d.vdone){const sid=route().a[0];setDone(sid,d.vdone,el.checked);return}
 if(d.vtp||d.vty){const sid=route().a[0],s=DB.SRC[sid],id=d.vtp||d.vty;
  putSource(sid,{...s,videos:s.videos.map(v=>v.id!==id?v:d.vtp?{...v,tp:el.value?[el.value]:[]}:{...v,ty:el.value})});return}
 if(el.id==="impfile"&&el.files[0]){try{const r=JSON.parse(await el.files[0].text());if(r.app!=="ags-takip")throw 0;
   replaceState(r.S);for(const id in r.SRC)putSource(id,r.SRC[id]);for(const id in r.PROG)putProg(id,r.PROG[id]);for(const id in r.NOTES)putNote(id,r.NOTES[id]);
   flash("bkmsg","Yedek yüklendi.")}catch(err){flash("bkmsg","Bu dosya geçerli bir yedek değil.",true)}el.value="";return}
});
document.addEventListener("input",e=>{const el=e.target;
 if(el.id==="ln"){setStateLater(`logs.${sel}.n`,el.value);return}
 if(el.dataset.wd!==undefined){const w=DB.S.week.slice();w[+el.dataset.wd]=el.value.split("\n").map(s=>s.trim()).filter(Boolean);setStateLater("week",w);return}
});
document.addEventListener("focusin",e=>{if(e.target.id==="nx"&&PS.noteT==null&&P)PS.noteT=curT()});
document.addEventListener("keydown",e=>{
 const el=e.target;
 if(el.id==="nx"&&e.key==="Enter"){e.preventDefault();addNote("n","#nx");return}
 if(el.id==="lvx"&&e.key==="Enter"){e.preventDefault();addNote("n","#lvx");return}
 if(el.id==="nx"&&e.key==="Escape"){el.value="";PS.noteT=null;el.blur();return}
 if(curView!=="izle"||el.matches("input,textarea,select")||e.ctrlKey||e.metaKey||e.altKey)return;
 if(e.key==="n"||e.key==="N"){e.preventDefault();PS.noteT=curT();$("#nx")?.focus()}
 else if(e.key==="a"||e.key==="A"){e.preventDefault();addNote("a","#nx")}
});
document.addEventListener("submit",e=>{const f=e.target,k=f.dataset.form;if(!k)return;e.preventDefault();
 if(k==="exam"){const t=$("#et").value,tot=t==="AGS"?80:50,D=Math.max(0,+$("#eD").value||0),Y=Math.max(0,+$("#eY").value||0);
  if(D+Y>tot){flash("emsg",`Doğru + yanlış ${tot}'i geçemez.`,true);return}
  setState({exams:[...DB.S.exams,{id:Date.now().toString(36),d:$("#ed").value||TODAY,t,name:$("#en").value.trim().slice(0,80),D,Y}]});render();flash("emsg","Eklendi: "+nf(D-Y/4)+" net");return}
 const sid=route().a[0];
 if(k==="search"){const q=f.q.value.trim();if(q)doSearch(sid,q);return}
 if(k==="link"){const u=f.u.value.trim();if(u)handleLink(sid,u);return}
 if(k==="src"){const s=DB.SRC[sid],F=Object.fromEntries(new FormData(f));
  const n={...s,label:F.label.trim()||s.label,teacher:F.teacher.trim(),sec:F.sec,role:F.role,camp:Math.max(0,+F.camp||0),plan:Math.max(0,+F.plan||0),start:F.start||null,q:F.q.trim(),note:F.note.trim()};
  if(n.sec!==s.sec)n.videos=(s.videos||[]).map(v=>({...v,tp:[U.suggestTopic(v.t,n.sec)].filter(Boolean)}));
  putSource(sid,n);rerender();flash("smsg","Kaydedildi.");return}
 if(k==="key"){const key=f.k.value.trim();putSettings({ytKey:key});flash("kymsg","Deneniyor…");
  YT.fetchVideo(key,"M7lc1UVf-VE","fiz").then(()=>flash("kymsg","Anahtar çalışıyor ✓"),err=>flash("kymsg",err.message,true));return}
});
document.addEventListener("focusout",()=>{if(pendingRender)setTimeout(()=>{if(pendingRender&&!document.activeElement?.matches("input,textarea,select")){pendingRender=false;rerender()}},50)});
addEventListener("hashchange",()=>{RES=RES&&route().v==="kaynak"&&route().a[0]===RES.sid?RES:null;render();if(route().v!=="izle")scrollTo(0,0)});
// gece yarısı geçince günü yenile
setInterval(()=>{const t=ymd(new Date());if(t!==TODAY&&curView!=="izle"){if(sel===TODAY)sel=t;scheduleRender()}},60000);

ST.initStudy({rerender,flash,tp,saveTopic,putSettings});
NT.initNotes({rerender,flash});
IN.initInsight({rerender,flash,tp,saveTopic,topicVids:t=>topicVids(t),izle,mins});
/* ---------- başlat ---------- */
render();
if(firebaseConfig){initFirebase(firebaseConfig).catch(e=>{setSync("Firebase yüklenemedi");console.error(e);startLocal()})}
else startLocal();
if("serviceWorker" in navigator&&location.protocol==="https:")navigator.serviceWorker.register("sw.js").catch(()=>{});
