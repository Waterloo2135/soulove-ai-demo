(function(){
'use strict';
const previewParams=new URLSearchParams(location.search);
const reviewScope=previewParams.get('reviewSession');
const KEY='soulove-drama-player-v1';
const clone=x=>JSON.parse(JSON.stringify(x));
const now=()=>Date.now();
const defaults={
 version:1, account:null, gems:120, freeUsed:0, membership:null, frozen:[], annualCredits:0, annualCreditKey:'', monthlyUsed:0, monthlyKey:'', unlocked:{}, full:[], ledger:[], orders:[], audit:[], progress:{}, chats:{}, draft:{}, consent:false,
 plans:[{id:'monthly',name:'Monthly',price:14.99,months:1,messages:500},{id:'quarterly',name:'Quarterly',price:34.99,months:3,messages:1800},{id:'annual',name:'Annual',price:99.99,months:12,messages:4000},{id:'lifetime',name:'Lifetime',price:249.99,months:0,messages:8000}],
 gemPacks:[{id:'spark',gems:100,price:4.99},{id:'glow',gems:350,price:14.99},{id:'flame',gems:800,price:29.99}], messagePrice:5,
 dramas:[
 {id:'D001',code:'contract',title:'The Contract Between Us',tag:'Power & desire',desc:'One signature. One impossible rule: never fall for the man on the other side of the contract.',cover:'/soulove-ai-demo/drama-player/assets/adrian.jpg',nsfw:'/soulove-ai-demo/drama-player/assets/adrian.jpg',retention:'',status:'published',ongoing:true,price5:49,priceAll:149,roles:['adrian','celeste'],episodes:Array.from({length:16},(_,i)=>({n:i+1,title:['The offer','Terms & conditions','An unexpected guest','Behind closed doors'][i%4],type:i<2?'Free':i<5?'VIP_Free':'VIP_Gems',ready:true}))},
 {id:'D002',code:'betrayal',title:'A Beautiful Betrayal',tag:'Dangerous chemistry',desc:'She came to steal a secret. Staying was never part of the plan.',cover:'/soulove-ai-demo/drama-player/assets/celeste.jpg',nsfw:'/soulove-ai-demo/drama-player/assets/celeste.jpg',retention:'/soulove-ai-demo/drama-player/assets/sample.mp4',status:'published',ongoing:false,price5:39,priceAll:129,roles:['celeste'],episodes:Array.from({length:12},(_,i)=>({n:i+1,title:'The next move',type:i===0?'Free':i<3?'VIP_Free':'VIP_Gems',ready:true}))},
 {id:'D003',code:'again',title:'When We Meet Again',tag:'Second chances',desc:'Five years later, the stranger at her door knows exactly how she takes her coffee.',cover:'/soulove-ai-demo/drama-player/assets/noah.jpg',nsfw:'/soulove-ai-demo/drama-player/assets/noah.jpg',retention:'',status:'published',ongoing:false,price5:29,priceAll:99,roles:['noah'],episodes:Array.from({length:10},(_,i)=>({n:i+1,title:'Almost familiar',type:i<2?'Free':i<3?'VIP_Free':'VIP_Gems',ready:true}))}
 ],
 roles:[
 {id:'adrian',name:'Adrian Vale',gender:'Male',cover:'/soulove-ai-demo/drama-player/assets/adrian.jpg',video:'/soulove-ai-demo/drama-player/assets/sample.mp4',subtitle:'The man behind the contract',publicBio:'A carefully controlled life. A weakness he never planned for.',background:'A private, ambitious architect who values discretion and keeps his promises.',scenario:'You run into Adrian at a quiet hotel bar after a charity gala. This is your own story, separate from the drama.',opener:'I was hoping you would find me here. Tell me — was tonight everything you expected?',personality:'Composed, attentive, dry wit, slow to trust, respects boundaries.',status:'published',dramas:['contract']},
 {id:'celeste',name:'Celeste Moreau',gender:'Female',cover:'/soulove-ai-demo/drama-player/assets/celeste.jpg',video:'',subtitle:'Some secrets are worth keeping',publicBio:'Sharp instincts. Soft moments. Always one step ahead.',background:'An independent art curator with a gift for reading people.',scenario:'A gallery has just closed. You and Celeste linger in front of the one painting nobody else understood.',opener:'Everyone else walked past this one. What made you stop?',personality:'Perceptive, playful, independent, quietly affectionate.',status:'published',dramas:['contract','betrayal']},
 {id:'noah',name:'Noah Bennett',gender:'Male',cover:'/soulove-ai-demo/drama-player/assets/noah.jpg',video:'',subtitle:'A familiar kind of trouble',publicBio:'Warm eyes, a second chance, and a story only you can finish.',background:'A writer who recently returned to the town where he grew up.',scenario:'You share the last table at a rain-soaked bookshop café.',opener:'I promise I am not usually this bad at introductions. Is this seat taken?',personality:'Warm, funny, emotionally available, curious.',status:'published',dramas:['again']}
 ], admins:[{id:'ADM01',name:'Alex Morgan',email:'alex@example.test',role:'Administrator',status:'Active'},{id:'ADM02',name:'Content team',email:'content@example.test',role:'Content editor',status:'Active'}]
};
function applyGuestExperience(s){if(s.guestExperience==='guest-first-20261028-v1')return false;(s.dramas||[]).forEach(d=>{if(d.episodes?.length)d.episodes[0].type='Free';if(['contract','betrayal','again','training','odyssey'].includes(d.code)&&!d.retention)d.retention=d.video||'/soulove-ai-demo/drama-discovery/video-01.mp4';});s.guestExperience='guest-first-20261028-v1';return true;}
if(window.ASMedia)window.ASMedia.apply(defaults);applyGuestExperience(defaults);
let state;
try{state=JSON.parse(localStorage.getItem(KEY))||clone(defaults);}catch(e){state=clone(defaults);}
const mediaChanged=window.ASMedia&&window.ASMedia.apply(state);const experienceChanged=applyGuestExperience(state);if(mediaChanged||experienceChanged)localStorage.setItem(KEY,JSON.stringify(state));
function save(){localStorage.setItem(KEY,JSON.stringify(state));window.dispatchEvent(new CustomEvent('as-state'));}
function audit(action,object,detail=''){state.audit.unshift({id:crypto.randomUUID(),at:now(),actor:'Prototype admin',action,object,detail});}
function active(){return !!state.membership&&(state.membership.plan==='lifetime'||state.membership.until>now());}
function plan(){return active()?state.plans.find(p=>p.id===state.membership.plan):null;}
function addMonths(ts,count){let d=new Date(ts),day=d.getUTCDate();d.setUTCDate(1);d.setUTCMonth(d.getUTCMonth()+count);let end=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,0)).getUTCDate();d.setUTCDate(Math.min(day,end));return d.getTime();}
function monthKey(){if(!active())return '';let p=plan();return p.id==='monthly'?String(state.membership.cycle):new Date().toISOString().slice(0,7);}
function refresh(){if(state.membership&&state.membership.plan!=='lifetime'&&state.membership.until<=now())expire();let changed=false,k=monthKey();if(k&&state.monthlyKey!==k){state.monthlyKey=k;state.monthlyUsed=0;changed=true;}if(active()&&plan().id==='annual'&&state.annualCreditKey!==k){state.annualCreditKey=k;state.annualCredits=3;changed=true;}if(changed)save();}
function drama(code){return state.dramas.find(d=>d.code===code);}
function role(id){return state.roles.find(r=>r.id===id);}
function access(code,n){let d=drama(code);if(!d||d.status!=='published')return 'unavailable';let e=d.episodes.find(e=>e.n===n);if(!e||!e.ready)return 'unavailable';if(Number(n)===1||e.type==='Free'||state.full.includes(code)||(state.unlocked[code]||[]).includes(n))return 'yes';if(active()&&(plan().id==='lifetime'||e.type==='VIP_Free'))return 'yes';return active()?'gems':'membership';}
function bundle(code,start){let d=drama(code);let eps=d.episodes.filter(e=>e.n>=start&&e.ready&&e.type==='VIP_Gems'&&!(state.unlocked[code]||[]).includes(e.n)).slice(0,5).map(e=>e.n);return {episodes:eps,cost:Math.floor(eps.length/5*d.price5)};}
function transact(amount,label,kind,ref){if(amount<0&&state.gems+amount<0)throw Error('INSUFFICIENT_GEMS');state.gems+=amount;state.ledger.unshift({id:crypto.randomUUID(),at:now(),amount,label,kind,ref,balance:state.gems});}
function unlock(code,start,mode){refresh();if(!active())throw Error('MEMBERSHIP_REQUIRED');if(plan().id==='lifetime'||state.full.includes(code))return;let d=drama(code);if(mode==='annual'){if(plan().id!=='annual'||state.annualCredits<=0)throw Error('NO_CREDITS');state.annualCredits--;state.full.push(code);audit('Annual series unlock',code);}
 else if(mode==='all'){transact(-d.priceAll,d.title+' · Full series','series',code);state.full.push(code);}
 else{let b=bundle(code,start);if(!b.episodes.length)return;transact(-b.cost,d.title+' · Episodes '+b.episodes.join(', '),'episodes',code);state.unlocked[code]=Array.from(new Set([...(state.unlocked[code]||[]),...b.episodes]));}save();}
function buyPlan(id,orderId=crypto.randomUUID()){
 if(state.orders.some(o=>o.id===orderId))return;
 let p=state.plans.find(x=>x.id===id);if(!p)throw Error('UNKNOWN_PLAN');let previous=state.membership;let same=active()&&previous.plan===id;
 if(active()&&!same){state.frozen.push({membership:{...clone(previous),autoRenew:false},remaining:Math.max(0,previous.until-now()),annualCredits:state.annualCredits,annualCreditKey:state.annualCreditKey,monthlyUsed:state.monthlyUsed,monthlyKey:state.monthlyKey});audit('Cancel previous renewal',previous.plan,'Replaced by '+id);}
 let begin=now();let until=id==='lifetime'?null:addMonths(same?previous.until:begin,p.months);
 state.membership={plan:id,since:begin,until,autoRenew:id!=='lifetime',cycle:begin};let annualKey=id==='annual'?monthKey():'';state.annualCredits=id==='annual'?(same&&state.annualCreditKey===annualKey?Math.min(3,state.annualCredits):3):0;state.annualCreditKey=annualKey;
 if(!same){state.monthlyUsed=0;state.monthlyKey=monthKey();}state.consent=false;
 state.orders.unshift({id:orderId,at:now(),type:'membership',product:p.name,amount:p.price,status:'paid'});audit('Membership purchase',id);save();
}
function buyGems(id,orderId=crypto.randomUUID()){if(state.orders.some(o=>o.id===orderId))return;let p=state.gemPacks.find(p=>p.id===id);transact(p.gems,'Gems purchase · '+p.gems,'purchase',orderId);state.orders.unshift({id:orderId,at:now(),type:'gems',product:p.gems+' Gems',amount:p.price,status:'paid'});save();}
function expire(){if(!state.membership||state.membership.plan==='lifetime')return;state.membership=null;state.annualCredits=0;state.annualCreditKey='';state.monthlyUsed=0;if(state.frozen.length){let f=state.frozen.pop();state.membership={...f.membership,since:now(),until:now()+f.remaining,autoRenew:false};state.annualCredits=f.annualCredits;state.annualCreditKey=f.annualCreditKey||'';state.monthlyUsed=f.monthlyUsed;state.monthlyKey=f.membership.plan==='monthly'?monthKey():f.monthlyKey;}audit('Expire current membership','user');save();}
function refundMembership(){state.membership=null;state.frozen=[];state.annualCredits=0;state.annualCreditKey='';state.monthlyUsed=0;state.full=[];state.unlocked={};audit('Membership refund: revoke rights','user');save();}
function clearGems(reason){let amount=-state.gems;transact(amount,'Gems refund · balance cleared','adjustment',reason);audit('Clear Gems balance','user',reason);save();}
function login(email){state.account={id:'U001',name:email.split('@')[0]||'Emma',email};save();}
function messages(id){if(!state.chats[id]){state.chats[id]=[{id:'greeting-'+id,side:'them',text:role(id).opener,at:now(),status:'sent'}];save();}return state.chats[id];}
function allowance(){refresh();return active()?Math.max(0,plan().messages-state.monthlyUsed):Math.max(0,50-state.freeUsed);}
function settleMessage(id,paid){if(active()){if(paid)transact(-state.messagePrice,'Message to '+role(id).name,'message',id);else state.monthlyUsed++;}else state.freeUsed++;save();}
function fixture(name){state=clone(defaults);if(name!=='guest')state.account={id:'U001',name:'Emma',email:'emma@example.test'};
 if(['monthly','annual','lifetime','exhausted','lowgems','annual-empty'].includes(name)){buyPlan(name==='annual-empty'?'annual':['exhausted','lowgems'].includes(name)?'monthly':name);state.orders=[];state.audit=[];}
 if(name==='annual-empty')state.annualCredits=0;
 if(name==='trial-end')state.freeUsed=50;
 if(['exhausted','lowgems'].includes(name)){state.monthlyUsed=plan().messages;state.monthlyKey=monthKey();}if(name==='lowgems')state.gems=2;
 state.ledger=[];save();return state;
}
function reload(){try{state=JSON.parse(localStorage.getItem(KEY))||state;}catch(e){}}
window.addEventListener('storage',e=>{if(e.key===KEY){reload();window.dispatchEvent(new CustomEvent('as-remote'));}});
window.AS={get s(){return state},save,audit,active,plan,refresh,drama,role,access,bundle,transact,unlock,buyPlan,buyGems,expire,refundMembership,clearGems,login,messages,allowance,settleMessage,fixture,reload,key:KEY};
})();
