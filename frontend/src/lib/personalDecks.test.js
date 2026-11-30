import {deckStorageKey,readDecks,writeDecks,createDeck,changeDeck,removeDeck,deckCards} from "./personalDecks";
const memory=()=>{const m=new Map();return {getItem:k=>m.get(k)||null,setItem:(k,v)=>m.set(k,v)};};
test("deck membership is unique, shared cards are not copied, names can change",()=>{
 let decks=createDeck([],"d1","Druido",["a","a","b"]);
 decks=createDeck(decks,"d2","Barovia",["a"]);
 decks=changeDeck(decks,"d1",{add:["a","c"],remove:["b"],name:"Incantesimi del Druido"});
 expect(decks[0]).toEqual({id:"d1",name:"Incantesimi del Druido",cardIds:["a","c"]});
 expect(removeDeck(decks,"d1")).toEqual([{id:"d2",name:"Barovia",cardIds:["a"]}]);
});
test("persistence is account scoped and missing cards do not enter print",()=>{
 const storage=memory(),decks=createDeck([],"d","Mazzo",["b","missing","a"]);
 writeDecks("a",decks,storage);
 expect(readDecks("a",storage)).toEqual(decks);
 expect(readDecks("b",storage)).toEqual([]);
 expect(deckStorageKey("a")).not.toBe(deckStorageKey("b"));
 const cards=[{id:"a"},{id:"b"}];
 expect(deckCards(cards,decks[0])).toEqual([{id:"b"},{id:"a"}]);
});
test("invalid storage is not silently replaced",()=>{
 const storage=memory();storage.setItem(deckStorageKey("a"),"corrotto");
 expect(()=>readDecks("a",storage)).toThrow();
 expect(()=>createDeck([],"x"," ")).toThrow();
});

test("direct add excludes existing cards and retains selection across filters",()=>{
 const {availableDeckCards,mergeDeckSelection}=require("./personalDecks");
 const deck={id:"d",name:"Druido",cardIds:["a"]};
 expect(availableDeckCards([{id:"a"},{id:"b"}],deck)).toEqual([{id:"b"}]);
 expect(mergeDeckSelection(["b"],[{id:"c"},{id:"b"}])).toEqual(["b","c"]);
 expect(changeDeck([deck],"d",{add:["b","c","a"]})[0].cardIds).toEqual(["a","b","c"]);
});
