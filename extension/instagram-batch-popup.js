'use strict';
(()=>{
 const section=document.createElement('section');section.className='download';
 const heading=document.createElement('h2');heading.textContent='인스타그램 일괄 다운로드';
 const username=document.createElement('input');username.type='text';username.placeholder='스토리 계정 아이디';username.setAttribute('aria-label','인스타그램 계정 아이디');username.maxLength=30;username.style.cssText='width:100%;padding:8px;background:#262626;color:#fff;border:1px solid #555;border-radius:6px';
 const destination=document.createElement('select');destination.setAttribute('aria-label','일괄 저장 위치');for(const [value,text] of [['browser','브라우저 기본 다운로드 폴더'],['selected','직접 선택한 폴더']]){const option=document.createElement('option');option.value=value;option.textContent=text;destination.append(option);}
 chrome.storage.local.get('instagramBatchDestination').then(x=>{if(['browser','selected'].includes(x.instagramBatchDestination))destination.value=x.instagramBatchDestination;}).catch(()=>{});
 chrome.storage.onChanged.addListener((changes,area)=>{if(area==='local'&&['browser','selected'].includes(changes.instagramBatchDestination?.newValue))destination.value=changes.instagramBatchDestination.newValue;});
 destination.addEventListener('change',()=>chrome.storage.local.set({instagramBatchDestination:destination.value}));
 const button=(text)=>{const b=document.createElement('button');b.type='button';b.textContent=text;return b};
 const scan=button('현재 프로필 수집'),download=button('게시물·릴스 다운로드'),story=button('현재 스토리·하이라이트 다운로드'),retry=button('실패 항목 재시도'),stop=button('일괄 작업 중지');
 const status=document.createElement('p');status.className='hint';status.setAttribute('aria-live','polite');
 section.append(heading,username,destination,scan,download,story,retry,stop,status);document.getElementById('controlsPanel').append(section);
 const send=async(name,args={})=>{const result=await chrome.runtime.sendMessage({target:'background',type:'instagramUi',name,args});if(!result?.ok)throw Error(result?.error||'요청을 처리하지 못했습니다.');return result;};
 const active=async()=>{const [tab]=await chrome.tabs.query({active:true,currentWindow:true});if(!tab?.id||!tab.url)throw Error('인스타그램 탭을 먼저 열어 주세요.');return tab;};
 const action=(element,fn)=>element.addEventListener('click',async()=>{element.disabled=true;try{await fn();}catch(e){status.textContent=e.message||'요청을 처리하지 못했습니다.';}finally{element.disabled=false;}});
 action(scan,async()=>{const tab=await active(),u=new URL(tab.url),match=/^\/([\w.]+)\/(?:reels\/)?$/.exec(u.pathname);if(u.hostname!=='www.instagram.com'||!match)throw Error('인스타그램 프로필 또는 릴스 탭을 열어 주세요.');username.value=match[1];status.textContent='화면의 게시물을 확인하는 중입니다.';const result=await send('instagram_collect',{tabId:tab.id,username:match[1]});status.textContent=`수집 ${result.count}개 · 처음 화면 ${result.initialVisibleCount??0}개 · 인식하지 못한 항목 ${result.unmatchedVisible??0}개. 계정 전체 수집은 보장하지 않습니다.`;});
 action(download,async()=>{const saved=await chrome.storage.session.get('instagramUiCollection');if(!saved.instagramUiCollection)throw Error('먼저 프로필을 수집해 주세요.');const r=await send('instagram_download',{collectionId:saved.instagramUiCollection,mode:'all',carousel:true,destination:destination.value});status.textContent=`${r.total}개 게시물을 접수했습니다. 실제 저장 결과는 진행 상황에서 확인하세요.`;});
 action(story,async()=>{const tab=await active(),name=username.value.trim().replace(/^@/,'');if(!name)throw Error('스토리 소유 계정 아이디를 입력해 주세요.');const r=await send('instagram_story_download',{tabId:tab.id,username:name,destination:destination.value});status.textContent='스토리 작업을 접수했습니다. 실제 저장 결과는 진행 상황에서 확인하세요.';});
 action(retry,async()=>{const saved=await chrome.storage.session.get('instagramUiBatch');if(!saved.instagramUiBatch)throw Error('재시도할 일괄 작업이 없습니다.');await send('instagram_retry',{batchId:saved.instagramUiBatch});status.textContent='실패 항목 재시도를 접수했습니다.';});
 action(stop,async()=>{await send('download_cancel');status.textContent='일괄 작업 중지를 요청했습니다.';});
 let last='';setInterval(async()=>{try{const r=await send('download_status'),b=r.batch;if(!b)return;const line=`${b.running?'진행 중':'작업 종료'} · 확인 ${b.checked}개 · 저장 ${b.completed}개 · 실패 ${b.failed}개 · 건너뜀 ${b.skipped}개 · 중복 ${b.duplicates}개 · 확인 필요 ${b.unconfirmed||0}개${b.incomplete?' · 전체 확인 미완료':''}${b.error?' · '+b.error:''}${!b.running?b.results.filter(x=>x.reason).slice(0,2).map(x=>' · '+x.reason).join(''):''}`;if(line!==last){last=line;status.textContent=line;}}catch(_){}},2000);
})();
