(function () {
  var V = [
    ["dividas","Debts","Ribeiros Advogados · motion + talking head","motion",78,1,"dividas"],
    ["patrimonio-do-falecido","Estate of the deceased","Pure motion graphics","motion",32,1,"patrimonio-do-falecido"],
    ["criativos-150","Ads for R$150","Ichigo Studio · motion and UI ad","motion",40,1,"criativos-150"],
    ["wolf-control-v3","Wolf Control","3D product ad","motion",22,1,"wolf-control-v3"],
    ["divorcio-lento","Slow divorce","Ribeiros Advogados · typography and 3D","motion",33,0,"divorcio-lento"],
    ["coopermin-institucional","Coopermin","Corporate documentary","doc",198,0,"coopermin-institucional"],
    ["estar-presente","Being present","Isabela · typography and illustrations","motion",71,0,"estar-presente"],
    ["familia-silva","Silva Family","Coopermin · mini-doc","doc",171,0,"familia-silva"],
    ["polparia","Fruit pulp factory","Coopermin · mini-doc","doc",115,0,"polparia"],
    ["zenaide","Zenaide","Coopermin · mini-doc","doc",147,0,"zenaide"],
    ["viuva","Widow","Ribeiros Advogados · collage motion","motion",60,0,"viuva"],
    ["spassus-dia-dos-namorados","Valentine's Day","Spassus · campaign film","camp",62,0,"spassus-dia-dos-namorados"],
    ["baru-menu-novo","New menu","Baru · food video","camp",82,0,"baru-menu-novo"],
    ["golpes-digitais","Digital scams","Ribeiros Advogados","th",70,0,"golpes-digitais"],
    ["raiva-de-ter-problemas","Anger at having problems","Tesselar · staged B-roll","th",25,0,"raiva-de-ter-problemas"],
    ["jogo-emocional","Emotional game","Tesselar · staged B-roll","th",58,0,"jogo-emocional"],
    ["imposto-zero","Zero tax","M.A. · tax content","th",52,0,"imposto-zero"],
    ["cobrado-novamente","Charged again","Ribeiros Advogados","th",65,0,"cobrado-novamente"]
  ].map(function(a){return {id:a[6],title:a[1],desc:a[2],cat:a[3],dur:a[4],feat:!!a[5],video:"videos/"+a[0]+".mp4",cover:"covers/"+a[0]+".jpg"};});
  var HERO=["dividas","wolf-control-v3","criativos-150"];
  var CLIENTS=["Ribeiros Advogados","Coopermin","Spassus","Baru","Tesselar","Nexus Studio"];

  function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
  function mmss(s){return Math.floor(s/60)+":"+String(s%60).padStart(2,"0")}
  function byId(id){return V.filter(function(v){return v.id===id})[0]}

  var one=CLIENTS.map(function(n){return "<span>"+esc(n)+"</span><span>✦</span>"}).join("");
  document.getElementById("marquee").innerHTML=one+one;
  document.getElementById("year").textContent=new Date().getFullYear();

  var ph=document.getElementById("phones");if(ph)ph.innerHTML=HERO.map(function(id){var v=byId(id);
    return '<div class="phone" data-id="'+id+'"><video muted loop playsinline autoplay preload="metadata" poster="'+esc(v.cover)+'" src="'+esc(v.video)+'"></video><span class="tag">'+esc(v.title)+'</span></div>';}).join("");
  document.querySelectorAll(".phone").forEach(function(p){p.onclick=function(){open(byId(p.dataset.id))}});

  var g=document.getElementById("grid");
  g.innerHTML=V.map(function(v){
    return '<button class="card" data-id="'+v.id+'" data-c="'+v.cat+'">'+(v.feat?'<span class="badge">Featured</span>':'')+
      '<img loading="lazy" src="'+esc(v.cover)+'" alt="'+esc(v.title)+'"><span class="dur">'+mmss(v.dur)+'</span>'+
      '<span class="play"></span><span class="info"><h3>'+esc(v.title)+'</h3><p>'+esc(v.desc)+'</p></span></button>';}).join("");
  g.querySelectorAll(".card").forEach(function(c){
    var v=byId(c.dataset.id);c.onclick=function(){open(v)};
    if(matchMedia("(hover:hover)").matches){var el;
      c.onmouseenter=function(){if(!el){el=document.createElement("video");el.muted=true;el.loop=true;el.playsInline=true;el.preload="none";el.src=v.video;c.insertBefore(el,c.querySelector(".dur"));}
        el.play().then(function(){c.classList.add("playing")},function(){});};
      c.onmouseleave=function(){if(el){el.pause();c.classList.remove("playing")}};}
  });
  document.querySelectorAll("#filters button").forEach(function(b){b.onclick=function(){
    document.querySelectorAll("#filters button").forEach(function(x){x.classList.toggle("on",x===b)});
    g.querySelectorAll(".card").forEach(function(c){c.classList.toggle("hide",b.dataset.f!=="all"&&c.dataset.c!==b.dataset.f)});};});

  var modal=document.getElementById("modal"),player=document.getElementById("player");
  var curI=-1;
  function visible(){return V.filter(function(v){var c=g.querySelector('[data-id="'+v.id+'"]');return c&&!c.classList.contains("hide")})}
  function step(d){var L=visible();if(!L.length)return;var i=L.indexOf(V[curI]);open(L[(i+d+L.length)%L.length]);}
  document.getElementById("prevV").onclick=function(){step(-1)};
  document.getElementById("nextV").onclick=function(){step(1)};
  function open(v){if(!v)return;curI=V.indexOf(v);
    document.getElementById("mt").textContent=v.title;document.getElementById("mp").textContent=v.desc;
    player.innerHTML='<video class="v916" controls autoplay playsinline poster="'+esc(v.cover)+'" src="'+esc(v.video)+'"></video>';
    modal.classList.add("on");document.body.style.overflow="hidden";}
  function close(){var el=player.querySelector("video");if(el)el.pause();player.innerHTML="";modal.classList.remove("on");document.body.style.overflow="";}
  document.getElementById("modalX").onclick=close;
  document.getElementById("modalCta").onclick=close;
  modal.addEventListener("click",function(e){if(e.target===modal)close()});
  document.addEventListener("keydown",function(e){if(!modal.classList.contains("on"))return;if(e.key==="Escape")close();if(e.key==="ArrowRight")step(1);if(e.key==="ArrowLeft")step(-1);});
  g.querySelectorAll(".card").forEach(function(c){c.classList.add("reveal")});
  if("IntersectionObserver" in window){
    var io=new IntersectionObserver(function(es){es.forEach(function(x){if(x.isIntersecting){x.target.classList.add("in");io.unobserve(x.target);}})},{threshold:.12});
    document.querySelectorAll(".reveal").forEach(function(el,i){el.style.transitionDelay=(i%4)*80+"ms";io.observe(el)});
  } else document.querySelectorAll(".reveal").forEach(function(el){el.classList.add("in")});
})();
