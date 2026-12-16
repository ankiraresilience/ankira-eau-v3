/* Automatic discovery; activation stays explicit and waits for saved forms. */
(()=>{'use strict';
const dirty=new Set();
const storageStamp=()=>{try{return JSON.stringify(Object.keys(localStorage).sort().map(k=>[k,localStorage.getItem(k)]))}catch{return null}};
document.addEventListener('input',e=>{if(e.target.form)dirty.add(e.target.form)},true);
document.addEventListener('change',e=>{if(e.target.form)dirty.add(e.target.form)},true);
document.addEventListener('submit',e=>{const f=e.target,before=storageStamp();setTimeout(()=>{if(!f.isConnected||before!==storageStamp())dirty.delete(f)},0)},true);
function hasDrafts(){for(const f of [...dirty]){if(!f.isConnected||f.closest('dialog:not([open])'))dirty.delete(f)}if(dirty.size||window.MonHouseholdDraft?.dirty)return true;for(const frame of document.querySelectorAll('iframe')){try{if(frame.contentWindow?.AnkiraAutoUpdate?.hasDrafts())return true}catch{}}return false}
window.AnkiraAutoUpdate={hasDrafts};
if(window!==window.top||window.MON_ANKIRA_EMBEDDED||!navigator.serviceWorker||!window.isSecureContext)return;
const scope=new URL('./',document.baseURI).href;let reg=null,last=0,busy=false,reloading=false;
const bar=document.createElement('aside');bar.id='ankiraAutomaticUpdate';bar.hidden=true;bar.setAttribute('aria-label','Mise à jour Ankira');bar.innerHTML='<p role="status">Une nouvelle version d’Ankira est disponible.</p><button type="button">Mettre à jour</button>';
const css=document.createElement('style');css.textContent='#ankiraAutomaticUpdate{position:fixed;inset:0 0 auto;z-index:10000;background:#fff;color:#123b69;border-bottom:3px solid #1563bd;box-shadow:0 3px 15px #1234;padding:12px max(16px,env(safe-area-inset-left));display:flex;align-items:center;justify-content:center;gap:16px;flex-wrap:wrap}#ankiraAutomaticUpdate[hidden]{display:none}#ankiraAutomaticUpdate p{margin:0;max-width:650px;font-size:15px}#ankiraAutomaticUpdate button{border:0;border-radius:8px;background:#1563bd;color:white;min-height:44px;padding:10px 18px;font:inherit;cursor:pointer}body:has(#ankiraAutomaticUpdate:not([hidden])){padding-top:110px}';document.head.append(css);document.body.append(bar);
const observed=new WeakSet(),workers=new WeakSet();
function offer(){bar.hidden=!reg?.waiting;return !bar.hidden}
function observe(r){if(!r||r.scope!==scope)return;reg=r;const watch=w=>{if(!w||workers.has(w))return;workers.add(w);w.addEventListener('statechange',()=>{if(w.state==='installed')setTimeout(offer,0)})};if(!observed.has(r)){observed.add(r);r.addEventListener('updatefound',()=>watch(r.installing))}watch(r.installing);offer()}
async function check(force=false){if(!navigator.onLine||busy||!force&&Date.now()-last<5*60*1000)return;busy=true;last=Date.now();try{observe(await navigator.serviceWorker.getRegistration(new URL('index.html',scope).href));if(reg){await reg.update();observe(reg)}}catch{}finally{busy=false}}
bar.querySelector('button').onclick=()=>{if(!reg?.waiting)return;if(hasDrafts()){bar.querySelector('p').textContent='Enregistrez ou fermez vos formulaires en cours, puis touchez « Mettre à jour ». Vos saisies sont conservées à l’écran.';return}reloading=true;bar.querySelector('button').disabled=true;bar.querySelector('p').textContent='Activation de la nouvelle version…';reg.waiting.postMessage({type:'ACTIVATE_UPDATE'});reg.waiting.postMessage({type:'SKIP_WAITING'})};
navigator.serviceWorker.addEventListener('controllerchange',()=>{if(reloading)location.reload()});
// Both the new banner and existing update controls share the draft guard.
document.addEventListener('click',e=>{const b=e.target.closest('#monApplyUpdate,#pwaUpdate');if(b&&hasDrafts()){e.preventDefault();e.stopImmediatePropagation();bar.hidden=false;bar.querySelector('p').textContent='Enregistrez ou fermez vos formulaires avant de mettre à jour.'}},true);
window.addEventListener('online',()=>check(true));window.addEventListener('focus',()=>check());document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')check()});setInterval(()=>{if(document.visibilityState==='visible')check()},5*60*1000);navigator.serviceWorker.ready.then(r=>{observe(r);check(true)});check(true);
window.AnkiraAutoUpdate.check=check;
})();
