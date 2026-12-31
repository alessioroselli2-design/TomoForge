// Stable production address: printed QR codes must work outside protected preview URLs.
const ORIGIN = "https://tomo-forge.vercel.app";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// A reversible 22-character base64url representation of a 16-byte UUID.
// No database, redirect service, tracking or new public identifiers.
function compactId(id) {
  if (!UUID.test(id) || id !== id.toLowerCase()) return id;
  const bytes = id.replace(/-/g,"").match(/../g).map(pair=>String.fromCharCode(parseInt(pair,16))).join("");
  return "~"+btoa(bytes).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
}

export function decodePublicCardId(id) {
  if (typeof id !== "string" || !/^~[A-Za-z0-9_-]{22}$/.test(id)) return id;
  try {
    const bytes=atob(id.slice(1).replace(/-/g,"+").replace(/_/g,"/")+"==");
    if(bytes.length!==16)return id;
    const hex=Array.from(bytes,b=>b.charCodeAt(0).toString(16).padStart(2,"0")).join("");
    const uuid=[hex.slice(0,8),hex.slice(8,12),hex.slice(12,16),hex.slice(16,20),hex.slice(20)].join("-");
    // Reject noncanonical base64 aliases.
    return compactId(uuid)===id?uuid:id;
  }catch{return id;}
}

// Preview builds intentionally emit the already-working production URL until
// the compact decoder ships to production. Old printed links always work.
export const publicDescriptionUrl = (card,{compact=typeof window!=="undefined"&&window.location.origin===ORIGIN}={}) => {
  const id = card?.id;
  if (typeof id !== "string" || !id.trim()) return "";
  const trimmed=id.trim();
  return `${ORIGIN}/d/${encodeURIComponent(compact?compactId(trimmed):trimmed)}`;
};
