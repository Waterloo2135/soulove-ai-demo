(function(){
'use strict';
const version='user-media-20261028-v1';
const videos=['/soulove-ai-demo/drama-discovery/video-01.mp4','/soulove-ai-demo/drama-discovery/video-02.mp4','/soulove-ai-demo/drama-discovery/video-03.mp4'];
const catalog=[
{code:'contract',id:'D001',title:'Desire Inflation',cover:'/soulove-ai-demo/drama-discovery/cover-01.jpg',nsfw:'/soulove-ai-demo/drama-discovery/nsfw-03.jpg',nsfwPending:false,tag:'Power & desire',ongoing:true,count:16,roles:['adrian','celeste'],price5:49,priceAll:149},
{code:'betrayal',id:'D002',title:'I Got Three Girlfriends from the System',cover:'/soulove-ai-demo/drama-discovery/cover-02.jpg',nsfw:'/soulove-ai-demo/drama-discovery/nsfw-02.jpg',nsfwPending:false,tag:'Dangerous chemistry',ongoing:false,count:12,roles:['celeste'],price5:39,priceAll:129},
{code:'again',id:'D003',title:'The Chemistry of Lust',cover:'/soulove-ai-demo/drama-discovery/cover-03.jpg',nsfw:'/soulove-ai-demo/drama-discovery/nsfw-01.jpg',nsfwPending:false,tag:'Second chances',ongoing:false,count:10,roles:['noah'],price5:29,priceAll:99},
{code:'training',id:'D004',title:'Proper Fleshlight Training',cover:'/soulove-ai-demo/drama-discovery/cover-04.jpg',nsfw:'/soulove-ai-demo/drama-discovery/cover-04.jpg',nsfwPending:true,tag:'Dangerous chemistry',ongoing:false,count:12,roles:[],price5:39,priceAll:129},
{code:'odyssey',id:'D005',title:'Odyssey: The Seductive Impostor Wife',cover:'/soulove-ai-demo/drama-discovery/cover-05.jpg',nsfw:'/soulove-ai-demo/drama-discovery/cover-05.jpg',nsfwPending:true,tag:'Power & desire',ongoing:true,count:14,roles:[],price5:49,priceAll:149}
];
const clone=x=>JSON.parse(JSON.stringify(x));
function attach(drama,entry,index){
Object.assign(drama,{title:entry.title,desc:'A short-form drama. Choose an episode and continue the story.',cover:entry.cover,nsfw:entry.nsfw,nsfwPending:entry.nsfwPending,coverContainsTitle:true,video:videos[index%videos.length],mediaVersion:version});
if(drama.retention==='/soulove-ai-demo/drama-player/assets/sample.mp4')drama.retention=drama.video;
if(drama.episodes)drama.episodes.forEach((ep,i)=>{if(!ep.video||ep.video==='/soulove-ai-demo/drama-player/assets/sample.mp4'||ep.exampleMedia){ep.video=videos[(index+i)%videos.length];ep.exampleMedia=true;}});
return drama;
}
function make(entry,index){return attach({id:entry.id,code:entry.code,status:'published',ongoing:entry.ongoing,tag:entry.tag,price5:entry.price5,priceAll:entry.priceAll,roles:clone(entry.roles),retention:'',episodes:Array.from({length:entry.count},(_,i)=>({n:i+1,title:'Episode '+String(i+1).padStart(2,'0'),type:i<2?'Free':i<5?'VIP_Free':'VIP_Gems',ready:true}))},entry,index);}
function apply(state){
if(state.mediaVersion===version)return false;
state.dramas=state.dramas||[];
const ids=new Set(state.dramas.map(d=>d.id));
catalog.forEach((entry,index)=>{let existing=state.dramas.find(d=>d.code===entry.code);if(existing){attach(existing,entry,index);}else{let d=make(entry,index),n=state.dramas.length+1;while(ids.has(d.id)){d.id='D'+String(n++).padStart(3,'0');}ids.add(d.id);state.dramas.push(d);}});
state.mediaVersion=version;return true;
}
window.ASMedia={version,catalog,videos,apply};
})();