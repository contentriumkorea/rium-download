const fs=require('fs'),vm=require('vm'),assert=require('assert'),path=require('path');
const src=fs.readFileSync(path.join(__dirname,'../extension/mcp-background.js'),'utf8');
const anchors=[
 ['https://www.instagram.com/example/reel/ABC123/',true],
 ['https://www.instagram.com/reel/ABC123/?x=1',true],
 ['https://www.instagram.com/p/XYZ456/',true],
 ['https://www.instagram.com/other/reel/BAD/',true],
 ['https://www.instagram.com/reel/HIDDEN/',false],
 ['https://example.com/reel/NOPE/',true]
].map(([href,visible])=>({href,getBoundingClientRect:()=>({width:100,height:100,bottom:visible?100:-1,right:100,top:0,left:0})}));
const c=vm.createContext({URL,console,location:{origin:'https://www.instagram.com',href:'https://www.instagram.com/example/reels/',pathname:'/example/reels/'},innerHeight:800,innerWidth:1200,getComputedStyle:()=>({display:'block',visibility:'visible'}),document:{body:{innerText:''},querySelector:()=>null,querySelectorAll:()=>anchors},window:{scrollBy(){}},chrome:{scripting:{executeScript:async o=>[{result:o.func(...o.args)}]}}});
vm.runInContext(src,c);
(async()=>{const r=await vm.runInContext("mcpPage(7,true,false,'example')",c);assert.deepStrictEqual(Array.from(r.urls),['https://www.instagram.com/reel/ABC123/','https://www.instagram.com/p/XYZ456/','https://www.instagram.com/reel/HIDDEN/']);assert.equal(r.visibleCount,2);assert.equal(r.unmatchedVisible,1);console.log('Instagram profile links: prefixed paths, canonical dedup, visible count and cross-account guard PASS')})().catch(e=>{console.error(e);process.exitCode=1});
