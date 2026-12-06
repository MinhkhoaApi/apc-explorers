const C='apc-v4';const P=["./", "./index.html", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png", "./setback/", "./density/", "./far/", "./ventilation/", "./components/", "./unit-design/", "./kitchen/", "./lowrise/", "./bathroom/", "./siteplan/", "./parking/", "./architecture-design/", "./guidelines/", "./masterplan/", "./basement/", "./fire/", "./refuge-room/", "./lighting/", "./acoustics/", "./architecture-styles/"];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(P)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
e.respondWith(fetch(e.request).then(r=>{const cp=r.clone();caches.open(C).then(c=>c.put(e.request,cp));return r}).catch(()=>caches.match(e.request)))});
