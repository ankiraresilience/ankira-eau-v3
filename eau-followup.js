(()=>{'use strict';
const key='ankira-followup-v1',bridge=window.AnkiraFollowupBridge,$=id=>document.getElementById(id),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const defaults=()=>({enabled:false,pause_pending:false,inventory_checked_at:null,commune:null,commune_name:'',departement:null,rain_tank_declared:false,filters:{},queue:[]});
let meta=defaults();try{meta={...meta,...JSON.parse(localStorage.getItem(key)||'{}')};if(!Array.isArray(meta.queue)||!meta.filters||typeof meta.filters!=='object')throw Error();}catch{meta=defaults();}
let syncing=false,lastSnapshot='',messages=[],retryTimer=null;
const root=document.createElement('div');root.className='card';root.style.marginBottom='18px';root.innerHTML=`<h2>Mon accompagnement Ankira</h2><p>Pour recevoir des conseils adaptés, partagez vos quantités d’eau, votre objectif, vos équipements et leurs échéances avec les administrateurs Ankira. Les notes personnelles, contacts et coordonnées GPS des points d’eau ne sont pas transmis.</p><label class="check"><input id="fu_enabled" type="checkbox"><span>Activer le partage pour mon suivi personnalisé</span></label><p class="mini">Les notifications doivent être activées. Désactiver ce partage retire les données de ciblage à la prochaine connexion. L’historique des messages reste conservé.</p><div class="actions"><button id="fu_verify" class="btn">J’ai vérifié mes réserves</button><button id="fu_sync" class="btn secondary">Synchroniser mon suivi</button></div><p id="fu_status" role="status" aria-live="polite"></p><div class="field"><label for="fu_commune">Ma commune pour les informations locales</label><div class="actions"><button class="btn secondary" id="fu_search">Chercher avec mon code postal</button></div><select id="fu_commune"><option value="">Choisir une commune…</option></select></div><p class="mini">Le code postal peut correspondre à plusieurs communes. Choisissez la vôtre ; aucune localisation GPS n’est transmise.</p><label class="check"><input type="checkbox" id="fu_tank"><span>Je possède un récupérateur d’eau de pluie</span></label><h3>Mes filtres à vérifier</h3><div id="fu_filters"></div><h3>Mes actions et réponses</h3><p class="mini">Les propositions apparaissent ici après l’envoi validé par Ankira. « Fait » confirme l’action ; cela ne confirme pas automatiquement le volume de vos réserves.</p><div id="fu_messages"></div>`;
$('alerts').querySelector('.pagehead').after(root);
const status=t=>$('fu_status').textContent=t;
function persist(){try{localStorage.setItem(key,JSON.stringify(meta));return true;}catch{status('Impossible de conserver le suivi sur cet appareil. Exportez vos données.');return false;}}
function registerFilters(){let changed=false;for(const f of bridge.filters())if(!meta.filters[f.id]){meta.filters[f.id]={declared_at:new Date().toISOString()};changed=true;}if(changed)persist();}
function drawFilters(){registerFilters();$('fu_filters').innerHTML=bridge.filters().map(f=>`<div class="item"><strong>${esc(f.name)}</strong><div class="actions"><button class="btn secondary small" data-fu-filter="${esc(f.id)}">J’ai vérifié ce filtre selon sa notice</button></div></div>`).join('')||'<p class="mini">Aucun filtre déclaré.</p>';}
function initCommune(){if(meta.commune){const o=document.createElement('option');o.value=meta.commune;o.textContent=meta.commune_name+' ('+meta.commune+')';o.dataset.departement=meta.departement;$('fu_commune').append(o);$('fu_commune').value=meta.commune;}}
$('fu_enabled').checked=meta.enabled;$('fu_tank').checked=meta.rain_tank_declared;initCommune();drawFilters();
async function api(action,body={}){
 const token=localStorage.getItem('ankira-push-token');if(!token)throw Error('Activez d’abord vos notifications.');
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),18000);try{const r=await fetch(window.ANKIRA_PUSH_API,{method:'POST',headers:{Authorization:'Bearer '+window.ANKIRA_SUPABASE_ANON,apikey:window.ANKIRA_SUPABASE_ANON,'Content-Type':'application/json'},body:JSON.stringify({action,token,...body}),signal:controller.signal});const j=await r.json();if(!r.ok)throw Error(j.error||'Service indisponible.');return j;}finally{clearTimeout(timer);}
}
function drawMessages(){
 const texts={done:'Fait',deferred:'Reporté de 7 jours',not_applicable:'Non concerné',sent:'À faire',pending:'À faire'};
 $('fu_messages').innerHTML=messages.map(m=>`<div class="item"><strong>${esc(m.title)}</strong><p>${esc(m.message)}</p><p class="mini">${esc(texts[m.status]||m.status)}</p>${['done','not_applicable'].includes(m.status)?'':`<div class="actions"><button class="btn small" data-fu-id="${esc(m.id)}" data-fu-status="done">Fait</button><button class="btn secondary small" data-fu-id="${esc(m.id)}" data-fu-status="deferred">Dans 7 jours</button><button class="btn secondary small" data-fu-id="${esc(m.id)}" data-fu-status="not_applicable">Non concerné</button></div>`}</div>`).join('')||'<p class="mini">Aucune action reçue pour le moment.</p>';
}
async function sync(force=false){
 if(syncing)return;if(!meta.enabled){if(meta.pause_pending&&navigator.onLine){try{await api('v_pause');meta.pause_pending=false;persist();status('Suivi désactivé et données de ciblage retirées.');}catch{status('Désactivation en attente de connexion au serveur.');}}return;}if(!navigator.onLine){status('Hors connexion : vos modifications et réponses restent sur cet appareil jusqu’à la reconnexion.');return;}
 syncing=true;try{
  registerFilters();const snapshot=JSON.stringify(bridge.snapshot(meta));
  if(force||snapshot!==lastSnapshot){await api('v_sync',{module:'eau',data:JSON.parse(snapshot)});lastSnapshot=snapshot;}
  while(meta.queue.length){const response=meta.queue[0];await api('v_response',response);meta.queue.shift();persist();}
  const r=await api('v_inbox');messages=r.items;drawMessages();status('Suivi synchronisé. Réserves confirmées : '+(meta.inventory_checked_at?new Date(meta.inventory_checked_at).toLocaleDateString('fr-FR'):'à vérifier')+'.');
 }catch(e){status('Synchronisation en attente : '+(e.name==='AbortError'?'connexion trop lente':e.message));}finally{syncing=false;}
}
function queueSync(){clearTimeout(retryTimer);retryTimer=setTimeout(()=>sync(),1200);}
$('fu_enabled').onchange=()=>{meta.enabled=$('fu_enabled').checked;meta.pause_pending=!meta.enabled;persist();if(meta.enabled)sync(true);else{lastSnapshot='';status('Désactivation du suivi en cours…');sync();}};
$('fu_verify').onclick=()=>{meta.inventory_checked_at=new Date().toISOString();persist();status('Vérification des réserves enregistrée sur cet appareil.');sync(true);};
$('fu_tank').onchange=()=>{meta.rain_tank_declared=$('fu_tank').checked;persist();queueSync();};
$('fu_sync').onclick=()=>{if(!meta.enabled){status('Activez le partage pour synchroniser votre suivi.');return;}sync(true);};
$('fu_search').onclick=async()=>{
 const postal=$('pushPostal').value.trim();if(!/^\d{5}$/.test(postal)){status('Renseignez votre code postal dans les notifications.');return;}
 const button=$('fu_search');button.disabled=true;try{const r=await fetch('https://geo.api.gouv.fr/communes?codePostal='+postal+'&fields=nom,code,codeDepartement',{signal:AbortSignal.timeout(15000)});if(!r.ok)throw Error();const list=await r.json();$('fu_commune').replaceChildren(new Option('Choisir ma commune…',''));for(const c of list){const o=new Option(c.nom+' ('+c.code+')',c.code);o.dataset.departement=c.codeDepartement;$('fu_commune').append(o);}status(list.length?'Choisissez votre commune dans la liste.':'Aucune commune trouvée.');}catch{status('Recherche indisponible. Votre commune précédente est conservée.');}finally{button.disabled=false;}
};
$('fu_commune').onchange=()=>{const o=$('fu_commune').selectedOptions[0];meta.commune=o.value||null;meta.commune_name=o.value?o.textContent.replace(/ \([^)]*\)$/,''):'';meta.departement=o.dataset.departement||null;persist();queueSync();};
$('fu_filters').onclick=e=>{const b=e.target.closest('[data-fu-filter]');if(!b)return;if(!confirm('Confirmez-vous avoir vérifié ce filtre selon les consignes de son fabricant ?'))return;bridge.filterChecked(b.dataset.fuFilter);drawFilters();status('Vérification enregistrée et échéance recalculée selon votre intervalle.');queueSync();};
$('fu_messages').onclick=e=>{
 const b=e.target.closest('[data-fu-id]');if(!b)return;const m=messages.find(x=>x.id===b.dataset.fuId);if(!m)return;
 if(b.dataset.fuStatus==='done'&&!confirm('Confirmez-vous avoir réalisé cette action ?'))return;
 if(b.dataset.fuStatus==='done'&&m.rule_key==='filter_check'&&m.evidence.filter_id)bridge.filterChecked(m.evidence.filter_id);
 const response={id:m.id,status:b.dataset.fuStatus};meta.queue=meta.queue.filter(x=>x.id!==m.id);meta.queue.push(response);persist();m.status=response.status;drawMessages();sync(true);
};
window.addEventListener('ankira-eau-saved',()=>{drawFilters();queueSync();});
window.addEventListener('online',()=>sync(true));window.addEventListener('focus',()=>sync());
// Responses are kept locally for offline use; refresh only in the foreground.
try{messages=JSON.parse(localStorage.getItem('ankira-followup-inbox')||'[]');}catch{}drawMessages();
// Persist a small local copy, never the administrator credential.
const listObserver=new MutationObserver(()=>{try{localStorage.setItem('ankira-followup-inbox',JSON.stringify(messages));}catch{}});listObserver.observe($('fu_messages'),{childList:true});
if(meta.enabled||meta.pause_pending)sync(true);else status('Suivi personnalisé désactivé. Vos données restent locales tant que vous ne l’activez pas.');
})();
