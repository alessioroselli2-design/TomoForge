import {effectiveAbilityScore} from "./effectiveAbility";
// Planescape, verified player-options pages 11–13. Only game statistics and
// table events: no guessed plane, spell, result, portal or external creature.
import {campaignFeatSetting} from './campaignFeatSetting';
import {normalizeRuleName as norm} from './transformationState';
import {reviewedSpellCandidates} from './verifiedSpellMechanics';
import {gameRuleset,actionBlock,consumeTurnAction,turnState} from './turnActions';
import {classFeatures,featurePool,adjustClassPool,classIncapacitated,classState} from './classFeatures';
import {changeVitals} from './characterPlay';
import {resolveDamageEvent} from './advancedClassRules';
import {currentWalkingSpeed} from './effectiveMovement';
const abilities=['int','sag','car'],allStats=['for','des','cos',...abilities];
const int=(v,min,max)=>/^-?\d+$/.test(String(v??'').trim())&&Number(v)>=min&&Number(v)<=max?Number(v):null;
const text=v=>typeof v==='string'&&v.trim().length>0&&v.trim().length<=100;
const meters=(v,max)=>String(v??'').trim()!==''&&Number.isFinite(Number(v))&&Number(v)>=0&&Number(v)<=max;
const names=a=>Array.isArray(a.talenti)?a.talenti:typeof a.talenti==='string'?a.talenti.split(/[,;\n]/).filter(Boolean):[];
const key=v=>norm(typeof v==='string'?v:v?.nome??v?.name).replace(/[’']/g,' ');
const background=a=>['filosofo planare','planar philosopher','gate warden','guardiano del portale','custode del portale'].includes(key(a.background));
export const planarTypes={chaotic:{label:'Piano Esterno Caotico',resistance:'veleno',spell:'Illusione Minore'},evil:{label:'Piano Esterno Malvagio',resistance:'necrotico',spell:'Tocco Gelido'},good:{label:'Piano Esterno Buono',resistance:'radioso',spell:'Fiamma Sacra'},lawful:{label:'Piano Esterno Legale',resistance:'forza',spell:'Guida'},outlands:{label:'Terre Esterne',resistance:'psichico',spell:'Mano Magica'}};
export const planarDefinitions={
 'planar-scion':{name:'Discendente dei Piani Esterni',english:'scion of the outer planes'},
 'planar-evil':{name:'Discendente Malefico',english:'baleful scion',plane:'evil',stats:allStats,resource:'planar-grasp',label:'Stretta dell’Avarizia'},
 'planar-good':{name:'Erede della Rettitudine',english:'righteous heritor',plane:'good',stats:allStats,resource:'planar-soothe',label:'Lenire il Dolore'},
 'planar-lawful':{name:"Agente dell’Ordine",english:'agent of order',plane:'lawful',stats:allStats,resource:'planar-stasis',label:'Colpo di Stasi'},
 'planar-chaotic':{name:'Compagno del Caos',english:'cohort of chaos',plane:'chaotic',stats:allStats},
 'planar-outlands':{name:'Emissario delle Terre Esterne',english:'outlands envoy',plane:'outlands',stats:allStats},
 'planar-wanderer':{name:'Viandante Planare',english:'planar wanderer'}
};
function campaign(a,refs=[]){return gameRuleset(a,refs)==='2014'&&campaignFeatSetting(a)==='planescape';}
function talent(a,id){const p=planarDefinitions[id];return p?names(a).find(t=>[key(p.name),p.english].includes(key(t)))??null:null;}
export function planarScion(a,refs=[],dynamic){
 if(!campaign(a,refs))return null;
 const row=talent(a,'planar-scion');if(!row&&!background(a))return null;
 const setting=row&&typeof row==='object'?row:a.discendente_planare_background;
 const plane=Object.hasOwn(planarTypes,setting?.piano_planare)?setting.piano_planare:null,ability=abilities.includes(setting?.caratteristica_planare)?setting.caratteristica_planare:null,n=int(a.livello,1,20),score=effectiveAbilityScore(a,ability,dynamic),pb=n===null?null:2+Math.floor((n-1)/4),mod=score===null?null:Math.floor((score-10)/2);
 return {row,plane,ability,pb,dc:mod===null||pb===null?null:8+pb+mod,attack:mod===null||pb===null?null:pb+mod,configured:Boolean(plane&&ability)};
}
const lvl=r=>/^trucchetto$/i.test(String(r?.attributes?.livello))?0:/^[0-9](?:\s*°(?:\s*livello)?)?$/.test(String(r?.attributes?.livello))?Number(String(r.attributes.livello)[0]):null;
function spell(catalog,name,level){if(catalog?.edition!=='2014')return null;return [...(catalog.planarFeatSpells??[]),...(catalog.baseSpells??[]),...(catalog.subclassSpells??[])].find(c=>key(c.name)===key(name)&&lvl(c)===level&&c.source?.edition==='2014'&&reviewedSpellCandidates(c,catalog).length)??null;}
export function planarOptions(catalog){return Object.entries(planarTypes).filter(([,p])=>spell(catalog,p.spell,0)).map(([id,p])=>({id,...p}));}
export function planarEligible(a,id,total=a.livello,refs=[],catalog){
 if(!campaign(a,refs)||!planarDefinitions[id])return false;
 if(id==='planar-scion')return !catalog||planarOptions(catalog).length>0;
 const p=planarScion(a,refs),def=planarDefinitions[id];
 return Number(total)>=4&&Boolean(p?.configured)&&(!def.plane||p.plane===def.plane)&&(id!=='planar-outlands'||!catalog||Boolean(spell(catalog,'Passo Velato',2)&&spell(catalog,'Linguaggi',3)));
}
export function planarKnown(a,id,refs=[]){return id==='planar-scion'?Boolean(planarScion(a,refs)):Boolean(planarEligible(a,id,a.livello,refs)&&talent(a,id));}
export function planarScionSelection(a,catalog,choice,refs=[]){
 if(!planarEligible(a,'planar-scion',a.livello,refs,catalog)||!abilities.includes(choice.planarAbility)||!planarOptions(catalog).some(r=>r.id===choice.planarPlane))throw Error('Discendente: scegli piano e caratteristica da incantatore verificate.');
 return {piano_planare:choice.planarPlane,caratteristica_planare:choice.planarAbility};
}
export function configurePlanarScion(a,catalog,choice,refs=[]){
 const p=planarScion(a,refs);if(!p||p.configured)throw Error('Il piano e la caratteristica sono permanenti.');
 const values=planarScionSelection(a,catalog,choice,refs);if(p.plane&&p.plane!==values.piano_planare||p.ability&&p.ability!==values.caratteristica_planare)throw Error('Mantieni la scelta precedente.');
 return p.row?{talenti:names(a).map(r=>r===p.row?{...(typeof r==='object'?r:{}),nome:typeof r==='string'?r:r.nome??r.name,automazione:'planar-scion',...values}:r)}:{discendente_planare_background:values};
}
export function planarResources(a,refs=[]){
 const p=planarScion(a,refs);if(!p?.configured||p.pb===null)return [];
 const rows=Object.entries(planarDefinitions).flatMap(([id,d])=>d.resource&&planarKnown(a,id,refs)?[{id:d.resource,label:d.label,level:4,total:p.pb,recovery:'lungo',mode:'attack-event'}]:[]);
 if(planarKnown(a,'planar-outlands',refs))rows.push({id:'planar-misty',label:'Emissario · Passo Velato',level:4,total:1,recovery:'lungo',mode:'spell-event'},{id:'planar-tongues',label:'Emissario · Linguaggi',level:4,total:1,recovery:'lungo',mode:'spell-event'});
 if(planarKnown(a,'planar-wanderer',refs))rows.push({id:'planar-portals',label:'Percezione dei Portali',level:4,total:1,recovery:'lungo',mode:'attack-event'});
 return rows;
}
function pool(a,resource,refs=[]){const feature=classFeatures(a,refs).find(r=>r.id===resource);return feature?{feature,...featurePool(a,feature)}:null;}
export function planarSpellPlan(a,card,options={}){
 const p=planarScion(a,options.sourceRefs,options.dynamic),catalog=options.catalog,level=lvl(card);
 if(!p?.configured||p.dc===null||!spell(catalog,card?.name,level)||!reviewedSpellCandidates(card,catalog).length)return null;
 const def=planarTypes[p.plane];if(level===0&&key(card.name)===key(def.spell))return {row:{key:'planar-scion',label:planarDefinitions['planar-scion'].name},ability:p.ability,dc:p.dc,attack:p.attack,cantrip:true,materialFree:true};
 if(!planarKnown(a,'planar-outlands',options.sourceRefs))return null;
 const resource=level===2&&key(card.name)==='passo velato'?'planar-misty':level===3&&key(card.name)==='linguaggi'?'planar-tongues':null,poolRow=resource&&pool(a,resource,options.sourceRefs);
 return poolRow?{row:{key:'planar-outlands',label:planarDefinitions['planar-outlands'].name},...poolRow,ability:p.ability,dc:p.dc,attack:p.attack,cantrip:false,materialFree:resource==='planar-tongues'}:null;
}
export function planarState(a){
 const s=a.talenti_planari_gioco;if(s==null)return {version:1,riderSelf:null,riderReaction:null,adaptation:null,adaptationReady:false,failedPortals:[],portals:[],lastPortal:null,pendingFlare:null,flare:null,last:null};
 if(s.version!==1||!Array.isArray(s.failedPortals)||!Array.isArray(s.portals)||s.failedPortals.length>100||s.portals.length>100||s.adaptation!==null&&!['acido','freddo','fuoco'].includes(s.adaptation)||typeof s.adaptationReady!=='boolean'||[s.riderSelf,s.riderReaction].some(v=>v!==null&&int(v,1,10000000)===null))throw Error('Registro dei talenti planari non valido.');
 return s;
}
export function planarResistance(a,refs=[]){const p=planarScion(a,refs),rows=[];if(p?.configured)rows.push(planarTypes[p.plane].resistance);if(planarKnown(a,'planar-wanderer',refs)&&planarState(a).adaptation)rows.push(planarState(a).adaptation);return rows;}
function ready(a,id,refs=[]){const p=planarScion(a,refs),def=planarDefinitions[id],r=def?.resource&&pool(a,def.resource,refs);if(!p?.configured||!planarKnown(a,id,refs)||classIncapacitated(a)||!r?.available)throw Error('Talento planare non disponibile.');return {...p,...r};}
export function planarRider(a,id,{target,distance,visible,damageDealt,roll,save,actualExtra,outside=false}={},refs=[]){
 if(!['planar-lawful','planar-evil'].includes(id))throw Error('Talento planare non valido.');const p=ready(a,id,refs),s=planarState(a),round=turnState(a).round,marker=outside?'riderReaction':'riderSelf';
 const die=int(roll,1,id==='planar-lawful'?8:6),dealt=int(damageDealt,1,9999),ts=int(save,-30,99),extra=int(actualExtra,0,9999);
 if(s[marker]===round||!text(target)||!meters(distance,18)||visible!==true||dealt===null||die===null||id==='planar-lawful'&&ts===null||id==='planar-evil'&&(extra===null||extra>die+p.pb))throw Error('Danno effettivo contro creatura visibile entro 18 m, una volta per turno; indica i dadi e l’esito reale.');
 const event=id==='planar-lawful'?{kind:'stasis',target:target.trim(),damage:die,type:'forza',save:ts,dc:p.dc,success:ts>=p.dc,restrainedUntil:ts<p.dc?round+1:null,expires:'start-of-next-own-turn',round}:{kind:'grasp',target:target.trim(),nominalDamage:die+p.pb,damage:extra,type:'necrotico',heal:extra,round};
 const patch=adjustClassPool(a,p.feature,1);if(id==='planar-evil'&&extra>0)Object.assign(patch,changeVitals({...a,...patch},'heal',extra,{sourceRefs:refs}));
 return {...patch,talenti_planari_gioco:{...s,[marker]:round,last:event}};
}
export function planarSootheAvailable(a,refs=[]){return Boolean(planarKnown(a,'planar-good',refs)&&!classIncapacitated(a)&&!actionBlock(a,'reaction')&&pool(a,'planar-soothe',refs)?.available);}
export function planarSoothe(a,{target,self,distance,amount,roll}={},refs=[]){
 const p=ready(a,'planar-good',refs),n=int(amount,1,9999),die=int(roll,1,10);if(!planarSootheAvailable(a,refs)||typeof self!=='boolean'||!self&&(!text(target)||!meters(distance,9))||n===null||die===null)throw Error('Lenire il Dolore: reazione, danno reale, creatura entro 9 m oppure te stesso.');
 const reduced=Math.min(n,die+p.pb),damage=n-reduced,turn=consumeTurnAction(a,'reaction');return {damage,reduced,patch:{...turn,...adjustClassPool({...a,...turn},p.feature,1),talenti_planari_gioco:{...planarState(a),last:{kind:'soothe',target:self?'Me stesso':target.trim(),raw:n,reduced,damage,round:turnState(a).round}}}};
}
export function planarAdapt(a,type,refs=[]){
 const s=planarState(a);if(!planarKnown(a,'planar-wanderer',refs)||!s.adaptationReady&&!classState(a).long||s.adaptation!==null&&!s.adaptationReady||!['acido','freddo','fuoco'].includes(type))throw Error('Adattamento: scegli una resistenza alla fine del riposo lungo.');
 return {talenti_planari_gioco:{...s,adaptation:type,adaptationReady:false,last:{kind:'adaptation',type}}};
}
export function planarPortal(a,{target,distance,aware,check,action,damageRolls=[]}={},refs=[]){
 const s=planarState(a),n=int(check,-30,99),portal=text(target)?target.trim():'';
 if(!planarKnown(a,'planar-wanderer',refs)||classIncapacitated(a)||actionBlock(a,'action')||!portal||!meters(distance,1.5)||aware!==true||n===null||s.failedPortals.some(r=>key(r)===key(portal))||!['open','close'].includes(action))throw Error('Portale conosciuto entro 1,5 m: prova reale di Arcano CD 20, azione disponibile.');
 const success=n>=20;if(!success&&(!Array.isArray(damageRolls)||damageRolls.length!==3||damageRolls.some(r=>int(r,1,8)===null)))throw Error('Registra tre d8 di danni psichici per la prova fallita.');
 const raw=success?0:damageRolls.reduce((x,r)=>x+Number(r),0),turn=consumeTurnAction(a,'action'),resolved=raw?resolveDamageEvent({...a,...turn},{amount:raw,type:'Psichico',kind:'other'},refs):null,damage=resolved?.damage??0;
 const event={kind:'portal',target:portal,dc:20,check:n,success,action:success?action:null,remaining:success?600:0,raw,damage};
 return {...turn,...(resolved?.patch??{}),talenti_planari_gioco:{...s,failedPortals:success?s.failedPortals:[...s.failedPortals,portal],portals:success?[...s.portals.filter(r=>key(r.target)!==key(portal)),event]:s.portals,last:event}};
}
export function planarDetect(a,{portals}={},refs=[]){
 const s=planarState(a),r=pool(a,'planar-portals',refs);if(!planarKnown(a,'planar-wanderer',refs)||classIncapacitated(a)||actionBlock(a,'action')||!r?.available||!Array.isArray(portals)||portals.length>30||portals.some(p=>!text(p.name)||!meters(p.distance,9)||p.cover===true||!text(p.direction)))throw Error('Percezione: azione, portali reali entro 9 m non dietro copertura totale.');
 const turn=consumeTurnAction(a,'action');return {...turn,...(portals.length?adjustClassPool({...a,...turn},r.feature,1):{}),talenti_planari_gioco:{...s,last:{kind:'detect',portals:portals.map(p=>({name:p.name.trim(),distance:Number(p.distance),direction:p.direction.trim()})),spent:portals.length>0}}};
}
export function planarLastPortal(a,{target,direction,samePlane,used}={},refs=[]){
 if(!planarKnown(a,'planar-wanderer',refs)||!text(target)||typeof samePlane!=='boolean'||samePlane&&!text(direction)||used!==true)throw Error('Indica l’ultimo portale effettivamente attraversato e la sua direzione se sullo stesso piano.');
 return {talenti_planari_gioco:{...planarState(a),lastPortal:{target:target.trim(),direction:samePlane?direction.trim():null,samePlane}}};
}
export function planarFlareActive(a,refs=[]){if(!planarKnown(a,'planar-chaotic',refs))return null;const p=planarState(a).flare;return p&&turnState(a).round<=p.until?p:null;}
export function planarTrigger(a,working,{kind,natural,rolled=true}={},refs=[]){
 if(!planarKnown(a,'planar-chaotic',refs)||!rolled||!['save','attack'].includes(kind)||![1,20].includes(Number(natural)))return {};
 const s=planarState(working),round=turnState(a).round;if(s.pendingFlare||planarFlareActive(working,refs))return {};
 return {talenti_planari_gioco:{...s,pendingFlare:{kind,natural:Number(natural),round,until:round+1}}};
}
export function planarFlare(a,{roll,target,self,visible}={},refs=[]){
 const s=planarState(a),die=int(roll,1,4),p=s.pendingFlare;if(!planarKnown(a,'planar-chaotic',refs)||!p||planarFlareActive(a,refs)||die===null||die===1&&(typeof self!=='boolean'||!self&&(!text(target)||visible!==true)))throw Error('Risolvi il d4 reale dopo il tiro naturale 1 o 20.');
 return {talenti_planari_gioco:{...s,pendingFlare:null,flare:{die,until:p.until,target:die===1?self?'Me stesso':target.trim():null,self:die===1&&self,moved:false,events:[]},last:{kind:'flare',die}}};
}
export function planarFlareEffects(a,refs=[]){const f=planarFlareActive(a,refs);return {attackAdvantage:f?.die===1&&f.self,checkDisadvantage:f?.die===1&&f.self,wisdomSaveDisadvantage:f?.die===4};}
export function planarFlareMove(a,{distance,remaining,visible,unoccupied,destination}={},refs=[],dynamic,catalog){const f=planarFlareActive(a,refs),speed=currentWalkingSpeed(a,refs,dynamic,catalog);if(f?.die!==3||f.moved||classIncapacitated(a)||!text(destination)||!Number.isFinite(speed)||!meters(remaining,speed)||!meters(distance,Number(remaining))||Number(distance)<=0||visible!==true||unoccupied!==true)throw Error('Senza Vincoli: teletrasporto una volta usando il movimento effettivo rimasto verso uno spazio libero visibile.');const s=planarState(a);return {talenti_planari_gioco:{...s,flare:{...f,moved:true},last:{kind:'flare-move',destination:destination.trim(),distance:Number(distance),remaining:Number(remaining)-Number(distance)}}};}
export function planarFlareDamage(a,{target,distance,trigger,turn,roll}={},refs=[]){const f=planarFlareActive(a,refs),die=int(roll,1,8);if(f?.die!==2||!text(target)||!text(turn)||!meters(distance,1.5)||!['start','enter'].includes(trigger)||die===null||f.events.some(r=>key(r.target)===key(target)&&r.turn===turn&&r.trigger===trigger))throw Error('Campo di Distorsione: creatura entrata per la prima volta o che inizia il turno entro 1,5 m; d8 reale.');const event={kind:'flare-damage',target:target.trim(),trigger,turn,damage:die,type:'forza'},s=planarState(a);return {talenti_planari_gioco:{...s,flare:{...f,events:[...f.events,event]},last:event}};}
export function planarElapsed(a,rounds,rest){if(a.talenti_planari_gioco==null&&!planarKnown(a,'planar-wanderer'))return {};const s=planarState(a),next=turnState(a).round+rounds,lr=rest==='lungo';return {talenti_planari_gioco:{...s,riderSelf:rest?null:s.riderSelf,riderReaction:rest?null:s.riderReaction,pendingFlare:!rest&&s.pendingFlare?.until>=next?s.pendingFlare:null,flare:!rest&&s.flare?.until>=next?s.flare:null,portals:s.portals.flatMap(p=>p.remaining>rounds?[{...p,remaining:p.remaining-rounds}]:[]),failedPortals:lr?[]:s.failedPortals,adaptation:lr?null:s.adaptation,adaptationReady:lr&&planarKnown(a,'planar-wanderer')?true:s.adaptationReady}};}
