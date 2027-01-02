import {featureSaveResult} from './featureSaveResult';
test('exact numeric save is authoritative; undisclosed DM outcome supported; no contradictory inputs',()=>{
 expect(featureSaveResult(19,'18')).toEqual({save:'failure',saveTotal:18});
 expect(featureSaveResult(19,19)).toEqual({save:'success',saveTotal:19});
 expect(featureSaveResult(19,'','success')).toEqual({save:'success'});
 expect(featureSaveResult(19,18,'success')).toBeNull();
 for(const x of [true,{},'1e1',100,-31,13.2])expect(featureSaveResult(19,x)).toBeNull();
 expect(featureSaveResult(null,18)).toBeNull();
});
