// Orion whiteboards: only plain, validated geometry and text are persisted.
const MAX_BOARDS=30,MAX_ELEMENTS=400,MAX_TEXT=4000,MAX_POINTS=1500;
const palette={gold:'#e2c78e',white:'#e9eef6',blue:'#87b6f7',green:'#8bd3ae',red:'#f09e9e',purple:'#c6a6f5'};
const types=['text','rect','ellipse','arrow','pen'];
const copy=v=>JSON.parse(JSON.stringify(v));
const finite=n=>typeof n==='number'&&Number.isFinite(n)&&Math.abs(n)<=10000000;
const point=p=>Array.isArray(p)&&p.length===2&&p.every(finite);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function validBoards(boards){
 return Array.isArray(boards)&&boards.length<=MAX_BOARDS&&new Set(boards.map(b=>b?.id)).size===boards.length&&boards.every(b=>b&&typeof b.id==='string'&&typeof b.title==='string'&&b.title.length<=160&&typeof b.updatedAt==='string'&&Array.isArray(b.elements)&&b.elements.length<=MAX_ELEMENTS&&new Set(b.elements.map(e=>e?.id)).size===b.elements.length&&b.elements.every(e=>e&&typeof e.id==='string'&&types.includes(e.type)&&Object.hasOwn(palette,e.color)&&finite(e.x)&&finite(e.y)&&(e.type==='text'?typeof e.text==='string'&&e.text.length<=MAX_TEXT:e.type==='pen'?Array.isArray(e.points)&&e.points.length>=1&&e.points.length<=MAX_POINTS&&e.points.every(point):finite(e.w)&&finite(e.h))));
}
export function wrapBoardText(text,max=29){
 const lines=[];for(const raw of text.split('\n')){if(!raw){lines.push('');continue}let line='';for(const word of raw.split(/\s+/)){if(line&&line.length+1+word.length>max){lines.push(line);line=''}if(word.length>max){if(line){lines.push(line);line=''}for(let i=0;i<word.length;i+=max){const chunk=word.slice(i,i+max);if(chunk.length===max)lines.push(chunk);else line=chunk}}else line+=(line?' ':'')+word}if(line)lines.push(line)}
 return lines.length?lines:[''];
}
export function bounds(e){
 if(e.type==='text')return {x:e.x,y:e.y,w:260,h:Math.max(64,wrapBoardText(e.text).length*22+28)};
 if(e.type==='pen'){const xs=e.points.map(p=>p[0]),ys=e.points.map(p=>p[1]);return {x:e.x+Math.min(...xs),y:e.y+Math.min(...ys),w:Math.max(4,Math.max(...xs)-Math.min(...xs)),h:Math.max(4,Math.max(...ys)-Math.min(...ys))}}
 return {x:e.x+Math.min(0,e.w),y:e.y+Math.min(0,e.h),w:Math.max(4,Math.abs(e.w)),h:Math.max(4,Math.abs(e.h))};
}
export function boardPlainText(board){return [board.title.trim(),...board.elements.filter(e=>e.type==='text'&&e.text.trim()).map(e=>e.text)].filter(Boolean).join('\n\n')}
export function zoomAt(v,factor,x,y){const z=Math.max(.2,Math.min(4,v.z*factor));const ratio=z/v.z;return {z,x:x-(x-v.x)*ratio,y:y-(y-v.y)*ratio}}
export function moved(e,dx,dy){return {...e,x:e.x+dx,y:e.y+dy}}
export function shapeMarkup(e,selected=false){
 const b=bounds(e),c=palette[e.color]||palette.gold;
 const stroke='stroke="'+c+'" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"';
 let shape='';
 if(e.type==='text'){
  shape='<rect x="'+b.x+'" y="'+b.y+'" width="'+b.w+'" height="'+b.h+'" rx="11" fill="#202938" '+stroke+'/><text x="'+(b.x+14)+'" y="'+(b.y+29)+'" font-size="16" fill="'+c+'" font-family="system-ui, sans-serif">'+wrapBoardText(e.text).map((l,i)=>'<tspan x="'+(b.x+14)+'" dy="'+(i?22:0)+'">'+esc(l||' ')+'</tspan>').join('')+'</text>';
 } else if(e.type==='rect')shape='<rect x="'+b.x+'" y="'+b.y+'" width="'+b.w+'" height="'+b.h+'" rx="8" fill="'+c+'" fill-opacity=".1" '+stroke+'/>';
 else if(e.type==='ellipse')shape='<ellipse cx="'+(b.x+b.w/2)+'" cy="'+(b.y+b.h/2)+'" rx="'+b.w/2+'" ry="'+b.h/2+'" fill="'+c+'" fill-opacity=".1" '+stroke+'/>';
 else if(e.type==='arrow')shape='<line x1="'+e.x+'" y1="'+e.y+'" x2="'+(e.x+e.w)+'" y2="'+(e.y+e.h)+'" '+stroke+' marker-end="url(#arr-'+e.color+')"/><line x1="'+e.x+'" y1="'+e.y+'" x2="'+(e.x+e.w)+'" y2="'+(e.y+e.h)+'" stroke="transparent" stroke-width="14"/>';
 else if(e.type==='pen'){const pts=e.points.map(p=>(e.x+p[0])+','+(e.y+p[1])).join(' ');shape='<polyline points="'+pts+'" '+stroke+' fill="none"/><polyline points="'+pts+'" stroke="transparent" stroke-width="14" fill="none"/>'}
 return '<g data-shape="'+esc(e.id)+'">'+shape+(selected?'<rect x="'+(b.x-5)+'" y="'+(b.y-5)+'" width="'+(b.w+10)+'" height="'+(b.h+10)+'" rx="4" stroke="#91baff" stroke-width="1.4" stroke-dasharray="5 4" fill="none" pointer-events="none"/>':'')+'</g>'
}
const defs=()=>'<defs>'+Object.entries(palette).map(([k,c])=>'<marker id="arr-'+k+'" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0 0 L8 4 L0 8" fill="'+c+'"/></marker>').join('')+'</defs>';
export function createBoardController({getState,persist,toast,renderApp,id,isDemo}){
 let boardId=null,selected=null,tool='select',color='gold',camera={x:40,y:40,z:1},gesture=null,working=null,expanded=false,history=new Map(),root=null,stage=null,world=null,textAnchor=null;
 const all=()=>getState().boards, current=()=>all().find(b=>b.id===boardId)||null;
 const find=()=>current()?.elements.find(e=>e.id===selected);
 const reset=()=>{boardId=null;selected=null;tool='select';color='gold';camera={x:40,y:40,z:1};gesture=null;working=null;expanded=false;history.clear();root=stage=world=null;textAnchor=null};
 const button=(label,cmd,aria='')=>'<button type="button" class="quiet board-btn" data-board-cmd="'+cmd+'" '+(aria?'aria-label="'+aria+'"':'')+'>'+label+'</button>';
 function html(){
  if(!current())boardId=all()[0]?.id??null;const b=current();
  const tools=[['↖ Select','select'],['✋ Hand','pan'],['T Text','text'],['□ Rectangle','rect'],['○ Ellipse','ellipse'],['↗ Arrow','arrow'],['✎ Draw','pen']];
  return '<section id="orion-board" class="board-shell'+(expanded?' board-expanded':'')+'"><header class="board-top"><div class="board-title-controls"><select id="board-list" aria-label="Choose board">'+(b?all().map(x=>'<option value="'+esc(x.id)+'" '+(x.id===b.id?'selected':'')+'>'+esc(x.title||'Untitled board')+'</option>').join(''):'<option>No boards yet</option>')+'</select>'+button('+ New board','new')+(b?'<input id="board-name" aria-label="Board title" maxlength="160" value="'+esc(b.title)+'" placeholder="Untitled board">':'')+'</div><div class="board-actions">'+button('Copy text','copy')+button('TXT','export','Download as text')+button('Delete board','deleteboard')+button(expanded?'Exit full screen':'Full screen','expand')+'</div></header><div class="board-toolbar" aria-label="Drawing tools">'+tools.map(([l,k])=>'<button type="button" class="quiet board-tool" data-board-tool="'+k+'" aria-pressed="'+(tool===k)+'">'+l+'</button>').join('')+'<span class="board-divider"></span><div class="board-colors" aria-label="Color">'+Object.entries(palette).map(([k,c])=>'<button type="button" class="board-color" data-board-color="'+k+'" title="'+k+'" aria-label="'+k+' color" aria-pressed="'+(color===k)+'" style="--swatch:'+c+'"></button>').join('')+'</div><span class="board-divider"></span>'+button('Undo','undo')+button('Redo','redo')+button('Edit text','edit')+button('Duplicate','duplicate')+button('Delete','delete')+'</div><div class="board-stage" data-board-surface><svg id="board-surface" tabindex="0" aria-label="Interactive whiteboard; use drawing tools then click or drag" xmlns="http://www.w3.org/2000/svg">'+defs()+'<g id="board-world"></g></svg>'+(b?'':'<div class="board-empty"><h2>A space to think visually.</h2><p>Make a board, place your ideas anywhere, connect them with arrows.</p>'+button('Create your first board','new')+'</div>')+'<div class="board-zoom">'+button('−','zoomout','Zoom out')+'<span id="board-zoom">100%</span>'+button('+','zoomin','Zoom in')+button('Fit','fit')+'</div><div class="board-hint" id="board-hint"></div></div><footer class="board-footer"><span>'+ (isDemo()?'Fictional demo · changes reset':'Your private synced workspace')+'</span><span id="board-status"></span><span>Drag to draw · Double-click text to edit · Scroll to zoom</span></footer><dialog id="board-text-dialog"><form id="board-text-form" class="form"><h2>Text on canvas</h2><label>Write your note<textarea id="board-text-value" rows="6" maxlength="'+MAX_TEXT+'" required placeholder="Type an idea…"></textarea></label><div class="actions"><button class="btn" type="submit">Place text</button><button type="button" class="quiet" data-board-cmd="canceltext">Cancel</button></div></form></dialog></section>';
 }
 const touch=()=>{const b=current();if(b){b.updatedAt=new Date().toISOString();persist()}};
 function paint(){
  if(!root?.isConnected||!stage||!world)return;const b=current();
  world.setAttribute('transform','translate('+camera.x+' '+camera.y+') scale('+camera.z+')');
  world.innerHTML=(working??b?.elements??[]).map(e=>shapeMarkup(e,e.id===selected)).join('');
  const grid=Math.max(8,24*camera.z);stage.parentElement.style.backgroundSize=grid+'px '+grid+'px';stage.parentElement.style.backgroundPosition=camera.x+'px '+camera.y+'px';
  root.querySelector('#board-zoom').textContent=Math.round(camera.z*100)+'%';
  root.querySelector('#board-status').textContent=b?b.elements.length+' objects':'No board';
  root.querySelector('#board-hint').textContent={select:'Select and drag objects',pan:'Drag to move around',text:'Click anywhere to place a text card',rect:'Drag a rectangle',ellipse:'Drag an ellipse',arrow:'Drag from start to end',pen:'Draw freely'}[tool];
  for(const el of root.querySelectorAll('[data-board-tool]'))el.setAttribute('aria-pressed',el.dataset.boardTool===tool);
  for(const el of root.querySelectorAll('[data-board-color]'))el.setAttribute('aria-pressed',el.dataset.boardColor===color);
  for(const el of root.querySelectorAll('[data-board-cmd]')){const k=el.dataset.boardCmd;if(['edit','delete','duplicate'].includes(k))el.disabled=!find()||(k==='edit'&&find().type!=='text');if(k==='undo')el.disabled=!(history.get(boardId)?.undo.length);if(k==='redo')el.disabled=!(history.get(boardId)?.redo.length);if(['copy','export','deleteboard'].includes(k))el.disabled=!b}
  stage.style.cursor=tool==='pan'?'grab':tool==='text'?'text':tool==='select'?'default':'crosshair';
 }
 function record(next){
  const b=current();if(!b)return;if(next.length>MAX_ELEMENTS){toast('Board is full. Create another board.');return}
  if(JSON.stringify(next)===JSON.stringify(b.elements)){working=null;paint();return}
  const h=history.get(boardId)||{undo:[],redo:[]};h.undo.push(copy(b.elements));if(h.undo.length>25)h.undo.shift();h.redo=[];history.set(boardId,h);
  b.elements=copy(next);working=null;touch();paint();
 }
 function undo(redo=false){const b=current(),h=history.get(boardId);if(!b||!h)return;const from=redo?h.redo:h.undo,to=redo?h.undo:h.redo;if(!from.length)return;to.push(copy(b.elements));b.elements=from.pop();selected=null;touch();paint()}
 function newBoard(){if(all().length>=MAX_BOARDS){toast('Board limit reached.');return}const b={id:id(),title:'Untitled board',elements:[],updatedAt:new Date().toISOString()};all().unshift(b);boardId=b.id;selected=null;tool='select';camera={x:40,y:40,z:1};persist();renderApp();root?.querySelector('#board-name')?.focus()}
 function editText(x,y,e=null){const b=current();if(!b)return;if(e==null&&b.elements.length>=MAX_ELEMENTS){toast('Board is full.');return}textAnchor={x,y,id:e?.id??null};const dlg=root.querySelector('#board-text-dialog'),input=root.querySelector('#board-text-value');input.value=e?.text??'';dlg.showModal();input.focus()}
 function screen(e){const r=stage.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top}}
 function local(e){const s=screen(e);return {x:(s.x-camera.x)/camera.z,y:(s.y-camera.y)/camera.z}}
 function fit(){const els=current()?.elements??[];if(!els.length){camera={x:40,y:40,z:1};paint();return}const bs=els.map(bounds),x=Math.min(...bs.map(b=>b.x)),y=Math.min(...bs.map(b=>b.y)),w=Math.max(...bs.map(b=>b.x+b.w))-x,h=Math.max(...bs.map(b=>b.y+b.h))-y;const z=Math.max(.2,Math.min(2,(stage.clientWidth-100)/Math.max(1,w),(stage.clientHeight-100)/Math.max(1,h)));camera={z,x:(stage.clientWidth-w*z)/2-x*z,y:(stage.clientHeight-h*z)/2-y*z};paint()}
 function copyText(){const b=current();if(!b)return;const text=boardPlainText(b);if(!text.trim()){toast('Add text to the board first.');return}navigator.clipboard?.writeText(text).then(()=>toast('Board text copied.'),()=>fallback(text))??fallback(text)}
 function fallback(text){const a=document.createElement('textarea');a.value=text;a.style.position='fixed';a.style.opacity='0';document.body.append(a);a.select();try{if(!document.execCommand('copy'))throw Error();toast('Board text copied.')}catch{toast('Clipboard not available; use TXT export.')}a.remove()}
 function saveText(){const b=current();if(!b)return;const u=URL.createObjectURL(new Blob([boardPlainText(b)],{type:'text/plain;charset=utf-8'})),a=document.createElement('a');a.href=u;a.download=(b.title.replace(/[^\p{L}\p{N} _-]/gu,'').slice(0,60)||'Orion board')+'.txt';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)}
 function remove(){if(!find())return;const next=current().elements.filter(e=>e.id!==selected);selected=null;record(next)}
 function command(cmd){
  if(cmd==='new')return newBoard();if(cmd==='expand'){expanded=!expanded;root.classList.toggle('board-expanded',expanded);root.querySelector('[data-board-cmd="expand"]').textContent=expanded?'Exit full screen':'Full screen';return}
  if(cmd==='canceltext'){root.querySelector('#board-text-dialog').close();textAnchor=null;return}if(!current())return;
  if(cmd==='deleteboard'){const b=current();if(confirm('Delete this entire board on all your synced devices?')){getState().boards=all().filter(x=>x.id!==b.id);history.delete(b.id);boardId=null;selected=null;persist();renderApp()}return}if(cmd==='copy')copyText();if(cmd==='export')saveText();if(cmd==='undo')undo();if(cmd==='redo')undo(true);if(cmd==='delete')remove();if(cmd==='edit'&&find()?.type==='text'){const e=find();editText(e.x,e.y,e)}
  if(cmd==='duplicate'&&find()&&current().elements.length<MAX_ELEMENTS){const n={...copy(find()),id:id(),x:find().x+30,y:find().y+30};selected=n.id;record([...current().elements,n])}
  if(cmd==='fit')fit();if(cmd==='zoomin'||cmd==='zoomout'){camera=zoomAt(camera,cmd==='zoomin'?1.2:1/1.2,stage.clientWidth/2,stage.clientHeight/2);paint()}
 }
 function mount(){
  root=document.getElementById('orion-board');if(!root)return;stage=root.querySelector('#board-surface');world=root.querySelector('#board-world');gesture=null;working=null;
  root.addEventListener('click',e=>{const t=e.target.closest('button');if(!t)return;if(t.dataset.boardTool){tool=t.dataset.boardTool;paint()}if(t.dataset.boardColor){color=t.dataset.boardColor;const old=find();if(old)record(current().elements.map(x=>x.id===old.id?{...x,color}:x));paint()}if(t.dataset.boardCmd)command(t.dataset.boardCmd)});
  root.querySelector('#board-list').addEventListener('change',e=>{boardId=e.target.value;selected=null;tool='select';camera={x:40,y:40,z:1};renderApp()});
  root.querySelector('#board-name')?.addEventListener('input',e=>{const b=current();if(b){b.title=e.target.value;touch();const opt=root.querySelector('#board-list').selectedOptions[0];if(opt)opt.textContent=b.title||'Untitled board'}});
  root.querySelector('#board-text-form').onsubmit=e=>{e.preventDefault();const value=root.querySelector('#board-text-value').value.trim(),b=current(),a=textAnchor;if(!value||!b||!a)return;const n={id:a.id||id(),type:'text',color:find()?.id===a.id?find().color:color,x:a.x,y:a.y,text:value};selected=n.id;root.querySelector('#board-text-dialog').close();textAnchor=null;tool='select';record(a.id?b.elements.map(x=>x.id===a.id?n:x):[...b.elements,n]);paint()};
  stage.addEventListener('pointerdown',e=>{
   if(!current()||gesture||e.button===2)return;const p=local(e),s=screen(e);stage.focus();const el=e.target.closest('[data-shape]');const hit=current().elements.find(x=>x.id===el?.dataset.shape);
   if(tool==='text'){if(hit?.type==='text')editText(hit.x,hit.y,hit);else editText(p.x,p.y);return}
   if(tool==='pan'||e.button===1){gesture={kind:'pan',screen:s,x:camera.x,y:camera.y,id:e.pointerId}}
   else if(tool==='select'){selected=hit?.id??null;paint();if(!hit)return;gesture={kind:'move',start:p,original:copy(hit),id:e.pointerId}}
   else {if(current().elements.length>=MAX_ELEMENTS){toast('Board is full.');return}const n={id:id(),type:tool,color,x:p.x,y:p.y,...(tool==='pen'?{points:[[0,0]]}:{w:0,h:0})};selected=n.id;gesture={kind:'draw',start:p,original:n,id:e.pointerId};working=[...current().elements,n];paint()}
   try{stage.setPointerCapture(e.pointerId)}catch{}e.preventDefault();
  });
  stage.addEventListener('pointermove',e=>{
   if(!gesture||gesture.id!==e.pointerId)return;const g=gesture,p=local(e),s=screen(e);if(g.kind==='pan'){camera={...camera,x:g.x+s.x-g.screen.x,y:g.y+s.y-g.screen.y};paint();return}
   const dx=p.x-g.start.x,dy=p.y-g.start.y;
   if(g.kind==='move')working=current().elements.map(el=>el.id===g.original.id?moved(g.original,dx,dy):el);
   else {let n=g.original;if(n.type==='pen'){const last=n.points.at(-1);if(n.points.length<MAX_POINTS&&Math.hypot(dx-last[0],dy-last[1])>2)n.points.push([dx,dy]);n={...n}}else n={...n,w:dx,h:dy};working=[...current().elements,n]}
   paint();
  });
  stage.addEventListener('pointerup',e=>{if(!gesture||gesture.id!==e.pointerId)return;const g=gesture;gesture=null;if(g.kind==='draw'&&working){const n=working.at(-1);if(n.type==='pen'&&n.points.length<2)n.points.push([1,1]);if(n.type!=='pen'&&Math.hypot(n.w,n.h)<5){n.w=n.type==='arrow'?100:150;n.h=n.type==='arrow'?0:90}record(working);tool='select';paint()}else if(g.kind==='move'&&working)record(working);working=null;paint()});
  stage.addEventListener('pointercancel',()=>{gesture=null;working=null;paint()});
  stage.addEventListener('dblclick',e=>{const hit=current()?.elements.find(x=>x.id===e.target.closest('[data-shape]')?.dataset.shape);if(hit?.type==='text')editText(hit.x,hit.y,hit)});
  stage.addEventListener('wheel',e=>{if(!current())return;e.preventDefault();const p=screen(e);camera=zoomAt(camera,e.deltaY<0?1.12:1/1.12,p.x,p.y);paint()},{passive:false});
  stage.addEventListener('keydown',e=>{if(e.key==='Delete'||e.key==='Backspace'){e.preventDefault();remove()}if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();undo(e.shiftKey)}if(e.key==='Escape'){selected=null;tool='select';paint()}});
  paint()
 }
 return {html,mount,reset}
}
