import {narrativeOnly,spellNarrative} from "./cardNarrative";
import {buildSpellCardView} from "./spellCardView";
test("removes only matching labelled stats, retaining special rules",()=>{
 expect(narrativeOnly("CA: 16. PF 20. Il mostro vede attraverso le illusioni. PF 5 se ferito.",[{label:"CA",value:"16"},{label:"PF",value:"20"}])).toBe("Il mostro vede attraverso le illusioni. PF 5 se ferito.");
});
test("flame blade removes matching mechanics without deleting the melee effect",()=>{
 const v=buildSpellCardView({name:"Lama Infuocata",description:"Evoca una lama di fuoco per 10 minuti: attacco in mischia con incantesimo per 3d6 danni da fuoco, che aumentano usando slot più alti.",attributes:{durata:"Concentrazione, fino a 10 minuti",danno:"3d6",tipo_danno:"Fuoco",aumento_livello:"Aumenta con slot superiori."}});
 expect(v.description).toBe("Evoca una lama di fuoco con cui l'incantatore può colpire in mischia.");
 expect(v.fullDescription).toContain("3d6");
});
test("lightning puts dimensions and save in the tactical fields",()=>{
 const v=buildSpellCardView({name:"Fulmine",description:"Linea di fulmine lunga 30 m e larga 1,5 m: 8d6 danni da fulmine, tiro salvezza Destrezza per dimezzare; +1d6 per slot superiore.",attributes:{danno:"8d6",aumento_livello:"+1d6 per slot superiore"}});
 expect(v.combat[0].value).toBe("TS Des · metà");
 expect(v.combat[1].value).toBe("Linea 30 × 1,5 m");
 expect(v.description).not.toMatch(/8d6|30 m|1d6/);
 expect(v.description).toContain("fulmine");
});
test("does not drop an unrepresented rule",()=>{
 expect(spellNarrative("Infligge 2d6 danni da fuoco se il bersaglio si muove.",{dice:"2d6",damageType:"Fuoco"})).toContain("se il bersaglio si muove");
});

test("cloud geometry and damage are not repeated, while the source stays intact",()=>{
 const source="Una nube tempestosa a forma di un cilindro del raggio di 18 metri e alto 3 metri compare sopra l'incantatore.";
 const v=buildSpellCardView({description:source,attributes:{area_effetto:"Nube r18 h3 m; imp. r1,5 m",danno:"3d10 danni da fulmine",tiro_salvezza:"Destrezza",esito_ts:"metà"}});
 expect(v.description).toBe("Una nube tempestosa compare sopra l'incantatore.");
 expect(v.combat[0].value).toBe("TS Des · metà");
 expect(v.combat[2].value).toBe("Fulmine");
 expect(v.damageFormula).toBe("3d10");
 expect(v.fullDescription).toBe(source);
});
test("unknown damage type never repeats the die in the effect well",()=>{
 const v=buildSpellCardView({attributes:{danno:"3d10"}});
 expect(v.combat[2].value).toBe("—");
});
