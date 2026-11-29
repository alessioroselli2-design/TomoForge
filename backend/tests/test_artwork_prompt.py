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


def test_missing_gemini_is_optional_for_text_preparation(monkeypatch):
    from routers import ai
    from fastapi import HTTPException

    def missing():
        raise HTTPException(status_code=503, detail="Missing Gemini")

    monkeypatch.setattr(ai, "require_gemini", missing)
    assert ai.optional_gemini_key() is None
    monkeypatch.setattr(ai, "require_gemini", lambda: "configured")
    assert ai.optional_gemini_key() == "configured"


def test_openai_brief_json_uses_existing_text_model(monkeypatch):
    import asyncio
    from types import SimpleNamespace
    from routers import ai

    class FakeClient:
        async def __aenter__(self):
            return self

        async def __aexit__(self, *args):
            return None

        async def create(self, **kwargs):
            assert kwargs["model"] == ai.OPENAI_TEXT_MODEL
            assert kwargs["messages"][1]["content"] == "Beholder"
            return SimpleNamespace(choices=[SimpleNamespace(message=SimpleNamespace(
                content='{"visual_prompt":"A floating eye monster","lore":""}'
            ))])

        @property
        def chat(self):
            return SimpleNamespace(completions=self)

    monkeypatch.setattr(ai, "require_openai", FakeClient)
    assert asyncio.run(ai.openai_json("Return JSON", "Beholder"))["visual_prompt"] == "A floating eye monster"
