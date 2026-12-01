import {waitForExportImage,loadExportArtwork} from "./exportArtwork";

test("complete broken images are not considered loaded",async()=>{
 expect(await waitForExportImage({complete:true,naturalWidth:0,naturalHeight:0})).toBe(false);
 expect(await waitForExportImage({complete:true,naturalWidth:1200,naturalHeight:500})).toBe(true);
});
test("waits for delayed image pixels and releases listeners",async()=>{
 const events={};
 const image={complete:false,naturalWidth:0,naturalHeight:0,loading:"lazy",
  addEventListener:(name,fn)=>{events[name]=fn;},removeEventListener:name=>{delete events[name];}};
 const result=waitForExportImage(image);
 expect(image.loading).toBe("eager");
 image.complete=true;image.naturalWidth=1200;image.naturalHeight=500;events.load();
 expect(await result).toBe(true);expect(events).toEqual({});
});
test("recovery loads original with CORS and rejects broken pixels",async()=>{
 class Good{
  set src(value){this.url=value;this.complete=true;this.naturalWidth=1200;this.naturalHeight=500;}
  decode(){return Promise.resolve();}
 }
 const image=await loadExportArtwork("/original.webp",{ImageClass:Good});
 expect(image.crossOrigin).toBe("anonymous");expect(image.url).toBe("/original.webp");
 class Broken{set src(value){this.complete=true;this.naturalWidth=0;}}
 await expect(loadExportArtwork("/original.webp",{ImageClass:Broken})).rejects.toThrow("Artwork non caricato");
});
