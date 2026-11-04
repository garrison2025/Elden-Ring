/** Actual community candidate names, optional player-set stats; NO AR or upgrades. */
const fail=s=>{throw new RangeError(s)};
const namesOk=a=>Array.isArray(a)&&a.length>=2&&a.length<=4&&
 a.every(s=>typeof s==='string'&&s===s.trim()&&s.length>=1&&s.length<=100&&
 !/[<>\u0000-\u001f\u007f]/.test(s))&&
 new Set(a.map(s=>s.toLocaleLowerCase('en'))).size===a.length;
const statsOk=a=>Array.isArray(a)&&a.length===5&&a.every(n=>Number.isInteger(n)&&n>=1&&n<=99);
export function makeWeaponCompareCandidatesUrl(names,stats=null){
 if(!namesOk(names))fail('Choose 2–4 distinct actual catalog names.');
 if(stats!==null&&!statsOk(stats))fail('Optional character stats must be five chosen integers 1–99.');
 const p=new URLSearchParams();p.set('prefill','1');
 for(const name of names)p.append('candidate',name);
 if(stats!==null)p.set('player',stats.join(','));
 const url='../weapon-compare/?'+p;
 if(url.length>1100)fail('Candidate link too long.');
 return url;
}
export function parseWeaponCompareCandidates(search){
 const invalid={status:'invalid',names:[],stats:null};
 if(typeof search!=='string'||search.length>1100)return invalid;
 const p=new URLSearchParams(search);
 if(!p.has('prefill')&&!p.has('candidate'))return {status:'none',names:[],stats:null};
 const names=p.getAll('candidate'),raw=p.getAll('player');
 if(p.getAll('prefill').length!==1||p.get('prefill')!=='1'||
  [...p.keys()].some(k=>!['prefill','candidate','player'].includes(k))||
  !namesOk(names)||raw.length>1)return invalid;
 if(!raw.length)return {status:'ready',names,stats:null};
 if(!/^(?:[1-9]|[1-9][0-9])(?:,(?:[1-9]|[1-9][0-9])){4}$/.test(raw[0]))return invalid;
 const stats=raw[0].split(',').map(Number);
 return statsOk(stats)?{status:'ready',names,stats}:invalid;
}
