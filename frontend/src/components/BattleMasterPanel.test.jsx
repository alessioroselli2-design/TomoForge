import React from "react";
import {createRoot} from "react-dom/client";
import {act} from "react";
import BattleMasterPanel from "./BattleMasterPanel";
import {recordClassAttack} from "@/lib/combatActions";
import {classContext} from "@/lib/classFeatures";
import {learnBattleManeuver} from "@/lib/battleMaster";
const source={edition:"2014",title:"Manuale del Giocatore",page:73};
const catalog={edition:"2014",classes:[{name:"Guerriero",source,progression:[]}],subclasses:[{name:"Maestro di Battaglia",parent:"Guerriero",source,progression:[{level:3,label:"Superiorità in Combattimento"}]}],featureInventory:[{id:"ref_7ba271f5cfac5556b68680da460974b1",name:"Colpo Afferrante",parent:"Guerriero",subclass:"Maestro di Battaglia",source:{edition:"2014",title:"Calderone Omnicomprensivo di Tasha",page:43}}],weapons:[{id:"m",name:"Mazza",source,category:"semplice_mischia",damageDice:"1d6",damageType:"contundente"}]};
test("named actual Grappling Strike target is locked and can be registered without retyping the name",async()=>{
 const base={classe:"Guerriero",sottoclasse:"Maestro di Battaglia",livello:3,regolamento:"2014",for:16,des:14,cos:14,car:10,taglia:"Media",competenze:["Atletica"],punti_ferita:30,pf_attuali:30,equipaggiamento:["Mazza"]};
 const a={...base,...learnBattleManeuver(base,catalog,"grapple-strike")};
 const attrs={...a,...recordClassAttack(a,classContext(a),catalog,{weaponId:"m",mode:"melee",roll:"normal",outcome:"hit",target:"other",targetCreature:true,nearbyEnemy:false,grappleFeatTarget:"Orco"})};
 const onChange=jest.fn(),container=document.createElement("div");document.body.appendChild(container);const root=createRoot(container);
 const field=(prefix,selector="input")=>Array.from(container.querySelectorAll("label")).find(e=>e.textContent.trim().startsWith(prefix))?.querySelector(selector);
 const set=async(el,value)=>{expect(el).toBeTruthy();await act(async()=>{const proto=el.tagName==="SELECT"?HTMLSelectElement.prototype:HTMLInputElement.prototype;Object.getOwnPropertyDescriptor(proto,"value").set.call(el,value);el.dispatchEvent(new Event(el.tagName==="SELECT"?"change":"input",{bubbles:true}));});};
 try{
  await act(async()=>root.render(<BattleMasterPanel attrs={attrs} catalog={catalog} refs={[]} onChange={onChange}/>));
  const target=field("Creatura appena colpita");expect(target.value).toBe("Orco");expect(target.readOnly).toBe(true);
  await set(field("Taglia del bersaglio","select"),"large");await set(field("Distanza (m)"),"1.5");await set(field("Mani al tavolo","select"),"free");await set(field("d20 Atletica"),"10");await set(field("d8 superiorità"),"5");await set(field("Totale della prova contrapposta"),"15");
  const button=Array.from(container.querySelectorAll("button")).find(b=>b.textContent==="TENTA DI AFFERRARE");expect(button.disabled).toBe(false);await act(async()=>button.click());expect(onChange).toHaveBeenCalledTimes(1);expect(onChange.mock.calls[0][0].prese_gioco.targets).toEqual([{name:"Orco",pinned:false}]);
 }finally{await act(async()=>root.unmount());container.remove();}
});
