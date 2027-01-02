// Traccia dell'anteprima: node test/anteprima.mjs
import assert from 'assert';import {build} from 'esbuild';
await build({entryPoints:['src/demo.js'],bundle:true,platform:'node',format:'esm',outfile:'/tmp/demo.mjs',logLevel:'error',loader:{'.json':'json'}});const{buildPath,zoomFor}=await import('/tmp/demo.mjs');
const mk=(mode,line,nodes)=>({route:{legs:[{mode,line,steps:[{i:0,t:'via'},{i:1,t:'svolta'}]}],risk:{nodes}}}),N=(km,score)=>({km,score,items:[]});
for(const[mode,end,max]of[['foot',.02,200],['car',2,260],['car',10,300],['plane',60,300]]){const P=buildPath([mk(mode,[[42,13],[42+end/2,13],[42+end,13.001]],[N(0,20),N(5,70),N(10,30)])]);let s=0,t=0,vp=null,zs=[];while(s<P.total&&t<2000){const v=P.speed(s);assert(v>0);zs.push(zoomFor(v,42));s+=v/60;t+=1/60}console.log(mode,(P.total/1000).toFixed(1)+' km',t.toFixed(0)+' s','zoom',Math.min(...zs).toFixed(1),Math.max(...zs).toFixed(1));assert(t<max,'troppo lunga');assert(P.at(1e12).every(Number.isFinite)&&P.at(-5)[0]===42)}
const Q=buildPath([mk('foot',[[42,13],[42.01,13],[42.01,13]],[N(0,10)]),mk('car',[[42.01,13],[42.1,13],[42.2,13]],[N(0,50),N(9,10)])]);assert.equal(Q.seg1(10).mode,'foot');assert.equal(Q.seg1(5000).mode,'car');assert.equal(Q.node(1200).score,50);
const D=buildPath([mk('plane',[[0,179],[0,-179],[0,-178]],[N(0,1)])]);assert(Math.abs(D.at(D.total/3)[1])>178);console.log('anteprima: tutto ok')
