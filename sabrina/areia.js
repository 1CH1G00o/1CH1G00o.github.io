/* Fundo da tela de vídeos: a mesma praia, vista de cima. Areia parada, mar e caranguejo animados. */
(function(){
  var calmo=matchMedia("(prefers-reduced-motion:reduce)").matches;
  var LINHA="#6b3f66",CREME="#fff3df",BAYER=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5].map(function(b){return (b+.5)/16});
  var sec=document.getElementById("fases"),cv=document.getElementById("areia"),c=cv.getContext("2d"),lw=0,lh=0,px=3,MAR=0,FAIXA=0,fundo,rodando=false,ultimo=0;
  function folha(w,h){var k=document.createElement("canvas");k.width=w;k.height=h;return k}
  function acaso(n){var s=Math.sin(n*113.5+71.9)*39471.317;return s-Math.floor(s)}
  function ponto(x,X,Y,cor,w,h){x.fillStyle=cor;x.fillRect(Math.round(X),Math.round(Y),w||1,h||1)}
  function contorna(k,cor){
    var w=k.width,h=k.height,x=k.getContext("2d"),d=x.getImageData(0,0,w,h).data,A=function(X,Y){return X>=0&&Y>=0&&X<w&&Y<h&&d[(Y*w+X)*4+3]>0};
    x.fillStyle=cor;for(var Y=0;Y<h;Y++)for(var X=0;X<w;X++)if(!A(X,Y)&&(A(X-1,Y)||A(X+1,Y)||A(X,Y-1)||A(X,Y+1)))x.fillRect(X,Y,1,1);return k}

  function guardaSol(r,c1,c1e){
    var k=folha(r*2+3,r*2+3),x=k.getContext("2d"),m=r+1;
    for(var j=-r;j<=r;j++)for(var i=-r;i<=r;i++){
      var d=Math.sqrt(i*i+j*j),a=Math.atan2(j,i)/Math.PI*5+5.3,borda=r-1.6*Math.abs(Math.sin(a*Math.PI));if(d>borda)continue;
      var g=Math.floor(a)%2,sombra=(i+j)/r*.45+(a%1>.8?.35:0)>BAYER[((j+r)&3)*4+((i+r)&3)];
      ponto(x,m+i,m+j,g?(sombra?"#ecd3d8":"#fffdf8"):(sombra?c1e:c1))}
    ponto(x,m-1,m-1,"#ffc04f",3,3);return contorna(k,LINHA)}
  function estrela(r,cor,luz){
    var k=folha(r*2+5,r*2+5),x=k.getContext("2d"),m=r+2;
    for(var j=-r;j<=r;j++)for(var i=-r;i<=r;i++){var d=Math.sqrt(i*i+j*j),a=Math.atan2(j,i)+Math.PI/2+.2,f=Math.abs(((a/(Math.PI*2/5))%1+1)%1-.5)*2;
      if(d<=r*(.36+.64*Math.pow(f,1.8)))ponto(x,m+i,m+j,(i+j*2)%4===0&&d<r*.7?luz:cor)}
    return contorna(k,LINHA)}
  function concha(cor,luz){var k=folha(13,12),x=k.getContext("2d");
    for(var j=0;j<8;j++){var m=Math.round(5*Math.sqrt(1-Math.pow((5-Math.min(5,j+1))/5.5,2)))-(j>4?(j-4):0);for(var i=-m;i<=m;i++)ponto(x,6+i,1+j,(i+12)%2?cor:luz)}
    ponto(x,5,9,cor,3,1);return contorna(k,LINHA)}
  var BICHO=["..R......R..",".R.R....R.R.",".RR.K..K.RR.","..R.R..R.R..","...RRRRRR...","..RrrrrrrR..","..RRRRRRRR.."];
  var PERNAS=[["R.R.R..R.R.R","R..R....R..R"],[".RR.R..R.RR.",".R.R....R.R."]];
  var CARANGUEJO=PERNAS.map(function(p){var L=BICHO.concat(p),k=folha(14,11),x=k.getContext("2d");
    L.forEach(function(l,y){for(var i=0;i<l.length;i++)if(l[i]!==".")ponto(x,i+1,y+1,{R:"#e8405f",r:"#ff8fa0",K:"#3a2350"}[l[i]])});return contorna(k,"#7a2348")});

  function mede(){
    var W=sec.clientWidth,H=sec.clientHeight;if(!W||!H)return;
    px=Math.max(2,Math.round(innerHeight/270));lw=Math.ceil(W/px);lh=Math.ceil(H/px);
    FAIXA=Math.round((W<=820?120:112)/px);MAR=lh-FAIXA;
    cv.width=lw;cv.height=lh;cv.style.width=lw*px+"px";cv.style.height=lh*px+"px";fundo=folha(lw,lh);
    var x=fundo.getContext("2d"),img=x.createImageData(lw,lh),T=[[255,232,196],[255,220,176],[249,207,156],[236,186,138]],o=0;
    for(var Y=0;Y<lh;Y++)for(var X=0;X<lw;X++,o+=4){
      var v=1.05+.55*Math.sin(Y*.16+Math.sin(X*.031+Y*.012)*2.4+Math.sin(X*.011)*3)+.35*Math.sin(X*.021-Y*.037),n=Math.floor(v),t=T[Math.max(0,Math.min(2,n+(v-n>BAYER[(Y&3)*4+(X&3)]?1:0)))];
      if(acaso(o*.37)>.9965)t=T[3];
      img.data[o]=t[0];img.data[o+1]=t[1];img.data[o+2]=t[2];img.data[o+3]=255}
    x.putImageData(img,0,0);
    function por(k,X,Y,s){X=Math.round(X-k.width/2);Y=Math.round(Y-k.height/2);s=s||2;
      var m=folha(k.width,k.height),z=m.getContext("2d");z.drawImage(k,0,0);z.globalCompositeOperation="source-in";z.fillStyle="#d79a78";z.fillRect(0,0,k.width,k.height);
      for(var j=0;j<k.height;j++)x.drawImage(m,0,j,k.width,1,X+s,Y+s+j,k.width,1);x.drawImage(k,X,Y)}
    /* pegadas perto da água */
    for(var i=0;i*13<lw+20;i++){var fx=i*13-4,fy=MAR-15+Math.sin(i*.55)*3+(i%2?3:-3);ponto(x,fx,fy,"#dfa57e",5,3);ponto(x,fx+5,fy,"#dfa57e",2,2);ponto(x,fx,fy+3,"#ffeccd",6,1)}
    if(W>820){
      por(guardaSol(34,"#e3263f","#b0183a"),lw-16,10,7);
      por(estrela(9,"#ff9a5c","#ffd0a0"),lw-13,lh*.67);
      por(concha("#f2a5b5","#ffe0e4"),lw*.018+5,lh*.32);
      por(estrela(6,"#e8405f","#ff9fb0"),lw*.022+4,lh*.7);
    }
    por(concha("#b9a8e6","#ece4ff"),lw*(W>820?.83:.62),MAR-28);por(estrela(7,"#ffb347","#ffe6b0"),lw*.9,MAR-24);por(concha("#f2a5b5","#ffe0e4"),lw*(W>820?.4:.12),MAR-(W>820?9:30));
    pinta(performance.now()/1000);
  }
  function onda(X,t,k){return Math.sin(X*.043+t*.6+k)*2.2+Math.sin(X*.017-t*.35+k*2)*3+Math.sin(t*.75)*3}
  function pinta(t){
    if(!lw)return;
    var y0=rodouUma?MAR-40:0;c.drawImage(fundo,0,y0,lw,lh-y0,0,y0,lw,lh-y0);rodouUma=true;
    var volta=lw+60,f=(t*7)%(volta*2),cx=f<volta?f-30:volta*2-f-30;
    var Y=[],Y2=[],Y3=[],X,q=Math.floor(t*4),r=Math.floor(t*3);
    for(X=0;X<lw;X++){Y.push(Math.round(MAR+4+onda(X,t,0)));Y2.push(Math.round(MAR+15+onda(X*1.3,t*1.2,2)*.7));Y3.push(Math.round(MAR+26+onda(X*.9,t,4)*.7))}
    c.fillStyle="#e3ae88";for(X=0;X<lw;X++)c.fillRect(X,Y[X]-(X&1?6:5),1,X&1?6:5);
    c.fillStyle="#fffaf2";for(X=0;X<lw;X++)c.fillRect(X,Y[X],1,3);
    c.fillStyle="#c9d6fb";for(X=0;X<lw;X++)c.fillRect(X,Y[X]+(X%11<5?3:2),1,X%3?9:8);
    c.fillStyle="#a9bcf4";for(X=0;X<lw;X++)c.fillRect(X,Y[X]+10+(X%3?1:0),1,10);
    c.fillStyle="#8aa0e6";for(X=0;X<lw;X++)c.fillRect(X,Y[X]+19+(X&1),1,Math.max(0,lh-Y[X]-19));
    c.fillStyle="#fff3ea";for(X=0;X<lw;X++)if((X+q)%17<11)c.fillRect(X,Y2[X],1,1);
    c.fillStyle="#d5defd";for(X=0;X<lw;X++)if((X-r)%23<9&&(X-r)%23>=0)c.fillRect(X,Y3[X],1,1);
    c.drawImage(CARANGUEJO[Math.floor(t*7)%2],Math.round(cx),MAR-16);
    var tom=document.body.classList.contains("hora-noite")?"#5560a6":document.body.classList.contains("hora-tarde")?"#ffc9b4":"";
    if(tom){c.globalCompositeOperation="multiply";c.fillStyle=tom;c.fillRect(0,y0,lw,lh-y0);c.globalCompositeOperation="source-over"}
  }
  var rodouUma=false,dlg=document.getElementById("player");
  document.addEventListener("mudahora",function(){rodouUma=false;pinta(performance.now()/1000)});
  function passo(agora){if(!rodando)return;if(agora-ultimo>80&&!dlg.open){ultimo=agora;pinta(agora/1000)}requestAnimationFrame(passo)}
  function refaz(){rodouUma=false;mede()}
  (window.requestIdleCallback||setTimeout)(refaz,window.requestIdleCallback?{timeout:1200}:200);   // primeiro a abertura, depois a areia
  var w0=sec.clientWidth,h0=sec.clientHeight;
  new ResizeObserver(function(){if(sec.clientWidth!==w0||sec.clientHeight!==h0){w0=sec.clientWidth;h0=sec.clientHeight;refaz()}}).observe(sec);
  if(!calmo)new IntersectionObserver(function(e){var s=e[e.length-1].isIntersecting;if(s&&!rodando){rodando=true;requestAnimationFrame(passo)}else if(!s)rodando=false}).observe(sec);
})();
