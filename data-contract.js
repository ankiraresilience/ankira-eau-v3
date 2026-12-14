/* Shared, versioned data contract. Never enumerate arbitrary browser storage. */
(function(root){'use strict';
const keys={
 'mon-ankira':['mon-ankira.profile.v1','mon-ankira.household-link.v1','mon-ankira.account-demo.v1','mon-ankira.association-demo.v1','mon-ankira.offer-test.v1'],
 eau:['ankira_eau_v2','mon-ankira.summary.v1.eau','ankira-followup-v1','ankira-followup-inbox','ankira-challenge-progress','ankira-push-postal','ankira-usage-profile'],
 alimentation:['ankira-food-v1','ankira-food-products-v1','mon-ankira.summary.v1.alimentation'],
 plan72h:['ankira.plan72h.v1','mon-ankira.summary.v1.plan72h'],
 messages:['notification-read-state','messages']
};
// Message read flags have their own canonical local key in the application.
keys.messages[0]='mon-ankira.notice-read.v1';
const forbidden=/^(?:__proto__|prototype|constructor|access_token|refresh_token|device_secret|authorization|apikey|private_key|secret|password)$/i;
function clean(value,depth=0){
 if(depth>60)throw Error('Données trop imbriquées.');
 if(value===null||typeof value==='boolean'||typeof value==='string')return value;
 if(typeof value==='number'){if(!Number.isFinite(value))throw Error('Nombre invalide.');return value;}
 if(Array.isArray(value))return value.map(v=>clean(v,depth+1));
 if(value&&typeof value==='object'){const out=Object.create(null);for(const [k,v]of Object.entries(value))if(!forbidden.test(k))out[k]=clean(v,depth+1);return out;}
 throw Error('Valeur non JSON.');
}
function canonical(x){if(x===null||typeof x!=='object')return JSON.stringify(x);if(Array.isArray(x))return '['+x.map(canonical).join(',')+']';return '{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+canonical(x[k])).join(',')+'}';}
function validate(p){
 if(!p||p.schema!==1||!Object.hasOwn(keys,p.application)||!p.records||Array.isArray(p.records)||typeof p.records!=='object')throw Error('Dossier invalide.');
 if(!Object.keys(p.records).length||Object.keys(p.records).some(k=>!keys[p.application].includes(k)))throw Error('Clé de dossier interdite.');
 for(const k of Object.keys(p))if(!['schema','application','records','source','profile','redactedTechnicalFields'].includes(k))throw Error('Champ de dossier interdit.');
 if(!p.source||typeof p.source.origin!=='string'||!/^https?:\/\//.test(p.source.origin)||typeof p.source.app_version!=='string')throw Error('Source invalide.');
 const cleaned=clean(p);if(canonical(cleaned)!==canonical(p))throw Error('Champ technique sensible interdit.');
 if(new TextEncoder().encode(canonical(p)).length>4*1024*1024)throw Error('Dossier supérieur à 4 Mo : transmission non effectuée.');
 return p;
}
const api={schema:1,keys,clean,canonical,validate};root.AnkiraDataContract=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(globalThis);
