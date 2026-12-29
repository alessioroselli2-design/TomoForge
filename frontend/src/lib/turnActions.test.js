import {turnState,consumeTurnAction,advanceTurn,resetTurnAfterRest,gameRuleset} from "./turnActions";
test("manual and automated actions share one persistent budget; reset is only on next turn/rest",()=>{
 const a=consumeTurnAction({},"bonus");
 expect(a.turno_gioco).toMatchObject({round:1,bonus:true,action:false,reaction:false,bonusSpell:false});
 expect(()=>consumeTurnAction(a,"bonus",{spell:true})).toThrow(/già utilizzata/);
 const b={...a,...consumeTurnAction(a,"action",{spell:true,cantrip:false,spendsSlot:true})};
 expect(b.turno_gioco).toMatchObject({bonus:true,action:true,otherSpell:true,slotSpell:true});
 expect(advanceTurn(b).turno_gioco).toMatchObject({round:2,action:false,bonus:false,reaction:false,otherSpell:false,slotSpell:false});
 expect(resetTurnAfterRest(b).turno_gioco.action).toBe(false);
 expect(()=>advanceTurn({turno_gioco:{round:2}})).toThrow(/non riconosciuto/);
 expect(turnState({}).round).toBe(1);
 expect(gameRuleset({regolamento:"2024"})).toBe("2024");
 expect(gameRuleset({},[{ruleset:"2024"}])).toBe("2024");
 expect(gameRuleset({},[{ruleset:"2014"},{ruleset:"2024"}])).toBe("2014");
});
