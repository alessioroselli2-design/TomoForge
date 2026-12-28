import unittest
from reference_evolutions import evolution_projection, explicit_evolution_stages


def record(text, **overrides):
    return {"id": "ref_example", "name": "Bastone di prova", "reference_type": "magic_item",
            "source_refs": [{"filename": "Manuale di test", "page": 42}], "full_text": text, **overrides}


THREE = ("Oggetto di prova. Dormiente. Il bastone illumina il sentiero. "
         "Risvegliato. Il bastone cambia colore quando piove. "
         "Esaltato. Il bastone proietta una luce verde.")
FOUR = ("Test object. Slumbering (Uncommon). The staff glows softly. "
        "Stirring (Rare). The staff changes its colour. "
        "Wakened (Very Rare). The staff shines in the dark. "
        "Ascendant (Legendary). The staff shines brightly in every chamber.")


class TestReferenceEvolutions(unittest.TestCase):
    def test_exact_three_stages_and_provenance(self):
        p = evolution_projection(record(THREE))
        self.assertEqual([s["stage"] for s in p["stages"]], ["Dormiente", "Risvegliato", "Esaltato"])
        self.assertEqual(p["stages"][1]["power"], "Il bastone cambia colore quando piove.")
        self.assertEqual(p["sources"], [{"filename": "Manuale di test", "page": 42}])
        self.assertEqual(len(p["revision"]), 64)

    def test_four_stages_and_rarity_headers(self):
        self.assertEqual(len(explicit_evolution_stages(record(FOUR))), 4)

    def test_refuses_partial_or_ambiguous(self):
        for text in [THREE.split(" Esaltato.")[0], THREE + "…", THREE + " Risvegliato. Altro testo di prova.", "Il bastone è dormiente. Poi può essere risvegliato."]:
            self.assertEqual(explicit_evolution_stages(record(text)), [])

    def test_no_invented_source_or_content(self):
        self.assertIsNone(evolution_projection(record(THREE, source_refs=[])))
        self.assertEqual(explicit_evolution_stages(record(THREE, reference_type="monster")), [])
        self.assertEqual(explicit_evolution_stages(record("", description=THREE)), [])
        self.assertEqual(explicit_evolution_stages(record(THREE.replace("Il bastone proietta una luce verde.", "x" * 2500 + "."))), [])

    def test_verified_catalogue_shape_in_explicit_stage_order(self):
        attrs = {"stadi_evolutivi": {
            "esaltato": ["Illumina due sale"],
            "dormiente": ["Emana una luce tenue"],
            "risvegliato": ["Illumina la sala", "Cambia colore"]
        }}
        # Verified catalogues store compact Markdown summaries and structured arrays.
        p = evolution_projection(record("**Dormiente:** testo sintetico senza punto", attributes=attrs,
                                        source_refs=[{"filename": "Manuale di test", "page": 42, "page_end": 43}]))
        self.assertEqual([x["stage"] for x in p["stages"]], ["Dormiente", "Risvegliato", "Esaltato"])
        self.assertEqual(p["stages"][1]["power"], "Illumina la sala; Cambia colore")
        self.assertEqual(p["sources"], [{"filename": "Manuale di test", "page": 42, "page_end": 43}])

    def test_incomplete_or_invalid_structured_data_is_not_overridden_by_prose(self):
        for stages in (
            {"dormiente": ["Luce"], "risvegliato": ["Luce intensa"]},
            {"dormiente": ["Luce"], "risvegliato": [], "esaltato": ["Luce dorata"]},
            {"dormiente": ["Luce"], "risvegliato": ["Testo…"], "esaltato": ["Luce dorata"]},
            {"dormiente": ["Luce"], "risvegliato": [{"bonus": 1}], "esaltato": ["Luce dorata"]},
        ):
            self.assertEqual(explicit_evolution_stages(record(THREE, attributes={"stadi_evolutivi": stages})), [])

    def test_revision_changes_when_manual_changes(self):
        self.assertNotEqual(evolution_projection(record(THREE))["revision"], evolution_projection(record(THREE.replace("verde", "rossa")))["revision"])


if __name__ == "__main__":
    unittest.main()
