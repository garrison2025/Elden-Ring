import {calculateManualDamage} from './damage-reference-model.mjs';
// Community rounded table, https://eldenring.wiki.gg/wiki/Scadutree_Fragment
export const BLESSING=Object.freeze([1,1.10,1.20,1.25,1.30,1.35,1.42,1.50,1.55,1.60,1.65,1.75,1.85,1.87,1.90,1.92,1.95,1.97,2,2.02,2.05]);
export const BLESSING_RECEIVED=Object.freeze([1,.909,.833,.8,.769,.740,.701,.666,.645,.625,.606,.571,.540,.533,.526,.519,.512,.506,.5,.493,.487]);
export function compareScadutreeBlessing(input,{level,inRealm,damageReceived}={}){
 if(!Number.isInteger(level)||level<0||level>20||typeof inRealm!=='boolean'||!Number.isFinite(damageReceived)||damageReceived<0||damageReceived>1000000)throw new RangeError('Enter level 0–20, Realm of Shadow context and nonnegative incoming damage.');
 const base=calculateManualDamage(input),attackFactor=inRealm?BLESSING[level]:1,receivedFactor=inRealm?BLESSING_RECEIVED[level]:1;
 const withBlessing=calculateManualDamage({...input,scenarioPreDefenseFactor:attackFactor});
 return {level,inRealm,attackFactor,receivedFactor,base:base.damagePerHit,withBlessing:withBlessing.damagePerHit,received:damageReceived*receivedFactor,gameClientVerified:false};
}
