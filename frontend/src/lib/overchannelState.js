export function overchannelUses(a={}){
 const row=a.saturazione_magica_gioco;
 if(row==null)return 0;
 if(row.version!==1||!Number.isInteger(row.uses)||row.uses<1||row.uses>100)throw Error("Registro Saturazione Magica non riconosciuto.");
 return row.uses;
}
export function resetOverchannel(a,rest){
 return rest==="lungo"&&a.saturazione_magica_gioco!=null?{saturazione_magica_gioco:null}:{};
}
