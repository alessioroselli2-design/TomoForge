import {normalizeRuleName as norm} from "./transformationState";
export const campaignFeatSettings=[["generic","Generica / altra ambientazione"],["dragonlance","Dragonlance / Krynn"],["planescape","Planescape / Sigil"],["strixhaven","Strixhaven"],["eberron","Eberron"]];
export const validCampaignSetting=v=>campaignFeatSettings.some(([k])=>k===v);
export function campaignFeatSetting(a){
 const explicit=norm(a.ambientazione_regole);
 if(validCampaignSetting(explicit))return explicit;
 // Exact existing campaign names only; never infer rules from narrative or
 // silently enable a setting-specific feat in a different campaign.
 const known=norm(a.ambientazione??a.campagna);
 return ({dragonlance:"dragonlance",krynn:"dragonlance",planescape:"planescape",sigil:"planescape",strixhaven:"strixhaven",eberron:"eberron"})[known]??"";
}
