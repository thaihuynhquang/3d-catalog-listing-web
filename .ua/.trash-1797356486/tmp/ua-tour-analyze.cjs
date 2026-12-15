const fs=require('fs');
try{
const [inp,out]=process.argv.slice(2);const d=JSON.parse(fs.readFileSync(inp,'utf8'));
const N=d.nodes,E=d.edges,ids=new Set(N.map(n=>n.id));const byId=Object.fromEntries(N.map(n=>[n.id,n]));
const inS={},outS={};N.forEach(n=>{inS[n.id]=new Set();outS[n.id]=new Set()});
E.forEach(e=>{if(ids.has(e.source)&&ids.has(e.target)&&e.source!==e.target){outS[e.source].add(e.target);inS[e.target].add(e.source)}});
const fi=N.map(n=>({id:n.id,fanIn:inS[n.id].size,name:n.name})).sort((a,b)=>b.fanIn-a.fanIn);
const fo=N.map(n=>({id:n.id,fanOut:outS[n.id].size,name:n.name})).sort((a,b)=>b.fanOut-a.fanOut);
const foT=fo[Math.max(0,Math.floor(N.length*0.1)-1)].fanOut;const fiS=fi.map(x=>x.fanIn).sort((a,b)=>a-b);const fiB=fiS[Math.floor(N.length*0.25)];
const EP=['index.ts','index.js','main.ts','main.js','main.tsx','app.ts','app.js','server.ts','server.js','main.py','main.go','main.rs'];
const cand=N.map(n=>{let s=0;const fp=n.filePath||'';const depth=fp.split('/').length-1;
if(n.type==='document'){if(fp==='README.md')s+=5;else if(depth===0&&fp.endsWith('.md'))s+=2}
else if(n.type==='file'){if(EP.includes(n.name))s+=3;if(depth<=1)s+=1;if(outS[n.id].size>=foT&&foT>0)s+=1;if(inS[n.id].size<=fiB)s+=1}
return{id:n.id,score:s,name:n.name,summary:n.summary,type:n.type}}).sort((a,b)=>b.score-a.score).slice(0,5);
const start=cand.find(c=>c.type!=='document');const fw={};N.forEach(n=>fw[n.id]=[]);
E.forEach(e=>{if((e.type==='imports'||e.type==='calls')&&fw[e.source]&&ids.has(e.target))fw[e.source].push(e.target)});
const depthMap={},order=[];if(start){depthMap[start.id]=0;const q=[start.id];while(q.length){const c=q.shift();order.push(c);for(const t of fw[c])if(!(t in depthMap)){depthMap[t]=depthMap[c]+1;q.push(t)}}}
const byDepth={};order.forEach(i=>(byDepth[depthMap[i]]??=[]).push(i));
const pick=ts=>N.filter(n=>ts.includes(n.type)).map(n=>({id:n.id,name:n.name,type:n.type,summary:n.summary}));
const pairs=new Set();const clusters=[];
E.forEach(e=>{if(E.some(f=>f.source===e.target&&f.target===e.source&&f.type===e.type)){const k=[e.source,e.target].sort().join('|');if(!pairs.has(k)){pairs.add(k);clusters.push(new Set([e.source,e.target]))}}});
const adj=id=>new Set([...inS[id],...outS[id]]);
clusters.forEach(c=>{for(const n of N){if(c.size>=5)break;if(c.has(n.id))continue;const a=adj(n.id);if([...c].filter(x=>a.has(x)).length>=2)c.add(n.id)}});
const cl=clusters.map(c=>{const arr=[...c];let ec=0;E.forEach(e=>{if(c.has(e.source)&&c.has(e.target))ec++});return{nodes:arr,edgeCount:ec}}).sort((a,b)=>b.edgeCount-a.edgeCount).slice(0,10);
fs.writeFileSync(out,JSON.stringify({scriptCompleted:true,entryPointCandidates:cand,fanInRanking:fi.slice(0,20),fanOutRanking:fo.slice(0,20),bfsTraversal:{startNode:start&&start.id,order,depthMap,byDepth},
nonCodeFiles:{documentation:pick(['document']),infrastructure:pick(['service','pipeline','resource']),data:pick(['table','schema','endpoint']),config:pick(['config'])},clusters:cl,
layers:{count:d.layers.length,list:d.layers},nodeSummaryIndex:Object.fromEntries(N.map(n=>[n.id,{name:n.name,type:n.type,summary:n.summary}])),totalNodes:N.length,totalEdges:E.length},null,1));
}catch(e){console.error(e);process.exit(1)}
