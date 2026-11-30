const fs=require('fs'),vm=require('vm'),path=require('path'),assert=require('assert');
let index=1,total=5,clicks=[],visible='hidden',ambiguous=false;
const rect=(left,top,width,height)=>({left,top,width,height});
const media={getBoundingClientRect:()=>rect(100,100,486,864)};
const button=label=>({getAttribute:n=>n==='aria-label'?label:null,querySelector:()=>null,getBoundingClientRect:()=>rect(0,0,20,20),style:{display:'block',visibility:'visible'},click:()=>clicks.push(label)});
function bar(){return {children:Array.from({length:total},(_,i)=>({children:i===index-1?[{}]:[],style:{overflow:'hidden'},getBoundingClientRect:()=>rect(116+i*90,120,88,2)})),style:{display:'flex'},getBoundingClientRect:()=>rect(116,120,454,2)};}
const parent={parentElement:null,querySelectorAll:q=>q==='div'?(ambiguous?[bar(),bar()]:[bar()]):[button('다음'),button('이전')]};media.parentElement=parent;media.querySelectorAll=()=>[];
const c=vm.createContext({console,URL,document:{get visibilityState(){return visible}},getComputedStyle:e=>e.style,__videoShortcutX:{mainDownloadTarget:()=>media},chrome:{scripting:{executeScript:async o=>[{result:await o.func(...(o.args||[]))}]}}});
vm.runInContext(fs.readFileSync(path.join(__dirname,'../extension/mcp-background.js'),'utf8'),c);
(async()=>{
 const call=async(action='inspect',expected=null)=>{c.action=action;c.expected=expected;return vm.runInContext('mcpStoryProgress(1,action,expected)',c)};
 assert.equal((await call()).position,1);assert.equal((await call()).total,5);
 assert.equal((await call('next',{position:1,total:5})).status,'advanced');assert.deepEqual(clicks,['다음']);
 index=3;assert.equal((await call()).position,3);assert.equal((await call('previous',{position:3,total:5})).status,'advanced');
 assert.equal((await call('next',{position:2,total:5})).status,'changed');
 index=5;assert.equal((await call('next',{position:5,total:5})).status,'end');
 index=1;total=1;assert.equal((await call('next',{position:1,total:1})).status,'end');
 ambiguous=true;assert.equal((await call()).status,'ambiguous');ambiguous=false;visible='visible';assert.equal((await call()).status,'user_visible');
 console.log('Story progress: first, middle, last, single, mismatch, ambiguity and visible-tab guard PASS');
})().catch(e=>{console.error(e);process.exitCode=1});
