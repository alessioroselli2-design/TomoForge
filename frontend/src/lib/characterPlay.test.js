import {gameNumber,gameVitals,changeVitals,gameSlots,changeSlot,addGameResource,gameResources,changeResource,restGame} from "./characterPlay";
test("damage consumes temporary HP first, healing is capped and zero stays zero",()=>{
 const a={punti_ferita:"40",pf_attuali:"30",pf_temporanei:"5"};
 expect(changeVitals(a,"damage",8)).toEqual({pf_attuali:"27",pf_temporanei:"0"});
 expect(changeVitals(a,"damage",3)).toEqual({pf_attuali:"30",pf_temporanei:"2"});
 expect(changeVitals(a,"damage",99)).toEqual({pf_attuali:"0",pf_temporanei:"0"});
 expect(changeVitals(a,"heal",99)).toEqual({pf_attuali:"40"});
 expect(changeVitals(a,"temporary",2)).toEqual({pf_temporanei:"2"});
 expect(gameVitals({...a,pf_attuali:"0"}).current).toBe(0);
 expect(gameVitals({punti_ferita:"40",pf_attuali:""}).assumed).toBe(true);
 expect(()=>changeVitals({},"damage",1)).toThrow("PF massimi");
 expect(gameNumber("")).toBeNull();expect(gameNumber("-1")).toBeNull();
});
test("slots preserve row metadata and only configured counters recover on short rest",()=>{
 const a={punti_ferita:"30",pf_attuali:"12",pf_temporanei:"4",slot_incantesimi:[{livello:1,totale:4,usati:3},{livello:2,totale:2,usati:2,recupero:"breve"},{livello:3,totale:1,usati:1,recupero:"manuale"}]};
 expect(gameSlots(a).map(s=>s.used)).toEqual([3,2,1]);
 expect(changeSlot(a,0,9).slot_incantesimi[0].usati).toBe(4);
 expect(restGame(a,"breve").slot_incantesimi.map(s=>s.usati)).toEqual([3,0,1]);
 expect(restGame(a,"breve").pf_attuali).toBeUndefined();
 expect(restGame(a,"lungo")).toMatchObject({pf_attuali:"30",pf_temporanei:"0",slot_incantesimi:[{usati:0},{usati:0},{usati:1}]});
 expect(a.slot_incantesimi[0].usati).toBe(3);
});
test("custom resource use and recovery do not invent class rules",()=>{
 let a=addGameResource({}, {id:"r",name:"Forma Selvatica",total:2,recovery:"manuale"});
 a={...a,...changeResource(a,0,1)};
 expect(gameResources(a)[0].used).toBe(1);
 expect(restGame(a,"lungo").risorse_gioco[0].usati).toBe(1);
 const b={risorse_gioco:[{...a.risorse_gioco[0],recupero:"breve"}]};
 expect(restGame(b,"breve").risorse_gioco[0].usati).toBe(0);
 expect(()=>addGameResource(a,{name:"",total:2})).toThrow();
});

test("Starry Form ends at zero HP, not when temporary HP absorb all damage",()=>{
 const form={id:"tf:starry-form",kind:"transformation",transformation:"starry",variant:"archer",name:"Forma Siderale",mode:"rounds",remaining_rounds:100,concentration:false,note:"",duration_label:"10 minuti"};
 const a={punti_ferita:"10",pf_attuali:"2",pf_temporanei:"3",trasformazione_attiva:form};
 expect(changeVitals(a,"damage",3)).toEqual({pf_attuali:"2",pf_temporanei:"0"});
 expect(changeVitals(a,"damage",5)).toEqual({pf_attuali:"0",pf_temporanei:"0",trasformazione_attiva:null});
 expect(changeVitals(a,"current",0)).toEqual({pf_attuali:"0",trasformazione_attiva:null});
 expect(changeVitals({...a,pf_attuali:"0"},"heal",2)).toEqual({pf_attuali:"2",trasformazione_attiva:null});
});
