/* Desktop creation form and a single gallery, using shared generation state. */
window.createSouloveGenerateDesktop = function(api) {
  'use strict';
  const {ico,esc,url,render,getModel,showModal,toast}=api;
  const modes=[['undress','scissors','Undress'],['video','movie','Video'],['couple','group','Couple']];
  let selectedId=null,detailId=null,pendingDetail=null,lastRoute='',returnToComposer=false,revealCreation=false;
  const button=(name,label,attrs='')=>'<button type="button" data-action="gen-'+name+'" '+attrs+'>'+label+'</button>';
  const image=(src,alt='',attrs='')=>'<img src="'+esc(src)+'" alt="'+esc(alt)+'" '+attrs+'>';
  function focus(id){const item=getModel().items.find(x=>x.id===id);if(item){selectedId=id;api.setGalleryTab(item.type);if(!item.sample&&getModel().phase==='result'&&getModel().resultId===id)revealCreation=true;}}
  function upload(target,label,m){
    const src=m.drafts[m.mode][target];
    return '<div class="pc-upload-wrap">'+button('upload',(src?image(src,label):ico('plus'))+'<span>'+(src?'Change image':label)+'</span>','class="pc-upload '+(src?'has-image':'')+'" data-target="'+target+'" aria-label="'+label+'"')+(src?button('pc-remove-image',ico('close'),'class="pc-upload-remove icon-button" data-target="'+target+'" aria-label="Remove '+label.toLowerCase()+'"'):'')+'</div>';
  }
  function reference(m){
    const description=m.mode==='couple'?'Choose one male image and one female image.':"Choose a clear, full-face image of an adult woman.";
    const note='<span class="pc-file-note">JPG, PNG or WebP · Up to 10 MB per image</span>';
    if(m.mode==='undress')return '<section class="pc-reference-section"><h2>Reference image</h2><div class="pc-reference-row">'+upload('image','Choose Image',m)+'<div class="pc-reference-description"><p>'+description+'</p>'+note+'<p class="pc-input-hint">Drag an image here or click to choose from your device and sample images.</p></div></div></section>';
    return '<section class="pc-reference-section"><h2>'+(m.mode==='couple'?'Reference images':'Reference image')+'</h2><p class="pc-section-description">'+description+'</p>'+(m.mode==='couple'?'<div class="pc-upload-pair">'+upload('male','Male Image',m)+upload('female','Female Image',m)+'</div>':upload('image','Choose Image',m))+note+'</section>';
  }
  function actions(m){
    if(m.mode==='undress')return '';
    return '<section class="pc-action-section"><h2>Select action</h2><p class="pc-section-description">Choose the action to apply to your images.</p><div class="pc-action-grid">'+m.portraits.map((src,i)=>button('select-action',image(src,'','loading="lazy"')+'<span>Action '+(i+1)+'</span>'+(m.selectedAction===i?'<b>'+ico('check')+'</b>':''),'class="pc-action '+(m.selectedAction===i?'selected':'')+'" data-index="'+i+'" aria-label="Action '+(i+1)+'" aria-pressed="'+(m.selectedAction===i)+'"')).join('')+'</div><div class="pc-video-options"><div><span>Duration</span><div class="pc-option-row">'+['5s','10s'].map(v=>button('pc-duration',v,'class="'+(m.duration===v?'active':'')+'" data-value="'+v+'" aria-pressed="'+(m.duration===v)+'"')).join('')+'</div></div><div><span>Quality</span><div class="pc-option-row">'+['480P','720P'].map(v=>button('pc-quality',v,'class="'+(m.quality===v?'active':'')+'" data-value="'+v+'" aria-pressed="'+(m.quality===v)+'"')).join('')+'</div></div></div></section>';
  }
  function composer(m){
    const busy=m.phase==='loading';
    return '<section class="pc-create-panel" aria-label="Creation settings"><form class="pc-composer-form"><fieldset class="pc-compose-fields '+(m.mode==='undress'?'pc-single-reference':'')+'" '+(busy?'disabled':'')+'><legend class="pc-sr-only">Creation settings</legend>'+reference(m)+actions(m)+'</fieldset></form><div class="pc-compose-footer"><div class="pc-compose-notes"><p>Demo only. Results use sample media.</p><details class="pc-guidelines"><summary>Guidelines</summary><p>Do not upload unauthorized images. You assume responsibility for your content. Violations may result in account suspension or other penalties.</p></details></div><div class="pc-compose-submit">'+(m.formError?'<p class="pc-field-error" role="alert">'+esc(m.formError)+'</p>':'')+button('start',ico(busy?'history':m.mode==='undress'?'image':'movie')+'<span>'+(busy?'Generating…':m.mode==='undress'?'Undress Her':'Generate')+'</span><span class="pc-create-cost">'+ico('coin')+(m.mode==='undress'?'10':'200')+'</span>','class="btn primary pc-generate-button" '+(busy?'disabled':''))+'</div></div></section>';
  }
  function title(item,index){return (item.type==='images'?'Image ':'Video ')+String(index+1).padStart(2,'0');}
  function metadata(item){if(item.sample)return 'Sample';if(item.type==='images')return item.mode==='undress'?'Undress':'';return (item.duration||'5s')+(item.quality?' · '+item.quality:'');}
  function pendingCard(m){
    const src=m.drafts[m.mode].image||m.drafts[m.mode].female;
    return '<article class="pc-pending-card" role="status"><div class="pc-pending-art">'+(src?image(src,''):ico('image'))+'<span class="pc-pending-state"><span class="pc-loading-indicator">'+ico('spark')+'</span><strong>Creating…</strong></span></div><div class="pc-creation-caption"><strong>Your next creation</strong><span>Saved here when ready</span></div></article>';
  }
  function gallery(m){
    const items=m.items.filter(item=>item.type===m.galleryTab),busy=m.phase==='loading';
    return '<section class="pc-gallery" aria-labelledby="pc-gallery-title"><div class="pc-gallery-heading"><h2 id="pc-gallery-title">Gallery</h2><div class="pc-gallery-tools">'+(busy?button('cancel','Cancel generation','class="pc-cancel-generation"'):'')+'<div class="pc-media-filters" role="tablist" aria-label="Gallery media type">'+[['images','Images'],['video','Videos']].map(([id,label])=>button('gallery-tab',label+' <span>'+m.items.filter(x=>x.type===id).length+'</span>','class="'+(id===m.galleryTab?'active':'')+'" role="tab" aria-selected="'+(id===m.galleryTab)+'" data-value="'+id+'"')).join('')+'</div></div></div>'+(items.length||busy?'<div class="pc-gallery-grid">'+(busy?pendingCard(m):'')+items.map((item,i)=>'<article class="pc-creation '+(selectedId===item.id?'is-newly-selected':'')+'">'+button('pc-open','<div class="pc-creation-art">'+image(item.src,title(item,i),'loading="lazy"')+(item.type==='video'?'<span class="pc-play">'+ico('play')+'</span>':'')+'<span class="pc-card-open">'+ico(item.type==='video'?'play':'fullscreen')+'</span></div><div class="pc-creation-caption"><strong>'+title(item,i)+'</strong><span>'+esc(metadata(item))+'</span>'+(!item.sample?'<small>New</small>':'')+'</div>','class="pc-creation-open" data-id="'+esc(item.id)+'" aria-label="Open '+(item.type==='images'?'image ':'video ')+(i+1)+'"')+'</article>').join('')+'</div>':'<div class="pc-gallery-empty">'+ico('image')+'<h3>No creations yet</h3><p>Create an image or video above. It will appear here.</p></div>')+'</section>';
  }
  function openDetail(id){
    const m=getModel(),item=m.items.find(x=>x.id===id);if(!item)return;
    detailId=id;const list=m.items.filter(x=>x.type===item.type),index=list.findIndex(x=>x.id===id);
    showModal('<div class="pc-detail-heading"><h2 id="modal-title">'+title(item,index)+'</h2><span>'+esc(metadata(item))+'</span></div><div class="pc-detail-stage">'+(item.type==='video'?'<video controls playsinline preload="metadata" src="'+esc(item.video)+'" poster="'+esc(item.src)+'"></video>':image(item.src,'Selected creation'))+button('pc-neighbor',ico('left'),'class="pc-detail-prev icon-button" data-offset="-1" aria-label="Previous creation" '+(index===0?'disabled':''))+button('pc-neighbor',ico('right'),'class="pc-detail-next icon-button" data-offset="1" aria-label="Next creation" '+(index===list.length-1?'disabled':''))+'</div><div class="pc-detail-footer"><div class="pc-detail-thumbnails" role="group" aria-label="Gallery thumbnails">'+list.map((x,i)=>button('pc-open',image(x.src,''),'class="'+(x.id===item.id?'active':'')+'" data-id="'+esc(x.id)+'" aria-label="Creation '+(i+1)+'" aria-pressed="'+(x.id===item.id)+'"')).join('')+'</div><div class="pc-detail-actions"><a class="btn secondary" href="'+esc(item.type==='video'?item.video:item.src)+'" download aria-label="Download creation">'+ico('download')+'Download</a>'+button('ai-video',ico('movie')+'AI Video','class="btn secondary" data-id="'+esc(item.id)+'" '+(m.phase==='loading'?'disabled':''))+button('pc-delete','Delete','class="pc-delete-creation" aria-label="Delete creation"')+'</div></div>',{className:'pc-artwork-modal'});
  }
  function renderPage(route){
    const routeKey=route.name+':'+(route.id||'');if(routeKey!==lastRoute){if(route.name==='gallery-detail'){pendingDetail=route.id;focus(route.id);}lastRoute=routeKey;}
    const m=getModel();if(selectedId&&!m.items.some(item=>item.id===selectedId))selectedId=null;
    return '<main class="wrap pc-studio" id="main-content"><div class="pc-studio-heading"><h1>Generate</h1><a class="pc-wallet" href="'+url('wallet')+'" aria-label="Coin Wallet">'+ico('coin')+'<strong>'+m.coins.toLocaleString()+'</strong><span>Coins</span>'+ico('right')+'</a></div><nav class="pc-mode-tabs" role="tablist" aria-label="Creation mode">'+modes.map(([id,icon,label])=>button('mode',ico(icon)+label,'class="'+(m.mode===id?'active':'')+'" role="tab" aria-selected="'+(m.mode===id)+'" data-value="'+id+'" '+(m.phase==='loading'?'disabled':''))).join('')+'</nav>'+composer(m)+gallery(m)+'</main>';
  }
  function action(name,el){
    switch(name){
      case 'gen-pc-open':openDetail(el.dataset.id);return true;
      case 'gen-pc-neighbor':{const m=getModel(),item=m.items.find(x=>x.id===detailId);if(!item)return true;const list=m.items.filter(x=>x.type===item.type),next=list[list.findIndex(x=>x.id===detailId)+Number(el.dataset.offset)];if(next)openDetail(next.id);return true;}
      case 'gen-pc-remove-image':api.clearImage(el.dataset.target);render();return true;
      case 'gen-pc-delete':{const item=getModel().items.find(x=>x.id===detailId);if(!item)return true;showModal('<h2 id="modal-title">Delete this creation?</h2><p class="modal-lead">This creation will be removed from your gallery.</p>'+button('delete','Delete creation','class="btn primary full" data-id="'+esc(item.id)+'"')+button('pc-keep','Keep creation','class="btn secondary full pc-delete-cancel"'),{className:'pc-confirm-modal'});return true;}
      case 'gen-pc-keep':openDetail(detailId);return true;
      case 'gen-ai-video':if(getModel().phase==='loading'){toast('Finish the current generation first.');return true;}returnToComposer=true;return false;
      default:return false;
    }
  }
  function bind(){
    document.querySelector('.pc-composer-form')?.addEventListener('submit',event=>event.preventDefault());
    for(const target of document.querySelectorAll('.pc-upload')){
      target.addEventListener('dragover',event=>{event.preventDefault();if(!target.disabled)target.classList.add('is-dragging');});
      target.addEventListener('dragleave',()=>target.classList.remove('is-dragging'));
      target.addEventListener('drop',event=>{event.preventDefault();target.classList.remove('is-dragging');if(!target.disabled)api.onFile(event.dataTransfer?.files?.[0],target.dataset.target);});
    }
    if(revealCreation){revealCreation=false;document.querySelector('.pc-gallery .is-newly-selected')?.scrollIntoView({block:'nearest',behavior:'instant'});}
    if(pendingDetail){const id=pendingDetail;pendingDetail=null;openDetail(id);}
    if(returnToComposer){returnToComposer=false;document.querySelector('.pc-mode-tabs')?.scrollIntoView({block:'start',behavior:'instant'});}
  }
  return {renderPage,action,bind,focus,onStart:()=>{selectedId=null;api.setGalleryTab(getModel().mode==='undress'?'images':'video');},onDelete:id=>{if(selectedId===id)selectedId=null;detailId=null;},reset:()=>{selectedId=null;detailId=null;pendingDetail=null;lastRoute='';returnToComposer=false;revealCreation=false;}};
};
