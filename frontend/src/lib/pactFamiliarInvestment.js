import {knownInvocations} from './warlockInvocations';
import {activePolymorph} from './shapechanger';
// Tasha p.74: these benefits belong to the actually invested familiar, not
// every creature just because its caster knows the invocation.
export function familiarInvestmentActive(a,refs=[]){
 if(activePolymorph(a)||!knownInvocations(a,refs).includes('investment-chain'))return false;
 const wild=a.compagno_selvatico_gioco,f=wild??a.suppliche_azioni_gioco?.familiar;
 return Boolean(f&&['fly','swim'].includes(f.movement)&&(wild?wild.present:(f.presence??'present')==='present'));
}
// Losing the invocation removes only its augmentation; the familiar itself
// was summoned by Find Familiar and must not disappear or keep the bonus.
export function retireFamiliarInvestment(a){
 const s=a.suppliche_azioni_gioco,w=a.compagno_selvatico_gioco;
 const retire=f=>({...f,movement:null,pendingAttack:null});
 return {...(s?.familiar?{suppliche_azioni_gioco:{...s,familiar:retire(s.familiar)}}:{}),...(w?{compagno_selvatico_gioco:retire(w)}:{})};
}
