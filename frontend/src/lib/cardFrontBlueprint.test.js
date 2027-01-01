import { buildFrontBlueprint } from "./cardFrontBlueprint";

describe("TomoForge v2 front blueprint", () => {
  it("does not invent monster data, preserving the source values and six abilities", () => {
    const data = buildFrontBlueprint({ type: "monster", name: "Drago", attributes: {
      tipo_creatura: "Drago", classe_armatura: "17", punti_ferita: "120",
      velocita: "9 m", for: "18", des: "14", cos: "16", int: "12", sag: "10", car: "8", danno: "2d8+4",
    }});
    expect(data.heading).toBe("MOSTRO");
    expect(data.crest).toBe("D");
    expect(data.highlights.map(s=>s.value)).toEqual(["17","120","9 m"]);
    expect(data.abilities).toHaveLength(6);
    expect(data.dice).toBe("2d8+4");
  });
  it("uses spell school and real spell dice, not monster stats", () => {
    const data = buildFrontBlueprint({type:"spell",name:"Palla di Fuoco", attributes:{
      livello:"3", scuola:"Invocazione", tempo_lancio:"1 azione", gittata:"45 m", danno:"8d6 fuoco"
    }});
    expect(data.subtitle).toBe("Invocazione");
    expect(data.abilities).toHaveLength(0);
    expect(data.dice).toBe("8d6");
    expect(data.spellDie).toBe("d6");
    expect(data.spellDieAsset).toBe("/card-art/spell-dice/d6-blank-v31.webp");
    expect(data.highlights).toHaveLength(3);
  });
  it("displays no invented formula or empty stats on a placeholder card", () => {
    const data = buildFrontBlueprint({type:"monster",name:"Senza dati",attributes:{}});
    expect(data.dice).toBe("");
    expect(data.highlights).toHaveLength(0);
    expect(data.abilities).toHaveLength(0);
  });
  it.each(["class","subclass","feature","race","feat","weapon","armor","item","character","custom"])(
    "provides a bounded layout for category %s", type => {
      const data = buildFrontBlueprint({type, name:"Prova", attributes:{livello:"5",danno:"1d8+2"}});
      expect(data.heading).toBeTruthy();
      expect(data.highlights.length).toBeLessThanOrEqual(3);
      expect(data.details.length).toBeLessThanOrEqual(3);
      expect(data.dice).toBe(["class","subclass","character"].includes(type) ? "" : "1d8+2");
    }
  );
  it("ignores previous color, foil, motto and custom front style settings", () => {
    const card={type:"spell",name:"Prova",attributes:{scuola:"Invocazione"}};
    expect(buildFrontBlueprint({...card, appearance:{title_effect:"rainbow",front_background_start:"#f00"}}))
      .toEqual(buildFrontBlueprint(card));
  });
});

describe("approved upper cartouche",()=>{
  it("shows creature type, size and alignment, with GS in badge only",()=>{
    const data=buildFrontBlueprint({type:"monster",name:"Drago Rosso Adulto",attributes:{
      tipo_creatura:"Drago",taglia:"Enorme",allineamento:"Caotico Malvagio",grado_sfida:"17"
    }});
    expect(data.subtitle).toBe("Drago • Enorme • Caotico Malvagio");
    expect(data.badge).toEqual({top:"GS",value:"17"});
  });
  it("uses school and class without duplicating spell level",()=>{
    const data=buildFrontBlueprint({type:"spell",name:"Palla di Fuoco",attributes:{
      classe:"Mago",scuola:"Invocazione",livello:"3"
    }});
    expect(data.subtitle).toBe("Mago • Invocazione");
    expect(data.badge.value).toBe("3");
    expect(data.subtitle).not.toContain("livello");
  });
  it("shows a character's subclass and a feature's parent class",()=>{
    expect(buildFrontBlueprint({type:"character",attributes:{classe:"Druido",sottoclasse:"Circolo delle Stelle"}}).subtitle)
      .toBe("Druido • Circolo delle Stelle");
    expect(buildFrontBlueprint({type:"feature",attributes:{classe:"Druido"}}).subtitle)
      .toBe("Druido • Privilegio di Classe");
  });
  it("retains simple race label and omits repeated level",()=>{
    expect(buildFrontBlueprint({type:"race",name:"Elfo"}).subtitle).toBe("Razza");
  });
});

describe("approved reference details",()=>{
  it("adds D&D modifiers to raw score without modifying the source record",()=>{
    const attrs={for:"27",des:"10",cos:"25",int:"16",sag:"13",car:"21"};
    const card={type:"monster",name:"Drago Rosso Adulto",attributes:attrs};
    const values=buildFrontBlueprint(card).abilities.map(e=>e.value);
    expect(values).toEqual(["27 (+8)","10 (+0)","25 (+7)","16 (+3)","13 (+1)","21 (+5)"]);
    expect(attrs.for).toBe("27");
  });
  it("uses resistance, senses and actions rather than repeating GS and creature type",()=>{
    const bp=buildFrontBlueprint({type:"monster",name:"Drago",attributes:{
      grado_sfida:"17",tipo_creatura:"Drago",resistenze:"Fuoco",sensi:"Scurovisione 36 m",azioni:["Morso","Artigli"]
    }});
    expect(bp.details.map(d=>d.key)).toEqual(["resistenze","sensi","azioni"]);
    expect(bp.details[2].value).toBe("Morso · Artigli");
    expect(bp.badge.value).toBe("17");
  });
});

describe("movement-mode presentation",()=>{
 it("does not chop a monster's flying or climbing speed after nineteen characters",()=>{
   const card={type:"monster",name:"Drago Rosso Adulto",attributes:{
     velocita:"12 m, scalare 12 m, volare 36 m",
     tipo_creatura:"Drago",grado_sfida:"17"
   }};
   const speed=buildFrontBlueprint(card).highlights.find(item=>item.label==="Vel.");
   expect(speed.value).toContain("scal. 12 m");
   expect(speed.value).toContain("vol. 36 m");
   expect(speed.value).not.toContain("…");
   expect(speed.fullValue).toContain("volare 36 m");
 });
});

describe("approved class: source-faithful narrative with d10",()=>{
 it("preserves exact legacy text, without repetitive Dado vita heading",()=>{
   const original="Un’umana in una sferragliante corazza di piastre solleva lo scudo davanti a sé.";
   const card={type:"class",name:"Guerriero",
     description:"Guerriero — Dado Vita d10. Tiri salvezza: Forza, Costituzione. Competenza in tutte le armature, scudi, armi semplici e marziali.",
     attributes:{dado_vita:"d10",abilita_primaria:"Forza o Destrezza",
       tiri_salvezza:"Forza, Costituzione",_legacy_full_text_before_20261024:original}};
   const data=buildFrontBlueprint(card);
   expect(data.highlights.map(x=>x.label)).toEqual(["Abilità primaria","Tiri salvezza","Competenze"]);
   expect(data.highlights[0].value).toBe("Forza o Destrezza");
   expect(data.highlights[1].value).toBe("Forza, Costituzione");
   expect(data.highlights[2].value).toBe("Armature, scudi e armi");
   expect(data.highlights[2].fullValue).toBe("tutte le armature, scudi, armi semplici e marziali");
   expect(data.dice).toBe("d10");
   expect(data.showDescriptionLabel).toBe(false);
   expect(data.description).toBe(original);
   expect(card.description).toContain("Dado Vita d10");
 });
 it("does not introduce fictitious class narrative when no legacy source exists",()=>{
   const data=buildFrontBlueprint({type:"class",name:"Bardo",description:"Testo già disponibile.",attributes:{dado_vita:"d8"}});
   expect(data.description).toBe("Testo già disponibile.");
   expect(data.dice).toBe("d8");
   expect(data.highlights).toHaveLength(0);
 });
});

describe("v27: one ornate die silhouette for each verified Hit Die",()=>{
  it.each([
    ["Mago","d6"],["Stregone","d6"],["Druido","d8"],["Bardo","d8"],
    ["Guerriero","d10"],["Paladino","d10"],["Barbaro","d12"],
    ["Personalizzato","d4"],["Epico","d20"],
  ])("%s uses its stored die %s",(name,die)=>{
    const bp=buildFrontBlueprint({type:"class",name,attributes:{dado_vita:die}});
    expect(bp.dice).toBe(die);
    expect(bp.classDieAsset).toBe(`/card-art/dadi-vita/${die}.png`);
  });
  it("does not guess a die from a class name or its damage",()=>{
    const bp=buildFrontBlueprint({type:"class",name:"Barbaro",attributes:{danno:"2d12"}});
    expect(bp.dice).toBe(""); expect(bp.classDieAsset).toBe("");
  });
  it("normalizes valid dice strings supplied by different imports",()=>{
    expect(buildFrontBlueprint({type:"class",attributes:{dado_vita:"1D 8"}}).dice).toBe("d8");
  });
  it("ends the authentic card excerpt at a complete sentence and preserves full source",()=>{
    const whole=("Un’umana in una sferragliante corazza di piastre solleva lo scudo davanti a sé. ").repeat(12);
    const bp=buildFrontBlueprint({type:"class",attributes:{_legacy_full_text_before_20261024:whole}});
    expect(bp.description.endsWith(".")).toBe(true);
    expect(bp.description.endsWith("…")).toBe(false);
    expect(bp.description.length).toBeLessThanOrEqual(410);
    expect(bp.classLegacyText).toBe(whole.trim());
  });
});

// The spell's full damage formula stays dynamic, but the artwork matches its die.
describe("spell damage jewel mapping",()=>{
  it.each([["1d4","d4"],["8d6","d6"],["3d8+2","d8"],["2d10+3","d10"],["1d12","d12"],["1d20","d20"]])(
    "renders %s with the approved %s visual master", (formula,die)=>{
      const bp=buildFrontBlueprint({type:"spell",attributes:{danno:formula+" fuoco"}});
      expect(bp.dice).toBe(formula);
      expect(bp.spellDie).toBe(die);
      const version = ["d12","d20"].includes(die) ? "clean-v32" : "blank-v31";
      expect(bp.spellDieAsset).toBe(`/card-art/spell-dice/${die}-${version}.webp`);
    });
  it("does not invent jewel for spells without damage or unsupported dice",()=>{
    expect(buildFrontBlueprint({type:"spell",attributes:{scuola:"Abiurazione"}}).spellDieAsset).toBe("");
    expect(buildFrontBlueprint({type:"spell",attributes:{danno:"1d100"}}).spellDieAsset).toBe("");
    expect(buildFrontBlueprint({type:"class",attributes:{dado_vita:"d10"}}).spellDieAsset).toBe("");
  });
});

describe("clean d12 and d20 spell artworks",()=>{
  it.each(["d12","d20"])("loads an unlettered %s v32 jewel without modifying class art",die=>{
    const fs=require("fs");
    const path=require("path");
    const bp=buildFrontBlueprint({type:"spell",name:"Prova",attributes:{danno:`1${die}`}});
    expect(bp.spellDieAsset).toBe(`/card-art/spell-dice/${die}-clean-v32.webp`);
    const disk=fs.readFileSync(path.resolve(__dirname,`../../public/card-art/spell-dice/${die}-clean-v32.webp`));
    expect(disk.subarray(0,4).toString()).toBe("RIFF");
    expect(disk.subarray(8,12).toString()).toBe("WEBP");
    const klass=buildFrontBlueprint({type:"class",attributes:{dado_vita:die}});
    expect(klass.classDieAsset).toBe(`/card-art/dadi-vita/${die}.png`);
  });
});

describe("final Class description sentence boundaries",()=>{
  it("stops on the final complete sentence, keeping the original unmodified",()=>{
    const source="Prima frase completa. Seconda frase termina qui. "+("Una terza frase molto lunga non deve venire tagliata da CSS o JavaScript. ").repeat(9);
    const bp=buildFrontBlueprint({type:"class",description:source});
    expect(bp.description.endsWith(".")).toBe(true);
    expect(source.startsWith(bp.description)).toBe(true);
    expect(bp.description.length).toBeLessThanOrEqual(390);
    expect(bp.description).not.toContain("…");
  });
  it("avoids an incomplete excerpt when the source has no stop before the card capacity",()=>{
    const source="Questa descrizione non ha segni di interpunzione ".repeat(20);
    const bp=buildFrontBlueprint({type:"class",description:source});
    expect(bp.description).toBe("Descrizione completa disponibile nei dettagli della carta.");
  });
  it("keeps non-class descriptions unchanged",()=>{
    const description="Questa prova non cambia il fronte del mostro.";
    expect(buildFrontBlueprint({type:"monster",description}).description).toBe(description);
  });
});

describe("Class v40 compact printed values only",()=>{
 it("keeps full details when the proficiency paragraph is far too long for the engraved well",()=>{
   const full="Tutte le armature, scudi, armi semplici e da guerra; due abilità tra Acrobazia, Atletica, Intuizione e Sopravvivenza.";
   const source={type:"class",name:"Guerriero",attributes:{
     abilita_primaria:"Forza o Destrezza",tiri_salvezza:"Forza, Costituzione",
     competenze:full,dado_vita:"d10"
   }};
   const data=buildFrontBlueprint(source);
   expect(data.highlights.map(x=>x.value)).toEqual(["Forza o Destrezza","Forza, Costituzione","Armature, scudi e armi"]);
   expect(data.highlights[2].fullValue).toBe(full);
   expect(source.attributes.competenze).toBe(full);
 });
 it("does not advertise armor for a class that explicitly lacks armor proficiency",()=>{
   const full="Armi: pugnali, dardi, fionde, bastoni e balestre leggere; nessuna armatura; 2 abilità a scelta";
   const value=buildFrontBlueprint({type:"class",name:"Mago",attributes:{competenze:full}}).highlights.find(x=>x.label==="Competenze");
   expect(value.value).not.toContain("Armature");
   expect(value.fullValue).toBe(full);
 });
 it("shortens unfamiliar class proficiencies at a word boundary rather than spilling over",()=>{
   const full="Strumenti artigianali specifici e una lunga serie di abilità specialistiche";
   const item=buildFrontBlueprint({type:"class",name:"Prova",attributes:{competenze:full}}).highlights.find(x=>x.label==="Competenze");
   expect(item.value.length).toBeLessThanOrEqual(36);
   expect(item.value.endsWith("…")).toBe(true);
   expect(item.fullValue).toBe(full);
 });
});

describe("Class description uses available parchment until the next sentence boundary",()=>{
 it("keeps the second finished sentence when the old 260 character limit would drop it",()=>{
   const first="La prima frase spiega il combattente e le sue abilità in battaglia. ";
   const second="La seconda frase racconta come la classe affronta i nemici, impara le tecniche di combattimento e usa tutte le armature, gli scudi e le armi per proteggere i compagni in ogni situazione di pericolo e durante le grandi battaglie. ";
   const third="La terza frase è molto lunga e non deve interrompersi a metà; ".repeat(12);
   const bp=buildFrontBlueprint({type:"class",name:"Guerriero",description:first+second+third});
   expect(bp.description).toBe((first+second).trim());
   expect(bp.description.endsWith(".")).toBe(true);
 });
});

describe("One master: medallion values from each verified category",()=>{
 it.each([
   ["monster",{grado_sfida:"8"},{top:"GS",value:"8"}],
   ["class",{dado_vita:"d10"},null],
   ["spell",{livello:"3"},{top:"LIV.",value:"3"}],
   ["race",{taglia:"Media"},{top:"TAGLIA",value:"Media"}],
   ["armor",{classe_armatura:"18"},{top:"CA",value:"18"}],
   ["weapon",{danno:"1d8 + 3 taglienti"},{top:"DANNI",value:"1d8+3"}],
   ["item",{rarita:"Raro"},{top:"RARITÀ",value:"Raro"}],
 ])("%s shows only its own badge", (type,attributes,badge)=>{
   expect(buildFrontBlueprint({type,name:"Esempio",attributes}).badge).toEqual(badge);
 });
 it("does not invent missing values",()=>{
   expect(buildFrontBlueprint({type:"feat",name:"Esperto"}).badge).toBeNull();
   expect(buildFrontBlueprint({type:"class",name:"Guerriero"}).badge).toBeNull();
   expect(buildFrontBlueprint({type:"weapon",attributes:{danno:"variabile"}}).badge).toBeNull();
 });
});

describe("subclass uses the approved class presentation",()=>{
 it("preserves its name and description, using the parent class medal and verified values",()=>{
  const card={type:"subclass",name:"Circolo delle Stelle",description:"Descrizione della sottoclasse.",attributes:{
   parent_class:"Druido",dado_vita:"d8",abilita_primaria:"Saggezza",tiri_salvezza:"Intelligenza, Saggezza",competenze:"Armature e scudi"
  }};
  const bp=buildFrontBlueprint(card);
  expect(bp.type).toBe("class");
  expect(bp.recordType).toBe("subclass");
  expect(bp.name).toBe(card.name);
  expect(bp.subtitle).toBe("Druido • Sottoclasse");
  expect(bp.emblem.src).toBe("/emblemi/classi-hd/cls-04-druido-hd.png");
  expect(bp.classDieAsset).toBe("/card-art/dadi-vita/d8.png");
  expect(bp.highlights.map(x=>x.label)).toEqual(["Abilità primaria","Tiri salvezza","Competenze"]);
  expect(bp.fullDescription).toBe(card.description);
  expect(bp.badge).toBeNull();
  expect(card.type).toBe("subclass");
 });
 it("does not invent inherited statistics or invalid icons for an empty subclass",()=>{
  const bp=buildFrontBlueprint({type:"subclass",name:"",attributes:{}});
  expect(bp.subtitle).toBe("Sottoclasse");
  expect(bp.emblem).toBeNull();
  expect(bp.classDieAsset).toBe("");
  expect(bp.highlights.map(x=>x.value)).toEqual(["—","—","—"]);
 });
 it("uses the parent from a saved reference snapshot if absent from the attributes",()=>{
  const bp=buildFrontBlueprint({type:"subclass",name:"Campione",attributes:{},reference_snapshots:[{reference_type:"subclass",parent_class:"Guerriero"}]});
  expect(bp.subtitle).toBe("Guerriero • Sottoclasse");
  expect(bp.emblem.src).toBe("/emblemi/classi-hd/cls-05-guerriero-hd.png");
 });
});

test("character card uses combat values instead of repeating class and level",()=>{
 const front=buildFrontBlueprint({type:"character",attributes:{classe:"Druido",livello:"6",classe_armatura:"13",punti_ferita:"40",cd_incantesimi:"15"}});
 expect(front.highlights.map(({label,value})=>[label,value])).toEqual([["CA","13"],["PF","40"],["CD Inc.","15"]]);
 expect(front.subtitle).toContain("Druido");
});

test("character uses sourced subclass description or personal background and never prints hit die badge",()=>{
 const card={type:"character",description:"I dettagli appariranno dopo la selezione di un record.",attributes:{sottoclasse:"Circolo delle Stelle",dadi_vita:"1d8",descrizione_sottoclasse:{nome:"Circolo delle Stelle",testo:"Il circolo trae potere dalle costellazioni."}}};
 expect(buildFrontBlueprint(card).description).toBe("Il circolo trae potere dalle costellazioni.");
 expect(buildFrontBlueprint(card).dice).toBe("");
 expect(buildFrontBlueprint({...card,story:"Thalindor protegge le foreste."})).toMatchObject({descriptionLabel:"Background",description:"Thalindor protegge le foreste."});
 expect(buildFrontBlueprint({...card,attributes:{...card.attributes,sottoclasse:"Circolo della Luna"}}).description).toBe("");
});

test("Stars character narrative mentions only attained privileges and background takes priority",()=>{
 const card={type:"character",name:"Thalindor",description:"I dettagli appariranno dopo la selezione di un record.",attributes:{sottoclasse:"Circolo delle Stelle",abilita_sottoclasse:[{nome:"Carta Celeste"},{nome:"Forma Siderale"},{nome:"Profezia Cosmica"}],dadi_vita:"1d8"}};
 const result=buildFrontBlueprint(card);
 expect(result.description).toContain("costellazioni celesti");
 expect(result.description).toContain("Profezia Cosmica");
 expect(result.description).not.toContain("Privilegi di sottoclasse:");
 expect(result.dice).toBe("");
 expect(buildFrontBlueprint({...card,attributes:{...card.attributes,abilita_sottoclasse:[{nome:"Forma Siderale"}]}}).description).not.toContain("Profezia Cosmica");
 expect(buildFrontBlueprint({...card,story:"Custodisce una foresta antica."})).toMatchObject({descriptionLabel:"Background",description:"Custodisce una foresta antica."});
 expect(buildFrontBlueprint({...card,description:"Un viandante solitario."}).description).toBe("Un viandante solitario.");
});

test("class and subclass projections retain known alternative source fields",()=>{
 const v=buildFrontBlueprint({type:"class",name:"Prova",attributes:{caratteristica_primaria:"Saggezza",saving_throws:"Saggezza",competenza_armature:"Armature leggere",competenze_armi:"Armi semplici",hit_die:"d8"}});
 expect(v.highlights[0].value).toBe("Saggezza");
 expect(v.highlights[1].value).toBe("Saggezza");
 expect(v.highlights[2].fullValue).toBe("Armature leggere · Armi semplici");
 expect(v.dice).toBe("d8");
});
test("monster aliases preserve explicit zero challenge and actual ability values",()=>{
 const v=buildFrontBlueprint({type:"monster",name:"Prova",attributes:{armor_class:12,hit_points:5,speed:"9 m",challenge_rating:0,strength:10,dexterity:12}});
 expect(v.highlights.map(x=>x.value)).toEqual(["12","5","9 m"]);
 expect(v.badge).toEqual({top:"GS",value:"0"});
 expect(v.abilities.map(x=>x.value)).toEqual(["10 (+0)","12 (+1)"]);
});

test("a class with one populated field keeps the three printed labels aligned",()=>{
 const v=buildFrontBlueprint({type:"class",attributes:{competenze:"Armi semplici"}});
 expect(v.highlights.map(x=>[x.label,x.value])).toEqual([["Abilità primaria","—"],["Tiri salvezza","—"],["Competenze","Armi semplici"]]);
});

 test("prints a real multiclass character on the card front rather than only the starting class",()=>{
 const front=buildFrontBlueprint({type:"character",name:"Ladro Guerriero",attributes:{classe:"Ladro",sottoclasse:"Furfante",livello:5,livelli_classi:[{classe:"Ladro",livello:3,sottoclasse:"Furfante"},{classe:"Guerriero",livello:2,sottoclasse:""}]}});
 expect(front.subtitle).toBe("Ladro 3 • Guerriero 2");
 });

 test("multiclass front keeps all chosen subclass names in the existing subclass cell",()=>{
 const front=buildFrontBlueprint({type:"character",name:"Collaudo",attributes:{razza:"Umano",classe:"Rogue",sottoclasse:"Furfante",livello:6,regolamento:"2014",livelli_classi:[{classe:"Rogue",livello:3,sottoclasse:"Furfante"},{classe:"Fighter",livello:3,sottoclasse:"Campione"}],des:14}});
 expect(front.subtitle).toBe("Ladro 3 • Guerriero 3");
 expect(front.details).toContainEqual({label:"Sottoclassi",value:"Furfante • Campione",key:"sottoclasse"});
 });

 test("mixed spellcasters show class-specific CD instead of a stale generic CD",()=>{
 const front=buildFrontBlueprint({type:"character",name:"Incantatore",attributes:{classe:"Druido",livello:5,sag:16,int:18,cd_incantesimi:"99",regolamento:"2014",livelli_classi:[{classe:"Druido",livello:3},{classe:"Mago",livello:2}]}});
 expect(front.highlights).toContainEqual(expect.objectContaining({label:"CD Inc.",value:"Dru 14 / Mag 15"}));
 });

test("a multiclass character with one unambiguous verified caster gets a missing CD automatically",()=>{
 const attrs={classe:"Ladro",livello:9,regolamento:"2014",int:18,livelli_classi:[{classe:"Ladro",livello:3},{classe:"Mago",livello:6,sottoclasse:"Cantore della Lama"}]};
 const front=buildFrontBlueprint({type:"character",attributes:attrs});expect(front.highlights).toEqual(expect.arrayContaining([expect.objectContaining({label:"CD Inc.",value:"16"})]));
 expect(attrs.cd_incantesimi).toBeUndefined();
 const manual=buildFrontBlueprint({type:"character",attributes:{...attrs,cd_incantesimi:"17"}});expect(manual.highlights).toEqual(expect.arrayContaining([expect.objectContaining({label:"CD Inc.",value:"17"})]));
});
