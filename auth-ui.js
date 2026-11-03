/* Shared demo authentication UI for the host and embedded player. */
(function(root,factory){const ui=factory();if(typeof module==='object'&&module.exports)module.exports=ui;else root.SouloveAuthUI=ui;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const googleMark='<svg class="google-mark" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59A14.4 14.4 0 0 1 9.75 24c0-1.59.27-3.13.76-4.59l-7.98-6.19A23.9 23.9 0 0 0 0 24c0 3.87.93 7.53 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.91-5.8l-7.73-6c-2.15 1.45-4.92 2.3-8.18 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>';
const esc=value=>String(value??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const scenes={
 account:['Welcome to Soulove.','One sign-in. All your stories and creations.'],
 drama:['Find your next story.','Sign in to save your progress and pick up where you left off.'],
 episode:['Keep watching.','Sign in to save your progress, or close this window to keep watching.'],
 purchase:['Make it yours.','Sign in to complete your purchase and keep your benefits with your account.'],
 chat:['Keep the conversation going.','Sign in to continue your conversation and save your messages.'],
 generate:['Bring your ideas to life.','Sign in to save your creations and keep creating with Soulove.']
};
const copy=scene=>{const pair=scenes[scene]||scenes.account;return{title:pair[0],description:pair[1]};};
const terms='<p class="auth-terms">New here? We’ll create your account when you sign in. By continuing, you agree to our <a href="#terms">Terms</a> and <a href="#privacy">Privacy Policy</a>.</p>';
const wrap=body=>'<div class="soulove-auth sheet-body auth-body passwordless-auth">'+body+terms+'</div>';
function entry(options={}){
 const text=copy(options.scene);
 return wrap('<h2 id="auth-title">'+esc(text.title)+'</h2><p class="auth-description">'+esc(text.description)+'</p>'+
 '<button type="button" class="google-signin" data-act="google-login">'+googleMark+'<span>Continue with Google</span></button>'+
 '<div class="auth-divider"><span>or continue with email</span></div>'+
 '<form id="email-login-form"><label class="form-field">Email address<input id="login-email" type="email" name="email" autocomplete="email" value="'+esc(options.email||'')+'" required maxlength="254" placeholder="you@example.com"></label>'+
 '<p class="form-error" role="alert">'+esc(options.error||'')+'</p><button class="auth-submit btn full" type="submit">Send verification code</button></form>');
}
function challenge(options){
 return wrap('<h2 id="auth-title">Check your email.</h2><p class="auth-description">Enter the 6-digit code sent to <strong>'+esc(options.email)+'</strong>.</p>'+
 '<form id="email-code-form"><label class="form-field">Verification code<input id="login-code" class="verification-code" name="code" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" maxlength="6" minlength="6" placeholder="000000" required></label>'+
 '<p class="form-error" role="alert">'+esc(options.error||'')+'</p><button class="auth-submit btn full" type="submit" '+(options.disabled?'disabled':'')+'>Verify &amp; continue</button></form>'+
 '<div class="auth-code-actions"><button type="button" class="text-btn" data-act="resend-code" id="resend-code">Resend code</button><button type="button" class="text-btn" data-act="change-email">Change email</button></div>'+
 '<p class="auth-expiry" id="code-expiry">This code expires in 10 minutes.</p><p class="auth-preview-note">Demo code: <b>246810</b>. No email is sent.</p>');
}
function googlePreview(){return wrap('<h2 id="auth-title">Continue with Google</h2><p class="auth-description">Preview the account confirmation step.</p>'+
 '<button type="button" class="google-preview-account" data-act="google-demo-continue">'+googleMark+'<span><strong>Demo account</strong><small>google-preview@example.test</small></span><span aria-hidden="true">›</span></button>'+
 '<button type="button" class="text-btn full" data-act="back-email-auth">Back to sign in</button><p class="auth-preview-note">Prototype simulation. No Google authorization is requested.</p>');}
return{entry,challenge,googlePreview,copy};
});
