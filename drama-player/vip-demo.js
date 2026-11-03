/* Short-drama conversion cards. Billing totals remain in checkout; this view shows monthly equivalents. */
(function(){
'use strict';
const C=()=>window.C,A=()=>window.AS,esc=x=>C().esc(x),money=x=>C().money(x);
const labels={annual:'12 Months',quarterly:'3 Months',monthly:'1 Month',lifetime:'Lifetime'};
function monthlyPrice(p){return p.id==='lifetime'?Number(p.price):Number(p.price)/Math.max(1,Number(p.months)||1);}
function cards(){
 const plans=A().s.plans,order=['monthly','quarterly','annual','lifetime'];
 const baseline=plans.find(p=>p.id==='monthly');
 const current=A().s.account?A().plan():null;
 return '<div class="vip-plan-options vip-plan-carousel" role="group" aria-label="VIP membership plans" tabindex="0">'+[...plans].sort((a,b)=>order.indexOf(a.id)-order.indexOf(b.id)).map(p=>{
  const disabled=current&&(plans.indexOf(p)<plans.indexOf(current)||p.id===current.id&&p.id!=='annual');
  const selected=C().ui.selectedPlan===p.id,lifetime=p.id==='lifetime',monthly=monthlyPrice(p);
  const discount=lifetime?90:p.id!=='monthly'&&baseline?.price>0?Math.max(0,Math.floor((1-monthly/Number(baseline.price))*100)):0;
  return '<button class="vip-plan-choice vip-period-card '+(selected?'selected':'')+'" data-act="select-plan" data-plan="'+esc(p.id)+'" aria-pressed="'+selected+'" '+(disabled?'disabled':'')+'><span class="vip-card-top"><span class="vip-card-name">'+esc(labels[p.id]||p.name)+'</span>'+(discount?'<span class="vip-discount">'+discount+'% OFF</span>':'')+'</span><span class="vip-card-price"><strong>'+money(monthly)+'</strong>'+(!lifetime?'<span>/mo</span>':'')+'</span><span class="vip-card-original">'+(discount&&!lifetime?'<del>'+money(baseline.price)+'</del><span>/mo</span>':'&nbsp;')+'</span></button>';
 }).join('')+'</div><div class="vip-carousel-navigation"><button type="button" data-vip-scroll="-1" aria-label="Previous plans">'+C().icon('back')+'</button><button type="button" data-vip-scroll="1" aria-label="Next plans">'+C().icon('next')+'</button></div>';
}
function benefitContent(p){
 const annual=p.id==='annual',life=p.id==='lifetime';
 const headline=annual?'3 free series every month':life?'Every series. Free forever.':'VIP episodes included';
 const detail=annual?'Unlock 3 full series each month without Gems.':life?'Unlimited access to all current and future dramas.':'Premium episodes can be unlocked with Gems.';
 return '<div class="vip-primary-benefit '+(annual||life?'featured':'')+'">'+C().icon(annual?'spark':life?'check':'play')+'<div><strong>'+headline+'</strong><p>'+detail+'</p></div></div><ul><li>'+C().icon('check')+(annual||life?'Watch all VIP episodes':'Access episodes included with your plan')+'</li><li>'+C().icon('check')+Number(p.messages).toLocaleString('en-US')+' character messages each month</li></ul>';
}
function benefits(p){return '<section class="vip-selected-benefits" aria-label="Selected plan benefits" tabindex="0">'+benefitContent(p)+'</section>';}

function billingNote(p){return p?.id==='lifetime'?'100% anonymous. No automatic renewal':'100% anonymous. Cancel anytime.';}
function ctaLabel(p){return 'Continue with '+({monthly:'Bronze',quarterly:'Silver',annual:'Gold',lifetime:'Diamond'}[p.id]||p.name)+' Membership';}

function selectPlan(id){
 const rail=document.querySelector('.vip-plan-carousel');if(!rail)return false;
 const p=A().s.plans.find(plan=>plan.id===id);
 const choices=[...rail.querySelectorAll('.vip-period-card')],chosen=choices.find(button=>button.dataset.plan===id);
 if(!p||!chosen||chosen.disabled)return true;
 const u=C().ui;
 if(u.selectedPlan!==id){
  u.selectedPlan=id;
  choices.forEach(button=>{const selected=button.dataset.plan===id;button.classList.toggle('selected',selected);button.setAttribute('aria-pressed',String(selected));});
  const panel=document.querySelector('.vip-selected-benefits');if(panel){panel.innerHTML=benefitContent(p);panel.scrollTop=0;}
  const cta=document.querySelector('.sheet .vip-primary');if(cta)cta.textContent=ctaLabel(p);
  const note=document.querySelector('.sheet .vip-renewal');if(note)note.textContent=billingNote(p);
 }
 if(id==='annual')rail.scrollTo({left:chosen.offsetLeft-(rail.clientWidth-chosen.offsetWidth)/2,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'});
 u.vipRailScroll=rail.scrollLeft;
 return true;
}

function wire(){
 const rail=document.querySelector('.vip-plan-carousel');if(!rail)return;
 const u=C().ui;
 const selected=rail.querySelector('.selected');
 if(selected?.dataset.plan==='annual')rail.scrollLeft=selected.offsetLeft-(rail.clientWidth-selected.offsetWidth)/2;
 else if(Number.isFinite(u.vipRailScroll))rail.scrollLeft=u.vipRailScroll;
 if(selected){const a=selected.getBoundingClientRect(),b=rail.getBoundingClientRect();if(a.left<b.left)rail.scrollLeft-=b.left-a.left;else if(a.right>b.right)rail.scrollLeft+=a.right-b.right;}
 const update=()=>document.querySelectorAll('[data-vip-scroll]').forEach(button=>{button.disabled=Number(button.dataset.vipScroll)<0?rail.scrollLeft<=2:rail.scrollLeft+rail.clientWidth>=rail.scrollWidth-2;});
 u.vipRailScroll=rail.scrollLeft;
 rail.addEventListener('scroll',()=>{u.vipRailScroll=rail.scrollLeft;update();},{passive:true});
 document.querySelectorAll('[data-vip-scroll]').forEach(button=>button.addEventListener('click',()=>rail.scrollBy({left:Number(button.dataset.vipScroll)*rail.clientWidth*.8,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'})));
 update();
 let drag=null,suppressUntil=0;
 rail.addEventListener('pointerdown',event=>{if(event.pointerType==='mouse'&&event.button===0)drag={x:event.clientX,y:event.clientY,left:rail.scrollLeft,moved:false};});
 rail.addEventListener('pointermove',event=>{if(!drag)return;let dx=event.clientX-drag.x;if(!drag.moved&&Math.abs(dx)>6&&Math.abs(dx)>Math.abs(event.clientY-drag.y)){drag.moved=true;rail.classList.add('is-dragging');rail.setPointerCapture(event.pointerId);}if(drag.moved){event.preventDefault();rail.scrollLeft=drag.left-dx;}});
 const end=event=>{if(!drag)return;if(drag.moved)suppressUntil=Date.now()+350;if(rail.hasPointerCapture(event.pointerId))rail.releasePointerCapture(event.pointerId);rail.classList.remove('is-dragging');drag=null;};
 rail.addEventListener('pointerup',end);rail.addEventListener('pointercancel',end);rail.addEventListener('pointerleave',event=>{if(drag&&!drag.moved)end(event);});
 rail.addEventListener('dragstart',event=>event.preventDefault());
 rail.addEventListener('click',event=>{if(Date.now()<suppressUntil){event.preventDefault();event.stopPropagation();}},true);
 rail.addEventListener('keydown',event=>{if(event.target!==rail||!['ArrowLeft','ArrowRight'].includes(event.key))return;event.preventDefault();rail.scrollBy({left:(event.key==='ArrowRight'?1:-1)*rail.clientWidth*.8,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'});});
 const offer=document.querySelector('.vip-offer');if(offer){offer.scrollTop=u.vipOfferScroll||0;offer.addEventListener('scroll',()=>u.vipOfferScroll=offer.scrollTop,{passive:true});}
}
window.DMVip={cards,benefits,billingNote,ctaLabel,monthlyPrice,selectPlan,wire};
})();
