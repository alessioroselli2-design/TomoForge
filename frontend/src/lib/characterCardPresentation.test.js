import {characterCardPresentation,readyCharacterPresentation,resolveCharacterPresentation} from "./characterCardPresentation";
import {deriveEquipment} from "./dynamicEquipment";
import {buildFrontBlueprint} from "./cardFrontBlueprint";
import {api} from "./api";

jest.mock("./api",()=>({api:{get:jest.fn()}}));
const armor={id:"hide",type:"armor",name:"Cuoio",attributes:{classe_armatura:"11 + modificatore di Des"}};
const shield={id:"shield",type:"armor",name:"Scudo",attributes:{categoria_armatura:"scudo",classe_armatura:"+2 alla CA"}};
const slot=card=>({card_id:card.id,name:card.name,type:card.type});
const character={id:"hero",type:"character",name:"Druido",attributes:{classe:"Druido",livello:"5",des:"15",for:"10",classe_armatura:"2",effetti_equipaggiamento:{baseAc:12},equipaggiamento_attivo:{armor:slot(armor),off:slot(shield)}}};
const loaded={hide:{card:armor},shield:{card:shield}};
const project=(c,data)=>characterCardPresentation(c,{...deriveEquipment(c.attributes,data),hasActive:Object.keys(c.attributes.equipaggiamento_attivo||{}).length>0});
beforeEach(()=>jest.clearAllMocks());
test("same effective CA reaches the card blueprint, without changing its saved values",()=>{
 const view=project(character,loaded);
 expect(view.attributes.classe_armatura).toBe("15");
 expect(character.attributes.classe_armatura).toBe("2");
 expect(character.attributes.effetti_equipaggiamento.baseAc).toBe(12);
 expect(buildFrontBlueprint(view).highlights).toContainEqual(expect.objectContaining({label:"CA",value:"15"}));
 const unequipped={...character,attributes:{...character.attributes,equipaggiamento_attivo:{}}};
 expect(project(unequipped,{}).attributes.classe_armatura).toBe("12");
});
test("weapon/item characteristics and resistances are projected with base attributes preserved",()=>{
 const view=characterCardPresentation(character,{status:"ready",hasActive:true,ac:15,scores:{for:21,des:15},resistances:["fulmine","tuono"]});
 expect(view.attributes).toMatchObject({for:"21",des:"15",resistenze:"fulmine, tuono"});
 expect(character.attributes.for).toBe("10");
});
test("print resolver loads equipped cards from raw character and never recalculates a projected character",async()=>{
 api.get.mockImplementation(path=>Promise.resolve({data:path==="/cards/hide"?armor:shield}));
 const view=await resolveCharacterPresentation(character);
 expect(view.attributes.classe_armatura).toBe("15");
 expect(api.get).toHaveBeenCalledTimes(2);
 expect(await resolveCharacterPresentation(view)).toBe(view);
 expect(api.get).toHaveBeenCalledTimes(2);
});
test("failed sources do not silently display or export stale AC",async()=>{
 const view=characterCardPresentation(character,{status:"loading",hasActive:true});
 expect(view.attributes.classe_armatura).toBe("—");
 expect(readyCharacterPresentation(view)).toBe(false);
 await expect(resolveCharacterPresentation(view)).rejects.toThrow("non verificati");
 api.get.mockRejectedValue(new Error("offline"));
 await expect(resolveCharacterPresentation(character)).rejects.toThrow("non verificati");
});
test("non-character cards remain identical; plain characters use original CA when no equipment is linked",async()=>{
 expect(await resolveCharacterPresentation(armor)).toBe(armor);
 const basic={id:"basic",type:"character",attributes:{classe_armatura:"13"}};
 expect((await resolveCharacterPresentation(basic)).attributes.classe_armatura).toBe("13");
 expect(api.get).not.toHaveBeenCalled();
});
test("Monk with shield prints regular armor class, not the disabled Monk formula",async()=>{
 const monk={id:"monk",type:"character",attributes:{classe:"Monaco",livello:5,regolamento:"2014",des:16,sag:16,cos:14,classe_armatura:"16",equipaggiamento_attivo:{off:slot(shield)}}};
 api.get.mockImplementation(()=>Promise.resolve({data:shield}));
 const view=await resolveCharacterPresentation(monk);
 expect(view.attributes.classe_armatura).toBe("15");
 expect(monk.attributes.classe_armatura).toBe("16");
 expect(buildFrontBlueprint(view).highlights).toContainEqual(expect.objectContaining({label:"CA",value:"15"}));
});

test("marked base movement projects class speed to the printed character while preserving stored base",async()=>{
 const monk={id:"speed",type:"character",attributes:{classe:"Monaco",livello:6,regolamento:"2014",des:16,sag:16,cos:14,velocita:"9 m",velocita_base_gioco:{version:1,origin:"entered"}}};
 expect((await resolveCharacterPresentation(monk)).attributes.velocita).toBe("13,5 m");
 expect(monk.attributes.velocita).toBe("9 m");
 expect((await resolveCharacterPresentation({...monk,attributes:{...monk.attributes,velocita_base_gioco:undefined,velocita:"13,5 m"}})).attributes.velocita).toBe("13,5 m");
});

test("live casting summary preserves saved campaign override while card print reflects effective equipped Wisdom",()=>{
 const raw={id:"druid",type:"character",name:"Druido",attributes:{classe:"Druido",livello:5,regolamento:"2014",sag:16,caratteristica_incantatore:"Saggezza",modificatore_incantatore:"+3",cd_incantesimi:"15",bonus_attacco_incantesimi:"+6",classe_armatura:13}};
 const view=characterCardPresentation(raw,{status:"ready",hasActive:true,scores:{sag:22},ac:13});
 expect(view.attributes).toMatchObject({sag:"22",cd_incantesimi:"18",modificatore_incantatore:"+6",bonus_attacco_incantesimi:"+9"});
 expect(raw.attributes).toMatchObject({sag:16,cd_incantesimi:"15",modificatore_incantatore:"+3",bonus_attacco_incantesimi:"+6"});
 const pending=characterCardPresentation(raw,{status:"loading",hasActive:true});expect(pending.attributes.cd_incantesimi).toBe("—");
});
