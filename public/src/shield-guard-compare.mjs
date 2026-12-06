export const GUARD_CHANNELS=Object.freeze(['physical','magic','fire','lightning','holy']);
const fail=m=>{throw new RangeError(m)};
const num=(x,label,max)=>{if((typeof x!=='number'&&typeof x!=='string')||!String(x).trim()||!/^\d+(?:\.\d{1,3})?$/.test(String(x).trim()))fail(label+' requires a nonnegative decimal.');const v=Number(x);if(!Number.isFinite(v)||v<0||v>max)fail(label+' out of range.');return v;};
const round=n=>Math.round(n*1e6)/1e6;
/** Compare successful-block arithmetic only, NOT complete damage or stamina
 * mechanics. The input damage is explicitly the pre-guard channel amount. */
export function compareShieldGuard({shields,attack,staminaDamage,availableStamina}={}){
 if(!Array.isArray(shields)||shields.length<2||shields.length>4||!attack||typeof attack!=='object')fail('Provide 2–4 shields and five damage channels.');
 const incoming=Object.fromEntries(GUARD_CHANNELS.map(k=>[k,num(attack[k],k,100000)]));
 const loss=num(staminaDamage,'Pre-guard stamina damage',100000),stamina=num(availableStamina,'Available stamina',10000);
 const rows=shields.map((s,i)=>{
  if(!s||typeof s.name!=='string'||!s.name.trim()||s.name.length>100||!s.negation)fail('Each shield needs a name and five guard percentages.');
  const boost=num(s.guardBoost,'Guard boost',100),weight=num(s.weight,'Weight',999);
  const perChannel=Object.fromEntries(GUARD_CHANNELS.map(k=>[k,round(incoming[k]*(1-num(s.negation[k],k+' guard negation',100)/100))]));
  const staminaCost=round(loss*(1-boost/100));
  return {name:s.name.trim(),weight,guardBoost:boost,perChannel,modeledChip:round(Object.values(perChannel).reduce((a,b)=>a+b,0)),
   staminaCost,staminaRemaining:round(stamina-staminaCost),staminaExhausted:staminaCost>=stamina,gameClientVerified:false};
 });
 return {rows,note:'Manual successful-block preview. Guard Boost reduces incoming stamina damage by its percentage. HP chip is only the supplied channel amount times remaining guard percentage; actual defense, unblockable moves, guard breaks, timing, buffs and rounding are not simulated.'};
}
