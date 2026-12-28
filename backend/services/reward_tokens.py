"""Domain-separated, signed capabilities; no network or new persistence."""
import base64
import hashlib
import hmac
import json
import re
import time
import uuid

from fastapi import HTTPException


SHARED_ART_PREFIX = "shared-reward/"
MAX_TOKEN = 4096
MAX_REWARDS = 5
TOKEN_PATTERN = re.compile(r"[A-Za-z0-9_-]+\.[0-9a-f]{64}")
KINDS = {"weapon", "armor", "item"}


def _key(domain: str) -> bytes:
    from core import config

    config.require_jwt_secret()
    return hmac.digest(config.JWT_SECRET.encode(), ("tomeforge:reward:v1:" + domain).encode(), "sha256")


def _sign(payload: dict, domain: str) -> str:
    data = base64.urlsafe_b64encode(
        json.dumps(payload, ensure_ascii=False, separators=(",", ":"), sort_keys=True).encode()
    ).decode().rstrip("=")
    signature = hmac.new(_key(domain), data.encode(), hashlib.sha256).hexdigest()
    token = f"{data}.{signature}"
    if len(token) > MAX_TOKEN:
        raise HTTPException(422, "Riferimento della ricompensa troppo lungo")
    return token


def _verify(token: str, domain: str) -> dict:
    if not isinstance(token, str) or len(token) > MAX_TOKEN or not TOKEN_PATTERN.fullmatch(token):
        raise HTTPException(404, "Ricompensa non valida")
    data, signature = token.split(".", 1)
    expected = hmac.new(_key(domain), data.encode(), hashlib.sha256).hexdigest()
    if not hmac.compare_digest(signature, expected):
        raise HTTPException(404, "Ricompensa non valida")
    try:
        payload = json.loads(base64.urlsafe_b64decode(data + "=" * (-len(data) % 4)))
    except (ValueError, UnicodeError) as exc:
        raise HTTPException(404, "Ricompensa non valida") from exc
    if not isinstance(payload, dict):
        raise HTTPException(404, "Ricompensa non valida")
    return payload


def make_invitation(card_id: str, version: int, *, now=None) -> tuple[str, int]:
    expires = int(time.time() if now is None else now) + 24 * 60 * 60
    return _sign({"id": card_id, "version": version, "nonce": uuid.uuid4().hex, "exp": expires}, "invite"), expires


def make_bundle_invitation(items: list[dict], issuer: str, *, now=None) -> tuple[str, int]:
    expires = int(time.time() if now is None else now) + 24 * 60 * 60
    return _sign({"items": items, "issuer": issuer, "nonce": uuid.uuid4().hex, "exp": expires}, "invite"), expires


def valid_bundle_item(item):
    if not isinstance(item, dict) or not isinstance(item.get("id"), str) or not 0 < len(item["id"]) <= 160:
        return False
    if item.get("kind") == "card":
        return set(item) == {"kind", "id", "version"} and type(item["version"]) is int and item["version"] >= 0
    return item.get("kind") == "library" and set(item) == {"kind", "id", "fingerprint"} and isinstance(item["fingerprint"], str) and bool(re.fullmatch(r"[0-9a-f]{64}", item["fingerprint"]))


def read_invitation(token: str, *, now=None) -> dict:
    payload = _verify(token, "invite")
    if not (isinstance(payload.get("nonce"), str) and re.fullmatch(r"[0-9a-f]{32}", payload["nonce"])
            and type(payload.get("exp")) is int):
        raise HTTPException(404, "Ricompensa non valida")
    if set(payload) == {"id", "version", "nonce", "exp"}:
        if not valid_bundle_item({"kind": "card", "id": payload["id"], "version": payload["version"]}):
            raise HTTPException(404, "Ricompensa non valida")
    elif set(payload) == {"items", "issuer", "nonce", "exp"}:
        items = payload["items"]
        if not (isinstance(payload["issuer"], str) and 0 < len(payload["issuer"]) <= 160
                and isinstance(items, list) and 1 <= len(items) <= MAX_REWARDS
                and all(valid_bundle_item(item) for item in items)
                and len({(item["kind"], item["id"]) for item in items}) == len(items)):
            raise HTTPException(404, "Ricompensa non valida")
    else:
        raise HTTPException(404, "Ricompensa non valida")
    if payload["exp"] <= int(time.time() if now is None else now):
        raise HTTPException(410, "Ricompensa scaduta: chiedi un nuovo collegamento al Master")
    return payload


def receipt_id(user_id: str, nonce: str) -> str:
    return str(uuid.uuid5(uuid.NAMESPACE_URL, f"tomeforge:reward:v1:{user_id}:{nonce}"))


def _recipient_tag(user_id: str) -> str:
    return hmac.new(_key("recipient"), user_id.encode(), hashlib.sha256).hexdigest()


def make_shared_artwork(path: str, recipient_id: str) -> str:
    if not isinstance(path, str) or not path or len(path) > 500 or path.startswith(SHARED_ART_PREFIX):
        raise HTTPException(404, "Illustrazione non disponibile")
    return SHARED_ART_PREFIX + _sign({"path": path, "recipient": _recipient_tag(recipient_id)}, "artwork")


def read_shared_artwork(path: str, *, user_id: str | None = None) -> str:
    """Resolve a signed path. Authenticated downloads require the named recipient.
    Public QR artwork follows the app's existing public-file policy.
    """
    if not path.startswith(SHARED_ART_PREFIX):
        raise HTTPException(404, "Illustrazione non disponibile")
    payload = _verify(path[len(SHARED_ART_PREFIX):], "artwork")
    original, tag = payload.get("path"), payload.get("recipient")
    if not isinstance(original, str) or not original or len(original) > 500 or original.startswith(SHARED_ART_PREFIX):
        raise HTTPException(404, "Illustrazione non disponibile")
    if not isinstance(tag, str) or not re.fullmatch(r"[0-9a-f]{64}", tag):
        raise HTTPException(404, "Illustrazione non disponibile")
    if user_id is not None and not hmac.compare_digest(tag, _recipient_tag(user_id)):
        raise HTTPException(404, "Illustrazione non disponibile")
    return original


MYSTERY_TTL = 24 * 60 * 60
REVEAL_TTL = 365 * 24 * 60 * 60
MYSTERY_ATTRIBUTE = "_tomeforge_mystery"


def is_sealed_mystery(card: dict) -> bool:
    marker = (card.get("attributes") or {}).get(MYSTERY_ATTRIBUTE)
    return isinstance(marker, dict) and marker.get("state") == "sealed"


def make_mystery_links(title: str, hint: str, issuer: str, item: dict, *, now=None):
    """The claim contains ONLY the public face; the release is a separate capability.

    The player's initial URL cannot disclose even a source reference id. The
    Master keeps the release URL private until it is time to identify the item.
    """
    now = int(time.time() if now is None else now)
    nonce = uuid.uuid4().hex
    claim_exp = now + MYSTERY_TTL
    reveal_exp = now + REVEAL_TTL
    claim = _sign({"nonce": nonce, "exp": claim_exp, "title": title, "hint": hint}, "mystery-claim")
    release = _sign({"nonce": nonce, "exp": reveal_exp, "issuer": issuer, "item": item}, "mystery-reveal")
    return claim, release, claim_exp, reveal_exp


def _check_mystery_common(payload, *, now=None):
    if not (isinstance(payload.get("nonce"), str)
            and re.fullmatch(r"[0-9a-f]{32}", payload["nonce"])
            and type(payload.get("exp")) is int):
        raise HTTPException(404, "Collegamento del mistero non valido")
    if payload["exp"] <= int(time.time() if now is None else now):
        raise HTTPException(410, "Collegamento del mistero scaduto")


def read_mystery_claim(token: str, *, now=None) -> dict:
    payload = _verify(token, "mystery-claim")
    _check_mystery_common(payload, now=now)
    if not (set(payload) == {"nonce", "exp", "title", "hint"}
            and isinstance(payload["title"], str) and 0 < len(payload["title"]) <= 80
            and isinstance(payload["hint"], str) and len(payload["hint"]) <= 360):
        raise HTTPException(404, "Collegamento del mistero non valido")
    return payload


def read_mystery_release(token: str, *, now=None) -> dict:
    payload = _verify(token, "mystery-reveal")
    _check_mystery_common(payload, now=now)
    item = payload.get("item")
    if not (set(payload) == {"nonce", "exp", "issuer", "item"}
            and isinstance(payload["issuer"], str) and 0 < len(payload["issuer"]) <= 160
            and isinstance(item, dict) and set(item) == {"kind", "id"}
            and item["kind"] in {"card", "library"}
            and isinstance(item["id"], str) and 0 < len(item["id"]) <= 160):
        raise HTTPException(404, "Collegamento della rivelazione non valido")
    return payload


def mystery_receipt_id(user_id: str, nonce: str) -> str:
    return receipt_id(user_id, "mystery:" + nonce)
