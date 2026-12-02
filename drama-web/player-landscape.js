/* Landscape short-drama presentation. Playback, access and dialogs are shared with app.js. */
window.createSouloveLandscapePlayer=function({state,ico,esc,t,hasAccess,logo,share,tools}){
  function render(d,ep){
    const access=ep<=5?'FREE':hasAccess(d,ep)?(state.vip?'VIP':'UNLOCKED'):'VIP';
    const episodes=Array.from({length:d.episodes},(_,index)=>{
      const n=index+1,locked=!hasAccess(d,n),active=n===ep;
      return `<button class="landscape-episode${active?' active':''}${locked?' locked':''}" data-action="episode" data-episode="${n}" aria-label="Episode ${n}${locked?' · Premium':''}"${active?' aria-current="true"':''}><span>${n}</span>${locked?ico('lock'):active?`<span class="episode-playing" aria-hidden="true">${ico('play')}</span>`:''}</button>`;
    }).join('');
    return `<main class="player-page landscape-page" id="main-content">
      <header class="landscape-desktop-header wrap"><a class="landscape-return" href="#/home">${ico('left')}Back to Home</a><a href="#/home">${logo()}</a></header>
      <div class="landscape-content wrap">
        <section class="landscape-viewing" aria-label="Video player">
          <div class="player-stage landscape-stage">
            <video id="drama-video" src="${esc(d.video)}" poster="${esc(d.banner||d.poster)}" playsinline preload="metadata" muted aria-label="${esc(d.title)} Episode ${ep}"></video>
            <div class="landscape-stage-shade" aria-hidden="true"></div>
            <div class="landscape-mobile-top"><a class="icon-button" href="#/home" aria-label="Back to Home">${ico('left')}</a><span>${esc(d.title)}</span></div>
            ${share(d)}
          </div>
          <div class="player-controls landscape-controls">
            <div class="landscape-playback-heading"><div><strong>EP.${ep}</strong><span class="landscape-access">${access}</span></div><div class="player-control-row">${tools()}</div></div>
            <input id="video-progress" class="landscape-progress" type="range" value="0" min="0" max="100" step="0.1" aria-label="Playback progress">
            <div class="landscape-time"><span id="video-time">0:00</span><span id="video-duration">0:00</span></div>
          </div>
        </section>
        <section class="landscape-details" aria-label="Drama details">
          <div class="landscape-title-row"><h1>${esc(d.title)}</h1><span>${d.episodes} Eps</span></div>
          <p class="landscape-synopsis">${esc(d.desc)}</p>
          <div class="landscape-episodes-heading"><h2>Episodes</h2><span>1–${d.episodes}</span></div>
          <div class="landscape-episodes" aria-label="Choose an episode">${episodes}</div>
        </section>
      </div>
    </main>`;
  }
  return {render};
};
