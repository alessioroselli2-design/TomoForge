import useDynamicEquipment from "./useDynamicEquipment";
import {characterCardPresentation,isPresentedCharacter} from "./characterCardPresentation";

export default function useCharacterCardPresentation(card){
 const character=card?.type==="character"&&!isPresentedCharacter(card);
 const dynamic=useDynamicEquipment(character?card.attributes||{}:{},character?card.id:null);
 return {card:character?characterCardPresentation(card,dynamic):card,dynamic:character?dynamic:null};
}
