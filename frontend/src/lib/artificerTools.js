import {normalizeRuleName as norm} from "./transformationState";
import {equipmentState} from "./characterEquipment";
const key=v=>norm(v).replace(/[’']/g," ");
const aliases={"strumenti da alchimista":"scorte da alchimista","strumenti da soffiatore di vetro":"strumenti da soffiatore","strumenti da muratore":"strumenti da costruttore","scorte da calzolaio":"strumenti da calzolaio"};
export const toolKey=v=>aliases[key(v)]??key(v);
export const artisanal=new Set(["scorte da alchimista","scorte da calligrafo","scorte da mescitore","strumenti da calzolaio","strumenti da cartografo","strumenti da conciatore","strumenti da costruttore","strumenti da fabbro","strumenti da falegname","strumenti da gioielliere","strumenti da intagliatore","strumenti da inventore","strumenti da pittore","strumenti da soffiatore","strumenti da tessitore","strumenti da vasaio","utensili da cuoco"]);
export const actualTool=v=>artisanal.has(toolKey(v))||toolKey(v)==="arnesi da scasso";
export function heldArtificerTool(a){const eq=equipmentState(a);return [eq.main,eq.off].find(r=>r?.type==="item"&&actualTool(r.name))??null;}
