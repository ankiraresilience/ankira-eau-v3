(()=>{
const $=id=>document.getElementById(id), api=window.ANKIRA_PUSH_API;
async function request(action,body={}){
 const key=window.ANKIRA_SUPABASE_ANON;
 if(!key||!key.startsWith('eyJ'))throw Error('Clé publique anon (legacy JWT) non configurée.');
 const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),15000);try{const r=await fetch(api,{method:'POST',signal:controller.signal,headers:{Authorization:'Bearer '+key,apikey:key,'Content-Type':'application/json'},body:JSON.stringify({action,...body})});
 const j=await r.json();if(!r.ok)throw Error(j.error||j.message||('HTTP '+r.status));return j;}catch(e){if(e.name==='AbortError')throw Error('Le serveur ANKIRA ne répond pas. Réessayez.');throw e;}finally{clearTimeout(timer)}
}
const db=()=>new Promise((resolve,reject)=>{const r=indexedDB.open('ankira-inbox',1);r.onupgradeneeded=()=>r.result.createObjectStore('messages',{keyPath:'id'});r.onsuccess=()=>resolve(r.result);r.onerror=reject});
async function op(mode,fn){const d=await db();return new Promise((resolve,reject)=>{const t=d.transaction('messages',mode),r=fn(t.objectStore('messages'));t.oncomplete=()=>{d.close();resolve(r.result)};t.onerror=()=>{d.close();reject(t.error)}})}
async function draw(){const items=(await op('readonly',s=>s.getAll())).sort((a,b)=>b.date-a.date), filter=$('inboxFilter').value;const list=$('inboxList');list.replaceChildren();$('inboxCount').textContent=items.filter(x=>!x.read).length;
for(const x of items.filter(x=>filter==='all'||x.kind===filter)){const card=document.createElement('div');card.className='item';const title=document.createElement('strong');title.textContent=(x.read?'':'● ')+x.title;const p=document.createElement('p');p.textContent=x.message;const small=document.createElement('p');small.className='mini';small.textContent=x.kind+' · '+new Date(x.date).toLocaleString('fr-FR');const b=document.createElement('button');b.className='btn secondary small';b.textContent=x.read?'Supprimer':'Marquer comme lu';b.onclick=async()=>{if(!x.read)window.AnkiraTelemetry?.track('notification_opened','inbox',{notification_id:x.id,source:'inbox'});await op('readwrite',s=>x.read?s.delete(x.id):s.put({...x,read:true}));draw()};card.append(title,p,small,b);if(x.kind==='defi'){let progress={};try{progress=JSON.parse(localStorage.getItem('ankira-challenge-progress')||'{}')}catch{}const stage=progress[x.id]||'new',start=document.createElement('button'),done=document.createElement('button');start.className='btn secondary small';done.className='btn small';start.textContent=stage==='new'?'Commencer le défi':stage==='started'?'Défi commencé':'Reprendre le défi';done.textContent=stage==='completed'?'✓ Défi déclaré réalisé':'Marquer comme réalisé';start.disabled=stage==='started';done.disabled=stage==='completed';const change=next=>{progress[x.id]=next;localStorage.setItem('ankira-challenge-progress',JSON.stringify(progress));window.AnkiraTelemetry?.challenge(x.id,next);draw()};start.onclick=()=>change('started');done.onclick=()=>change('completed');card.append(start,done)}list.append(card)}
if(!list.children.length)list.textContent='Aucun message dans cette catégorie.'}
async function add(x){await op('readwrite',s=>s.put(x));await draw()}
const status=(t,kind='info')=>{ $('pushStatus').textContent=t; $('pushStatus').dataset.state=kind; };
const timeout=(promise,ms,label)=>new Promise((resolve,reject)=>{
 const timer=setTimeout(()=>reject(Error(label)),ms);
 Promise.resolve(promise).then(v=>{clearTimeout(timer);resolve(v)},e=>{clearTimeout(timer);reject(e)});
});
$('pushPostal').value=localStorage.getItem('ankira-push-postal')||'';
$('pushPostal').onchange=()=>{localStorage.setItem('ankira-push-postal',$('pushPostal').value);status('Code postal modifié. Cliquez sur Activer ou Actualiser.')};
let busy=false;
function buttons(on){busy=on;const active=!!localStorage.getItem('ankira-push-token');$('pushActivate').disabled=on;$('pushOff').disabled=on;$('pushOff').hidden=!active;$('pushActivate').textContent=on?'Patientez…':active?'Actualiser mon inscription':'Activer mes notifications'}
async function registration(){
 if(!window.isSecureContext||!('serviceWorker' in navigator)||!('PushManager' in window)||!('Notification' in window))throw Error('Notifications indisponibles dans ce navigateur. Ouvrez ANKIRA depuis Chrome en HTTPS.');
 await timeout(navigator.serviceWorker.register('./sw.js'),10000,'Impossible de préparer le mode hors ligne. Vérifiez votre connexion.');
 return await timeout(navigator.serviceWorker.ready,12000,'Le mode hors ligne ne démarre pas. Fermez puis rouvrez ANKIRA et réessayez.');
}
function help(show){$('pushHelp').hidden=!show}
async function activate(){
 if(busy)return;
 buttons(true);help(false);
 try{
 const postal=$('pushPostal').value.trim();
 if(!/^\d{5}$/.test(postal))throw Error('Renseignez votre code postal à 5 chiffres.');

 if(!navigator.onLine)throw Error('Connexion Internet nécessaire pour activer les notifications.');
 if(!('Notification' in window)||!('PushManager' in window)||!window.isSecureContext)throw Error('Ce navigateur ne permet pas les notifications Web Push. Ouvrez ANKIRA dans Chrome.');
 if(Notification.permission==='denied'){help(true);throw Error('Les notifications sont bloquées par votre navigateur. Consultez l’aide ci-dessous.')}
 status('Étape 1/3 — Autorisation des notifications…');
 // Invoke permission directly from the user click, before any network await.
 const permission=Notification.permission==='granted'?'granted':await timeout(Notification.requestPermission(),30000,'Autorisation non confirmée. Réessayez.');
 if(permission!=='granted'){help(permission==='denied');throw Error('Autorisation non accordée. Aucun abonnement enregistré.')}
 status('Étape 2/3 — Préparation du téléphone…');
 const reg=await registration();
 const {key}=await request('key');
 if(typeof key!=='string'||key.length!==87)throw Error('Clé publique de notification invalide.');
 const raw=atob(key.replace(/-/g,'+').replace(/_/g,'/').padEnd(Math.ceil(key.length/4)*4,'='));
 let sub=await timeout(reg.pushManager.getSubscription(),10000,'Lecture de l’abonnement trop longue.');
 if(!sub)sub=await timeout(reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:Uint8Array.from(raw,c=>c.charCodeAt(0))}),20000,'Inscription au service de notifications trop longue. Réessayez.');
 status('Étape 3/3 — Enregistrement auprès d’ANKIRA…');
 const {token}=await request('subscribe',{postal,subscription:sub.toJSON(),token:localStorage.getItem('ankira-push-token'),alerts_enabled:true,challenges_enabled:true,advice_enabled:true});
 if(typeof token!=='string'||!token)throw Error('Le serveur n’a pas confirmé votre inscription.');
 localStorage.setItem('ankira-push-postal',postal);localStorage.setItem('ankira-push-token',token);window.dispatchEvent(new Event('ankira-push-activated'));window.dispatchEvent(new Event('ankira-push-activated'));window.dispatchEvent(new Event('ankira-push-activated'));window.dispatchEvent(new Event('ankira-push-activated'));
 $('pushToken').textContent=token;window.AnkiraTelemetry?.stateChanged();window.AnkiraTelemetry?.flush();status('✓ Notifications activées pour '+postal+'. Votre inscription est confirmée.','success');
 }catch(e){status('Activation non confirmée : '+e.message,'error');window.dispatchEvent(new CustomEvent('ankira-push-error',{detail:e.message}));}finally{buttons(false)}
}
$('pushActivate').onclick=activate;
$('pushToken').textContent=localStorage.getItem('ankira-push-token')||'Non inscrit';buttons(false);
if('Notification' in window){
 if(Notification.permission==='denied'){help(true);status('Notifications bloquées. Consultez l’aide ci-dessous.','error')}
 else if(localStorage.getItem('ankira-push-token')&&Notification.permission==='granted')status('Inscription précédemment confirmée. Vous pouvez actualiser vos préférences.');
 else status('Renseignez votre code postal puis activez vos notifications.');
}
$('pushOff').onclick=async()=>{if(busy)return;buttons(true);try{
 const token=localStorage.getItem('ankira-push-token');
 if(token)await request('unsubscribe',{token});
 if('serviceWorker' in navigator){const reg=await navigator.serviceWorker.getRegistration();if(reg){const sub=await reg.pushManager.getSubscription();if(sub)await timeout(sub.unsubscribe(),10000,'Désinscription locale non confirmée.');}}
 localStorage.removeItem('ankira-push-token');window.AnkiraTelemetry?.stateChanged();window.AnkiraTelemetry?.flush();$('pushToken').textContent='Non inscrit';status('Notifications désactivées.','success');
}catch(e){status('Désactivation non confirmée : '+e.message,'error')}finally{buttons(false)}};
$('pushDemo').onclick=()=>add({id:crypto.randomUUID(),title:'TEST — Vent violent',message:'Exercice de démonstration, aucune alerte réelle.',kind:'alerte',date:Date.now()}).then(()=>status('Message de test ajouté à votre boîte.'));
$('inboxFilter').onchange=draw;
$('inboxImport').onchange=async e=>{try{const x=JSON.parse(await e.target.files[0].text());if(!['alerte','defi','conseil'].includes(x.kind)||typeof x.title!=='string'||typeof x.message!=='string')throw Error('Fichier invalide');const cp=$('pushPostal').value;if(x.mode==='postal'&&cp!==x.postal||x.mode==='departement'&&!cp.startsWith(x.postal))throw Error('Code postal hors cible');await add({id:crypto.randomUUID(),title:'TEST — '+x.title,message:x.message,kind:x.kind,date:Date.now()});status('Test importé')}catch(err){status(err.message)}e.target.value=''};
navigator.serviceWorker?.addEventListener('message',draw);window.addEventListener('focus',draw);draw().catch(()=>status('Stockage de messages indisponible'));
})();
