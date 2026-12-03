(()=>{
const $=id=>document.getElementById(id), api=window.ANKIRA_PUSH_API;
async function request(action,body={}){
 const key=window.ANKIRA_SUPABASE_ANON;
 if(!key||!key.startsWith('eyJ'))throw Error('Clé publique anon (legacy JWT) non configurée.');
 const r=await fetch(api,{method:'POST',headers:{Authorization:'Bearer '+key,apikey:key,'Content-Type':'application/json'},body:JSON.stringify({action,...body})});
 const j=await r.json();if(!r.ok)throw Error(j.error||j.message||('HTTP '+r.status));return j;
}
const db=()=>new Promise((resolve,reject)=>{const r=indexedDB.open('ankira-inbox',1);r.onupgradeneeded=()=>r.result.createObjectStore('messages',{keyPath:'id'});r.onsuccess=()=>resolve(r.result);r.onerror=reject});
async function op(mode,fn){const d=await db();return new Promise((resolve,reject)=>{const t=d.transaction('messages',mode),r=fn(t.objectStore('messages'));t.oncomplete=()=>{d.close();resolve(r.result)};t.onerror=()=>{d.close();reject(t.error)}})}
async function draw(){const items=(await op('readonly',s=>s.getAll())).sort((a,b)=>b.date-a.date), filter=$('inboxFilter').value;const list=$('inboxList');list.replaceChildren();$('inboxCount').textContent=items.filter(x=>!x.read).length;
for(const x of items.filter(x=>filter==='all'||x.kind===filter)){const card=document.createElement('div');card.className='item';const title=document.createElement('strong');title.textContent=(x.read?'':'● ')+x.title;const p=document.createElement('p');p.textContent=x.message;const small=document.createElement('p');small.className='mini';small.textContent=x.kind+' · '+new Date(x.date).toLocaleString('fr-FR');const b=document.createElement('button');b.className='btn secondary small';b.textContent=x.read?'Supprimer':'Marquer comme lu';b.onclick=async()=>{await op('readwrite',s=>x.read?s.delete(x.id):s.put({...x,read:true}));draw()};card.append(title,p,small,b);list.append(card)}
if(!list.children.length)list.textContent='Aucun message dans cette catégorie.'}
async function add(x){await op('readwrite',s=>s.put(x));await draw()}
const status=t=>$('pushStatus').textContent=t;
for(const id of ['pushAlerts','pushChallenges','pushAdvice']){
 $(id).checked=localStorage.getItem(id)!=='false';
 $(id).onchange=()=>{localStorage.setItem(id,String($(id).checked));status('Préférence locale modifiée. Cliquez sur Activer pour synchroniser avec le serveur.')};
}
$('pushPostal').value=localStorage.getItem('ankira-push-postal')||'';
$('pushPostal').onchange=()=>{localStorage.setItem('ankira-push-postal',$('pushPostal').value);status('Code postal enregistré localement. Réactivez pour synchroniser.')};
$('pushActivate').onclick=async()=>{try{const postal=$('pushPostal').value.trim();if(!/^\d{5}$/.test(postal))throw Error('Saisissez un code postal à 5 chiffres.');localStorage.setItem('ankira-push-postal',postal);if(!api)throw Error('Serveur non configuré : utilisez le test local.');if(!('Notification'in window)||!('serviceWorker'in navigator))throw Error('Notifications non compatibles.');if(await Notification.requestPermission()!=='granted')throw Error('Autorisation refusée.');const reg=await navigator.serviceWorker.ready;const {key}=await request('key');const raw=atob(key.replace(/-/g,'+').replace(/_/g,'/').padEnd(Math.ceil(key.length/4)*4,'='));let sub=await reg.pushManager.getSubscription();if(!sub)sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:Uint8Array.from(raw,c=>c.charCodeAt(0))});const {token}=await request('subscribe',{postal,subscription:sub.toJSON(),token:localStorage.getItem('ankira-push-token'),alerts_enabled:$('pushAlerts').checked,challenges_enabled:$('pushChallenges').checked,advice_enabled:$('pushAdvice').checked});localStorage.setItem('ankira-push-token',token);$('pushToken').textContent=token;status('Notifications activées pour '+postal)}catch(e){status(e.message)}};
$('pushToken').textContent=localStorage.getItem('ankira-push-token')||'Non inscrit';
$('pushOff').onclick=async()=>{try{const token=localStorage.getItem('ankira-push-token');if(api&&token){await request('unsubscribe',{token});}if(navigator.serviceWorker?.controller){const reg=await navigator.serviceWorker.ready;await (await reg.pushManager.getSubscription())?.unsubscribe()}localStorage.removeItem('ankira-push-token');$('pushToken').textContent='Non inscrit';status('Notifications désactivées')}catch(e){status(e.message)}};
$('pushDemo').onclick=()=>add({id:crypto.randomUUID(),title:'TEST — Vent violent',message:'Exercice de démonstration, aucune alerte réelle.',kind:'alerte',date:Date.now()}).then(()=>status('Message de test ajouté à votre boîte.'));
$('inboxFilter').onchange=draw;
$('inboxImport').onchange=async e=>{try{const x=JSON.parse(await e.target.files[0].text());if(!['alerte','defi','conseil'].includes(x.kind)||typeof x.title!=='string'||typeof x.message!=='string')throw Error('Fichier invalide');const cp=$('pushPostal').value;if(x.mode==='postal'&&cp!==x.postal||x.mode==='departement'&&!cp.startsWith(x.postal))throw Error('Code postal hors cible');await add({id:crypto.randomUUID(),title:'TEST — '+x.title,message:x.message,kind:x.kind,date:Date.now()});status('Test importé')}catch(err){status(err.message)}e.target.value=''};
navigator.serviceWorker?.addEventListener('message',draw);window.addEventListener('focus',draw);draw().catch(()=>status('Stockage de messages indisponible'));
})();
