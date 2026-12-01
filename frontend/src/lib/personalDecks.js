// Device-local, account-scoped deck metadata. A deck only references card IDs.
export const deckStorageKey=owner=>"tf-personal-decks-v1:"+encodeURIComponent(owner);
const ids=values=>Array.from(new Set((Array.isArray(values)?values:[]).filter(v=>typeof v==="string"&&v.trim())));
export function readDecks(owner,storage){
 if(!owner)return [];
 const value=JSON.parse(storage.getItem(deckStorageKey(owner))||"[]");
 if(!Array.isArray(value))throw new Error("Archivio mazzi non valido");
 return value.filter(d=>d&&typeof d.id==="string"&&typeof d.name==="string"&&d.name.trim()).map(d=>({id:d.id,name:d.name,cardIds:ids(d.cardIds)}));
}
export function writeDecks(owner,decks,storage){
 if(!owner)throw new Error("Accedi prima di salvare un mazzo");
 storage.setItem(deckStorageKey(owner),JSON.stringify(decks));
 return decks;
}
export function createDeck(decks,id,name,cardIds=[]){
 const clean=String(name||"").trim().slice(0,80);
 if(!clean)throw new Error("Inserisci il nome del mazzo");
 if(decks.some(d=>d.id===id))throw new Error("Identificativo già presente");
 return [...decks,{id,name:clean,cardIds:ids(cardIds)}];
}
export function changeDeck(decks,id,{name,add=[],remove=[]}={}){
 return decks.map(d=>{
  if(d.id!==id)return d;
  const title=name===undefined?d.name:String(name).trim().slice(0,80);
  if(!title)throw new Error("Inserisci il nome del mazzo");
  return {...d,name:title,cardIds:ids([...d.cardIds,...add]).filter(cardId=>!remove.includes(cardId))};
 });
}
export function removeDeck(decks,id){return decks.filter(d=>d.id!==id);}
export function deckCards(cards,deck){
 if(!deck)return cards;
 const lookup=new Map(cards.map(c=>[c.id,c]));
 return deck.cardIds.map(id=>lookup.get(id)).filter(Boolean);
}

 // Only cards not already in the target deck can be added.
 export function availableDeckCards(cards,deck){
  const existing=new Set(deck?.cardIds||[]);
  return cards.filter(card=>!existing.has(card.id));
 }
 export function mergeDeckSelection(previous,visible){
  return Array.from(new Set([...previous,...visible.map(card=>card.id)]));
 }
