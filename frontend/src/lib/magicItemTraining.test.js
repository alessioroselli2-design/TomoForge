import {artificerMagicItemTraining,artificerCraftingQuote,magicItemRequirement,magicItemEligibility} from "./magicItemTraining";
import {multiclassComposition} from "./classFeatures";
import {deriveEquipment} from "./dynamicEquipment";
const mix=(l)=>({...multiclassComposition([{classe:"Artefice",livello:l},{classe:"Guerriero",livello:1}]),for:16,des:14,int:16,cos:14,classe_armatura:13});
test("Artificer class levels, not total levels, govern item training and crafting",()=>{
 expect(artificerMagicItemTraining(mix(9))).toMatchObject({capacity:3,discount:false,savant:false});expect(artificerCraftingQuote(mix(9),{rarity:"comune",hours:40,gold:100})).toBeNull();
 expect(artificerMagicItemTraining(mix(10))).toMatchObject({capacity:4,discount:true,savant:false});expect(artificerCraftingQuote(mix(10),{rarity:"comune",hours:40,gold:100})).toEqual({hours:10,gold:50,discount:true});expect(artificerCraftingQuote(mix(10),{rarity:"non comune",hours:42,gold:101})).toMatchObject({hours:10.5,gold:50.5});
 expect(artificerCraftingQuote(mix(10),{rarity:"raro",hours:40,gold:100})).toEqual({hours:40,gold:100,discount:false});expect(artificerCraftingQuote(mix(10),{rarity:"comune",hours:"",gold:100})).toBeNull();
 expect(artificerMagicItemTraining(mix(13))).toMatchObject({capacity:4,savant:false});expect(artificerMagicItemTraining(mix(14))).toMatchObject({capacity:5,savant:true});expect(artificerMagicItemTraining(mix(17)).capacity).toBe(5);expect(artificerMagicItemTraining(mix(18)).capacity).toBe(6);
});
test("Only recognised class/race/spell/level restrictions are waived, never oath/alignment or unknown requirements",()=>{
 expect(magicItemRequirement("Sì (da parte di un mago o un chierico)")).toMatchObject({type:"class",ids:["wizard","cleric"]});
 expect(magicItemEligibility(mix(13),"Sì (da parte di un mago)").status).toBe("blocked");expect(magicItemEligibility(mix(14),"Sì (da parte di un mago)")).toMatchObject({status:"waived",reason:"Sapiente degli Oggetti Magici"});
 expect(magicItemEligibility(mix(13),"Sì (da parte di un artefice)").status).toBe("allowed");expect(magicItemEligibility(mix(13),"Sì (da parte di un incantatore)").status).toBe("allowed");
 for(const t of ["Sì (da un elfo)","Sì (razza: elfo)","Sì (livello 20 o superiore)","Sì (deve poter lanciare ragnatela)"])expect(magicItemEligibility(mix(14),t).status).toBe("waived");
 expect(magicItemEligibility(mix(14),"Sì (da una creatura di allineamento buono)").status).toBe("unknown");expect(magicItemEligibility(mix(14),"Sì").status).toBe("allowed");expect(magicItemEligibility(mix(13),"Sintonia richiesta da parte di un mago").status).toBe("blocked");expect(magicItemEligibility({...mix(13),razza:"Elfo Silvano"},"Sì (da un elfo)").status).toBe("allowed");
 expect(magicItemEligibility({classe:"Ladro",sottoclasse:"Furfante",livello:13,regolamento:"2014"},"Sì (da parte di un mago)").reason).toBe("Usare Oggetti Magici");
});
test("A recognised, trusted class prerequisite blocks effects below Artificer 14 even if old checkbox was saved; at 14 item works only when attuned",()=>{
 const card={id:"wand",name:"Oggetto di prova",type:"item",reference_ids:["ref-wand"],attributes:{}};const reference={id:"ref-wand",is_trusted:true,attributes:{tipo:"Oggetto meraviglioso",sintonia:"Sì (da parte di un mago)",proprieta_e_effetti:{intelligenza_impostata:22}}};
 const active={equipaggiamento_attivo:{worn:{card_id:"wand",name:card.name,type:"item"}},effetti_equipaggiamento:{attuned:[{id:"wand",name:card.name}]}};const loaded={wand:{card,reference}};
 expect(deriveEquipment({...mix(13),...active},loaded)).toMatchObject({scores:{int:16},rows:[{attunementEligibility:{status:"blocked"}}]});
 expect(deriveEquipment({...mix(14),...active},loaded)).toMatchObject({scores:{int:22},rows:[{attunementEligibility:{status:"waived"}}]});
 expect(deriveEquipment({...mix(14),...active,effetti_equipaggiamento:{attuned:[]}},loaded).scores.int).toBe(16);
});
