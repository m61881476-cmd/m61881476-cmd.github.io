const CACHE="love-my8rkhjfb";
const FILES=["./","index.html","payload.bin?v=my8rkhjf","manifest.webmanifest","icon-192.png","icon-512.png","icon-180.png","r9/","r9/index.html","r9/p.bin?v=my8rkhjf"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()))});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
const put=(req,r)=>{if(r&&r.ok){const c=r.clone();caches.open(CACHE).then(x=>x.put(req,c))}return r};
self.addEventListener("fetch",e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=="GET"||u.origin!==location.origin)return;
  // encrypted payloads never change for a given ?v= → straight from the phone
  if(/\.bin$/.test(u.pathname)&&u.search){e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request).then(x=>put(e.request,x))));return}
  // everything else: try the network for up to 3s, otherwise the copy on the phone
  const net=fetch(e.request).then(r=>put(e.request,r));
  e.respondWith(new Promise(res=>{
    let done=false;const fall=()=>caches.match(e.request).then(r=>r||caches.match(u.pathname.includes("/r9/")?"r9/index.html":"index.html")).then(r=>{if(r&&!done){done=true;res(r)}else if(!r)net.then(res,()=>res(Response.error()))});
    const t=setTimeout(fall,3000);
    net.then(r=>{clearTimeout(t);if(!done){done=true;res(r)}},()=>{clearTimeout(t);fall()});
  }));
});
