// A physical save total can be entered directly; the app compares the actual
// total to the effective DC. A DM-reported outcome remains available when the
// total was not disclosed (including a resolved special defense).
export function featureSaveResult(dc,saveTotal,reported=""){
 if(!Number.isInteger(dc)||dc<1)return null;
 const supplied=saveTotal!==undefined&&saveTotal!==null&&String(saveTotal).trim()!=="";
 if(!supplied)return ["success","failure"].includes(reported)?{save:reported}:null;
 if(!["string","number"].includes(typeof saveTotal)||!/^[-+]?\d+$/.test(String(saveTotal).trim()))return null;
 const n=Number(saveTotal);if(!Number.isInteger(n)||n< -30||n>99)return null;
 const save=n>=dc?"success":"failure";
 if(reported&&reported!==save)return null;
 return {save,saveTotal:n};
}
