const plans = {
  weapons: {
    title: 'How heavy can the replacement weapon be?',
    intro: 'For medium roll or lighter, count every equipped slot. Include the old weapon in your current load. If it stays equipped, enter zero for weight removed. Use weights in tenths.',
    fields: [['Maximum load',60],['Current load',40],['Weight removed',3],['New weapon weight',5]],
    result([max,total,old,next]) {
      if (!max || old > total) return 'Use a positive maximum and remove no more than your equipped weight.'
      const limit = Math.ceil(max * 7 / 10) - 1
      const room = limit - total + old
      const gap = next - room
      return 'New load: ' + ((total-old+next)/10).toFixed(1) + '. ' +
        (room < 0 ? 'Even an empty slot exceeds the medium-roll budget. ' : 'Maximum replacement weight: '+(room/10).toFixed(1)+'. ') +
        (gap > 0 ? 'Remove '+(gap/10).toFixed(1)+' more weight for medium roll or lighter.' : 'Within budget for medium roll or lighter.')
    }
  },
  armor: {
    title: 'Can one armor swap reach your Poise goal?',
    intro: 'Use displayed Poise without multipliers. Include the piece you are replacing in your total. Set your own target for the encounter, then check the new weight in Equip Load.',
    fields: [['Current total Poise',48],['Old piece',8],['New piece',12],['Target Poise',51]],
    result([total,old,next,target]) {
      if (old > total) return 'The old piece cannot exceed your total Poise.'
      const value = total-old+next
      return 'After swap: '+value+' Poise. '+(value<target ? 'Still short by '+(target-value)+'.' : 'Goal met with '+(value-target)+' to spare.')+' Minimum needed from this slot: '+Math.max(0,target-total+old)+'.'
    }
  },
  talismans: {
    title: 'More HP or less damage for the next hit?',
    intro: 'Compare two alternatives from full health. Use the damage you take without either talisman and the HP gain shown on your status screen. Apply the reduction only to the part of the hit it covers. This estimate ignores game rounding and other effects.',
    fields: [['Base HP',1500],['Damage covered',1200],['Other damage',400],['Extra HP from option A',100],['Reduction from option B (%)',10]],
    result([hp,covered,other,bonus,pct]) {
      if (!hp || pct>100) return 'Use positive HP and a reduction between 0 and 100%.'
      const a = 100*(hp+bonus-covered-other), b = 100*(hp-covered-other)+covered*pct
      const show = n => n>0 ? n/100+' HP left' : 'lethal (short by '+(Math.floor(-n/100)+1)+' HP to survive)'
      return 'A · Extra HP: '+show(a)+'. B · Damage reduction: '+show(b)+'.'
    }
  },
  spells: {
    title: 'How many complete spell combos fit before a flask?',
    intro: 'Budget one opening cast, then repeat a two-spell combo. Reserve FP for an emergency skill. Use the costs after any modifiers, with no FP recovery.',
    fields: [['Current FP',120],['Opener cost',20],['First spell',12],['Second spell',18],['Reserved FP',15]],
    result([fp,start,a,b,reserve]) {
      const budget=fp-start-reserve
      if (!a || !b) return 'Enter a positive cost for both spells.'
      if (budget<0) return 'Need '+(-budget)+' more FP for the opener and reserve alone.'
      const count=Math.floor(budget/(a+b)), spare=budget%(a+b)
      return count+' complete combos. '+(reserve+spare)+' FP left including the reserve. Another combo needs '+(a+b-spare)+' more FP to preserve that reserve.'
    }
  }
}

export function answer(key,values) {
  const scale=key==='weapons'?10:1
  const numbers=values.map(v=>Number(v)*scale)
  if (values.some(v=>String(v).trim()==='') || numbers.some(n=>!Number.isInteger(n)||n<0||n>99999*scale))
    return 'Fill in every field with '+(scale===10?'weights in tenths':'whole numbers')+' from 0 to 99999.'
  return plans[key].result(numbers)
}

export function compareRows(key,values) {
  const plan=plans[key]
  if (!plan || values.length!==plan.fields.length) return []
  const scale=key==='weapons'?10:1
  if (values.some(v=>String(v).trim()===''||!Number.isInteger(Number(v)*scale)||v<0||v>99999)) return []
  const [a,b,c,d,e]=values.map(Number)
  if ((key==='weapons' && (!a || c>b)) || (key==='armor' && b>a) ||
      (key==='talismans' && (!a || e>100)) || (key==='spells' && (!c || !d))) return []
  switch (key) {
    case 'weapons': return [['Before',b],['After',Math.round((b-c+d)*10)/10],['Heavy at',Math.round(a*70)/100]]
    case 'armor': return [['Current Poise',a],['After swap',a-b+c],['Target',d]]
    case 'talismans': return [['Extra HP gained',d],['Damage prevented',b*e/100]]
    case 'spells': {
      const spent=c+d ? Math.max(0,Math.floor((a-b-e)/(c+d)))*(c+d) : 0
      return [['Available FP',a],['Opener',b],['Full combos',spent],['Reserved',e],['FP short for opener + reserve',Math.max(0,b+e-a)]].filter(([,v],i)=>i<4||v)
    }
    default: return []
  }
}

function draw(box,key,values) {
  const rows=compareRows(key,values)
  const max=Math.max(1,...rows.map(row=>row[1]))
  const chart=box.querySelector('[data-chart]')
  chart.replaceChildren()
  for (const [name,value] of rows) {
    const label=document.createElement('label')
    label.style.cssText='display:block;margin:.65rem 0;line-height:1.5'
    label.textContent=name+' · '+value
    const meter=document.createElement('meter')
    meter.max=max
    meter.value=value
    meter.style.cssText='display:block;width:100%;height:1rem'
    label.append(meter)
    chart.append(label)
  }
}

export function renderDecision(key) {
  const p=plans[key]
  if (!p?.fields) return ''
  const inputs=p.fields.map(([name,value])=>'<label>'+name+'<input type="number" min="0" max="99999" step="'+(key==='weapons'?'0.1':'1')+'" value="'+value+'"></label>').join('')
  return '<section class="panel hub-panel" id="decision" data-decision="'+key+'"><h2>'+p.title+'</h2><p>'+p.intro+'</p><div class="hub-controls">'+inputs+'</div><p role="status" aria-live="polite">'+answer(key,p.fields.map(f=>f[1]))+'</p><div data-chart></div></section><script type="module" src="../src/gear-decisions.mjs"></script>'
}

if (typeof document !== 'undefined') {
  const box=document.querySelector('[data-decision]')
  if (box) {
    const refresh=()=>{
      const values=Array.from(box.querySelectorAll('input'),el=>el.value)
      box.querySelector('[role="status"]').textContent=answer(box.dataset.decision,values)
      draw(box,box.dataset.decision,values)
    }
    window.addEventListener('pageshow',refresh)
    box.addEventListener('input',refresh)
    refresh()
  }
}
