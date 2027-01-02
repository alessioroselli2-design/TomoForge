import {gameClassContexts} from './classFeatures';
import {catalogClass,canonicalClassName} from './classPlayCatalog';
import {subclassEligibilityError} from './subclassEligibility';
import {normalizeRuleName as norm} from './transformationState';
const clean=value=>norm(value).replace(/[’']/g,' ');
const subName=(parent,value)=>canonicalClassName(parent)==='ladro'&&clean(value)==='maestro degli intrighi'?'pianificatore':clean(value);
const compound=new Map(Object.entries({
 'incantesimi e recupero arcano':['Incantesimi','Recupero Arcano'],
 'patrono ultraterreno e magia del patto':['Magia del Patto'],
 'stile di combattimento e recuperare energie':['Stile di Combattimento','Recuperare Energie'],
 'incantesimi e origine stregonesca':['Incantesimi'],
 'fonte di magia e punti stregoneria':['Fonte di Magia','Punti Stregoneria'],
 'druidico e incantesimi':['Druidico','Incantesimi'],
 'forma selvatica e circolo druidico':['Forma Selvatica'],
 'corpo senza tempo e incantesimi bestiali':['Corpo Senza Tempo','Incantesimi Bestiali'],
 'difesa senza armatura e arti marziali':['Difesa Senza Armatura','Arti Marziali'],
 'ki e movimento senza armatura':['Ki','Movimento Senza Armatura'],
 'tradizione monastica e deviare proiettili':['Deviare Proiettili'],
 'attacco extra e colpo stordente':['Attacco Extra','Colpo Stordente'],
 'colpi potenziati dal ki e tradizione':['Colpi Potenziati dal Ki'],
 'elusione e mente lucida':['Elusione','Mente Lucida'],
 'percezione del divino e imposizione delle mani':['Percezione del Divino','Imposizione delle Mani'],
 'stile di combattimento, incantesimi e punizione divina':['Stile di Combattimento','Incantesimi','Punizione Divina'],
 'salute divina e giuramento sacro':['Salute Divina'],
 'maestria, attacco furtivo, gergo ladresco':['Maestria','Attacco Furtivo','Gergo Ladresco'],
 'azione impetuosa (2 usi) e indomito (3)':['Azione Impetuosa','Indomito'],
}));
const structural=/^(privilegio\b|incremento caratteristiche|aumento (dei )?(punteggi di )?caratteristica|miglioria |tradizione arcana$|tradizione monastica$|archetipo (marziale|ladresco|esploratore)$|collegio bardico$|dominio divino$|cammino primordiale$|specializzazione da artefice$|giuramento sacro$|circolo druidico$|origine stregonesca$)/;
const improvement=/^(ispirazione( bardica)? d\d+|indomito \(\d+\)|incanalare divinita \(\d+ usi\)|critico brutale \d+ dad[oi]|metamagia aggiuntiva|movimento senza armatura migliorato)$/;
function headings(row,base){
 if(typeof row.label!=='string')return [];
 return row.label.split(/\s*;\s*/).flatMap(raw=>{
  const text=raw.trim(); if(!text)return [];
  if(base&&compound.has(clean(text)))return compound.get(clean(text));
  // Subclass tables already include narrative after a colon; print the named
  // privilege, not the paragraph. Do not treat example lists or options as owned.
  const label=text.split(/:\s*/)[0].trim();
  if(label.length>100||structural.test(clean(label))||improvement.test(clean(label)))return [];
  return [label];
 });
}
// Only progression rows from the exact selected class/subclass. In particular
// never enumerate featureInventory, which contains unselected invocations,
// maneuvers, optional replacements, and even records with unknown sources.
export function sheetClassProgression(attrs={},catalog,refs=[]){
 if(catalog?.edition!=='2014')return [];
 const rows=[];
 for(const c of gameClassContexts(attrs,refs)){
  if(c.edition!=='2014')continue;
  const main=catalogClass(catalog,c);
  const subs=(catalog.subclasses||[]).filter(r=>r.source?.edition==='2014'&&canonicalClassName(r.parent)===canonicalClassName(c.name)&&subName(c.name,r.name)===subName(c.name,c.sub));
  const sub=c.sub&&subs.length===1&&!subclassEligibilityError(attrs,c.name,c.sub)?subs[0]:null;
  for(const [record,base] of [[main,true],[sub,false]])if(record?.source?.edition==='2014')for(const p of record.progression||[]){
   if(!Number.isInteger(p.level)||p.level<1||p.level>c.level)continue;
   for(const name of headings(p,base))rows.push({name,level:p.level,className:c.name,source:record.source});
  }
 }
 return rows;
}
