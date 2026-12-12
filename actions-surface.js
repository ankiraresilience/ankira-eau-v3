/* Single Water calculator shared with Mon Ankira, savings gestures only. */
(()=>{'use strict';if(new URLSearchParams(location.search).get('surface')!=='actions')return;
 const style=document.createElement('style');style.textContent='html,body{background:transparent!important;margin:0!important;padding:0!important}body>.shell,body>nav,body>.ankira-common-household{display:none!important}body>#actionsSurface{display:block!important;padding:2px}.lever-grid{display:grid;grid-template-columns:1fr!important}.formgrid{grid-template-columns:1fr!important}#actionsSurface details{margin:12px 0}#ecoTotal .eco-summary{padding:14px}';document.head.append(style);
 const root=document.createElement('main');root.id='actionsSurface';
 const title=document.createElement('h3');title.id='waterGestureTitle';title.textContent='Je choisis mes gestes pour économiser l’eau';title.tabIndex=-1;
 const note=document.createElement('p');note.className='mini';note.textContent='Choisissez les gestes que vous souhaitez mettre en place. Vos choix et paramètres sont les mêmes que dans Eau.';
 root.append(title,note,document.getElementById('ecoCommon').closest('.card'),document.getElementById('ecoActions'),document.getElementById('ecoTotal'));document.body.append(root);
 root.addEventListener('click',event=>{const target=event.target.closest('[data-go]');if(!target)return;event.preventDefault();event.stopPropagation();parent.postMessage({type:'ankira-actions-open',section:target.dataset.go},location.origin)},true);
 window.addEventListener('message',event=>{if(event.origin===location.origin&&event.source===parent&&event.data?.type==='ankira-actions-reveal')title.focus({preventScroll:true})});
 let height=0;new ResizeObserver(()=>{const next=Math.ceil(root.getBoundingClientRect().height+12);if(next!==height){height=next;parent.postMessage({type:'ankira-actions-height',height},location.origin)}}).observe(root);
 parent.postMessage({type:'ankira-actions-ready'},location.origin);
})();
