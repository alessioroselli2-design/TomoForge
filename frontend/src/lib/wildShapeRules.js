// Only projected, verified rules/creatures from the user's imported manuals.
const moonCircles=["circolo della luna","circle of the moon","circle of moon"];
const elementalNames=new Set(["elementale dell acqua","elementale dell aria","elementale del fuoco","elementale della terra"]);
const nameKey=v=>String(v??"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
const elementalValid=r=>r?.formKind==="elemental"&&r.cr===5&&elementalNames.has(nameKey(r.name));
export const moonContext=c=>Boolean(c?.id==="druid"&&c.edition==="2014"&&c.level>=2&&moonCircles.includes(c.sub));
export const validMoonHealing=h=>Boolean(h?.source?.edition==="2014"&&h.dicePerSlot===1&&h.sides===8&&h.action==="bonus");
export const validPrimalStrike=p=>Boolean(p?.source?.edition==="2014"&&p.level===6);
const validElemental=e=>Boolean(e?.source?.edition==="2014"&&e.level===10&&e.cost===2);
const elementalDamage=new Set(["acido","fulmine","tuono","fuoco","veleno"]);
const elementalConditions=new Set(["avvelenato","indebolimento","paralizzato","pietrificato","privo di sensi","afferrato","prono","trattenuto"]);
const typedList=(v,set)=>Array.isArray(v)&&v.length<=set.size&&v.every(x=>set.has(x))&&new Set(v).size===v.length;
const validDefenses=d=>Boolean(d?.nonmagicalPhysicalResistance===true&&["resistance","immunity","vulnerability"].every(k=>typedList(d[k],elementalDamage))&&typedList(d.conditions,elementalConditions));
export function wildDefenseTraits(a,{nonmagicalAttack=false}={}){
 const row=activeWildForm(a),d=row?.form?.defenses;
 if(!row||row.form.formKind!=="elemental"||!validDefenses(d))return {resistance:[],immunity:[],vulnerability:[],conditions:[]};
 return {...d,resistance:[...d.resistance,...(nonmagicalAttack?["contundente","perforante","tagliente"]:[])],conditions:[...d.conditions,...(d.conditions.includes("privo di sensi")?["incosciente","unconscious"]:[])]};
}
const perceptionSenses=new Set(["smell","hearing","sight"]);
export const validWildTraits=t=>Boolean(t&&typeof t.packTactics==="boolean"&&typedList(t.acuteSenses,perceptionSenses));
export function wildCombatTraits(a){
 const traits=activeWildForm(a)?.form.combatTraits;
 return validWildTraits(traits)?traits:{packTactics:false,acuteSenses:[]};
}
const validInt=(n,lo,hi)=>Number.isInteger(n)&&n>=lo&&n<=hi;
export function wildLimits(context,catalog){
 const rule=catalog?.rules;
 if(context?.id!=="druid"||context.edition!=="2014"||catalog?.edition!==context.edition||rule?.source?.edition!==context.edition||!Array.isArray(rule?.limits)||rule.uses!==2)throw Error("Regole di Forma Selvatica non verificate nella biblioteca per questa edizione.");
 const limit=rule.limits.filter(r=>validInt(r.level,2,20)&&r.level<=context.level&&Number.isFinite(r.maxCr)&&typeof r.flight==="boolean"&&typeof r.swim==="boolean").sort((a,b)=>b.level-a.level)[0];
 if(!limit)throw Error("Nessuna forma consentita a questo livello.");
 if(!moonCircles.includes(context.sub))return {...limit,source:rule.source};
 const moon=rule.moon;
 if(moon?.source?.edition!==context.edition||moon?.combatSource?.edition!==context.edition||!validInt(moon.divisor,1,20)||!validInt(moon.scalingFrom,2,20)||!Number.isFinite(moon.initialMax))throw Error("Regole del Circolo della Luna non verificate nella biblioteca.");
 return {...limit,...(validElemental(moon.elemental)&&context.level>=10?{elemental:moon.elemental}:{}),...(validMoonHealing(moon.healing)?{healing:moon.healing}:{}),...(validPrimalStrike(moon.primalStrike)&&context.level>=6?{primalStrike:moon.primalStrike}:{}),maxCr:context.level>=moon.scalingFrom?Math.floor(context.level/moon.divisor):moon.initialMax,source:moon.source};
}
const validForm=r=>r&&typeof r.id==="string"&&typeof r.name==="string"&&r.name.length>0&&r.name.length<=100&&Number.isFinite(r.cr)&&r.cr>=0&&(r.formKind===undefined||elementalValid(r))&&(r.defenses===undefined||elementalValid(r)&&validDefenses(r.defenses))&&(r.combatTraits===undefined||validWildTraits(r.combatTraits))&&typeof r.flight==="boolean"&&typeof r.swim==="boolean"&&typeof r.speed==="string"&&r.speed.length>0&&validInt(r.hp,1,9999)&&validInt(r.ac,1,99)&&["for","des","cos","int","sag","car"].every(k=>validInt(r.scores?.[k],1,30));
export function wildOptions(context,catalog){
 const limit=wildLimits(context,catalog);
 if(!Array.isArray(catalog.records))throw Error("Catalogo delle bestie non disponibile.");
 return catalog.records.filter(r=>validForm(r)&&r.source?.edition===context.edition&&(r.formKind==="elemental"?Boolean(limit.elemental)&&elementalValid(r):r.cr<=limit.maxCr&&(limit.flight||!r.flight)&&(limit.swim||!r.swim)));
}
export function resolveWildForm(context,catalog,id){
 const record=wildOptions(context,catalog).find(r=>r.id===id);
 if(!record)throw Error("Forma non consentita o dati del manuale incompleti.");
 // A snapshot keeps a saved form usable when offline or after a catalogue update.
 const limit=wildLimits(context,catalog);
 return {name:record.name,...(record.formKind==="elemental"?{wildUses:limit.elemental.cost}:{}),...(limit.healing?{moonHealing:limit.healing}:{}),...(limit.primalStrike?{moonPrimal:limit.primalStrike}:{}),rounds:Math.floor(context.level/2)*600,edition:context.edition,hp:record.hp,form:{...record}};
}
export function activeWildForm(attrs={}){
 const row=attrs.privilegi_classe_gioco?.active?.wild;
 return row?.edition==="2014"&&validForm(row.form)&&validInt(row.hp,1,row.form.hp)&&row.form.source?.edition==="2014"?row:null;
}

// Polymorph uses verified Beast stat blocks but not Druid level, movement
// restrictions or retained class features. Only the limited Shapechanger
// self-cast is enabled here.
export function polymorphOptions(catalog,maxCR=1){
 if(!Number.isFinite(maxCR)||maxCR<0||maxCR>30)throw Error("GS massimo non valido.");
 if(catalog?.edition!=="2014"||!Array.isArray(catalog.records))throw Error("Catalogo delle bestie 2014 non disponibile.");
 return catalog.records.filter(r=>validForm(r)&&!r.formKind&&r.cr<=maxCR&&r.source?.edition==="2014");
}
export function validPolymorphForm(form,maxCR=1){return Boolean(Number.isFinite(maxCR)&&maxCR>=0&&maxCR<=30&&validForm(form)&&!form.formKind&&form.cr<=maxCR&&form.source?.edition==="2014");}
