// Applying a single library entry is a replacement, not an additive merge.
 // The artwork and appearance are deliberately outside this patch.
export function replaceSingleReference(current,payload,referenceId,defaults={},type=current.type){
 const id=payload.reference_id||referenceId;
 return {
  type,
  name:payload.name||"",
  description:payload.description||"",
  story:payload.story||"",
  attributes:{...defaults,...(payload.attributes||{})},
  language:payload.content_language||current.language||"it",
  reference_ids:[id].filter(Boolean),
  spell_ids:[],
  rule_sources:[payload.rule_source].filter(Boolean),
  source_refs:payload.source_refs||[],
  reference_snapshots:[],
 };
}
