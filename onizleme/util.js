// Saf yardımcılar (tarayıcıdan bağımsız, test edilebilir)
import {KW} from "./data.js";

export const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
export const pad=n=>String(n).padStart(2,"0");
export const ymd=d=>d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate());
export const parse=s=>{const[a,b,c]=s.split("-").map(Number);return new Date(a,b-1,c)};
export const addD=(s,n)=>{const d=parse(s);d.setDate(d.getDate()+n);return ymd(d)};
export const diff=(a,b)=>Math.round((parse(b)-parse(a))/864e5);
export const MON=["Ocak","Şubat","Mart","Nisan","Mayıs","Haziran","Temmuz","Ağustos","Eylül","Ekim","Kasım","Aralık"];
export const WD=["Pazartesi","Salı","Çarşamba","Perşembe","Cuma","Cumartesi","Pazar"];
export const wdi=s=>(parse(s).getDay()+6)%7;
export const fmt=s=>{const d=parse(s);return d.getDate()+" "+MON[d.getMonth()]};
export const nf=n=>Number(n).toLocaleString("tr-TR",{maximumFractionDigits:2});

// 125 -> "2:05", 3725 -> "1:02:05"
export const fmtT=s=>{s=Math.max(0,Math.floor(+s||0));const h=Math.floor(s/3600),m=Math.floor(s%3600/60),x=s%60;return h?`${h}:${pad(m)}:${pad(x)}`:`${m}:${pad(x)}`};
// 9300 -> "2 sa 35 dk"
export const fmtDur=s=>{const m=Math.round((+s||0)/60);if(m<60)return m+" dk";const h=Math.floor(m/60),r=m%60;return r?`${h} sa ${r} dk`:`${h} sa`};
// ISO 8601 süre: PT1H2M3S, P1DT2H
export const isoDur=s=>{const m=/^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/.exec(s||"");if(!m)return 0;return (+m[1]||0)*86400+(+m[2]||0)*3600+(+m[3]||0)*60+(+m[4]||0)};

// Yapıştırılan bağlantıyı çöz
export function parseYT(input){
 const s=String(input||"").trim();if(!s)return null;
 let m;
 if((m=/[?&]list=([\w-]{10,})/.exec(s)))return {kind:"playlist",id:m[1]};
 if((m=/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([\w-]{11})/.exec(s)))return {kind:"video",id:m[1]};
 if((m=/youtube\.com\/channel\/(UC[\w-]{20,})/.exec(s)))return {kind:"channel",id:m[1]};
 if((m=/youtube\.com\/(@[\w.\-À-ɏ]+)/.exec(s)))return {kind:"handle",id:decodeURIComponent(m[1])};
 if((m=/^(@[\w.\-À-ɏ]+)$/.exec(s)))return {kind:"handle",id:m[1]};
 if(/^(PL|UU|OL|FL)[\w-]{10,}$/.test(s))return {kind:"playlist",id:s};
 if(/^UC[\w-]{20,}$/.test(s))return {kind:"channel",id:s};
 if(/^https?:\/\//.test(s))return {kind:"unknown"};
 return {kind:"search",q:s};
}

const norm=s=>" "+String(s||"").toLocaleLowerCase("tr").replace(/[’'`]/g,"").replace(/[^a-zçğıöşüâîû0-9]+/g," ").trim()+" ";
// Başlıktan konu önerisi; sec verilirse sadece o dersin konuları
export function suggestTopic(title,sec){
 const t=norm(title);let best=null,len=0;
 for(const id in KW){if(sec&&!id.startsWith(sec))continue;
  for(const k of KW[id]){const kk=norm(k);if(kk.length>len&&t.includes(kk)){best=id;len=kk.length}}}
 return best;
}
export function videoType(title){
 const t=String(title||"").toLocaleLowerCase("tr");
 if(/check ?up|tekrar|özet|full tekrar/.test(t))return "tekrar";
 if(/soru çöz|çıkmış|test çöz|soru kampı|deneme/.test(t))return "soru";
 return "konu";
}
export const TYPES={konu:"Konu",soru:"Soru çözümü",tekrar:"Tekrar"};

// Kamp temposu. prog: videoId -> {done}
export function pace(src,prog,today){
 const v=(src.videos||[]).filter(x=>!x.skip),n=v.length;
 const done=v.filter(x=>prog[x.id]?.done).length;
 const out={n,done,pct:n?done/n:0};
 if(!src.plan||!n)return out;
 if(!src.start)return {...out,notStarted:true};
 const day=diff(src.start,today)+1;
 const exp=Math.min(n,Math.max(0,Math.ceil(n*Math.min(day,src.plan)/src.plan)));
 return {...out,day,exp,delta:done-exp,perDay:n/src.plan};
}
// Kalan izleme süresi (sn), hız dikkate alınarak
export function remaining(src,prog,rate=1){
 let s=0;for(const x of src.videos||[]){if(x.skip||prog[x.id]?.done)continue;s+=Math.max(0,(x.d||0)-(prog[x.id]?.t||0))}
 return s/(rate||1);
}
export const nextVideo=(src,prog)=>(src.videos||[]).find(x=>!x.skip&&!prog[x.id]?.done);

// Aralıklı tekrar: bitişten 1, 7, 30 gün sonra
export const RV=[1,7,30];
export const dueReview=(p,today)=>!!(p&&p.done&&p.doneAt&&(p.rv||0)<RV.length&&addD(p.doneAt,RV[p.rv||0])<=today);

// "a.b.c" yoluna değer yaz; {__inc:n} artırır, {__del:1} siler
export function applyPath(obj,path,val){
 const ks=path.split(".");let o=obj;
 for(let i=0;i<ks.length-1;i++){if(typeof o[ks[i]]!=="object"||o[ks[i]]===null)o[ks[i]]={};o=o[ks[i]]}
 const k=ks[ks.length-1];
 if(val&&val.__del)delete o[k];
 else if(val&&typeof val.__inc==="number")o[k]=(+o[k]||0)+val.__inc;
 else o[k]=val;
}
