/* Cenário em pixel art, desenhado por código: o sol nasce do mar, entre montanhas verdes, com golfinhos pulando na frente dele.
   Uso: mede(largura, altura), pinta(camera, segundos) devolve o canvas pequeno, mostra(ctx) amplia na tela. */
window.Cenario=(function(){
  var BAYER=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5].map(function(b){return (b+.5)/16});
  var NASCER=16; // segundos até o sol terminar de nascer
  var px,lw,lh,tela,c,fundo,fx,HOR,AREIA,solX,R,VAO,longe,perto,nuvens,estrelas,praia,praiaN,PW,feito,cores,raios,HALO=[];
  for(var hh=0;hh<600;hh++)HALO.push(2.3*Math.exp(-hh/200*4.2));
  function folha(w,h){var k=document.createElement("canvas");k.width=w;k.height=h;return k}
  function acaso(n){var s=Math.sin(n*127.1+311.7)*43758.5453;return s-Math.floor(s)}
  function rgb(h){return [parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)]}
  function mix(a,b,t){return [0,1,2].map(function(i){return Math.round(a[i]+(b[i]-a[i])*t)})}
  function css(a){return "rgb("+a+")"}
  function ponto(x,X,Y,cor,w,h){x.fillStyle=cor;x.fillRect(Math.round(X),Math.round(Y),w||1,h||1)}

  /* cores do céu, de cima para baixo, em cada momento */
  var CEU={
    madrugada:["#16233f","#223c5c","#34477a","#5a5a9e","#8a72b4","#c98ab0","#f0a39c"],
    primeira:["#223a66","#424f8d","#7566ae","#b67bb6","#ec8ea6","#ffad8c","#ffcf8a"],
    aurora:["#35538f","#6a6fba","#a884c8","#ee98b4","#ffb096","#ffcf8c","#ffe9a0"],
    manha:["#4a7cc4","#7f94de","#b5a8ea","#f0b4d2","#ffc2ae","#ffdb9c","#fff2b4"],
    dia:["#2f86d8","#4f9fe8","#72b8f0","#98cef5","#bfe2f8","#e2f3ee","#fff9d2"],
    ouro:["#4a6cb8","#8579c8","#c98cc0","#f79a9c","#ffb27a","#ffcd74","#ffeaa0"],
    poente:["#33397e","#5f4797","#a0559c","#dc6288","#ff8068","#ffa95a","#ffd684"],
    crepusculo:["#141a44","#232a62","#3d3a80","#684a90","#96588f","#c46c86","#e08c80"],
    noite:["#080d28","#0c1435","#121d47","#1a2959","#25386d","#324a80","#41608f"]};
  for(var nomeCeu in CEU)CEU[nomeCeu]=CEU[nomeCeu].map(rgb);
  /* cada hora do dia é uma sequência de momentos: [céu, altura do sol, altura da lua, claridade, noite, estrelas].
     Alturas em raios do sol, a partir do horizonte: positivo está dentro do mar. */
  var MODOS={
    nascer:[["madrugada",.95,2,0,0,1],["primeira",.45,2,.33,0,.67],["aurora",-.05,2,.67,0,.33],["manha",-.55,2,1,0,0]],
    dia:[["aurora",.1,2,.7,0,0],["manha",-.3,2,.95,0,0],["dia",-.62,2,1,0,0]],
    tarde:[["dia",-.62,2,1,0,0],["ouro",-.35,2,.85,0,0],["poente",.12,2,.55,0,.3]],
    noite:[["poente",.3,2,.5,0,.2],["crepusculo",1.1,1.3,.2,.5,.6],["noite",1.3,.2,0,.9,.9],["noite",1.3,-.95,0,1,1]]};
  var modo="nascer",E;
  function horaDoDia(h){return h>=5&&h<8?"nascer":h>=8&&h<16.5?"dia":h>=16.5&&h<19?"tarde":"noite"}
  function estado(p){
    var K=MODOS[modo],f=p*(K.length-1),i=Math.min(K.length-2,Math.floor(f)),a=K[i],b=K[i+1];f-=i;
    function v(n){return a[n]+(b[n]-a[n])*f}
    return {C:CEU[a[0]].map(function(q,k){return mix(q,CEU[b[0]][k],f)}),sol:v(1),lua:v(2),p:v(3),n:v(4),est:v(5)}}

  function faixa(img,y0,paradas){
    var h=img.height;
    for(var y=0;y<h;y++){
      var t=y/h,i=0;while(i<paradas.length-2&&t>paradas[i+1][0])i++;
      var f=(t-paradas[i][0])/(paradas[i+1][0]-paradas[i][0]);
      for(var x=0;x<lw;x++){var s=f>BAYER[((y+y0)&3)*4+(x&3)]?paradas[i+1][1]:paradas[i][1],o=(y*lw+x)*4;
        img.data[o]=s[0];img.data[o+1]=s[1];img.data[o+2]=s[2];img.data[o+3]=255}
    }
  }

  /* redesenha céu, sol, lua, montanhas, mar e areia para o momento q (0 a 1) do horário escolhido */
  function amanhece(q){
    E=estado(q);
    var C=cores=E.C,p=E.p,n=E.n,luar=n>.5,sy=Math.round(luar?HOR+VAO*E.lua:HOR+R*E.sol),img=fx.createImageData(lw,HOR),forca=luar?(2*n-1)*.5:(.35+p*.65)*(1-2*n);
    function cor(escura,clara,noite){return mix(mix(rgb(escura),rgb(clara),p),rgb(noite),n)}
    function poe(X,Y,s){if(X<0||Y<0||X>=lw||Y>=HOR)return;var o=(Y*lw+X)*4;img.data[o]=s[0];img.data[o+1]=s[1];img.data[o+2]=s[2];img.data[o+3]=255}
    var D=img.data,o=0;
    for(var y=0;y<HOR;y++){var dy=y-sy,base0=y/HOR*6;for(var x=0;x<lw;x++,o+=4){
      var dx=x-solX,d=Math.sqrt(dx*dx+dy*dy)/lh,pos=base0+HALO[Math.min(599,d*200|0)]*forca;
      if(!luar&&raios[y*lw+x]&&d<.87)pos+=.42*(1-d*1.15)*forca;
      if(pos>5.999)pos=5.999;var k0=pos|0,s=pos-k0>BAYER[(y&3)*4+(x&3)]?C[k0+1]:C[k0];
      D[o]=s[0];D[o+1]=s[1];D[o+2]=s[2];D[o+3]=255}}
    function disco(cy,r,dentro,fora){for(var j=-r;j<=r;j++)for(var i=-r;i<=r;i++){var q=Math.sqrt(i*i+j*j)/r;if(q<=1)poe(solX+i,cy+j,(q-.62)/.36>BAYER[((j+r)&3)*4+((i+r)&3)]?fora:dentro)}}
    if(E.sol<1)disco(Math.round(HOR+R*E.sol),R,mix(rgb("#ff9a7a"),rgb("#fffbe0"),p),mix(rgb("#f0607a"),rgb("#ffd75e"),p));
    if(E.lua<1){var r=Math.round(R*.6),ly=Math.round(HOR+VAO*E.lua);disco(ly,r,rgb("#fffbea"),rgb("#e6e4ee"));
      [[-.35,-.3,.24],[.28,.1,.3],[-.2,.45,.17],[.4,-.45,.13],[-.62,.12,.12]].forEach(function(a){var q=a[2]*r;for(var j=-Math.ceil(q);j<=q;j++)for(var i=-Math.ceil(q);i<=q;i++)if(i*i+j*j<=q*q)poe(Math.round(solX+a[0]*r)+i,Math.round(ly+a[1]*r)+j,i+j<-q*.7?rgb("#b9bcd2"):rgb("#d3d4e2"))})}
    function serra(alt,base,luz){var nevoa=mix(base,C[5],.2);for(var x=0;x<lw;x++){var h=alt[x],lado=x<solX?1:-1,viz=alt[Math.max(0,Math.min(lw-1,x+lado))],k;
      for(k=0;k<h;k++)poe(x,HOR-h+k,h-k<=8&&(1-(h-k-1)/8)*.6>BAYER[((HOR-h+k)&3)*4+(x&3)]?nevoa:base);
      var g=viz<h?5:viz===h?2:0;for(k=0;k<g&&k<h;k++)if(k<1||(1-k/g)*.9>BAYER[((HOR-h+k)&3)*4+(x&3)])poe(x,HOR-h+k,luz)}}
    serra(longe,cor("#2f5560","#7fc08a","#16324a"),cor("#5f8a80","#e2ee9c","#4f7796"));
    serra(perto,cor("#1a3a40","#3f9159","#0c1f33"),cor("#3a6a58","#a9d468","#2f5873"));
    fx.putImageData(img,0,0);
    var molhada=mix(C[2],[255,240,225],.35*(1-n*.75));
    img=fx.createImageData(lw,AREIA-HOR);
    faixa(img,HOR,[[0,mix(C[5],C[6],.5)],[.16,C[4]],[.5,mix(C[2],C[3],.45)],[.86,mix(C[1],C[2],.6)],[1,molhada]]);fx.putImageData(img,0,HOR);
    img=fx.createImageData(lw,lh-AREIA);
    faixa(img,AREIA,[[0,cor("#9a7088","#eebd98","#2c3260")],[.18,cor("#b98a94","#ffdcb0","#41477a")],[.7,cor("#b08488","#fbcf98","#393f70")],[1,cor("#94707c","#e8b47c","#2a2f5a")]]);fx.putImageData(img,0,AREIA);
    nuvens.forEach(function(q){var x=q.k.getContext("2d");x.globalCompositeOperation="copy";x.drawImage(q.o,0,0);x.globalCompositeOperation="source-atop";x.globalAlpha=Math.min(.86,.62-p*.4+n*.24);x.fillStyle=css(C[4]);x.fillRect(0,0,q.k.width,q.k.height);x.globalAlpha=1});
    clara=css(mix(C[6],[255,255,255],.35+n*.35));funda=css(mix(C[1],C[2],.35));espuma=css(mix([255,248,240],[150,172,222],n));beira=css(molhada);
  }
  var clara,funda,espuma,beira;
  /* cópia azul-escura de um desenho, para a noite */
  function anoitece(k){var e=folha(k.width,k.height),x=e.getContext("2d");x.drawImage(k,0,0);x.globalCompositeOperation="source-atop";x.fillStyle="rgba(16,22,72,.6)";x.fillRect(0,0,k.width,k.height);return e}

  function nuvem(w,semente){
    var h=Math.round(w*.3),k=folha(w,h+2),x=k.getContext("2d"),b=[],n=6;
    for(var i=0;i<n;i++){var f=(i+.5)/n,r=(h*.32+acaso(semente+i)*h*.3)*(1-Math.abs(f-.5)*.9);b.push([w*(.1+f*.8),h-r*.75,r])}
    function dentro(X,Y){return b.some(function(q){return (X-q[0])*(X-q[0])+(Y-q[1])*(Y-q[1])<q[2]*q[2]})||(Y>h-3&&X>w*.04&&X<w*.96)}
    for(var Y=0;Y<h;Y++)for(var X=0;X<w;X++)if(dentro(X,Y)){
      var base=Y>h-3||!dentro(X+1,Y+2);ponto(x,X,Y,base?"#d9b4dc":(Y>h*.62&&(X+Y)%2?"#ffe6e6":"#ffffff"))}
    return k;
  }

  /* ---------- coisas de praia ---------- */
  function contorna(k,cor){
    var w=k.width,h=k.height,x=k.getContext("2d"),d=x.getImageData(0,0,w,h).data,A=function(X,Y){return X>=0&&Y>=0&&X<w&&Y<h&&d[(Y*w+X)*4+3]>0};
    x.fillStyle=cor;for(var Y=0;Y<h;Y++)for(var X=0;X<w;X++)if(!A(X,Y)&&(A(X-1,Y)||A(X+1,Y)||A(X,Y-1)||A(X,Y+1)))x.fillRect(X,Y,1,1);return k;
  }
  var CREME="#fff3df",LINHA="#6b3f66";
  function guardaSol(c1,c1e){
    var a=22,b=15,k=folha(50,48),x=k.getContext("2d"),X=25,Y=20;
    ponto(x,X-1,Y,CREME,2,27);ponto(x,X,Y,"#d9a98c",1,27);
    for(var j=-b;j<=2;j++)for(var i=-a;i<=a;i++){
      var m=a*Math.sqrt(Math.max(0,1-Math.min(0,j)*Math.min(0,j)/(b*b)));if(Math.abs(i)>m)continue;
      var g=Math.min(5,Math.floor((i/(m+.01)+1)*3));if(j>0&&(j===2?(i+a)%8<2||(i+a)%8>5:(i+a)%8<1))continue;
      var escuro=(i/a*.5+(j+b)/b*.45-.25)>BAYER[((j+b)&3)*4+((i+a)&3)];
      ponto(x,X+i,Y+j,g%2?(escuro?"#ecd3d8":"#fffdf8"):(escuro?c1e:c1))}
    ponto(x,X-1,Y-b-2,2,3);ponto(x,X-1,Y-b-2,CREME,2,2);
    return contorna(k,LINHA);
  }
  /* cadeira vista de trás: quem senta olha para o mar. Pequena, cabe embaixo do guarda-sol */
  function cadeira(c1,c1e){
    var k=folha(17,19),x=k.getContext("2d"),i,j;
    for(i=0;i<6;i++){ponto(x,3+i*.5,12+i,"#a8663f",1,1);ponto(x,13-i*.5,12+i,"#a8663f",1,1)}
    ponto(x,3,12,"#8a4d30",11,1);
    for(j=0;j<10;j++)for(i=0;i<11;i++){var faixa=i%4>1,sombra=j>8||j>6&&((i+j)&1);ponto(x,3+i,2+j,faixa?(sombra?"#e6cfc4":"#fffdf8"):(sombra?c1e:c1))}
    ponto(x,2,1,"#c98650",13,1);ponto(x,2,1,"#a8663f",1,13);ponto(x,14,1,"#a8663f",1,13);
    return contorna(k,LINHA);
  }
  function bola(){var k=folha(10,10),x=k.getContext("2d"),q=["#e8405f",CREME,"#ffc55c",CREME,"#7f95e2",CREME];
    for(var j=-3.5;j<=3.5;j++)for(var i=-3.5;i<=3.5;i++)if(i*i+j*j<=15)ponto(x,4.5+i,4.5+j,q[Math.floor((Math.atan2(j+1.2,i+1.2)/Math.PI+1)*2.999)]);ponto(x,3,2,"#ffffff");return contorna(k,LINHA)}
  /* prancha fincada na areia: branca, borda e faixa coloridas, luz de um lado e sombra do outro, deck escuro e cordinha */
  function prancha(c1,c1e,c2){
    var W=26,H=46,k=folha(W,H),x=k.getContext("2d"),m=folha(W,H),z=m.getContext("2d",{willReadFrequently:true}),giro=.11,X,Y;
    z.translate(12,23);z.rotate(giro);z.beginPath();z.moveTo(0,-22);z.bezierCurveTo(3.4,-17,5.7,-8,5.6,1);z.bezierCurveTo(5.5,10,4.6,16,3,22);z.lineTo(-3,22);z.bezierCurveTo(-4.6,16,-5.5,10,-5.6,1);z.bezierCurveTo(-5.7,-8,-3.4,-17,0,-22);z.fill();
    var d=z.getImageData(0,0,W,H).data,cs=Math.cos(giro),sn=Math.sin(giro);
    for(Y=0;Y<H;Y++)for(X=0;X<W;X++)if(d[(Y*W+X)*4+3]>125){
      var a=X+.5-12,b=Y+.5-23,u=a*cs+b*sn,v=-a*sn+b*cs,larg=5.7*Math.sqrt(Math.max(.02,1-Math.pow((v-1)/24,2))),r=u/larg,esc=r*.75-.1>BAYER[(Y&3)*4+(X&3)],cor;
      if(v>9&&v<16&&Math.abs(u)<2.6)cor=(Y&1)?"#4a4560":"#35304a";                         // deck
      else if(Math.abs(r)>.74||v<-13+Math.abs(u)*.8)cor=esc||r>.8?c1e:c1;                   // borda e bico
      else if(v>-9+u*.5&&v<-7+u*.5||v>-5.5+u*.5&&v<-4.5+u*.5)cor=c2;                        // filetes
      else cor=Math.abs(u)<.5?"#d9c3a4":esc?"#dcd8ea":r<-.35&&r>-.6?"#ffffff":"#f7f3ee";
      ponto(x,X,Y,cor)}
    contorna(k,"#5a4668");
    [[13,41],[14,42],[16,43],[18,43],[20,42],[21,43],[22,44]].forEach(function(t){ponto(x,t[0],t[1],"#4a4560",2,1)});   // cordinha
    for(X=2;X<18;X++){var h=Math.round(3.4*Math.sin((X-1)/17*Math.PI));ponto(x,X,H-h,"#f3c592",1,h);ponto(x,X,H-h,"#ffe4bd")}
    return k;
  }
  function isopor(){var k=folha(17,13),x=k.getContext("2d");ponto(x,2,5,"#f3f0ff",13,7);ponto(x,2,9,"#c9c4ea",13,3);ponto(x,1,2,"#e8405f",15,3);ponto(x,5,1,"#ffd0d6",7,1);return contorna(k,LINHA)}

  function montaPraia(){
    PW=640;praia=folha(PW,64);var x=praia.getContext("2d"),chao=58;
    function por(k,X,pe){
      for(var i=-k.width*.42;i<k.width*.62;i++)for(var j=-1;j<=2;j++)if((Math.round(i)+j)&1)ponto(x,X+i,chao+(pe||0)+j,"rgba(120,60,90,.34)");
      x.drawImage(k,Math.round(X-k.width/2),chao+(pe||0)-k.height+1)}
    var g=guardaSol("#e3263f","#b0183a");
    por(g,60);por(cadeira("#2f9fe0","#1f78b4"),88,2);por(bola(),128,3);
    por(g,212);por(cadeira("#ffc02e","#dc9418"),186,2);por(isopor(),240,2);
    por(prancha("#25b8c4","#168f9e","#ffd23f"),294);por(g,372);por(cadeira("#8a5fe0","#6640b8"),400,2);por(cadeira("#22b59a","#158a76"),342,3);
    por(bola(),452,3);por(g,530);por(cadeira("#ff8a2e","#d96716"),558,2);por(isopor(),504,3);por(prancha("#ff7fa3","#dc557f","#7a4fd0"),606);
  }

  /* ---------- golfinhos: pulam em trio na frente do sol ---------- */
  function golfinho(graus,e){
    var L=Math.ceil(46*e),k=folha(L,L),x=k.getContext("2d"),m=folha(L,L),z=m.getContext("2d",{willReadFrequently:true});
    function chapa(cor,pts){
      z.setTransform(1,0,0,1,0,0);z.clearRect(0,0,L,L);z.translate(L/2,L/2);z.rotate(graus*Math.PI/180);z.scale(e,e);z.beginPath();
      pts.forEach(function(q,i){if(!i)z.moveTo(q[0],q[1]);else if(q.length===4)z.quadraticCurveTo(q[0],q[1],q[2],q[3]);else z.lineTo(q[0],q[1])});z.closePath();z.fill();
      var d=z.getImageData(0,0,L,L).data;for(var i=0;i<L*L;i++)if(d[i*4+3]>120)ponto(x,i%L,Math.floor(i/L),cor)}
    chapa("#3d5fa8",[[-12,3],[-19,-1],[-17,5],[-19,11],[-11,6]]);
    chapa("#3d5fa8",[[4,-5],[-4,-11],[-4,-4]]);
    chapa("#5b86d0",[[-14,4],[-5,-7,5,-6],[11,-5,13,-1],[18,1],[17,3],[12,3],[2,6,-14,5]]);
    chapa("#eaf2ff",[[14,2.6],[2,6,-9,4.6],[3,2,12,1.2]]);
    chapa("#3d5fa8",[[6,1],[0,8],[2,1.5]]);
    var a=graus*Math.PI/180,X=L/2+(10*Math.cos(a)+1.6*Math.sin(a))*e,Y=L/2+(10*Math.sin(a)-1.6*Math.cos(a))*e;ponto(x,X,Y,"#1c2852",e>.8?2:1,e>.8?2:1);
    return contorna(k,"#1c2852");
  }
  /* cada pose do golfinho so e desenhada quando aparece pela primeira vez */
  var GOLF={};
  function pose(tam,n,noite){var id=tam+"-"+n+(noite?"n":"");return GOLF[id]||(GOLF[id]=noite?anoitece(pose(tam,n)):golfinho(n*10-70,tam?.47:.6))}
  var TRIO=[[0,.1,0,1],[.55,-.5,1,.72],[1.05,.55,1,.85]]; // atraso, desvio lateral, tamanho, altura do pulo
  function golfinhos(t){
    if(t<3)return;var volta=Math.floor((t-3)/5),s=(t-3)%5,dir=volta%2?-1:1,DUR=1.6;
    TRIO.forEach(function(g,i){
      var u=(s-g[0])/DUR;if(u<0||u>1.4)return;
      var meio=solX+g[1]*VAO*dir,D=VAO*.8,alto=VAO*.95*g[3],agua=HOR+Math.round((AREIA-HOR)*(.22+i*.13));
      function pingos(X,q){if(q<0||q>.4)return;for(var n=0;n<9;n++){var vx=(acaso(n+i*9)-.5)*42,vy=26+acaso(n+i*9+50)*34,h=vy*q*1.5-130*q*q*1.5;if(h>0)ponto(c,X+vx*q*1.5,agua-h,n%3?"#ffffff":"#bcd0ff",n%4?1:2,n%4?1:2)}
        var w=Math.round(5+q*26);ponto(c,X-w/2,agua,"#ffffff",w,1);if(q<.25)ponto(c,X-w/3,agua+2,"#dfe8ff",w*.66,1)}
      if(u<1){
        var X=meio+dir*D*(u*2-1),Y=agua+5-alto*4*u*(1-u),graus=-Math.atan2(alto*4*(1-2*u),2*D)*180/Math.PI,k=pose(g[2],Math.max(0,Math.min(14,Math.round((graus+70)/10))),E.n>.5);
        c.save();c.beginPath();c.rect(0,0,lw,agua);c.clip();c.translate(Math.round(X),Math.round(Y));if(dir<0)c.scale(-1,1);c.drawImage(k,-(k.width>>1),-(k.height>>1));c.restore();
      }
      pingos(meio-dir*D*.92,u-.03);pingos(meio+dir*D*.92,u-.93);
    });
  }

  function mede(W,H){
    px=Math.max(2,Math.round(H/270));lw=Math.ceil(W/px);lh=Math.ceil(H/px);
    HOR=Math.round(lh*.675);AREIA=Math.round(lh*.785);solX=lw>>1;VAO=Math.round(Math.min(lh*.14,lw*.27));R=Math.round(VAO*.66);
    tela=folha(lw,lh);c=tela.getContext("2d");fundo=folha(lw,lh);fx=fundo.getContext("2d",{willReadFrequently:true});
    raios=new Uint8Array(lw*HOR);for(var ry=0;ry<HOR;ry++)for(var rx=0;rx<lw;rx++)raios[ry*lw+rx]=Math.floor((Math.atan2(ry-(HOR-R*.6),rx-solX)/Math.PI+1)*12+.5)%2;
    function tri(v){v=v-Math.floor(v);return Math.abs(v-.5)*2}
    longe=[];perto=[];
    for(var x=0;x<lw;x++){var u=Math.min(1.3,Math.abs(x-solX)/Math.max(lw/2,60)),z=x-solX,vao=Math.max(0,Math.min(1,(Math.abs(z)/VAO-1.02)/.75));vao=vao*vao*(3-2*vao);
      longe.push(Math.round(vao*lh*(.03+.075*Math.pow(u,.7)+tri(z/83+.2)*.042*(.35+u)+tri(z/31+.1)*.016+tri(z/11)*.005)));
      perto.push(Math.max(0,Math.round(vao*lh*(-.022+.105*Math.pow(u,1.35)+tri(z/61+.37)*.04*(.2+u)+tri(z/23)*.013+tri(z/7)*.004))))}
    estrelas=[];var n=Math.round(lw*lh/520);
    for(var i=0;i<n;i++){var sx=Math.floor(acaso(i+3)*lw),sy=Math.floor(Math.pow(acaso(i+3.5),1.4)*HOR*.7);
      if(sy*px<66&&(sx*px<190||sx*px>W-240))continue;
      estrelas.push({x:sx,y:sy,g:acaso(i+9)>.8?(acaso(i+5)>.75?3:2):0,f:acaso(i+7)*6.3,some:.3+acaso(i+11)*.5})}
    nuvens=[[.02,.5,54,1,3],[.27,.585,36,8,2],[.62,.555,42,15,2.6],[.86,.49,60,23,3.4],[.45,.43,30,31,1.6]].map(function(a){
      var w=Math.round(a[2]*Math.max(.7,lh/270)),o=nuvem(w,a[3]);return {x:a[0]*(lw+w),y:Math.round(lh*a[1]),o:o,k:folha(o.width,o.height),v:a[4]}});
    montaPraia();praiaN=anoitece(praia);feito=-1;
    return {w:lw,h:lh,px:px};
  }

  var ASA=[[[-3,-2],[-2,-2],[-1,-1],[0,0],[1,-1],[2,-2],[3,-2]],[[-3,0],[-2,-1],[-1,0],[0,0],[1,0],[2,-1],[3,0]],[[-3,2],[-2,1],[-1,0],[0,0],[1,0],[2,1],[3,2]],[[-3,0],[-2,-1],[-1,0],[0,0],[1,0],[2,-1],[3,0]]];
  function passaros(t){
    [[0,.47,0],[9,.455,1],[-10,.452,2],[19,.437,3],[-21,.436,1],[150,.55,2],[160,.54,0],[290,.4,1]].forEach(function(b,i){
      var v=lw+340,X=((b[0]+lw*.2+t*13)%v+v)%v-30,Y=lh*b[1]+Math.sin(t*.9+b[0])*2,plana=Math.sin(t*.6+i)>.55;
      ASA[plana?1:Math.floor(t*7+b[2])%4].forEach(function(q){ponto(c,X+q[0],Y+q[1],"#4a3a72")})});
  }

  function pinta(cam,t){
    var p=Math.min(1,t/NASCER);p=p*p*(3-2*p);p=.04+p*.96;
    var q=Math.round(p*45);if(q!==feito){feito=q;amanhece(q/45)}
    c.drawImage(fundo,0,0);
    estrelas.forEach(function(e){
      if(E.est<=1-e.some*1.2)return;var b=Math.sin(t*1.6+e.f);
      if(!e.g){if(b>-.75)ponto(c,e.x,e.y,"#ffffff");return}
      var g=b>.1?e.g:e.g-1;ponto(c,e.x-g,e.y,"#b9dcff",g*2+1,1);ponto(c,e.x,e.y-g,"#b9dcff",1,g*2+1);ponto(c,e.x,e.y,"#ffffff");
    });
    nuvens.forEach(function(n){var w=n.k.width,v=lw+w;c.drawImage(n.k,Math.round((((n.x-cam*.05-t*n.v*.4)%v)+v)%v-w),n.y)});
    if(E.n<.5)passaros(t);
    else{var ec=(t%7)/.7;if(ec<1){var ex=lw*(.15+acaso(Math.floor(t/7))*.6)+ec*46,ey=lh*(.08+acaso(Math.floor(t/7)+.5)*.2)+ec*17;for(var ei=0;ei<9;ei++)ponto(c,ex-ei*2,ey-ei*.75,ei<3?"#ffffff":ei<6?"#a9c0f0":"#5f79b8",2,1)}}   // estrela cadente

    /* mar: ondinhas na largura toda e o caminho de luz do sol no meio */
    var h=AREIA-HOR,passo=Math.floor(t*5),y,i,largo=E.n>.5?R*.66:R;
    for(y=3;y<h-4;y+=3){var f=y/h,n=Math.ceil(lw/34);
      for(i=0;i<n;i++){var a=acaso(y*31+i*17),w=Math.round((3+a*9)*(.4+f)),X=((a*lw+i*34+(y%2?1:-1)*t*(2+f*7))%(lw+20)+lw+20)%(lw+20)-10;
        if(Math.sin(t*1.3+a*40)>-.3)ponto(c,X,HOR+y+(i%2),i%3?funda:clara,w,1)}}
    for(y=1;y<h-3;y+=2){f=y/h;var abre=largo*(.55+f*1.1);
      for(i=0;i<8;i++){var r=acaso(y*13+i*7+Math.floor((passo+i*3+y)/6));w=2+Math.floor(r*(4+f*9));
        ponto(c,solX+(acaso(y*5+i*3)*2-1)*abre*(.35+r*.65)-w/2,HOR+y,r>.4?clara:css(cores[5]),w,1)}}
    golfinhos(t);
    /* espuma indo e voltando na areia */
    var mare=Math.sin(t*.8)*2;
    var orla=[];for(X=0;X<lw;X++)orla.push(Math.round(AREIA-1+mare+Math.sin(X*.045+t*.7)*1.6+Math.sin(X*.13-t*.5)));
    c.fillStyle=beira;for(X=0;X<lw;X++)if(orla[X]>AREIA)c.fillRect(X,AREIA,1,orla[X]-AREIA);
    c.fillStyle="rgba(150,90,110,.3)";for(X=0;X<lw;X++)c.fillRect(X,orla[X]+2,1,2);
    c.fillStyle=espuma;for(X=0;X<lw;X++)c.fillRect(X,orla[X],1,X%9<6?2:1);
    c.fillStyle=clara;for(X=0;X<lw;X++)if(X%13<5)c.fillRect(X,orla[X]-3,1,1);
    var d=((Math.round(cam*.45)%PW)+PW)%PW,topo=Math.round(lh*.872)-58;
    for(X=-d;X<lw;X+=PW){c.drawImage(praia,X,topo);if(E.n){c.globalAlpha=E.n;c.drawImage(praiaN,X,topo);c.globalAlpha=1}}
    return c;
  }
  function mostra(cx){cx.imageSmoothingEnabled=false;cx.drawImage(tela,0,0)}
  return {mede:mede,pinta:pinta,mostra:mostra,anoitece:anoitece,horaDoDia:horaDoDia,noite:function(){return E?E.n:0},modo:function(m){modo=m;feito=-1}};
})();
