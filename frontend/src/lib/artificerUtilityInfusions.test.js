import {multiclassComposition} from "./classFeatures";
import {useInfusion,recoverAllInfusionsAtDawn} from "./artificerInfusions";
import {turnState,advanceTurn} from "./turnActions";
const base={...multiclassComposition([{classe:"Guerriero",livello:2},{classe:"Artefice",livello:6,sottoclasse:"Alchimista"}]),for:14,des:14,cos:14,int:16,sag:12,car:10,punti_ferita:50,pf_attuali:50,slot_incantesimi:[{livello:1,totale:4,usati:1},{livello:2,totale:2,usati:2},{livello:4,totale:1,usati:1}]};
const key="stivali del sentiero tortuoso",boots={card_id:"boots",name:"Stivali",type:"item"},ringKey="anello ricarica incantesimi",ring={card_id:"ring",name:"Anello",type:"item"};
const gear=(key,item,extra={})=>({...base,equipaggiamento_attivo:{worn:item},infusioni_artefice:{version:1,known:[key],active:[{key,target:item.card_id,item:item.name,name:key,attune:true,attuned:true,...extra}],replacedAt:0}});
const input={destination:"Porta",distance:4.5,visible:true,unoccupied:true,previouslyOccupied:true};
test("actual worn and attuned boots teleport only to a visible vacant prior location this turn, one bonus no movement or slot",()=>{
 const a=gear(key,boots),p=useInfusion(a,key,"step",{step:input}),b={...a,...p};
 expect(turnState(b)).toMatchObject({bonus:true,lastInfusionStep:{destination:"Porta",distance:4.5,item:"Stivali"}});
 expect(turnState(b).walkingMovement).toBeUndefined();expect(b.slot_incantesimi).toEqual(a.slot_incantesimi);
 expect(()=>useInfusion(b,key,"step",{step:input})).toThrow(/bonus|Azione/);
 for(const step of [{...input,distance:5},{...input,visible:false},{...input,unoccupied:false},{...input,previouslyOccupied:false},{}])expect(()=>useInfusion(a,key,"step",{step})).toThrow();
 expect(()=>useInfusion({...a,equipaggiamento_attivo:{ready1:boots}},key,"step",{step:input})).toThrow(/Indossa/);
 expect(turnState({...b,...advanceTurn(b)}).lastInfusionStep).toBeUndefined();
});
test("ring actually worn; selected spent ordinary or Pact slot <=3, one action and once per dawn",()=>{
 const a=gear(ringKey,ring,{charges:1}),p=useInfusion(a,ringKey,"recover-slot",{slot:0});
 expect(p.slot_incantesimi.map(r=>r.usati)).toEqual([0,2,1]);
 expect(turnState({...a,...p}).action).toBe(true);
 expect(p.infusioni_artefice.active[0].charges).toBe(0);
 expect(()=>useInfusion(a,ringKey,"recover-slot",{slot:2})).toThrow(/livello/);
 expect(()=>useInfusion({...a,equipaggiamento_attivo:{main:ring}},ringKey,"recover-slot",{slot:0})).toThrow(/Indossa/);
 expect(recoverAllInfusionsAtDawn({...a,...p}).infusioni_artefice.active[0].charges).toBe(1);
});
