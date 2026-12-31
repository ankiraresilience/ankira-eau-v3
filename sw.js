/* ANKIRA EAU PWA — v3.18.0. Increment VERSION at every published update. */
const VERSION = '3.43.0';
const SCOPE = self.registration.scope;
const PREFIX = 'ankira-eau-pwa:' + SCOPE + ':';
const CACHE = PREFIX + VERSION;
const entry = new URL('index.html', SCOPE).href;
const assets = ['visual-53.css','visual-53.js','ankira-water.webp','ankira-hero.webp','urgence.js','urgence.css','saphir-access.js','architecture.js','architecture.css','mascotte-module.webp','activity.js','advisor-experience.js','./saphir-offers.css','./priority-link.js','quick-economies.js','auto-update.js','selected-impact.js','welcome-tips.js','repere-navigation.js','device-advisor-client.js','advisor-otp.js','simplification.js','data-contract.js','data-sync.js','essential-navigation.js','advisor-service.js','water-final.js','ankira-notifications.js','dashboard-overview.js','water-navigation.js','actions-surface.js','ui-cleanup.js','ankira-household.js','ankira-household.css','ankira-support-client.js','index.html','bill-private-config.js','push-config.js','push-inbox.js','eau-followup.js','usage-sync.js','manifest.webmanifest','icons/icon-192.png','icons/icon-512.png','icons/icon-180.png','icons/maskable-512.png'].map(p=>new URL(p,SCOPE).href);

const REQUIRED53={"index.html":["3.43.0","visual-53.css","visual-53.js"],"visual-53.css":["ak-visual53","ak-nav53"],"visual-53.js":["ankira.apparence.v1","ak-nav53"],"architecture.js":["Mes objectifs par horizon","Autonomie retenue pour mon objectif"]};
async function verifyVisual53(cache){for(const [file,markers] of Object.entries(REQUIRED53)){const response=await cache.match(new URL(file,self.registration.scope));const source=response?await response.text():'';if(!markers.every(marker=>source.includes(marker)))throw Error('Version visuelle incomplète : '+file)}}
self.addEventListener('install', event => {
  event.waitUntil((async()=>{
    const cache = await caches.open(CACHE);
    try{await cache.addAll(assets.map(url=>new Request(url,{cache:'reload'})));await verifyVisual53(cache);}catch(err){await caches.delete(CACHE);throw err}
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async()=>{
    for(const key of await caches.keys()) if(key.startsWith(PREFIX)&&key!==CACHE) await caches.delete(key);
    await self.clients.claim();
  })());
});
self.addEventListener('message', event=>{if(event.data?.type==='ACTIVATE_UPDATE')event.waitUntil(self.skipWaiting());});
self.addEventListener('fetch', event => {
  const req=event.request;
  if(req.method!=='GET')return;
  const url=new URL(req.url), scope=new URL(SCOPE);
  if(url.origin!==scope.origin||!url.pathname.startsWith(scope.pathname))return;
  // Only cache the application shell, never API queries, maps or personal data.
  if(req.mode==='navigate'&&(url.pathname===scope.pathname||url.pathname===new URL(entry).pathname)){
    event.respondWith((async()=>{const cache=await caches.open(CACHE);return (await cache.match(entry))||fetch(req);})());return;
  }
  if(assets.includes(url.href))event.respondWith((async()=>{const cache=await caches.open(CACHE);return (await cache.match(req))||fetch(req);})());
});
self.addEventListener('push',event=>event.waitUntil((async()=>{
 const x=event.data?.json();if(!x?.id||!x.title)return;
 const d=await new Promise((resolve,reject)=>{const r=indexedDB.open('ankira-inbox',1);r.onupgradeneeded=()=>r.result.createObjectStore('messages',{keyPath:'id'});r.onsuccess=()=>resolve(r.result);r.onerror=reject});
 await new Promise((resolve,reject)=>{const t=d.transaction('messages','readwrite');t.objectStore('messages').put(x);t.oncomplete=resolve;t.onerror=reject});d.close();
 await self.registration.showNotification(x.title,{body:x.message,icon:'icons/icon-192.png',tag:x.id,data:{messageId:x.id,kind:x.kind,proposalId:x.proposal_id||null,privateSupport:x.private_support===true}});
 for(const c of await self.clients.matchAll({type:'window'}))c.postMessage({type:'inbox'});
})()));
self.addEventListener('notificationclick',event=>{event.notification.close();event.waitUntil((async()=>{
 const id=event.notification.data?.messageId;await recordUsageClick(id);
 const proposal=event.notification.data?.proposalId;
 const privateSupport=event.notification.data?.privateSupport===true;const target=privateSupport?SCOPE+'#ankira-accompagnement':proposal?SCOPE+'#ankira-action='+encodeURIComponent(proposal):SCOPE;
 const all=await self.clients.matchAll({type:'window',includeUncontrolled:true});
 for(const c of all)if(c.url.startsWith(SCOPE)){c.postMessage({type:'ankira-usage-flush'});if(privateSupport)c.postMessage({type:'ankira-support-open'});if(proposal)c.postMessage({type:'ankira-action',id:proposal});await c.focus();return;}
 await self.clients.openWindow(target);
})())});

async function recordUsageClick(id){if(typeof id!=='string')return;let d;try{d=await new Promise((resolve,reject)=>{const r=indexedDB.open('ankira-usage-v1',1);r.onupgradeneeded=()=>{r.result.createObjectStore('events',{keyPath:'id'});r.result.createObjectStore('meta',{keyPath:'key'})};r.onsuccess=()=>resolve(r.result);r.onerror=reject});await new Promise((resolve,reject)=>{const t=d.transaction(['meta','events'],'readwrite'),r=t.objectStore('meta').get('enabled');r.onsuccess=()=>{if(r.result?.value===true)t.objectStore('events').put({id:crypto.randomUUID(),kind:'notification_opened',section:'inbox',occurred_at:new Date().toISOString(),details:{notification_id:id,source:'system'}})};t.oncomplete=resolve;t.onerror=reject})}catch{}finally{d?.close()}}
