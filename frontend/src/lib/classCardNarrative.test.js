import { classNarrativeReplacement } from "./classCardNarrative";
import { buildFrontBlueprint } from "./cardFrontBlueprint";

const bardo = "Bardo — D&D 5e 2014. Dado Vita d8. Tiri salvezza: Destrezza, Carisma. Competenze: armature leggere e strumenti musicali.";
const ranger = "Esploratore (Ranger) — D&D 5e 2014. Dado Vita d10. Tiri salvezza: Forza, Destrezza. Competenze: armature leggere e medie, scudi e armi, abilità tra Atletica, Natura e Percezione.";
const createCard = (name, original, summary = original) => ({
  type: "class", name,
  description: summary + " Privilegi: 1° Incantesimi | 2° Capacità di classe.",
  attributes: {
    dado_vita: name === "Bardo" ? "d8" : "d10",
    abilita_primaria: "Carisma",
    competenze: "Armature e armi",
    tiri_salvezza: "Destrezza, Carisma",
    riepilogo_carta_20261025: {
      tipo: "progressione_generale",
      fonte_originale_conservata: true,
      descrizione_originale: original,
    },
  },
});

describe("editorial introduction for imported PHB class summaries", () => {
  it.each([
    ["Bardo", bardo, bardo, /locanda/],
    ["Esploratore", ranger, ranger, /impronte/],
    ["Esploratore", ranger, ranger.split(", Natura")[0] + ",…", /impronte/],
    ["Ranger", ranger, ranger, /impronte/],
  ])("uses a narrative in %s without altering its saved data", (name, original, summary, scene) => {
    const card = createCard(name, original, summary);
    const before = JSON.stringify(card);
    const result = classNarrativeReplacement(card);
    const blueprint = buildFrontBlueprint(card);
    expect(result).toMatch(scene);
    expect(result).not.toMatch(/Dado Vita|Tiri salvezza|Competenze:|Privilegi:/i);
    expect(result.endsWith(".")).toBe(true);
    expect(result.length).toBeLessThan(390);
    expect(blueprint.displayFullDescription).toBe(result);
    expect(blueprint.fullDescription).toBe(result);
    expect(blueprint.classDieAsset).toBe(`/card-art/dadi-vita/${card.attributes.dado_vita}.png`);
    expect(JSON.stringify(card)).toBe(before);
  });

  it("uses the corrected introduction for a saved Bardo with an unchanged snapshot", () => {
    const card = createCard("Bardo", bardo);
    card.reference_snapshots = [{ name: "Bardo", reference_type: "class",
      derived_card_fields: { description: card.description } }];
    expect(classNarrativeReplacement(card)).toMatch(/locanda/);
  });

  it("does not override a user edit, including an addition to the imported summary", () => {
    const card = createCard("Bardo", bardo);
    card.reference_snapshots = [{ name: "Bardo", reference_type: "class",
      derived_card_fields: { description: card.description } }];
    card.description += " La mia versione personalizzata.";
    expect(classNarrativeReplacement(card)).toBe("");
    expect(buildFrontBlueprint(card).fullDescription).toBe(card.description);
    card.description = "Racconto scritto dal giocatore.";
    expect(buildFrontBlueprint(card).displayFullDescription).toBe(card.description);
  });

  it("preserves original stored introductions, other classes and subclasses", () => {
    const card = createCard("Bardo", bardo);
    const legacy = "Una menestrella percorre un'antica strada.";
    card.attributes._legacy_full_text_before_20261024 = legacy;
    expect(classNarrativeReplacement(card)).toBe("");
    expect(buildFrontBlueprint(card).fullDescription).toBe(legacy);
    delete card.attributes._legacy_full_text_before_20261024;
    expect(classNarrativeReplacement({ ...card, type: "subclass" })).toBe("");
    expect(classNarrativeReplacement({ ...card, name: "Barbaro" })).toBe("");
    expect(classNarrativeReplacement({ type: "class", name: "Bardo", description: card.description })).toBe("");
  });
});
