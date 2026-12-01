'use strict';
(()=>{
  const VIDEO_ID='ULQVcDUJjvM';
  let player=null,ready=false,failed=false,wantsPlayback=true;
  try{wantsPlayback=window.sessionStorage.getItem('wedding-music-paused')!=='1';}catch(_){}
  const node=document.createElement('div');
  node.id='wedding-bg-music';
  node.style.position='fixed';
  node.style.left='-9999px';
  node.style.top='-9999px';
  node.style.width='1px';
  node.style.height='1px';
  node.style.overflow='hidden';
  node.setAttribute('aria-hidden','true');
  document.body.append(node);
  function loadScript(){
    if(window.YT&&typeof window.YT.Player==='function'){createPlayer();return;}
    const prev=window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady=function(...a){try{if(typeof prev==='function')prev.apply(window,a);}finally{createPlayer();}};
    const s=document.createElement('script');s.src='https://www.youtube.com/iframe_api';s.async=true;s.defer=true;s.addEventListener('error',()=>{failed=true;},{once:true});document.head.append(s);
  }
  function createPlayer(){
    if(failed||!window.YT||typeof window.YT.Player!=='function')return;
    try{
      player=new window.YT.Player(node.id,{
        width:1,height:1,videoId:VIDEO_ID,
        playerVars:{autoplay:1,controls:0,playsinline:1,origin:window.location.origin,loop:1,playlist:VIDEO_ID,muted:1,modestbranding:1},
        events:{
          onReady(ev){
            ready=true;player=ev.target;
            const iframe=player.getIframe();
            const allow=(iframe.getAttribute('allow')||'').replace(/;\s*$/,'');
            iframe.setAttribute('allow',allow?allow+'; autoplay':'autoplay');
            if(wantsPlayback){player.unMute();player.playVideo();}
          },
          onError(){failed=true;},
          onAutoplayBlocked(){},
          onStateChange(ev){if(ev.data===1){player.unMute();}}
        }
      });
    }catch(_){failed=true;}
  }
  function unmuteAndPlay(){
    if(!ready||failed)return;
    try{player.unMute();player.playVideo();}catch(_){}
  }
  document.addEventListener('click',unmuteAndPlay,{once:true,passive:true});
  document.addEventListener('keydown',unmuteAndPlay,{once:true,passive:true});
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',loadScript,{once:true});
  else loadScript();
})();
