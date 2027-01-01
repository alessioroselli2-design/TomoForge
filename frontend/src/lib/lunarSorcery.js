import {gameClassContexts,classFeatures,featurePool,adjustClassPool,classIncapacitated} from "./classFeatures";
import {actionBlock,consumeTurnAction,turnState} from "./turnActions";
import {activePolymorph} from "./shapechanger";
import {activeWildForm} from "./wildShapeRules";
import {cardSpellLevel} from "./characterLivingCards";
import {reviewedSpellCandidates,verifiedSpellMechanics} from "./verifiedSpellMechanics";
import {normalizeRuleName as norm} from "./transformationState";
import {changeVitals} from "./characterPlay";
import {liveCheckScore} from "./wildChecks";
// Dragonlance owner's original English source, physical pages 36–37.
export const lunarContext=(a,refs=[])=>gameClassContexts(a,refs).find(c=>c.id==="sorcerer"&&c.edition==="2014"&&["stregoneria lunare","lunar sorcery"].includes(c.sub))??null;
export const lunarPhases={full:"Luna Piena",new:"Luna Nuova",crescent:"Luna Crescente"};
const first={full:"scudo",new:"raggio di infermita",crescent:"spruzzo colorato"};
const schools={full:["abiurazione","divinazione","abjuration","divination"],new:["invocazione","necromanzia","evocation","necromancy"],crescent:["divinazione","trasmutazione","divination","transmutation"]};
const int=(v,min,max)=>String(v??"").trim()!==""&&Number.isInteger(Number(v))&&Number(v)>=min&&Number(v)<=max?Number(v):null;
const dist=(v,max)=>String(v??"").trim()!==""&&Number.isFinite(Number(v))&&Number(v)>=0&&Number(v)<=max;
const text=v=>typeof v==="string"&&v.trim().length>0&&v.trim().length<=100;
const able=a=>!classIncapacitated(a)&&!activePolymorph(a)&&!activeWildForm(a);
const pb=a=>{const n=int(a.livello,1,20);return n===null?null:2+Math.floor((n-1)/4);};
const empty=()=>({version:1,phase:"",light:false,invisibleUntil:0,resistUntil:0,last:null});
export function lunarState(a){const s=a.stregoneria_lunare_gioco;if(s==null)return empty();if(s.version!==1||s.phase!==""&&!Object.hasOwn(lunarPhases,s.phase)||typeof s.light!=="boolean"||!Number.isInteger(s.invisibleUntil)||!Number.isInteger(s.resistUntil)||s.invisibleUntil<0||s.resistUntil<0||s.light&&s.phase!=="full")throw Error("Registro Stregoneria Lunare non riconosciuto.");return s;}
const patch=s=>({stregoneria_lunare_gioco:s});
export function lunarPool(a,id,refs=[]){const f=classFeatures(a,refs).find(r=>r.id===id);return f?{feature:f,pool:featurePool(a,f)}:null;}
export function lunarDC(a,refs=[],dynamic){const n=int(liveCheckScore(a,"car",dynamic),1,30),p=pb(a);return lunarContext(a,refs)&&n!==null&&p!==null?8+p+Math.floor((n-10)/2):null;}
export function lunarRows(a,catalog,refs=[]){const c=lunarContext(a,refs);return c&&catalog?.edition==="2014"?(catalog.spellAccess??[]).filter(r=>r.originBonus===true&&r.source?.edition==="2014"&&r.source?.verification==="owner_rule_visual_20261231"&&norm(r.parent)==="stregone"&&norm(r.subclass)==="stregoneria lunare"&&int(r.classLevel,1,c.level)!==null&&int(r.spellLevel,0,5)!==null):[];}
export function lunarDefaultActive(a,row,options={}){return lunarRows(a,options.catalog,options.sourceRefs).some(r=>r.id===row.id&&norm(r.name)===norm(row.name)&&r.spellLevel===row.spellLevel)&&(!options.originCard||reviewedSpellCandidates(options.originCard,options.catalog).length>0);}
export function lunarKnown(a,card,options={}){return Boolean(card?.name&&lunarRows(a,options.catalog,options.sourceRefs).some(r=>norm(r.name)===norm(card.name)&&r.spellLevel===cardSpellLevel(card))&&reviewedSpellCandidates(card,options.catalog).length);}
export function lunarFreeGrant(a,card,options={}){const phase=lunarState(a).phase;if(!phase||cardSpellLevel(card)!==1||norm(card?.name)!==first[phase]||!lunarKnown(a,card,options))return null;const p=lunarPool(a,"lunar-free-"+phase,options.sourceRefs);return p?{feature:p.feature,total:p.pool.total,available:p.pool.available,lunar:true}:null;}
export function chooseLunarPhase(a,phase,refs=[]){const c=lunarContext(a,refs),s=lunarState(a),pool=lunarPool(a,"sorcery",refs);if(!c||!able(a)||!Object.hasOwn(lunarPhases,phase)||s.phase===phase||s.phase&&(c.level<6||!pool?.pool.available||actionBlock(a,"bonus")))throw Error("Scegli una fase dopo il riposo lungo; dal 6° livello puoi cambiarla con un bonus e 1 punto stregoneria.");return {...(s.phase?{...consumeTurnAction(a,"bonus"),...adjustClassPool(a,pool.feature,1)}:{}),...patch({...s,phase,light:phase==="full"&&s.light})};}
export function lunarBoonDiscount(a,card,ids,uses,refs=[],catalog){
 const count=int(uses,0,3);if(count===0||uses==null||uses==="")return {discount:0,patch:{}};
 const c=lunarContext(a,refs),phase=lunarState(a).phase,p=lunarPool(a,"lunar-boon",refs),school=norm(verifiedSpellMechanics(card,catalog)?.attributes?.scuola??card?.attributes?.scuola);
 if(count===null||!c||c.level<6||!phase||!schools[phase].includes(school)||!p||count>ids.length||count>p.pool.available||!reviewedSpellCandidates(card,catalog).length)throw Error("Doni Lunari: usa solo Metamagie di una scuola della fase, entro il bonus competenza per riposo lungo.");
 return {discount:count,patch:adjustClassPool(a,p.feature,count)};
}
export function lunarLight(a,on,refs=[]){const c=lunarContext(a,refs),s=lunarState(a);if(!c||c.level<14||s.phase!=="full"||typeof on!=="boolean"||s.light===on||!able(a)||actionBlock(a,"bonus"))throw Error("Potenziamento Lunare: in Luna Piena usa l’azione bonus per accendere o spegnere la luce.");return {...consumeTurnAction(a,"bonus"),...patch({...s,light:on})};}
export function lunarCheckAdvantage(a,kind,skill,refs=[]){const c=lunarContext(a,refs),s=lunarState(a);return Boolean(c?.level>=14&&kind==="skill"&&(s.phase==="new"&&norm(skill)==="furtivita"||s.phase==="full"&&s.light&&["percezione","indagare"].includes(norm(skill))));}
export const lunarInvisible=(a,refs=[])=>Boolean(lunarContext(a,refs)?.level>=18&&lunarState(a).invisibleUntil>turnState(a).round&&able(a));
export function endLunarInvisible(a){return a.stregoneria_lunare_gioco?.invisibleUntil?patch({...lunarState(a),invisibleUntil:0}):{};}
export function lunarResistances(a,refs=[]){const c=lunarContext(a,refs),s=lunarState(a);return c?.level>=18&&s.resistUntil>turnState(a).round?["contundente","perforante","tagliente","acido","freddo","fuoco","forza","fulmine","necrotico","veleno","psichico","radioso","tuono"]:c?.level>=14&&s.phase==="crescent"?["necrotico","radioso"]:[];}
function resolveTargets(rows,range,dc,damage,condition){
 if(!Array.isArray(rows)||rows.length>40||new Set(rows.map(t=>norm(t.name))).size!==rows.length)throw Error("Elenco creature distinto richiesto.");
 return rows.map(t=>{const d1=int(t.d1,1,20),d2=int(t.d2,1,20),mod=int(t.modifier,-30,30),mode=t.mode??"normal";if(!text(t.name)||!dist(t.distance,range)||t.inArea!==true||d1===null||mod===null||!["normal","advantage","disadvantage"].includes(mode)||mode!=="normal"&&d2===null)throw Error("Indica creatura nell’area, tiro salvezza e modificatore effettivi.");const total=(mode==="advantage"?Math.max(d1,d2):mode==="disadvantage"?Math.min(d1,d2):d1)+mod,success=total>=dc;return {name:t.name.trim(),total,dc,success,damage:success?0:damage,condition:success?"":condition};});
}
export function lunarPhenomenon(a,{phase,targets=[],rolls=[],healTarget="",healDistance="",healSelf=false,teleportDistance="",visible=false,unoccupied=false,companion="",companionDistance="",companionWilling=false,companionDestination=false}={},refs=[],dynamic){
 const c=lunarContext(a,refs),s=lunarState(a),newPhase=phase||s.phase,changing=newPhase!==s.phase,r=turnState(a).round,p=lunarPool(a,"lunar-phenomenon-"+newPhase,refs),k=lunarPool(a,"sorcery",refs),dc=lunarDC(a,refs,dynamic),cost=(p?.pool.available?0:5)+(changing?1:0);
 if(!c||c.level<18||!s.phase||!Object.hasOwn(lunarPhases,newPhase)||!able(a)||actionBlock(a,"bonus")||!p||!k||k.pool.available<cost||dc===null)throw Error("Fenomeno Lunare: azione bonus, uso gratuito della fase oppure 5 punti; cambio fase +1.");
 const die=newPhase==="full"?8:10,requires=newPhase!=="crescent";if(requires&&(!Array.isArray(rolls)||rolls.length!==3||rolls.some(v=>int(v,1,die)===null)))throw Error("Registra 3d"+die+" effettivi.");
 const amount=requires?rolls.reduce((n,x)=>n+Number(x),0):0;
 let result={},vitals={};
 if(newPhase==="full"){if(!healSelf&&(!text(healTarget)||!dist(healDistance,9)))throw Error("Scegli la creatura che recupera PF entro 9 m.");result={targets:resolveTargets(targets,9,dc,0,"accecato fino a fine prossimo turno"),heal:amount,recipient:healSelf?"Te stesso":healTarget.trim()};if(healSelf)vitals=changeVitals(a,"heal",amount,{sourceRefs:refs});}
 else if(newPhase==="new")result={targets:resolveTargets(targets,9,dc,amount,"velocità 0 fino a fine prossimo turno")};
 else{if(!dist(teleportDistance,18)||visible!==true||unoccupied!==true||companion&&(!text(companion)||!dist(companionDistance,1.5)||companionWilling!==true||companionDestination!==true))throw Error("Teletrasporto: spazio libero visibile entro 18 m; eventuale alleato consenziente vicino e destinazione libera.");result={distance:Number(teleportDistance),companion:companion.trim()};}
 let resources=p.pool.available?adjustClassPool(a,p.feature,1):{};if(cost)resources=adjustClassPool({...a,...resources},k.feature,cost);
 return {...consumeTurnAction(a,"bonus"),...vitals,...resources,...patch({...s,phase:newPhase,light:newPhase==="full"&&s.light,invisibleUntil:newPhase==="new"?r+2:s.invisibleUntil,resistUntil:newPhase==="crescent"?r+1:s.resistUntil,last:{kind:"phenomenon",phase:newPhase,...result}})};
}
export function lunarMoonFire(a,card,options={},dynamic){
 if(!options.moonFire)return null;
 const c=lunarContext(a,options.sourceRefs),input=options.moonFire,dc=lunarDC(a,options.sourceRefs,dynamic),level=int(a.livello,1,20),count=level>=17?4:level>=11?3:level>=5?2:1;
 if(!c||!lunarKnown(a,card,options)||norm(card.name)!=="fiamma sacra"||dc===null||!Array.isArray(input.targets)||input.targets.length!==2||!dist(input.separation,1.5)||options.metamagic==="twinned"||options.metamagic==="empowered"||options.empowered||options.seeking)throw Error("Fuoco Lunare: Fiamma Sacra verificata, due creature distanti non più di 1,5 m; usa dati effettivi.");
 const range=options.metamagic==="distant"?36:18,prelim=resolveTargets(input.targets,range,dc,0,""),fail=prelim.some(r=>!r.success),dice=input.rolls??[];
 if(!Array.isArray(dice)||fail&&(dice.length!==count||dice.some(v=>int(v,1,8)===null))||!fail&&dice.length)throw Error("Registra "+count+"d8 radiosi se almeno un TS fallisce.");
 return {targets:resolveTargets(input.targets,range,dc,dice.reduce((n,x)=>n+Number(x),0),""),damageType:"radioso"};
}
export function restLunar(a,rest){if(a.stregoneria_lunare_gioco==null)return {};return rest==="lungo"?patch(empty()):patch({...lunarState(a),invisibleUntil:0,resistUntil:0});}
