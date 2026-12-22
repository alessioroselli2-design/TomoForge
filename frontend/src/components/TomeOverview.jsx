import React, { useMemo } from "react";
import { ArrowRight, BookOpen, Compass, UserRound } from "lucide-react";
import { readCampaigns } from "@/lib/campaigns";
import { latestCampaign, latestCharacter, recentCards, characterSubtitle } from "@/lib/tomeOverview";
import { typeIcon, typeLabel } from "@/lib/cardTypes";

const rowStyle="flex min-h-12 min-w-0 items-center gap-3 px-3 py-3 text-left hover:bg-gold/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold";

export default function TomeOverview({ cards, ready, owner, navigate }) {
  const { campaign, unavailable } = useMemo(() => {
    if(!owner)return {campaign:null,unavailable:false};
    try{return {campaign:latestCampaign(readCampaigns(owner,window.localStorage)),unavailable:false};}
    catch{return {campaign:null,unavailable:true};}
  },[owner]);
  const character=ready?latestCharacter(cards):null;
  const recent=ready?recentCards(cards):[];
  return (
    <section className="mt-5 grid gap-3 lg:grid-cols-[1.05fr_.95fr]" data-testid="tome-overview" aria-label="Panoramica del tomo">
      <div className="border border-gold-deep/50 bg-gradient-to-br from-card to-[#21190f] p-4 sm:p-5">
        <h2 className="font-heading text-2xl text-gold">Riprendi l’avventura</h2>
        <div className="mt-3 grid divide-y divide-gold-deep/30 border border-gold-deep/35 bg-obsidian/50">
          <button type="button" className={rowStyle} onClick={()=>navigate(character?`/carta/${encodeURIComponent(character.id)}/scheda`:"/personaggi")} data-testid="resume-character">
            <span className="grid h-10 w-10 shrink-0 place-items-center border border-gold-deep/50 bg-card text-gold"><UserRound size={20}/></span>
            <span className="min-w-0 flex-1"><span className="block font-label text-[10px] tracking-wide text-gold/80">PERSONAGGI</span><strong className="block mt-0.5 text-base truncate">{character?.name || "I tuoi personaggi"}</strong><span className="block text-xs text-foreground/75 truncate">{character ? characterSubtitle(character) : "Apri le schede e la modalità gioco"}</span></span>
            <ArrowRight className="h-4 w-4 shrink-0 text-gold" aria-hidden="true"/>
          </button>
          <button type="button" className={rowStyle} onClick={()=>navigate(campaign?`/campagne?id=${encodeURIComponent(campaign.id)}`:"/campagne")} data-testid="resume-campaign">
            <span className="grid h-10 w-10 shrink-0 place-items-center border border-gold-deep/50 bg-card text-gold"><Compass size={20}/></span>
            <span className="min-w-0 flex-1"><span className="block font-label text-[10px] tracking-wide text-gold/80">CAMPAGNE</span><strong className="block mt-0.5 text-base truncate">{campaign?.title || "Le tue campagne"}</strong><span className="block text-xs text-foreground/75 truncate">{campaign?.setting || (unavailable?"Apri l’archivio per verificarlo":"Diario, missioni e carte collegate")}</span></span>
            <ArrowRight className="h-4 w-4 shrink-0 text-gold" aria-hidden="true"/>
          </button>
        </div>
      </div>
      <div className="border border-gold-deep/45 bg-card/70 p-4 sm:p-5">
        <h2 className="font-heading text-2xl text-gold">Carte recenti</h2>
        {recent.length ? <div className="mt-2 divide-y divide-border">
          {recent.map(card=>{const Icon=typeIcon(card.type);return <button type="button" className="flex w-full min-w-0 items-center gap-3 text-left py-2.5 hover:text-gold" key={card.id} onClick={()=>navigate(`/carta/${encodeURIComponent(card.id)}`)}>
            <Icon className="w-5 h-5 shrink-0 text-gold" aria-hidden="true"/><span className="flex-1 min-w-0"><span className="block text-sm font-medium truncate">{card.name||"Carta senza nome"}</span><span className="block text-xs text-foreground/70">{typeLabel(card.type,card.custom_type)}</span></span><ArrowRight className="w-4 h-4 shrink-0 text-gold" aria-hidden="true"/>
          </button>})}
        </div> : <p className="mt-4 text-sm text-foreground/70 flex items-center gap-2"><BookOpen className="w-4 h-4 shrink-0 text-gold"/>{ready?"Le carte appena create o modificate appariranno qui.":"Le carte recenti compariranno dopo il caricamento."}</p>}
      </div>
    </section>
  );
}
