(()=>{'use strict';
const key='ankira-followup-v1',bridge=window.AnkiraFollowupBridge,$=id=>document.getElementById(id),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const defaults=()=>({enabled:false,pause_pending:false,inventory_checked_at:null,snapshot_at:null,last_opened_at:null,sync_reason:'open',commune:null,commune_name:'',departement:null,rain_tank_declared:false,filters:{},queue:[]});
let meta=defaults();try{meta={...meta,...JSON.parse(localStorage.getItem(key)||'{}')};if(!Array.isArray(meta.queue)||!meta.filters||typeof meta.filters!=='object')throw Error();}catch{meta=defaults();}
let syncing=false,lastSnapshot='',messages=[],retryTimer=null,pendingReason=null,enrolling=false,geoBusy=false,geoPostal='',geoOptions=[];
const root=document.createElement('div');root.className='card';root.id='fu_home';root.style.margin='18px 0';root.innerHTML=`<div class="eyebrow" style="color:var(--teal)">Votre accompagnement</div><h2>Vos conseils Ankira</h2><p id="fu_intro">Votre profil, la version de l’application, vos quantités et votre progression sont transmis à Ankira pour votre accompagnement. Les ouvertures et le mode application permettent de suivre son bon fonctionnement. Vos notes personnelles et les coordonnées GPS des points d’eau ne sont pas transmises.</p><div id="fu_setup"><div class="field"><label for="fu_postal">Code postal du foyer</label><input id="fu_postal" inputmode="numeric" maxlength="5" autocomplete="postal-code" placeholder="Votre code postal"></div><details><summary>Me faire reconnaître par Ankira · facultatif</summary><div class="field"><label for="fu_name">Prénom ou référence</label><input id="fu_name" maxlength="100" autocomplete="given-name"></div><div class="field"><label for="fu_email">E-mail</label><input id="fu_email" type="email" maxlength="254" autocomplete="email"></div></details><div class="actions"><button id="fu_start" class="btn">Activer mon accompagnement</button></div><p class="mini">Ce bouton active le partage décrit ci-dessus et demande l’autorisation de recevoir vos notifications. Vous pouvez arrêter le suivi dans les réglages ci-dessous.</p></div><p id="fu_status" role="status" aria-live="polite"></p><div id="fu_region" hidden><label for="fu_commune">Quelle est votre commune ?</label><select id="fu_commune"><option value="">Choisir ma commune…</option></select><p class="mini">Ce choix n’est demandé qu’une fois lorsque votre code postal correspond à plusieurs communes.</p></div><div id="fu_messages"></div><details id="fu_settings"><summary>Réglages de mon accompagnement</summary><button class="btn secondary small" id="fu_stop">Arrêter mon suivi personnalisé</button><p class="mini">L’arrêt retire les données de ciblage à la prochaine connexion. L’historique des messages reste conservé.</p></details>`;
const advisor=$('advisor');advisor.append(root);const equipment=document.createElement('article');equipment.className='card';equipment.innerHTML='<h2>Vérification de mes filtres</h2><p>Confirmez les vérifications selon les consignes du fabricant.</p><div id="fu_filters"></div>';$('filters').append(equipment);
const status=t=>$('fu_status').textContent=t;
function persist(){try{localStorage.setItem(key,JSON.stringify(meta));return true;}catch{status('Suivi non sauvegardé sur cet appareil. Vérifiez l’espace disponible.');return false;}}
function token(){return localStorage.getItem('ankira-push-token');}
function postal(){return localStorage.getItem('ankira-push-postal')||$('pushPostal')?.value||localStorage.getItem('ankira-usage-device-v1')&&usagePostal()||'';}
function usagePostal(){try{return JSON.parse(localStorage.getItem('ankira-usage-device-v1')).profile?.postal_code||'';}catch{return '';}}
function updateUI(){$('fu_intro').hidden=meta.enabled;$('fu_setup').hidden=meta.enabled;$('fu_settings').hidden=!meta.enabled;$('fu_start').disabled=enrolling;}
$('fu_postal').value=postal();
try{const profile=JSON.parse(localStorage.getItem('ankira-usage-device-v1')||'{}').profile||{};$('fu_name').value=profile.display_name||'';$('fu_email').value=profile.email||'';}catch{}

async function api(action,body={},keepalive=false){
 const id=token();if(!id)throw Error('L’inscription aux notifications reste à activer.');
 const controller=new AbortController(),timer=keepalive?null:setTimeout(()=>controller.abort(),18000);
 try{const r=await fetch(window.ANKIRA_PUSH_API,{method:'POST',keepalive,signal:keepalive?undefined:controller.signal,headers:{Authorization:'Bearer '+window.ANKIRA_SUPABASE_ANON,apikey:window.ANKIRA_SUPABASE_ANON,'Content-Type':'application/json'},body:JSON.stringify({action,token:id,...body})});const j=await r.json();if(!r.ok)throw Error(j.error||'Service indisponible.');return j;}finally{if(timer)clearTimeout(timer);}
}
function registerFilters(){let changed=false;for(const f of bridge.filters())if(!meta.filters[f.id]){meta.filters[f.id]={declared_at:new Date().toISOString()};changed=true;}if(changed)persist();}
function drawFilters(){registerFilters();$('fu_filters').innerHTML=bridge.filters().map(f=>`<div class="item"><strong>${esc(f.name)}</strong><div class="actions"><button class="btn secondary small" data-fu-filter="${esc(f.id)}">J’ai vérifié ce filtre selon sa notice</button></div></div>`).join('');}
function normalize(s){return String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');}
function drawRegion(){const pick=$('fu_commune');pick.replaceChildren(new Option('Choisir ma commune…',''));for(const c of geoOptions){const o=new Option(c.nom,c.code);o.dataset.department=c.codeDepartement;pick.append(o);}if(meta.commune)pick.value=meta.commune;$('fu_region').hidden=!!meta.commune||!geoOptions.length;}
function chooseCommune(c){meta.commune=c.code;meta.commune_name=c.nom;meta.departement=c.codeDepartement;persist();drawRegion();queueSync('change');}
async function resolveRegion(){
 if(!meta.enabled||!navigator.onLine||geoBusy)return;
 const cp=postal();if(!/^\d{5}$/.test(cp)||geoPostal===cp)return;
 if(meta.commune&&!meta.postal_at_commune){meta.postal_at_commune=cp;persist();}
 if(meta.commune&&meta.postal_at_commune===cp)return;
 geoBusy=true;try{
  const r=await fetch('https://geo.api.gouv.fr/communes?codePostal='+cp+'&fields=nom,code,codeDepartement',{signal:AbortSignal.timeout(15000)});if(!r.ok)throw Error('Commune indisponible');const list=await r.json();if(!Array.isArray(list))throw Error();
  geoPostal=cp;geoOptions=list;
  // A postal-code change invalidates a former commune; never keep targeting the old location.
  if(meta.postal_at_commune&&meta.postal_at_commune!==cp){meta.commune=null;meta.commune_name='';meta.departement=null;persist();queueSync('change');}
  meta.postal_at_commune=cp;
  const exact=list.filter(c=>normalize(c.nom)===normalize(bridge.location().city));
  if(list.length===1)chooseCommune(list[0]);else if(exact.length===1)chooseCommune(exact[0]);else{drawRegion();persist();}
 }catch{status('Suivi actif. La commune sera recherchée automatiquement à la prochaine connexion.');}finally{geoBusy=false;}
}
function drawMessages(){
 const states={done:'Action enregistrée',deferred:'Reporté',not_applicable:'Non concerné',sent:'Conseil reçu',pending:'Conseil reçu'};
 const target=location.hash.match(/^#ankira-action=([a-f0-9-]{36})$/i)?.[1];
 const ordered=[...messages].sort((a,b)=>a.id===target?-1:b.id===target?1:(['done','not_applicable'].includes(a.status)?1:0)-(['done','not_applicable'].includes(b.status)?1:0));
 $('fu_messages').innerHTML=ordered.slice(0,3).map(m=>`<article class="item" id="fu_action_${esc(m.id)}"><strong>${esc(m.title)}</strong><p>${esc(m.message)}</p><small>${esc(states[m.status]||m.status)}</small>${['done','not_applicable'].includes(m.status)?'':`<details><summary>Répondre à ce conseil · facultatif</summary><div class="actions"><button class="btn small" data-fu-id="${esc(m.id)}" data-fu-status="done">Fait</button><button class="btn secondary small" data-fu-id="${esc(m.id)}" data-fu-status="deferred">Dans 7 jours</button><button class="btn secondary small" data-fu-id="${esc(m.id)}" data-fu-status="not_applicable">Non concerné</button></div></details>`}</article>`).join('');
 try{localStorage.setItem('ankira-followup-inbox',JSON.stringify(messages));window.dispatchEvent(new Event('ankira-notifications-changed'));}catch{}
 revealAction();
}
let pendingAdvice=location.hash.match(/^#ankira-action=([a-f0-9-]{36})$/i)?.[1]||null,openingAdvice=false;
function revealAction(){
 if(!pendingAdvice)return;const id=pendingAdvice,m=messages.find(m=>m.id===id);if(!m||!$('fu_action_'+id))return;
 pendingAdvice=null;openingAdvice=true;try{if(location.hash==='#ankira-action='+id)history.replaceState(null,'',location.pathname+location.search);if(typeof go==='function')go('advisor');$('fu_action_'+id).scrollIntoView({block:'center'});}finally{openingAdvice=false}
}
window.addEventListener('ankira-eau-page',event=>{if(pendingAdvice&&!openingAdvice&&event.detail!=='advisor'){pendingAdvice=null;if(location.hash.startsWith('#ankira-action='))history.replaceState(null,'',location.pathname+location.search)}});
function capture(reason){const now=new Date().toISOString();meta.snapshot_at=now;meta.sync_reason=reason;if(reason==='open')meta.last_opened_at=now;registerFilters();persist();return bridge.snapshot(meta);}
async function sync(reason='resume'){
 if(syncing){pendingReason=reason;return;}
 if(!meta.enabled){if(meta.pause_pending&&navigator.onLine){try{await api('v_pause');meta.pause_pending=false;persist();status('Suivi désactivé et données de ciblage retirées.');}catch{status('Arrêt du suivi en attente de connexion.');}}return;}
 const snapshot=capture(reason);
 if(!navigator.onLine){status('Vos données restent sur cet appareil et seront transmises automatiquement au retour du réseau.');return;}
 syncing=true;try{
  await api('v_sync',{module:'eau',data:snapshot});lastSnapshot=JSON.stringify(snapshot);
  while(meta.queue.length){const response=meta.queue[0];await api('v_response',response);meta.queue.shift();persist();}
  const r=await api('v_inbox');messages=r.items;drawMessages();status('Accompagnement actif.');
 }catch(e){status('Transmission en attente : '+(e.name==='AbortError'?'connexion trop lente':e.message));}finally{syncing=false;if(pendingReason){const next=pendingReason;pendingReason=null;queueSync(next);}}
}
function queueSync(reason='change'){clearTimeout(retryTimer);retryTimer=setTimeout(()=>sync(reason),700);}
async function activated(){if(!enrolling)return;meta.enabled=true;meta.pause_pending=false;persist();window.dispatchEvent(new Event('ankira-followup-enabled'));enrolling=false;updateUI();await sync('activate');resolveRegion();}
$('fu_start').onclick=()=>{
 const cp=$('fu_postal').value.trim();if(!$('fu_email').reportValidity())return;if(!/^\d{5}$/.test(cp)){status('Renseignez votre code postal une seule fois pour activer votre accompagnement.');$('fu_postal').focus();return;}
 if(!navigator.onLine){status('Une connexion est nécessaire uniquement pour la première activation.');return;}
 window.AnkiraTelemetry?.setProfile({display_name:$('fu_name').value,email:$('fu_email').value,postal_code:cp});
 enrolling=true;updateUI();$('pushPostal').value=cp;
 if(token()&&localStorage.getItem('ankira-push-postal')===cp&&window.Notification?.permission==='granted'){activated();return;}
 // This click reaches Notification.requestPermission synchronously, preserving the user's gesture.
 status('Autorisez les notifications dans la fenêtre du téléphone.');$('pushActivate').click();
 setTimeout(()=>{if(enrolling){enrolling=false;updateUI();status('Activation non confirmée. Si les notifications sont bloquées, autorisez-les dans les réglages du navigateur puis réessayez.');}},65000);
};
window.addEventListener('ankira-push-error',e=>{if(enrolling){enrolling=false;updateUI();status('Activation non confirmée : '+e.detail);}});
window.addEventListener('ankira-push-activated',()=>{if(enrolling)activated();else if(meta.enabled){resolveRegion();queueSync('resume');}});
function stop(){meta.enabled=false;meta.pause_pending=true;persist();window.dispatchEvent(new Event('ankira-followup-disabled'));lastSnapshot='';updateUI();sync();}
$('fu_stop').onclick=stop;window.addEventListener('ankira-stop-followup',stop);
$('fu_commune').onchange=()=>{const c=geoOptions.find(x=>x.code===$('fu_commune').value);if(c)chooseCommune(c);};
$('fu_filters').onclick=e=>{const b=e.target.closest('[data-fu-filter]');if(!b)return;if(!confirm('Confirmez-vous avoir vérifié ce filtre selon les consignes de son fabricant ?'))return;bridge.filterChecked(b.dataset.fuFilter);drawFilters();queueSync();};
$('fu_messages').onclick=e=>{
 const b=e.target.closest('[data-fu-id]');if(!b)return;const m=messages.find(x=>x.id===b.dataset.fuId);if(!m)return;
 if(b.dataset.fuStatus==='done'&&!confirm('Confirmez-vous avoir réalisé cette action ?'))return;
 if(b.dataset.fuStatus==='done'&&m.rule_key==='filter_check'&&m.evidence.filter_id)bridge.filterChecked(m.evidence.filter_id);
 const response={id:m.id,status:b.dataset.fuStatus};meta.queue=meta.queue.filter(x=>x.id!==m.id);meta.queue.push(response);persist();m.status=response.status;drawMessages();sync('change');
};
window.addEventListener('ankira-eau-saved',()=>{drawFilters();queueSync();});
window.addEventListener('online',()=>{geoPostal='';sync('online');resolveRegion();});
window.addEventListener('pageshow',e=>{if(e.persisted)sync('open');});
document.addEventListener('visibilitychange',()=>{
 if(document.visibilityState==='visible'){sync('resume');resolveRegion();return;}
 // Best effort only: mobile OSes may kill the app without a final event.
 if(meta.enabled&&!syncing&&navigator.onLine&&token())api('v_sync',{module:'eau',data:capture('visibility_hidden')},true).catch(()=>{});
});
window.addEventListener('hashchange',()=>{pendingAdvice=location.hash.match(/^#ankira-action=([a-f0-9-]{36})$/i)?.[1]||null;revealAction()});
navigator.serviceWorker?.addEventListener('message',e=>{if(e.data?.type==='ankira-action'&&typeof e.data.id==='string'){location.hash='ankira-action='+e.data.id;sync('resume');}});
try{messages=JSON.parse(localStorage.getItem('ankira-followup-inbox')||'[]');if(!Array.isArray(messages))messages=[];}catch{}
window.AnkiraFollowupSettings={markRainMigration(){meta.rain_declaration_migrated=true;meta.rain_tank_declared=false;persist()}};updateUI();drawFilters();drawMessages();
if(meta.enabled||meta.pause_pending){sync('open');resolveRegion();}else status('Une seule activation, puis votre accompagnement se met à jour automatiquement.');
})();
