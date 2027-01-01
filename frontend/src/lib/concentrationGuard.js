// TomoForge's approved play safeguard: an intentional new concentration
// must not silently end an existing one. The player can terminate the
// current effect without an action, then perform the new action normally.
export function concentrationStartBlock(a){
 const rows=a?.effetti_attivi;
 if(rows!=null&&!Array.isArray(rows))return 'Registro concentrazione non riconosciuto.';
 return rows?.some(r=>r?.concentration===true)?'Concentrazione già occupata: terminala prima del lancio o privilegio.':'';
}
export function requireFreeConcentration(a){const reason=concentrationStartBlock(a);if(reason)throw Error(reason);}

// A real rest advances an already active finite concentration by its known
// elapsed rounds. Some special features have already aged or removed their
// own effect; use the lesser remaining time rather than aging twice.
export function restConcentrationPatch(a,delta,rounds){
 if(!Number.isInteger(rounds)||rounds<1||!Array.isArray(a?.effetti_attivi))return {};
 const old=a.effetti_attivi.find(r=>r?.concentration===true&&r.mode==='rounds'&&Number.isInteger(r.remaining_rounds)&&r.remaining_rounds>0);
 if(!old)return {};
 const rows=delta.effetti_attivi??a.effetti_attivi;if(!Array.isArray(rows))return {};
 const current=rows.find(r=>r?.id===old.id&&r.concentration===true);
 if(!current)return rows.some(r=>r?.concentration)?{}:{prove_concentrazione:[]};
 if(current.mode!=='rounds'||!Number.isInteger(current.remaining_rounds))return {};
 const remaining=Math.min(current.remaining_rounds,old.remaining_rounds-rounds);
 if(remaining<=0)return {effetti_attivi:rows.filter(r=>r!==current),prove_concentrazione:[]};
 return remaining===current.remaining_rounds?{}:{effetti_attivi:rows.map(r=>r===current?{...r,remaining_rounds:remaining}:r)};
}
