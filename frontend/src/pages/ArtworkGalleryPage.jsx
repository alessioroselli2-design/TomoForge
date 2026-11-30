import React from "react";
import { Link } from "react-router-dom";
import Navbar from "@/components/Navbar";
import { ArtworkGallery } from "@/components/ArtworkGallery";
export default function ArtworkGalleryPage(){
 return <div className="min-h-screen bg-obsidian"><Navbar/>
  <main className="max-w-6xl mx-auto px-4 sm:px-8 py-8 space-y-5">
   <Link to="/collezione" className="text-sm text-gold">← Torna alla collezione</Link>
   <h1 className="font-display text-3xl sm:text-5xl tf-gold-text">Galleria artwork</h1>
   <p className="font-body text-muted-foreground">Le illustrazioni generate e caricate restano disponibili anche senza una carta. Puoi visualizzare e scaricare l'originale oppure riutilizzarlo dalla forgia.</p>
   <ArtworkGallery/>
  </main></div>;
}
