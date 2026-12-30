/* Mergulho: fundo do mar em pixel art, ficha da personagem e contagem do contato. Usa window.Sabrina (jogo.js). */
(function(){
  var calmo=matchMedia("(prefers-reduced-motion:reduce)").matches,$=function(id){return document.getElementById(id)};
  var BAYER=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5].map(function(b){return (b+.5)/16}),ESCURO="#1b1f4e";
  function folha(w,h){var k=document.createElement("canvas");k.width=w;k.height=h;return k}
  function acaso(n){var s=Math.sin(n*97.3+23.1)*31571.913;return s-Math.floor(s)}
  function rgb(h){return [parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)]}
  function ponto(x,X,Y,cor,w,h){x.fillStyle=cor;x.fillRect(Math.round(X),Math.round(Y),w||1,h||1)}
  function contorna(k,cor){
    var w=k.width,h=k.height,x=k.getContext("2d"),d=x.getImageData(0,0,w,h).data,A=function(X,Y){return X>=0&&Y>=0&&X<w&&Y<h&&d[(Y*w+X)*4+3]>0};
    x.fillStyle=cor;for(var Y=0;Y<h;Y++)for(var X=0;X<w;X++)if(!A(X,Y)&&(A(X-1,Y)||A(X+1,Y)||A(X,Y-1)||A(X,Y+1)))x.fillRect(X,Y,1,1);return k}

  /* ---------- bichos e coisas ---------- */
  function peixe(a,b,c1,c2,listra){return [0,1].map(function(q){
    var k=folha(a*2+12,b*2+7),x=k.getContext("2d"),X=a+8,Y=b+3;
    for(var i=0;i<6;i++){var m=Math.max(1,i*(q?.55:.95)*b/5);for(var j=-Math.round(m);j<=Math.round(m);j++)ponto(x,X-a-i+1,Y+j,c2)}
    for(j=-b;j<=b;j++)for(i=-a;i<=a;i++)if(i*i/(a*a)+j*j/(b*b)<=1.02)ponto(x,X+i,Y+j,listra&&((i+a)%7<2)&&i<a*.4?listra:j>b*.35?c2:c1);
    ponto(x,X-1,Y-b-1,c2,Math.max(2,Math.round(a*.6)),1);ponto(x,X+Math.round(a*.5),Y-1,"#fff",2,2);ponto(x,X+Math.round(a*.5)+1,Y-1,ESCURO,1,2);
    return contorna(k,ESCURO)})}
  var PEIXES=[peixe(8,5,"#ffb347","#e8743c","#fff3df"),peixe(5,3,"#ff8fa8","#d9517a"),peixe(6,4,"#f7e07a","#d9a43c","#7a5cc0"),peixe(4,2,"#bfe3ff","#86b4ee")];
  var AGUAVIVA=[0,1,2,3].map(function(q){var k=folha(23,34),x=k.getContext("2d");
    for(var j=-9;j<=0;j++)for(var i=-9;i<=9;i++)if(i*i/81+j*j/81<=1)ponto(x,11+i,11+j,(i+20)%6<2?"#f7b8ea":j<-5?"#ffd9f4":"#d98fdc");
    ponto(x,2,12,"#b56cc4",19,1);
    for(var p=0;p<4;p++)for(j=0;j<17-p%2*4;j++)ponto(x,4+p*5+Math.sin(j*.5+q*Math.PI/2+p)*1.6,13+j,p%2?"#f7b8ea":"#c77fd4");return k});
  function bau(){var k=folha(40,34),x=k.getContext("2d");
    for(var i=0;i<30;i++){var h=Math.round(9*Math.sin((i+1)/31*Math.PI)*.5+5);ponto(x,5+i,14-h,i%10<2?"#ffc94a":"#a8562f",1,h)}
    for(i=0;i<26;i++){h=2+Math.round(acaso(i+3)*3);ponto(x,7+i,18-h,["#ffd94a","#fff0a0","#ffb02e"][i%3],1,h)}
    ponto(x,5,18,"#8a4226",30,13);ponto(x,5,18,"#c06a3a",30,2);[5,33].forEach(function(X){ponto(x,X,18,"#ffc94a",2,13)});ponto(x,17,19,"#ffd94a",6,6);ponto(x,19,21,ESCURO,2,3);
    return contorna(k,ESCURO)}
  function coral(c1,c2,s){var k=folha(30,30),x=k.getContext("2d");
    (function galho(X,Y,a,n,g){for(var i=0;i<n;i++){ponto(x,X-g/2,Y,i%3?c1:c2,g,2);X+=Math.sin(a);Y-=Math.cos(a)}if(g>1.4){galho(X,Y,a-.55-acaso(s+n)*.2,n*.72,g*.72);galho(X,Y,a+.5+acaso(s+n+2)*.2,n*.72,g*.72)}})(15,28,0,8,4);
    return contorna(k,ESCURO)}
  var BAU=bau(),CORAIS=[coral("#ff8fa8","#ffc2d0",1),coral("#ff9a5c","#ffcf9a",7),coral("#a88cf0","#d6c8ff",13)];

  /* ---------- água ---------- */
  var sec=$("mar"),cv=$("agua"),c=cv.getContext("2d"),lw=0,lh=0,px=3,fundo,bolhas=[],rodando=false,ultimo=0;
  var TONS=[[0,"#8aa0e6"],[.06,"#8098e2"],[.28,"#6178cc"],[.55,"#4654a8"],[.8,"#303a80"],[1,"#232a62"]].map(function(a){return [a[0],rgb(a[1])]});
  function relevo(X){return Math.round(24+Math.sin(X*.021+1)*6+Math.sin(X*.057)*3)}
  function mede(){
    var W=sec.clientWidth,H=sec.clientHeight;if(!W||!H)return;
    px=Math.max(2,Math.round(innerHeight/270));lw=Math.ceil(W/px);lh=Math.ceil(H/px);
    cv.width=lw;cv.height=lh;cv.style.width=lw*px+"px";cv.style.height=lh*px+"px";fundo=folha(lw,lh);
    var x=fundo.getContext("2d"),img=x.createImageData(lw,lh),o=0,raio=Math.min(lh*.5,230);
    for(var Y=0;Y<lh;Y++){var t=Y/lh,i=0;while(i<TONS.length-2&&t>TONS[i+1][0])i++;var f=(t-TONS[i][0])/(TONS[i+1][0]-TONS[i][0]);
      for(var X=0;X<lw;X++,o+=4){
        var b=BAYER[(Y&3)*4+(X&3)],s=f>b?TONS[i+1][1]:TONS[i][1];
        if(Y>4&&Y<raio){var u=X+Y*.55,l=Math.sin(u*.035)+Math.sin(u*.083+2)*.6;if(l>.75&&(1-Y/raio)*.42>b)s=[190,206,250]}
        img.data[o]=s[0];img.data[o+1]=s[1];img.data[o+2]=s[2];img.data[o+3]=255}}
    x.putImageData(img,0,0);
    for(X=0;X<lw;X++){var h=relevo(X);for(Y=0;Y<h;Y++){b=BAYER[((lh-h+Y)&3)*4+(X&3)];ponto(x,X,lh-h+Y,Y<1?"#b9a3dc":Y/h*1.1<b?"#8f7cc0":Y/h*.6<b?"#75649f":"#5d4f88")}}
    function no(k,X){X=Math.round(X);x.drawImage(k,X-(k.width>>1),lh-relevo(X)-k.height+4)}
    no(CORAIS[0],lw*.08);no(CORAIS[2],lw*(lw<200?.24:.13));no(CORAIS[1],lw*.93);
    if(lw>200){no(CORAIS[2],lw*.62);no(CORAIS[0],lw*.88)}
    no(BAU,lw*(lw<200?.68:.77));
    bolhas=[];for(i=0;i<Math.round(lw*lh/4200);i++)bolhas.push({x:acaso(i)*lw,y:acaso(i+.5)*lh,v:7+acaso(i+.2)*13,r:acaso(i+.8)>.72?2:acaso(i+.8)>.35?1:0,f:acaso(i+.6)*6});
    inteiro=true;pinta(performance.now()/1000);
  }
  var inteiro=false,dlg=$("player");
  document.addEventListener("mudahora",function(){inteiro=true;pinta(performance.now()/1000)});
  var CARDUME=[[0,.17,9,1],[1,.3,-13,1],[1,.315,-13,1],[1,.29,-13,1],[2,.46,8,1],[3,.56,-16,1],[3,.57,-16,1],[3,.55,-16,1],[3,.565,-16,1],[0,.68,-7,1],[2,.76,10,1],[1,.84,12,1]];
  function pinta(t){
    if(!lw)return;var alto=-sec.getBoundingClientRect().top/px,de=Math.max(0,Math.floor(alto)-70),ate=Math.min(lh,Math.ceil(alto+innerHeight/px)+70);if(inteiro){de=0;ate=lh;inteiro=false}if(ate<=de)return;
    c.save();c.beginPath();c.rect(0,de,lw,ate-de);c.clip();c.drawImage(fundo,0,de,lw,ate-de,0,de,lw,ate-de);
    /* algas */
    if(ate>lh-80)for(var a=0;a<lw/26;a++){var X=Math.round(acaso(a+40)*lw),n=16+Math.round(acaso(a+50)*24),y=lh-relevo(X)+3;
      if(Math.abs(X-lw*(lw<200?.68:.77))<24)continue;
      for(var j=0;j<n;j++){var dx=Math.sin(j*.22+t*1.1+a)*j*.13;ponto(c,X+dx,y-j,j%5<2?"#4fae7a":"#2f7f68",j>n-4?1:2,1);if(j%6===3)ponto(c,X+dx+(j%12<6?2:-2),y-j,"#6fce8c",2,1)}}
    [[.12,.4,0],[.9,.6,2],[.07,.8,4]].forEach(function(g){var p=Math.sin(t*.5+g[2]);c.drawImage(AGUAVIVA[Math.floor(t*4+g[2])%4],Math.round(lw*g[0]+Math.sin(t*.23+g[2])*14-11),Math.round(lh*g[1]+p*14))});
    CARDUME.forEach(function(f,i){
      var k=PEIXES[f[0]][Math.floor(t*6+i)%2],v=lw+80,p=((acaso(i+70)*v*.35+Math.floor(i/4)*90+i*17+t*f[2])%v+v)%v-40,y=Math.round(lh*f[1]+Math.sin(t*1.1+i)*3);
      if(f[2]<0){c.save();c.translate(Math.round(p)+k.width,y);c.scale(-1,1);c.drawImage(k,0,0);c.restore()}else c.drawImage(k,Math.round(p),y)});
    bolhas.forEach(function(b){var y=((b.y-t*b.v)%lh+lh)%lh,x=b.x+Math.sin(t*1.4+b.f)*2;if(y<6||y<de-4||y>ate+4)return;
      if(b.r<1)ponto(c,x,y,"#cfdcff");else{var r=b.r+1;ponto(c,x-r+1,y-r,"#cfdcff",r*2-1,1);ponto(c,x-r+1,y+r,"#a9bcf4",r*2-1,1);ponto(c,x-r,y-r+1,"#cfdcff",1,r*2-1);ponto(c,x+r,y-r+1,"#a9bcf4",1,r*2-1);ponto(c,x-r+1,y-r+1,"#fff")}});
    /* brilho do baú */
    var bx=lw*(lw<200?.68:.77),by=lh-relevo(Math.round(bx))-26;
    for(var i=0;i<3;i++){var z=(t*.7+i/3)%1,e=Math.sin(z*Math.PI)>.6?2:1;var X2=bx-12+i*12,Y2=by-z*10;ponto(c,X2-e,Y2,"#fff0a0",e*2+1,1);ponto(c,X2,Y2-e,"#fff0a0",1,e*2+1)}
    var tom=document.body.classList.contains("hora-noite")?"#5560a6":document.body.classList.contains("hora-tarde")?"#ffc9b4":"";
    if(tom){c.globalCompositeOperation="multiply";c.fillStyle=tom;c.fillRect(0,de,lw,ate-de)}
    c.restore();
  }
  function passo(agora){if(!rodando)return;if(agora-ultimo>80&&!dlg.open){ultimo=agora;pinta(agora/1000);if(rt.getBoundingClientRect().bottom>0&&rt.getBoundingClientRect().top<innerHeight)retrato(agora/1000)}requestAnimationFrame(passo)}

  /* ---------- retrato da ficha: desenhado em retrato.js ---------- */
  var rt=$("retrato"),rx=rt.getContext("2d");rt.width=Retrato.w;rt.height=Retrato.h;
  function retrato(t){Retrato.pinta(rx,t,calmo)}
  /* ---------- poderes ---------- */
  var PODERES=[ // habilidade, texto, vídeos que mostram isso (os estilos de vídeo ficam na linha Missões da ficha)
    ["Edição de vídeo","Acho o gancho, corto o que sobra e deixo só o que faz a pessoa ficar até o fim.",["golpes-digitais","raiva-de-ter-problemas","jogo-emocional","familia-silva","spassus-dia-dos-namorados","baru-menu-novo"]],
    ["Motion graphics","Transformo número, dado e ideia difícil em animação que se entende de primeira.",["dividas","patrimonio-do-falecido","divorcio-lento","wolf-control-v3","criativos-150"]],
    ["Motion design","Colagem, ilustração e textura: cada vídeo ganha uma cara só dele.",["viuva","estar-presente","patrimonio-do-falecido"]],
    ["Tipografia animada","Faço a palavra entrar na hora certa e ficar na cabeça.",["estar-presente","divorcio-lento","dividas"]],
    ["Animação 3D","Coloco produto e cenário em três dimensões pra dar aquele peso na cena.",["wolf-control-v3","divorcio-lento"]],
    ["Sound design","Trilha, efeito e silêncio no lugar certo. Assista com som.",["wolf-control-v3","spassus-dia-dos-namorados","zenaide"]]
  ];
  var lista=$("poderes"),fitas=$("fitas"),bp=PODERES.map(function(p,i){var b=document.createElement("button");b.type="button";b.textContent=p[0];b.onclick=function(){poder(i,true)};lista.appendChild(b);return b});
  function poder(i,rola){
    $("fala").textContent=PODERES[i][1];bp.forEach(function(b,k){b.setAttribute("aria-pressed",k===i)});fitas.textContent="";
    PODERES[i][2].forEach(function(arq){
      var v=Videos.acha(arq),li=document.createElement("li"),b=document.createElement("button"),im=document.createElement("img"),s=document.createElement("span");
      b.type="button";b.setAttribute("aria-label","Ver o vídeo "+v.titulo);im.src=v.capa;im.alt="";im.loading="lazy";s.textContent=v.titulo;
      b.appendChild(im);b.appendChild(s);b.onclick=function(){Videos.ver(arq)};li.appendChild(b);fitas.appendChild(li)});
    /* no celular os vídeos ficam embaixo da lista: leva a tela até eles */
    if(rola&&fitas.getBoundingClientRect().bottom>innerHeight)document.querySelector(".balao").scrollIntoView({block:"center",behavior:calmo?"auto":"smooth"});
  }
  poder(0);
  /* ---------- continue? ---------- */
  var num=$("conta"),resta=10,relogio=0;
  function tique(){resta--;num.textContent=resta;num.classList.remove("bate");void num.offsetWidth;num.classList.add("bate");if(resta<=0){clearInterval(relogio);relogio=0;$("recado").textContent="Acabou o tempo? Que nada. A próxima ficha é por minha conta."}}
  if(!calmo)new IntersectionObserver(function(e){var s=e[e.length-1].isIntersecting;if(s&&!relogio&&resta>0)relogio=setInterval(tique,1000);else if(!s&&relogio){clearInterval(relogio);relogio=0}},{threshold:.6}).observe(num);

  (window.requestIdleCallback||setTimeout)(function(){mede();setTimeout(function(){retrato(0)},60)},window.requestIdleCallback?{timeout:2000}:400);   // depois da abertura e da areia
  var w0=sec.clientWidth,h0=sec.clientHeight;
  new ResizeObserver(function(){if(sec.clientWidth!==w0||sec.clientHeight!==h0){w0=sec.clientWidth;h0=sec.clientHeight;mede()}}).observe(sec);
  if(!calmo)new IntersectionObserver(function(e){var s=e[e.length-1].isIntersecting;if(s&&!rodando){rodando=true;requestAnimationFrame(passo)}else if(!s)rodando=false}).observe(sec);
})();
