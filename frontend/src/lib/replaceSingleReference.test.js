import {replaceSingleReference} from "./replaceSingleReference";
test("switching from Burning Hands to Fireball replaces all rule fields and source links",()=>{
 const old={type:"spell",name:"Mani Infuocate",description:"Cono",story:"Vecchia storia",language:"it",attributes:{livello:"1",danno:"3d6",rituale:"Sì",oldOnly:true},reference_ids:["old"],spell_ids:["old-spell"],rule_sources:[{source_id:"old"}],source_refs:[{page:1}],reference_snapshots:[{id:"old"}],artwork_path:"old.png",appearance:{artwork_zoom:30}};
 const next={...old,...replaceSingleReference(old,{name:"Palla di Fuoco",description:"Esplosione",attributes:{livello:"3",danno:"8d6",gittata:"45 metri"},rule_source:{source_id:"new"},source_refs:[{page:2}]},"new",{livello:"",danno:"",concentrazione:""})};
 expect(next).toMatchObject({name:"Palla di Fuoco",description:"Esplosione",story:"",attributes:{livello:"3",danno:"8d6",gittata:"45 metri",concentrazione:""},reference_ids:["new"],spell_ids:[],rule_sources:[{source_id:"new"}],source_refs:[{page:2}],reference_snapshots:[],artwork_path:"old.png",appearance:{artwork_zoom:30}});
 expect(next.attributes).not.toHaveProperty("rituale");
 expect(next.attributes).not.toHaveProperty("oldOnly");
});
test("missing details on a new entry do not inherit old text, and language follows source",()=>{
 const patch=replaceSingleReference({type:"race",language:"es",name:"Old",story:"Old",description:"Old"},{name:"New",content_language:"it",reference_id:"canonical"},"requested");
 expect(patch).toMatchObject({name:"New",story:"",description:"",attributes:{},language:"it",reference_ids:["canonical"],rule_sources:[],source_refs:[]});
});
