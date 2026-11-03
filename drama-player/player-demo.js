/* Review-only player interactions and passwordless authentication; no external auth is performed. */
(function(){
'use strict';
const C=()=>window.C, A=()=>window.AS, U=()=>C().ui;
function viewer(){return A().s.account?.id||A().s.account?.email||'guest';}
function isLiked(code){return !!A().s.dramaLikeUsers?.[viewer()]?.[code];}
function likeCount(d){return Math.max(0,Number(d.initialLikes)||0)+Math.max(0,Number(A().s.dramaLikeDelta?.[d.code])||0);}
function toggleLike(){
 const s=A().s,code=U().drama,d=A().drama(code);if(!d)return;
 s.dramaLikeUsers??={};s.dramaLikeUsers[viewer()]??={};s.dramaLikeDelta??={};
 const liked=!isLiked(code);s.dramaLikeUsers[viewer()][code]=liked;
 s.dramaLikeDelta[code]=Math.max(0,(s.dramaLikeDelta[code]||0)+(liked?1:-1));A().save();
 const button=document.querySelector('[data-act="like-drama"]');if(!button)return;
 button.classList.toggle('liked',liked);button.setAttribute('aria-pressed',String(liked));button.setAttribute('aria-label',(liked?'Unlike ':'Like ')+d.title);
 button.querySelector('.heart-glyph').textContent=liked?'♥':'♡';button.querySelector('#player-like-count').textContent=likeCount(d).toLocaleString('en-US');
}
function soundIcon(muted){return muted?'<span class="mute-symbol" aria-hidden="true">🔕</span>':C().icon('volume');}
function syncSound(video){
 const button=document.querySelector('.player-mute-button');if(!button||!video)return;
 U().soundMuted=video.muted;button.innerHTML=soundIcon(video.muted);button.setAttribute('aria-label',video.muted?'Turn sound on':'Mute sound');button.setAttribute('aria-pressed',String(video.muted));
}
function login(){
 const u=U();
 if(u.googlePreview)return window.SouloveAuthUI.googlePreview();
 if(u.authChallenge)return window.SouloveAuthUI.challenge({email:u.authChallenge.email,error:u.errors,disabled:u.authChallenge.attempts>=5});
 return window.SouloveAuthUI.entry({scene:u.authReason||'account',email:u.authEmail,error:u.errors});
}
function requestCode(email){
 const u=U();if(u.authChallenge?.email===email&&u.authChallenge.resendAt>Date.now()){u.errors='Please wait before requesting another code.';return false;}
 u.authEmail=email;u.errors='';u.authChallenge={email,expiresAt:Date.now()+600000,resendAt:Date.now()+60000,attempts:0};return true;
}
function verifyCode(code){
 const u=U(),c=u.authChallenge;
 if(!c||Date.now()>=c.expiresAt){u.errors='This code has expired. Request a new code.';return false;}
 if(c.attempts>=5){u.errors='Too many attempts. Request a new code.';return false;}
 if(code!=='246810'){c.attempts++;u.errors=c.attempts>=5?'Too many attempts. Request a new code.':'That code is incorrect. Please try again.';return false;}
 A().login(c.email);u.authChallenge=null;u.errors='';return true;
}
let authTimer;
function wireAuth(){
 clearInterval(authTimer);const c=U().authChallenge;if(U().sheet!=='login'||!c)return;
 const tick=()=>{const button=document.getElementById('resend-code');if(!button)return;const seconds=Math.max(0,Math.ceil((c.resendAt-Date.now())/1000));button.disabled=seconds>0;button.textContent=seconds?'Resend in '+seconds+'s':'Resend code';const expiry=document.getElementById('code-expiry');if(expiry&&Date.now()>=c.expiresAt)expiry.textContent='This code has expired. Request a new code.';};tick();authTimer=setInterval(tick,1000);
}
function wire(){const video=document.getElementById('episode-video');if(video){syncSound(video);video.addEventListener('volumechange',()=>syncSound(video));}}
window.DMPlayer={login,requestCode,verifyCode,wireAuth,wire,isLiked,likeCount,toggleLike,soundIcon,syncSound};
})();
