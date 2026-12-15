const fs=require('fs');
try{
const d=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));
const nodes=d.fileNodes,imp=d.importEdges||[],all=d.allEdges||[];
const paths=nodes.map(n=>n.filePath||'');
let pre=paths[0].split('/').slice(0,-1);
for(const p of paths){const s=p.split('/').slice(0,-1);let i=0;while(i<pre.length&&pre[i]===s[i])i++;pre=pre.slice(0,i);}
const grp={},g={};
for(const n of nodes){const s=n.filePath.split('/').slice(pre.length);const k=s.length>1?s[0]:'root';(grp[k]=grp[k]||[]).push(n.id);g[n.id]=k;}
const types={};for(const n of nodes)(types[n.type]=types[n.type]||[]).push(n.id);
const tyOf=Object.fromEntries(nodes.map(n=>[n.id,n.type]));
const fin={},fout={};for(const e of imp){fout[e.source]=(fout[e.source]||0)+1;fin[e.target]=(fin[e.target]||0)+1;}
const cc={};for(const e of all){const a=tyOf[e.source],b=tyOf[e.target];if(!a||!b||(a==='file'&&b==='file'))continue;const k=a+'|'+b+'|'+e.type;cc[k]=(cc[k]||0)+1;}
const ig={},dens={};for(const k in grp)dens[k]={internalEdges:0,totalEdges:0};
for(const e of imp){const a=g[e.source],b=g[e.target];if(!a||!b)continue;if(a===b){dens[a].internalEdges++;dens[a].totalEdges++;}else{dens[a].totalEdges++;dens[b].totalEdges++;const k=a+'|'+b;ig[k]=(ig[k]||0)+1;}}
for(const k in dens)dens[k].density=dens[k].totalEdges?+(dens[k].internalEdges/dens[k].totalEdges).toFixed(2):0;
const pm={routes:'api',api:'api',components:'ui',lib:'service',test:'test',styles:'assets',docker:'infrastructure',features:'ui'};
const patternMatches={};for(const k in grp)if(pm[k])patternMatches[k]=pm[k];
const dir=[];const seen=new Set();for(const k in ig){const[a,b]=k.split('|');const key=[a,b].sort().join('|');if(seen.has(key))continue;seen.add(key);const ab=ig[a+'|'+b]||0,ba=ig[b+'|'+a]||0;dir.push(ab>=ba?{dependent:a,dependsOn:b}:{dependent:b,dependsOn:a});}
const fp=paths;
const out={scriptCompleted:true,commonPrefix:pre.join('/'),directoryGroups:grp,nodeTypeGroups:types,
crossCategoryEdges:Object.entries(cc).map(([k,c])=>{const[f,t,e]=k.split('|');return{fromType:f,toType:t,edgeType:e,count:c}}),
interGroupImports:Object.entries(ig).map(([k,c])=>{const[f,t]=k.split('|');return{from:f,to:t,count:c}}),
intraGroupDensity:dens,patternMatches,
deploymentTopology:{hasDockerfile:fp.some(p=>/Dockerfile/.test(p)),hasCompose:fp.some(p=>/docker-compose/.test(p)),hasK8s:false,hasTerraform:fp.some(p=>/\.tf$/.test(p)),hasCI:fp.some(p=>/\.github\/workflows|gitlab-ci|Jenkinsfile/.test(p)),infraFiles:fp.filter(p=>/Dockerfile|docker|\.dockerignore/.test(p))},
dataPipeline:{schemaFiles:fp.filter(p=>/\.(sql|graphql|proto)$/.test(p)),migrationFiles:fp.filter(p=>/migrations\//.test(p)),dataModelFiles:fp.filter(p=>/types\.ts$/.test(p)),apiHandlerFiles:fp.filter(p=>/\/api\.ts$/.test(p))},
docCoverage:(()=>{const w=Object.keys(grp).filter(k=>grp[k].some(id=>/\.md$/.test(id)));return{groupsWithDocs:w.length,totalGroups:Object.keys(grp).length,coverageRatio:+(w.length/Object.keys(grp).length).toFixed(2),undocumentedGroups:Object.keys(grp).filter(k=>!w.includes(k))}})(),
dependencyDirection:dir,
fileStats:{totalFileNodes:nodes.length,filesPerGroup:Object.fromEntries(Object.entries(grp).map(([k,v])=>[k,v.length])),nodeTypeCounts:Object.fromEntries(Object.entries(types).map(([k,v])=>[k,v.length]))},
fileFanIn:fin,fileFanOut:fout};
fs.writeFileSync(process.argv[3],JSON.stringify(out,null,1));
}catch(e){console.error(e.stack);process.exit(1);}
