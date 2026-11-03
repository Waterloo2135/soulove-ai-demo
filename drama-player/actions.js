(function(){
'use strict';const A=AS,C=window.C,U=C.ui;
function context(){return {page:U.page,drama:U.drama,ep:U.ep,target:U.target,role:U.role,sheet:U.sheet,paywallScene:U.paywallScene};}
function restore(ctx,check=false){if(!ctx){C.go('me');return;}U.drama=ctx.drama;U.ep=ctx.ep;U.target=ctx.target;U.role=ctx.role;C.go(ctx.page,ctx.page==='watch'?ctx.drama:ctx.role,ctx.ep);U.paywallScene=ctx.paywallScene||null;setTimeout(()=>{if(check&&ctx.page==='watch')C.setTarget(ctx.target||ctx.ep);else if(ctx.sheet&&ctx.page==='watch')C.openSheet(ctx.sheet);},30);}
function beginPurchase(kind,id){if(!A.s.account){U.returnTo={kind:'purchase',purchaseKind:kind,id,context:context()};U.authReason='purchase';C.openLogin();return;}if(kind==='plan'){let current=A.plan(),chosen=A.s.plans.find(p=>p.id===id);if(current&&chosen&&A.s.plans.indexOf(chosen)<A.s.plans.indexOf(current)){C.go('membership');C.toast('Your current plan already includes these benefits.');return;}}if(!U.flowReturn)U.flowReturn=context();U.payIntent={kind,id,orderId:crypto.randomUUID()};C.openSheet('checkout');}
function resumeLogin(){let t=U.returnTo;U.returnTo=null;U.authBackSheet=null;U.sheet=null;U.authPassword='';U.authReason='';if(!t){C.go(U.authUnderlayPage||'me');return;}if(t.kind==='episode'){U.drama=t.drama;U.target=t.ep;if(typeof U.soundMuted!=='boolean')U.soundMuted=false;C.setTarget(t.ep);}else if(t.kind==='chat'){C.go('chat',t.role);}else if(t.kind==='purchase'){restore(t.context);setTimeout(()=>beginPurchase(t.purchaseKind,t.id),50);}else C.go(t.page||'me');}
async function pay(){if(U.payBusy||!U.payIntent)return;U.payBusy=true;C.renderLayer();let i={...U.payIntent};await new Promise(r=>setTimeout(r,550));let fail=U.payFail;U.payFail=false;U.payBusy=false;if(fail){U.result={ok:false,title:'Let’s try that again.',message:'Your payment wasn’t completed. No new balance or membership was added.'};}else{if(i.kind==='plan')A.buyPlan(i.id,i.orderId);else A.buyGems(i.id,i.orderId);U.paywallScene=null;U.retentionSeen=false;U.result={ok:true,title:i.kind==='plan'?'A new chapter is open.':'Your Gems are ready.',message:i.kind==='plan'?'Your membership is active. Let’s get back to your story.':'Your balance has been updated. Pick up where you left off.'};}C.go('result');}
function openUnlock(mode){if(U.unlockBusy)return;U.unlockBusy=true;setTimeout(()=>U.unlockBusy=false,250);if(!A.active()){C.openSheet('membership');return;}let d=A.drama(U.drama);let cost=mode==='annual'?0:mode==='all'?d.priceAll:A.bundle(U.drama,U.target).cost;if(cost>A.s.gems){C.openSheet('low-gems');return;}try{A.unlock(U.drama,U.target,mode);U.autoPlayRequested=true;C.go('watch',U.drama,U.target);C.toast(mode==='annual'?'Full series unlocked. 1 free unlock used.':'Unlocked. Enjoy your story.');}catch(e){C.toast(e.message);}}
function isNSFW(text){return /\b(nsfw|undress|naked|explicit|spicy)\b/i.test(text);}
function reply(text,role){let history=A.s.chats[role.id]||[];let names=history.map(m=>m.text.match(/my name is\s+([a-z]+)/i)).filter(Boolean);let name=names.length?names[names.length-1][1]:'';if(/my name is/i.test(text))return 'Then I’ll remember that. '+(name?name+', ':'')+'what would make tonight feel a little more like your kind of evening?';if(/my name|remember me/i.test(text))return name?'Of course, '+name+'. I was listening. Some details are worth keeping.':'I remember where we left off. Tell me what you’d like me to know about you.';if(/hello|\bhi\b/i.test(text))return role.id==='celeste'?'There you are. I saved the best part of the evening for you. What caught your eye today?':'There you are. I was beginning to think I’d have to invent a reason to see you again. How was your day?';return role.id==='celeste'?'You have a way of making me put everything else aside. Tell me more — what matters most to you about that?':role.id==='noah'?'I like the way you see things. Let’s stay here a little longer — what happened next?':'I’m listening. You don’t have to find the perfect words with me. What would you like to happen next?';}
async function send(retryId){if(U.sending)return;A.refresh();let rid=U.role;let r=A.role(rid);let input=C.q('#chat-input');let text=retryId?(A.s.chats[rid]||[]).find(m=>m.id===retryId)?.text:(input?.value||A.s.draft[rid]||'').trim();if(!text)return;if(r.status!=='published'){C.toast('This character is currently unavailable. Your conversation is saved.');return;}A.s.draft[rid]=text;A.save();if(U.serviceDown){C.render();C.toast('Chat is temporarily unavailable. Please try again shortly.');return;}if(!A.active()&&(isNSFW(text)||A.allowance()===0)){U.selectedPlan='annual';C.openSheet('membership');return;}let paid=A.active()&&A.allowance()===0;if(paid&&A.s.gems<A.s.messagePrice){C.openSheet('low-gems');return;}if(paid&&!A.s.consent){C.openSheet('chat-consent');return;}let list=A.messages(rid);let message=retryId?list.find(m=>m.id===retryId):null;if(message?.charged)return;if(!message){message={id:crypto.randomUUID(),side:'me',text,at:Date.now(),status:'sending'};list.push(message);}else message.status='sending';A.s.draft[rid]='';U.sending=true;A.save();C.render();await new Promise(r=>setTimeout(r,650));if(U.replyFail){U.replyFail=false;message.status='error';U.sending=false;A.save();C.render();return;}try{A.settleMessage(rid,paid);message.status='sent';message.charged=true;list.push({id:crypto.randomUUID(),side:'them',text:reply(text,r),at:Date.now(),status:'sent'});}catch(e){message.status='error';}U.sending=false;A.save();C.render();}
async function toggleVideo(){
 if(U.sheet||Date.now()<(U.suppressVideoTapUntil||0))return;
 if(A.access(U.drama,U.ep)!=='yes'){C.setTarget(U.ep);return;}
 const video=C.q('#episode-video');if(!video)return;
 if(video.paused){try{await video.play();}catch(error){C.toast('Tap the video to start playback.');}}
 else video.pause();
}
document.addEventListener('click',async e=>{let nav=e.target.closest('a[href^="#"]');if(nav&&!nav.closest('.secondary-header')){let page=nav.hash.slice(1).split('/')[0];if(!['discover','characters','chats','me','watch','login','signup'].includes(page)&&nav.hash!==location.hash){U.secondaryOrigins??={};U.secondaryOrigins[page]=location.hash||'#discover';}}let auth=e.target.closest('a[href="#login"],a[href="#signup"]');if(auth){e.preventDefault();U.returnTo={kind:'page',page:U.page};U.authMode=auth.hash==='#signup'?'signup':'login';U.authReason='account';C.openLogin();return;}if(e.target.closest('a[href="#gems"]')){e.preventDefault();C.go('gems');return;}if(e.target.classList.contains('overlay')){C.closeSheet();return;}let b=e.target.closest('[data-act]');if(!b){if(U.page==='watch'&&!U.sheet&&e.target.closest('.player')&&!e.target.closest('button,input,a,select,textarea,[role="slider"],.video-error')){e.preventDefault();await toggleVideo();}return;}e.preventDefault();let act=b.dataset.act;
 if(act==='watch'){if(b.closest('.banner-carousel')&&Date.now()<(U.suppressBannerClickUntil||0))return;U.soundMuted=A.s.preferences?.soundEnabled===false;U.speed=Number(A.s.preferences?.playbackSpeed)||U.speed||1;U.autoPlayRequested=true;let code=b.dataset.code;if(U.page!=='watch')U.playerOrigin=location.hash||'#discover';window.DMHome.openDrama(code);let progress=A.s.progress[code];C.go('watch',code,progress?.episode||1);}
 if(act==='character'){if(U.page!=='character')U.characterBack={page:U.page,drama:U.drama,ep:U.ep,role:U.role};C.go('character',b.dataset.role);}
 if(act==='back-character'){let prev=U.characterBack||{page:'characters'};C.go(prev.page,prev.page==='watch'?prev.drama:prev.role,prev.ep);}
 if(act==='character-filter'){U.characterFilter=b.dataset.value;C.render();}
 if(act==='back-player'){C.remember();if(U.playerOrigin&&!U.playerOrigin.startsWith('#watch')){let target=U.playerOrigin;U.playerOrigin=null;if(location.hash!==target)location.hash=target;else C.render();}else C.go('discover');}
 if(act==='back-discover')C.go('discover');if(act==='back-chats')C.go('chats');
 if(act==='banner-next')C.changeBanner((U.bannerIndex||0)+1,true);if(act==='banner-prev')C.changeBanner((U.bannerIndex||0)-1,true);if(act==='banner-dot')C.changeBanner(Number(b.dataset.index),true);

 if(act==='like-drama')window.DMPlayer.toggleLike();
 if(act==='google-login'){U.googlePreview=true;U.errors='';C.renderLayer();}
 if(act==='back-email-auth'){U.googlePreview=false;C.renderLayer();}
 if(act==='google-demo-continue'){A.login('google-preview@example.test');U.googlePreview=false;U.authChallenge=null;resumeLogin();}
 if(act==='change-email'){U.authChallenge=null;U.errors='';C.renderLayer();}
 if(act==='resend-code'){if(U.authChallenge)window.DMPlayer.requestCode(U.authChallenge.email);C.renderLayer();}
 if(act==='auth-mode'){U.authMode=b.dataset.mode;C.renderLayer();}
 if(act==='retention-sound'){let v=C.q('#retention-video');if(v){U.retentionMuted=!v.muted;v.muted=U.retentionMuted;v.play().catch(()=>{});b.innerHTML=C.icon('volume')+' '+(v.muted?'Tap for sound':'Tap to mute');}}
 if(act==='filter'){U.filter=b.dataset.value;C.render();}
 if(act==='episodes')C.openSheet('episodes');
 if(act==='episode-range')C.selectEpisodePage(Number(b.dataset.page));
 if(act==='episode')C.setTarget(b.dataset.n);
 if(act==='play')await toggleVideo();
 if(act==='close-sheet'){if(!U.payBusy)C.closeSheet();}
 if(act==='retry-video'){C.q('.video-error')?.remove();C.q('#episode-video')?.load();}
 if(act==='mute'){let v=C.q('#episode-video');if(v){v.muted=!v.muted;U.soundMuted=v.muted;window.DMPlayer.syncSound(v);C.toast(v.muted?'Sound off':'Sound on');}}
 if(act==='use-gems'){U.unlockMode='bundle';C.openSheet('unlock');}
 if(act==='speed'){
  const speeds=[1,1.25,1.5,2,.5];U.speed=speeds[(speeds.indexOf(Number(U.speed))+1)%speeds.length];
  const video=C.q('#episode-video');if(video)video.playbackRate=U.speed;
  b.textContent=U.speed+'x';b.setAttribute('aria-label','Playback speed: '+U.speed+'x. Click to change.');
 }
 if(act==='set-speed'){U.speed=Number(b.dataset.speed);C.closeSheet();let v=C.q('#episode-video');if(v)v.playbackRate=U.speed;let label=C.q('#speed-label');if(label)label.textContent=U.speed+'×';}
 if(act==='share')C.openSheet('share');
 if(act==='copy-link'){let url=location.origin+'/consumer.html#watch/'+U.drama+'/'+U.ep;try{await navigator.clipboard.writeText(url);C.toast('Story link copied.');C.closeSheet();}catch(err){C.toast('Copy this link: '+url);}}
 if(act==='start-chat'){let id=b.dataset.role;U.role=id;C.go('chat',id);}
 if(act==='role-video')C.openSheet('role-video');
 if(act==='membership'){U.selectedPlan=A.active()&&A.plan().id==='annual'?'lifetime':'annual';C.go('membership');}
 if(act==='select-plan'){if(!window.DMVip.selectPlan(b.dataset.plan)){U.selectedPlan=b.dataset.plan;if(U.sheet)C.renderLayer();else C.render();}}
 if(act==='select-pack'){U.selectedPack=b.dataset.pack;C.render();}
 if(act==='buy-plan'){let current=A.s.account?A.plan():null,selected=A.s.plans.find(p=>p.id===U.selectedPlan);if(current&&A.s.plans.indexOf(selected)<A.s.plans.indexOf(current)){C.toast('Choose an upgrade to continue.');return;}beginPurchase('plan',U.selectedPlan);}
 if(act==='buy-gems')beginPurchase('gems',U.selectedPack);
 if(act==='pay')pay();
 if(act==='result-continue'){let ctx=U.flowReturn;let success=U.result?.ok;U.flowReturn=null;U.payIntent=null;restore(ctx,success);}
 if(act==='unlock-choice'){U.unlockMode=b.dataset.mode;C.renderLayer();}
 if(act==='confirm-unlock')openUnlock(U.unlockMode);
 if(act==='annual-confirm')C.openSheet('annual');if(act==='confirm-annual')openUnlock('annual');
 if(act==='upgrade-annual'||act==='upgrade-lifetime'){U.selectedPlan=act==='upgrade-annual'?'annual':'lifetime';C.openSheet('membership');}
 if(act==='topup'){U.flowReturn=context();U.flowReturn.sheet=U.page==='watch'?'unlock':null;C.go('gems');U.gemsOrigin={...U.flowReturn};}
 if(act==='cancel-renewal')C.openSheet('cancel');
 if(act==='confirm-cancel'){A.s.membership.autoRenew=false;A.audit('Cancel renewal',A.s.membership.plan);A.save();C.closeSheet();C.render();C.toast('Renewal canceled. Your current membership stays active.');}
 if(['ledger','help','history','settings','terms','privacy'].includes(act))C.go(act);if(act==='back-me')C.go('me');
 if(act==='back-recharge')C.go('gems');
 if(act==='back-gems'){let prev=U.gemsOrigin;U.gemsOrigin=null;U.flowReturn=null;U.payIntent=null;restore(prev||{page:'me'});}
 if(act==='continue')C.go('history');if(act==='unlocked'){U.mySection=act;C.render();}
 if(act==='logout'){A.s.account=null;A.save();C.go('me');}
 if(act==='confirm-chat-consent'){A.s.consent=true;A.save();C.closeSheet();C.toast('Gems enabled. Send your message when you’re ready.');}
 if(act==='retry')send(b.dataset.id);
 if(act==='review-toggle'){C.q('#review-tools').hidden=!C.q('#review-tools').hidden;}
 if(act==='apply-scenario'){A.fixture(C.q('#scenario').value);U.sheet=null;U.sending=false;U.flowReturn=null;U.returnTo=null;U.selectedPlan='annual';C.q('#review-tools').hidden=true;C.go('discover');C.toast('已切换示例账号场景。');}
 if(act==='fail-reply'){U.replyFail=true;C.toast('下一条回复将模拟失败，不扣费。');}
 if(act==='toggle-service'){U.serviceDown=!U.serviceDown;C.render();C.toast(U.serviceDown?'已模拟服务不可用。':'服务已恢复。');}
 if(act==='fail-payment'){U.payFail=true;C.toast('下一笔支付将模拟失败。');}
 if(act==='expire'){A.expire();C.render();C.toast('已模拟当前会员到期及冻结权益恢复。');}
});
document.addEventListener('submit',e=>{if(e.target.id==='settings-form'){e.preventDefault();let form=new FormData(e.target),speed=Number(form.get('playbackSpeed'));A.s.preferences={...(A.s.preferences||{}),soundEnabled:form.has('soundEnabled'),playbackSpeed:[.5,1,1.25,1.5,2].includes(speed)?speed:1};U.speed=A.s.preferences.playbackSpeed;A.save();C.toast('Preferences saved.');return;}if(e.target.id==='email-login-form'){e.preventDefault();if(!e.target.reportValidity())return;window.DMPlayer.requestCode(String(new FormData(e.target).get('email')).trim());C.renderLayer();}if(e.target.id==='email-code-form'){e.preventDefault();if(!e.target.reportValidity())return;if(window.DMPlayer.verifyCode(String(new FormData(e.target).get('code'))))resumeLogin();else C.renderLayer();}if(e.target.id==='chat-form'){e.preventDefault();send();}});
document.addEventListener('input',e=>{if(e.target.id==='login-email')U.authEmail=e.target.value;if(e.target.id==='login-password')U.authPassword=e.target.value;if(e.target.id==='signup-name')U.authName=e.target.value;if(e.target.id==='chat-input'){A.s.draft[U.role]=e.target.value;A.save();}if(e.target.id==='seek'){let v=C.q('#episode-video');if(v)v.currentTime=Number(e.target.value);}});
document.addEventListener('keydown',e=>{if(e.target.matches('.episode-range-tab')&&['ArrowLeft','ArrowRight','Home','End'].includes(e.key)){e.preventDefault();const tabs=[...document.querySelectorAll('#layer .episode-range-tab')],index=tabs.indexOf(e.target),next=e.key==='Home'?0:e.key==='End'?tabs.length-1:(index+(e.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length;C.selectEpisodePage(next);tabs[next].focus({preventScroll:true});return;}if(e.target.closest('.banner-carousel')&&(e.key==='ArrowLeft'||e.key==='ArrowRight')){e.preventDefault();C.changeBanner((U.bannerIndex||0)+(e.key==='ArrowLeft'?-1:1),true);return;}if(e.target.id==='chat-input'&&e.key==='Enter'&&!e.shiftKey){e.preventDefault();send();return;}if(e.key==='Escape'&&!U.payBusy)C.closeSheet();if(U.sheet&&e.key==='Tab'){let list=[...document.querySelectorAll('.sheet button:not([disabled]),.sheet input,.sheet a')];if(!list.length)return;let first=list[0],last=list[list.length-1];if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}}});
window.ASReview={send,beginPurchase,context,restore};
})();