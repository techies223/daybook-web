// Notes are stored in the existing owner-only workspace payload, never in the public source.
export const NOTE_LIMIT=100, BODY_LIMIT=50000, TITLE_LIMIT=160;
export function validNotes(notes){
 return Array.isArray(notes)&&notes.length<=NOTE_LIMIT&&new Set(notes.map(n=>n?.id)).size===notes.length&&notes.every(n=>n&&typeof n.id==='string'&&typeof n.title==='string'&&n.title.length<=TITLE_LIMIT&&typeof n.body==='string'&&n.body.length<=BODY_LIMIT&&typeof n.updatedAt==='string');
}
export function noteText(note){
 const body=note.body.split('\n').map(line=>line.replace(/^#{1,3}\s+/,'').replace(/\*\*([^*\n]+)\*\*/g,'$1').replace(/\*([^*\n]+)\*/g,'$1').replace(/^\s*- \[ \] /,'☐ ').replace(/^\s*- \[x\] /i,'☑ ')).join('\n');
 return [note.title.trim(),body].filter(Boolean).join('\n\n');
}
export function formatNote(text,start,end,kind){
 const before=text.slice(0,start),selected=text.slice(start,end),after=text.slice(end);
 if(kind==='bold'||kind==='italic'){
  const mark=kind==='bold'?'**':'*',words=selected|| (kind==='bold'?'bold text':'italic text');
  return {text:before+mark+words+mark+after,start:start+mark.length,end:start+mark.length+words.length};
 }
 const from=before.lastIndexOf('\n')+1,tail=text.indexOf('\n',end),to=tail===-1?text.length:tail;
 const original=text.slice(from,to),prefix={heading:'# ',bullet:'- ',number:'1. ',check:'- [ ] '}[kind];
 if(!prefix)return {text,start,end};
 const lines=original.split('\n'),changed=lines.map((line,i)=>(kind==='number'?(i+1)+'. ':prefix)+line.replace(/^(?:#{1,3} |- \[[ xX]\] |- |\d+\. )/,'')).join('\n');
 return {text:text.slice(0,from)+changed+text.slice(to),start:from+Math.min(prefix.length,changed.length),end:from+changed.length};
}
export function renderNotePreview(text,escape){
 const inline=s=>escape(s).replace(/\*\*([^*\n]+)\*\*/g,'<strong>$1</strong>').replace(/\*([^*\n]+)\*/g,'<em>$1</em>');
 return text.split('\n').map(line=>{
  const heading=line.match(/^(#{1,3})\s+(.*)$/);if(heading)return '<h'+(heading[1].length+1)+'>'+inline(heading[2])+'</h'+(heading[1].length+1)+'>';
  const check=line.match(/^- \[([ xX])\] (.*)$/);if(check)return '<div class="note-preview-line">'+(check[1]===' '?'☐':'☑')+' '+inline(check[2])+'</div>';
  const bullet=line.match(/^- (.*)$/);if(bullet)return '<div class="note-preview-line">• '+inline(bullet[1])+'</div>';
  return '<div class="note-preview-line">'+(inline(line)||'<br>')+'</div>';
 }).join('');
}
