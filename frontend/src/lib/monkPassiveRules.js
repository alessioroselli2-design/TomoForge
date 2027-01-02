// 2014 PHB p. 92: class-level (not total level) passive ki benefits.
// Spoken-language comprehension is not literacy or a new saved proficiency.
import {gameClassContexts} from "./classFeatures";
import {activePolymorph} from "./shapechanger";
const monkLevel=(a,refs=[])=>gameClassContexts(a,refs).find(c=>c.id==="monk"&&c.edition==="2014")?.level??0;
export const monkSpokenLanguages=(a,refs=[])=>monkLevel(a,refs)>=13&&!activePolymorph(a);
export const monkTimelessBody=(a,refs=[])=>monkLevel(a,refs)>=15&&!activePolymorph(a);
export const monkSpeechDescription="Comprende tutte le lingue parlate; ogni creatura che comprende una lingua può capire ciò che dice. Non conferisce lettura o scrittura.";
