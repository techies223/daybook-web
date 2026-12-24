// Navigation is session-local. Opening/closing tabs never edits workspace records.
export function createTabs(routes){
 const valid=new Set(routes);
 let tabs=[],active=null;
 return {
  open(route){route=valid.has(route)?route:'home';if(!tabs.includes(route))tabs.push(route);active=route;return active},
  close(route){const i=tabs.indexOf(route);if(i<0)return active;tabs.splice(i,1);if(active===route){active=tabs[Math.min(i,tabs.length-1)]||'home';if(!tabs.length)tabs.push(active)}return active},
  reset(){tabs=[];active=null},
  get tabs(){return [...tabs]},get active(){return active}
 }
}
const paths={
 menu:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16"/>',
 home:'<path d="m3 11 9-8 9 8v9h-6v-6H9v6H3z"/>',
 tasks:'<path d="M5 6h14M5 12h14M5 18h14"/><path d="m2 6 1 1 2-2"/>',
 aps:'<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V4h8v3M3 12h18M10 12v3h4v-3"/>',
 workflows:'<rect x="3" y="3" width="6" height="6" rx="1"/><rect x="15" y="15" width="6" height="6" rx="1"/><path d="M6 9v9h9"/>',
 production:'<path d="M3 20V10l6 4V8l6 4V4h6v16zM7 17h2m3 0h2m3 0h2"/>',
 party:'<path d="m3 7 9-4 9 4-9 4zM3 7v10l9 4 9-4V7M12 11v10"/>',
 bales:'<path d="M3 7h18v10H3zM7 7v10m10-10v10M3 11h18"/>',
 projects:'<path d="m8 6-5 6 5 6m8-12 5 6-5 6m-2-14-4 16"/>',
 learning:'<path d="M4 4h6l2 2 2-2h6v15h-6l-2 2-2-2H4zM12 6v15"/>',
 career:'<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V4h6v3M3 13h18"/>',
 personal:'<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/>',
 notes:'<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h4"/>',
 settings:'<circle cx="12" cy="12" r="3"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2"/><circle cx="12" cy="12" r="8"/>',
 password:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 4v3"/>',
 backup:'<path d="M4 15v5h16v-5M12 3v12m-5-5 5 5 5-5"/>',
 logout:'<path d="M10 4H4v16h6m4-13 5 5-5 5m-5-5h10"/>',
 plus:'<path d="M12 5v14M5 12h14"/>',close:'<path d="m6 6 12 12M18 6 6 18"/>'
};
export const icon=(key)=>'<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(paths[key]||paths.home)+'</svg>';
export function createShell({routes,getLabel}){
 const $=id=>document.getElementById(id);
 const tabs=createTabs(routes.map(([r])=>r));
 const workspace=$('workspace'),sidebar=$('sidebar'),toggle=$('sidebar-toggle'),nav=$('nav'),strip=$('workspace-tabs'),chooser=$('tab-chooser');
 const mobile=matchMedia('(max-width:900px)');
 let expanded=!mobile.matches;
 function setSidebar(value,focus=false){
  expanded=value;workspace.classList.toggle('sidebar-open',value);
  toggle.setAttribute('aria-expanded',String(value));toggle.title=value?'Close sidebar':'Open sidebar';
  sidebar.inert=!value;
  if(focus)(value?$('sidebar-close'):toggle).focus();
 }
 function choose(route){if(location.hash.slice(1)===route)render(route);else location.hash=route;if(mobile.matches)setSidebar(false,false);chooser.hidden=true;}
 function render(route){
  tabs.open(route);
  nav.innerHTML=routes.map(([r])=>'<a href="#'+r+'" '+(r===route?'aria-current="page"':'')+'>'+icon(r)+'<span>'+getLabel(r)+'</span></a>').join('');
  strip.innerHTML=tabs.tabs.map(r=>'<div class="workspace-tab '+(r===route?'selected':'')+'"><a href="#'+r+'" '+(r===route?'aria-current="page"':'')+'>'+icon(r)+'<span>'+getLabel(r)+'</span></a><button type="button" class="close-tab" data-close-tab="'+r+'" aria-label="Close '+getLabel(r)+' tab" title="Close '+getLabel(r)+' tab">'+icon('close')+'</button></div>').join('');
  const active=strip.querySelector('.selected');if(active){const delta=active.offsetLeft;if(delta<strip.scrollLeft)strip.scrollLeft=delta;else if(delta+active.offsetWidth>strip.scrollLeft+strip.clientWidth)strip.scrollLeft=delta+active.offsetWidth-strip.clientWidth;}
  chooser.innerHTML='<p>Open a workspace tab</p>'+routes.map(([r])=>'<button type="button" data-open-tab="'+r+'">'+icon(r)+'<span>'+getLabel(r)+'</span>'+(tabs.tabs.includes(r)?'<small>Open</small>':'')+'</button>').join('');
 }
 function reset(){tabs.reset();chooser.hidden=true;setSidebar(!mobile.matches);}
 toggle.innerHTML=icon('menu');$('sidebar-close').innerHTML=icon('close');$('new-tab').innerHTML=icon('plus');
 for(const [id,key] of [['settings-btn','settings'],['password-settings','password'],['backup-btn','backup'],['logout-btn','logout']])$(id).innerHTML=icon(key);
 toggle.onclick=()=>setSidebar(!expanded,true);
 $('sidebar-close').onclick=()=>setSidebar(false,true);
 $('sidebar-backdrop').onclick=()=>setSidebar(false,true);
 mobile.addEventListener('change',()=>setSidebar(!mobile.matches));
 nav.addEventListener('click',e=>{const link=e.target.closest('a');if(link){e.preventDefault();choose(link.hash.slice(1));}});
 strip.addEventListener('click',e=>{const close=e.target.closest('[data-close-tab]');if(close){const route=close.dataset.closeTab;const next=tabs.close(route);choose(next);return}const link=e.target.closest('a');if(link){e.preventDefault();choose(link.hash.slice(1));}});
 $('new-tab').onclick=()=>{chooser.hidden=!chooser.hidden;if(!chooser.hidden)chooser.querySelector('button')?.focus();};
 chooser.addEventListener('click',e=>{const button=e.target.closest('[data-open-tab]');if(button)choose(button.dataset.openTab);});
 document.addEventListener('click',e=>{if(!e.target.closest('#tab-chooser,#new-tab'))chooser.hidden=true;});
 document.addEventListener('keydown',e=>{if(e.key!=='Escape'||document.querySelector('dialog[open]')||workspace.hidden)return;if(!chooser.hidden){chooser.hidden=true;$('new-tab').focus();}else if(mobile.matches&&expanded)setSidebar(false,true);});
 setSidebar(expanded);
 return {render,reset};
}
