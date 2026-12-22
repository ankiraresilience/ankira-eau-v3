/* Human activity timestamp only. No timer or synchronisation counts as a visit. */
(()=>{'use strict';const application=document.currentScript.dataset.application;let last=0;
function record(){if(document.hidden||(window!==parent&&window.frameElement&&!window.frameElement.getClientRects().length)||Date.now()-last<60000)return;last=Date.now();try{localStorage.setItem('ankira.activity.v1',JSON.stringify({at:new Date().toISOString(),application,source:'visible_user_session'}))}catch{}}
if(document.visibilityState==='visible')record();document.addEventListener('pointerdown',e=>{if(e.isTrusted)record()},true);document.addEventListener('keydown',e=>{if(e.isTrusted)record()},true);document.addEventListener('visibilitychange',()=>{if(!document.hidden)record()});
})();
