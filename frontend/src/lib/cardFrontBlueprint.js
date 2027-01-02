import {LIVE_CASTER_ROWS} from "./castingPresentationRows";
import {multiclassContexts,mixedCasterValues,missingCastingSummary} from "./classFeatures";
import {narrativeOnly} from "./cardNarrative";
import { classNarrativeReplacement } from "./classCardNarrative";
import {characterCardDescription} from "./characterCardDescription";
// The v2 front is a presentation of existing verified card data, never a new
// source of game rules. One blueprint drives preview, PNG and both PDF modes.
import { typeLabel, attrLabel } from "./cardTypes";
import { getFrontEmblem } from "./frontEmblems";
import { normalizeClassHitDie, classHitDieAsset } from "./classHitDice";

const THEMES = {
  monster: { accent: "#b5534f", shadow: "#341b28" },
  spell: { accent: "#6e8ee0", shadow: "#1a294b" },
  class: { accent: "#c49b59", shadow: "#322a27" },
  subclass: { accent: "#b2a0e1", shadow: "#302343" },
  feature: { accent: "#9faad8", shadow: "#21283d" },
  race: { accent: "#7fbd99", shadow: "#19352d" },
  feat: { accent: "#d1a46b", shadow: "#36281e" },
  weapon: { accent: "#c5a27d", shadow: "#332829" },
  armor: { accent: "#9fb6c7", shadow: "#243140" },
  item: { accent: "#b18de1", shadow: "#2c2044" },
  character: { accent: "#e2c58e", shadow: "#352c38" },
  custom: { accent: "#a3a3cf", shadow: "#25253b" },
};

const KEYS = {
  monster: [["classe_armatura", "ca", "CA"], ["punti_ferita", "pf", "PF"], ["velocita", "velocità", "Vel."]],
  spell: [["livello", "level", "Liv."], ["tempo_lancio", "azione", "Lancio"], ["gittata", "area", "Gittata"]],
  class: [["dado_vita", "dadi_vita", "Dado vita"], ["abilita_primaria", "caratteristica_primaria", "Primaria"], ["competenze", "tiri_salvezza", "Competenze"]],
  subclass: [["classe", "parent_class", "Classe"], ["livello", "level", "Liv."], ["dado_vita", "abilita_primaria", "Profilo"]],
  feature: [["livello", "level", "Liv."], ["classe", "parent_class", "Classe"], ["azione", "tempo_lancio", "Azione"]],
  race: [["velocita", "velocità", "Vel."], ["taglia", "size", "Taglia"], ["linguaggi", "lingue", "Linguaggi"]],
  feat: [["prerequisito", "prerequisiti", "Requisito"], ["bonus_caratteristiche", "benefici", "Beneficio"]],
  weapon: [["danno", "danni", "Danno"], ["tipo_danno", "categoria", "Tipo"], ["proprieta", "proprietà", "Proprietà"]],
  armor: [["classe_armatura", "ca", "CA"], ["forza_minima", "forza", "Forza"], ["categoria", "tipo", "Tipo"]],
  item: [["rarita", "rarità", "Rarità"], ["sintonia", "richiede_sintonia", "Sintonia"], ["categoria", "tipo", "Tipo"]],
  character: [["classe_armatura", "ca", "CA"], ["punti_ferita", "pf", "PF"], ["cd_incantesimi", "spell_save_dc", "CD Inc."]],
  custom: [["livello", "level", "Liv."], ["categoria", "tipo", "Tipo"]],
};
const DETAIL_KEYS = {
  monster: ["resistenze", "resistenze_danno", "sensi", "azioni", "azioni_speciali", "tratti", "azioni_leggendarie"],
  spell: ["scuola", "componenti", "durata", "concentrazione", "danno", "effetto"],
  class: ["tiri_salvezza", "caratteristiche", "competenze"],
  subclass: ["sottoclasse", "privilegi"],
  feature: ["benefici", "effetto"],
  race: ["tratti_razza", "tratti"],
  feat: ["benefici"],
  weapon: ["proprieta", "gittata", "peso"],
  armor: ["svantaggio_furtivita", "peso"],
  item: ["sintonia", "effetto", "rarita"],
  character: ["razza", "sottoclasse", "bonus_competenza", "cd_incantesimi"],
  custom: ["categoria"],
};
const ABILITY_KEYS = ["for", "des", "cos", "int", "sag", "car"];
// Modifiers are derived from real ability scores using the 5e rule; already
// formatted ability scores, including explicit modifiers, are left unchanged.
const formattedAbility = (value) => {
  const text = String(value).trim();
  if (!/^\d{1,2}$/.test(text)) return text;
  const score = Number(text);
  if (score < 1 || score > 30) return text;
  const modifier = Math.floor((score - 10) / 2);
  return `${score} (${modifier >= 0 ? "+" : ""}${modifier})`;
};
const scalar = (value) => (typeof value === "string" || typeof value === "number") && String(value).trim() !== "";
const readable = (value) => {
  if (scalar(value)) return String(value).trim();
  if (Array.isArray(value)) return value.slice(0, 2).map((entry) => {
    if (scalar(entry)) return String(entry);
    if (entry && typeof entry === "object") return entry.nome || entry.name || "";
    return "";
  }).filter(Boolean).join(" · ");
  return "";
};
const pick = (attrs, names) => names.map((name) => readable(attrs[name])).find(Boolean) || "";
const shortText = (value, max = 62) => String(value || "").length > max
  ? String(value).slice(0, max - 1).trimEnd() + "…"
  : String(value || "");

// Small printed summary only. The complete verified value remains in fullValue
// (and the QR details); no database field is changed or discarded.
const classWellText=(label,raw)=>{
  const value=String(raw||"").replace(/\s+/g," ").trim();
  if(label==="Competenze"){
    const groups=[
      /\barmatur[ae]\b/i.test(value)&&!/(?:nessun[ae] armatur[ae]|armatur[ae]\s*:\s*nessun[ae])/i.test(value)?"Armature":null,
      /\bscud[io]\b/i.test(value)?"scudi":null,
      /\barmi\b/i.test(value)?"armi":null,
    ].filter(Boolean);
    if(groups.length>=2)
      return groups.length===2?groups.join(" e "):"Armature, scudi e armi";
  }
  const max=label==="Competenze"?34:39;
  if(value.length<=max)return value;
  const end=value.slice(0,max+1).lastIndexOf(" ");
  return value.slice(0,end>max*.55?end:max).trimEnd()+"…";
};

// Exact original stays in classLegacyText; a printed card displays a word-safe teaser.
// Only complete sentences belong in the Class card teaser. The full uncut
// description remains in the record, accessible through the detail/QR link.
const classExcerpt=(original,limit=410)=>{
  const value=String(original||"").trim();
  if(value.length<=limit) return value;
  const endings=[...value.matchAll(/[.!?](?=\s|$)/g)]
    .map(m=>m.index+1).filter(n=>n<=limit);
  if(endings.length) return value.slice(0,endings.at(-1)).trimEnd();
  // A first unusually long sentence must not be severed in the card.
  return "Descrizione completa disponibile nei dettagli della carta.";
};

export const buildFrontBlueprint = (card = {}) => {
  // Subclasses use the exact Class presentation in both the DOM and canvas.
  // Keep the underlying card type, name and reference data intact.
  const isSubclass = card.type === "subclass";
  const type = isSubclass ? "class" : (THEMES[card.type] ? card.type : "custom");
  const originalAttrs = card.attributes || {};
  const parent = isSubclass ? (pick(originalAttrs, ["classe", "parent_class", "classe_genitore", "class_name"])
    || readable(card.parent_class)
    || readable((card.reference_snapshots || []).find(s => s.reference_type === "subclass")?.parent_class)) : "";
  const attrs = isSubclass ? {...originalAttrs, classe: parent} : {...originalAttrs};
  if(type==="monster"||type==="character"){
    const aliases={classe_armatura:["armor_class","ac"],punti_ferita:["hit_points","hp"],velocita:["speed"],cd_incantesimi:["spell_save_dc","spell_dc"],for:["forza","strength"],des:["destrezza","dexterity"],cos:["costituzione","constitution"],int:["intelligenza","intelligence"],sag:["saggezza","wisdom"],car:["carisma","charisma"]};
    for(const [key,names] of Object.entries(aliases))if(!readable(attrs[key])&&!(key==="classe_armatura"&&readable(attrs.ca))&&!(key==="punti_ferita"&&readable(attrs.pf))&&!(key==="velocita"&&readable(attrs["velocità"]))){const value=pick(attrs,names);if(value)attrs[key]=value;}
  }
  if(type==="character")Object.assign(attrs,missingCastingSummary(attrs,card.source_refs));
  const mixedCasting = type === "character" ? (card[LIVE_CASTER_ROWS]??mixedCasterValues(attrs,card.source_refs)) : [];
  if(mixedCasting.length)attrs.cd_incantesimi=mixedCasting.map(c=>`${c.name.slice(0,3)} ${c.dc??"—"}`).join(" / ");
  const classProficiencies = pick(attrs, ["competenze", "proficiencies"])
    || [pick(attrs, ["competenza_armature", "competenze_armature", "armor_proficiencies"]),pick(attrs, ["competenze_armi","weapon_proficiencies"]),pick(attrs,["strumenti","tool_proficiencies"])].filter(Boolean).join(" · ")
    || (!isSubclass ? ((String(card.description || "").match(/Competenza in ([^.]+)\./i) || [])[1] || "").trim() : "");
  const highlighted = type === "class" ? [
    { label: "Abilità primaria", value: pick(attrs, ["abilita_primaria", "caratteristica_principale","caratteristica_primaria","primary_ability"]) },
    { label: "Tiri salvezza", value: pick(attrs, ["tiri_salvezza", "salvezze","saving_throws"]) },
    { label: "Competenze", value: classProficiencies },
  ].map(entry=>({...entry,value:entry.value||"—"})) : (KEYS[type] || KEYS.custom).map(([first, second, label]) => ({
    label, value: pick(attrs, [first, second]),
  })).filter((entry) => entry.value).slice(0, 3);
  // Never fabricate statistics; empty cells are simply not displayed.
  const classNone=type==="class"&&!isSubclass&&highlighted.every(entry=>entry.value==="—");
  const highlights = (classNone?[]:highlighted).map((entry) => ({ ...entry, value: type === "class" ? entry.value : shortText(entry.value,22) }));
  const abilities = (type === "monster" || type === "character")
    ? ABILITY_KEYS.filter((key) => scalar(attrs[key])).map((key) => ({ label: key.toUpperCase(), value: formattedAbility(attrs[key]) }))
    : [];
  const multiclass = type === "character" ? multiclassContexts(attrs, card.source_refs) : [];
  const multiclassSubclasses = multiclass.length ? multiclass.flatMap((c,index) =>
    c.sub ? [String(attrs.livelli_classi[index].sottoclasse).trim()] : []) : [];
  const details = (DETAIL_KEYS[type] || DETAIL_KEYS.custom)
    .map((key) => key === "sottoclasse" && multiclassSubclasses.length
      ? {label:multiclassSubclasses.length>1?"Sottoclassi":attrLabel(key),value:shortText(multiclassSubclasses.join(" • "),85),key}
      : ({ label: attrLabel(key), value: shortText(readable(attrs[key]), 85), key }))
    .filter((entry) => entry.value)
    .slice(0, type === "monster" ? 3 : (abilities.length ? 2 : 3));
  const heading = typeLabel(type, card.custom_type).toUpperCase();
  const subject = type === "monster"
    ? pick(attrs, ["tipo_creatura", "tipo", "creature_type"])
    : type === "spell" ? pick(attrs, ["scuola", "school"])
      : type === "character" ? pick(attrs, ["classe", "class"])
        : type === "class" || type === "subclass" ? (type === "class" ? card.name : pick(attrs, ["classe", "parent_class"]))
          : type === "race" ? card.name : pick(attrs, ["categoria", "tipo", "parent_class"]);
  // The subtitle names the record, not its category badge or a repeated level.
  // All values originate from actual card attributes.
  const subtitleParts = (() => {
    if (type === "monster") return [
      pick(attrs, ["tipo_creatura", "tipo", "creature_type"]),
      pick(attrs, ["taglia", "size"]),
      pick(attrs, ["allineamento", "alignment"]),
    ];
    if (type === "spell") return [
      pick(attrs, ["classe", "classi", "class", "classes"]),
      pick(attrs, ["scuola", "school"]),
    ];
    if (type === "feature") return [
      pick(attrs, ["classe", "parent_class"]),
      "Privilegio di Classe",
    ];
    if (isSubclass) return [parent, "Sottoclasse"];
    if (type === "character") {
      if(multiclass.length)return multiclass.map(r=>r.name+" "+r.level);
      return [pick(attrs, ["classe", "class"]),pick(attrs, ["sottoclasse", "subclass"])];
    }
    if (type === "race") return ["Razza"];
    if (type === "class") return ["Classe"];
    if (type === "feat") return ["Talento"];
    if (type === "item") return [pick(attrs, ["categoria", "tipo"]), "Oggetto Magico"];
    return [subject || heading];
  })().filter(Boolean);
  const subtitle = shortText([...new Set(subtitleParts)].join(" • ") || heading, 80);
  const crest = (subject || heading).replace(/[^a-zA-ZÀ-ÿ ]/g, "").trim().split(/\s+/)
    .filter(Boolean).slice(0, 2).map((token) => token[0].toUpperCase()).join("") || "TF";
  const diceSource = [attrs.danno, attrs.danni, attrs.dadi_vita, attrs.dado_vita, attrs.formula_danno]
    .filter(scalar).map(String).find((value) => /\b\d+d\d+\b/i.test(value)) || "";
  const match = diceSource.match(/\b\d+d\d+(?:\s*[+-]\s*\d+)?\b/i);
  const badge = (() => {
    const text = (value) => (value === null || value === undefined) ? "" : String(value).trim();
    if (type === "monster") {const gs=pick(attrs,["grado_sfida","gs","challenge_rating","challenge"]);return gs ? {top:"GS",value:gs} : null;}
    // Classi: il medaglione in alto a destra resta vuoto;
    // il dado vita cambia per classe e viene disegnato solo in basso.
    if (type === "class") return null;
    if (["spell","character","subclass","feature"].includes(type))
      return text(attrs.livello) ? {top:"LIV.", value:text(attrs.livello)} : null;
    if (type === "item") return text(attrs.rarita) ? {top:"RARITÀ",value:text(attrs.rarita)} : null;
    if (type === "race"){
      const size=text(attrs.taglia || attrs.size);
      return size ? {top:"TAGLIA",value:size} : null;
    }
    if (type === "armor"){
      const ca=text(attrs.classe_armatura || attrs.ca);
      return ca ? {top:"CA",value:ca} : null;
    }
    if (type === "weapon"){
      const damage=text(attrs.danno || attrs.danni);
      const dice=damage.match(/\b\d+d\d+(?:\s*[+-]\s*\d+)?\b/i);
      return dice ? {top:"DANNI",value:dice[0].replace(/\s+/g,"")} : null;
    }
    return null;
  })();
  const cleanMain = (value) => String(value).split("(")[0].trim();
  const readableStats = highlights.map(item => {
    const original=highlighted.find(x=>x.label===item.label)?.value||item.value;
    let value=item.label==="Vel."?String(original).trim():cleanMain(item.value);
    // Unlike the 19-character trial badge, the speed cell now wraps naturally.
    // Preserve each original movement mode instead of silently dropping it.
    if (item.label==="Vel.") value=value.replace(/volare/ig,"vol.")
      .replace(/nuotare/ig,"nuot.").replace(/scalare/ig,"scal.")
      .replace(/scavare/ig,"scav.");
    // Class wells are taller and have dedicated wrapping. Do not apply
    // the old 24-character monster quick-stat abbreviation to class values.
    // The full source remains available for tooltips and QR details.
    return {...item,value:type==="class"?classWellText(item.label,original):shortText(value,item.label==="Vel."?68:24),fullValue:original};
  });
  const classLegacyText = type === "class"
    ? pick(attrs, ["_legacy_full_text_before_20261024", "legacy_full_text_before_20261024"])
    : "";
  const hitDie = type === "class" ? pick(attrs, ["dado_vita", "dadi_vita","hit_die","hit_dice"]) : "";
  const classDie = normalizeClassHitDie(hitDie);
  // A spell's dice are damage (e.g. 8d6+2), not Class hit dice.
  // Reuse the approved premium jewel for its actual polyhedron, while keeping
  // the full dice formula centered inside the label-free jewel.
  const spellDie = type === "spell" && match
    ? normalizeClassHitDie((match[0].match(/d(4|6|8|10|12|20)\b/i) || [])[0])
    : "";
  const characterDescription=type==="character"?characterCardDescription(card):null;
  const classNarrative = type === "class" ? (classLegacyText || classNarrativeReplacement(card)) : "";
  const fullSource=characterDescription?characterDescription.text:String(classNarrative||card.description||"").trim();
  const displayedSource=narrativeOnly(fullSource,[...readableStats,...abilities,...details.slice(0,2),...(badge?[{label:badge.top,value:badge.value}]:[]),...(classDie?[{label:"Dado Vita",value:classDie}]:[])]);
  return {
    badge, emblem:isSubclass ? (parent ? getFrontEmblem({...card, attributes:attrs}) : null) : getFrontEmblem(card),
    ...(isSubclass ? {recordType:"subclass"} : {}),
    type, heading, name: card.name || "Senza nome", subtitle, crest,
    ...THEMES[type], highlights:readableStats, abilities, details,
    dice: type === "character" ? "" : type === "class" ? classDie : (match ? match[0].replace(/\s+/g, "") : ""),
    classDieAsset: type === "class" ? classHitDieAsset(classDie) : "",
    spellDie, spellDieAsset: type === "spell" && spellDie
      ? `/card-art/spell-dice/${spellDie}-${["d12","d20"].includes(spellDie)?"clean-v32":"blank-v31"}.webp` : "",
    description: type === "class"
      ? classExcerpt(displayedSource,390)
      : type === "character" ? classExcerpt(displayedSource,390) : shortText(displayedSource,235),
    displayFullDescription:displayedSource,
    classLegacyText,
    // Unlike the historical preview teaser, the class interior displays the full
    // verified description. Never add ellipses or drop sentences from the source.
    fullDescription: type==="class" ? String(classNarrative||card.description||"").trim() : "",
    descriptionLabel: characterDescription?.label||"Descrizione",
    showDescriptionLabel: type !== "class",
    hasAbilities: abilities.length > 0,
  };
};
