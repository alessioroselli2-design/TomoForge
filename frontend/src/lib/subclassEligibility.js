import {normalizeRuleName as norm} from "./transformationState";
export const legacyBladesinger=name=>norm(name)==="cantore della lama";
export function scagBladesingerRace(attrs={}){
 const race=norm(attrs.razza??attrs.race).replace(/[-’']/g," ");
 return /^(elf[oa]|elf|drow|mezzelf[oa]|half elf|eladrin|shadar kai|high elf|wood elf|sea elf|astral elf|sun elf|moon elf|winged elf|pallid elf)(\s|$)/.test(race);
}
// The original SCAG option is distinct from the unrestricted Tasha revision.
// A campaign-specific DM exception is not inferred from a missing race.
export function subclassEligibilityError(attrs,className,subclass){
 const c=norm(className),sub=norm(subclass),race=norm(attrs.razza??attrs.race).replace(/[-’']/g," ");
 if(["barbaro","barbara","barbarian"].includes(c)&&sub==="cammino della furia combattente"&&!/^(nan[oa]|dwarf|duergar)(\s|$)/.test(race)&&attrs.furia_combattente_eccezione_dm!==true)return "Cammino della Furia Combattente: nei Forgotten Realms è riservato ai nani, salvo eccezione del Master.";
 if(["paladino","paladina","paladin"].includes(c)&&sub==="paladino apostata"){
  const alignment=norm(attrs.allineamento??attrs.alignment);
  if(!/^(?:(?:legale|neutrale|caotico|lawful|neutral|chaotic)\s+(?:malvagio|malvagia|evil)|lm|nm|cm|le|ne|ce)$/.test(alignment)||attrs.apostata_permesso_dm!==true)return "Paladino Apostata: allineamento malvagio e autorizzazione del Master (Guida del Dungeon Master).";
 }
 return ["mago","maga","wizard"].includes(norm(className))&&legacyBladesinger(subclass)&&!scagBladesingerRace(attrs)?"Cantore della Lama (Costa della Spada 2015): serve razza elfica o mezzelfica. La versione di Tasha non ha questa restrizione.":"";
}
export const subclassOptionLabel=s=>s?.variant==="scag_2015_original"?s.name+" (Costa della Spada 2015)":s?.variant==="scag_battlerager_dwarf"?s.name+" (nani; eccezione del Master)":s?.variant==="dmg_oathbreaker_dm"?s.name+" (Master e allineamento malvagio)":s.name;
