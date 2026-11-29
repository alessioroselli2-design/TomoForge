from schemas.ai import GenerateImageInput
from services.artwork_prompt import artwork_context_data, artwork_brief_request, clean_lore, nano_banana_payload


def test_artwork_uses_title_and_verified_summary_not_placeholder():
    body = GenerateImageInput(prompt="Una creatura", name="Beholder", type="monster",
        description="Creatura fluttuante", story="Dati regolamentari dalla biblioteca privata · monster.",
        attributes={"taglia": "Grande"}, artwork_context=True)
    context = artwork_context_data(body, [{"name": "Beholder", "description": "Occhio centrale"}])
    assert context["name"] == "Beholder"
    assert context["story"] == ""
    assert "Grande" in context["attributes"]
    assert "Occhio centrale" in context["verified_summaries"]
    assert "Beholder" in artwork_brief_request(context)["contents"][0]["parts"][0]["text"]


def test_real_lore_and_api_settings():
    assert clean_lore("Un'antica leggenda") == "Un'antica leggenda"
    assert clean_lore("Le origini di X si perdono tra le pagine ingiallite di antichi tomi.") == ""
    assert nano_banana_payload()["output_resolution"] == "1K"
    assert nano_banana_payload()["thinking_level"] == "medium"
    assert nano_banana_payload()["response_modalities"] == "IMAGE"


def test_spell_artwork_is_wide_and_effect_first():
    body = GenerateImageInput(prompt="Palla di Fuoco", name="Palla di Fuoco", type="spell")
    request = artwork_brief_request(artwork_context_data(body, []))
    assert "not the caster" in request["systemInstruction"]["parts"][0]["text"]
    assert nano_banana_payload("spell")["aspect_ratio"] == "21:9"
    assert nano_banana_payload("monster")["aspect_ratio"] == "2:3"
