"""Private manual reference catalogue parsing, searching, and card mapping.

Only structured facts derived from supplied manuals are persisted.  PDF bytes
and full page images remain local to the import process and are never exposed
through the API.
"""

from __future__ import annotations

from dataclasses import dataclass, field
from difflib import SequenceMatcher
from hashlib import sha256
from pathlib import Path
from copy import deepcopy
import json
import logging
import re
import unicodedata
from typing import Callable, Iterable, Optional

logger = logging.getLogger("tomeforge")


REFERENCE_TYPES = (
    "class",
    "subclass",
    "class_feature",
    "spell",
    "feat",
    "race",
    "subrace",
    "monster",
    "ability",
    "weapon",
    "armor",
    "shield",
    "equipment",
    "tool",
    "magic_item",
    "vehicle",
    "ammunition",
    "mount",
    "trade_good",
    "service",
    "other",
)
CHARACTER_CREATION_REFERENCE_TYPES = frozenset({
    "class",
    "subclass",
    "class_feature",
    "spell",
    "feat",
    "race",
    "subrace",
    "weapon",
    "armor",
    "shield",
    "equipment",
    "tool",
    "magic_item",
    "vehicle",
    "ammunition",
    "mount",
    "trade_good",
    "service",
})
UNAVAILABLE_TRANSLATION_STATUSES = frozenset({"failed", "processing"})
CLASS_TITLES = {
    "barbaro", "bardo", "chierico", "druido", "guerriero", "ladro",
    "mago", "monaco", "paladino", "ranger", "stregone", "warlock",
}
SPANISH_CLASS_TITLES = {
    "barbaro", "bardo", "clerigo", "druida", "guerrero", "monje",
    "paladin", "explorador", "picaro", "hechicero", "brujo", "mago",
}
RACE_TITLES = {
    "dragonide", "elfo", "enano", "gnomo", "humano", "mediano",
    "mezzelfo", "mezzorco", "tiefling",
    "draconido", "elfo", "enano", "gnomo", "humano", "mediano",
    "semielfo", "semiorco", "tiefling",
}
SPANISH_SUBRACE_TITLES = frozenset({
    "enano de las colinas",
    "enano de las montanas",
    "alto elfo",
    "elfo de los bosques",
    "elfo oscuro drow",
    "piesligeros",
    "robustos",
    "gnomo de los bosques",
    "gnomo de las rocas",
})
SPANISH_FEAT_TITLES = frozenset({
    "acechador",
    "actor",
    "afortunado",
    "alerta",
    "apresador",
    "atacante a la carga",
    "atacante salvaje",
    "atleta",
    "azote de magos",
    "centinela",
    "combatiente con dos armas",
    "combatiente montado",
    "duelista defensivo",
    "duro",
    "experto en ballestas",
    "explorador de mazmorras",
    "habilidoso",
    "iniciado en la magia",
    "lanzador en combate",
    "lanzador preciso",
    "lanzador ritual",
    "lider inspirador",
    "ligeramente acorazado",
    "linguista",
    "maestro de armas",
    "maestro en armaduras medias",
    "maestro en armaduras pesadas",
    "maestro en armas de asta",
    "maestro en armas pesadas",
    "maestro en escudos",
    "maton de taberna",
    "mente aguda",
    "moderadamente acorazado",
    "movil",
    "muy acorazado",
    "observador",
    "resiliente",
    "resistente",
    "sanador",
    "tirador de primera",
    "versado en las armas",
    "versado en un elemento",
})
CARD_TYPE_BY_REFERENCE_TYPE = {
    "class": "class",
    "subclass": "subclass",
    "class_feature": "feature",
    "spell": "spell",
    "feat": "feat",
    "race": "race",
    "subrace": "race",
    "monster": "monster",
    "ability": "custom",
    "weapon": "weapon",
    "armor": "armor",
    "shield": "armor",
    "equipment": "item",
    "tool": "item",
    "magic_item": "item",
    "vehicle": "item",
    "ammunition": "item",
    "mount": "item",
    "trade_good": "item",
    "service": "item",
    "other": "custom",
}
MAX_CARD_DESCRIPTION = 620


@dataclass
class ReferenceImportReport:
    source_filename: str
    pages_read: int = 0
    pages_needing_ocr: list[int] = field(default_factory=list)
    records: list[dict] = field(default_factory=list)


def normalize_reference_name(value: str) -> str:
    """Return a case/accent/punctuation-insensitive stable title key."""
    value = unicodedata.normalize("NFKD", value or "")
    value = "".join(char for char in value if not unicodedata.combining(char))
    value = value.replace("’", "'").lower()
    return re.sub(r"[^a-z0-9]+", " ", value).strip()


def clean_text(value: str) -> str:
    return re.sub(r"\s+", " ", value or "").strip()


def compact_text(value: str, maximum: int = MAX_CARD_DESCRIPTION) -> str:
    value = clean_text(value)
    if len(value) <= maximum:
        return value
    return f"{value[: maximum - 1].rsplit(' ', 1)[0].rstrip(' ,;:')}…"


def reference_content_fingerprint(record: dict) -> str:
    """Identify identical source content without losing a rule's provenance.

    The fingerprint deliberately includes type, normalized title, source
    language, structured attributes, and the original source wording. Matching
    names alone are never enough: a revised rule must remain a separate entry.
    """
    source_text = record.get("source_full_text") or record.get("full_text") or ""
    source_attributes = record.get("source_attributes")
    if source_attributes is None:
        source_attributes = record.get("attributes") or {}
    canonical = {
        "reference_type": record.get("reference_type", ""),
        "normalized_name": record.get("normalized_name") or normalize_reference_name(record.get("name", "")),
        "source_language": record.get("source_language", "it"),
        "full_text": clean_text(source_text),
        "attributes": source_attributes,
        "parent_class": record.get("parent_class", ""),
        "parent_subclass": record.get("parent_subclass", ""),
        "level": record.get("level", "") or (source_attributes or {}).get("livello", ""),
    }
    serialized = json.dumps(canonical, ensure_ascii=False, sort_keys=True, separators=(",", ":"))
    return sha256(serialized.encode("utf-8")).hexdigest()


def reference_is_source_only(record: dict) -> bool:
    """Preserve historical source copies without treating them as playable rules."""
    marker = (record.get("attributes") or {}).get("source_copy_only_20261028")
    return (
        record.get("reference_type") == "spell"
        and isinstance(marker, dict)
        and marker.get("not_a_playable_card") is True
        and bool(marker.get("canonical_Italian_spell_id"))
    )


def reference_review_state(record: dict) -> str:
    """Classify a record as safe to automate, pending review, or unavailable.

    Native text without extraction warnings is usable immediately.  OCR/table
    warnings and automated translations are deliberately not: a reviewer must
    explicitly mark those records as verified before they can complete a
    character sheet or answer a manual-content request.

    Except for explicitly archived source copies, a human verification
    (review_status="verified") overrides automatic status checks, including a
    failed translation, because the reviewer has confirmed the content.
    """
    if reference_is_source_only(record):
        return "source_only"
    translation_status = record.get("translation_status", "not_required")
    review_status = record.get("review_status", "pending")
    if review_status == "verified":
        return "valid"
    if translation_status in UNAVAILABLE_TRANSLATION_STATUSES:
        return "review"
    if translation_status == "translated":
        return "review"
    if record.get("review_flags") or review_status == "needs_review":
        return "review"
    # Generic imported fragments need an explicit classification/review.
    if record.get("reference_type") == "other":
        return "review"
    return "valid"


REVIEW_FLAG_MESSAGES = {
    "ocr_da_verificare": "Trascrizione OCR non verificata da una persona.",
    "riga_tabella_da_verificare": "Riga di tabella estratta automaticamente e non ancora verificata.",
    "sezione_potenzialmente_continua": "La sezione potrebbe continuare nella pagina successiva.",
    "traduzione_da_verificare": "Traduzione automatica non ancora verificata.",
}


def reference_review_reason(record: dict) -> str:
    """Return a user-facing explanation for why a reference cannot be used."""
    if reference_is_source_only(record):
        return "Copia storica della fonte: usa la versione italiana canonica nel Grimorio."
    translation_status = record.get("translation_status", "not_required")
    if translation_status == "processing":
        return "Traduzione automatica ancora in corso: attendi la verifica prima di usare questa regola."
    if translation_status == "failed":
        return "Traduzione automatica non riuscita: verifica il contenuto prima di usarlo."
    if translation_status == "translated":
        return "Traduzione automatica non ancora verificata da una persona."
    for flag in record.get("review_flags") or []:
        if flag in REVIEW_FLAG_MESSAGES:
            return REVIEW_FLAG_MESSAGES[flag]
    if record.get("review_status") == "needs_review" or record.get("reference_type") == "other":
        return "Questo contenuto richiede una verifica prima di poter essere usato."
    return ""


def reference_is_trusted(record: dict) -> bool:
    """Whether a record is safe for deterministic character automation."""
    return reference_review_state(record) == "valid"


def source_reference(source_filename: str, source_page: int, source_language: str) -> dict:
    """Keep existing Italian provenance compact while labeling foreign sources."""
    reference = {"filename": source_filename, "page": source_page}
    if source_language != "it":
        reference["language"] = source_language
    return reference


def reference_rule_source(record: dict) -> dict:
    """Safe, durable provenance shown beside a specific rule."""
    return {
        "source_kind": "reference",
        "source_id": record.get("id", ""),
        "name": record.get("name", ""),
        "reference_type": record.get("reference_type", "other"),
        "source_refs": record.get("source_refs", []),
    }


def text_is_usable(value: str) -> bool:
    """Reject broken font mappings while accepting Italian text and tables."""
    value = clean_text(value)
    if len(value) < 80:
        return False
    letters = sum(char.isalpha() for char in value)
    printable = sum(char.isprintable() for char in value)
    return letters / max(len(value), 1) >= 0.32 and printable / max(len(value), 1) >= 0.96


def _title_from_line(value: str) -> Optional[str]:
    value = clean_text(value)
    if not 3 <= len(value) <= 84 or not any(char.isalpha() for char in value):
        return None
    # Some text-native Spanish PDFs use small caps, which PyMuPDF exposes as
    # mixed case (for example "BárBaro"). Recognise only known base class and
    # race titles before applying the conservative heading heuristic below.
    title_key = normalize_reference_name(value)
    if (
        title_key in (
            CLASS_TITLES
            | SPANISH_CLASS_TITLES
            | RACE_TITLES
            | SPANISH_SUBRACE_TITLES
            | SPANISH_FEAT_TITLES
        )
        and value == value.strip(" .:;,")
    ):
        return value.title()
    # Native Italian D&D PDFs use all-caps headings; requiring a high uppercase
    # ratio avoids promoting normal paragraphs or table rows into records.
    letters = [char for char in value if char.isalpha()]
    if sum(char.isupper() for char in letters) / max(len(letters), 1) < 0.78:
        return None
    if value.casefold() in {"indice", "introduzione", "capitolo", "regole base"}:
        return None
    return value.title()


def _record_type(title: str, body: str) -> str:
    sample = f"{title} {body[:900]}".casefold()
    title_key = title.casefold()
    normalized_title = normalize_reference_name(title)
    if normalized_title in CLASS_TITLES | SPANISH_CLASS_TITLES:
        return "class"
    if normalized_title in SPANISH_SUBRACE_TITLES:
        return "subrace"
    if normalized_title in RACE_TITLES:
        return "race"
    if normalized_title in SPANISH_FEAT_TITLES:
        return "feat"
    if normalized_title in {"oggetti magici", "oggetto magico", "objetos magicos", "objeto magico"}:
        return "magic_item"
    if normalized_title in {"armature", "armatura", "armature e scudi", "armaduras", "armadura"}:
        return "armor"
    if normalized_title in {"scudi", "scudo", "escudos", "escudo"}:
        return "shield"
    if normalized_title in {
        "armi", "arma", "armi semplici", "armi marziali",
        "armas", "armas simples", "armas marciales",
    }:
        return "weapon"
    if normalized_title in {"strumenti", "strumento", "herramientas", "herramienta"}:
        return "tool"
    if normalized_title in {"veicoli", "veicolo", "vehiculos", "vehiculo"}:
        return "vehicle"
    if normalized_title in {"cavalcature", "animali da tiro", "monturas", "animales de tiro"}:
        return "mount"
    if normalized_title in {"munizioni", "munizione", "municion"}:
        return "ammunition"
    if normalized_title in {"merci commerciali", "beni commerciali", "mercancias"}:
        return "trade_good"
    if normalized_title in {"servizi", "servizio", "servicios", "servicio"}:
        return "service"
    if normalized_title in {"equipaggiamento", "attrezzatura", "equipo"}:
        return "equipment"
    if re.search(r"\b\d+d\d+\b", sample) and any(
        token in sample for token in (
            "taglienti", "perforanti", "contundenti", "proprietà", "proprieta",
            "cortante", "perforante", "contundente", "propiedades",
        )
    ):
        return "weapon"
    if re.search(r"\b(comune|non comune|raro|molto raro|leggendario|artefatto|comun|poco comun|muy raro|legendario|artefacto)\b", sample) and (
        "sintonia" in sample or "sintonía" in sample or "oggetto" in sample or "objeto" in sample
    ):
        return "magic_item"
    if ("classe armatura" in sample and "punti ferita" in sample) or (
        "clase de armadura" in sample and "puntos de golpe" in sample
    ):
        return "monster"
    if "prerequisito" in sample and (
        "talento" in sample or "incremento" in sample or "dote" in sample or "mejora" in sample
    ):
        return "feat"
    if any(token in sample for token in ("tratti razziali", "rasgos raciales")):
        return "race"
    if normalized_title.startswith(("sottorazza ", "subraza ")):
        return "subrace"
    if any(token in title_key for token in (
        "archetipo", "arquetipo", "collegio", "colegio", "cammino", "camino",
        "dominio", "circolo", "circulo", "giuramento", "juramento", "tradizione",
        "tradicion", "patto", "pacto", "conclave", "ordine", "via del",
    )):
        return "subclass"
    if ("archetipo" in sample and "quando scegli" in sample) or (
        "arquetipo" in sample and "cuando eliges" in sample
    ):
        return "subclass"
    if (
        any(token in sample for token in ("ottiene", "obtienes")) and "livello" in sample
    ) or (
        "nivel" in sample and any(token in sample for token in ("obtienes", "rasgo", "caracteristica"))
    ):
        return "class_feature"
    if any(token in sample for token in (
        "capacità", "privilegio", "invocazione", "manovra", "capacidad",
        "rasgo", "invocacion", "maniobra",
    )):
        return "ability"
    return "other"


def _attributes(record_type: str, body: str) -> dict:
    flat = clean_text(body)
    attributes: dict = {}
    if record_type == "class":
        hit_die = re.search(r"(?:dado\s+vita|hit\s+die)\s*:?\s*(d\s*\d+)", flat, flags=re.IGNORECASE)
        primary_ability = re.search(
            r"(?:abilità|caratteristica)\s+primaria\s*:?\s*([^.]{2,120})",
            flat,
            flags=re.IGNORECASE,
        )
        saving_throws = re.search(
            r"(?:tiri\s+salvezza|salvezze)\s*:?\s*([^.]{2,160})",
            flat,
            flags=re.IGNORECASE,
        )
        proficiencies = re.search(
            r"(?:competenze|proficiencies)\s*:?\s*([^.]{2,220})",
            flat,
            flags=re.IGNORECASE,
        )
        if hit_die:
            attributes["dado_vita"] = hit_die.group(1).replace(" ", "")
        if primary_ability:
            attributes["abilita_primaria"] = primary_ability.group(1).strip()
        if saving_throws:
            attributes["tiri_salvezza"] = saving_throws.group(1).strip()
        if proficiencies:
            attributes["competenze"] = proficiencies.group(1).strip()
    elif record_type in {"race", "subrace"}:
        patterns = {
            "bonus_caratteristiche": r"(?:incremento|aumento|bonus)[^.]{0,60}(?:caratteristica|abilità)[^.]{0,140}",
            "velocita": r"(?:velocità|velocidad)\s*:?\s*([0-9]+(?:[.,][0-9]+)?\s*(?:metri|m|piedi|feet))",
            "taglia": r"(?:taglia|tamaño)\s*:?\s*([A-Za-zÀ-ÿ]+)",
            "linguaggi": r"(?:linguaggi|idiomas)\s*:?\s*([^.]{2,160})",
        }
        for field, pattern in patterns.items():
            found = re.search(pattern, flat, flags=re.IGNORECASE)
            if found:
                attributes[field] = found.group(1).strip() if found.lastindex else found.group(0).strip()
    elif record_type == "spell":
        spell_text = body or flat
        spell_header = re.search(
            r"(Abjuración|Adivinación|Conjuración|Encantamiento|Evocación|Ilusión|Nigromancia|Transmutación)"
            r"\s+(?:nivel\s+)?(\d+|truco)(?:\s*\((ritual)\))?",
            spell_text,
            flags=re.IGNORECASE,
        )
        if spell_header:
            attributes["scuola"] = spell_header.group(1)
            attributes["livello"] = "Trucchetto" if spell_header.group(2).casefold() == "truco" else spell_header.group(2)
            if spell_header.group(3):
                attributes["rituale"] = "Sì"
        spell_patterns = {
            "tempo_lancio": r"(?mi)^Tiempo de lanzamiento\s*:\s*(.+)$",
            "gittata": r"(?mi)^(?:Alcance|Alance)\s*:\s*(.+)$",
            "componenti": r"(?mi)^Componentes\s*:\s*(.+)$",
            "durata": r"(?mi)^Duración\s*:\s*(.+)$",
        }
        for field, pattern in spell_patterns.items():
            found = re.search(pattern, spell_text, flags=re.IGNORECASE)
            if found:
                attributes[field] = found.group(1).strip()
        if re.search(r"Concentración", spell_text, flags=re.IGNORECASE):
            attributes["concentrazione"] = "Sì"
        damage = re.search(
            r"\b(?P<dice>\d+\s*d\s*\d+(?:\s*[+-]\s*\d+)?)\s+"
            r"(?:danni?|puntos?\s+de\s+daño|puntos?\s+di\s+danno)\s+"
            r"(?:da|de)\s+(?P<kind>[A-Za-zÀ-ÿ]+)",
            spell_text,
            flags=re.IGNORECASE,
        )
        if damage:
            attributes["danno"] = (
                f"{damage.group('dice').replace(' ', '')} danni da "
                f"{damage.group('kind').casefold()}"
            )
    elif record_type == "feat":
        match = re.search(
            r"(?:Prerequisito|Requisitos?)\s*:\s*([^.]{2,180})",
            flat,
            flags=re.IGNORECASE,
        )
        attributes["prerequisito"] = match.group(1).strip() if match else ""
    elif record_type == "monster":
        patterns = {
            "classe_armatura": r"Classe Armatura\s*([0-9]+(?:\s*\([^)]+\))?)",
            "punti_ferita": r"Punti Ferita\s*([0-9]+(?:\s*\([^)]+\))?)",
            "velocita": r"Velocità\s*([^.]{2,140})",
            "grado_sfida": r"Grado di Sfida\s*([0-9/]+)",
        }
        for field, pattern in patterns.items():
            found = re.search(pattern, flat, flags=re.IGNORECASE)
            if found:
                attributes[field] = found.group(1).strip()
    elif record_type in {"class_feature", "ability"}:
        level = re.search(
            r"(?:al|dal|a partir del|en el|a)\s+(\d+)°?\s+(?:livello|nivel)",
            flat,
            flags=re.IGNORECASE,
        )
        if level:
            attributes["livello"] = level.group(1)
    elif record_type in {
        "weapon", "armor", "shield", "equipment", "tool", "magic_item",
        "vehicle", "ammunition", "mount", "trade_good", "service",
    }:
        currency = re.search(
            r"\b([0-9]+(?:[.,][0-9]+)?)\s*(mo|ma|mr|mc|po|pl|pe|pc|m\.?o\.?|m\.?a\.?|m\.?r\.?|m\.?c\.?)\b",
            flat,
            flags=re.IGNORECASE,
        )
        weight = re.search(r"\b([0-9]+(?:[.,][0-9]+)?)\s*(kg|chili|libbre?|libras?)\b", flat, flags=re.IGNORECASE)
        if currency:
            attributes["costo"] = currency.group(0)
        if weight:
            attributes["peso"] = weight.group(0)
        if record_type == "weapon":
            damage = re.search(r"\b([0-9]+d[0-9]+(?:\s*[+\-]\s*[0-9]+)?)\s+([a-zà-ÿ]+)", flat, flags=re.IGNORECASE)
            if damage:
                attributes["danno"] = damage.group(1)
                attributes["tipo_danno"] = damage.group(2)
            properties = re.search(r"(?:proprietà|proprieta|propiedades)\s*:\s*([^.;]{2,180})", flat, flags=re.IGNORECASE)
            if properties:
                attributes["proprieta"] = properties.group(1).strip()
            range_match = re.search(r"(?:gittata|portata|alcance)\s*:\s*([^.;]{2,80})", flat, flags=re.IGNORECASE)
            if range_match:
                attributes["gittata"] = range_match.group(1).strip()
            attributes["categoria"] = "Arma"
        elif record_type in {"armor", "shield"}:
            armor_class = re.search(r"(?:classe armatura|clase de armadura|CA)\s*[:+]?\s*([0-9]+(?:\s*\+\s*[A-Za-z]+)?)", flat, flags=re.IGNORECASE)
            strength = re.search(r"(?:forza minima|requisito di forza|fuerza minima|requisito de fuerza|Fuerza)\s*[:+]?\s*([0-9]+)", flat, flags=re.IGNORECASE)
            if armor_class:
                attributes["classe_armatura"] = armor_class.group(1)
            if strength:
                attributes["forza_minima"] = strength.group(1)
            if re.search(r"(?:svantaggio[^.]{0,80}furtività|desventaja[^.]{0,80}sigilo)", flat, flags=re.IGNORECASE):
                attributes["svantaggio_furtivita"] = "Sì"
            attributes["categoria"] = "Scudo" if record_type == "shield" else "Armatura"
        elif record_type == "magic_item":
            rarity = re.search(r"\b(comune|non comune|raro|molto raro|leggendario|artefatto|comun|poco comun|muy raro|legendario|artefacto)\b", flat, flags=re.IGNORECASE)
            if rarity:
                attributes["rarita"] = rarity.group(1)
            if re.search(r"sintonia|sintonía", flat, flags=re.IGNORECASE):
                attributes["sintonia"] = "Richiede sintonia"
            attributes["categoria"] = "Oggetto magico"
        else:
            attributes["categoria"] = {
                "equipment": "Equipaggiamento",
                "tool": "Strumento",
                "vehicle": "Veicolo",
                "ammunition": "Munizioni",
                "mount": "Cavalcatura",
                "trade_good": "Merce commerciale",
                "service": "Servizio",
            }.get(record_type, "Oggetto")
    return attributes


def _reference_hierarchy(
    record_type: str,
    body: str,
    parent_class: str = "",
    parent_subclass: str = "",
) -> dict:
    """Extract the class hierarchy and unlock level for a privilege.

    These values deliberately live beside ``attributes``.  Attributes describe
    what a rule does, while this metadata describes where it belongs in the
    character progression and is therefore useful for filtering.
    """
    if record_type not in {"class_feature", "ability"}:
        return {
            "parent_class": parent_class if record_type == "subclass" else "",
            "parent_subclass": "",
            "level": "",
        }

    flat = clean_text(body)
    resolved_class = clean_text(parent_class)
    resolved_subclass = clean_text(parent_subclass)

    subclass_match = re.search(
        r"(?:sottoclasse|subclase|sub-clase)\s*(?:del|della|de la|de|di)?\s*[:\-]?\s*"
        r"([A-Za-zÀ-ÿ][^.;,\n]{2,70})",
        flat,
        flags=re.IGNORECASE,
    )
    if subclass_match:
        resolved_subclass = clean_text(subclass_match.group(1)).strip(" :;-")

    class_match = re.search(
        r"(?:classe(?:\s+(?:di appartenenza|del personaggio))?|clase)"
        r"\s*[:\-]\s*([A-Za-zÀ-ÿ][^.;,\n]{2,50})",
        flat,
        flags=re.IGNORECASE,
    )
    if class_match:
        resolved_class = clean_text(class_match.group(1)).strip(" :;-")

    # A privilege paragraph often says "un guerriero..." without an explicit
    # "classe:" label. Restrict this fallback to the known class vocabulary so
    # ordinary prose cannot become a false parent.
    if not resolved_class:
        normalized_body = f" {normalize_reference_name(flat)} "
        known_classes = sorted(CLASS_TITLES | SPANISH_CLASS_TITLES, key=len, reverse=True)
        match = next(
            (class_name for class_name in known_classes if f" {class_name} " in normalized_body),
            None,
        )
        if match:
            resolved_class = match.title()

    level_match = re.search(
        r"(?:al|dal|a partire dal|a partire da|dal raggiungimento del|"
        r"raggiungi(?: il)?|raggiunge(?: il)?|quando raggiungi(?: il)?|"
        r"quando raggiunge(?: il)?|desde el|a partir del|a partir de|"
        r"cuando alcanzas(?: el)?|en el)\s+"
        r"(\d+)\s*(?:°|º|o|er|do|to)?\s*(?:livello|nivel)\b",
        flat,
        flags=re.IGNORECASE,
    ) or re.search(
        r"(?:livello|nivel)\s*[:\-]\s*(\d+)\b",
        flat,
        flags=re.IGNORECASE,
    )
    level = level_match.group(1) if level_match else ""
    return {
        "parent_class": resolved_class,
        "parent_subclass": resolved_subclass,
        "level": level,
    }


SPANISH_SPELL_HEADER = re.compile(
    r"^(?:Abjuración|Adivinación|Conjuración|Encantamiento|Evocación|Ilusión|Nigromancia|Transmutación)"
    r"\s+(?:nivel\s+)?(?:\d+|truco)(?:\s*\(ritual\))?\s*$",
    flags=re.IGNORECASE,
)


def _spanish_spell_records(
    text: str,
    source_filename: str,
    source_page: int,
    source_language: str,
) -> list[dict]:
    """Extract native Spanish spell blocks whose title uses mixed small caps."""
    if source_language != "es":
        return []
    lines = [line.strip() for line in (text or "").splitlines()]
    starts = [
        index for index in range(1, len(lines))
        if SPANISH_SPELL_HEADER.match(clean_text(lines[index]))
        and 2 <= len(clean_text(lines[index - 1])) <= 84
        and any(char.isalpha() for char in lines[index - 1])
    ]
    records: list[dict] = []
    for position, header_index in enumerate(starts):
        title = clean_text(lines[header_index - 1]).title()
        # The next spell's title is the line immediately before its school
        # header, so exclude it from the previous spell's source block.
        next_header = starts[position + 1] - 1 if position + 1 < len(starts) else len(lines)
        raw_body = "\n".join(lines[header_index:next_header])
        body = clean_text(raw_body)
        if len(body) < 80:
            continue
        normalized_name = normalize_reference_name(title)
        stable_source = f"{source_filename}:{source_page}:spell:{normalized_name}"
        records.append({
            "id": f"ref_{sha256(stable_source.encode()).hexdigest()[:24]}",
            "reference_type": "spell",
            "name": title,
            "normalized_name": normalized_name,
            "description": compact_text(body),
            "full_text": body,
            "attributes": _attributes("spell", raw_body),
            "tags": ["spell"],
            "source_refs": [source_reference(source_filename, source_page, source_language)],
            "review_flags": ["sezione_potenzialmente_continua"] if position == len(starts) - 1 else [],
        })
    return records


def _equipment_row_records(
    body: str,
    parent_type: str,
    source_filename: str,
    source_page: int,
    source_language: str = "it",
) -> list[dict]:
    """Extract conservative rows from equipment tables.

    OCR and PDF layout engines disagree on column spacing. We only promote a
    row when it contains an unmistakable price/weight/damage/stat token and
    preserve the complete row as its description for later review.
    """
    if parent_type not in {
        "weapon", "armor", "shield", "equipment", "tool", "vehicle",
        "ammunition", "mount", "trade_good", "service",
    }:
        return []
    rows: list[dict] = []
    for raw_line in (body or "").splitlines():
        line = clean_text(raw_line)
        if len(line) < 8 or len(line) > 220:
            continue
        tokens = list(re.finditer(
            r"\b(?:[0-9]+d[0-9]+|[0-9]+(?:[.,][0-9]+)?\s*(?:mo|ma|mr|mc|po|pl|pe|pc|kg|chili|libbre?|libras?))\b",
            line,
            flags=re.IGNORECASE,
        ))
        # A name can contain a weight in parentheses (for example "Ferro
        # (1 kg)"). Prefer a damage roll or a currency column as the first
        # structural field, and only then fall back to a weight token.
        token = next(
            (match for match in tokens if "d" in match.group(0).casefold() or re.search(r"(?:m[oa rc]|p[ol ec])", match.group(0), re.IGNORECASE)),
            tokens[0] if tokens else None,
        )
        if token is None:
            continue
        name = clean_text(line[: token.start()]).strip(" -:;,.")
        if not 2 <= len(name) <= 64 or not re.search(r"[A-Za-zÀ-ÿ]", name):
            continue
        if _title_from_line(name):
            continue
        normalized_name = normalize_reference_name(name)
        if not normalized_name or normalized_name in {
            "nome", "costo", "danno", "peso", "proprieta", "nombre", "coste",
            "danio", "peso", "propiedades",
        }:
            continue
        row_type = (
            "shield"
            if parent_type == "armor"
            and normalize_reference_name(name).startswith(("scudo", "escudo"))
            else parent_type
        )
        stable_source = f"{source_filename}:{source_page}:{row_type}:{normalized_name}"
        rows.append(
            {
                "id": f"ref_{sha256(stable_source.encode()).hexdigest()[:24]}",
                "reference_type": row_type,
                "name": name.title(),
                "normalized_name": normalized_name,
                "description": compact_text(line),
                "full_text": line,
                "attributes": _attributes(row_type, line),
                "tags": [row_type],
                "source_refs": [source_reference(source_filename, source_page, source_language)],
                "review_flags": ["riga_tabella_da_verificare"],
            }
        )
    return rows


def _is_sparse_index_page(lines: list[str], source_language: str) -> bool:
    """Recognize the Spanish manual's short alphabetical index pages."""
    content_lines = [
        line for line in lines
        if line and not normalize_reference_name(line).startswith("pagina ")
    ]
    if source_language != "es" or len(content_lines) < 8:
        return False
    long_entries = sum(len(line) >= 40 for line in content_lines)
    return (
        (len(content_lines) >= 25 and long_entries <= 2)
        or (max(map(len, content_lines)) <= 40 and long_entries == 0)
    )


def parse_reference_page(
    text: str,
    source_filename: str,
    source_page: int,
    source_language: str = "it",
    parent_class: str = "",
    parent_subclass: str = "",
) -> list[dict]:
    """Extract conservative heading-based records from one text-native page.

    A record is intentionally marked for review when a section can end on a
    following page. This preserves provenance without inventing missing rules.
    """
    lines = [line.strip() for line in (text or "").splitlines()]
    # The Spanish manual's alphabetical index repeats rule titles but contains
    # no rule text. Do not turn those short index entries into second copies of
    # feats, races, or subraces with misleading provenance.
    is_sparse_index_page = _is_sparse_index_page(lines, source_language)
    headings = [(index, title) for index, line in enumerate(lines) if (title := _title_from_line(line))]
    spell_records = _spanish_spell_records(text, source_filename, source_page, source_language)
    spell_names = {record["normalized_name"] for record in spell_records}
    records: list[dict] = []
    current_class = clean_text(parent_class)
    current_subclass = clean_text(parent_subclass)
    for heading_index, (line_index, title) in enumerate(headings):
        next_line = headings[heading_index + 1][0] if heading_index + 1 < len(headings) else len(lines)
        body_lines = lines[line_index + 1 : next_line]
        raw_body = "\n".join(body_lines)
        body = clean_text(" ".join(body_lines))
        record_type = _record_type(title, body)
        if record_type == "class":
            current_class = title
            current_subclass = ""
        elif record_type == "subclass":
            current_subclass = title
        if is_sparse_index_page and record_type in {"feat", "race", "subrace"}:
            continue
        equipment_rows = _equipment_row_records(
            raw_body, record_type, source_filename, source_page, source_language
        )
        if len(body) < 90:
            records.extend(equipment_rows)
            continue
        normalized_name = normalize_reference_name(title)
        if not normalized_name:
            continue
        if record_type == "other" and normalized_name in spell_names:
            continue
        review_flags = ["sezione_potenzialmente_continua"] if heading_index == len(headings) - 1 else []
        stable_source = f"{source_filename}:{source_page}:{record_type}:{normalized_name}"
        record = {
            "id": f"ref_{sha256(stable_source.encode()).hexdigest()[:24]}",
            "reference_type": record_type,
            "name": title,
            "normalized_name": normalized_name,
            "description": compact_text(body),
            "full_text": body,
            "attributes": _attributes(record_type, body),
            "tags": [],
            "source_refs": [source_reference(source_filename, source_page, source_language)],
            "review_flags": review_flags,
        }
        hierarchy = _reference_hierarchy(
            record_type,
            body,
            current_class,
            current_subclass,
        )
        record.update(hierarchy)
        if hierarchy["level"]:
            record["attributes"]["livello"] = hierarchy["level"]
        records.append(record)
        records.extend(equipment_rows)
    return records + spell_records


def extract_reference_records(
    pdf_path: Path,
    ocr_page: Optional[Callable[[object, int], str]] = None,
    start_page: int = 1,
    end_page: Optional[int] = None,
    force_ocr: bool = False,
    source_language: str = "it",
) -> ReferenceImportReport:
    """Read native text, invoking an optional private OCR callback only as needed."""
    try:
        import pymupdf as fitz
    except ImportError as exc:  # pragma: no cover - deployment setup
        raise RuntimeError("PyMuPDF non è installato: aggiungi PyMuPDF alle dipendenze backend.") from exc

    document = fitz.open(pdf_path)
    report = ReferenceImportReport(source_filename=pdf_path.name)
    pending_spanish_feat: Optional[tuple[str, int]] = None
    current_class = ""
    current_subclass = ""
    try:
        first = max(start_page, 1)
        last = min(end_page or len(document), len(document))
        for page_number in range(first, last + 1):
            page = document[page_number - 1]
            text = "" if force_ocr else page.get_text("text")
            extracted_with_ocr = force_ocr
            if not text_is_usable(text):
                if ocr_page is None:
                    report.pages_needing_ocr.append(page_number)
                    continue
                text = ocr_page(page, page_number)
                extracted_with_ocr = True
                if not text_is_usable(text):
                    stripped = text.strip() if text else ""
                    if not stripped:
                        # OCR returned nothing — page genuinely unavailable
                        # (API error, completely blank page, etc.)
                        report.pages_needing_ocr.append(page_number)
                        continue
                    # OCR returned something below the quality threshold
                    # (e.g. artwork page, copyright symbols, short header).
                    # Accept it rather than blocking the whole job — records
                    # will carry the ocr_da_verificare review flag.
                    logger.warning(
                        "OCR pagina %s: testo sotto soglia qualità (len=%s) — accettato con flag review",
                        page_number,
                        len(stripped),
                    )
            report.pages_read += 1
            lines = [line.strip() for line in text.splitlines()]
            if pending_spanish_feat:
                title, title_page = pending_spanish_feat
                next_heading = next(
                    (
                        index
                        for index, line in enumerate(lines)
                        if _title_from_line(line)
                    ),
                    len(lines),
                )
                continuation = "\n".join(lines[:next_heading])
                continued_records = parse_reference_page(
                    f"{title}\n{continuation}",
                    pdf_path.name,
                    title_page,
                    source_language,
                    current_class,
                    current_subclass,
                )
                continued = next(
                    (
                        record
                        for record in continued_records
                        if record["normalized_name"] == normalize_reference_name(title)
                    ),
                    None,
                )
                if continued:
                    continued["review_flags"] = [
                        flag
                        for flag in continued.get("review_flags", [])
                        if flag != "sezione_potenzialmente_continua"
                    ]
                    report.records.append(continued)
                pending_spanish_feat = None
            records = parse_reference_page(
                text,
                pdf_path.name,
                page_number,
                source_language,
                current_class,
                current_subclass,
            )
            for record in records:
                if record.get("reference_type") == "class":
                    current_class = record.get("name", "")
                    current_subclass = ""
                elif record.get("reference_type") == "subclass":
                    current_subclass = record.get("name", "")
            if extracted_with_ocr:
                for record in records:
                    record["review_flags"] = sorted(
                        set(record.get("review_flags") or []) | {"ocr_da_verificare"}
                    )
            report.records.extend(records)
            if source_language == "es" and not _is_sparse_index_page(lines, source_language):
                parsed_names = {record["normalized_name"] for record in records}
                for line in reversed(lines):
                    title = _title_from_line(line)
                    if not title:
                        continue
                    if (
                        normalize_reference_name(title) in SPANISH_FEAT_TITLES
                        and normalize_reference_name(title) not in parsed_names
                    ):
                        pending_spanish_feat = (title, page_number)
                    break
        return report
    finally:
        document.close()


def merge_reference_records(records: Iterable[dict]) -> list[dict]:
    """Deduplicate identical native content while retaining every source pointer.

    A repeated rule from different manuals is merged only when its original
    wording and extracted facts match exactly. OCR and translated source text
    remains source-scoped until a reviewer can confirm it, avoiding an
    accidental merge of two editions or translations.
    """
    merged: dict[tuple[str, str, str, str], dict] = {}
    source_groups: dict[tuple[str, str, str], tuple[str, str, str, str]] = {}
    content_groups: dict[tuple[str, str, str, str], tuple[str, str, str, str]] = {}
    for candidate in records:
        source_key = candidate.get("source_key", "")
        source_group = (
            candidate["reference_type"],
            candidate["normalized_name"],
            source_key,
        )
        source_language = candidate.get("source_language", "it")
        content_group = (
            candidate["reference_type"],
            candidate["normalized_name"],
            source_language,
            reference_content_fingerprint(candidate),
        )
        # A source-local merge preserves the prior multi-page parsing
        # behavior. Cross-manual merges are intentionally limited to native
        # content: translations and OCR need their own review history.
        can_merge_across_manuals = source_language != "es" and not candidate.get("review_flags")
        key = source_groups.get(source_group)
        if key is None and can_merge_across_manuals:
            key = content_groups.get(content_group)
        if key is None:
            key = content_group if can_merge_across_manuals else (
                candidate["reference_type"],
                candidate["normalized_name"],
                source_language,
                f"{content_group[-1]}:{source_key}",
            )
            merged[key] = {
                **candidate,
                "attributes": dict(candidate.get("attributes") or {}),
                "source_refs": list(candidate.get("source_refs") or []),
                "review_flags": list(candidate.get("review_flags") or []),
                "tags": list(candidate.get("tags") or []),
            }
            if can_merge_across_manuals:
                content_groups[content_group] = key
        source_groups[source_group] = key
        current = merged[key]
        if current is candidate:
            continue
        current["source_refs"].extend(ref for ref in candidate.get("source_refs", []) if ref not in current["source_refs"])
        current["review_flags"] = sorted(set(current["review_flags"]) | set(candidate.get("review_flags") or []))
        current["tags"] = sorted(set(current["tags"]) | set(candidate.get("tags") or []))
        if len(candidate.get("full_text", "")) > len(current.get("full_text", "")):
            current["description"] = candidate["description"]
            current["full_text"] = candidate["full_text"]
            # Keep the source snapshot used for translation in lockstep with
            # the representative record selected for a multi-page section.
            for field_name in (
                "source_name",
                "source_description",
                "source_full_text",
                "source_attributes",
                "source_text_checksum",
            ):
                if field_name in candidate:
                    current[field_name] = candidate[field_name]
        for name, value in (candidate.get("attributes") or {}).items():
            if value and not current["attributes"].get(name):
                current["attributes"][name] = value
        for field_name in ("parent_class", "parent_subclass", "level"):
            if candidate.get(field_name) and not current.get(field_name):
                current[field_name] = candidate[field_name]
    return list(merged.values())


def search_reference_records(
    records: Iterable[dict],
    query: str,
    reference_type: Optional[str] = None,
    parent_class: Optional[str] = None,
    parent_subclass: Optional[str] = None,
    level: Optional[str] = None,
    limit: int = 15,
) -> list[dict]:
    # Older imports may already contain an identical entry for each manual.
    # Present the canonical merged view even before a later re-import updates
    # those stored records.
    records = merge_reference_records(records)
    needle = normalize_reference_name(query)
    ranked: list[tuple[float, dict]] = []
    for record in records:
        if reference_type and record.get("reference_type") != reference_type:
            continue
        record_attributes = record.get("attributes") or {}
        record_class = record.get("parent_class") or record_attributes.get("parent_class") or ""
        record_subclass = record.get("parent_subclass") or record_attributes.get("parent_subclass") or ""
        record_level = record.get("level") or record_attributes.get("level") or record_attributes.get("livello") or ""
        if parent_class and normalize_reference_name(parent_class) not in normalize_reference_name(record_class):
            continue
        if parent_subclass and normalize_reference_name(parent_subclass) not in normalize_reference_name(record_subclass):
            continue
        if level and str(record_level).strip() != str(level).strip():
            continue
        candidate = record.get("normalized_name") or normalize_reference_name(record.get("name", ""))
        haystack = f"{candidate} {normalize_reference_name(' '.join(record.get('tags') or []))}"
        if not needle:
            score = 0.5
        elif candidate == needle:
            score = 1.0
        elif candidate.startswith(needle):
            score = 0.94
        elif needle in haystack:
            score = 0.82
        else:
            needle_tokens = needle.split()
            candidate_tokens = candidate.split()
            if len(needle_tokens) > 1:
                token_scores = [
                    max(
                        SequenceMatcher(None, token, candidate_token).ratio()
                        for candidate_token in candidate_tokens
                    )
                    for token in needle_tokens
                ]
                # A shared suffix such as "di fuoco" must not make an
                # unrelated first word look like a valid spell name.
                if any(token_score < 0.72 for token_score in token_scores):
                    continue
                score = sum(token_scores) / len(token_scores)
            else:
                score = SequenceMatcher(None, needle, candidate).ratio()
            if score < 0.64:
                continue
        ranked.append((score, record))
    return [record for _, record in sorted(ranked, key=lambda item: (-item[0], item[1]["name"]))[:limit]]


def _spell_higher_level_from_full_text(source: str) -> str:
    """Read the printed upcasting rule, including a known OCR heading variant.

    Extract only an explicitly labelled rule; never infer from a spell name.
    The private manual text itself must not be sent back to card clients.
    """
    match = re.search(
        r"\b(?:agli|ai|al|a)\s+livelli\s+(?:superiori|pi[uù]\s+alti)\s*[:.,]\s*",
        source or "",
        flags=re.IGNORECASE,
    )
    return (source[match.end():].strip() if match else "")


# Normalized starting proficiencies from the 2014 Player's Handbook records,
# cross-checked against the D&D Basic Rules (2014), Classes / Proficiencies.
# Do not apply these to homebrew, revised editions or unverified records.
# https://www.dndbeyond.com/sources/dnd/basic-rules-2014/classes
PHB_2014_CLASS_PROFICIENCIES = {
    "druido": (
        "Armature leggere e medie e scudi, tutti non metallici; armi: bastoni, dardi, fionde, "
        "falcetti, giavellotti, lance, mazze, pugnali, scimitarre, randelli; kit da erborista; "
        "2 abilità a scelta: Addestrare Animali, Arcano, Intuizione, Medicina, Natura, "
        "Percezione, Religione, Sopravvivenza"
    ),
    "guerriero": (
        "Tutte le armature, scudi; armi semplici e marziali; nessuno strumento; 2 abilità a scelta: "
        "Acrobazia, Addestrare Animali, Atletica, Intimidire, Intuizione, Percezione, Sopravvivenza, Storia"
    ),
    "ladro": (
        "Armature leggere; armi semplici, balestre a mano, spade corte e lunghe, stocchi; "
        "attrezzi da scasso; 4 abilità a scelta: Acrobazia, Atletica, Furtività, Indagare, Inganno, "
        "Intimidire, Intrattenere, Intuizione, Percezione, Persuasione, Rapidità di Mano"
    ),
    "mago": (
        "Armi: pugnali, dardi, fionde, bastoni e balestre leggere; nessuna armatura o strumento; "
        "2 abilità a scelta: Arcano, Indagare, Intuizione, Medicina, Religione, Storia"
    ),
    "monaco": (
        "Armi semplici e spade corte; nessuna armatura; uno strumento da artigiano o musicale a "
        "scelta; 2 abilità a scelta: Acrobazia, Atletica, Furtività, Intuizione, Religione, Storia"
    ),
    "paladino": (
        "Tutte le armature, scudi; armi semplici e marziali; nessuno strumento; 2 abilità a scelta: "
        "Atletica, Intimidire, Intuizione, Medicina, Persuasione, Religione"
    ),
    "stregone": (
        "Armi: pugnali, dardi, fionde, bastoni e balestre leggere; nessuna armatura o strumento; "
        "2 abilità a scelta: Arcano, Inganno, Intimidire, Intuizione, Persuasione, Religione"
    ),
    "warlock": (
        "Armature leggere; armi semplici; nessuno strumento; 2 abilità a scelta: "
        "Arcano, Indagare, Inganno, Intimidire, Natura, Religione, Storia"
    ),
}


def class_proficiency_fallback(record: dict) -> str:
    """Supply only verified, explicitly identified original PHB class data."""
    if record.get("reference_type") != "class" or record.get("review_status") != "verified":
        return ""
    attributes = record.get("attributes") or {}
    if any(attributes.get(key) for key in ("competenze", "competenza_armature", "proficiencies")):
        return ""
    refs = [ref for ref in record.get("source_refs") or [] if isinstance(ref, dict)]
    rulesets = {str(ref.get("ruleset") or "").strip() for ref in refs} - {""}
    if rulesets != {"2014"} or not any(
        ref.get("logical_source_id") == "phb_2014_it" and ref.get("ruleset") == "2014"
        for ref in refs
    ):
        return ""
    if str(attributes.get("regolamento") or "").strip() not in ("", "2014", "D&D 5e 2014"):
        return ""
    return PHB_2014_CLASS_PROFICIENCIES.get(normalize_reference_name(record.get("name") or ""), "")


def reference_to_card_payload(record: dict) -> dict:
    reference_type = record.get("reference_type", "other")
    attributes = dict(record.get("attributes") or {})
    card_type = CARD_TYPE_BY_REFERENCE_TYPE.get(reference_type, "custom")
    if card_type == "class":
        if proficiencies := class_proficiency_fallback(record):
            attributes["competenze"] = proficiencies
        attributes = {
            "dado_vita": attributes.get("dado_vita", ""),
            "abilita_primaria": attributes.get("abilita_primaria", ""),
            "tiri_salvezza": attributes.get("tiri_salvezza", ""),
            "competenze": attributes.get("competenze", ""),
            "caratteristiche": attributes.get("caratteristiche", []),
            **attributes,
        }
    elif card_type == "subclass":
        attributes = {
            "dado_vita": attributes.get("dado_vita", ""),
            "abilita_primaria": attributes.get("abilita_primaria", ""),
            "tiri_salvezza": attributes.get("tiri_salvezza", ""),
            "competenze": attributes.get("competenze", ""),
            "caratteristiche": attributes.get("caratteristiche", []),
            **attributes,
        }
    elif card_type == "feature":
        attributes = {
            "livello": attributes.get("livello", ""),
            "benefici": attributes.get("benefici", []),
            **attributes,
        }
    elif card_type == "race":
        attributes = {
            "bonus_caratteristiche": attributes.get("bonus_caratteristiche", ""),
            "velocita": attributes.get("velocita", ""),
            "taglia": attributes.get("taglia", ""),
            "linguaggi": attributes.get("linguaggi", ""),
            "tratti": attributes.get("tratti", []),
            **attributes,
        }
    elif card_type == "feat":
        attributes = {"prerequisito": attributes.get("prerequisito", ""), "benefici": attributes.get("benefici", []), **attributes}
    elif card_type == "spell":
        # Earlier imports stored the core spell metadata but did not extract
        # damage. Re-read the private text when applying a record so existing
        # cards receive that field too, without altering the source material.
        full_text = record.get("full_text") or ""
        extracted_attributes = _attributes("spell", full_text)
        attributes = {**extracted_attributes, **attributes}
        # Derive explicit mechanics from the complete record, not the
        # truncated card description or the name of the spell.
        evidence = clean_text(full_text)
        saves = re.findall(r"\b(?:tiro|tiri)\s+(?:di\s+)?salvezza\s+(?:(?:su|di|sulla|in)\s+)?(Forza|Destrezza|Costituzione|Intelligenza|Saggezza|Carisma)\b", evidence, flags=re.I)
        if len({value.casefold() for value in saves}) == 1:
            if not any(attributes.get(k) for k in ("tiro_salvezza", "tipo_tiro_salvezza", "caratteristica_tiro_salvezza", "ts", "saving_throw", "salvezza")):
                attributes["tiro_salvezza"] = saves[0].capitalize()
            if not any(attributes.get(k) for k in ("esito_ts", "esito_tiro_salvezza", "effetto_tiro_salvezza", "save_success")) and re.search(r"\b(?:tiro|tiri)\s+(?:di\s+)?salvezza\b.{0,220}\b(?:la metà (?:del danno|dei danni|se lo supera)|altrimenti metà danni|per dimezzare|metà dei danni se)\b", evidence, flags=re.I):
                attributes["esito_ts"] = "metà"
        damage_type = re.search(r"\b\d+\s*d\s*\d+\s+danni\s+(?:da|di)\s+(fuoco|freddo|acido|fulmine|tuono|veleno|forza|radiosi?|necrotici?|psichici?|perforanti|contundenti|taglienti)\b", evidence, flags=re.I)
        if damage_type and not any(attributes.get(k) for k in ("tipo_danno", "damage_type", "tipo_di_danno")):
            attributes["tipo_danno"] = damage_type.group(1).capitalize()
        # A summoned cloud and its strike radius are different facts.
        cloud = re.search(r"\bnube\b[^.]{0,80}?\bcilindro\s+del\s+raggio\s+di\s+(\d+(?:[.,]\d+)?)\s*(?:metri|m)\s+e\s+alt[oa]\s+(\d+(?:[.,]\d+)?)\s*(?:metri|m)\b", evidence, flags=re.I)
        strike = re.search(r"\bogni creatura entro\s+(\d+(?:[.,]\d+)?)\s*(?:metri|m)\s+da quel punto\b", evidence, flags=re.I)
        if cloud and strike and not any(attributes.get(k) for k in ("area_effetto", "area", "forma_area", "area_di_effetto")):
            attributes["area_effetto"] = f"Nube r{cloud[1]} h{cloud[2]} m; imp. r{strike[1]} m"
        # Flags belong to the imported rule, not to a manual editor switch.
        # Recognize ritual only in the casting/header section, not in narrative
        # examples about a character performing another ritual.
        header = re.split(
            r"\b(?:Tempo\s+di\s+Lancio|Gittata|Componenti|Durata)\s*:",
            full_text, maxsplit=1, flags=re.IGNORECASE,
        )[0][:220]
        if not any(attributes.get(k) for k in ("rituale", "ritual")):
            if re.search(r"\britual(?:e)?\b", header, flags=re.IGNORECASE):
                if not re.search(r"\bnon\s+(?:[èe]\s+)?rituale\b", header, flags=re.IGNORECASE):
                    attributes["rituale"] = "Sì"
        duration_field = str(attributes.get("durata") or "")
        if not attributes.get("concentrazione") and re.search(
            r"\b(?:concentrazione|concentraci[oó]n|concentration)\b",
            duration_field, flags=re.IGNORECASE,
        ):
            attributes["concentrazione"] = "Sì"
        # The short description can be cut off before 'Ai livelli superiori'.
        # Supply only that mechanic from the original full_text; no DB write.
        scaling_keys = (
            "aumento_livello", "livelli_superiori", "ai_livelli_superiori",
            "a_livelli_superiori", "potenziamento", "higher_levels", "scaling",
        )
        if not any(attributes.get(key) for key in scaling_keys):
            upcast = _spell_higher_level_from_full_text(full_text)
            if upcast:
                attributes["aumento_livello"] = upcast
        attributes = {
            "livello": attributes.get("livello", ""),
            "scuola": attributes.get("scuola", ""),
            "azione": attributes.get("azione", attributes.get("tempo_lancio", "")),
            "tempo_lancio": attributes.get("tempo_lancio", ""),
            "gittata": attributes.get("gittata", ""),
            "componenti": attributes.get("componenti", ""),
            "durata": attributes.get("durata", ""),
            "concentrazione": attributes.get("concentrazione", ""),
            "danno": attributes.get("danno", ""),
            **attributes,
        }
    elif card_type == "monster":
        # Imported monster cores can keep the six ability scores nested.
        # Return flat ability fields expected by the card editor; never mutate
        # the original imported source.
        scores = attributes.get("caratteristiche")
        if isinstance(scores, dict):
            for key in ("for", "des", "cos", "int", "sag", "car"):
                if attributes.get(key) in (None, "") and scores.get(key) is not None:
                    attributes[key] = scores[key]
            attributes.pop("caratteristiche", None)
        attributes = {
            "classe_armatura": attributes.get("classe_armatura", ""),
            "punti_ferita": attributes.get("punti_ferita", ""),
            "velocita": attributes.get("velocita", ""),
            "grado_sfida": attributes.get("grado_sfida", ""),
            "azioni": attributes.get("azioni", []),
            **attributes,
        }
    elif card_type == "weapon":
        attributes = {
            "danno": attributes.get("danno", ""),
            "tipo_danno": attributes.get("tipo_danno", ""),
            "proprieta": attributes.get("proprieta", ""),
            "gittata": attributes.get("gittata", ""),
            "peso": attributes.get("peso", ""),
            "costo": attributes.get("costo", ""),
            "categoria": attributes.get("categoria", "Arma"),
            **attributes,
        }
    elif card_type == "armor":
        attributes = {
            "classe_armatura": attributes.get("classe_armatura", ""),
            "forza_minima": attributes.get("forza_minima", ""),
            "svantaggio_furtivita": attributes.get("svantaggio_furtivita", ""),
            "peso": attributes.get("peso", ""),
            "costo": attributes.get("costo", ""),
            "categoria": attributes.get("categoria", "Armatura"),
            **attributes,
        }
    elif card_type == "item":
        attributes = {
            "categoria": attributes.get("categoria", "Oggetto"),
            "costo": attributes.get("costo", ""),
            "peso": attributes.get("peso", ""),
            "proprieta": attributes.get("proprieta", ""),
            "rarita": attributes.get("rarita", ""),
            "sintonia": attributes.get("sintonia", ""),
            **attributes,
        }
    return {
        "reference_id": record.get("id"),
        "reference_ids": [record["id"]] if record.get("id") else [],
        "rule_source": reference_rule_source(record),
        "name": record.get("name", ""),
        "description": compact_text(record.get("description") or record.get("full_text", "")),
        "story": compact_text(record.get("lore") or record.get("story") or ""),
        "attributes": attributes,
        "card_type": card_type,
        "source": "biblioteca_privata",
        "reference_type": reference_type,
        "parent_class": record.get("parent_class", ""),
        "parent_subclass": record.get("parent_subclass", ""),
        "level": record.get("level", "") or attributes.get("livello", ""),
        "source_language": record.get("source_language", "it"),
        "content_language": (
            "it"
            if record.get("translation_status") == "translated"
            else record.get("source_language", "it")
        ),
        "source_refs": record.get("source_refs", []),
    }


def subclass_card_payload(record: dict, class_records: list[dict]) -> dict:
    """Inherit only missing base-class fields from matching trusted sources.

    Prefer a class record from the same manual. If several candidate class
    records disagree, leave the disputed field empty rather than guessing
    between editions. The original records are never changed.
    """
    payload = reference_to_card_payload(record)
    if payload["card_type"] != "subclass":
        return payload
    attrs = payload["attributes"]
    parent = (attrs.get("classe") or attrs.get("parent_class")
              or record.get("parent_class") or attrs.get("classe_genitore") or "")
    if not isinstance(parent, str) or not parent.strip():
        return payload
    attrs["classe"] = parent
    key = normalize_reference_name(parent)
    candidates = [
        item for item in class_records
        if item.get("reference_type") == "class"
        and item.get("user_id") == record.get("user_id")
        and normalize_reference_name(item.get("name", "")) == key
        and reference_is_trusted(item)
    ]
    source_files = {ref.get("filename") for ref in record.get("source_refs") or [] if ref.get("filename")}
    same_manual = [
        item for item in candidates
        if source_files.intersection(
            ref.get("filename") for ref in item.get("source_refs") or []
        )
    ]
    candidates = same_manual or candidates
    field_aliases = {
        "dado_vita": ("dado_vita", "dadi_vita"),
        "abilita_primaria": ("abilita_primaria", "caratteristica_principale"),
        "tiri_salvezza": ("tiri_salvezza", "salvezze"),
        "competenze": ("competenze", "competenza_armature", "proficiencies"),
    }
    for field_name, aliases in field_aliases.items():
        if any(attrs.get(alias) for alias in aliases):
            continue
        values = []
        for item in candidates:
            base_attrs = reference_to_card_payload(item)["attributes"]
            value = next((base_attrs.get(alias) for alias in aliases if base_attrs.get(alias)), None)
            if value is not None and value not in values:
                values.append(value)
        if len(values) == 1:
            attrs[field_name] = values[0]
    return payload


def reference_content_checksum(record: dict) -> str:
    """Return a stable rendered-content revision for a private reference record.

    The import checksum identifies source text, but a card also depends on
    translated fields, structured attributes, provenance, and review state.
    Include each rendered input so a correction to any of them is visible to
    linked cards.  The source checksum remains part of the revision where it
    exists, while the snapshot stores it separately for provenance.
    """
    stable_content = {
        "source_text_checksum": record.get("source_text_checksum", ""),
        "name": record.get("name", ""),
        "description": record.get("description", ""),
        "full_text": record.get("full_text", ""),
        "attributes": record.get("attributes", {}),
        "parent_class": record.get("parent_class", ""),
        "parent_subclass": record.get("parent_subclass", ""),
        "level": record.get("level", ""),
        "source_refs": record.get("source_refs", []),
        "translation_status": record.get("translation_status", "not_required"),
        "review_status": record.get("review_status", "pending"),
        "review_flags": record.get("review_flags", []),
    }
    return sha256(
        json.dumps(stable_content, sort_keys=True, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
    ).hexdigest()


def reference_snapshot(record: dict, saved_at: str = "") -> dict:
    """Create the compact, private source snapshot kept with a derived card."""
    payload = reference_to_card_payload(record)
    return {
        "reference_id": record.get("id", ""),
        "reference_type": record.get("reference_type", "other"),
        "name": record.get("name", ""),
        "description": record.get("description", ""),
        "full_text": record.get("full_text", ""),
        "attributes": deepcopy(record.get("attributes") or {}),
        "parent_class": record.get("parent_class", ""),
        "parent_subclass": record.get("parent_subclass", ""),
        "level": record.get("level", ""),
        "source_refs": deepcopy(record.get("source_refs") or []),
        "source_language": record.get("source_language", "it"),
        "translation_status": record.get("translation_status", "not_required"),
        "source_text_checksum": record.get("source_text_checksum", ""),
        "content_revision": reference_content_checksum(record),
        "reference_updated_at": record.get("updated_at", ""),
        "saved_at": saved_at,
        "derived_attributes": deepcopy(payload.get("attributes") or {}),
        "derived_card_fields": {
            "name": payload.get("name", ""),
            "description": payload.get("description", ""),
            "story": payload.get("story", ""),
            "language": payload.get("content_language", "it"),
        },
    }


def reference_snapshot_changed(snapshot: dict, record: dict) -> bool:
    """Whether a record now differs from the version acknowledged by a card."""
    if snapshot.get("content_revision"):
        return snapshot["content_revision"] != reference_content_checksum(record)
    # Legacy snapshots already contain the rendered data needed to make an
    # equivalent revision. Compare those fields directly, not merely the old
    # import checksum: translations, attributes, and page provenance can all
    # change while the source text remains the same.
    current = reference_snapshot(record)
    rendered_fields = (
        "name", "description", "full_text", "attributes",
        "parent_class", "parent_subclass", "level", "source_refs",
        "source_language", "translation_status",
    )
    if any(
        snapshot.get(field, "") != current.get(field, "")
        if field in {"parent_class", "parent_subclass", "level"}
        else snapshot.get(field) != current.get(field)
        for field in rendered_fields
    ):
        return True
    return snapshot.get("source_text_checksum") != current.get("source_text_checksum")


def reference_snapshot_change_fields(snapshot: dict, record: dict) -> list[str]:
    """Summarise changed source sections for comparison UIs."""
    current = reference_snapshot(record)
    labels = []
    if snapshot.get("name") != current["name"]:
        labels.append("titolo")
    if snapshot.get("description") != current["description"] or snapshot.get("full_text") != current["full_text"]:
        labels.append("testo")
    if snapshot.get("attributes") != current["attributes"]:
        labels.append("attributi")
    if any(
        snapshot.get(field, "") != current[field]
        for field in ("parent_class", "parent_subclass", "level")
    ):
        labels.append("progressione di classe")
    if snapshot.get("source_refs") != current["source_refs"]:
        labels.append("riferimenti di pagina")
    return labels or ["contenuto"]