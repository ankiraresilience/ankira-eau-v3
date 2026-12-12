(()=>{'use strict';const style=document.createElement('style');style.textContent='#commonHousehold,.pwa-panel,#pwaInstallCard,#pwaCheckUpdate,.topactions>.badge:empty{display:none!important}';document.head.append(style);
 function clean(){document.querySelectorAll('#home button').forEach(b=>{if(/demander un bilan personnali/i.test(b.textContent))b.remove()});document.querySelectorAll('header.top .badge').forEach(n=>{if(/PWA.*V[0-9]/i.test(n.textContent))n.hidden=true});}
 clean();new MutationObserver(clean).observe(document.getElementById('home'),{childList:true,subtree:true});})();
