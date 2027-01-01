import {multiclassComposition} from './classFeatures';
import {walkingStatus,recordWalkingMovement,walkingJumpPlan} from './walkingLedger';
import {recordDashAction} from './turnActions';

// All unordered pairs of the 13 classes at three different level splits;
// all relevant scores 16 satisfy the 2014 multiclass prerequisites.
test('4212 independent multiclass walking and jump budgets use actual class levels, movement and Dash',()=>{
 const classes=['Barbaro','Bardo','Chierico','Druido','Guerriero','Ladro','Mago','Monaco','Paladino','Ranger','Stregone','Warlock','Artefice'];let count=0;
 for(let i=0;i<classes.length;i++)for(let j=i+1;j<classes.length;j++)for(const [a,b] of [[2,8],[5,5],[8,2]])for(const base of [7.5,9,10.5])for(const distance of [0,1.5,3]){
  const levels=[{classe:classes[i],livello:a},{classe:classes[j],livello:b}],level=n=>levels.find(r=>r.classe===n)?.livello??0,monk=level('Monaco'),barb=level('Barbaro');
  // Independent expected 2014 class movement, not the implementation's helper.
  const speed=base+(monk>=6?4.5:monk>=2?3:0)+(barb>=5?3:0);
  let attrs={...multiclassComposition(levels),regolamento:'2014',for:16,des:16,cos:16,int:16,sag:16,car:16,punti_ferita:50,pf_attuali:50,velocita:`${base} m`,velocita_base_gioco:{version:1,origin:'entered'}};
  if(distance>0)attrs={...attrs,...recordWalkingMovement(attrs,{distance,terrain:'normal'})};
  for(const dash of [false,true]){const x=dash?{...attrs,...recordDashAction(attrs)}:attrs;const remain=speed*(dash?2:1)-distance;
   expect(walkingStatus(x).remaining).toBe(remain);
   expect(walkingJumpPlan(x,{kind:'long',runUp:0,remaining:''}).maximum).toBe(Math.min(2.4,remain));
   expect(walkingJumpPlan(x,{kind:'long',runUp:0,remaining:100}).available).toBe(remain);
   if(distance>=3)expect(walkingJumpPlan(x,{kind:'long',runUp:3,remaining:''}).maximum).toBe(Math.min(4.8,remain));
   count++;
  }
 }
 expect(count).toBe(4212);
},30000);
