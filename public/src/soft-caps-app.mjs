import {SOFT_CAP_GUIDE,nextSoftCap} from './soft-caps-reference.mjs';
const $=id=>document.getElementById(id);
const select=$('soft-cap-effect'),current=$('soft-cap-current'),result=$('soft-cap-result');
const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
select.replaceChildren(...SOFT_CAP_GUIDE.map(row=>{
 const option=document.createElement('option');
 option.value=row.key;option.textContent=row.stat+' · '+row.label;return option;
}));
function render(){
 try{
  const raw=current.value;
  if(!/^\d{1,2}$/.test(raw))throw new RangeError('Enter a whole attribute value between 1 and 99.');
  const entry=nextSoftCap(select.value,Number(raw));
  result.replaceChildren();
  const headline=document.createElement('h3');
  headline.textContent=entry.next===null?
   entry.row.stat+' · '+entry.row.label+': all listed reference breakpoints reached':
   entry.row.stat+' · '+entry.row.label+': '+entry.points+
   (entry.points===1?' point':' points')+' until '+entry.next;
  const note=document.createElement('p');
  note.textContent=entry.next===null?
   'There is no higher publisher-listed reference cap for this effect. This does not imply zero benefit before the 99-point displayed ceiling.':
   'Current '+entry.current+' → reference '+entry.next+'. These points are exact subtraction; this tool does not claim a specific derived-stat or damage return.';
  const detail=document.createElement('p');
  detail.className='note';detail.textContent=entry.row.note;
  result.append(headline,note,detail);
 }catch(error){
  result.replaceChildren();const note=document.createElement('p');
  note.textContent=error.message;result.append(note);
 }
}
$('soft-cap-calculate').addEventListener('click',render);
select.addEventListener('change',render);
current.addEventListener('change',render);
render();
