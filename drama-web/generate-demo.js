/* Mobile Generate / Gallery: adapted from the original SOULOVE demo. */
window.createSouloveGenerate = function (deps) {
  'use strict';
  const {getState, ico, esc, url, go, render, persist, showModal, closeModal, toast, mobileNav, desktopShell} = deps;
  const portraits = Array.from({length:8}, (_,i) => 'assets/generate-portrait-'+i+'.jpg');
  const modes = [['undress','scissors','Undress'],['video','movie','Video'],['couple','group','Couple']];
  const drafts = {undress:{},video:{},couple:{}};
  let formError='';
  const isDesktop=()=>matchMedia('(min-width:761px)').matches;
  let mode = 'undress', phase = 'input', galleryTab = 'images', selectedAction = null;
  let duration = '5s', quality = '480P', uploadTarget = 'image', resultId = null, jobTimer = null;
  const state = () => getState();
  const media = () => 'assets/generate-preview.mp4';
  const button = (action,label,extra='') => '<button type="button" data-action="gen-'+action+'" '+extra+'>'+label+'</button>';
  const image = (src,alt='',extra='') => '<img src="'+esc(src)+'" alt="'+esc(alt)+'" '+extra+'>';
  function items() {
    if (!Array.isArray(state().generationGallery)) {
      state().generationGallery = portraits.map((src,i)=>({id:'sample-image-'+i,type:'images',src,mode:'image',sample:true})).concat(portraits.slice(0,6).map((src,i)=>({id:'sample-video-'+i,type:'video',src,video:media(),mode:'video',duration:'5s',sample:true})));
      persist();
    }
    return state().generationGallery;
  }
  const visibleItems = () => items().filter(x=>x.type===galleryTab);
  function pageHeader(title,back=false,right='') {
    return '<header class="gen-header">'+(back?'<a class="icon-button" href="'+url('generate')+'" aria-label="Back to Generate">'+ico('left')+'</a>':'')+'<h1>'+title+'</h1>'+right+'</header>';
  }
  function tabs(tabs,active,action) {
    return '<div class="gen-tabs" role="tablist">'+tabs.map(([id,icon,label])=>button(action,ico(icon)+label,'role="tab" aria-selected="'+(active===id)+'" class="'+(active===id?'active':'')+'" data-value="'+id+'"')).join('')+'</div>';
  }
  function uploadBox(target,label,compact=false) {
    const src=drafts[mode][target];
    return button('upload',(src?image(src,label):ico('plus'))+'<span>'+label+'</span>','class="gen-upload '+(compact?'compact ':'')+(src?'has-image':'')+'" data-target="'+target+'" aria-label="'+label+'"');
  }
  function actionGrid() {
    return '<section class="gen-section"><h2>Select action</h2><p>AI will auto-optimize the image pose to match the action.</p><div class="gen-action-grid">'+portraits.map((src,i)=>button('select-action',image(src,'','loading="lazy"')+'<span class="gen-action-label">Action '+(i+1)+'</span>'+(selectedAction===i?'<span class="gen-check">'+ico('check')+'</span>':''),'class="gen-action '+(selectedAction===i?'selected':'')+'" data-index="'+i+'" aria-pressed="'+(selectedAction===i)+'"')).join('')+'</div></section>';
  }
  function inputPage() {
    const galleryLink='<a class="gen-gallery-entry" href="'+url('gallery')+'">'+ico('image')+'<span>Gallery</span>'+ico('right')+'</a>';
    const createBar='<div class="gen-create-bar '+(mode==='undress'?'gen-create-inline':'')+'">'+(mode!=='undress'?button('settings',duration+' · '+quality+ico('settings'),'class="gen-settings" aria-label="Video settings"'):'')+button('start',ico(mode==='undress'?'image':'movie')+(mode==='undress'?'Undress Her':'Generate')+'<span class="gen-cost">'+ico('coin')+(mode==='undress'?'10 Coins':'200')+'</span>','class="gen-create"')+'</div>';
    let html=pageHeader('Generate',false,galleryLink)+tabs(modes,mode,'mode');
    html+='<main class="gen-body '+(mode==='undress'?'gen-body-undress':'')+'" id="main-content"><section class="gen-section"><h2>Choose image</h2><p>'+(mode==='couple'?'Upload one male image and one female image.':"Select a woman's full-face image.")+'</p>'+(mode==='couple'?'<div class="gen-upload-pair">'+uploadBox('male','Male Image',true)+uploadBox('female','Female Image',true)+'</div>':uploadBox('image','Choose Image'))+'</section>';
    if(mode==='undress')html+=createBar;
    if(mode!=='undress')html+=actionGrid();
    if(mode==='undress')html+='<section class="gen-section gen-guidelines"><h2>Guidelines</h2><p>Do not upload unauthorized images for creation.<br>You assume full legal liability for your content.<br>Violations may result in account suspension or other penalties.</p></section>';
    html+='<p class="gen-demo-note">Interactive demo · Results use sample media.</p></main>';
    if(mode!=='undress')html+=createBar;
    return html+mobileNav('generate');
  }
  function loadingPage() {
    return pageHeader('Generate',false,'<a class="gen-gallery-entry" href="'+url('gallery')+'">'+ico('image')+'Gallery</a>')+'<main class="gen-loading" id="main-content"><div class="gen-loading-orbit">'+ico('spark')+'</div><h2>Creating your preview…</h2><p>Your creation will appear in Gallery.</p>'+button('cancel','Cancel preview','class="btn secondary"')+'</main>'+mobileNav('generate');
  }
  function resultPage() {
    const item=items().find(x=>x.id===resultId);
    if(!item){phase='input';return inputPage();}
    return pageHeader('Generate',false,'<a class="gen-gallery-entry" href="'+url('gallery')+'">'+ico('image')+'Gallery'+ico('right')+'</a>')+'<main class="gen-result" id="main-content"><div class="gen-result-heading">'+ico('check')+'Saved to Gallery</div>'+(item.type==='video'?'<video controls playsinline poster="'+esc(item.src)+'" src="'+esc(item.video)+'"></video>':image(item.src,'Demo result'))+'<p class="gen-demo-note">Sample preview · No real AI generation or charge.</p>'+button('again','Generate More','class="btn primary full"')+'<a class="btn secondary full" href="'+url('gallery')+'">'+ico('image')+'View in Gallery</a></main>'+mobileNav('generate');
  }
  function galleryPage() {
    let list=visibleItems();
    return pageHeader('Gallery',true,'<a class="gen-balance" href="'+url('me-balance')+'">'+ico('coin')+Number(state().coins||0).toLocaleString()+'</a>')+tabs([['images','image','Images'],['video','movie','Video']],galleryTab,'gallery-tab')+'<main class="gen-gallery-body" id="main-content"><p class="gen-gallery-intro">Your creations, all in one place.</p>'+(list.length?'<div class="gen-gallery-grid">'+list.map((item,i)=>button('detail',image(item.src,(item.sample?'Sample ':'')+(galleryTab==='images'?'image ':'video ')+(i+1),'loading="lazy"')+(galleryTab==='video'?'<span class="gen-video-play">'+ico('play')+'</span><span class="gen-video-time">'+(item.duration||'5s')+'</span>':'')+(item.sample?'<span class="gen-sample">Sample</span>':'<span class="gen-new">New</span>'),'class="gen-gallery-card" data-id="'+esc(item.id)+'" aria-label="Open '+(galleryTab==='images'?'image ':'video ')+(i+1)+'"')).join('')+'</div>':'<div class="gen-empty">'+ico('image')+'<h2>No creations yet</h2><a class="btn primary" href="'+url('generate')+'">Create now</a></div>')+'</main>';
  }
  function detailPage(route) {
    let list=visibleItems(),index=list.findIndex(x=>x.id===route.id),item=list[index];
    if(!item)return galleryPage();
    return '<div class="gen-detail"><header class="gen-detail-header"><a class="icon-button" href="'+url('gallery')+'" aria-label="Back to Gallery">'+ico('left')+'</a><span>'+(index+1)+' / '+list.length+'</span>'+button('more',ico('menu'),'class="icon-button" aria-label="Artwork actions" data-id="'+esc(item.id)+'"')+'</header><main class="gen-detail-media" id="main-content">'+(item.type==='video'?'<video controls playsinline poster="'+esc(item.src)+'" src="'+esc(item.video)+'"></video>':image(item.src,'Gallery image'))+(index?'<a class="gen-detail-prev icon-button" aria-label="Previous artwork" href="'+url('gallery-detail',{id:list[index-1].id})+'">'+ico('left')+'</a>':'')+(index<list.length-1?'<a class="gen-detail-next icon-button" aria-label="Next artwork" href="'+url('gallery-detail',{id:list[index+1].id})+'">'+ico('right')+'</a>':'')+'<div class="gen-detail-tools"><a class="icon-button" href="'+esc(item.type==='video'?item.video:item.src)+'" download aria-label="Download preview">'+ico('download')+'</a>'+button('ai-video',ico('movie')+'AI Video','class="btn primary" data-id="'+esc(item.id)+'"')+'</div></main><div class="gen-detail-thumbs" data-horizontal-rail tabindex="0" role="region" aria-label="Gallery thumbnails">'+list.map((x,i)=>'<a class="'+(x.id===item.id?'active':'')+'" aria-label="Artwork '+(i+1)+'" href="'+url('gallery-detail',{id:x.id})+'">'+image(x.src,'')+'</a>').join('')+'</div></div>';
  }
  function uploadSheet(target) {
    uploadTarget=target;
    showModal('<h2 id="modal-title">Choose Image</h2><p class="modal-lead">Select a sample or choose an image from your device.</p>'+button('local-file',ico('plus')+'Upload from device','class="btn secondary full"')+'<input id="gen-upload-file" type="file" accept="image/jpeg,image/png,image/webp" hidden><h3 class="gen-sample-heading">Sample images</h3><div class="gen-sample-grid">'+portraits.slice(0,6).map((src,i)=>button('sample',image(src,'Sample '+(i+1)),'data-index="'+i+'" aria-label="Use sample '+(i+1)+'"')).join('')+'</div>',{className:'gen-sheet'});
    document.querySelector('#gen-upload-file').addEventListener('change',event=>applyFile(event.target.files?.[0],uploadTarget));
  }
  function applyFile(file,target){
    if(!file||jobTimer)return false;
    const fail=message=>{formError=message;toast(message);if(isDesktop()&&!document.querySelector('#modal-root [role="dialog"]'))render();return false;};
    if(!['image/jpeg','image/png','image/webp'].includes(file.type))return fail('Choose a JPG, PNG or WebP image.');
    if(file.size>10*1024*1024)return fail('Choose an image smaller than 10 MB.');
    const previous=drafts[mode][target];if(previous?.startsWith('blob:'))URL.revokeObjectURL(previous);
    drafts[mode][target]=URL.createObjectURL(file);formError='';closeModal();render();return true;
  }
  function settingsSheet() {
    showModal('<h2 id="modal-title">Video settings</h2><h3 class="gen-sample-heading">Duration</h3><div class="gen-option-row">'+['5s','10s'].map(x=>button('duration',x,'class="'+(duration===x?'active':'')+'" data-value="'+x+'"')).join('')+'</div><h3 class="gen-sample-heading">Quality</h3><div class="gen-option-row">'+['480P','720P'].map(x=>button('quality',x,'class="'+(quality===x?'active':'')+'" data-value="'+x+'"')).join('')+'</div>'+button('settings-done','Done','class="btn primary full"'),{className:'gen-sheet'});
  }
  function start() {
    if(!state().vip){go(isDesktop()?'subscribe':'rewards');return;}
    if(jobTimer)return;
    const fail=message=>{formError=message;if(isDesktop())render();else toast(message);};
    const draft=drafts[mode];
    if(mode==='couple'?!draft.male||!draft.female:!draft.image){fail(mode==='couple'?'Choose both images first.':'Choose an image first.');return;}
    if(mode!=='undress'&&selectedAction===null){fail('Select an action first.');return;}
    formError='';phase='loading';if(isDesktop())desktop.onStart();render();
    const creationMode=mode,creationDuration=duration,creationQuality=quality,creationAction=selectedAction;
    jobTimer=setTimeout(()=>{
      jobTimer=null;
      if(!state().vip){phase='input';return;}
      const item={id:'demo-'+Date.now(),type:creationMode==='undress'?'images':'video',src:portraits[(creationAction??0)%portraits.length],video:media(),mode:creationMode,duration:creationDuration,quality:creationQuality,sample:false};
      items().unshift(item);persist();resultId=item.id;galleryTab=item.type;phase='result';if(isDesktop())desktop.focus(item.id);
      if(location.hash.split('?')[0]==='#/generate')render();else if(['#/gallery','#/gallery-detail'].includes(location.hash.split('?')[0]))render();
      toast(isDesktop()?'Creation saved to Gallery':'Preview saved to Gallery');
    },1600);
  }
  function action(name,el) {
    if(isDesktop()&&desktop.action(name,el))return;
    switch(name){
      case 'gen-pc-duration':duration=el.dataset.value;render();break;
      case 'gen-pc-quality':quality=el.dataset.value;render();break;
      case 'gen-mode':if(jobTimer)return;mode=el.dataset.value;selectedAction=null;phase='input';formError='';render();break;
      case 'gen-upload':uploadSheet(el.dataset.target);break;
      case 'gen-local-file':document.querySelector('#gen-upload-file').click();break;
      case 'gen-sample':{const previous=drafts[mode][uploadTarget];if(previous?.startsWith('blob:'))URL.revokeObjectURL(previous);drafts[mode][uploadTarget]=portraits[Number(el.dataset.index)];formError='';closeModal();render();break;}
      case 'gen-select-action':if(jobTimer)return;formError='';selectedAction=selectedAction===Number(el.dataset.index)?null:Number(el.dataset.index);{let y=scrollY;render();scrollTo(0,y);}break;
      case 'gen-settings':settingsSheet();break;
      case 'gen-duration':duration=el.dataset.value;settingsSheet();break;
      case 'gen-quality':quality=el.dataset.value;settingsSheet();break;
      case 'gen-settings-done':closeModal();{let y=scrollY;render();scrollTo(0,y);}break;
      case 'gen-start':start();break;
      case 'gen-cancel':clearTimeout(jobTimer);jobTimer=null;phase='input';render();break;
      case 'gen-again':phase='input';render();scrollTo(0,0);break;
      case 'gen-gallery-tab':galleryTab=el.dataset.value;render();break;
      case 'gen-detail':if(isDesktop()){desktop.focus(el.dataset.id);render();}else go('gallery-detail',{id:el.dataset.id});break;
      case 'gen-more':{let item=items().find(x=>x.id===el.dataset.id);if(!item)return;showModal('<h2 id="modal-title">Artwork actions</h2><a class="btn secondary full" href="'+esc(item.type==='video'?item.video:item.src)+'" download>'+ico('download')+'Download preview</a>'+button('delete','Delete','class="btn secondary full gen-delete" data-id="'+esc(item.id)+'"'),{className:'gen-sheet'});break;}
      case 'gen-delete':{state().generationGallery=items().filter(x=>x.id!==el.dataset.id);persist();closeModal();if(isDesktop()){desktop.onDelete(el.dataset.id);render();}else go('gallery');toast('Preview removed from your demo gallery');break;}
      case 'gen-ai-video':{let item=items().find(x=>x.id===el.dataset.id);mode='video';drafts.video.image=item?.src;selectedAction=null;phase='input';formError='';go('generate');break;}
    }
  }
  function reset() {clearTimeout(jobTimer);jobTimer=null;phase='input';resultId=null;formError='';desktop.reset();for(const draft of Object.values(drafts))for(const key of Object.keys(draft)){if(draft[key]?.startsWith('blob:'))URL.revokeObjectURL(draft[key]);delete draft[key];}}
  const desktop=window.createSouloveGenerateDesktop({ico,esc,url,go,render,showModal,closeModal,toast,
    getModel:()=>({mode,drafts,phase,galleryTab,selectedAction,duration,quality,resultId,formError,items:items(),portraits,coins:Number(state().coins||0)}),
    setGalleryTab:value=>{galleryTab=value;},onFile:applyFile,
    clearImage:target=>{const previous=drafts[mode][target];if(previous?.startsWith('blob:'))URL.revokeObjectURL(previous);delete drafts[mode][target];formError='';}
  });
  return {handles:name=>['generate','gallery','gallery-detail'].includes(name),renderPage:route=>isDesktop()?desktopShell(desktop.renderPage(route)):'<div class="gen-module">'+(route.name==='gallery-detail'?detailPage(route):route.name==='gallery'?galleryPage():phase==='loading'?loadingPage():phase==='result'?resultPage():inputPage())+'</div>',action,reset,bind:()=>{if(isDesktop())desktop.bind();}};
};
