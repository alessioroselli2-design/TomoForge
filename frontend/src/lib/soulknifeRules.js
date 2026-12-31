import {gameClassContexts,classIncapacitated,classFeatures,featurePool,adjustClassPool} from "./classFeatures";
import {turnState,actionBlock,consumeTurnAction} from "./turnActions";
import {normalizeRuleName as norm} from "./transformationState";
import {activePolymorph} from "./shapechanger";
import {attackLedger} from "./combatActions";
import {equipmentState} from "./characterEquipment";
import {liveCheckScore} from "./wildChecks";
export const soulknife=(a,refs=[])=>gameClassContexts(a,refs).find(c=>c.id==="rogue"&&c.edition==="2014"&&c.level>=3&&["lama spirituale","soulknife"].includes(c.sub))??null;
const text=v=>typeof v==="string"&&v.trim().length>0&&v.trim().length<=100;
const int=(v,min,max)=>/^-?\d+$/.test(String(v??"").trim())&&Number(v)>=min&&Number(v)<=max?Number(v):null;
const meters=(v,max)=>String(v??"").trim()!==""&&Number.isFinite(Number(v))&&Number(v)>=0&&Number(v)<=max;
const able=a=>!classIncapacitated(a)&&!activePolymorph(a);
const pb=a=>{const l=int(a.livello,1,20);return l===null?null:2+Math.floor((l-1)/4);};
export function soulknifeState(a){
 const s=a.lama_spirituale_gioco;if(s==null)return {version:1,whispers:null,veil:null,stunned:[]};
 if(s.version!==1||s.whispers!==null&&(!Array.isArray(s.whispers.targets)||s.whispers.targets.length>6||s.whispers.targets.some(v=>!text(v))||int(s.whispers.rounds,1,7200)===null)||s.veil!==null&&int(s.veil.rounds,1,600)===null||!Array.isArray(s.stunned)||s.stunned.length>50||s.stunned.some(r=>!text(r.target)||int(r.rounds,1,10)===null||int(r.dc,8,30)===null))throw Error("Registro Lama Spirituale non riconosciuto.");return s;
}
export function psiDie(a,refs=[]){const c=soulknife(a,refs);return c?c.level>=17?12:c.level>=11?10:c.level>=5?8:6:null;}
export function psiPool(a,id="psionic-energy",refs=[]){const f=classFeatures(a,refs).find(r=>r.id===id);return f?{feature:f,pool:featurePool(a,f)}:null;}
function spendPsi(a,amount,refs){const p=psiPool(a,"psionic-energy",refs);if(!p||p.pool.available<amount)throw Error("Dadi di Energia Psionica insufficienti.");return adjustClassPool(a,p.feature,amount);}
function freeOrPsi(a,id,amount,refs){const p=psiPool(a,id,refs);return p?.pool.available?adjustClassPool(a,p.feature,1):spendPsi(a,amount,refs);}
export function recoverPsi(a,refs=[]){
 const p=psiPool(a,"psionic-energy",refs),free=psiPool(a,"psi-recovery",refs);
 if(!soulknife(a,refs)||!able(a)||!p?.pool.used||!free?.pool.available||actionBlock(a,"bonus"))throw Error("Recupero psionico: azione bonus, un dado precedentemente speso, una volta per riposo breve o lungo.");
 const action=consumeTurnAction(a,"bonus"),patch=adjustClassPool({...a,...action},p.feature,-1);
 return {...action,...patch,...adjustClassPool({...a,...action,...patch},free.feature,1)};
}
export function psiKnack(a,{kind,proficient,initial,dc,die}={},refs=[]){
 const size=psiDie(a,refs),target=int(dc,1,99),result=int(initial,-30,99),n=int(die,1,size??0),p=psiPool(a,"psionic-energy",refs);
 if(!soulknife(a,refs)||!able(a)||!["skill","tool"].includes(kind)||proficient!==true||result===null||target===null||result>=target||n===null||!p?.pool.available)throw Error("Talento Psionico: prova fallita con abilità o strumento in cui sei competente, CD e dado effettivi.");
 const success=result+n>=target;return {success,total:result+n,bonus:n,patch:success?spendPsi(a,1,refs):{}};
}
export function psychicWhispers(a,{targets,die}={},refs=[]){
 const c=soulknife(a,refs),size=psiDie(a,refs),n=int(die,1,size??0),limit=pb(a);
 if(!c||!able(a)||!limit||!Array.isArray(targets)||!targets.length||targets.length>limit||targets.some(t=>!text(t.name)||t.visible!==true||t.speaksLanguage!==true)||new Set(targets.map(t=>norm(t.name))).size!==targets.length||n===null||actionBlock(a,"action"))throw Error("Sussurri Psichici: azione, creature visibili che parlano una lingua fino al bonus di competenza, dado effettivo.");
 return {...consumeTurnAction(a,"action"),...freeOrPsi(a,"psychic-whispers-free",1,refs),lama_spirituale_gioco:{...soulknifeState(a),whispers:{targets:targets.map(t=>t.name.trim()),rounds:n*600}}};
}
export function endPsychicConnection(a,target,refs=[]){
 const s=soulknifeState(a);if(!soulknife(a,refs)||!s.whispers||!s.whispers.targets.some(t=>norm(t)===norm(target)))throw Error("Creatura non connessa.");
 const targets=s.whispers.targets.filter(t=>norm(t)!==norm(target));return {lama_spirituale_gioco:{...s,whispers:targets.length?{...s.whispers,targets}:null}};
}
export function psychicBlade(a,refs=[]){
 if(!soulknife(a,refs)||activePolymorph(a))return null;
 return {id:"tf:psychic-blade",name:"Lama Psichica",source:{edition:"2014"},category:"semplice_mischia",finesse:true,thrown:true,range:18,longRange:18,damageDice:"1d6",damageType:"psichico",properties:"Accurata, Lancio (18 m)",psychicBlade:true,magical:true};
}
export function psychicHands(a,catalog){
 const e=equipmentState(a);
 const filled=new Set(Object.keys(e).filter(x=>["main","off"].includes(x)));
 if([...filled].some(slot=>(catalog?.weapons??[]).some(w=>norm(w.name)===norm(e[slot].name)&&w.twoHanded)))return [];
 return ["main","off"].filter(s=>!filled.has(s));
}
export function psychicBonusAvailable(a,catalog,refs=[]){
 if(!soulknife(a,refs)||!able(a)||actionBlock(a,"bonus"))return false;
 const r=attackLedger(a).find(row=>row.psychicBlade&&row.channel==="action");
 return Boolean(r&&psychicHands(a,catalog).some(h=>h!==r.psychicHand));
}
export function validatePsychicBlade(a,input,{channel,bonus,continuing,group,catalog}={},refs=[]){
 if(!soulknife(a,refs)||!able(a)||!["action","bonus"].includes(channel)||channel==="bonus"&&bonus!=="psychic-blade"||!psychicHands(a,catalog).includes(input.psychicHand)||input.grip==="two"||input.mode==="ranged"&&(!meters(input.psychicDistance,18)||input.rangeBand&&input.rangeBand!=="normal")||input.targetCreature!==false&&!text(input.psychicTarget))throw Error("Lama Psichica: mano libera, bersaglio reale, azione Attacco o seconda lama come bonus; lancio entro 18 m.");
 if(channel==="action"&&continuing&&group?.entries?.some(r=>r.psychicBlade))throw Error("Una lama psichica per azione Attacco; usa un’altra arma per gli ulteriori attacchi.");
 if(channel==="bonus"){const first=attackLedger(a).find(r=>r.psychicBlade&&r.channel==="action");if(!first||first.psychicHand===input.psychicHand)throw Error("La seconda Lama Psichica richiede l’altra mano libera dopo un attacco con Lama Psichica.");}
 return {psychicBlade:true,psychicHand:input.psychicHand,...(input.targetCreature!==false?{psychicTarget:input.psychicTarget.trim()}:{}),...(input.mode==="ranged"?{psychicDistance:Number(input.psychicDistance)}:{})};
}
export function homingStrike(a,{natural,modifier,ac,die,initialOutcome}={},refs=[]){
 const n=int(natural,1,20),m=int(modifier,-20,60),armor=int(ac,1,99),d=int(die,1,psiDie(a,refs)??0),p=psiPool(a,"psionic-energy",refs);
 if(!(soulknife(a,refs)?.level>=9)||!able(a)||!p?.pool.available||initialOutcome!=="miss"||n===null||m===null||armor===null||d===null||n!==1&&n+m>=armor)throw Error("Colpi a Ricerca: Lama Psichica mancata, d20 e CA effettivi, dado energia disponibile.");
 const success=n!==1&&n+m+d>=armor;return {success,bonus:success?d:0,rolled:d,total:n+m+d,outcome:success?"hit":"miss",patch:success?spendPsi(a,1,refs):{}};
}
export function psychicTeleport(a,{die,distance,visible,unoccupied}={},refs=[]){
 const n=int(die,1,psiDie(a,refs)??0);
 if(!(soulknife(a,refs)?.level>=9)||!able(a)||n===null||!meters(distance,n*3)||visible!==true||unoccupied!==true||actionBlock(a,"bonus"))throw Error("Teletrasporto Psionico: azione bonus, dado energia, spazio visibile libero entro il risultato × 3 m.");
 return {...consumeTurnAction(a,"bonus"),...spendPsi(a,1,refs),lama_spirituale_gioco:{...soulknifeState(a),lastTeleport:{distance:Number(distance),die:n}}};
}
export function psychicVeilActive(a,refs=[]){return Boolean(soulknife(a,refs)?.level>=13&&a.lama_spirituale_gioco?.veil&&soulknifeState(a).veil&&!activePolymorph(a));}
export function psychicVeil(a,refs=[]){
 if(!(soulknife(a,refs)?.level>=13)||!able(a)||psychicVeilActive(a,refs)||actionBlock(a,"action"))throw Error("Velo Psichico: azione e utilizzo o dado energia disponibile.");
 return {...consumeTurnAction(a,"action"),...freeOrPsi(a,"psychic-veil-free",1,refs),lama_spirituale_gioco:{...soulknifeState(a),veil:{rounds:600}}};
}
export function endPsychicVeil(a,{dismiss=false,damageDealt=false,forcedSave=false}={},refs=[]){
 if(!psychicVeilActive(a,refs))return {};
 if(!dismiss&&!damageDealt&&!forcedSave)throw Error("Velo Psichico termina se lo concludi volontariamente, infliggi danni a una creatura o la costringi a un tiro salvezza.");
 return {lama_spirituale_gioco:{...soulknifeState(a),veil:null}};
}
export function rendMindCandidates(a,refs=[]){if(!(soulknife(a,refs)?.level>=17))return [];return attackLedger(a).map((r,index)=>({...r,index})).filter(r=>r.psychicBlade&&r.sneakApplied&&text(r.psychicTarget)&&!r.rendMind);}
export function rendMind(a,{index,save,immune=false}={},refs=[],dynamic){
 const hit=rendMindCandidates(a,refs).find(r=>r.index===int(index,0,99)),n=int(save,-30,99),dex=int(liveCheckScore(a,"des",dynamic),1,30),prof=pb(a);
 if(!(soulknife(a,refs)?.level>=17)||!able(a)||!hit||n===null||dex===null||!prof||typeof immune!=="boolean")throw Error("Squarciare la Mente: colpo di Lama Psichica con Attacco Furtivo, TS Saggezza reale.");
 const dc=8+prof+Math.floor((dex-10)/2),success=n>=dc||immune,s=soulknifeState(a),stunned=s.stunned.filter(r=>norm(r.target)!==norm(hit.psychicTarget));
 if(!success)stunned.push({target:hit.psychicTarget,rounds:10,dc});
 return {...freeOrPsi(a,"rend-mind-free",3,refs),turno_gioco:{...turnState(a),attacks:attackLedger(a).map((r,i)=>i===hit.index?{...r,rendMind:true}:r)},lama_spirituale_gioco:{...s,veil:null,stunned,lastRend:{target:hit.psychicTarget,dc,save:n,success,immune}}};
}
export function rendMindRepeat(a,{target,save,endTurn}={},refs=[]){
 const s=soulknifeState(a),r=s.stunned.find(v=>norm(v.target)===norm(target)),n=int(save,-30,99);
 if(!soulknife(a,refs)||!r||n===null||endTurn!==true)throw Error("Registra il TS Saggezza reale alla fine del turno della creatura stordita.");
 return {lama_spirituale_gioco:{...s,stunned:n>=r.dc?s.stunned.filter(v=>v!==r):s.stunned,lastRepeat:{target:r.target,save:n,dc:r.dc,success:n>=r.dc}}};
}
export function elapseSoulknife(a,rounds){
 if(a.lama_spirituale_gioco==null)return {};
 const s=soulknifeState(a);
 return {lama_spirituale_gioco:{...s,veil:s.veil&&s.veil.rounds>rounds?{rounds:s.veil.rounds-rounds}:null,whispers:s.whispers&&s.whispers.rounds>rounds?{...s.whispers,rounds:s.whispers.rounds-rounds}:null,stunned:s.stunned.filter(t=>t.rounds>rounds).map(t=>({...t,rounds:t.rounds-rounds}))}};
}
