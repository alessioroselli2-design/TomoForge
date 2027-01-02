import {chooseWarlockPact,bindPactBlade,pactBladeBindingCandidates,pactBladeBinding,pactBlade,pactBladePosition,pactBladeAttackBonus,conjurePactBlade,dismissPactBlade,registerPactBladePosition,elapsePactBlade,releasePactBladeLink} from "./warlockPacts";
import {equipmentState,equipCard,unequipCard} from "./characterEquipment";
import {deriveEquipment} from "./dynamicEquipment";
import {ownedWeapons} from "./classPlayCatalog";
import {gameClassContexts} from "./classFeatures";
import {weaponAttackProfile} from "./weaponAttackRules";
import {recordClassAttack} from "./combatActions";
import {nextRound} from "./characterLivingCards";
import {instantDeathEvent} from "./characterPlay";
const source={edition:"2014"};const sword={id:"sword",name:"Spada lunga",category:"guerra_mischia",properties:"versatile (1d10)",damageDice:"1d8",damageType:"tagliente",source};const bow={id:"bow",name:"Arco lungo",category:"guerra_distanza",twoHanded:true,damageDice:"1d8",damageType:"perforante",source};const catalog={edition:"2014",classes:[{name:"Warlock",source,progression:[{level:3,label:"Doni del patto"}]}],weapons:[sword,bow]};
const card={id:"sword-two",name:"Spada lunga",type:"item",reference_ids:["ref-two"],attributes:{}};
const reference={id:"ref-two",is_trusted:true,attributes:{tipo:"Arma (spada lunga)",rarita:"rara",senziente:false,proprieta_e_effetti:{bonus_attacco_danno:2}}};
const entry=c=>({card_id:c.id,name:c.name,type:c.type});
const init={classe:"Warlock",livello:5,regolamento:"2014",for:14,des:12,cos:14,int:10,sag:10,car:16,punti_ferita:40,pf_attuali:40,suppliche_conosciute:["improved-pact-weapon","thirsting-blade"],equipaggiamento:[{card_id:card.id,nome:card.name,reference_id:reference.id}],equipaggiamento_attivo:{main:entry(card)}};
const base=()=>({...init,...chooseWarlockPact(init,catalog,"blade")});const project=(c,ref=reference)=>deriveEquipment(c,{[card.id]:{card,reference:ref}});const bind=(c=base(),ref=reference,opts={})=>({...c,...bindPactBlade(c,catalog,project(c,ref),{cardId:card.id,baseId:sword.id,minutes:60,completed:true,...opts})});
test("bind only an actually held trusted magic weapon, reject known artifact/sentient and short ritual",()=>{
 const a=base();expect(pactBladeBindingCandidates(a,catalog,project(a))[0]).toMatchObject({card_id:card.id,needsArtifact:false,needsSentient:false});
 for(const attrs of [{rarita:"Artefatto (richiede sintonia)"},{senziente:true},{descrizione:"Questa spada è un’arma senziente",senziente:undefined},{magico:false}]){const ref={...reference,attributes:{...reference.attributes,...attrs}};expect(pactBladeBindingCandidates(a,catalog,project(a,ref))).toHaveLength(0);expect(()=>bind(a,ref)).toThrow();}
 expect(()=>bind(a,reference,{minutes:59})).toThrow();expect(()=>bind(a,reference,{completed:false})).toThrow();
 expect(pactBladeBindingCandidates(a,catalog,project(a,{...reference,is_trusted:false}))).toHaveLength(0);
 const unknown={...reference,attributes:{...reference.attributes,senziente:undefined}};expect(()=>bind(a,unknown)).toThrow();expect(pactBladeBinding(bind(a,unknown,{nonSentient:true})).card.card_id).toBe(card.id);
});
test("same real card stays in one hand; no generic duplicate, bonus 2 not 3, proficiency and damage actual",()=>{
 const a=bind(),w=pactBlade(a,catalog),d=project(a),ctx=gameClassContexts(a)[0];expect(w).toMatchObject({pactBoundCardId:card.id,pactWeapon:true,pactSlot:"main"});expect(ownedWeapons(a,catalog,ctx).map(x=>x.id)).toEqual([w.id]);
 expect(pactBladeAttackBonus(a,w,d)).toEqual({bonus:2,improved:false,bound:true});expect(d.rows[0]).toMatchObject({proficient:true,attack:7,damageBonus:4});
 expect(weaponAttackProfile(a,w,{mode:"melee",grip:"one",ability:"for"},catalog,d)).toMatchObject({attackModifier:7,damageModifier:4,damageFormula:"1d8+4 tagliente"});
 const hit=recordClassAttack(a,ctx,catalog,{weaponId:w.id,mode:"melee",roll:"normal",outcome:"hit",target:"other",nearbyEnemy:false,ability:"for",damageRolls:[5]},d);
 expect(hit.turno_gioco.attacks[0]).toMatchObject({pactWeapon:true,magicalAttack:true,attackTotalModifier:7,damageTotalModifier:4,resolvedWeaponDamage:9});expect(hit.turno_gioco.attacks[0].featNotes).toContain("Arma magica vincolata: +2 al tiro e ai danni");
 expect(()=>recordClassAttack(a,ctx,catalog,{weaponId:w.id,mode:"melee",roll:"normal",outcome:"hit",target:"other",nearbyEnemy:false,ability:"for"},null)).toThrow(/verifica/);
 expect(()=>unequipCard(a,"main")).toThrow(/Patto della Lama/);expect(()=>equipCard(a,"main",{id:"other",name:"Altra arma",type:"weapon"},{addToInventory:true})).toThrow(/Patto della Lama/);
});
test("magic weapon without existing bonus gains exactly +1; an unattuned inherent bonus never gains a second one",()=>{
 const zero={...reference,attributes:{...reference.attributes,proprieta_e_effetti:{}}};const a=bind(base(),zero);expect(pactBladeAttackBonus(a,pactBlade(a,catalog),project(a,zero))).toEqual({bonus:1,improved:true,bound:true});
 const need={...reference,attributes:{...reference.attributes,sintonia:"Sì"}},b=bind(base(),need);expect(pactBladeAttackBonus(b,pactBlade(b,catalog),project(b,need))).toEqual({bonus:0,improved:false,bound:true});
});
test("dismiss, recall, drop, retrieve, continuous distance expiry and release preserve the unique physical card",()=>{
 let a=bind();const original=a.equipaggiamento;a={...a,...dismissPactBlade(a)};expect(pactBlade(a,catalog)).toBeNull();expect(pactBladeBinding(a).card.card_id).toBe(card.id);expect(equipmentState(a)).toEqual({});expect(()=>equipCard(a,"off",card)).toThrow(/Patto della Lama/);
 expect(()=>conjurePactBlade(a,catalog,bow.id,"off")).toThrow();a={...a,...conjurePactBlade(a,catalog,sword.id,"off")};expect(equipmentState(a).off.card_id).toBe(card.id);expect(a.equipaggiamento).toEqual(original);
 a={...a,...registerPactBladePosition(a,{kind:"drop",distance:1.5})};expect(equipmentState(a)).toEqual({});expect(pactBlade(a,catalog)).toBeNull();a={...a,...registerPactBladePosition(a,{kind:"recover",hand:"main"})};expect(equipmentState(a).main.card_id).toBe(card.id);
 a={...a,...registerPactBladePosition(a,{kind:"drop",distance:2})};for(let i=0;i<9;i++)a={...a,...nextRound(a)};expect(pactBladePosition(a).remaining).toBe(1);a={...a,...elapsePactBlade(a,1)};expect(pactBladePosition(a).presence).toBe("gone");
 const released=releasePactBladeLink(a,{minutes:60,completed:true});expect(released.arma_patto_evento_gioco).toMatchObject({atFeet:true,reason:"ritual"});a={...a,...released};expect(pactBladeBinding(a)).toBeNull();expect(a.equipaggiamento).toEqual(original);expect(equipmentState(a)).toEqual({});
});
test("binding any verified existing ranged magic weapon is distinct from summoning an ordinary form; death releases stowed weapon",()=>{
 const any={...reference,attributes:{...reference.attributes,tipo:"Arma (qualsiasi arma)"}};let a=base();expect(()=>bindPactBlade(a,catalog,project(a,any),{cardId:card.id,baseId:bow.id,minutes:60,completed:true})).toThrow();const rangedCard={...card,name:"Arma magica fittizia",attributes:{tipo:"Arma (arco lungo)"}};a={...a,equipaggiamento:[{card_id:rangedCard.id,nome:rangedCard.name}],equipaggiamento_attivo:{main:entry(rangedCard)}};const d=deriveEquipment(a,{[rangedCard.id]:{card:rangedCard,reference:any}});a={...a,...bindPactBlade(a,catalog,d,{cardId:rangedCard.id,baseId:bow.id,minutes:60,completed:true})};expect(pactBlade(a,catalog)).toMatchObject({category:"guerra_distanza",baseId:bow.id});a={...a,...dismissPactBlade(a)};const killed=instantDeathEvent(a).patch;expect(killed.arma_patto_legata_gioco).toBeNull();expect(killed.arma_patto_evento_gioco).toMatchObject({atFeet:true,reason:"death"});
});
