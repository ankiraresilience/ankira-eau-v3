/* ANKIRA Eau 3.10 — suivi bêta volontaire, accès à l’application toujours ouvert. */
(()=>{'use strict';
const VERSION='3.10.0',KEY='ankira-usage-device-v1',DB='ankira-usage-v1',MAX_QUEUE=2000;
const $=id=>document.getElementById(id),bridge=window.AnkiraEauBridge;
let config={enabled:false,registered:false,profile:{display_name:'',email:'',postal_code:''}},inFlight=false,timer,changeTimer,currentController,epoch=0,dirty=true,lastFingerprint='',activityStamp=Date.now();
try{const c=JSON.parse(localStorage.getItem(KEY)||'null');if(c&&typeof c==='object'&&typeof c.enabled==='boolean'&&c.profile&&(!c.device_id||/^[a-f0-9-]{36}$/.test(c.device_id))&&(!c.device_secret||/^[a-f0-9]{64}$/.test(c.device_secret)))config={...config,...c}}catch{}
const uuid=()=>crypto.randomUUID(),now=()=>new Date().toISOString();
function status(text){$('usageStatus').textContent=text}
function openDB(){return new Promise((resolve,reject)=>{const r=indexedDB.open(DB,1);r.onupgradeneeded=()=>{r.result.createObjectStore('events',{keyPath:'id'});r.result.createObjectStore('meta',{keyPath:'key'})};r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(Error('Stockage du suivi indisponible'))})}
async function dbop(store,mode,fn){const db=await openDB();return new Promise((resolve,reject)=>{const tx=db.transaction(store,mode),req=fn(tx.objectStore(store));tx.oncomplete=()=>{db.close();resolve(req?.result)};tx.onerror=()=>{db.close();reject(Error('Stockage du suivi indisponible'))};tx.onabort=tx.onerror})}
async function persist(){localStorage.setItem(KEY,JSON.stringify(config));await dbop('meta','readwrite',s=>s.put({key:'enabled',value:config.enabled}));updateUI()}
function updateUI(){$('usageEnabledNote').textContent=config.enabled?'Suivi bêta activé · synchronisation au retour d’Internet':'Suivi bêta facultatif · application utilisable sans activation';$('usageStart').textContent=config.enabled?'Enregistrer mon profil et synchroniser':'Activer mon suivi de test';$('usagePause').hidden=!config.enabled;$('usageDelete').hidden=!config.device_id;$('usageName').value=config.profile.display_name||'';$('usageEmail').value=config.profile.email||'';$('usagePostal').value=config.profile.postal_code||localStorage.getItem('ankira-push-postal')||''}
function snapshot(){const x=bridge.snapshot(),progress=JSON.parse(localStorage.getItem('ankira-challenge-progress')||'{}'),values=Object.values(progress);return {...x,challenges_started:values.filter(v=>v==='started'||v==='completed').length,challenges_completed:values.filter(v=>v==='completed').length}}
function schedule(ms=600){clearTimeout(timer);if(config.enabled)timer=setTimeout(()=>sync(),ms)}
async function addEvent(kind,section='',details={}){if(!config.enabled)return;const entry={id:uuid(),kind,section,occurred_at:now(),details:{...details,demo:bridge.snapshot().demo}};await dbop('events','readwrite',s=>s.put(entry));const queued=await dbop('events','readonly',s=>s.getAll());if(queued.length>MAX_QUEUE){const remove=queued.sort((a,b)=>a.occurred_at.localeCompare(b.occurred_at)).slice(0,queued.length-MAX_QUEUE);await Promise.all(remove.map(e=>dbop('events','readwrite',s=>s.delete(e.id))));status('File pleine : les événements les plus anciens ont été retirés. La dernière synthèse reste conservée.')}activityStamp=Date.now();dirty=true;schedule()}
function track(kind,section='',details={}){addEvent(kind,section,details).catch(()=>status('Le suivi ne peut pas être sauvegardé. Les fonctions Eau restent disponibles.'))}
async function request(action,data){if(!window.ANKIRA_PUSH_API||!window.ANKIRA_SUPABASE_ANON?.startsWith('eyJ'))throw Error('Service de suivi non configuré');const c=new AbortController();currentController=c;const t=setTimeout(()=>c.abort(),20000);try{const r=await fetch(window.ANKIRA_PUSH_API,{method:'POST',signal:c.signal,headers:{Authorization:'Bearer '+window.ANKIRA_SUPABASE_ANON,apikey:window.ANKIRA_SUPABASE_ANON,'Content-Type':'application/json'},body:JSON.stringify({action,device_id:config.device_id,device_secret:config.device_secret,app_version:VERSION,profile:config.profile,...data})});const j=await r.json();if(!r.ok)throw Error(j.error||('HTTP '+r.status));return j}finally{clearTimeout(t);if(currentController===c)currentController=null}}
async function sync(){if(!config.enabled||inFlight)return;if(!navigator.onLine){status('Hors connexion : suivi conservé ici, transmission au retour d’Internet.');return}inFlight=true;const generation=epoch;try{status('Synchronisation du suivi…');if(!config.registered){const registered=await request('usage_register',{});if(registered.ok!==true)throw Error('Inscription au suivi non confirmée');if(generation!==epoch)return;config.registered=true;await persist()}
for(let round=0;round<70;round++){
 if(!config.enabled||generation!==epoch)return;
 const events=(await dbop('events','readonly',s=>s.getAll())).sort((a,b)=>a.occurred_at.localeCompare(b.occurred_at)).slice(0,30);
 if(!dirty&&!events.length)break;
 const stamp=activityStamp;dirty=false;const result=await request('usage_sync',{snapshot:snapshot(),snapshot_at:now(),events,push_token:localStorage.getItem('ankira-push-token')||null});
 if(!Array.isArray(result.acknowledged)||!events.every(e=>result.acknowledged.includes(e.id)))throw Error('Le serveur n’a pas confirmé tous les événements');
 for(const e of events)await dbop('events','readwrite',s=>s.delete(e.id));
 if(generation!==epoch)return;
 if(stamp!==activityStamp)dirty=true;
 config.last_sync_at=result.received_at||now();await persist();
 if(!events.length&&!dirty)break;
}
status('Suivi reçu par ANKIRA le '+new Date(config.last_sync_at).toLocaleString('fr-FR')+'.');
}catch(e){dirty=true;if(generation===epoch)status(e.name==='AbortError'?'Synchronisation interrompue. Le suivi reste en attente.':'Suivi en attente : '+e.message+'. Vos données Eau restent disponibles.')}finally{inFlight=false}}
function stateChanged(){if(!config.enabled)return;clearTimeout(changeTimer);changeTimer=setTimeout(()=>{try{const snap=snapshot(),fingerprint=JSON.stringify(snap);if(fingerprint===lastFingerprint)return;const prev=lastFingerprint?JSON.parse(lastFingerprint):null;lastFingerprint=fingerprint;
if(prev&&(prev.potable_liters!==snap.potable_liters||prev.raw_liters!==snap.raw_liters||prev.stock_count!==snap.stock_count))track('stock_updated','stock');
if(prev)for(const key of Object.keys(snap.actions))if(snap.actions[key]!==prev.actions?.[key])track(snap.actions[key]?'action_completed':'action_reopened','home',{action:key});
track('state_updated',document.querySelector('.page.active')?.id||'home');
}catch{status('Impossible de préparer la synthèse. Les données Eau restent locales.')}},1200)}
window.AnkiraTelemetry={stateChanged,track,flush:()=>{dirty=true;return sync()},challenge:(id,next)=>{track(next==='completed'?'challenge_completed':next==='started'?'challenge_started':'challenge_reopened','inbox',{challenge_id:id});stateChanged()}};
$('usageStart').onclick=async()=>{if(!$('usageForm').reportValidity())return;const profile={display_name:$('usageName').value.trim(),email:$('usageEmail').value.trim(),postal_code:$('usagePostal').value.trim()};if(!config.enabled&&!$('usageAgree').checked){status('Cochez le partage du suivi pour l’activer. Vous pouvez utiliser toute l’application sans le partager.');return}try{
 if(!config.device_id){config.device_id=uuid();config.device_secret=[...crypto.getRandomValues(new Uint8Array(32))].map(v=>v.toString(16).padStart(2,'0')).join('')}
 config.profile=profile;config.enabled=true;epoch++;dirty=true;await persist();lastFingerprint=JSON.stringify(snapshot());track('profile_updated','settings');track('app_opened','home');if(matchMedia('(display-mode: standalone)').matches||navigator.standalone===true)track('standalone_opened','home');await sync();
}catch{status('Le suivi ne peut pas être enregistré sur cet appareil. L’application reste accessible.')}};
$('usagePause').onclick=async()=>{config.enabled=false;epoch++;currentController?.abort();clearTimeout(timer);clearTimeout(changeTimer);try{await persist();status('Partage suspendu. Aucun nouvel événement n’est collecté. Les données déjà transmises restent dans le suivi Ankira.')}catch{status('La suspension locale ne peut pas être enregistrée. Fermez la page et vérifiez les autorisations de stockage.')}};
$('usageDelete').onclick=async()=>{if(!config.device_id||!confirm('Supprimer de Supabase ce profil et son historique de suivi ? Les réserves locales et votre inscription aux notifications seront conservées.'))return;const before=config.enabled;config.enabled=false;epoch++;currentController?.abort();clearTimeout(timer);try{if(!navigator.onLine)throw Error('Connexion Internet nécessaire');await persist();const j=await request('usage_delete',{});if(j.ok!==true)throw Error('Suppression non confirmée');await dbop('events','readwrite',s=>s.clear());config={enabled:false,registered:false,profile:{display_name:'',email:'',postal_code:''}};await persist();status('Profil et historique serveur supprimés. Les données Eau locales sont conservées.')}catch(e){status('Suppression non confirmée : '+e.message+'. Le partage reste suspendu.');try{await persist()}catch{}}};
$('usageSyncNow').onclick=()=>{if(!config.enabled){status('Activez d’abord le suivi facultatif pour synchroniser.');return}dirty=true;sync()};
window.addEventListener('online',()=>{dirty=true;schedule(0)});
window.addEventListener('appinstalled',()=>track('installation_detected','settings'));
window.addEventListener('error',()=>track('technical_error','',{code:'window_error'}));window.addEventListener('unhandledrejection',()=>track('technical_error','',{code:'unhandled_promise'}));
navigator.serviceWorker?.addEventListener('message',e=>{if(e.data?.type==='ankira-usage-flush'){dirty=true;schedule(0)}});
window.addEventListener('storage',e=>{if(e.key===KEY&&e.newValue){try{const next=JSON.parse(e.newValue);if(typeof next.enabled==='boolean'){const stop=config.enabled&&!next.enabled;config=next;if(stop){epoch++;currentController?.abort()}updateUI()}}catch{}}});
window.addEventListener('focus',()=>{if(config.enabled){dirty=true;schedule(300)}});
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||!config.enabled)return;if(b.dataset.go)track('section_opened',b.dataset.go);if(['print','exportPlan','exportPlan2'].includes(b.id))track('section_opened','emergency')});
updateUI();dbop('meta','readwrite',s=>s.put({key:'enabled',value:config.enabled})).catch(()=>{});
if(config.enabled){$('usageAgree').checked=true;lastFingerprint=JSON.stringify(snapshot());track('app_opened','home');if(matchMedia('(display-mode: standalone)').matches||navigator.standalone===true)track('standalone_opened','home');schedule()}
else status('Aucun suivi d’usage transmis. L’accès aux outils reste libre.');
})();
