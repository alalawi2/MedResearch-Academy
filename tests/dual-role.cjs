const fs=require('fs'),ts=require('typescript'),assert=require('node:assert/strict');
function compile(file,imports={}){
 const js=ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX}}).outputText;
 const out={};new Function('require','exports',js)(key=>imports[key]||require(key),out);return out;
}
const calendar=compile('shared/burnout-calendar.ts');
async function test(client,id,staff,expected,roles=[]){
 let state=[],effect,listener;
 const mock={createContext:()=>({Provider:'div'}),useState:v=>{let i=state.length;state.push(v);return [v,x=>state[i]=x]},useEffect:f=>effect=f};
 const api={auth:{onAuthStateChange:f=>{listener=f;return {data:{subscription:{unsubscribe(){}}}}}},from:t=>{
 if(t==='burnout_participants')return client.from(t);
 return {select(){return this},eq(){return this},limit(){return t==='staff'?this:{data:roles}},single:()=>({data:staff})};
 }};
 compile('src/context/AuthContext.tsx',{'react':mock,'../lib/supabase':{supabase:api,supabaseConfigured:true}}).AuthProvider({});
 let cleanup=effect();listener('SIGNED_IN',{user:{id}});
 for(let i=0;i<200&&state[5];i++)await new Promise(resolve=>setTimeout(resolve,50));
 assert.equal(state[5],false);assert.equal(state[2]?.id,staff?.id);assert.equal(state[4]?.id,expected);assert.equal(state[3].length,roles.length);
 listener('SIGNED_OUT',null);assert.equal(state[4],null);assert.equal(state[2],null);cleanup();
}
module.exports=test;
if(require.main===module)(async()=>{
 for(const [enrolled,done,missing] of [['2026-04-25',[1],[2,3,4]],['2026-05-19',[],[1,2,3,4]]]){
 const now=new Date('2026-12-22T15:07:00Z');
 const available=calendar.getPastBlocksSinceEnrollment(new Date(enrolled),now).filter(b=>b.academicYear==='2026-2027'&&!done.includes(b.block)).map(b=>b.block);
 assert.deepEqual(available.sort(),missing);
 for(const n of missing)assert.equal(calendar.validateBlockSubmission(n,'2026-2027',enrolled,now),null);
 }
 for(const [s,r] of [[true,true],[true,false],[false,true]]){
 await test({from:()=>({select(){return this},eq(k,v){assert.equal(v,k==='status'?'active':'own');return this},maybeSingle:()=>({data:r?{id:'resident'}:null})})},'own',s?{id:'staff'}:null,r?'resident':undefined,s?[{studies:{slug:'sample'},role:'test'}]:[]);
 }
 console.log('PASS: dual, staff-only, resident-only, sign-out, both catch-up schedules and submission eligibility');
})();
