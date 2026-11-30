'use strict';
(()=>{
 const section=document.createElement('section');section.className='download';
 const title=document.createElement('h2');title.textContent='인스타그램 일괄 저장 폴더';
 const button=document.createElement('button');button.type='button';button.textContent='저장 폴더 선택';
 const info=document.createElement('p');info.className='hint';info.setAttribute('aria-live','polite');
 section.append(title,button,info);document.getElementById('controlsPanel').append(section);
 const refresh=async()=>{try{await riumDirectory.root();info.textContent='선택한 폴더를 일괄 다운로드에서 사용할 수 있습니다.';}catch(_){info.textContent='폴더를 선택하거나 브라우저 기본 다운로드 폴더를 사용하세요.';}};
 button.addEventListener('click',async()=>{try{if(typeof window.showDirectoryPicker!=='function')throw Error('이 브라우저는 폴더 선택을 지원하지 않습니다.');const handle=await window.showDirectoryPicker({mode:'readwrite'});if(await handle.queryPermission({mode:'readwrite'})!=='granted'&&await handle.requestPermission({mode:'readwrite'})!=='granted')throw Error('폴더 쓰기 권한이 필요합니다.');await riumDirectory.store(handle);await chrome.storage.local.set({instagramBatchDestination:'selected'});info.textContent='선택한 폴더를 일괄 다운로드에 사용합니다.';}catch(e){if(e.name!=='AbortError')info.textContent=e.message||'폴더를 선택하지 못했습니다.';}});
 refresh();
})();
