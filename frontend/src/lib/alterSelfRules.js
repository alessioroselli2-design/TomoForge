import {gameClassContexts,classIncapacitated} from './classFeatures';
import {moonContext} from './wildShapeRules';
import {normalizeRuleName as norm} from './transformationState';
import {reviewedSpellCandidates,verifiedSpellMechanics} from './verifiedSpellMechanics';
import {gameRuleset,consumeTurnAction} from './turnActions';
import {activePolymorph} from './shapechanger';
// 2014 rules: three mutually exclusive options for Alter Self. Moon Druid
// 14 can cast at will. Appearance may change again as an action, but the
// chosen adaptation is fixed for this casting (not the 2024 rule).
const key=v=>norm(v).replace(/[^a-z0-9]+/g,' ').trim();
const names=new Set(['alterare se stesso','alter self']);
const types=['contundente','perforante','tagliente'];
const cleanAppearance=v=>typeof v==='string'&&v.trim().length>0&&v.trim().length<=100?v.trim():null;
export function alterSelfProfile(card,catalog){
 if(!names.has(key(card?.name))||catalog?.edition!=='2014'||!reviewedSpellCandidates(card,catalog).length)return null;
 const a=verifiedSpellMechanics(card,catalog).attributes??{},duration=key(a.durata);
 if(String(a.livello)!=='2'||!['1 azione','azione'].includes(key(a.tempo_lancio))||!['incantatore','se stesso','self'].includes(key(a.gittata))||!duration.includes('1 ora')||!duration.includes('concentrazione')&&a.concentrazione!==true&&key(a.concentrazione)!=='si')return null;
 return {level:2};
}
export function moonAlterSelfKnown(a,card,options={}){
 return Boolean(!options.ignoreMoonAlterSelf&&names.has(key(card?.name))&&gameClassContexts(a,options.sourceRefs).some(c=>moonContext(c)&&c.level>=14)&&alterSelfProfile(card,options.catalog));
}
export function alterSelfCastPlan(a,card,options={}){
 const p=alterSelfProfile(card,options.catalog),choice=options.alterSelfChoice;
 if(!p||gameRuleset(a,options.sourceRefs)!=='2014'){if(choice!=null)throw Error('Alterare Se Stesso: fonte o edizione non verificata.');return null;}
 if(!choice||!['aquatic','appearance','natural'].includes(choice.mode))throw Error('Alterare Se Stesso: scegli una sola trasformazione consentita.');
 if(choice.mode==='appearance'){const appearance=cleanAppearance(choice.appearance);if(!appearance)throw Error('Descrivi il nuovo aspetto senza cambiare taglia, forma di base o statistiche.');return {version:1,mode:'appearance',appearance};}
 if(choice.mode==='natural'){if(!types.includes(choice.damageType))throw Error('Scegli il tipo appropriato all’arma naturale.');return {version:1,mode:'natural',damageType:choice.damageType};}
 return {version:1,mode:'aquatic'};
}
export function validAlterSelfEffect(row){
 const s=row?.alter_self;if(row?.kind!=='spell'||!names.has(key(row?.name))||row.concentration!==true||row.mode!=='rounds'||!Number.isInteger(row.remaining_rounds)||row.remaining_rounds<1||row.remaining_rounds>1200||s?.version!==1||!['aquatic','appearance','natural'].includes(s.mode))return false;
 return s.mode==='appearance'?cleanAppearance(s.appearance)===s.appearance&&Object.keys(s).length===3:s.mode==='natural'?types.includes(s.damageType)&&Object.keys(s).length===3:Object.keys(s).length===2;
}
export function alterSelfActive(a){
 if(activePolymorph(a)||!Array.isArray(a.effetti_attivi))return null;
 const rows=a.effetti_attivi.filter(validAlterSelfEffect);return rows.length===1?rows[0]:null;
}
export const alterSelfAquatic=a=>alterSelfActive(a)?.alter_self.mode==='aquatic';
export const alterSelfNatural=a=>{const s=alterSelfActive(a)?.alter_self;return s?.mode==='natural'?s.damageType:null;};
export function changeAlterAppearance(a,id,appearance,refs=[]){
 const row=alterSelfActive(a),next=cleanAppearance(appearance);
 if(!row||row.id!==id||row.alter_self.mode!=='appearance'||!next||gameRuleset(a,refs)!=='2014'||classIncapacitated(a))throw Error('Cambiamento d’aspetto non disponibile.');
 return {...consumeTurnAction(a,'action'),effetti_attivi:a.effetti_attivi.map(r=>r.id===id?{...r,alter_self:{...r.alter_self,appearance:next}}:r)};
}
