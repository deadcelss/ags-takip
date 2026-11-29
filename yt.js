// YouTube Data API v3 (anahtar Ayarlar'dan) ve IFrame oynatıcı yükleyici
import {isoDur,suggestTopic,videoType} from "./util.js";

const API="https://www.googleapis.com/youtube/v3/";
async function call(key,path,params){
 if(!key)throw new Error("Önce Ayarlar'a YouTube API anahtarını gir.");
 const u=new URL(API+path);for(const k in params)u.searchParams.set(k,params[k]);u.searchParams.set("key",key);
 const r=await fetch(u);const j=await r.json().catch(()=>({}));
 if(!r.ok){const m=j?.error?.message||("HTTP "+r.status);
  if(/quota/i.test(m))throw new Error("Günlük YouTube kotası doldu; yarın tekrar dene.");
  if(r.status===403||r.status===400)throw new Error("YouTube isteği reddedildi: "+m.replace(/<[^>]+>/g,""));
  throw new Error(m)}
 return j;
}
const thumb=sn=>sn?.thumbnails?.medium?.url||sn?.thumbnails?.default?.url||"";

// Oynatma listesi ara (100 birim) + video sayıları (1 birim)
export async function searchPlaylists(key,q){
 const j=await call(key,"search",{part:"snippet",type:"playlist",q,maxResults:15,regionCode:"TR",relevanceLanguage:"tr"});
 const items=(j.items||[]).map(i=>({id:i.id.playlistId,title:i.snippet.title,ch:i.snippet.channelTitle,img:thumb(i.snippet)})).filter(x=>x.id);
 if(items.length){const c=await call(key,"playlists",{part:"contentDetails",id:items.map(x=>x.id).join(","),maxResults:50});
  const n=Object.fromEntries((c.items||[]).map(p=>[p.id,p.contentDetails.itemCount]));items.forEach(x=>x.count=n[x.id]??null)}
 return items;
}
// Kanal (@handle ya da UC id) -> kanal bilgisi + oynatma listeleri
export async function channelPlaylists(key,ref){
 const p={part:"snippet,contentDetails"};if(ref.kind==="handle")p.forHandle=ref.id;else p.id=ref.id;
 const c=await call(key,"channels",p);const ch=c.items?.[0];if(!ch)throw new Error("Kanal bulunamadı.");
 const out=[{id:ch.contentDetails.relatedPlaylists.uploads,title:"Tüm yüklenen videolar",ch:ch.snippet.title,img:thumb(ch.snippet),count:null}];
 let tok="",guard=0;
 do{const j=await call(key,"playlists",{part:"snippet,contentDetails",channelId:ch.id,maxResults:50,...(tok?{pageToken:tok}:{})});
  (j.items||[]).forEach(i=>out.push({id:i.id,title:i.snippet.title,ch:i.snippet.channelTitle,img:thumb(i.snippet),count:i.contentDetails.itemCount}));
  tok=j.nextPageToken||"";}while(tok&&++guard<6);
 return {channel:ch.snippet.title,lists:out};
}
async function details(key,ids,sec){
 const out=[];
 for(let i=0;i<ids.length;i+=50){
  const j=await call(key,"videos",{part:"snippet,contentDetails,status",id:ids.slice(i,i+50).join(","),maxResults:50});
  const m=Object.fromEntries((j.items||[]).map(v=>[v.id,v]));
  ids.slice(i,i+50).forEach(id=>{const v=m[id];if(!v)return;const t=v.snippet.title;
   out.push({id,t,d:isoDur(v.contentDetails.duration),e:v.status.embeddable===false?0:1,tp:[suggestTopic(t,sec)].filter(Boolean),ty:videoType(t)})});
 }
 return out;
}
// Oynatma listesinin tüm videoları (sırasıyla), süreleri ve konu önerileriyle
export async function fetchPlaylist(key,pid,sec){
 const meta=await call(key,"playlists",{part:"snippet",id:pid});const pl=meta.items?.[0];
 if(!pl)throw new Error("Oynatma listesi bulunamadı (gizli olabilir).");
 const ids=[];let tok="",guard=0;
 do{const j=await call(key,"playlistItems",{part:"contentDetails,status",playlistId:pid,maxResults:50,...(tok?{pageToken:tok}:{})});
  (j.items||[]).forEach(i=>{if(i.status?.privacyStatus!=="private"&&i.contentDetails?.videoId)ids.push(i.contentDetails.videoId)});
  tok=j.nextPageToken||"";}while(tok&&++guard<40);
 const uniq=[...new Set(ids)];
 return {title:pl.snippet.title,ch:pl.snippet.channelTitle,videos:await details(key,uniq,sec)};
}
export async function fetchVideo(key,id,sec){const v=await details(key,[id],sec);if(!v.length)throw new Error("Video bulunamadı.");return v[0]}

// IFrame Player API
let ytP=null;
export function loadPlayerAPI(){
 if(window.YT&&window.YT.Player)return Promise.resolve();
 if(ytP)return ytP;
 ytP=new Promise((res,rej)=>{const prev=window.onYouTubeIframeAPIReady;window.onYouTubeIframeAPIReady=()=>{prev&&prev();res()};
  const s=document.createElement("script");s.src="https://www.youtube.com/iframe_api";s.onerror=()=>{ytP=null;rej(new Error("YouTube oynatıcısı yüklenemedi."))};document.head.appendChild(s)});
 return ytP;
}
