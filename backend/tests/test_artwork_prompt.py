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
    assert all(nano_banana_payload(category)["aspect_ratio"] == "21:9" for category in ("monster", "class", "race", "feature", "item", "weapon", "armor", "character", "feat", "subclass"))



def test_external_text_disabled_by_default(monkeypatch):
    from routers import ai
    monkeypatch.delenv("ENABLE_GEMINI_TEXT", raising=False)
    monkeypatch.setattr(ai, "require_gemini", lambda: "configured")
    assert ai.optional_gemini_key() is None


def test_local_prompt_contains_subject_rules_and_no_placeholder():
    from services.artwork_prompt import local_artwork_prompt
    body = GenerateImageInput(prompt="Palla di Fuoco", name="Palla di Fuoco", type="spell",
        description="Esplosione di fiamme", story="Dati regolamentari dal Grimorio privato")
    prompt = local_artwork_prompt(artwork_context_data(body, []))
    assert "Palla di Fuoco" in prompt
    assert "Esplosione di fiamme" in prompt
    assert "not a caster portrait" in prompt
    assert "Dati regolamentari" not in prompt


def test_panorama_preserves_realistic_scale_and_subject_specific_composition():
    from services.artwork_prompt import local_artwork_prompt

    for category in ("class", "subclass", "race", "subrace", "monster", "character"):
        body = GenerateImageInput(prompt="Subject", name="Subject", type=category)
        prompt = local_artwork_prompt(artwork_context_data(body, []))
        assert "65 to 75 percent" in prompt
        assert "ground-plane perspective" in prompt
        assert "genuinely huge creatures remain appropriately huge" in prompt
        assert "21:9" in prompt
        assert "no empty bars" in prompt
    for category in ("weapon", "armor", "item"):
        body = GenerateImageInput(prompt="Subject", type=category)
        prompt = local_artwork_prompt(artwork_context_data(body, []))
        assert "complete item's silhouette" in prompt
        assert "65 to 75 percent" not in prompt
    body = GenerateImageInput(prompt="Palla di Fuoco", type="spell")
    prompt = local_artwork_prompt(artwork_context_data(body, []))
    assert "not a caster portrait" in prompt
    assert "defining visual effect" in prompt
    assert "65 to 75 percent" not in prompt
