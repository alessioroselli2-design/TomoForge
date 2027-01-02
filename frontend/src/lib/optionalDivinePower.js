import {gameClassContexts,classState,classFeatures,featurePool,adjustClassPool,classSlotRows,classIncapacitated} from "./classFeatures";
import {actionBlock,consumeTurnAction} from "./turnActions";
import {activePolymorph} from "./shapechanger";

// Tasha (Italian owner edition, pp.31 and 60), an optional campaign rule.
// Channel Divinity is shared in a 2014 multiclass build. Treat the identically
// named optional daily limit as one pool, using the highest unlocked limit;
// do not silently give two daily pools to the same character.
const id="harness-divine-power";
const key="optional-harness-power";
export const divinePowerEnabled=a=>Array.isArray(a?.privilegi_classe_gioco?.items?.[key])&&a.privilegi_classe_gioco.items[key].includes("tasha");
export function divinePowerClasses(a,refs=[]){return gameClassContexts(a,refs).flatMap(c=>c.edition!=="2014"?[]:c.id==="cleric"&&c.level>=2?[{...c,total:c.level>=18?3:c.level>=6?2:1,sourcePage:31}]:c.id==="paladin"&&c.level>=3?[{...c,total:c.level>=15?3:c.level>=7?2:1,sourcePage:60}]:[]);}
export function divinePowerResource(a,refs=[]){
 const classes=divinePowerClasses(a,refs);if(!classes.length)return null;
 const c=classes.reduce((best,row)=>row.total>best.total?row:best);
 return {id,label:"Imbrigliare il Potere Divino",aliases:["Harness Divine Power"],classId:c.id,level:c.id==="cleric"?2:3,total:c.total,recovery:"lungo",mode:"optional-divine-power",details:"Azione bonus: spendi un utilizzo di Incanalare Divinità per recuperare uno slot consumato entro metà del bonus di competenza, arrotondato in eccesso."};
}
export function divinePowerToggle(a,enabled,refs=[]){
 if(typeof enabled!=="boolean"||!divinePowerClasses(a,refs).length)throw Error("Opzione non disponibile.");
 const s=classState(a);return {privilegi_classe_gioco:{...s,items:{...s.items,[key]:enabled?["tasha"]:[]}}};
}
export function divinePowerInfo(a,refs=[]){
 const f=divinePowerResource(a,refs);if(!f)return null;
 const channel=classFeatures(a,refs).find(r=>r.id==="channel"),level=Number(a.livello);
 if(!Number.isInteger(level)||level<1||level>20)return null;
 const cap=Math.ceil((2+Math.floor((level-1)/4))/2),pool=featurePool(a,f),channelPool=channel?featurePool(a,channel):null;
 const slots=classSlotRows(a).filter(r=>r.used>0&&r.level<=cap&&r.recovery!=="manuale");
 const enabled=divinePowerEnabled(a),blocked=!enabled?"Attiva prima la regola opzionale.":classIncapacitated(a)||activePolymorph(a)?"Privilegio non disponibile nello stato attuale.":!pool.available?"Utilizzi giornalieri esauriti.":!channelPool?.available?"Incanalare Divinità esaurito.":actionBlock(a,"bonus")||(!slots.length?"Nessuno slot consumato idoneo.":"");
 return {feature:f,classes:divinePowerClasses(a,refs),pool,channel,channelPool,cap,slots,enabled,blocked};
}
export function harnessDivinePower(a,index,refs=[]){
 const p=divinePowerInfo(a,refs);if(!p||p.blocked)throw Error(p?.blocked||"Privilegio non disponibile.");
 const slot=p.slots.find(r=>String(r.i)===String(index));if(!slot)throw Error("Scegli uno slot effettivamente consumato e idoneo.");
 const channelPatch=adjustClassPool(a,p.channel,1),usagePatch=adjustClassPool({...a,...channelPatch},p.feature,1);
 return {...consumeTurnAction(a,"bonus"),...channelPatch,...usagePatch,slot_incantesimi:a.slot_incantesimi.map((r,i)=>i===slot.i?{...r,usati:slot.used-1}:r)};
}
