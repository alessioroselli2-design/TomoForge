import React,{act,useState} from "react";
import {createRoot} from "react-dom/client";
import PanachePanel from "./PanachePanel";
import {sandboxMultiCharacter} from "@/lib/classSandbox";
global.IS_REACT_ACT_ENVIRONMENT=true;
test("Panache records a contested roll and displays actual enemy effect until the player reports its ending",async()=>{
 const attrs={...sandboxMultiCharacter([{classe:"Ladro",livello:9,sottoclasse:"Spadaccino"},{classe:"Guerriero",livello:2}]),competenze:["Persuasione"],maestria_abilita:["persuasione"]};
 const updates=jest.fn(),host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host);
 function Harness(){const [a,set]=useState(attrs);return <PanachePanel attrs={a} refs={[]} onChange={p=>{updates(p);set(old=>({...old,...p}));}}/>}
 const label=prefix=>Array.from(host.querySelectorAll("label")).find(e=>e.textContent.trim().startsWith(prefix));
 const button=title=>Array.from(host.querySelectorAll("button")).find(b=>b.textContent.includes(title));
 const set=async(el,value)=>{expect(el).toBeTruthy();await act(async()=>{const proto=el.tagName==="SELECT"?HTMLSelectElement.prototype:HTMLInputElement.prototype;Object.getOwnPropertyDescriptor(proto,"value").set.call(el,value);el.dispatchEvent(new Event(el.tagName==="SELECT"?"change":"input",{bubbles:true}));});};
 try{
  await act(async()=>root.render(<Harness/>));expect(button("REGISTRA SPAVALDERIA").disabled).toBe(true);
  await set(label("Creatura bersaglio").querySelector("input"),"Capitano");
  await act(async()=>label("La creatura può sentirti").querySelector("input").click());await act(async()=>label("Avete una lingua").querySelector("input").click());
  await set(label("La creatura è ostile").querySelector("select"),"yes");await set(label("Distanza").querySelector("input"),"12");
  await set(label("d20").querySelector("input"),"12");await set(label("Totale della prova").querySelector("input"),"18");
  expect(host.textContent).toContain("23 contro 18");expect(button("REGISTRA SPAVALDERIA").disabled).toBe(false);expect(updates).not.toHaveBeenCalled();
  await act(async()=>button("REGISTRA SPAVALDERIA").click());
  expect(updates.mock.calls[0][0]).toMatchObject({turno_gioco:{action:true,panacheTargets:[{name:"Capitano",kind:"hostile"}]}});
  expect(host.textContent).toContain("Capitano · 10 round");await act(async()=>button("TERMINA EFFETTO").click());
  expect(updates.mock.calls[1][0].turno_gioco.panacheTargets).toEqual([]);
 }finally{await act(async()=>root.unmount());host.remove();}
});
