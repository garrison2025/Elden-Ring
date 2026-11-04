/**
 * SOURCE-DERIVED v1.17 catalyst status scaling, not a current-game client
 * golden or a damage/heal/spell-family model.
 *
 * Independent implementation of the upstream public MIT-authored algorithm:
 * ThomasJClark/elden-ring-weapon-calculator @ pinned v1.17 commit.
 * Its data are NOT bundled here; the browser downloads the pinned 3296-variant
 * source ONLY following an explicit user click and schema validation.
 *
 * Public source table displays spellScaling[HOLY=4] for incantation tools and
 * spellScaling[MAGIC=1] for sorcery tools. It floors +1e-9 for display.
 */
export const CATALYST_SCALE_ATTRIBUTES=Object.freeze(['str','dex','int','fai','arc']);
const TYPES=Object.freeze({
 'Sacred Seal':Object.freeze({kind:'incantation',flag:'incantationTool',type:'4',label:'Incant Scaling'}),
 'Glintstone Staff':Object.freeze({kind:'sorcery',flag:'sorceryTool',type:'1',label:'Sorcery Scaling'})
});
const fail=message=>{throw new RangeError(message);};
const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const pairs=(entries,label)=>{
 if(!Array.isArray(entries)||entries.length>5)fail('Unexpected '+label+' source attributes.');
 const values={};
 for(const pair of entries){
  if(!Array.isArray(pair)||pair.length!==2||
     !CATALYST_SCALE_ATTRIBUTES.includes(pair[0])||Object.hasOwn(values,pair[0])||
     !Number.isFinite(pair[1])||pair[1]<0)
   fail('Malformed '+label+' source attribute.');
  values[pair[0]]=pair[1];
 }
 return values;
};
function evaluateStage(stages,stat){
 if(!Array.isArray(stages)||stages.length<2||stages.length>50)
  fail('Pinned correction graph is absent or malformed.');
 for(let i=1;i<stages.length;i++){
  const prev=stages[i-1],next=stages[i];
  if(!object(prev)||!object(next)||!Number.isFinite(prev.maxVal)||
   !Number.isFinite(prev.maxGrowVal)||!Number.isFinite(prev.adjPt)||
   !Number.isFinite(next.maxVal)||!Number.isFinite(next.maxGrowVal)||
   next.maxVal<=prev.maxVal)
   fail('Malformed pinned correction-graph segment.');
  if(stat>next.maxVal&&i<stages.length-1)continue;
  let ratio=Math.max(0,Math.min(1,
   (stat-prev.maxVal)/(next.maxVal-prev.maxVal)));
  if(prev.adjPt>0)ratio=ratio**prev.adjPt;
  else if(prev.adjPt<0)ratio=1-(1-ratio)**(-prev.adjPt);
  const result=prev.maxGrowVal+(next.maxGrowVal-prev.maxGrowVal)*ratio;
  if(!Number.isFinite(result))fail('Correction graph is not finite.');
  return result;
 }
 fail('Cannot evaluate pinned correction graph.');
}
export function inspectPinnedV117Catalyst(root,{
 name,family,stats5,reinforcement
}={}){
 if(!object(root)||!Array.isArray(root.weapons)||!object(root.reinforceTypes)||
    !object(root.calcCorrectGraphs)||!object(root.attackElementCorrects))
  fail('Pinned source is not a supported regulation object.');
 const method=TYPES[family];
 if(!method||typeof name!=='string'||!name.trim()||name.length>120)
  fail('Choose one known source-scoped Sacred Seal or Glintstone Staff.');
 if(!Array.isArray(stats5)||stats5.length!==5||
  stats5.some(n=>!Number.isInteger(n)||n<1||n>99))
  fail('Five exact player stats STR/DEX/INT/FAI/ARC (1–99) required.');
 if(!Number.isInteger(reinforcement)||reinforcement<0||reinforcement>25)
  fail('Choose a whole upgrade level 0–25.');
 // Name case differences exist between the local historic catalog and
 // upstream item labels (e.g. "Staff Of Loss"). Case-fold only a FULL exact
 // item name, and reject ambiguous matches rather than guessing aliases.
 const key=name.trim().toLocaleLowerCase('en-US');
 const candidates=root.weapons.filter(w=>typeof w.name==='string'&&
  w.name.toLocaleLowerCase('en-US')===key&&w[method.flag]===true);
 if(candidates.length!==1)fail('Catalyst absent/ambiguous in pinned v1.17 source.');
 const item=candidates[0];
 if(!object(item.requirements))fail('Unspecified source requirements.');
 const required=CATALYST_SCALE_ATTRIBUTES.map(k=>item.requirements[k]??0);
 if(required.some(v=>!Number.isInteger(v)||v<0||v>99))
  fail('Malformed source catalyst attribute requirement.');
 const missing=CATALYST_SCALE_ATTRIBUTES.map((k,i)=>({
  attribute:k.toUpperCase(),points:Math.max(0,required[i]-stats5[i])
 })).filter(x=>x.points>0);
 // Source calculator uses a specific ineffective-attribute penalty, but its
 // result is NOT a trustworthy playable-catalyst scaling. Fail closed.
 if(missing.length)return Object.freeze({
  status:'UNMET_REQUIREMENTS',name,family,reinforcement,scaling:null,
  missing:Object.freeze(missing.map(x=>Object.freeze(x))),
  warning:'Catalyst requirements unmet under the pinned source; penalty is deliberately not projected into a playable Incant/Sorcery Scaling.'
 });
 const reinforcementLevels=root.reinforceTypes[String(item.reinforceTypeId)];
 if(!Array.isArray(reinforcementLevels)||reinforcementLevels.length<1||
    reinforcementLevels.length>26)
  fail('Missing source catalyst reinforcement series.');
 if(reinforcement>=reinforcementLevels.length)
  fail('Upgrade level is not available for this catalyst. Do not use +25 for a +10 somber tool.');
 const level=reinforcementLevels[reinforcement];
 if(!object(level)||!object(level.attributeScaling))
  fail('Source catalyst upgrade attribute scaling is unknown.');
 const corrections=root.attackElementCorrects[String(item.attackElementCorrectId)];
 const channel=corrections?.[method.type];
 if(!object(channel)||!Object.keys(channel).length||
    Object.keys(channel).some(k=>!CATALYST_SCALE_ATTRIBUTES.includes(k)))
  fail('Unsupported source catalyst attack-element attribute rules.');
 const original=pairs(item.attributeScaling,'base');
 const graphId=item.calcCorrectGraphIds?.[method.type]??0;
 const stages=root.calcCorrectGraphs[String(graphId)];
 let factor=1;
 const contributions=[];
 for(const [i,attribute] of CATALYST_SCALE_ATTRIBUTES.entries()){
  const ratio=channel[attribute];
  if(ratio===undefined||ratio===false||ratio===0)continue;
  if(ratio!==true&&(!Number.isFinite(ratio)||ratio<=0))
   fail('Unsupported cross-attribute correction rule.');
  const base=original[attribute];
  const upgraded=level.attributeScaling[attribute];
  if(!Number.isFinite(base)||base<=0||!Number.isFinite(upgraded)||upgraded<0)
   fail('Missing source scaling coefficient for '+attribute.toUpperCase()+'.');
  const adjusted=ratio===true?base*upgraded:
   (ratio*base*upgraded)/base;
  const curve=evaluateStage(stages,stats5[i]);
  const contribution=curve*adjusted;
  if(!Number.isFinite(contribution)||contribution<0)
   fail('Invalid source catalyst scaling contribution.');
  factor+=contribution;
  contributions.push(Object.freeze({
   attribute:attribute.toUpperCase(),playerStat:stats5[i],
   correctionGraph:curve,baseCoefficient:base,
   upgradeFactor:upgraded,elementCorrection:ratio,
   contribution
  }));
 }
 if(!contributions.length)fail('No supported scaling attributes for this catalyst channel.');
 const raw=100*factor;
 if(!Number.isFinite(raw)||raw<0||raw>9999)
  fail('Catalyst scaling outside supported source range.');
 // IMPORTANT: this is the public weapon-calculator table display, not an
 // assertion of how a newer actual game patch rounds its own UI or damage.
 const displayed=Math.floor(raw+1e-9);
 return Object.freeze({
  status:'PINNED_V117_SOURCE_DERIVED',name,family,reinforcement,
  sourceType:method.kind,sourceDamageChannel:method.type,
  label:method.label,
  sourceVariantCount:root.weapons.length,
  upgradeMax:reinforcementLevels.length-1,
  stats5:Object.freeze([...stats5]),
  scaling:displayed,rawScaling:raw,
  contributions:Object.freeze(contributions),
  gameClientVerified:false,individualSameInputSiteVerified:false,
  damageOrHealVerified:false,
  warning:'Derived strictly from the user-loaded pinned v1.17 public regulation parameters and open-source calculator math. Not game-client-verified for Regulation 1.17.3, not a current-patch build recommendation, and NOT incantation/sorcery damage, healing, special catalyst passive boosts or full dual-scaling spell behavior.'
 });
}

/**
 * Compare two same-family, independent pinned-v1.17 source calculations.
 * Differences are source-derived status scaling only, not 1.17.3 damage,
 * heal output, school bonuses, or a gameplay tier ranking.
 */
export function comparePinnedV117Catalysts(root,choiceA,choiceB){
 if(!choiceA||!choiceB||choiceA.family!==choiceB.family)
  fail('Only two catalysts of the same source family can be compared.');
 const a=inspectPinnedV117Catalyst(root,choiceA);
 const b=inspectPinnedV117Catalyst(root,choiceB);
 if(a.scaling===null||b.scaling===null)
  return Object.freeze({status:'REQUIREMENTS_UNMET',a,b,difference:null,relativePercent:null});
 if(a.name===b.name&&a.reinforcement===b.reinforcement)
  fail('Select a different catalyst or reinforcement for a meaningful comparison.');
 const difference=b.scaling-a.scaling;
 const relativePercent=Math.round((b.scaling/a.scaling-1)*10000)/100;
 return Object.freeze({
  status:'PINNED_V117_SOURCE_DERIVED_COMPARISON',a,b,difference,
  relativePercent,gameClientVerified:false,
  note:'B − A compares floored pinned v1.17 source-model scaling values for one identical character and the specified separate reinforcement levels. It does NOT compare spell damage, passive bonuses, healing, current patch performance or gameplay ranking.'
 });
}
