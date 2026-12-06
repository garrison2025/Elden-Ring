import {inspectPinnedV117Catalyst} from './v117-catalyst-scaling.mjs';
// The established catalyst model provides MAGIC channel displayed scaling.
// It does not establish physical spell scaling or any staff passive.
export function deriveProjectileMagicScaling(root,{staff,stats5,reinforcement}={}){
 const result=inspectPinnedV117Catalyst(root,{name:staff,family:'Glintstone Staff',stats5,reinforcement});
 if(result.scaling===null)throw new RangeError('Catalyst requirements unmet: '+result.missing.map(x=>x.attribute+' +'+x.points).join(', '));
 return {magicScaling:result.scaling,staff:result.name,reinforcement:result.reinforcement,
 stats5:[...result.stats5],gameClientVerified:false,physicalScaling:null};
}
