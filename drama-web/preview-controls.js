/* Review controls live outside the product viewport. */
(() => {
  'use strict';
  const frame=document.querySelector('iframe');
  // Review links can open a specific product page inside the phone frame.
  if(location.hash.startsWith('#/'))frame.src='./index.html'+location.hash;
  const preview=document.querySelector('.preview');
  const controls=document.querySelector('.demo-controls');
  const buttons=[...document.querySelectorAll('[data-member]')];
  const platformButtons=[...document.querySelectorAll('[data-platform]')];
  const status=document.querySelector('#member-status');
  function fitPreview(){if(window.innerWidth<=480)return;const padding=window.innerWidth>1050?56:32;const height=Math.max(480,Math.min(844,window.innerHeight-padding-controls.offsetHeight-36));preview.style.setProperty('--screen-height',height+'px');}
  function send(message){frame.contentWindow?.postMessage(message,location.origin);}
  buttons.forEach(button=>button.addEventListener('click',()=>{send({type:'soulove-demo-set-membership',isMember:button.dataset.member==='true'});}));
  platformButtons.forEach(button=>button.addEventListener('click',()=>{send({type:'soulove-demo-set-install-platform',platform:button.dataset.platform});}));
  window.addEventListener('message',event=>{
    if(event.origin!==location.origin||event.source!==frame.contentWindow||event.data?.type!=='soulove-demo-state')return;
    const member=event.data.isMember===true;
    const platform=event.data.installPlatform==='ios'?'ios':'android';
    buttons.forEach(button=>{button.disabled=false;button.setAttribute('aria-pressed',String((button.dataset.member==='true')===member));});
    platformButtons.forEach(button=>{button.disabled=false;button.setAttribute('aria-pressed',String(button.dataset.platform===platform));});
    status.textContent=(member?'当前：会员':'当前：非会员')+' · '+(platform==='ios'?'iOS':'Android');
    fitPreview();
  });
  frame.addEventListener('load',()=>send({type:'soulove-demo-request-state'}));
  window.addEventListener('resize',fitPreview);
  new ResizeObserver(fitPreview).observe(controls);
  fitPreview();send({type:'soulove-demo-request-state'});
})();
