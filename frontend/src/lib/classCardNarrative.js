// Original editorial introductions for the two PHB 2014 class records whose
// imported description is a technical progression summary, not an opening
// narrative. These are new prose, not transcriptions of the source manuals.
const INTRODUCTIONS = Object.freeze({
  bardo: "Quando gli animi si scaldano in una locanda, una barda pizzica le corde del liuto e intreccia una melodia alle proprie parole, placando la lite. In viaggio raccoglie leggende dimenticate e storie di ogni popolo. Sul campo di battaglia la sua voce ridesta il coraggio dei compagni, mentre l'incanto delle sue note confonde chi tenta di fermarli.",
  esploratore: "All'alba, un esploratore si china sulle impronte lasciate nel fango. Segue la pista tra radici e cespugli fino a intravedere il pericolo, poi guida i compagni oltre un passaggio nascosto. Conosce i sentieri delle terre selvagge, ascolta i segnali del bosco e attinge alla magia della natura per difendere chi attraversa le sue frontiere.",
});

const tidy = value => String(value ?? "").replace(/\s+/g, " ").trim();
const classKey = value => {
  const name = tidy(value).toLowerCase();
  return ["ranger", "esploratore (ranger)"].includes(name) ? "esploratore" : name;
};

/**
 * Only replace the display of the known imported summary. The underlying
 * description, reference snapshots and mechanics remain unchanged. Preserve
 * user-written descriptions, original imported narratives and subclasses.
 */
export function classNarrativeReplacement(card = {}) {
  if (card.type !== "class") return "";
  const key = classKey(card.name);
  if (!Object.prototype.hasOwnProperty.call(INTRODUCTIONS, key)) return "";
  const replacement = INTRODUCTIONS[key];
  const attrs = card.attributes || {};
  if (tidy(attrs._legacy_full_text_before_20261024 || attrs.legacy_full_text_before_20261024)) return "";

  const summary = attrs.riepilogo_carta_20261025;
  const original = tidy(summary?.descrizione_originale);
  const description = tidy(card.description);
  if (summary?.fonte_originale_conservata !== true || summary?.tipo !== "progressione_generale") return "";
  // The Ranger's historical source abridged the list of proficiencies
  // immediately before "Privilegi". Accept only that exact original prefix,
  // with an explicit truncation mark, not a rewritten description.
  const beforeProgression = tidy(description.split(/\s+Privilegi\s*:/i)[0]);
  const truncated = beforeProgression.replace(/[,…\s.]+$/, "");
  const hasOriginalPrefix = original && (description.startsWith(original) ||
    (/…$/.test(beforeProgression) && truncated.length >= 100 && original.startsWith(truncated)));
  if (!hasOriginalPrefix) return "";
  if (!/^(?:bardo|esploratore(?: \(ranger\))?|ranger)\s*[-–—]\s*D&D 5e 2014\./i.test(description)) return "";
  if (!["dado vita", "tiri salvezza", "competenze", "privilegi"].every(term => description.toLowerCase().includes(term))) return "";

  // A saved card can be edited independently from its source. If a matching
  // snapshot records a different original description, do not hide that edit.
  const snapshots = Array.isArray(card.reference_snapshots) ? card.reference_snapshots : [];
  const snapshot = snapshots.find(item =>
    item?.reference_type === "class" && classKey(item.name) === key);
  const savedDescription = tidy(snapshot?.derived_card_fields?.description || snapshot?.description);
  if (savedDescription && description !== savedDescription) return "";
  return replacement;
}
