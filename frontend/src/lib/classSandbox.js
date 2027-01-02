import {legacyBladesinger} from "./subclassEligibility";
import {invocationSpell} from "./warlockInvocations";
import {withClassSlots,CLASS_NAMES,rogueFighterComposition,multiclassComposition,classSpellcasting,classSlots,classHitDie,subclassSpellAccess} from "./classFeatures";
import {normalizeRuleName as norm} from "./transformationState";
export const DEMO_CLASSES=CLASS_NAMES;
const weapons={
 Barbaro:["Ascia Bipenne","Ascia da Battaglia"],Bardo:["Stocco","Pugnale"],Chierico:["Mazza"],Druido:["Bastone Ferrato"],Guerriero:["Spada Lunga","Arco Lungo"],Ladro:["Stocco","Arco Corto","Pugnale","Spada Lunga"],Mago:["Bastone Ferrato","Pugnale"],Monaco:["Bastone Ferrato","Spada Corta","Arco Corto","Ascia Bipenne"],Paladino:["Spada Lunga","Giavellotto","Arco Corto"],Ranger:["Arco Lungo","Spada Corta"],Stregone:["Pugnale"],Warlock:["Pugnale"],Artefice:["Pugnale","Balestra Leggera","Cuoio","Scudo","Anello","Stivali","Veste","Bacchetta","Borsa","Elmo",{nome:"Gemma",valore_mo:100}]
};
const spells={Bardo:["Parola Guaritrice","Cura Ferite","Dissolvi Magie"],Chierico:["Guida","Benedizione","Cura Ferite","Parola Guaritrice","Dissolvi Magie"],Druido:["Guida","Cura Ferite","Parola Guaritrice","Dissolvi Magie"],Mago:["Dardo Incantato","Scudo","Palla di Fuoco","Dissolvi Magie"],Paladino:["Cura Ferite","Benedizione","Dissolvi Magie"],Ranger:["Marchio Del Cacciatore","Cura Ferite"],Stregone:["Dardo Incantato","Scudo","Palla di Fuoco","Dissolvi Magie"],Warlock:["Deflagrazione Occulta","Sortilegio","Dissolvi Magie"],Artefice:["Guida","Cura Ferite","Dissolvi Magie"]};
const hitDie={Barbaro:12,Guerriero:10,Paladino:10,Ranger:10,Mago:6,Stregone:6};
export function sandboxCharacter(name="Ladro",level=5,subclass=""){
 if(!DEMO_CLASSES.includes(name)||!Number.isInteger(level)||level<1||level>20)throw Error("Personaggio dimostrativo non valido.");
 const die=hitDie[name]??8,max=die+2+(level-1)*(die/2+3);
 return withClassSlots({classe:name,livello:level,sottoclasse:subclass,regolamento:"2014",...(legacyBladesinger(subclass)?{razza:"Elfo"}:{}),for:16,des:16,cos:14,int:16,sag:16,car:16,punti_ferita:max,pf_attuali:Math.max(1,max-7),classe_armatura:13,equipaggiamento:[...(weapons[name]||[])],incantesimi:[...(spells[name]||[])]});
}
export function sandboxSpells(attrs,catalog){
 const pool=[...(catalog?.spells||[]),...(catalog?.subclassSpells||[]).filter(s=>!(catalog?.spells||[]).some(c=>norm(c.name)===norm(s.name)&&Number(c.attributes?.livello)===Number(s.attributes?.livello)))];
 const multi=Array.isArray(attrs.livelli_classi);
 const casters=classSpellcasting(attrs);
 if(multi)return pool.filter(s=>invocationSpell(attrs,s)||subclassSpellAccess(attrs,s,Number(s.attributes?.livello),{catalog}).length>0||casters.some(c=>(spells[c.name]||[]).map(norm).includes(norm(s.name))&&Number(s.attributes?.livello)<=c.maxKnownLevel));
 const shortlist=new Set((spells[attrs.classe]||[]).map(norm));
 const maxSlot=Math.max(0,...(attrs.slot_incantesimi||[]).map(r=>Number(r.livello)||0));
 return pool.filter(s=>invocationSpell(attrs,s)||subclassSpellAccess(attrs,s,Number(s.attributes?.livello),{catalog}).length>0||shortlist.has(norm(s.name))&&Number(s.attributes?.livello)<=maxSlot);
}
export const demoGuide={
 Ladro:"Registra uno Stocco con esito «Colpito» e vantaggio: Attacco Furtivo si abilita. Provalo una seconda volta nello stesso turno, poi prova un colpo senza vantaggio né nemici vicini.",
 Paladino:"Registra un colpo in mischia con la Spada Lunga, usa Punizione Divina e verifica che lo slot diminuisca. Un attacco a distanza non la abilita.",
 Monaco:"Registra un attacco con il Bastone Ferrato o senz’armi: puoi usare Arti Marziali con l’azione bonus. Prova anche Raffica di Colpi e il recupero del Ki.",
 Artefice:"Prova slot e Lampo di Genio (dal livello 7). Impara infusioni compatibili, fai un riposo lungo e infondi gli oggetti dimostrativi.",
 Druido:"Prova Forma Selvatica, Forma Siderale (Circolo delle Stelle), durata, PF e utilizzi condivisi.",
 Guerriero:"Recupera Energie con un risultato del d10, poi usa un’azione e Azione Impetuosa. Verifica le risorse al riposo breve.",
 Mago:"Lancia un incantesimo di prova dal grimorio e fai un riposo breve. Verifica Recupero Arcano.",
 Warlock:"Lancia Sortilegio e controlla che gli slot del patto si recuperino al riposo breve.",
 Stregone:"In Combatti converti 2 punti stregoneria in uno slot di livello 1. Verifica il consumo dell’azione bonus, poi prova il recupero con Riposo lungo. Dal livello 3 impara Incantesimo Rapido e lancialo dal Grimorio: consuma 2 punti e l’azione bonus, non l’azione normale.",
 Chierico:"Premi Attacca, poi in Grimorio lancia Parola Guaritrice: entrambe sono consentite nello stesso turno, ma non puoi lanciarla due volte. Prova anche Incanalare Divinità e il riposo breve, e la concentrazione di Benedizione in un turno successivo.",
 Bardo:"Usa Ispirazione Bardica e verifica il numero di utilizzi e il riposo.",
 Barbaro:"Attiva Ira, subisci danni, avanza il turno e verifica la durata. Prova il riposo lungo.",
 Ranger:"Lancia Marchio del Cacciatore e verifica la concentrazione e il consumo dello slot."
};

export function sandboxMultiCharacter(primary="Ladro",primaryLevel=3,otherLevel=2,primarySub="",otherSub=""){
 const patch=Array.isArray(primary)?multiclassComposition(primary):rogueFighterComposition(primary,primaryLevel,otherLevel,primarySub,otherSub);
 const rows=patch.livelli_classi,first=rows[0],a=sandboxCharacter(first.classe,patch.livello,first.sottoclasse);
 const max=rows.reduce((n,r,i)=>{const die=classHitDie(r.classe);return n+(i===0?die+2+(r.livello-1)*(die/2+3):r.livello*(die/2+3));},0);
 const next={...a,...patch,...(rows.some(r=>legacyBladesinger(r.sottoclasse))?{razza:"Elfo"}:{}),punti_ferita:max,pf_attuali:Math.max(1,max-7),equipaggiamento:[...new Set(rows.flatMap(r=>weapons[r.classe]||[]))],incantesimi:[...new Set(rows.flatMap(r=>spells[r.classe]||[]))]};
 return {...next,slot_incantesimi:classSlots(next)};
}
