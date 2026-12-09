// Depolama katmanı: Firebase (Google girişi + Firestore, anlık eşitleme) ya da yalnız bu cihaz.
import {applyPath} from "./util.js";
import {WEEK,DEFAULT_SOURCES,IMP} from "./data.js";

export const INC=n=>({__inc:n});
export const DEL={__del:1};
export const DEV=(()=>{try{let d=localStorage.getItem("agsTakip.dev");if(!d){d=Math.random().toString(36).slice(2,10);localStorage.setItem("agsTakip.dev",d)}return d}catch(e){return "x"+Math.random().toString(36).slice(2,8)}})();

export const fresh=()=>({v:2,topics:{},logs:{},exams:[],week:WEEK.map(a=>a.slice()),imp:IMP.slice(),upd:0,seeded:0});
// Firestore iç içe dizi kabul etmez: haftalık şablon orada {"0":[...],...} olarak durur
const weekObj=w=>Array.isArray(w)?Object.fromEntries(w.map((a,i)=>[String(i),a])):w;
const weekArr=w=>w&&!Array.isArray(w)&&typeof w==="object"?Array.from({length:7},(_,i)=>Array.isArray(w[i])?w[i]:[]):w;
const out=o=>({...o,week:weekObj(o.week)});
export const norm=r=>{const s={...fresh(),...(r||{})};s.week=weekArr(s.week);if(!Array.isArray(s.week)||s.week.length!==7)s.week=WEEK.map(a=>a.slice());if(!Array.isArray(s.exams))s.exams=[];if(!Array.isArray(s.imp))s.imp=IMP.slice();if(typeof s.topics!=="object")s.topics={};if(typeof s.logs!=="object")s.logs={};return s};

export const DB={mode:"local",ready:false,user:null,S:fresh(),SRC:{},PROG:{},NOTES:{},TESTS:{},WRONGS:{},MYNOTES:{},CARDS:{},IMG:{},LIVE:null,SET:{rate:1.5,ytKey:""}};

const stable=o=>JSON.stringify(o,(k,v)=>v&&typeof v==="object"&&!Array.isArray(v)?Object.keys(v).sort().reduce((a,k)=>(a[k]=v[k],a),{}):v);
let H={onChange(){},onCmd(){},onSync(){},onUser(){}};
export const setHandlers=h=>{H={...H,...h}};

/* ---------- yerel mod ---------- */
const LK="agsTakip.v2.local";
let lt=null;
const persistLocal=()=>{if(DB.mode!=="local")return;clearTimeout(lt);lt=setTimeout(()=>{try{localStorage.setItem(LK,JSON.stringify({S:DB.S,SRC:DB.SRC,PROG:DB.PROG,NOTES:DB.NOTES,TESTS:DB.TESTS,WRONGS:DB.WRONGS,MYNOTES:DB.MYNOTES,CARDS:DB.CARDS,IMG:DB.IMG,SET:DB.SET}))}catch(e){}},200)};
export function startLocal(){
 DB.mode="local";
 try{const r=JSON.parse(localStorage.getItem(LK)||"null");if(r){DB.S=norm(r.S);DB.SRC=r.SRC||{};DB.PROG=r.PROG||{};DB.NOTES=r.NOTES||{};DB.TESTS=r.TESTS||{};DB.WRONGS=r.WRONGS||{};DB.MYNOTES=r.MYNOTES||{};DB.CARDS=r.CARDS||{};DB.IMG=r.IMG||{};DB.SET={...DB.SET,...(r.SET||{})}}}catch(e){}
 if(!DB.S.seeded){for(const s of DEFAULT_SOURCES)DB.SRC[s.id]={...s,videos:[]};DB.S.seeded=1;DB.S.seeded2=1;persistLocal()}
 DB.ready=true;H.onSync("Bu cihazda kayıtlı");H.onChange("all");
}

/* ---------- Firebase ---------- */
let F=null,R=null,unsub=[];
const VER="11.0.2",CDN=`https://www.gstatic.com/firebasejs/${VER}/`;

export async function initFirebase(cfg){
 const [a,au,fs]=await Promise.all([import(CDN+"firebase-app.js"),import(CDN+"firebase-auth.js"),import(CDN+"firebase-firestore.js")]);
 const app=a.initializeApp(cfg);
 const auth=au.getAuth(app);
 let db;try{db=fs.initializeFirestore(app,{localCache:fs.persistentLocalCache({tabManager:fs.persistentMultipleTabManager()})})}catch(e){db=fs.getFirestore(app)}
 F={au,fs,auth,db,prov:new au.GoogleAuthProvider()};
 DB.mode="fb";
 au.getRedirectResult(auth).catch(()=>{});
 au.onAuthStateChanged(auth,u=>{DB.authKnown=true;stopUser();if(u)startUser(u);else{DB.user=null;DB.ready=false;H.onUser(null)}});
}
export async function login(){
 const {au,auth,prov}=F;
 try{await au.signInWithPopup(auth,prov)}
 catch(e){if(["auth/popup-blocked","auth/operation-not-supported-in-this-environment","auth/cancelled-popup-request"].includes(e.code))await au.signInWithRedirect(auth,prov);else throw e}
}
export const logout=()=>F&&F.au.signOut(F.auth);

function stopUser(){unsub.forEach(f=>f());unsub=[];R=null}
function startUser(u){
 const {fs,db}=F,uid=u.uid;
 DB.SRC={};DB.PROG={};DB.NOTES={};DB.TESTS={};DB.WRONGS={};DB.MYNOTES={};DB.CARDS={};DB.IMG={};DB.LIVE=null;DB.ready=false;
 DB.user={uid,email:u.email,name:u.displayName};H.onUser(DB.user);H.onSync("Bağlanıyor…");
 R={state:fs.doc(db,"users",uid,"state","main"),set:fs.doc(db,"users",uid,"meta","settings"),live:fs.doc(db,"users",uid,"live","now"),cmd:fs.doc(db,"users",uid,"live","cmd"),
    src:fs.collection(db,"users",uid,"sources"),prog:fs.collection(db,"users",uid,"progress"),notes:fs.collection(db,"users",uid,"notes"),
    tests:fs.collection(db,"users",uid,"tests"),wrongs:fs.collection(db,"users",uid,"wrongs"),mynotes:fs.collection(db,"users",uid,"mynotes"),cards:fs.collection(db,"users",uid,"cards"),img:fs.collection(db,"users",uid,"wrongImg")};
 let creating=false;
 unsub.push(fs.onSnapshot(R.state,{includeMetadataChanges:true},snap=>{
  if(snap.metadata.hasPendingWrites)return;
  if(!snap.exists()){
   if(snap.metadata.fromCache||creating)return;creating=true;
   // İlk giriş: bu cihazdaki yerel veri varsa onu taşı
   let base=fresh();try{const r=JSON.parse(localStorage.getItem(LK)||"null");if(r&&r.S)base=norm(r.S)}catch(e){}
   base.seeded=0;fs.setDoc(R.state,out(base)).catch(err=>H.onSync("Yazılamadı: "+err.code));return;
  }
  const d=norm(snap.data()),first=!DB.ready;
  H.onSync(snap.metadata.fromCache?"Çevrimdışı · bu cihazda":"Senkronize");
  if(!d.seeded&&!snap.metadata.fromCache){seed();d.seeded=1}
  if(first||stable(d)!==stable(DB.S)){DB.S=d;DB.ready=true;H.onChange(first?"all":"state")}
 },err=>H.onSync("Senkron hatası: "+err.code)));
 const coll=(ref,key)=>unsub.push(fs.onSnapshot(ref,qs=>{
  let ch=false;const m=DB[key];
  qs.docChanges().forEach(c=>{const id=c.doc.id;
   if(c.type==="removed"){if(id in m){delete m[id];ch=true}return}
   const d=c.doc.data();if(stable(d)!==stable(m[id])){m[id]=d;ch=true}});
  if(ch&&DB.ready)H.onChange(key);
 },err=>H.onSync("Senkron hatası: "+err.code)));
 coll(R.src,"SRC");coll(R.prog,"PROG");coll(R.notes,"NOTES");coll(R.tests,"TESTS");coll(R.wrongs,"WRONGS");coll(R.mynotes,"MYNOTES");coll(R.cards,"CARDS");
 unsub.push(fs.onSnapshot(R.set,s=>{if(s.exists()){DB.SET={...DB.SET,...s.data()};if(DB.ready)H.onChange("SET")}}));
 unsub.push(fs.onSnapshot(R.live,s=>{DB.LIVE=s.exists()?s.data():null;if(DB.ready)H.onChange("LIVE")}));
 const t0=Date.now();
 unsub.push(fs.onSnapshot(R.cmd,s=>{const c=s.exists()?s.data():null;if(c&&c.dev!==DEV&&c.at>t0&&Date.now()-c.at<20000)H.onCmd(c)}));
}
function seed(){
 const {fs}=F;
 for(const s of DEFAULT_SOURCES){if(!DB.SRC[s.id])fs.setDoc(fs.doc(R.src,s.id),{...s,videos:[]})}
 fs.updateDoc(R.state,{seeded:1,seeded2:1});
}

const fail=e=>{console.error(e);H.onSync("Kaydedilemedi: "+(e.code||e.message))};
const toFs=v=>v&&v.__del?F.fs.deleteField():v&&typeof v.__inc==="number"?F.fs.increment(v.__inc):v;

/* ---------- yazma işlemleri (önce yerelde uygulanır) ---------- */
// fields: {"topics.fiz3": {...}, "logs.2026-12-01.m": 30, "logs.2026-12-01.vs": INC(60)}
export function setState(fields){
 for(const k in fields)applyPath(DB.S,k,fields[k]);
 DB.S.upd=Date.now();
 if(DB.mode==="fb"&&R){const o={upd:DB.S.upd};for(const k in fields)o[k]=toFs(k==="week"?weekObj(fields[k]):fields[k]);F.fs.updateDoc(R.state,o).catch(fail)}
 else persistLocal();
}
const later={};
export function setStateLater(path,val,ms=700){
 applyPath(DB.S,path,val);clearTimeout(later[path]);
 later[path]=setTimeout(()=>{delete later[path];setState({[path]:val})},ms);
}
export function replaceState(obj){
 DB.S=norm(obj);DB.S.seeded=1;DB.S.upd=Date.now();
 if(DB.mode==="fb"&&R)F.fs.setDoc(R.state,out(DB.S)).catch(fail);else persistLocal();
}
export function putSource(id,obj){
 if(obj)DB.SRC[id]=obj;else delete DB.SRC[id];
 if(DB.mode==="fb"&&R){const r=F.fs.doc(R.src,id);(obj?F.fs.setDoc(r,obj):F.fs.deleteDoc(r)).catch(fail)}else persistLocal();
}
export function putProg(vid,p){
 DB.PROG[vid]={...(DB.PROG[vid]||{}),...p};
 if(DB.mode==="fb"&&R)F.fs.setDoc(F.fs.doc(R.prog,vid),p,{merge:true}).catch(fail);else persistLocal();
}
export function putNote(id,obj){
 if(obj)DB.NOTES[id]={...(DB.NOTES[id]||{}),...obj};else delete DB.NOTES[id];
 if(DB.mode==="fb"&&R){const r=F.fs.doc(R.notes,id);(obj?F.fs.setDoc(r,obj,{merge:true}):F.fs.deleteDoc(r)).catch(fail)}else persistLocal();
}
export function putSettings(p){
 DB.SET={...DB.SET,...p};
 if(DB.mode==="fb"&&R)F.fs.setDoc(R.set,p,{merge:true}).catch(fail);else persistLocal();
}
export function putLive(obj){
 DB.LIVE=obj;
 if(DB.mode==="fb"&&R)F.fs.setDoc(R.live,obj).catch(()=>{});
}
export function sendCmd(a){
 if(DB.mode==="fb"&&R)F.fs.setDoc(R.cmd,{a,at:Date.now(),dev:DEV,id:Math.random().toString(36).slice(2)}).catch(fail);
}
// Testler ve yanlış defteri
const COLL={TESTS:"tests",WRONGS:"wrongs",MYNOTES:"mynotes",CARDS:"cards"};
export function putIn(key,id,obj,merge=true){
 const m=DB[key];if(obj)m[id]=merge?{...(m[id]||{}),...obj}:obj;else delete m[id];
 if(DB.mode==="fb"&&R){const r=F.fs.doc(R[COLL[key]],id);(obj?F.fs.setDoc(r,obj,merge?{merge:true}:{}):F.fs.deleteDoc(r)).catch(fail)}else persistLocal();
}
// Görseller ayrı belgede: listeler hafif kalsın, görsel açılınca yüklensin
export async function saveImg(id,data){
 DB.IMG[id]=data;
 if(DB.mode==="fb"&&R){if(data)await F.fs.setDoc(F.fs.doc(R.img,id),data);else await F.fs.deleteDoc(F.fs.doc(R.img,id)).catch(()=>{})}
 else persistLocal();
}
export async function loadImg(id){
 if(DB.IMG[id])return DB.IMG[id];
 if(DB.mode==="fb"&&R){const s=await F.fs.getDoc(F.fs.doc(R.img,id));const d=s.exists()?s.data():null;if(d)DB.IMG[id]=d;return d}
 return null;
}
export const newId=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
