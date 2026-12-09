// Uygulama kabuğu: önce ağ (güncel kalsın), çevrimdışıyken önbellek.
// Paylaş menüsünden gelen görseli yakalayıp yanlış defterine yönlendirir.
const C="ags-takip-v17";
const SHELL=["./","index.html","style.css","app.js","store.js","util.js","data.js","yt.js","study.js","notes.js","insight.js","extra.js","weeks.js","config.js","manifest.webmanifest","icons/icon.svg","icons/icon-192.png"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()))});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==C&&k!=="ags-share").map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener("fetch",e=>{
  const u=new URL(e.request.url);
  if(e.request.method==="POST"&&u.origin===location.origin&&u.pathname.endsWith("/share-target")){
    e.respondWith((async()=>{
      try{const f=await e.request.formData();const c=await caches.open("ags-share");
        for(const k of await c.keys())await c.delete(k);
        const files=[...f.getAll("files"),...f.getAll("image")].filter(x=>x&&x.size);
        for(let i=0;i<files.length;i++)await c.put("shared-"+i,new Response(files[i],{headers:{"content-type":files[i].type||"application/octet-stream"}}));
        const img=files.find(x=>(x.type||"").startsWith("image/"));
        if(img)await c.put("shared-image",new Response(img,{headers:{"content-type":img.type}}));
        await c.put("shared-meta",new Response(JSON.stringify({n:files.length,title:f.get("title")||"",text:[f.get("text"),f.get("url")].filter(Boolean).join("\n"),at:Date.now()}),{headers:{"content-type":"application/json"}}));
      }catch(err){}
      return Response.redirect(new URL("./#paylas",self.registration.scope).href,303);
    })());
    return;
  }
  if(e.request.method!=="GET"||u.origin!==location.origin)return; // Firebase, YouTube vb. dokunma
  e.respondWith(fetch(e.request,{cache:"no-cache"}).then(r=>{const cp=r.clone();caches.open(C).then(c=>c.put(e.request,cp));return r}).catch(()=>caches.match(e.request,{ignoreSearch:true})));
});
