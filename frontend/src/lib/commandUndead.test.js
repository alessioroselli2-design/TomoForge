import {sandboxCharacter,sandboxMultiCharacter} from "./classSandbox";
import {commandUndeadInfo,commandUndead,repeatCommandSave,endCommandUndead} from "./commandUndead";
import {nextRound} from "./characterLivingCards";
const attrs=()=>({...sandboxMultiCharacter([{classe:"Mago",livello:14,sottoclasse:"Scuola di Necromanzia"},{classe:"Guerriero",livello:2}]),int:16});
const merge=(a,p)=>({...a,...p}),input={name:"Ghoul",undead:true,visible:true,distance:18,intelligence:7,roll:8,modifier:1};
test("actual Wizard14 and total proficiency DC, visible undead, action, no slot; previous command ends on a real new use",()=>{
 let a=attrs();expect(commandUndeadInfo(a).dc).toBe(16);
 expect(()=>commandUndead({...a,int:""},input)).toThrow(/CD/);
 expect(()=>commandUndead(a,{...input,distance:19})).toThrow(/18 m/);
 expect(()=>commandUndead(a,{...input,visible:false})).toThrow(/visibile/);
 const r=commandUndead(a,input);expect(r.success).toBe(false);expect(r.patch.turno_gioco.action).toBe(true);
 expect(r.patch.comando_non_morti_gioco.active.name).toBe("Ghoul");expect(r.patch).not.toHaveProperty("slot_incantesimi");
 a=merge(merge(a,r.patch),nextRound(merge(a,r.patch)));
 const save=commandUndead(a,{...input,name:"Mummia",roll:20,modifier:0});expect(save.success).toBe(true);
 expect(save.patch.comando_non_morti_gioco).toMatchObject({active:null,immune:["Mummia"]});
 expect(()=>commandUndead(merge(merge(a,save.patch),nextRound(merge(a,save.patch))),{...input,name:"mummia"})).toThrow(/già superato/);
});
test("intelligence 8+ advantage, 12+ actual hourly repeated save; no second action or invented clock elapsed",()=>{
 const a=attrs();
 expect(()=>commandUndead(a,{...input,intelligence:12})).toThrow(/d20/);
 const r=commandUndead(a,{...input,intelligence:12,second:7});expect(r.success).toBe(false);expect(r.mode).toBe("advantage");
 const b=merge(a,r.patch);expect(()=>repeatCommandSave(b,{outcome:"success",elapsedHours:0})).toThrow(/ora/);
 const failed=repeatCommandSave(b,{roll:3,second:4,modifier:1,elapsedHours:1});expect(failed.patch.comando_non_morti_gioco.active.hours).toBe(1);expect(failed.patch).not.toHaveProperty("turno_gioco");
 const success=repeatCommandSave(merge(b,failed.patch),{outcome:"success",elapsedHours:1});expect(success.patch.comando_non_morti_gioco).toMatchObject({active:null,immune:["Ghoul"]});
 expect(commandUndead(a,{...input,intelligence:8,externalMode:"disadvantage"}).mode).toBe("normal");
 expect(commandUndeadInfo(sandboxMultiCharacter([{classe:"Mago",livello:13,sottoclasse:"Scuola di Necromanzia"},{classe:"Guerriero",livello:2}]))).toBeNull();
});
test('Command Undead initial DC uses equipped INT, hourly repeat retains the original event DC',()=>{
 const a=attrs(),dynamic={status:'ready',hasActive:true,scores:{int:22}},r=commandUndead(a,{...input,intelligence:12,roll:18,second:12,modifier:0},[],dynamic);
 expect(r).toMatchObject({dc:19,success:false,total:18});
 const b=merge(a,r.patch),repeat=repeatCommandSave(b,{roll:17,second:18,modifier:0,elapsedHours:1});
 expect(repeat).toMatchObject({dc:19,success:false,total:18});expect(a.int).toBe(16);
});
