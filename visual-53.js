/* ANKIRA 0.53 · navigation and appearance only. No stock or account writes. */
(()=>{'use strict';
 const app=document.documentElement.dataset.ankiraApp;
 if(!['eau','alimentation','plan72h'].includes(app)||!window.AnkiraArchitecture||new URLSearchParams(location.search).get('surface')==='actions')return;
 document.body.classList.add('ak-visual53');
 const definitions=app==='plan72h'?[['home','Mon axe','compass'],['evac72','Évacuation et sacs','bag'],['essential-actions','Mes actions','check']]:[['home','Tableau de bord','home'],['stock',app==='eau'?'Mes réserves':'Mon inventaire',app==='eau'?'drop':'box'],['essential-actions','Mes actions','check']];
 const paths={home:'M3 10l9-7 9 7v11h-6v-7H9v7H3z',drop:'M12 2C9 7 5 11 5 15a7 7 0 0 0 14 0c0-4-4-8-7-13z',box:'M3 6l9-4 9 4v12l-9 4-9-4zM3 6l9 4 9-4M12 10v12',compass:'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM16 8l-2.5 5.5L8 16l2.5-5.5z',bag:'M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M6 6h12a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V9a3 3 0 0 1 3-3zM3 15h18M9 15v3h6v-3',check:'M9 6h11M9 12h11M9 18h11M3 5l1.5 1.5L7 3M3 11l1.5 1.5L7 9M3 17l1.5 1.5L7 15',moon:'M20 15A8 8 0 0 1 9 4a8.5 8.5 0 1 0 11 11z'};
 const icon=key=>{const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');const p=document.createElementNS(svg.namespaceURI,'path');p.setAttribute('d',paths[key]);svg.append(p);return svg};
 const bar=document.querySelector('.mobilebar');
 if(bar){
   bar.classList.add('ak-nav53');bar.setAttribute('aria-label','Navigation essentielle');
   const frag=document.createDocumentFragment();
   for(const [id,label,key] of definitions){const b=document.createElement('button');b.type='button';b.dataset.architectureRoute=id;const span=document.createElement('span');span.textContent=label;b.append(icon(key),span);if(document.querySelector('.page.active')?.id===id){b.classList.add('active');b.setAttribute('aria-current','page')}frag.append(b)}
   bar.replaceChildren(frag);
 }
 const themeKey='ankira.apparence.v1';
 let stored='light';try{stored=localStorage.getItem(themeKey)==='dark'?'dark':'light'}catch{}
 const toggle=document.createElement('button');toggle.type='button';toggle.className='ak-theme-btn';toggle.append(icon('moon'),document.createElement('span'));toggle.setAttribute('aria-label','Activer ou désactiver le mode sombre des écrans principaux');
 const apply=mode=>{stored=mode==='dark'?'dark':'light';document.documentElement.dataset.akTheme=stored;toggle.setAttribute('aria-pressed',String(stored==='dark'));toggle.lastElementChild.textContent=stored==='dark'?'Mode clair':'Mode sombre · accueil et actions'};
 toggle.addEventListener('click',()=>{apply(stored==='dark'?'light':'dark');try{localStorage.setItem(themeKey,stored)}catch{}});
 window.addEventListener('storage',e=>{if(e.key===themeKey)apply(e.newValue)});
 const sidebar=document.getElementById('sidebar');if(sidebar){const foot=sidebar.querySelector('.foot');if(foot)foot.before(toggle);else sidebar.append(toggle)}apply(stored);
 if(app==='eau'){
  const score=document.getElementById('akWaterScoreLink');score?.addEventListener('click',()=>{const expl=document.getElementById('scoreExplain');if(!expl)return;expl.open=true;expl.scrollIntoView({block:'start',behavior:'instant'});expl.querySelector('summary')?.focus({preventScroll:true})});
 }
})();
