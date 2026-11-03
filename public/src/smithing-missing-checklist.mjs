/**
 * Plain-text, missing-only Smithing Stone checklists.
 * The canonical material engines compute all quantities. This module only
 * formats validated results, with no new stone schedules or rune estimates.
 */
function integer(value){
 return Number.isSafeInteger(value)&&value>=0;
}
function shortageRows(result){
 if(!result||!Array.isArray(result.allMaterials)||!integer(result.totalMissing))
  throw new RangeError('Calculate a complete Smithing Stone plan before copying.');
 const missing=result.allMaterials.filter(row=>{
  if(!row||typeof row.label!=='string'||!integer(row.required)||
   !integer(row.owned)||!integer(row.missing)||
   row.missing!==Math.max(0,row.required-row.owned))
   throw new RangeError('Missing stone quantities must come from the material calculator.');
  return row.missing>0;
 });
 if(missing.reduce((sum,row)=>sum+row.missing,0)!==result.totalMissing)
  throw new RangeError('Missing stone totals disagree with the material calculator.');
 return missing;
}
const trackLabel=track=>track==='regular'?'Regular (+25)':
 track==='somber'?'Somber (+10)':null;
const note='Material counts only. Confirm upgrade tracks and current levels in-game. Rune fees, acquisition methods and weapon eligibility are not included.';
function findSection(rows){
 return rows.length?['Still to collect:',...rows.map(row=>
  '- '+row.label+': '+row.missing+' missing ('+row.required+
  ' required − '+row.owned+' owned)')]:
  ['All required stones are covered by the entered inventory.'];
}
/** Only this weapon's shortage: inventory is not confused with multi stock. */
export function singleMissingStonesText(result){
 const rows=shortageRows(result);
 const track=trackLabel(result.track);
 if(!track||!integer(result.from)||!integer(result.to)||result.to<result.from)
  throw new RangeError('Invalid single-weapon upgrade plan.');
 return [
  'Elden Ring — Smithing Stone missing-only checklist',
  'Upgrade track: '+track+' · +'+result.from+' → +'+result.to,
  '',
  ...findSection(rows),'',
  'Total missing: '+result.totalMissing+' stone(s)',
  note
 ].join('\n');
}
/** Uses aggregate shared inventory exactly once, never per weapon. */
export function combinedMissingStonesText(result){
 const rows=shortageRows(result);
 if(result.schemaVersion!==1||!Array.isArray(result.weapons)||
  result.weapons.length<1||result.weapons.length>8||
  result.weaponCount!==result.weapons.length)
  throw new RangeError('Invalid combined weapon plan.');
 const weapons=result.weapons.map((weapon,index)=>{
  const track=trackLabel(weapon.track);
  if(!track||typeof weapon.name!=='string'||!weapon.name.trim()||
   !integer(weapon.from)||!integer(weapon.to)||weapon.to<weapon.from)
   throw new RangeError('Invalid weapon in combined upgrade plan.');
  return (index+1)+'. '+weapon.name+' · '+track+
   ' · +'+weapon.from+' → +'+weapon.to;
 });
 return [
  'Elden Ring — Combined Smithing Stone missing-only checklist',
  'Planned weapons: '+result.weaponCount,
  ...weapons,'',
  'Shared inventory subtracted once.',
  ...findSection(rows),'',
  'Total missing: '+result.totalMissing+' stone(s)',
  note
 ].join('\n');
}
