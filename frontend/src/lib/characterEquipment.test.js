import { equipmentState, inEquipmentInventory, canFitEquipment, assignedEquipmentSlot, equipCard, unequipCard } from "./characterEquipment";
const sword={id:"sword",type:"weapon",name:"Spada lunga",reference_ids:["r-sword"]};
const shield={id:"shield",type:"armor",name:"Scudo"};
const armor={id:"armor",type:"armor",name:"Armatura di cuoio"};
const potion={id:"potion",type:"item",name:"Pozione"};
const attributes={equipaggiamento:[{reference_id:"r-sword",nome:"Spada"}, "Scudo", "Armatura di cuoio"],classe_armatura:"14",slot_incantesimi:[{livello:1,totale:2,usati:1}],effetti_attivi:[]};

test("inventory matching respects linked source, exact names and existing string inventory",()=>{
 expect(inEquipmentInventory(attributes,sword)).toBe(true);
 expect(inEquipmentInventory(attributes,shield)).toBe(true);
 expect(inEquipmentInventory({equipaggiamento:"Corda,  Scudo\nSpada lunga"},sword)).toBe(true);
 expect(inEquipmentInventory({equipaggiamento:["Spada lunga +1"]},sword)).toBe(false);
 expect(inEquipmentInventory({equipaggiamento:[" scUDO "]},shield)).toBe(true);
});
test("rejects non equipment and unrelated slot types",()=>{
 expect(canFitEquipment("armor",sword)).toBe(false);
 expect(canFitEquipment("armor",armor)).toBe(true);
 expect(canFitEquipment("off",shield)).toBe(true);
 expect(canFitEquipment("main",{...sword,type:"spell"})).toBe(false);
 expect(()=>equipCard(attributes,"unknown",sword)).toThrow(/spazio/);
});
test("equipping a card already in inventory changes only visual slots",()=>{
 const patch=equipCard(attributes,"main",sword);
 expect(patch).toEqual({equipaggiamento_attivo:{main:{card_id:"sword",name:"Spada lunga",type:"weapon"}}});
 expect(attributes).not.toHaveProperty("equipaggiamento_attivo");
 expect(patch).not.toHaveProperty("classe_armatura");
});
test("adding a new card requires explicit consent; retains existing inventory shape",()=>{
 expect(()=>equipCard(attributes,"ready1",potion)).toThrow(/Conferma/);
 const patch=equipCard(attributes,"ready1",potion,{addToInventory:true});
 expect(patch.equipaggiamento).toEqual([...attributes.equipaggiamento,"Pozione"]);
 expect(equipCard({equipaggiamento:"Corda, Scudo"},"ready1",potion,{addToInventory:true}).equipaggiamento).toBe("Corda, Scudo\nPozione");
 expect(equipCard({},"ready1",potion,{addToInventory:true}).equipaggiamento).toEqual(["Pozione"]);
 expect(()=>equipCard({equipaggiamento:123},"ready1",potion,{addToInventory:true})).toThrow(/Formato/);
});
test("moving an equipped card is explicit and atomic, not duplicated",()=>{
 const a={...attributes,...equipCard(attributes,"main",sword)};
 expect(assignedEquipmentSlot(a,"sword")).toBe("main");
 expect(()=>equipCard(a,"off",sword)).toThrow(/spostamento/);
 expect(equipCard(a,"off",sword,{move:true})).toEqual({equipaggiamento_attivo:{off:{card_id:"sword",name:"Spada lunga",type:"weapon"}}});
 expect(equipCard(a,"main",sword)).toEqual({});
 expect(a.equipaggiamento_attivo.main.card_id).toBe("sword");
});
test("replacing or storing a card never deletes inventory or changes other equipped cards",()=>{
 const a={...attributes,...equipCard(attributes,"main",sword)};
 const b={...a,...equipCard(a,"armor",armor)};
 const c={...b,...equipCard(b,"main",shield)};
 expect(c.equipaggiamento_attivo.main.card_id).toBe("shield");
 expect(c.equipaggiamento_attivo.armor.card_id).toBe("armor");
 expect(c.equipaggiamento).toEqual(attributes.equipaggiamento);
 expect(unequipCard(c,"main")).toEqual({equipaggiamento_attivo:{armor:{card_id:"armor",name:"Armatura di cuoio",type:"armor"}}});
 expect(unequipCard(c,"ready2")).toEqual({});
});
test("invalid saved equipment is protected against silent overwrites",()=>{
 const corrupt={...attributes,equipaggiamento_attivo:{main:{card_id:"sword"},off:{card_id:"sword"}}};
 expect(()=>equipmentState(corrupt)).toThrow();
 expect(()=>equipCard(corrupt,"main",sword)).toThrow();
 expect(()=>unequipCard(corrupt,"main")).toThrow();
 const duplicate={equipaggiamento_attivo:{main:{card_id:"sword",name:sword.name,type:"weapon"},off:{card_id:"sword",name:sword.name,type:"weapon"}}};
 expect(()=>equipmentState(duplicate)).toThrow();
});
