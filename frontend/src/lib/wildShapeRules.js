// Only projected, verified rules/creatures from the user's imported manuals.
const moonCircles=["circolo della luna","circle of the moon","circle of moon"];
const validInt=(n,lo,hi)=>Number.isInteger(n)&&n>=lo&&n<=hi;
export function wildLimits(context,catalog){
 const rule=catalog?.rules;
 if(context?.id!=="druid"||context.edition!=="2014"||catalog?.edition!==context.edition||rule?.source?.edition!==context.edition||!Array.isArray(rule?.limits)||rule.uses!==2)throw Error("Regole di Forma Selvatica non verificate nella biblioteca per questa edizione.");
 const limit=rule.limits.filter(r=>validInt(r.level,2,20)&&r.level<=context.level&&Number.isFinite(r.maxCr)&&typeof r.flight==="boolean"&&typeof r.swim==="boolean").sort((a,b)=>b.level-a.level)[0];
 if(!limit)throw Error("Nessuna forma consentita a questo livello.");
 if(!moonCircles.includes(context.sub))return {...limit,source:rule.source};
 const moon=rule.moon;
 if(moon?.source?.edition!==context.edition||moon?.combatSource?.edition!==context.edition||!validInt(moon.divisor,1,20)||!validInt(moon.scalingFrom,2,20)||!Number.isFinite(moon.initialMax))throw Error("Regole del Circolo della Luna non verificate nella biblioteca.");
 return {...limit,maxCr:context.level>=moon.scalingFrom?Math.floor(context.level/moon.divisor):moon.initialMax,source:moon.source};
}
const validForm=r=>r&&typeof r.id==="string"&&typeof r.name==="string"&&r.name.length>0&&r.name.length<=100&&Number.isFinite(r.cr)&&r.cr>=0&&typeof r.flight==="boolean"&&typeof r.swim==="boolean"&&typeof r.speed==="string"&&r.speed.length>0&&validInt(r.hp,1,9999)&&validInt(r.ac,1,99)&&["for","des","cos","int","sag","car"].every(k=>validInt(r.scores?.[k],1,30));
export function wildOptions(context,catalog){
 const limit=wildLimits(context,catalog);
 if(!Array.isArray(catalog.records))throw Error("Catalogo delle bestie non disponibile.");
 return catalog.records.filter(r=>validForm(r)&&r.source?.edition===context.edition&&r.cr<=limit.maxCr&&(limit.flight||!r.flight)&&(limit.swim||!r.swim));
}
export function resolveWildForm(context,catalog,id){
 const record=wildOptions(context,catalog).find(r=>r.id===id);
 if(!record)throw Error("Forma non consentita o dati del manuale incompleti.");
 // A snapshot keeps a saved form usable when offline or after a catalogue update.
 return {name:record.name,rounds:Math.floor(context.level/2)*600,edition:context.edition,hp:record.hp,form:{...record}};
}
export function activeWildForm(attrs={}){
 const row=attrs.privilegi_classe_gioco?.active?.wild;
 return row?.edition==="2014"&&validForm(row.form)&&validInt(row.hp,1,row.form.hp)&&row.form.source?.edition==="2014"?row:null;
}
