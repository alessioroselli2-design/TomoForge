import {effectiveAbilityScore,effectiveAbilityModifier,metamagicCharismaCap} from './effectiveAbility';
test('effective abilities use only ready verified gear and leave original scores untouched',()=>{
 const a={int:'16',car:8},dynamic={hasActive:true,status:'ready',scores:{int:22,car:20}};
 expect(effectiveAbilityScore(a,'int',dynamic)).toBe(22);
 expect(effectiveAbilityModifier(a,'int',dynamic)).toBe(6);
 expect(metamagicCharismaCap(a,dynamic)).toBe(5);
 expect(metamagicCharismaCap(a)).toBe(1);
 expect(a.int).toBe('16');
 expect(effectiveAbilityScore(a,'int',{hasActive:true,status:'loading'})).toBeNull();
 for(const x of [true,'',[],[16],{},'1e1',31,0,13.3])expect(effectiveAbilityScore({int:x},'int')).toBeNull();
});
