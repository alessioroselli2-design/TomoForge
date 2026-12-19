"""Generate SQL for a staged, owner-scoped PHB 2014 proficiency data repair.

Default: read-only SELECT showing candidate names and old/new values.
--apply only *prints* a transaction; it never connects to or modifies a DB.
Run the SELECT first and review it before executing the printed UPDATE.
"""
from argparse import ArgumentParser
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from reference_library import PHB_2014_CLASS_PROFICIENCIES


def literal(value: str) -> str:
    return "'" + value.replace("'", "''") + "'"


def build_sql(owner: str, apply: bool = False) -> str:
    if not owner.strip():
        raise ValueError("An explicit owner is required.")
    values = ",\n    ".join(
        f"({literal(name)}, {literal(proficiency)})"
        for name, proficiency in sorted(PHB_2014_CLASS_PROFICIENCIES.items())
    )
    candidates = f"""WITH approved(name, proficiencies) AS (VALUES
    {values}
), candidates AS (
    SELECT r.id, r.user_id, r.name, r.attributes, r.updated_at, a.proficiencies
    FROM public.private_reference_records r
    JOIN approved a ON lower(r.name) = a.name
    WHERE r.user_id = {literal(owner)}
      AND r.reference_type = 'class' AND r.review_status = 'verified'
      AND coalesce(r.attributes->>'competenze', '') = ''
      AND coalesce(r.attributes->>'competenza_armature', '') = ''
      AND coalesce(r.attributes->>'proficiencies', '') = ''
      AND coalesce(r.attributes->>'regolamento', '') IN ('', '2014', 'D&D 5e 2014')
      AND r.source_refs @> '[{{"ruleset":"2014","logical_source_id":"phb_2014_it"}}]'::jsonb
      AND NOT EXISTS (
          SELECT 1 FROM jsonb_array_elements(r.source_refs) ref
          WHERE coalesce(ref->>'ruleset', '') NOT IN ('', '2014')
      )
)"""
    if not apply:
        return candidates + """
SELECT name, attributes->>'competenze' AS before, proficiencies AS after
FROM candidates ORDER BY name;
"""
    # Optimistic guards protect a changed row even if it is edited while the
    # administrator prepares the transaction. Existing attributes stay intact.
    return "BEGIN;\n" + candidates + """
UPDATE public.private_reference_records AS r
SET attributes = jsonb_set(r.attributes, '{competenze}', to_jsonb(c.proficiencies), true),
    updated_at = now()
FROM candidates c
WHERE r.id = c.id AND r.user_id = c.user_id
  AND r.updated_at = c.updated_at AND r.attributes = c.attributes
RETURNING r.name, r.attributes->>'competenze' AS competenze;
-- Review the returned rows. COMMIT only after approval, otherwise ROLLBACK.
ROLLBACK;
"""


if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("--owner", required=True, help="Exact library owner ID")
    parser.add_argument("--apply", action="store_true", help="Print update SQL; rollback by default")
    args = parser.parse_args()
    print(build_sql(args.owner, args.apply))
