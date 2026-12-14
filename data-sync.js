/* Complete saved records, separately opted in. No passwords, sessions or push credentials. */
(()=>{'use strict';
if(window.AnkiraDataSync||new URLSearchParams(location.search).get('surface')==='actions')return;
const C=window.AnkiraDataContract,script=document.currentScript,application=script.dataset.application;
const KEY='ankira.data-sharing.v1',ACK='ankira.data-ack.v1',LEASE='ankira.data-identity.v1';
const endpoint='https://yigojyarmhzconzaoeco.supabase.co/functions/v1/ankira-data-sync';
let running=false,timer,controller,generation=0;
const read=(key,fallback=null)=>{const s=localStorage.getItem(key);return s===null?fallback:JSON.parse(s);};
function identity(){let x=read(LEASE);if(!x){x={id:crypto.randomUUID(),secret:[...crypto.getRandomValues(new Uint8Array(32))].map(x=>x.toString(16).padStart(2,'0')).join('')};localStorage.setItem(LEASE,JSON.stringify(x));}if(!/^[a-f0-9-]{36}$/i.test(x.id)||! /^[a-f0-9]{64}$/.test(x.secret))throw Error('Identifiant de dossier illisible.');return x;}
const settings=()=>read(KEY,{enabled:false});
function put(x){localStorage.setItem(KEY,JSON.stringify(x));}
const card=document.createElement('section');card.className='card box';card.id='ankiraDataSharing';card.style.cssText='padding:20px;margin-top:20px;border:1px solid #bdd6cd;border-radius:12px;background:white;color:#123d40';
card.innerHTML='<h2>Mon dossier partagé avec Ankira</h2><p>Transmettez vos données enregistrées dans Mon Ankira, Eau, Alimentation et Plan 72 h pour permettre leur consultation par votre conseiller.</p><p><strong>Le dossier complet comprend aussi vos notes personnelles, les emplacements et coordonnées GPS enregistrés, les contacts, vos historiques et vos messages reçus.</strong> Les documents envoyés au conseiller restent dans leur espace sécurisé. Les mots de passe et les identifiants techniques secrets sont exclus.</p><label style="display:block;margin:12px 0"><input type="checkbox" data-data-consent> J’accepte de partager ce dossier complet avec Ankira.</label><div style="display:flex;flex-wrap:wrap;gap:8px"><button type="button" class="btn" data-data-enable>Activer le partage de mon dossier</button><button type="button" class="btn secondary" data-data-sync>Synchroniser maintenant</button><button type="button" class="btn secondary" data-data-pause>Suspendre le partage</button><button type="button" class="btn secondary" data-data-delete>Supprimer mon dossier partagé</button></div><p data-data-status role="status" aria-live="polite"></p><p data-data-id style="font-size:12px;overflow-wrap:anywhere"></p><p style="font-size:12px">Le partage concerne ce navigateur et cette adresse de site. Seules les saisies enregistrées sont transmises. Sans connexion, elles restent sur l’appareil jusqu’à la prochaine synchronisation. Suspendre ne supprime pas les données déjà reçues.</p>';
const el=s=>card.querySelector('[data-data-'+s+']'),say=s=>el('status').textContent=s;
const host=document.getElementById(application==='mon-ankira'?'foyer':application==='alimentation'?'profile':'settings');
(host||document.querySelector('main')||document.body).append(card);
if(host)new MutationObserver(()=>{if(!host.contains(card))host.append(card);}).observe(host,{childList:true});
function ui(){try{const s=settings();el('consent').checked=s.enabled===true;el('enable').textContent=s.enabled?'Réactiver le partage':'Activer le partage de mon dossier';el('pause').hidden=!s.enabled;const id=read(LEASE);el('id').textContent=id?'Référence de cet appareil : '+id.id:'';el('sync').disabled=!s.enabled;if(!s.enabled)say(s.pendingDelete?'Suppression en attente de confirmation du serveur.':'Partage complet désactivé.');}catch{say('Lecture du partage impossible. Aucune transmission effectuée.');}}
async function hash(p){return [...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(C.canonical(p))))].map(n=>n.toString(16).padStart(2,'0')).join('');}
async function messages(){
 if(!('indexedDB'in window))throw Error('Lecture des messages indisponible.');
 if(indexedDB.databases){const names=await indexedDB.databases();if(!names.some(d=>d.name==='ankira-inbox'))return [];}
 return await new Promise((resolve,reject)=>{
  let absent=false;const req=indexedDB.open('ankira-inbox'),t=setTimeout(()=>reject(Error('Lecture des messages trop longue.')),10000);
  req.onupgradeneeded=()=>{absent=true;req.transaction.abort();};
  req.onerror=()=>{clearTimeout(t);absent?resolve([]):reject(Error('Lecture des messages impossible.'));};
  req.onblocked=()=>{clearTimeout(t);reject(Error('Messages occupés dans un autre onglet.'));};
  req.onsuccess=()=>{const db=req.result;if(!db.objectStoreNames.contains('messages')){db.close();clearTimeout(t);reject(Error('Messages non lisibles.'));return;}const tx=db.transaction('messages','readonly'),r=tx.objectStore('messages').getAll();tx.oncomplete=()=>{clearTimeout(t);db.close();resolve(r.result)};tx.onerror=()=>{clearTimeout(t);db.close();reject(Error('Lecture des messages impossible.'));};};
 });
}
async function collect(){
 const groups=[];const rawProfile=read('ankira-usage-device-v1',{})?.profile||{};
 const profile=C.clean({display_name:String(rawProfile.display_name||'').slice(0,100),email:String(rawProfile.email||'').slice(0,254),postal_code:String(rawProfile.postal_code||read('mon-ankira.profile.v1',{})?.postal||localStorage.getItem('ankira-push-postal')||'').slice(0,5),identity_verified:false});
 for(const [name,keys]of Object.entries(C.keys)){
  const records=Object.create(null);let present=false;
  for(const key of keys){let value;
   if(key==='ankira-usage-profile')value=Object.keys(rawProfile).length?rawProfile:null;
   else if(key==='messages')value=await messages();
   else if(key==='ankira-push-postal')value=localStorage.getItem(key);
   else value=read(key);
   records[key]=value;if(value!==null&&(key!=='messages'||value.length))present=true;
  }
  if(!present&&name!==application&&!Object.hasOwn(read(ACK,{}),name))continue;
  const versions={'mon-ankira':'0.16.0',eau:'3.25.0',alimentation:'3.11',plan72h:'4.8',messages:'1'};
  const source={origin:location.origin,app_version:versions[name]||script.dataset.version||'1'};
  const original={schema:1,application:name,records,source,profile};
  const p=C.clean(original);p.redactedTechnicalFields=C.canonical(original)!==C.canonical(p);
  C.validate(p);groups.push(p);
 }
 return groups;
}
async function request(action,extra={}){
 const id=identity();controller=new AbortController();const timeout=setTimeout(()=>controller.abort(),25000);
 try{const r=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},cache:'no-store',signal:controller.signal,body:JSON.stringify({action,device_id:id.id,device_secret:id.secret,...extra})});let j;try{j=await r.json()}catch{throw Error('Réponse serveur illisible.');}if(!r.ok)throw Error(j.error||'Service de dossier indisponible (HTTP '+r.status+').');return j;}finally{clearTimeout(timeout);controller=null;}
}
async function run(force=false){
 if(running)return;running=true;const epoch=generation;
 try{
  let s=settings();if(!s.enabled&&!s.pendingDelete)return;
  if(!navigator.onLine){say(s.pendingDelete?'Suppression en attente du retour d’Internet.':'Hors connexion : données conservées ici, transmission en attente.');return;}
  if(s.pendingDelete){const j=await request('delete');if(j.confirmed!==true)throw Error('Suppression non confirmée.');if(epoch!==generation)return;s=settings();s.pendingDelete=false;put(s);localStorage.removeItem(ACK);say('Dossier partagé supprimé du serveur. Vos données locales sont conservées.');return;}
  if(s.pendingActivation){const j=await request('activate',{consent:{version:1,accepted_at:s.accepted_at,scope:'complete_saved_records_notes_gps_contacts_messages'}});if(j.confirmed!==true)throw Error('Activation non confirmée.');if(epoch!==generation)return;s=settings();s.pendingActivation=false;put(s);}
  const groups=await collect(),ack=read(ACK,{}),total=groups.length;let sent=0;
  for(const p of groups){
   if(epoch!==generation||!settings().enabled)return;
   const checksum=await hash(p);if(!force&&ack[p.application]?.checksum===checksum)continue;
   say('Synchronisation du dossier : '+p.application+'…');
   const captured_at=new Date().toISOString();const j=await request('sync',{payload:p,checksum,captured_at});
   if(epoch!==generation||!settings().enabled)return;
   if(j.confirmed!==true||j.checksum!==checksum||j.application!==p.application)throw Error('Le serveur n’a pas confirmé le dossier '+p.application+'.');
   ack[p.application]={checksum,received_at:j.received_at};localStorage.setItem(ACK,JSON.stringify(ack));sent++;
  }
  const at=Object.values(ack).map(x=>x.received_at).filter(Boolean).sort().at(-1);
  say(total+' ensemble(s) de données confirmés par Ankira'+(at?' · '+new Date(at).toLocaleString('fr-FR'):'')+'.'+(sent?' Dossier actualisé.':''));
 }catch(e){if(epoch===generation)say('Dossier en attente : '+(e.name==='AbortError'?'délai serveur dépassé':e.message)+' Les données locales sont conservées.');}
 finally{running=false;}
}
async function flush(force=false){if(navigator.locks?.request)return navigator.locks.request('ankira-complete-data-sync',{ifAvailable:true},lock=>lock?run(force):undefined);return run(force);}
function schedule(ms=1400){clearTimeout(timer);timer=setTimeout(()=>void flush(),ms);}
el('enable').onclick=async()=>{if(!el('consent').checked){say('Cochez votre accord pour transmettre ce dossier complet.');return;}try{generation++;controller?.abort();identity();put({enabled:true,pendingActivation:true,pendingDelete:false,accepted_at:new Date().toISOString()});ui();schedule(100);}catch(e){say('Activation impossible : '+e.message);}};
el('sync').onclick=()=>void flush(true);
el('pause').onclick=()=>{try{generation++;controller?.abort();const s=settings();s.enabled=false;s.pendingActivation=false;put(s);ui();}catch(e){say(e.message);}};
el('delete').onclick=()=>{if(!confirm('Supprimer le dossier complet reçu par Ankira pour cet appareil ? Vos données locales et les demandes envoyées au conseiller sont conservées.'))return;try{generation++;controller?.abort();const s=settings();s.enabled=false;s.pendingActivation=false;s.pendingDelete=true;put(s);ui();schedule(100);}catch(e){say(e.message);}};
window.addEventListener('storage',e=>{if(e.key===KEY){generation++;controller?.abort();ui();}if(e.key!==ACK)schedule();});
for(const name of ['online','focus','ankira-eau-saved','ankira-household-changed','ankira-notifications-changed'])window.addEventListener(name,()=>schedule());
document.addEventListener('click',e=>{if(!card.contains(e.target))schedule();});document.addEventListener('change',()=>schedule());
document.addEventListener('visibilitychange',()=>{if(!document.hidden)schedule();});
setInterval(()=>{if(!document.hidden)schedule(100);},30000);
window.AnkiraDataSync={collect,flush,application};ui();schedule(3000);
})();
