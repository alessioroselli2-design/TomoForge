"""Conservative, read-only projection of explicit stages in an owner's manual record.

No new game rules are generated. A partial/OCR-flagged record or an ambiguous
sequence is not suitable for automatic advancement. Trust is checked by the
authenticated library route before this module is called.
"""
import hashlib
import json
import re

# Recognise headings, never infer stages or bonuses from narrative prose.
# Keep the actual wording (and optional rarity) from the owner's source.
_FAMILIES = (
    (("dormant",), ("awakened",), ("exalted",)),
    (("slumbering",), ("stirring",), ("wakened",), ("ascendant",)),
    (("dormiente",), ("risvegliato", "risvegliata"), ("esaltato", "esaltata")),
    (("assopito", "assopita"), ("in fermento", "in risveglio"), ("risvegliato", "risvegliata"), ("asceso", "ascesa")),
    (("latente", "dormido", "dormida"), ("despierto", "despierta"), ("exaltado", "exaltada")),
)
_PREFIX = r"(?:(?:stato|state|estado)(?:\s+(?:di|de))?\s+|(?:proprietà|proprietà dello stato|properties|propiedades)(?:\s+(?:of|del|dello stato))?\s+)?"
_RARITY = r"(?:\s*\((?:uncommon|rare|very rare|legendary|artifact|non comune|raro|rara|molto rar[oa]|leggendari[oa]|artefatto|poco común|rar[oa]|muy rar[oa]|legendari[oa]|artefacto)\))?"
_MAX_POWER = 2400
_TYPES = {"magic_item", "weapon", "armor", "shield"}


def _structured_stages(raw: object) -> list[dict]:
    """Use the verified canonical stage arrays already catalogued in Wildemount.

    JSON key order is not progression order. Require a complete, unambiguous
    family, and do not silently fall back to prose when structured data is invalid.
    """
    if not isinstance(raw, dict) or not all(isinstance(k, str) for k in raw):
        return []
    normalized = {k.strip().casefold(): v for k, v in raw.items()}
    if len(normalized) != len(raw):
        return []
    candidates = []
    for family in _FAMILIES:
        if len(normalized) != len(family):
            continue
        keys = [[k for k in alternatives if k in normalized] for alternatives in family]
        if any(len(match) != 1 for match in keys):
            continue
        stages = []
        for (key,) in keys:
            benefits = normalized[key]
            if not isinstance(benefits, list) or not benefits or not all(
                isinstance(value, str) and value.strip() and not value.strip().endswith(("…", "..."))
                for value in benefits
            ):
                break
            power = "; ".join(value.strip() for value in benefits)
            if not 0 < len(power) <= _MAX_POWER:
                break
            stages.append({"stage": key.capitalize(), "power": power})
        if len(stages) == len(family):
            candidates.append(stages)
    return candidates[0] if len(candidates) == 1 else []


def explicit_evolution_stages(record: dict) -> list[dict]:
    if record.get("reference_type") not in _TYPES:
        return []
    attrs = record.get("attributes") or {}
    if isinstance(attrs, dict) and "stadi_evolutivi" in attrs:
        return _structured_stages(attrs["stadi_evolutivi"])
    # Only use complete source text; a compact card description may be truncated.
    full = record.get("full_text")
    if not isinstance(full, str) or not full.strip() or len(full) > 40000:
        return []
    full = re.sub(r"\s+", " ", full).strip()
    if full.endswith(("…", "...")):
        return []
    candidates = []
    for family in _FAMILIES:
        names = "|".join(re.escape(word) for aliases in family for word in sorted(aliases, key=len, reverse=True))
        pat = re.compile(
            rf"(?:^|(?<=[.!?;)])\s+){_PREFIX}(?P<stage>{names}){_RARITY}\s*[.:–—](?:\s+|$)",
            re.IGNORECASE,
        )
        matches = list(pat.finditer(full))
        if len(matches) != len(family):
            continue
        if any(m.group("stage").casefold() not in aliases for m, aliases in zip(matches, family)):
            continue
        stages = []
        for i, match in enumerate(matches):
            end = matches[i + 1].start() if i + 1 < len(matches) else len(full)
            power = full[match.end():end].strip()
            # Do not silently truncate rules, or use a stage that ends mid-sentence.
            if not (12 <= len(power) <= _MAX_POWER) or not power.endswith((".", "!", "?")):
                break
            stages.append({"stage": match.group("stage").capitalize(), "power": power})
        if len(stages) == len(family):
            candidates.append(stages)
    return candidates[0] if len(candidates) == 1 else []


def evolution_projection(record: dict) -> dict | None:
    stages = explicit_evolution_stages(record)
    if not stages:
        return None
    refs = record.get("source_refs") or []
    # Keep only actual bibliographic references, not PDF bytes or audit text.
    sources = []
    for ref in refs:
        if not isinstance(ref, dict):
            continue
        filename, page = ref.get("filename"), ref.get("page")
        if isinstance(filename, str) and filename.strip() and len(filename) <= 300 and isinstance(page, int) and not isinstance(page, bool) and page > 0:
            source = {"filename": filename, "page": page}
            page_end = ref.get("page_end")
            if isinstance(page_end, int) and not isinstance(page_end, bool) and page_end > page:
                source["page_end"] = page_end
            sources.append(source)
    if not sources or not record.get("id") or not record.get("name"):
        return None
    projection = {
        "referenceId": record["id"],
        "name": record["name"],
        "sources": sources,
        "stages": stages,
    }
    # Revalidate the exact source at acceptance, not only its title.
    projection["revision"] = hashlib.sha256(json.dumps(projection, ensure_ascii=False, sort_keys=True).encode()).hexdigest()
    return projection
