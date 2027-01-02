import PhantomPanel from "./PhantomPanel";
import SoulknifePanel from "./SoulknifePanel";
import CombatAttackPanel from "./CombatAttackPanel";
import React,{act} from "react";
import {createRoot} from "react-dom/client";
import InquisitivePanel from "./InquisitivePanel";
import MastermindPanel from "./MastermindPanel";
import ThiefPanel from "./ThiefPanel";
import ArcaneTricksterPanel from "./ArcaneTricksterPanel";
import {resolveCheck} from "@/lib/checkRules";
import {activateSpell} from "@/lib/characterLivingCards";
global.IS_REACT_ACT_ENVIRONMENT=true;
jest.mock("sonner",()=>({toast:{error:jest.fn()}}));
const a={classe:"Ladro",livello:17,regolamento:"2014",for:10,des:18,cos:14,int:16,sag:16,car:14,punti_ferita:100,pf_attuali:50,linguaggi:["Comune"]};
const source={edition:"2014"},hand={id:"hand",name:"Mano Magica",type:"spell",attributes:{livello:0,tempo_lancio:"1 azione",durata:"1 minuto",concentrazione:"No",scuola:"Evocazione"}};
const catalog={edition:"2014",classes:[{name:"Ladro",source,progression:[{level:1,label:"Attacco Furtivo"}]}],baseSpells:[hand],baseSpellAccess:[{name:hand.name,spellLevel:0,classes:["wizard"],coreIndexed:true}]};
function setup(){const host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host),change=jest.fn();
 const label=(title,tag)=>[...host.querySelectorAll("label")].find(r=>r.textContent.startsWith(title))?.querySelector(tag),button=title=>[...host.querySelectorAll("button")].find(r=>r.textContent===title);
 const set=async(el,v)=>{expect(el).toBeTruthy();await act(async()=>{const p=el.tagName==="SELECT"?HTMLSelectElement.prototype:HTMLInputElement.prototype;Object.getOwnPropertyDescriptor(p,"value").set.call(el,v);el.dispatchEvent(new Event(el.tagName==="SELECT"?"change":"input",{bubbles:true}));});};
 const click=async(el)=>{expect(el).toBeTruthy();await act(async()=>el.click());};
 return {host,root,change,label,button,set,click,close:async()=>{await act(async()=>root.unmount());host.remove();}};
}
test("Indagatore panel uses real Insight result and consumes bonus",async()=>{
 const x=setup();try{await act(async()=>x.root.render(<InquisitivePanel attrs={{...a,sottoclasse:"Indagatore"}} refs={[]} onChange={x.change}/>));
 await x.set(x.label("Creatura","input"),"Orco");await x.click(x.label(" Creatura visibile","input")??x.label("Creatura visibile","input"));
 await x.set(x.label("Totale Inganno","input"),"10");await x.set(x.label("Risultato naturale","input"),"20");await x.click(x.button("REGISTRA PROVA CONTRAPPOSTA"));
 expect(x.change.mock.calls[0][0]).toMatchObject({turno_gioco:{bonus:true},indagatore_gioco:{mark:{target:"Orco",rounds:10}}});
 }finally{await x.close();}
});
test("Pianificatore panel saves one game and two real languages",async()=>{
 const x=setup();try{await act(async()=>x.root.render(<MastermindPanel attrs={{...a,sottoclasse:"Pianificatore"}} refs={[]} catalog={catalog} onChange={x.change}/>));
 await x.set(x.label("Set da gioco","select"),"cards");await x.set(x.label("Nuova lingua 1","select"),"Elfico");await x.set(x.label("Nuova lingua 2","select"),"Nanico");await x.click(x.button("REGISTRA COMPETENZE"));
 expect(x.change.mock.calls[0][0]).toMatchObject({linguaggi:["Comune","Elfico","Nanico"],pianificatore_gioco:{training:{game:"cards",languages:["Elfico","Nanico"]}}});
 }finally{await x.close();}
});
test("Furfante panel starts actual second initiative and resets action economy",async()=>{
 const b={...a,sottoclasse:"Furfante"},attrs={...b,...resolveCheck(b,{kind:"initiative",roll:15,thiefSurprised:false},[],null,catalog).patch};
 const x=setup();try{await act(async()=>x.root.render(<ThiefPanel attrs={attrs} refs={[]} onChange={x.change}/>));
 await x.set(x.label("Iniziativa effettiva","input"),"9");await x.click(x.label(" Il primo turno","input")??x.label("Il primo turno","input"));await x.click(x.button("INIZIA SECONDO TURNO"));
 expect(x.change.mock.calls[0][0]).toMatchObject({turno_gioco:{round:2,action:false,bonus:false,reaction:false},furfante_gioco:{reflex:{status:"used"}}});
 }finally{await x.close();}
});
test("Mistificatore panel controls a genuinely cast spectral hand using bonus action",async()=>{
 const b={...a,sottoclasse:"Mistificatore Arcano"},attrs={...b,...activateSpell(b,hand,{catalog,id:"hand-active"})};
 const x=setup();try{await act(async()=>x.root.render(<ArcaneTricksterPanel attrs={attrs} refs={[]} catalog={catalog} onChange={x.change}/>));
 await x.set(x.label("Oggetto","input"),"Chiave");await x.set(x.label("Distanza mano","input"),"5");await x.set(x.label("Peso","input"),"1");await x.click(x.button("CONTROLLA MANO"));
 expect(x.change.mock.calls[0][0]).toMatchObject({turno_gioco:{bonus:true},mistificatore_gioco:{lastHand:{object:"Chiave",task:"manipulate"}}});
 }finally{await x.close();}
});

test("Fantasma panel creates a real soul token by reaction",async()=>{
 const attrs={...a,sottoclasse:"Fantasma"},x=setup();
 try{await act(async()=>x.root.render(<PhantomPanel attrs={attrs} refs={[]} catalog={catalog} onChange={x.change}/>));
  await x.set(x.label("Creatura morta","input"),"Orco");await x.set(x.label("Distanza (m)","input"),"5");
  await x.click(x.label(" Creatura visibile","input")??x.label("Creatura visibile","input"));
  await x.click(x.label(" Morte effettivamente","input")??x.label("Morte effettivamente","input"));
  await x.click(x.label(" Mano libera","input")??x.label("Mano libera","input"));
  await x.click(x.button("CREA PEGNO"));expect(x.change.mock.calls[0][0]).toMatchObject({turno_gioco:{reaction:true},fantasma_gioco:{tokens:[{name:"Orco",id:1}]}});
 }finally{await x.close();}
});
test("Lama Spirituale panel starts real psychic whispers with a free first use",async()=>{
 const attrs={...a,sottoclasse:"Lama Spirituale"},x=setup();
 try{await act(async()=>x.root.render(<SoulknifePanel attrs={attrs} refs={[]} onChange={x.change}/>));
  await x.set(x.label("Creatura 1","input"),"Alleata");await x.click(x.label(" Visibile","input")??x.label("Visibile","input"));
  await x.click(x.label(" Parla almeno","input")??x.label("Parla almeno","input"));await x.set(x.label("Risultato dado","input"),"3");
  await x.click(x.button("CREA CONNESSIONE"));expect(x.change.mock.calls[0][0]).toMatchObject({turno_gioco:{action:true},lama_spirituale_gioco:{whispers:{targets:["Alleata"],rounds:1800}}});
 }finally{await x.close();}
});
test("Psychic Blade actual attack UI records the chosen free hand and Homing Strike",async()=>{
 const attrs={...a,sottoclasse:"Lama Spirituale"},x=setup();
 try{await act(async()=>x.root.render(<CombatAttackPanel attributes={attrs} sourceRefs={[]} catalog={{...catalog,weapons:[]}} onChange={x.change}/>));
  await x.click(x.host.querySelector('[data-testid="play-attack"]'));await x.set(x.label("Arma","select"),"tf:psychic-blade");
  await x.set(x.label("Mano libera (Lama Psichica)","select"),"main");await x.set(x.label("Creatura bersaglio (Lama Psichica)","input"),"Orco");
  await x.set(x.label("Esito del tiro","select"),"miss");await x.click(x.label(" Colpi a Ricerca","input")??x.label("Colpi a Ricerca","input"));
  await x.set(x.label("Risultato naturale","input"),"5");await x.set(x.label("CA effettiva","input"),"20");await x.set(x.label("Dado psionico","input"),"6");
  const save=x.button("REGISTRA ESITO");expect(save.disabled).toBe(false);await x.click(save);
  expect(x.change.mock.calls[0][0].turno_gioco.attacks[0]).toMatchObject({psychicBlade:true,psychicHand:"main",psychicTarget:"Orco",outcome:"hit",psychicHoming:{success:true}});
 }finally{await x.close();}
});
