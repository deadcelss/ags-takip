// Uygulama kabuğu: önce ağ (güncel kalsın), çevrimdışıyken önbellek.
// Paylaş menüsünden gelen görseli yakalayıp yanlış defterine yönlendirir.
const C="ags-takip-v10";
const SHELL=["./","index.html","style.css","app.js","store.js","util.js","data.js","yt.js","study.js","config.js","manifest.webmanifest","icons/icon.svg","icons/icon-192.png"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()))});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==C&&k!=="ags-share").map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener("fetch",e=>{
  const u=new URL(e.request.url);
  if(e.request.method==="POST"&&u.origin===location.origin&&u.pathname.endsWith("/share-target")){
    e.respondWith((async()=>{
      try{const f=await e.request.formData();const file=f.get("image");
        if(file&&file.size){const c=await caches.open("ags-share");await c.put("shared-image",new Response(file,{headers:{"content-type":file.type||"image/png"}}))}
      }catch(err){}
      return Response.redirect(new URL("./#yanlis/yeni?shared=1",self.registration.scope).href,303);
    })());
    return;
  }
  if(e.request.method!=="GET"||u.origin!==location.origin)return; // Firebase, YouTube vb. dokunma
  e.respondWith(fetch(e.request,{cache:"no-cache"}).then(r=>{const cp=r.clone();caches.open(C).then(c=>c.put(e.request,cp));return r}).catch(()=>caches.match(e.request,{ignoreSearch:true})));
});
