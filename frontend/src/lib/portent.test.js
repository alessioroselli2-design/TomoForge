import {sandboxCharacter,sandboxMultiCharacter} from "./classSandbox";
import {recordPortentDice,portentInfo,spendPortent} from "./portent";
import {resolveCheck,resolveConcentrationSave} from "./checkRules";
import {restGame,changeVitals} from "./characterPlay";
import {nextRound} from "./characterLivingCards";
const a=n=>sandboxCharacter("Mago",n,"Scuola di Divinazione"),merge=(a,p)=>({...a,...p});
test("two or three physical results after long rest; no reregister or short-rest recovery",()=>{
 let attrs=a(2);expect(portentInfo(attrs).count).toBe(2);
 expect(()=>recordPortentDice(attrs,[1,2,3])).toThrow(/tutti/);
 attrs=merge(attrs,recordPortentDice(attrs,[2,19]));
 expect(()=>recordPortentDice(attrs,[20,20])).toThrow(/una sola volta/);
 expect(portentInfo(merge(attrs,restGame(attrs,"breve"))).available.map(r=>r.value)).toEqual([2,19]);
 expect(portentInfo(merge(attrs,restGame(attrs,"lungo"))).state).toBeNull();
 expect(portentInfo(a(14)).count).toBe(3);
 expect(portentInfo(sandboxMultiCharacter([{classe:"Mago",livello:13,sottoclasse:"Scuola di Divinazione"},{classe:"Guerriero",livello:2}])).count).toBe(2);
});
test("actual visible creature and identified outside actor, once each actual turn, no action/slot or imaginary enemy result",()=>{
 let attrs=merge(a(14),recordPortentDice(a(14),[1,7,20]));
 const other={index:0,kind:"attack",self:false,target:"Orco",visible:true};
 expect(()=>spendPortent(attrs,{...other,visible:false})).toThrow(/vedere/);
 const first=spendPortent(attrs,other);expect(first.value).toBe(1);expect(Object.keys(first.patch)).toEqual(["portento_gioco"]);
 attrs=merge(attrs,first.patch);
 expect(()=>spendPortent(attrs,{...other,index:1})).toThrow(/già usato/);
 expect(()=>spendPortent(attrs,{...other,index:1,outside:true})).toThrow(/effettivo/);
 const second=spendPortent(attrs,{...other,index:1,outside:true,turnOwner:"Orco"});
 attrs=merge(attrs,second.patch);expect(()=>spendPortent(attrs,{...other,index:2,outside:true,turnOwner:"orco"})).toThrow(/già usato/);
 const next=merge(attrs,nextRound(attrs));expect(spendPortent(next,{...other,index:2}).value).toBe(20);
});
test("own checks replace the entire d20 before rolling even with disadvantage and apply actual modifiers once",()=>{
 let attrs=merge({...a(6),int:16},recordPortentDice(a(6),[18,2]));
 const opts={kind:"ability",ability:"int",externalMode:"disadvantage",portent:{index:0}};
 const r=resolveCheck(attrs,opts);
 expect(r).toMatchObject({die:18,portent:true,total:21});
 expect(r.patch.portento_gioco.spent[0]).toMatchObject({kind:"ability",self:true,value:18});
 expect(()=>resolveCheck(attrs,{...opts,roll:2})).toThrow(/prima/);
 expect(()=>resolveCheck(attrs,{...opts,luckyRoll:4})).toThrow(/prima/);
 attrs=merge(attrs,r.patch);expect(()=>resolveCheck(attrs,{...opts,portent:{index:1}})).toThrow(/già usato/);
});
test("concentration save uses a real reserved Portent result and consumes it atomically",()=>{
 let attrs=merge({...a(6),cos:14,punti_ferita:50,pf_attuali:50,effetti_attivi:[{id:"spell",name:"Benedizione",kind:"spell",concentration:true,mode:"rounds",remaining_rounds:10,note:"",duration_label:"1 minuto"}]},recordPortentDice(a(6),[19,1]));
 attrs=merge(attrs,changeVitals(attrs,"damage",21));
 const r=resolveConcentrationSave(attrs,{portent:{index:0,outside:true,turnOwner:"Goblin"}});
 expect(r.success).toBe(true);
 expect(r.patch.prove_concentrazione).toEqual([]);
 expect(r.patch.portento_gioco.spent[0]).toMatchObject({kind:"save",value:19});
});
