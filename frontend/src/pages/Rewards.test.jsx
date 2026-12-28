import React,{act} from "react";
import {createRoot} from "react-dom/client";
import {MemoryRouter,Routes,Route,Link} from "react-router-dom";
import CharacterRewardInbox from "@/components/CharacterRewardInbox";
import CharacterEvolutionInbox from "@/components/CharacterEvolutionInbox";
import {readEvolutionProposals,EVOLUTION_KEY} from "@/lib/cardEvolutions";
import CardEvolutionHistory from "@/components/CardEvolutionHistory";
import {readDirectRewards} from "@/lib/directRewards";
import Rewards from "./Rewards";
import {api} from "@/lib/api";
global.IS_REACT_ACT_ENVIRONMENT=true;
jest.mock("@/lib/api",()=>({api:{get:jest.fn(),post:jest.fn(),put:jest.fn()},artworkUrl:path=>"/art/"+path}));
jest.mock("@/context/AuthContext",()=>({useAuth:()=>({user:{user_id:"test"},loading:false})}));
jest.mock("@/components/Navbar",()=>()=>null);
jest.mock("@/components/TradingCard",()=>({CardFront:({card})=><div>{card.name} originale</div>}));
jest.mock("sonner",()=>({toast:{error:jest.fn(),success:jest.fn()}}));
const code="abc."+"f".repeat(64);
const card={id:"card",type:"weapon",name:"Spada",attributes:{danno:"1d8"}};
const potion={id:"potion",type:"item",name:"Pozione"};
let host,root;
beforeEach(()=>{localStorage.clear();jest.clearAllMocks();host=document.createElement("div");document.body.appendChild(host);root=createRoot(host);});
afterEach(async()=>{await act(async()=>root.unmount());host.remove();});
const click=async title=>{const btn=[...host.querySelectorAll("button")].find(b=>b.textContent.trim()===title);expect(btn).toBeTruthy();await act(async()=>btn.click());};
test("creates one link for selected equipment, with no automatic generation",async()=>{
 api.get.mockResolvedValue({data:[card,potion,{id:"char",type:"character",name:"PG"}]});
 api.post.mockResolvedValue({data:{token:code,expires_at:123456}});
 await act(async()=>root.render(<MemoryRouter initialEntries={["/ricompense?mode=send"]}><Rewards/></MemoryRouter>));
 await click("COLLEZIONE");await act(async()=>{await new Promise(r=>setTimeout(r,20));});
 expect(api.post).not.toHaveBeenCalled();
 const delivery=host.querySelector('select[aria-label="Personaggio destinatario"]');
 expect(delivery.value).toBe("char");
 await act(async()=>{delivery.value="__link__";delivery.dispatchEvent(new Event("change",{bubbles:true}));});
 for(const name of ["Spada","Pozione"]){const choice=[...host.querySelectorAll("button")].find(b=>b.textContent.includes(name));await act(async()=>choice.click());}
 await click("CREA LINK DEL BOTTINO");
 expect(api.post).toHaveBeenCalledWith("/rewards/create",{items:[{kind:"card",id:"card"},{kind:"card",id:"potion"}]},{timeout:20000});
 expect(host.querySelector('textarea[aria-label="Collegamento della ricompensa"]').value).toContain("/ricompense#"+code);
});
test("opening a link previews automatically, then claims bundle only on confirmation",async()=>{
 api.post.mockResolvedValue({data:{cards:[card,potion],already_received:false}});
 await act(async()=>root.render(<MemoryRouter initialEntries={["/ricompense#"+code]}><Rewards/></MemoryRouter>));
 expect(api.get).not.toHaveBeenCalled();
 expect(api.post.mock.calls.map(c=>c[0])).toEqual(["/rewards/preview"]);
 expect(host.querySelector("textarea")).toBeNull();
 await click("RITIRA BOTTINO");
 expect(api.post.mock.calls.map(c=>c[0])).toEqual(["/rewards/preview","/rewards/claim"]);
 expect(host.textContent).toContain("Il bottino è stato aggiunto alla tua collezione.");
});
test("opens mystery delivery without revealing secret, claims only on confirmation",async()=>{
 const hidden={id:"mystery",type:"item",name:"Anello sconosciuto",attributes:{_tomeforge_mystery:{state:"sealed"}}};
 api.post.mockResolvedValue({data:{cards:[hidden],already_received:false}});
 await act(async()=>root.render(<MemoryRouter initialEntries={["/ricompense?mode=mystery#"+code]}><Rewards/></MemoryRouter>));
 expect(api.post.mock.calls.map(c=>c[0])).toEqual(["/rewards/mystery/preview"]);
 expect(host.textContent).toContain("Anello sconosciuto");
 await click("RITIRA CARTA MISTERIOSA");
 expect(api.post.mock.calls.map(c=>c[0])).toEqual(["/rewards/mystery/preview","/rewards/mystery/claim"]);
});
test("reveals the existing card only after confirmation",async()=>{
 const revealed={id:"mystery",type:"item",name:"Anello delle Stelle"};
 api.post.mockResolvedValue({data:{cards:[revealed],already_received:false}});
 await act(async()=>root.render(<MemoryRouter initialEntries={["/ricompense?mode=reveal#"+code]}><Rewards/></MemoryRouter>));
 expect(api.post.mock.calls.map(c=>c[0])).toEqual(["/rewards/mystery/reveal-preview"]);
 await click("RIVELA LA CARTA");
 expect(api.post.mock.calls.map(c=>c[0])).toEqual(["/rewards/mystery/reveal-preview","/rewards/mystery/reveal"]);
 expect(host.textContent).toContain("La carta originale è stata rivelata");
});
test("Master creates a mystery and stores only his own release link",async()=>{
 localStorage.clear();
 api.get.mockResolvedValue({data:[card]});
 const release="release."+"a".repeat(64);
 api.post.mockResolvedValue({data:{token:code,reveal_token:release,expires_at:Date.now()/1000+3600,reveal_expires_at:Date.now()/1000+86400}});
 await act(async()=>root.render(<MemoryRouter initialEntries={["/ricompense?mode=send"]}><Rewards/></MemoryRouter>));
 await click("MISTERIOSO");await click("COLLEZIONE");
 await act(async()=>{await new Promise(r=>setTimeout(r,20));});
 const choice=[...host.querySelectorAll("button")].find(b=>b.textContent.includes("Spada"));
 await act(async()=>choice.click());
 await click("CREA CARTA MISTERIOSA");
 expect(api.post).toHaveBeenCalledWith("/rewards/mystery/create",{item:{kind:"card",id:"card"},title:"Oggetto misterioso",hint:""},{timeout:20000});
 expect(host.querySelector('textarea[aria-label="Collegamento della ricompensa"]').value).toContain("?mode=mystery#"+code);
 expect(host.querySelector('textarea[aria-label="Link privato di rivelazione"]').value).toContain("?mode=reveal#"+release);
});
test("iOS share contains only a URL and opens the delivery and release directly",async()=>{
 localStorage.clear();
 api.get.mockResolvedValue({data:[card]});
 const release="release."+"a".repeat(64);
 api.post.mockResolvedValue({data:{token:code,reveal_token:release,expires_at:Date.now()/1000+3600,reveal_expires_at:Date.now()/1000+86400}});
 const oldShare=navigator.share;
 Object.defineProperty(navigator,"share",{value:jest.fn().mockResolvedValue(undefined),configurable:true});
 try {
  await act(async()=>root.render(<MemoryRouter initialEntries={["/ricompense?mode=send"]}><Rewards/></MemoryRouter>));
  await click("MISTERIOSO");await click("COLLEZIONE");
  await act(async()=>{await new Promise(r=>setTimeout(r,20));});
  const choice=[...host.querySelectorAll("button")].find(b=>b.textContent.includes("Spada"));
  await act(async()=>choice.click());
  await click("CREA CARTA MISTERIOSA");
  const delivery=window.location.origin+"/ricompense?mode=mystery#"+code;
  const revelation=window.location.origin+"/ricompense?mode=reveal#"+release;
  await click("CONDIVIDI LINK");
  expect(navigator.share).toHaveBeenLastCalledWith({url:delivery});
  await click("CONDIVIDI RIVELAZIONE");
  expect(navigator.share).toHaveBeenLastCalledWith({url:revelation});
  expect([...host.querySelectorAll("a")].find(a=>a.textContent==="APRI RIVELAZIONE").href).toBe(revelation);
  expect([...host.querySelectorAll("a")].find(a=>a.textContent==="APRI COLLEGAMENTO").href).toBe(delivery);
 } finally {
  Object.defineProperty(navigator,"share",{value:oldShare,configurable:true});
 }
});


test("direct mystery delivery from Master to the same owner's character, claim and reveal in app",async()=>{
 const future=Date.now()/1000+3600;
 const release="release."+"a".repeat(64), character={id:"char",type:"character",name:"Druido"};
 const hidden={id:"mystery",type:"item",name:"Oggetto misterioso",attributes:{_tomeforge_mystery:{state:"sealed"}}};
 const actual={id:"mystery",type:"weapon",name:"Spada"};
 api.get.mockResolvedValue({data:[card,character]});
 api.post.mockImplementation(async(path)=>{
  if(path==="/rewards/mystery/create")return {data:{token:code,reveal_token:release,expires_at:future,reveal_expires_at:future}};
  if(path==="/rewards/mystery/claim")return {data:{cards:[hidden]}};
  if(path==="/rewards/mystery/reveal")return {data:{cards:[actual]}};
  throw Error("Unexpected request");
 });
 await act(async()=>root.render(<MemoryRouter initialEntries={["/ricompense?mode=send"]}><Routes><Route path="/ricompense" element={<Rewards/>}/><Route path="/carta/char/scheda" element={<><CharacterRewardInbox characterId="char" onOpenCard={()=>{}}/><Link to="/ricompense?mode=send">MASTER</Link></>}/></Routes></MemoryRouter>));
 await click("MISTERIOSO");await click("COLLEZIONE");await act(async()=>{await new Promise(r=>setTimeout(r,20));});
 await act(async()=>[...host.querySelectorAll("button")].find(b=>b.textContent.includes("Spada")).click());
 expect(host.querySelector('select[aria-label="Personaggio destinatario"]').value).toBe("char");
 await click("CONSEGNA");
 expect(host.querySelector('textarea[aria-label="Collegamento della ricompensa"]')).toBeNull();
 expect(readDirectRewards("test")[0].state).toBe("pending");
 const navigate=async title=>{const link=[...host.querySelectorAll("a")].find(a=>a.textContent===title);expect(link).toBeTruthy();await act(async()=>link.click());};
 await navigate("APRI SCHEDA PERSONAGGIO");
 expect(host.textContent).toContain("Oggetto misterioso");
 expect(host.textContent).not.toContain("Spada");
 expect(host.textContent).not.toContain("RIVELA LA CARTA");
 await click("RITIRA RICOMPENSA");
 expect(readDirectRewards("test")[0].state).toBe("sealed");
 expect(host.textContent).toContain("Mistero sigillato");
 await navigate("MASTER");
 await click("SBLOCCA RIVELAZIONE");
 expect(readDirectRewards("test")[0].state).toBe("ready");
 await navigate("APRI SCHEDA PERSONAGGIO");
 await click("RIVELA LA CARTA");
 expect(host.textContent).toContain("Apri carta: Spada");
 expect(readDirectRewards("test")[0].cards[0].id).toBe("mystery");
 expect(readDirectRewards("test")[0].state).toBe("received");
 expect(api.post.mock.calls.map(c=>c[0])).toEqual(["/rewards/mystery/create","/rewards/mystery/claim","/rewards/mystery/reveal"]);
 expect(readDirectRewards("other")).toEqual([]);
});
test("direct ordinary reward only claims on its character sheet",async()=>{
 const character={id:"char",type:"character",name:"Druido"};
 api.get.mockResolvedValue({data:[card,character]});
 api.post.mockImplementation(async path=>path==="/rewards/create"?{data:{token:code,expires_at:Date.now()/1000+3600}}:{data:{cards:[card]}});
 await act(async()=>root.render(<MemoryRouter initialEntries={["/ricompense?mode=send"]}><Routes><Route path="/ricompense" element={<Rewards/>}/><Route path="/carta/char/scheda" element={<CharacterRewardInbox characterId="char" onOpenCard={()=>{}}/>}/></Routes></MemoryRouter>));
 await click("COLLEZIONE");await act(async()=>{await new Promise(r=>setTimeout(r,20));});
 await act(async()=>[...host.querySelectorAll("button")].find(b=>b.textContent.includes("Spada")).click());
 await click("CONSEGNA");
 expect(api.post.mock.calls.map(c=>c[0])).toEqual(["/rewards/create"]);
 await act(async()=>[...host.querySelectorAll("a")].find(a=>a.textContent==="APRI SCHEDA PERSONAGGIO").click());
 await click("RITIRA RICOMPENSA");
 expect(host.textContent).toContain("Apri carta: Spada");
 expect(api.post.mock.calls.map(c=>c[0])).toEqual(["/rewards/create","/rewards/claim"]);
 expect(readDirectRewards("test")[0].state).toBe("received");
});


test("Master proposes an evolution and character accepts it without duplicate card or repeated power",async()=>{
 const character={id:"char",type:"character",name:"Druido"};
 let stored={...card,version:4,description:"La spada originale.",artwork_path:"original.webp"};
 api.get.mockImplementation(async path=>({data:path==="/cards"?[stored,character]:stored}));
 api.put.mockImplementation(async(path,patch)=>{
  stored={...stored,...patch,version:5};
  // The actual save succeeds, but the client loses its first response.
  throw Error("Connessione interrotta");
 });
 const HistoryRoute=()=> <CardEvolutionHistory card={stored}/>;
 await act(async()=>root.render(<MemoryRouter initialEntries={["/ricompense?mode=evolve"]}><Routes>
  <Route path="/ricompense" element={<Rewards/>}/>
  <Route path="/carta/char/scheda" element={<><CharacterEvolutionInbox characterId="char" onOpenCard={()=>{}}/><Link to="/carta/card">VEDI CARTA</Link></>}/>
  <Route path="/carta/card" element={<HistoryRoute/>}/>
 </Routes></MemoryRouter>));
 const select=host.querySelector('select[aria-label="Carta da evolvere"]');
 await act(async()=>{select.value="card";select.dispatchEvent(new Event("change",{bubbles:true}));});
 const input=host.querySelector('textarea[aria-label="Nuovo potere"]');
 await act(async()=>{Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,"value").set.call(input,"Emana luce stellare.");input.dispatchEvent(new Event("input",{bubbles:true}));});
 await click("INVIA EVOLUZIONE");
 expect(api.put).not.toHaveBeenCalled();
 expect(readEvolutionProposals("test")[0].state).toBe("pending");
 const link=[...host.querySelectorAll("a")].find(a=>a.textContent==="APRI SCHEDA PERSONAGGIO");
 await act(async()=>link.click());
 expect(host.textContent).toContain("Emana luce stellare.");
 await click("EVOLVI CARTA");
 expect(host.querySelector('[role="alert"]').textContent).toContain("Connessione interrotta");
 await click("EVOLVI CARTA");
 expect(api.put).toHaveBeenCalledTimes(1);
 expect(readEvolutionProposals("test")[0].state).toBe("applied");
 expect(stored.id).toBe("card");
 expect(stored.artwork_path).toBe("original.webp");
 expect(stored.attributes.danno).toBe("1d8");
 expect(stored.attributes[EVOLUTION_KEY]).toHaveLength(1);
 expect(host.textContent).toContain("Evoluzione applicata");
 const historyLink=[...host.querySelectorAll("a")].find(a=>a.textContent==="VEDI CARTA");
 await act(async()=>historyLink.click());
 expect(host.textContent).toContain("Storia evolutiva");
 expect(host.textContent).toContain("Emana luce stellare.");
});

test("official evolution is read-only from the linked source and accepted with a fresh verification",async()=>{
 const character={id:"char",type:"character",name:"Druido"};
 let stored={...card,reference_ids:["ref_demo"],version:3,artwork_path:"original.webp"};
 const progression={referenceId:"ref_demo",name:"Spada di prova",revision:"a".repeat(64),sources:[{filename:"Manuale di test",page:12}],stages:[
  {stage:"Dormiente",power:"Una luce leggera."},{stage:"Risvegliato",power:"Una luce più intensa."},{stage:"Esaltato",power:"Una luce dorata."}
 ]};
 api.get.mockImplementation(async path=>{
  if(path==="/cards")return {data:[stored,character]};
  if(path==="/library/ref_demo/evolutions")return {data:{progression}};
  if(path==="/cards/card")return {data:stored};
  throw Error("Unexpected read");
 });
 api.put.mockImplementation(async(path,patch)=>{expect(path).toBe("/cards/card");stored={...stored,...patch,version:stored.version+1};return {data:stored};});
 await act(async()=>root.render(<MemoryRouter initialEntries={["/ricompense?mode=evolve"]}><Routes><Route path="/ricompense" element={<Rewards/>}/><Route path="/carta/char/scheda" element={<CharacterEvolutionInbox characterId="char" onOpenCard={()=>{}}/>}/></Routes></MemoryRouter>));
 const select=host.querySelector('select[aria-label="Carta da evolvere"]');
 await act(async()=>{select.value="card";select.dispatchEvent(new Event("change",{bubbles:true}));});
 await click("DA MANUALE");
 expect(host.querySelector('textarea[aria-label="Nuovo potere"]')).toBeNull();
 expect(host.textContent).toContain("Prossima fase: Risvegliato");
 expect(host.textContent).toContain("Manuale di test · p. 12");
 await click("INVIA EVOLUZIONE");
 expect(readEvolutionProposals("test")[0].mode).toBe("official");
 const link=[...host.querySelectorAll("a")].find(a=>a.textContent==="APRI SCHEDA PERSONAGGIO");
 await act(async()=>link.click());
 expect(host.textContent).toContain("Da manuale");
 await click("EVOLVI CARTA");
 expect(api.get.mock.calls.filter(([p])=>p==="/library/ref_demo/evolutions")).toHaveLength(2);
 expect(api.put).toHaveBeenCalledTimes(1);
 expect(stored.artwork_path).toBe("original.webp");
 expect(stored.attributes[EVOLUTION_KEY][0]).toMatchObject({mode:"official",stage:"Risvegliato",power:"Una luce più intensa."});
 expect(host.textContent).toContain("Evoluzione applicata");
});

test("official option does not invent a progression for an unlinked card",async()=>{
 api.get.mockResolvedValue({data:[card,{id:"char",type:"character",name:"Druido"}]});
 await act(async()=>root.render(<MemoryRouter initialEntries={["/ricompense?mode=evolve"]}><Rewards/></MemoryRouter>));
 const select=host.querySelector('select[aria-label="Carta da evolvere"]');
 await act(async()=>{select.value="card";select.dispatchEvent(new Event("change",{bubbles:true}));});
 await click("DA MANUALE");
 expect(host.textContent).toContain("non è collegata a un riferimento");
 expect([...host.querySelectorAll("button")].find(b=>b.textContent.includes("INVIA EVOLUZIONE")).disabled).toBe(true);
 expect(api.get.mock.calls).toHaveLength(1);
 expect(api.put).not.toHaveBeenCalled();
});
