import {gameClassContexts,classIncapacitated,classFeatures,featurePool,adjustClassPool,classSlotRows} from './classFeatures';
import {turnState,actionBlock,consumeTurnAction} from './turnActions';
import {activePolymorph} from './shapechanger';
import {activeWildForm} from './wildShapeRules';
import {equipmentState} from './characterEquipment';
import {ownedWeapons} from './classPlayCatalog';
import {changeVitals} from './characterPlay';
import {resolveDamageEvent} from './advancedClassRules';
import {normalizeRuleName as norm} from './transformationState';
// 2014 rules, owner's Tasha original pp.25–26 (physical 26–27).
const wildSubs=['cammino della magia selvaggia','path of wild magic'];
export const wildBarbarian=(a,refs=[])=>{if(!wildSubs.includes(norm(a.sottoclasse))&&!(Array.isArray(a.livelli_classi)&&a.livelli_classi.some(r=>wildSubs.includes(norm(r?.sottoclasse)))))return null;return gameClassContexts(a,refs).find(c=>c.id==='barbarian'&&c.edition==='2014'&&wildSubs.includes(c.sub)&&c.level>=3)??null;};
const int=(v,min,max)=>String(v??'').trim()!==''&&Number.isInteger(Number(v))&&Number(v)>=min&&Number(v)<=max?Number(v):null;
const text=v=>typeof v==='string'&&v.trim().length>0&&v.trim().length<=100;
const dist=(v,max)=>String(v??'').trim()!==''&&Number.isFinite(Number(v))&&Number(v)>=0&&Number(v)<=max;
const empty=()=>({version:1,surge:null,awarenessUntil:null,bolstered:[],restored:[],spirits:[],serial:0,trigger:null,last:null});
const raging=a=>Boolean(a.privilegi_classe_gioco?.active?.rage&&!activePolymorph(a)&&!activeWildForm(a));
const able=a=>!classIncapacitated(a)&&!activePolymorph(a)&&!activeWildForm(a);
export const wildBarbSurgeNames={1:'Viticci necrotici',2:'Teletrasporto',3:'Spirito esplosivo',4:'Arma permeata',5:'Risposta di forza',6:'Luci protettive',7:'Terreno ostile',8:'Luce accecante'};
const targetName=r=>r?.self===true?'Me stesso':r?.target?.trim();
const safeLast=v=>v==null||typeof v==='object'&&!Array.isArray(v)&&['targets','explosion'].every(k=>v[k]===undefined||Array.isArray(v[k])&&v[k].length<=30&&v[k].every(r=>r&&text(r.name)&&Number.isInteger(r.save)&&Number.isInteger(r.dc)&&Number.isInteger(r.damage)&&r.damage>=0));
const recipient=r=>r&&typeof r.self==='boolean'&&text(r.target)&&(r.self?r.target==='Me stesso':norm(r.target)!=='me stesso');
export function wildBarbState(a){
 const s=a.magia_selvaggia_barbaro_gioco;if(s==null)return empty();
 if(s.version!==1||!safeLast(s.last)||s.surge!==null&&(!Number.isInteger(s.surge.effect)||s.surge.effect<1||s.surge.effect>8||!Number.isInteger(s.surge.round)||s.surge.round<1||s.surge.effect===4&&(!text(s.surge.weapon?.id)||!text(s.surge.weapon?.name)||s.surge.weapon.thrownRound!==undefined&&int(s.surge.weapon.thrownRound,1,999999)===null))||s.awarenessUntil!==null&&(!Number.isInteger(s.awarenessUntil)||s.awarenessUntil<1)||!Array.isArray(s.bolstered)||s.bolstered.length>40||s.bolstered.some(r=>!recipient(r)||int(r.remaining,1,100)===null)||!Array.isArray(s.restored)||s.restored.length>40||s.restored.some(r=>!recipient(r))||!Array.isArray(s.spirits)||s.spirits.length>10||s.spirits.some(r=>!Number.isInteger(r.id)||!text(r.target)||!text(r.position)||!['flumph','pixie'].includes(r.form)||!Number.isInteger(r.round)||r.round<1)||int(s.serial,0,999999)===null||s.trigger!==null&&(!['damage','save'].includes(s.trigger.kind)||!Number.isInteger(s.trigger.round)||s.trigger.round<1))throw Error('Registro Magia Selvaggia del Barbaro non riconosciuto.');
 return s;
}
const statePatch=s=>({magia_selvaggia_barbaro_gioco:s});
export function wildBarbDC(a){const l=int(a.livello,1,20),con=int(a.cos,1,30);return l===null||con===null?null:8+2+Math.floor((l-1)/4)+Math.floor((con-10)/2);}
export function wildBarbActive(a,refs=[]){return a.magia_selvaggia_barbaro_gioco?.surge&&raging(a)&&wildBarbarian(a,refs)?wildBarbState(a).surge:null;}
export function wildBarbRoll(a,{dice=[],choice}={},refs=[]){
 const c=wildBarbarian(a,refs),count=c?.level>=14?2:1;
 if(!c||!Array.isArray(dice)||dice.length!==count||dice.some(n=>int(n,1,8)===null))throw Error('Registra '+count+' risultati reali del d8.');
 const rolls=dice.map(Number),valid=count===2&&rolls[0]===rolls[1]?[1,2,3,4,5,6,7,8]:[...new Set(rolls)];
 const effect=valid.length===1?valid[0]:int(choice,1,8);
 if(!valid.includes(effect)||choice!=null&&String(choice).trim()!==''&&Number(choice)!==effect)throw Error('Scegli uno dei due risultati; con due risultati uguali puoi scegliere qualsiasi effetto.');
 return {effect,rolls,dc:wildBarbDC(a)};
}
export function wildBarbArmor(a,refs=[]){return wildBarbActive(a,refs)?.effect===6?1:0;}
const held=(a,w)=>{const eq=equipmentState(a);return ['main','off'].some(k=>eq[k]?.type==='weapon'&&(eq[k].reference_id===w.id||eq[k].card_id===w.id||norm(eq[k].name)===norm(w.name)))||Boolean(w.pactWeapon&&['main','off'].includes(w.pactSlot));};
export function wildBarbHeldWeapons(a,catalog,refs=[]){const c=wildBarbarian(a,refs);return c&&catalog?.edition==='2014'?ownedWeapons(a,catalog,c).filter(w=>held(a,w)):[];}
export function wildBarbWeaponUnavailable(a,w,refs=[]){const surge=wildBarbActive(a,refs);return Boolean(w&&surge?.effect===4&&surge.weapon.id===w.id&&surge.weapon.thrownRound===turnState(a).round);}
export function wildBarbThrow(a,w,mode,refs=[]){if(!w?.wildBarbInfused||mode!=='ranged')return {};const s=wildBarbState(a);if(s.surge?.weapon?.id!==w.id||wildBarbWeaponUnavailable(a,w,refs))throw Error('Arma permeata: torna a fine turno, non può essere lanciata di nuovo ora.');return statePatch({...s,surge:{...s.surge,weapon:{...s.surge.weapon,thrownRound:turnState(a).round}}});}
export function wildBarbInfusedWeapon(a,w,refs=[]){const s=wildBarbActive(a,refs);if(s?.effect!==4||!w||s.weapon.id!==w.id||!held(a,w))return w;return {...w,damageType:'forza',light:true,thrown:true,magical:true,wildBarbInfused:true,properties:[w.properties,'leggera','da lancio (6/18 m)'].filter(Boolean).join(', ')};}
function saveTargets(rows,range,dc,{visible=false,other=false,maximum=30}={}){
 if(dc===null||!Array.isArray(rows)||rows.length>maximum||rows.some(r=>!text(r.name)||!dist(r.distance,range)||visible&&r.visible!==true||other&&r.self===true||r.self===true&&norm(r.name)!=='me stesso'||r.self!==true&&norm(r.name)==='me stesso'||int(r.save,-30,99)===null)||new Set(rows.map(r=>norm(r.name))).size!==rows.length)throw Error('Registra creature distinte, distanza effettiva e TS totale valido per ciascuna.');
 return rows.map(r=>({name:r.name.trim(),self:r.self===true,distance:Number(r.distance),save:Number(r.save),dc,success:Number(r.save)>=dc}));
}
function effectPlan(a,s,roll,input={},refs=[],catalog){
 const round=turnState(a).round,effect=roll.effect,dc=roll.dc;let next={...s,surge:{effect,round},trigger:null},patch={},last={effect,round,rolls:roll.rolls??[],dc};
 if(effect===1){const rows=saveTargets(input.targets??[],9,dc,{visible:true}),die=rows.some(r=>!r.success)?int(input.damage,1,12):null,temp=int(input.temporary,1,12);
  if(rows.some(r=>!r.success)&&die===null||temp===null)throw Error('Viticci: registra il d12 di danno in caso di TS falliti e il d12 separato di PF temporanei.');
  const existing=int(a.pf_temporanei??0,0,9999);if(existing===null||existing>0&&!['keep','replace'].includes(input.tempChoice))throw Error('Scegli se conservare o sostituire i PF temporanei già presenti.');
  const self=rows.find(r=>r.self&&!r.success);if(self&&self.distance!==0)throw Error('Per te stesso la distanza dei viticci è zero.');
  if(!self&&(!existing||input.tempChoice==='replace'))Object.assign(patch,changeVitals(a,'temporary',temp,{sourceRefs:refs}));
  last={...last,targets:rows.map(r=>({...r,damage:r.success?0:die,type:'necrotico'})),temporary:temp,kept:existing>0&&input.tempChoice==='keep',...(self?{pendingSelf:{damage:die,tempChoice:input.tempChoice??'replace'}}:{})};
 }else if(effect===2){if(!text(input.destination)||!dist(input.distance,9)||input.visible!==true||input.free!==true)throw Error('Teletrasporto: registra spazio libero e visibile entro 9 m.');last={...last,destination:input.destination.trim(),distance:Number(input.distance)};
 }else if(effect===3){if(!text(input.target)||!dist(input.distance,9)||input.visible!==true||!text(input.position)||!dist(input.fromTarget,1.5)||input.free!==true||!['flumph','pixie'].includes(input.form)||s.spirits.length>=10)throw Error('Spirito: creatura visibile entro 9 m, spazio libero entro 1,5 m da essa e aspetto dello spirito.');
  const pending={id:s.serial+1,target:input.target.trim(),position:input.position.trim(),form:input.form,round};next={...next,serial:pending.id,spirits:[...s.spirits,pending]};last={...last,spirit:pending};
 }else if(effect===4){const w=wildBarbHeldWeapons(a,catalog,refs).find(r=>r.id===input.weapon);if(!w)throw Error('Arma permeata: scegli un’arma effettivamente impugnata.');next.surge.weapon={id:w.id,name:w.name};last={...last,weapon:w.name};
 }else if(effect===8){const rows=saveTargets([input.target],9,dc,{visible:true,other:true,maximum:1}),target=rows[0],die=target.success?null:int(input.damage,1,6);if(!target.success&&die===null)throw Error('Luce accecante: registra il d6 radioso dopo il TS fallito.');last={...last,target:{...target,damage:target.success?0:die,type:'radioso',blindedUntil:target.success?null:round+1}};
 }
 return {...patch,...statePatch({...next,last})};
}
export function wildBarbRageStart(a,input={},refs=[]){if(!wildBarbarian(a,refs))return {};const s=wildBarbState(a),roll=wildBarbRoll(a,input,refs);return effectPlan(a,s,roll,input,refs,input.catalog);}
// The surge's own damage resolves after the rage action and before temporary
// hit points; use the actual damage engine (resistance, wards, incapacitation).
export function finalizeWildBarbSelf(a,refs=[],dynamic,catalog){
 const s=wildBarbState(a),pending=s.last?.pendingSelf;if(!pending)return {};
 const result=resolveDamageEvent(a,{amount:pending.damage,kind:'other',type:'Necrotico'},refs,dynamic,catalog),working={...a,...result.patch},after=wildBarbState(working),temp=Number(working.pf_temporanei??0),keep=temp>0&&pending.tempChoice==='keep',last={...after.last,kept:keep,targets:after.last.targets.map(r=>r.self?{...r,actualDamage:result.damage}:r)};delete last.pendingSelf;
 return {...result.patch,...(!keep?changeVitals(working,'temporary',after.last.temporary,{sourceRefs:refs}):{}),...statePatch({...after,last})};
}
export function wildBarbRepeat(a,input={},refs=[]){const s=wildBarbActive(a,refs);if(!s||![2,3,8].includes(s.effect)||!able(a)||actionBlock(a,'bonus'))throw Error('Questo effetto non può essere ripetuto ora come azione bonus.');return {...consumeTurnAction(a,'bonus'),...effectPlan(a,wildBarbState(a),{effect:s.effect,dc:wildBarbDC(a)},input,refs,input.catalog)};}
export function wildBarbSpiritEnd(a,{id,targets=[],damage}={},refs=[]){
 const s=wildBarbState(a),p=s.spirits.find(r=>r.id===Number(id));if(!wildBarbarian(a,refs)||!p)throw Error('Nessuno spirito da risolvere a fine turno.');
 const rows=saveTargets(targets,1.5,wildBarbDC(a)),die=rows.some(r=>!r.success)?int(damage,1,6):null;if(rows.some(r=>!r.success)&&die===null)throw Error('Esplosione: indica il d6 da forza dopo un TS fallito.');
 const patch=statePatch({...s,spirits:s.spirits.filter(r=>r.id!==p.id),last:{effect:3,round:turnState(a).round,spirit:p,explosion:rows.map(r=>({...r,damage:r.success?0:die,type:'forza'}))}}),self=rows.find(r=>r.self&&!r.success);
 if(!self)return patch;const result=resolveDamageEvent({...a,...patch},{amount:die,kind:'dex-failure',type:'Forza'},refs),after=wildBarbState({...a,...patch,...result.patch});return {...patch,...result.patch,...statePatch({...after,last:{...after.last,explosion:after.last.explosion.map(r=>r.self?{...r,actualDamage:result.damage}:r)}})};
}
export function wildBarbSpiritPending(a){return Boolean(a.magia_selvaggia_barbaro_gioco?.spirits?.length&&wildBarbState(a).spirits.length);}
export function wildBarbAwareness(a,refs=[]){
 const c=wildBarbarian(a,refs),s=wildBarbState(a),f=classFeatures(a,refs).find(r=>r.id==='wild-barb-awareness'),pool=f?featurePool(a,f):null;
 if(!c||!pool?.available||!able(a)||actionBlock(a,'action'))throw Error('Consapevolezza Magica: azione e utilizzo disponibili.');
 return {...consumeTurnAction(a,'action'),...adjustClassPool(a,f,1),...statePatch({...s,awarenessUntil:turnState(a).round+1})};
}
export function wildBarbBolster(a,input={},refs=[]){
 const c=wildBarbarian(a,refs),s=wildBarbState(a),f=classFeatures(a,refs).find(r=>r.id==='wild-barb-bolster'),pool=f?featurePool(a,f):null,name=targetName(input);
 if(c?.level<6||!pool?.available||!able(a)||actionBlock(a,'action')||typeof input.self!=='boolean'||!text(name)||!input.self&&(input.touched!==true||norm(name)==='me stesso')||!['die','slot'].includes(input.mode))throw Error('Magia Corroborante: azione, utilizzo disponibile e creatura toccata.');
 const p={self:input.self,target:name},next={...s},patch={...consumeTurnAction(a,'action'),...adjustClassPool(a,f,1)};
 if(input.mode==='die'){next.bolstered=[...s.bolstered.filter(r=>norm(r.target)!==norm(name)),{...p,remaining:100}];if(next.bolstered.length>40)throw Error('Troppe creature registrate.');next.last={kind:'bolster',...p,mode:'die',remaining:100};}
 else{const roll=int(input.roll,1,3),level=int(input.level,1,3);if(roll===null||level===null||level>roll||s.restored.some(r=>norm(r.target)===norm(name)))throw Error('Slot: registra d3 e uno slot speso di livello non superiore. Una sola volta per creatura fino al suo riposo lungo.');
  if(input.self){const slot=classSlotRows(a).find(r=>r.i===int(input.slot,0,99)&&r.level===level&&r.used>0);if(!slot)throw Error('Scegli uno slot effettivamente consumato del livello indicato.');patch.slot_incantesimi=a.slot_incantesimi.map((r,i)=>i===slot.i?{...r,usati:slot.used-1}:r);}
  else if(input.spent!==true)throw Error('La creatura deve avere uno slot speso del livello scelto.');
  next.restored=[...s.restored,p];if(next.restored.length>40)throw Error('Troppe creature registrate.');next.last={kind:'bolster',...p,mode:'slot',roll,level};
 }
 return {...patch,...statePatch(next)};
}
export function wildBarbAllyRest(a,target,refs=[]){const s=wildBarbState(a);if(!wildBarbarian(a,refs)||!text(target)||!s.restored.some(r=>!r.self&&norm(r.target)===norm(target)))throw Error('Indica una creatura che ha completato il suo riposo lungo.');return statePatch({...s,restored:s.restored.filter(r=>r.self||norm(r.target)!==norm(target))});}
export function wildBarbBolsterActive(a,refs=[]){return Boolean(a.magia_selvaggia_barbaro_gioco?.bolstered?.some(r=>r.self)&&wildBarbarian(a,refs)?.level>=6&&wildBarbState(a).bolstered.some(r=>r.self));}
export function wildBarbBolsterDie(a,kind,value,refs=[]){if(value==null||String(value).trim()==='')return 0;const n=int(value,1,3);if(kind==='save'||n===null||!wildBarbBolsterActive(a,refs))throw Error('Magia Corroborante: d3 solo su attacchi e prove di caratteristica durante il beneficio.');return n;}
// Retaliation is tied to the actual incoming-hit resolution, not a free action.
export function wildBarbDamageEvent(a,after,{hit,damage,retaliation,failedSave=false}={},refs=[]){
 const active=wildBarbActive(a,refs);if(!active){if(retaliation)throw Error('Risposta di forza non attiva.');return {patch:{},retaliation:null};}
 let response=null;const c=wildBarbarian(a,refs),s=wildBarbState(after),next={...s,trigger:null};
 if(active.effect===5&&hit){if(!retaliation||typeof retaliation.creature!=='boolean')throw Error('Risposta di forza: indica se il colpo proviene da una creatura.');if(retaliation.creature){const die=int(retaliation.die,1,6);if(!text(retaliation.target)||die===null)throw Error('Risposta di forza: registra aggressore e d6 effettivo.');response={target:retaliation.target.trim(),damage:die,type:'forza'};next.last={kind:'retaliation',round:turnState(a).round,...response};}}
 else if(retaliation&&active.effect!==5)throw Error('Risposta di forza non attiva.');
 if(c.level>=10&&(Number(damage)>0||failedSave===true)&&raging(after)&&able(after)&&!actionBlock(after,'reaction'))next.trigger={kind:Number(damage)>0?'damage':'save',round:turnState(after).round};
 return {patch:statePatch(next),retaliation:response};
}
export function wildBarbSaveEvent(a,after,kind,total,dc,refs=[]){if(kind!=='save'||!wildBarbActive(a,refs)||wildBarbarian(a,refs)?.level<10||int(dc,0,99)===null)return {};const s=wildBarbState(after);return total>=Number(dc)||!able(after)||actionBlock(after,'reaction')?(s.trigger?statePatch({...s,trigger:null}):{}):statePatch({...s,trigger:{kind:'save',round:turnState(after).round}});}
export function wildBarbUnstableAvailable(a,refs=[]){const s=a.magia_selvaggia_barbaro_gioco;if(!s?.trigger||!wildBarbActive(a,refs)||wildBarbarian(a,refs)?.level<10||!able(a)||actionBlock(a,'reaction'))return false;return wildBarbState(a).trigger.round===turnState(a).round;}
export function wildBarbUnstable(a,input={},refs=[]){if(!wildBarbUnstableAvailable(a,refs))throw Error('Reazione Instabile: subito dopo danno subito o TS fallito in Ira, con reazione disponibile.');const roll=wildBarbRoll(a,input,refs),patch={...consumeTurnAction(a,'reaction'),...effectPlan(a,wildBarbState(a),roll,input,refs,input.catalog)};return {...patch,...finalizeWildBarbSelf({...a,...patch},refs,input.dynamic,input.catalog)};}
export function wildBarbInfo(a,refs=[]){
 const c=wildBarbarian(a,refs);if(!c)return null;const s=wildBarbState(a),features=classFeatures(a,refs);
 const pool=id=>{const f=features.find(r=>r.id===id);return f?featurePool(a,f):null;};
 return {level:c.level,dc:wildBarbDC(a),state:s,active:wildBarbActive(a,refs),awareness:pool('wild-barb-awareness'),bolstering:pool('wild-barb-bolster'),aware:s.awarenessUntil!==null&&turnState(a).round<=s.awarenessUntil};
}
export function elapseWildBarb(a,rounds,rest){
 if(a.magia_selvaggia_barbaro_gioco==null)return {};const s=wildBarbState(a);
 return statePatch({...s,trigger:null,awarenessUntil:rest||s.awarenessUntil!==null&&turnState(a).round+rounds>s.awarenessUntil?null:s.awarenessUntil,bolstered:rest?[]:s.bolstered.map(r=>({...r,remaining:r.remaining-rounds})).filter(r=>r.remaining>0),restored:rest==='lungo'?s.restored.filter(r=>!r.self):s.restored,...(rest?{surge:null,spirits:[]}: {})});
}
export function endWildBarbRage(a){if(a.magia_selvaggia_barbaro_gioco==null)return {};return statePatch({...wildBarbState(a),surge:null,trigger:null});}
