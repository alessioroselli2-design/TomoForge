import {readThoughts,readSurfaceThoughts,knowledgeSuggestion,knowledgeState,visionsOfPast} from "./knowledgeCleric";
import {nextRound} from "./characterLivingCards";
import {restGame} from "./characterPlay";
import {applyDomainChannel} from "./domainChannelRules";
import {knownToolKeys} from "./proficiencyRules";
const a={classe:"Chierico",sottoclasse:"Dominio della Conoscenza",livello:17,regolamento:"2014",sag:16,punti_ferita:80,pf_attuali:50,slot_incantesimi:[{livello:2,totale:3,usati:0}]};
const spell={id:"s",name:"Suggestione",type:"spell",attributes:{livello:2,scuola:"Ammaliamento",tempo_lancio:"1 azione",durata:"8 ore",concentrazione:"Sì"}};
const catalog={edition:"2014",baseSpells:[spell],tools:[{id:"t",name:"Arnesi da Scasso",source:{edition:"2014"}}],subclasses:[{name:a.sottoclasse,parent:a.classe,source:{edition:"2014"},progression:[{level:2,label:"Conoscenze Secolari"}]}]};
test("Read Thoughts actual save, long rest block on success, failed save allows Suggestion without slot",()=>{
 const e={target:"A",distance:18,visible:true,save:18},p=readThoughts(a,e),b={...a,...p,...nextRound({...a,...p})};
 expect(p.conoscenza_gioco.lastRead.success).toBe(true);expect(()=>readThoughts(b,e)).toThrow();
 expect(knowledgeState({...b,...restGame(b,"lungo")}).blocked).toEqual([]);
 const q=readThoughts(a,{...e,save:10}),c={...a,...q,...nextRound({...a,...q})};
 expect(readSurfaceThoughts(c,{target:"A",distance:18,thoughts:"Un ricordo"}).conoscenza_gioco.lastThoughts.thoughts).toBe("Un ricordo");
 const r=knowledgeSuggestion(c,{target:"A",distance:9,hears:true,understands:true,immune:false,request:"Vai a casa",reasonable:true},catalog);
 expect(r.slot_incantesimi).toBeUndefined();expect(r.conoscenza_gioco.lastSuggestion.saveFailure).toBe(true);expect(r.effetti_attivi[0].concentration).toBe(true);
});
test("Visions actual time and one per rest; temporary tool proficiency",()=>{
 const p=visionsOfPast(a,{mode:"area",subject:"Sala",minutes:2,meditated:true,events:["Un'ombra"]});expect(p.conoscenza_gioco.lastVision.minutes).toBe(2);expect(()=>visionsOfPast({...a,...p},{mode:"area",subject:"Sala",minutes:2,meditated:true,events:[]})).toThrow();
 expect(knowledgeState({...a,...p,...restGame({...a,...p},"breve")}).visionsUsed).toBe(false);
 const q=applyDomainChannel(a,catalog,"knowledge",{kind:"tool",tool:"t"}).patch;expect(knownToolKeys({...a,...q})).toContain("arnesi da scasso");
});
test('Read Thoughts and Visions use effective Wisdom in DC, minutes and lookback, not saved base',()=>{
 const dynamic={status:'ready',hasActive:true,scores:{sag:22}};
 const p=readThoughts(a,{target:'Orco',distance:9,visible:true,save:19},[],dynamic);
 expect(p.conoscenza_gioco.lastRead).toMatchObject({dc:20,save:19,success:false});
 const q=visionsOfPast(a,{mode:'area',subject:'Castello',minutes:20,events:['Evento'],meditated:true},[],dynamic);
 expect(q.conoscenza_gioco.lastVision).toMatchObject({minutes:20,lookbackDays:22});
 expect(a.sag).toBe(16);
});
