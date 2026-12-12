/* The same six task IDs and economy calculator are used in both interfaces. */
(()=>{'use strict';if(new URLSearchParams(location.search).get('surface')!=='actions')return;
 const style=document.createElement('style');style.textContent='html,body{background:transparent!important;margin:0!important;padding:0!important}body>.shell,body>nav,body>.ankira-common-household,body>#fu_home{display:none!important}body>#actionsSurface{display:block!important;padding:2px}.action-preparation{padding:10px 0}.action-preparation .check{align-items:flex-start}.lever-grid{display:grid;grid-template-columns:1fr!important}.formgrid{grid-template-columns:1fr!important}#actionsSurface details{margin:12px 0}#ecoTotal .eco-summary{padding:14px}';document.head.append(style);
 const root=document.createElement('main');root.id='actionsSurface';
 const tasks=document.createElement('section');tasks.className='action-preparation';
 const h=document.createElement('h3');h.textContent='Mes six actions de préparation';
 const note=document.createElement('p');note.className='mini';note.textContent='Les cases suivent votre préparation. Elles ne créent pas, à elles seules, une économie en euros. Les réserves et les ressources repérées sont vérifiées dans Eau.';
 tasks.append(h,document.getElementById('taskCount'),note,document.getElementById('tasks'));
 const eco=document.createElement('details');const sum=document.createElement('summary');sum.textContent='Choisir mes gestes pour économiser l’eau';eco.append(sum);
 const savings=document.getElementById('savings');while(savings.firstChild)eco.append(savings.firstChild);
 root.append(tasks,eco);document.body.append(root);
 root.addEventListener('click',event=>{const target=event.target.closest('[data-go]');if(!target)return;event.preventDefault();event.stopPropagation();parent.postMessage({type:'ankira-actions-open',section:target.dataset.go},location.origin)},true);
 let height=0;new ResizeObserver(()=>{const next=Math.ceil(root.getBoundingClientRect().height+12);if(next!==height){height=next;parent.postMessage({type:'ankira-actions-height',height},location.origin)}}).observe(root);
})();
