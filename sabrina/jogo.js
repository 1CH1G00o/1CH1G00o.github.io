/* Abertura: nome em pixel art, timeline na areia e a personagem pulando os cortes. Usa cenario.js. */
(function(){
  var calmo=matchMedia("(prefers-reduced-motion:reduce)").matches;
  var TINTA="#16233f",BAYER=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
  function folha(w,h){var k=document.createElement("canvas");k.width=w;k.height=h;return k}
  function acaso(n){var s=Math.sin(n*91.7+47.3)*24634.6345;return s-Math.floor(s)}
  function dither(x,y){return (BAYER[(y&3)*4+(x&3)]+.5)/16}

  /* ---------- nome: cursiva roxa lisa, com uma estrela vazada na ponta de cada letra ----------
     Base das letras: Merienda (licença livre OFL), engrossada e inclinada. As estrelas são desenhadas aqui. */
  var FONTE='900 100px "Merienda"',ROXO="#4a1f9e",PAPEL="#fff6e6",INCLINA=.3,FONTE2='700 100px "Fredoka"',SOBRENOME="Rodriguez";
  /* letra, espaço depois dela e a estrela: x na largura da letra, y em alturas de fonte acima da linha, tamanho, giro */
  var NOME=[["S",.1,.93,.7,.15,.1],["a",.13,.98,.46,.145,-.2],["b",.12,.3,.86,.16,.15],["r",.15,1.0,.43,.145,.3],["\u0131",.12,.55,.78,.165,-.08],["n",.15,1.02,.04,.145,.2],["a",0,1.08,.05,.155,-.12]];
  function estrela(x,X,Y,r,giro){x.beginPath();for(var i=0;i<10;i++){var a=giro-Math.PI/2+i*Math.PI/5,R=i%2?r*.5:r;x[i?"lineTo":"moveTo"](X+Math.cos(a)*R,Y+Math.sin(a)*R)}x.closePath()}
  var h1=document.getElementById("nome");
  var letras=document.getElementById("letras");
  function nome(W,H,veio){
    if(letras.media!=="all")return;   // as fontes ainda estão chegando: o evento "letras" chama de novo
    if(!document.fonts.check(FONTE,"Sabrina")||!document.fonts.check(FONTE2,SOBRENOME)){if(!veio)buscaFontes();return}
    letreiro(h1,W*(W<700?.96:.66),H*(W<700?.26:.36));h1.style.setProperty("--p","3px");
    var f=document.getElementById("nome-ficha");if(f)letreiro(f,Math.min(470,f.clientWidth),215);
  }
  /* escreve "Sabrina" e, menor e à direita, "Rodriguez" dentro de um elemento, no maior tamanho que couber */
  function letreiro(alvo,maxL,maxA){
    var r=Math.min(3,window.devicePixelRatio||1),F=200,k=alvo.firstChild||alvo.appendChild(document.createElement("canvas")),x=k.getContext("2d");
    k.setAttribute("aria-hidden","true");k.style.imageRendering="auto";
    x.font=FONTE.replace("100px",F+"px");
    var caneta=0,ls=NOME.map(function(n,i){var w=x.measureText(n[0]).width,l={c:n[0],x:caneta,y:-i*F*.035,w:w};
      l.sx=l.x+w*n[2]+n[3]*F*INCLINA;l.sy=l.y-n[3]*F;l.r=n[4]*F*1.3;l.g=n[5];caneta+=w+(n[1]+.035)*F;return l});
    var esq=F*.3,cima=F*1.42,larg=caneta+F*.82,alt=F*1.96,e=Math.min(maxL/larg,maxA/alt);
    k.width=Math.round(larg*e*r);k.height=Math.round(alt*e*r);k.style.width=larg*e+"px";k.style.height=alt*e+"px";
    x.setTransform(e*r,0,0,e*r,esq*e*r,cima*e*r);x.font=FONTE.replace("100px",F+"px");x.lineJoin=x.lineCap="round";
    /* sobrenome: outra letra, mesma cor, acompanhando a subida do nome */
    function sobrenome(cor,grosso,dx,dy){
      var T=F*.37,ar=T*.05,l=0,i;x.save();x.font=FONTE2.replace("100px",T+"px");x.strokeStyle=x.fillStyle=cor;x.lineWidth=grosso*F;
      for(i=0;i<SOBRENOME.length;i++)l+=x.measureText(SOBRENOME[i]).width+ar;
      x.translate(caneta+F*.12+(dx||0),F*.29+(dy||0));x.rotate(-.045);x.translate(-l,0);
      for(var q=0;q<2;q++){var X=0;for(i=0;i<SOBRENOME.length;i++){if(q)x.fillText(SOBRENOME[i],X,0);else if(grosso)x.strokeText(SOBRENOME[i],X,0);X+=x.measureText(SOBRENOME[i]).width+ar}}
      x.restore()}
    function letras(cor,grosso,dx,dy){x.strokeStyle=x.fillStyle=cor;x.lineWidth=grosso*F;ls.forEach(function(l){x.save();x.translate(l.x+(dx||0),l.y+(dy||0));x.transform(1,0,-INCLINA,1,0,0);x.strokeText(l.c,0,0);x.fillText(l.c,0,0);x.restore()})}
    function estrelas(cor,grosso,miolo,dx,dy){x.strokeStyle=cor;x.lineWidth=grosso*F;ls.forEach(function(l){estrela(x,l.sx+(dx||0),l.sy+(dy||0),l.r,l.g);if(miolo){x.fillStyle=miolo;x.fill()}x.stroke()})}
    letras(ROXO,.25,F*.025,F*.04);sobrenome(ROXO,.2,F*.025,F*.04);estrelas(ROXO,.24,ROXO,F*.025,F*.04); // sombra do adesivo
    letras(PAPEL,.22);sobrenome(PAPEL,.17);estrelas(PAPEL,.21,PAPEL);                          // borda clara, para ler em qualquer céu
    letras(ROXO,.06);estrelas(ROXO,.06,PAPEL);sobrenome(ROXO,0);
  }
  /* o navegador pode largar as fontes ao mudar de tela: aí o nome pede de novo e se redesenha */
  document.addEventListener("letras",buscaFontes);
  function buscaFontes(){Promise.all([document.fonts.load(FONTE,"Sabrina"),document.fonts.load(FONTE2,SOBRENOME)]).then(function(){if(palco.clientWidth)nome(palco.clientWidth,palco.clientHeight,true)},function(){})}

  /* ---------- timeline: cada clipe é um bloco no chão da praia ---------- */
  var CLIPES=[ // base, escuro, claro, contorno
    ["#f9c3a0","#e09a88","#ffe4c8","#a8637c"],["#f2a5b5","#cd7a98","#ffd0d6","#8f4f80"],["#b9a8e6","#9080c8","#dbcffa","#62509a"],
    ["#f1cf92","#cfa36c","#ffecc0","#a07058"],["#a9bcec","#7f95d2","#d3deff","#566bb0"]];
  function clipe(w,h,s){
    var k=folha(w,h),x=k.getContext("2d"),c=CLIPES[s%CLIPES.length];
    for(var Y=0;Y<h;Y++)for(var X=0;X<w;X++){
      var canto=Math.min(X,w-1-X)+Y;if(canto<2)continue;
      var cor=Y===0||canto===2&&Y<3||X===0||X===w-1?c[3]:Y===1?"#fff6e6":Y===2?c[2]:Y/h*.9<dither(X,Y)*.55?c[2]:c[0];
      x.fillStyle=cor;x.fillRect(X,Y,1,1)}
    /* onda de som */
    var meio=Math.round(h*.4)+2;x.fillStyle=c[1];
    for(X=4;X<w-4;X+=3){var a=1+Math.round(Math.abs(Math.sin(X*.19+s*2)*Math.cos(X*.067+s))*h*.24);x.fillRect(X,meio-a,2,a*2)}
    return k;
  }

  /* ---------- personagem: a Sabrina (cabelo escuro solto, fone bege, regata preta, tatuagem no ombro) ---------- */
  var MW=40,MH=40,PE=38;
  function menina(fase,voa){
    var k=folha(MW,MH),x=k.getContext("2d"),pele="#f2bd98",sombra="#d3906f",top="#2b2536",topE="#1a1622",calca="#5b7fc4",calcaE="#3f5c9c",tenis="#fff3e0",cab="#38221f",cabE="#231518",luz="#6f4635",fone="#ecdcc8",foneE="#c2a88e",verm="#e0314a",tinta="#5c6470";
    function p(X,Y,w,h,c){x.fillStyle=c;x.fillRect(Math.round(X),Math.round(Y),w,h)}
    function bola(X,Y,a,b,c){for(var j=-b;j<=b;j++)for(var i=-a;i<=a;i++)if(i*i/(a*a+.6)+j*j/(b*b+.6)<=1)p(X+i,Y+j,1,1,c)}
    function membro(X,Y,a1,n1,a2,n2,g,c){for(var i=0;i<=n1;i++)p(X+Math.sin(a1)*i-g/2,Y+Math.cos(a1)*i-g/2,g,g,c);
      X+=Math.sin(a1)*n1;Y+=Math.cos(a1)*n1;for(i=0;i<=n2;i++)p(X+Math.sin(a2)*i-g/2,Y+Math.cos(a2)*i-g/2,g,g,c);return [X+Math.sin(a2)*n2,Y+Math.cos(a2)*n2]}
    var f=fase*Math.PI*2,b=voa?0:Math.round(Math.abs(Math.cos(f))*1.4)-1,qx=19,qy=27-b,cx=20,cy=10-b,i;
    function perna(g,c){var a=voa?(g?-.75:1.05):Math.sin(f+g)*.85,d=voa?(g?-1.35:.1):a-Math.max(0,Math.cos(f+g))*1.35;
      var q=membro(qx,qy,a,4,d,4,3,c),X=Math.round(q[0]),Y=Math.min(PE-3,Math.round(q[1]));p(X-2,Y,5,2,tenis);p(X-2,Y+2,5,1,verm)}
    function braco(g,c){var a=voa?(g?-2.2:2.3):Math.sin(f+g)*.95,sx=qx-(g?0:1),sy=qy-8;membro(sx,sy,a,3,voa?a:a+.95,3,3,c);
      if(g){p(sx-1,sy-1,1,1,tinta);p(sx+1,sy-1,1,1,tinta);p(sx,sy,1,1,tinta);p(sx+Math.sin(a)*2-1,sy+Math.cos(a)*2,1,1,tinta);p(sx+Math.sin(a)*2+1,sy+Math.cos(a)*2,1,1,tinta)}}
    braco(0,sombra);perna(Math.PI,calcaE);
    /* cabelo solto, voando para trás */
    for(i=0;i<15;i++){var o=Math.sin(f+i*.4)*(i*.1),hx=voa?cx-8-i*.6:cx-8-i*.3+o,hy=voa?cy-3+i*.75+o:cy-1+i;p(hx,hy,Math.max(3,9-Math.floor(i/3)),voa?3:1,i>10?cabE:cab);if(i>2&&i<11)p(hx+2,hy,1,1,luz)}
    perna(0,calca);
    /* camisa vermelha amarrada na cintura */
    var v=Math.round(Math.sin(f*2));p(qx-7,qy-1+(voa?-1:v),3,3,"#b01f38");p(qx-8,qy+1+(voa?-2:v),2,3,"#b01f38");
    p(qx-4,qy-10,8,3,pele);p(qx-4,qy-7,8,6,top);p(qx-4,qy-7,2,6,topE);p(qx-2,qy-10,1,3,top);p(qx-1,qy-9,2,1,top);p(qx+1,qy-8,2,1,top);
    p(qx+2,qy-9,2,3,"#4b4459");p(qx+1,qy-7,2,3,"#4b4459");p(qx+2,qy-6,1,1,"#d9d5e6");p(qx+2,qy-10,1,1,"#f2c14e");
    p(qx-4,qy-2,8,2,verm);
    /* rosto */
    bola(cx,cy,8,7,cab);bola(cx+2,cy+2,6,5,pele);p(cx,cy+7,4,1,sombra);
    p(cx-5,cy-5,11,3,cab);p(cx+6,cy-4,2,3,cab);p(cx+7,cy-2,1,3,cab);p(cx-6,cy-3,5,11,cab);p(cx-7,cy+6,4,4,cab);p(cx-2,cy-6,6,1,luz);p(cx+4,cy-4,2,1,luz);
    p(cx+1,cy-1,3,1,cabE);p(cx+5,cy-1,2,1,cabE);
    p(cx+2,cy+1,2,3,"#2b1712");p(cx+6,cy+1,2,3,"#2b1712");p(cx+1,cy+1,1,1,"#2b1712");p(cx+2,cy+1,1,1,"#ffffff");p(cx+6,cy+1,1,1,"#ffffff");
    p(cx+1,cy+4,1,1,"#ee9a84");p(cx+4,cy+5,2,voa?2:1,"#b5434f");
    /* fone bege por cima do cabelo */
    for(i=0;i<14;i++){var ang=Math.PI*(.95-i*.036);p(cx-.5+Math.cos(ang)*7,cy+1-Math.sin(ang)*8,i<7?2:1,1,fone)}
    p(cx-6,cy-1,4,7,fone);p(cx-7,cy,1,5,foneE);p(cx-3,cy,1,5,foneE);p(cx-5,cy+5,2,1,foneE);
    braco(Math.PI,pele);
    var im=x.getImageData(0,0,MW,MH),A=function(X,Y){return X>=0&&Y>=0&&X<MW&&Y<MH&&im.data[(Y*MW+X)*4+3]>0};
    x.fillStyle="#1d1226";for(var Y=0;Y<MH;Y++)for(var X=0;X<MW;X++)if(!A(X,Y)&&(A(X-1,Y)||A(X+1,Y)||A(X,Y-1)||A(X,Y+1)))x.fillRect(X,Y,1,1);
    return k;
  }
  var CORRE=[0,1,2,3,4,5,6,7].map(function(i){return menina(i/8,false)}),VOA=[menina(0,true),menina(.35,true)];
  window.Sabrina={corre:CORRE,voa:VOA};

  /* ---------- corrida ---------- */
  var palco=document.getElementById("abertura"),dlg=document.getElementById("player"),cv=document.getElementById("jogo"),cx=cv.getContext("2d"),tam,modelos=[],faixa=[],prox=0,n=0,x=0,y=0,i0=0,salto=null,querPular=false,po=[],rodando=false,ultimo=0,relogio=0;
  var ALT=[.075,.075,.11,.09,.09,.125,.1];
  function completa(){
    while(prox<x+tam.w*1.2+160){var m=modelos[n%modelos.length];faixa.push({x:prox,w:m.w,k:m.k,e:m.e,topo:Math.round(tam.h*ALT[n%ALT.length])});prox+=m.w+1;n++}
    while(faixa.length>2&&i0>0&&faixa[0].x+faixa[0].w<x-tam.w*.6){faixa.shift();i0--;if(salto)salto.alvo--}
  }
  function mede(){
    var W=palco.clientWidth,H=palco.clientHeight;if(!W||!H)return;
    tam=Cenario.mede(W,H);cv.width=tam.w;cv.height=tam.h;cv.style.width=tam.w*tam.px+"px";cv.style.height=tam.h*tam.px+"px";nome(W,H);
    modelos=[96,68,110,76,104,62,88,120,72,98].map(function(w,i){w=Math.round(w*(tam.w<200?.75:1));var k=clipe(w,Math.round(tam.h*.14),i);return {w:w,k:k,e:Cenario.anoitece(k)}});
    faixa=[];n=0;prox=-Math.round(tam.w*.62);x=0;i0=0;salto=null;po=[];completa();
    while(faixa[i0].x+faixa[i0].w<24)i0++;
    x=Math.max(faixa[i0].x+4,0);y=faixa[i0].topo;completa();desenha();
  }
  function decola(alvo,xf,alto){var v=tam.w<200?56:74,D=xf-x;salto={x0:x,y0:y,D:D,y1:faixa[alvo].topo,h:alto,t:0,T:D/v,alvo:alvo}}
  function anda(dt){
    var v=tam.w<200?46:60;
    if(salto){
      salto.t+=dt/salto.T;var t=Math.min(1,salto.t);
      x=salto.x0+salto.D*t;y=salto.y0+(salto.y1-salto.y0)*t+4*salto.h*t*(1-t);
      if(t>=1){i0=salto.alvo;y=salto.y1;salto=null;for(var i=0;i<6;i++)po.push({x:x+(acaso(relogio+i)-.5)*10,y:y,vx:(acaso(relogio+i*3)-.5)*46,vy:12+acaso(relogio+i*5)*24,t:.4})}
    }else{
      x+=v*dt;var p=faixa[i0],prx=faixa[i0+1],borda=p.x+p.w;
      if(prx.topo===p.topo&&x>borda){i0++;p=prx;prx=faixa[i0+1];borda=p.x+p.w}
      if(prx.topo!==p.topo&&x>=borda-16)decola(i0+1,prx.x+16,tam.h*.05+Math.abs(prx.topo-y)*.5);
      else if(querPular){var pouso=x+v*.7;if(pouso<borda-18)decola(i0,pouso,tam.h*.1);else if(pouso<prx.x+16||pouso<prx.x+prx.w-18)decola(i0+1,Math.max(pouso,prx.x+16),tam.h*.1)}
      querPular=false;
    }
    po=po.filter(function(q){q.t-=dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.vy-=110*dt;return q.t>0});
  }
  function desenha(){
    var cam=x-tam.w*.5,c=Cenario.pinta(cam,relogio),mx=Math.round(tam.w*.5);
    var escuro=Cenario.noite();
    faixa.forEach(function(p){var X=Math.round(p.x-cam),Y=tam.h-p.topo;c.drawImage(p.k,X,Y);if(escuro){c.globalAlpha=escuro;c.drawImage(p.e,X,Y);c.globalAlpha=1}});
    /* agulha da timeline */
    var chao=0;faixa.forEach(function(p){if(x>=p.x&&x<=p.x+p.w)chao=p.topo});
    c.fillStyle="#e8405f";c.fillRect(mx,tam.h-chao,1,chao);c.fillRect(mx-2,tam.h-chao,5,2);c.fillRect(mx-1,tam.h-chao+2,3,1);
    var s=salto?VOA[salto.t<.5?0:1]:rodando?CORRE[Math.floor(relogio*12)%8]:CORRE[1];
    c.drawImage(s,mx-19,Math.round(tam.h-y)-PE);
    c.fillStyle="#fff1e0";po.forEach(function(q){c.fillRect(Math.round(q.x-cam),Math.round(tam.h-q.y)-1,q.t>.2?2:1,q.t>.2?2:1)});
    Cenario.mostra(cx);
  }
  function passo(t){if(!rodando)return;requestAnimationFrame(passo);if(t-ultimo<30)return;if(dlg.open){ultimo=t;return}var real=Math.max(0,(t-ultimo)/1000),dt=Math.min(real,.06);ultimo=t;relogio+=Math.min(real,1);completa();anda(dt);desenha()}
  if(calmo)relogio=63.9;

  /* ---------- hora: a praia segue o relógio de quem visita ---------- */
  var ORDEM=["nascer","dia","tarde","noite"],modoAgora="";
  function acerta(){
    var d=new Date(),m=Cenario.horaDoDia(d.getHours()+d.getMinutes()/60);
    if(m===modoAgora)return;modoAgora=m;ORDEM.forEach(function(o){document.body.classList.toggle("hora-"+o,o===m)});
    document.dispatchEvent(new Event("mudahora"));Cenario.modo(m);relogio=calmo?63.9:0;if(tam)desenha();
  }
  setInterval(acerta,15000);
  acerta();
  mede();
  var larg=palco.clientWidth,alt=palco.clientHeight;
  new ResizeObserver(function(){if(palco.clientWidth!==larg||palco.clientHeight!==alt){larg=palco.clientWidth;alt=palco.clientHeight;mede()}}).observe(palco);
  document.getElementById("abertura").addEventListener("pointerdown",function(e){if(!e.target.closest("a,button")&&!salto)querPular=true});
  if(!calmo)new IntersectionObserver(function(e){var s=e[e.length-1].isIntersecting;if(s&&!rodando){rodando=true;ultimo=performance.now();requestAnimationFrame(passo)}else if(!s)rodando=false}).observe(document.getElementById("abertura"));
})();
