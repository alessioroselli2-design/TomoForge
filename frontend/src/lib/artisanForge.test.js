import {artisanBlessing,artisanMetalOptions} from "./clericForge";
import {classFeatures,featurePool} from "./classFeatures";
const a={classe:"Chierico",sottoclasse:"Dominio della Forgia",livello:6,regolamento:"2014",sag:16,punti_ferita:50,pf_attuali:50,equipaggiamento:[{nome:"Lingotto",metallo:true,valore_mo:10},{nome:"Rottami",metallo:true,valore_mo:5},"Mazza"],equipaggiamento_attivo:{main:{card_id:"x",name:"Mazza",type:"weapon"}}};
test("Artisan ritual consumes equivalent metal, adds exact nonmagical item and elapses one hour",()=>{
 const e={name:"Chiave",value:15,metal:true,nonmagical:true,completed:true,materials:[{index:0,value:10,metal:true},{index:1,value:5,metal:true}]};
 expect(artisanMetalOptions(a).map(r=>r.index)).toEqual([0,1]);
 const p=artisanBlessing(a,e),f=classFeatures(a).find(r=>r.id==="channel");expect(p.equipaggiamento).toEqual(["Mazza",{nome:"Chiave",valore_mo:15,metallo:true,magico:false}]);expect(p.turno_gioco.round).toBe(601);
 expect(featurePool({...a,...p},f).available).toBe(featurePool(a,f).available-1);
 expect(()=>artisanBlessing(a,{...e,value:16})).toThrow();expect(()=>artisanBlessing(a,{...e,value:101})).toThrow();
 expect(()=>artisanBlessing(a,{...e,value:15,materials:[{index:2,value:15,metal:true}]})).toThrow();
 expect(()=>artisanBlessing(a,{...e,completed:false})).toThrow();
});
