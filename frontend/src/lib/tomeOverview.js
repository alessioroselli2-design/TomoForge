// Sort a copy: the collection's original ordering and its cache stay unchanged.
const cardTime = card => Date.parse(card?.updated_at || card?.created_at || "") || 0;
export function recentCards(cards = [], limit = 3) {
  return (Array.isArray(cards) ? cards : []).filter(card => card?.id && card?.type)
    .slice().sort((a,b) => cardTime(b)-cardTime(a)).slice(0,limit);
}
export function latestCharacter(cards = []) {
  return recentCards((Array.isArray(cards) ? cards : []).filter(card => card?.type === "character"),1)[0] || null;
}
export function latestCampaign(campaigns = []) {
  return (Array.isArray(campaigns) ? campaigns : []).filter(c => c?.id && c?.title)
    .slice().sort((a,b) => b.updatedAt-a.updatedAt)[0] || null;
}
export function characterSubtitle(card) {
  const attrs=card?.attributes || {};
  const name=Array.isArray(attrs.livelli_classi)&&attrs.livelli_classi.length>=2?attrs.livelli_classi.map(r=>r.classe+" "+r.livello).join(" / "):typeof attrs.classe === "string" ? attrs.classe.trim() : "";
  const level=typeof attrs.livello === "string" || typeof attrs.livello === "number" ? String(attrs.livello).trim() : "";
  return [name,level ? "Livello "+level : ""].filter(Boolean).join(" · ") || "Scheda personaggio";
}
