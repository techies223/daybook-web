import {validBoards} from './boards.js';
import {validNotes} from './notes.js';
export const parties=[['Atlas Demo Textiles','40s','40/2'],['Boreal Demo Yarns','40s','40/2'],['Cedar Demo Mills','40s','40/2'],['Delta Demo Supply','40s','40/2'],['Elm Demo Fabrics','40s','40/2'],['Fern Demo Trading','40s','40/2'],['Grove Demo Textiles','40s','40/2'],['Harbor Demo Yarns','49s','49/2'],['Indigo Demo Mills','49/1','49/2'],['Juniper Demo Trading','57s','57/2'],['Kite Demo Supply','62s','62/2'],['Lumen Demo Yarns','72s','72/2']];
export const singles=["40's","49s","62s","70's","72's"];
export const doubles=['40/2','50/2'];
export const soft=['40/2','50/2','57/2','62/2','72/3'];
export const frames=['40s','50s','57s','62s','72s'];
export const baleNames=['Our Bales','Vardhman','Coats','Actual Bale'];
export const presets={10:[3,3,4],15:[4,5,6],16:[5,5,6],20:[6,6,8],25:[7,8,10],28:[8,9,11],30:[8,10,12]};
export const initialWorkflows=[
{id:'hr',name:'HR morning routine',area:'HR',steps:['Review attendance and shift records','Check missing punches and follow-ups','Review payroll and advance exceptions']},
{id:'dispatch',name:'Close today’s report',area:'Logistics',steps:['Open today’s stock draft','Compare physical counts and totals','Note unresolved differences','Copy report and mark sent manually']},
{id:'learning',name:'Learning session',area:'Learning',steps:['Choose one topic','Practise independently','Record what I learned']},
{id:'dear',name:'Personal project',area:'Personal project',steps:['Review next action','Work on a reading or community idea']}];
export const blank=(x)=>x===undefined||x===null||x==='';
export const shown=(x)=>blank(x)?'':String(x);
export const whole=(x)=>!blank(x)&&/^\d+$/.test(String(x))&&Number.isSafeInteger(Number(x));
export const quantity=(x)=>whole(x)?Number(x):null;
export function today(){const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')}
export function dateText(date,long=false){const [y,m,d]=date.split('-');return long?d+'- '+m+' - '+y:d+'-'+m+'-'+y.slice(-2)}
export const value=(o,k)=>shown(o[k]);
const kg=v=>blank(v)?'':Number(v).toLocaleString('en-IN',{maximumFractionDigits:3});
export function productionReport(date,o={}){
 return ['GOOD MORNING Sir,',dateText(date),'','No.of Frames Running –  '+value(o,'frames'),'Spg Prd    -  '+kg(o.spg)+' KGS','Ac Prd      -   '+kg(o.ac)+' KGS','','Bags in Stock','(Single yarn)',...singles.map((s,i)=>s+' : '+value(o,'s'+i)),'','Double yarn',...doubles.map((s,i)=>s+' : '+(blank(o['du'+i])&&blank(o['dc'+i])?'':(shown(o['du'+i])||'-')+' + '+(shown(o['dc'+i])||'-'))),'','Soft Winding Bags',...soft.map((s,i)=>s+' : '+value(o,'w'+i)),'','Actual bale stock',...baleNames.map((s,i)=>s+': '+value(o,'b'+i)),'','','Shift                      1st        2nd',...frames.map((s,i)=>('Frame - '+s).padEnd(26,' ')+value(o,'f'+i+'a').padEnd(11,' ')+value(o,'f'+i+'b'))].join('\n');
}
export function productionWarnings(o={}){
 let warn=[];if(!blank(o.frames)){for(const key of ['a','b']){const arr=frames.map((_,i)=>quantity(o['f'+i+key]));if(arr.every(x=>x!==null)&&arr.reduce((a,b)=>a+b,0)!==Number(o.frames))warn.push('Running-frame header differs from '+(key==='a'?'1st':'2nd')+' shift sum.')}}if(baleNames.every((_,i)=>quantity(o['b'+i])!==null)&&[0,1,2].reduce((a,i)=>a+Number(o['b'+i]),0)!==Number(o.b3))warn.push('Actual Bale differs from category sum; verify without changing it.');return warn;
}
const partySpacings=[[' – ',' - '],[' - ',' – '],[' – ',' - '],[' – ',' – '],[' –  ',' – '],[' - ',' – '],[' - ',' – '],[' - ',' - '],['  - ','  - '],[' – ',' – '],[' - ','-  '],[' – ',' – ']];
export function partyReport(date,o={},delivery=[],partyConfig=parties){
 const lines=['MORNING Sir,',' *'+dateText(date)+'* .',' ','*Doubling  Stock*'];partyConfig.forEach(([p,s,d],i)=>{if(i===7)lines.push('','');else if(i>=8)lines.push('');lines.push(p,s+partySpacings[i][0]+shown(o['p'+i+'s']),d+partySpacings[i][1]+shown(o['p'+i+'d']))});
 lines.push('','Today Delivery ('+dateText(date,true)+')');if(o.vehicle?.trim())lines.push('*'+o.vehicle.trim()+'*');let total=0,allComplete=delivery.length>0;for(const d of delivery){let count=shown(d.count).trim(),p=shown(d.party).trim(),q=quantity(d.bags);if(!count&&!p&&q===null)continue;if(!count||!p||q===null)allComplete=false;if(q!==null)total+=q;lines.push((count+' '+p).trim().toUpperCase().padEnd(27,' ')+' - '+shown(d.bags)+' BAGS')}if(delivery.some(d=>d.count||d.party||!blank(d.bags)))lines.push('TOTAL                          - '+(allComplete?'*'+total+'*':'')+' BAGS');else lines.push('TOTAL                          -  BAGS');return lines.join('\n');
}
export function balePreview(o={}){
 const opening=baleNames.map((_,i)=>quantity(o['open'+i])),receipts=baleNames.map((_,i)=>blank(o['rec'+i])?0:quantity(o['rec'+i]));
 const mixed=quantity(o.mix);let split=presets[mixed]??[quantity(o.custom0),quantity(o.custom1),quantity(o.custom2)];
 if(opening.some(x=>x===null)||receipts.some(x=>x===null)||mixed===null)return {ok:false,error:'Enter all four opening stocks and a mixed quantity. Receipts may be blank.'};
 if(split.some(x=>x===null)||split.reduce((a,b)=>a+b,0)!==mixed)return {ok:false,error:'Enter a custom split that adds up to the mixed quantity.'};
 const available=opening.map((n,i)=>n+receipts[i]),deductions=[...split,mixed],closing=available.map((n,i)=>n-deductions[i]);if(closing.some(n=>n<0))return {ok:false,error:'Insufficient stock: '+baleNames.filter((_,i)=>closing[i]<0).join(', ')+'. No stock was changed.',closing,split};
 const warning=closing.slice(0,3).reduce((a,b)=>a+b,0)!==closing[3]?'Category sum differs from Actual Bale. Verify the actual stock independently.':'';
 return {ok:true,split,closing,warning,text:['Actual bale stock',...baleNames.map((n,i)=>n+': '+closing[i])].join('\n')};
}
export function dueTasks(tasks,date){return tasks.filter(t=>!t.done&&(!t.due||t.due<=date))}
export function launchWorkflow(tasks,workflow,date){const key=workflow.id+'@'+date;if(tasks.some(t=>t.runKey===key))return {tasks,added:0};const rows=workflow.steps.map((title,i)=>({id:key+'-'+i,title,area:workflow.area,due:date,done:false,notes:'',runKey:key}));return {tasks:[...tasks,...rows],added:rows.length}}
export function validBackup(d){return d&&d.version===1&&(!Object.hasOwn(d,'notes')||validNotes(d.notes))&&(!Object.hasOwn(d,'boards')||validBoards(d.boards))&&Array.isArray(d.tasks)&&d.tasks.every(t=>typeof t.id==='string'&&typeof t.title==='string'&&typeof t.done==='boolean')&&Array.isArray(d.workflows)&&d.workflows.every(w=>typeof w.id==='string'&&typeof w.name==='string'&&Array.isArray(w.steps)&&w.steps.every(s=>typeof s==='string'))&&d.reports&&typeof d.reports==='object'&&!Array.isArray(d.reports)}
