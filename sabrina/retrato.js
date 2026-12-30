/* Retrato da ficha: a Sabrina como personagem animada, de frente. Balança no ritmo, pisca e, de vez em quando, dá uma piscadinha sorrindo.
   Coordenadas em pixels do desenho (112 x 120), com o meio do rosto em x = 56. */
window.Retrato=(function(){
  var W=112,H=120,AH=106,BAYER=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5].map(function(b){return (b+.5)/16});
  var CORES=["#6a6fba","#a884c8","#ee98b4","#ffb096","#ffcf8c","#ffe9a0"];
  var PELE="#f6c19c",SOM="#e39f7c",CAB="#3d2420",CABE="#25151a",CABL="#74483a",ESC="#24121a",TOP="#2a2436",TOPL="#4d4560",FONE="#eedcc8",FONEL="#fff6ea",FONEE="#c9ae96",FONEX="#9a7f69",TINTA="#5d6680";
  function folha(w,h){var k=document.createElement("canvas");k.width=w;k.height=h;return k}
  function desenha(cara){ // "normal", "pisca" ou "feliz"
    var k=folha(W,AH),x=k.getContext("2d"),m=folha(W,AH),z=m.getContext("2d",{willReadFrequently:true});
    function comeca(){z.clearRect(0,0,W,AH);z.beginPath()}
    function grava(cor){var d=z.getImageData(0,0,W,AH).data;x.fillStyle=cor;for(var i=0;i<W*AH;i++)if(d[i*4+3]>120)x.fillRect(i%W,i/W|0,1,1)}
    function macia(p,fecha){var n=p.length,i;if(fecha){z.moveTo((p[n-1][0]+p[0][0])/2,(p[n-1][1]+p[0][1])/2);for(i=0;i<n;i++){var q=p[(i+1)%n];z.quadraticCurveTo(p[i][0],p[i][1],(p[i][0]+q[0])/2,(p[i][1]+q[1])/2)}}
      else{z.moveTo(p[0][0],p[0][1]);if(n===2)z.lineTo(p[1][0],p[1][1]);for(i=1;i<n-1;i++){var u=i===n-2;z.quadraticCurveTo(p[i][0],p[i][1],u?p[n-1][0]:(p[i][0]+p[i+1][0])/2,u?p[n-1][1]:(p[i][1]+p[i+1][1])/2)}}}
    function forma(cor,p){comeca();macia(p,true);z.fill();grava(cor)}
    function reta(cor,p){comeca();p.forEach(function(a,i){z[i?"lineTo":"moveTo"](a[0],a[1])});z.fill();grava(cor)}
    function traco(cor,p,g){comeca();macia(p);z.lineWidth=g;z.lineCap="round";z.lineJoin="round";z.stroke();grava(cor)}
    function oval(cor,X,Y,r,s){comeca();z.ellipse(X,Y,r,s,0,0,7);z.fill();grava(cor)}
    function p(cor,X,Y,w,h){x.fillStyle=cor;x.fillRect(X,Y,w||1,h||1)}
    function vira(a){return a.map(function(q){return [112-q[0],q[1]]})}
    function dos2(faz,cor,a,g){faz(cor,a,g);faz(cor,vira(a),g)}

    /* cabelo comprido e ondulado, atrás */
    dos2(forma,CAB,[[56,12],[24,14],[20,40],[22,56],[13,68],[19,80],[10,92],[22,99],[36,96],[46,84],[56,60]]);
    dos2(traco,CABL,[[23,60],[17,70],[22,81],[16,91]],1.6);dos2(traco,CABE,[[29,64],[25,76],[29,88],[25,95]],2.4);

    /* pescoço, ombros e braços */
    reta(PELE,[[49,68],[63,68],[63,79],[49,79]]);
    forma(PELE,[[49,77],[34,80],[20,85],[15,96],[14,112],[98,112],[97,96],[92,85],[78,80],[63,77]]);
    forma(SOM,[[48,70],[64,70],[64,76],[56,81],[48,76]]);
    /* flor e folhas tatuadas no ombro */
    [[23,88],[25,87],[27,88],[24,90],[26,90],[25,92],[22,91],[28,91]].forEach(function(a){p(TINTA,a[0],a[1])});
    [[20,93],[21,94],[22,95],[29,94],[30,95],[31,95],[25,95],[25,97],[24,98],[19,97],[20,98],[28,98],[29,99]].forEach(function(a){p(TINTA,a[0],a[1])});p("#9aa3b8",25,89);p("#9aa3b8",25,88);

    /* regata preta, com as tiras cruzadas bem no meio */
    forma(TOP,[[27,112],[28,99],[42,98],[56,101],[70,98],[84,99],[85,112]]);
    dos2(traco,TOP,[[37,80],[56,91],[73,101]],2.6);dos2(traco,TOPL,[[38,80],[53,88.6]],.9);
    /* alça da bolsa */
    reta("#4b4459",[[76,80],[83,82],[83,112],[77,112]]);p("#6f6782",78,84,1,22);p("#ddd8ea",79,95,3,3);p("#6f6782",80,96);
    /* correntinha */
    [[47,79],[48,81],[50,82],[52,83],[54,84],[56,84],[58,84],[60,83],[62,82],[64,81],[65,79]].forEach(function(a,i){p(i%2?"#ffe08a":"#e8b03e",a[0],a[1],i===5?1:2)});p("#ffffff",56,85,1,2);

    /* rosto: testa larga, queixo fino */
    forma(PELE,[[56,16],[34,20],[30,42],[33,58],[44,70],[56,76],[68,70],[79,58],[82,42],[78,20]]);
    forma("#efae8a",[[79,40],[79,54],[70,65],[58,74],[68,71],[78,60],[82,46]]);

    /* bochechas, nariz com argolinha e pintinha */
    oval("#f49f8b",39,60.5,3.6,2);oval("#f49f8b",73,60.5,3.6,2);p("#fcc9b8",38,60,2);p("#fcc9b8",73,60,2);
    p(SOM,55,58,3);p("#c97f62",54,57);p("#c97f62",58,57);p("#fbd9bb",56,54,1,3);p("#fff",54,58);
    p("#9a5a48",35,56);

    /* sobrancelhas marcadas */
    [0,1].forEach(function(l){var a=[[36.5,40],[41,36.4],[47,36.6],[51.5,39.6],[51,41.4],[46,39.4],[41,39.2]];if(cara==="feliz")a=a.map(function(q){return [q[0],q[1]-1.5]});reta(CABE,l?vira(a):a)});

    /* olhos grandes, amendoados, com delineado puxado */
    [0,1].forEach(function(l){
      function v(a){return l?vira(a):a}
      function q(cor,X,Y,w,h){p(cor,l?112-X-(w||1):X,Y,w,h)}
      if(cara==="pisca"||cara==="feliz"&&l){
        traco(ESC,v([[37,51],[43,cara==="feliz"?46:55],[50,51]]),2);if(cara==="pisca"){q(ESC,35,49,2);q(ESC,36,50,2)}else{q(ESC,35,50,2)}return}
      forma("#fffaf4",v([[37,48],[41,43],[47,43],[51,49],[49,55],[43,56.5],[38,54]]));
      oval("#7a4630",l?67.6:44.4,49.6,4.1,5.4);oval("#4a2618",l?67.6:44.4,48.4,3.6,4);oval("#1c0c10",l?67.6:44.4,49.4,2,2.8);
      p("#a9683f",l?66:43,53,3);
      p("#ffffff",l?65:42,46,2,3);p("#ffffff",l?69:46,52);
      traco(ESC,v([[36.5,49],[40,43.4],[46,42.4],[51.4,48]]),2.1);
      q(ESC,34,46,2);q(ESC,33,45,2);q(ESC,35,47,2);q(ESC,32,44);   // gatinho
      q("#b8765c",40,56,8);
    });

    /* boca */
    if(cara==="feliz"){forma("#7d2438",[[49,63],[56,64.5],[63,63],[61,69],[56,71],[51,69]]);p("#ffffff",51,64,10,2);oval("#ea7d86",56,69,2.6,1.3)}
    else{traco("#8f3644",[[50,64],[55,67],[62,63.4]],1.3);p("#cf6f72",53,67,6);p("#e59a92",54,68,4)}

    /* cabelo na frente: risca de lado, mechas emoldurando o rosto */
    forma(CAB,[[50,18],[41,22],[35,31],[33,42],[31,56],[25,64],[22,48],[23,28],[34,12],[52,8]]);
    forma(CAB,[[48,18],[60,20],[72,25],[78,36],[80,48],[82,57],[88,64],[90,46],[88,26],[78,12],[58,7],[46,10]]);
    traco(CABE,[[49,18],[41,23],[36,32],[33,43]],1.2);traco(CABE,[[49,18],[61,21],[72,27],[78,38]],1.2);
    [[[47,14],[37,18],[30,29],[28,42]],[[44,12],[34,16],[28,25]],[[54,13],[68,16],[79,26],[84,40]],[[60,11],[74,15],[82,24]]].forEach(function(a,i){traco(i%2?"#9a6244":CABL,a,1.3)});

    /* fone bege */
    traco(FONE,[[22,44],[20,22],[36,5],[56,4],[76,5],[92,22],[90,44]],4.2);traco(FONEL,[[22,30],[27,15],[42,6],[56,5]],1.1);traco(FONEE,[[90,30],[86,15],[72,8]],1.1);
    dos2(forma,FONE,[[17,38],[24,36],[29,42],[29,56],[24,62],[17,60],[13,54],[13,44]]);
    dos2(forma,FONEE,[[26,38],[30,44],[30,55],[26,61],[25,50]]);dos2(traco,FONEX,[[20,42],[18,49],[20,56]],1);p(FONEL,15,44,1,7);p(FONEL,16,42,1,3);

    var d=x.getImageData(0,0,W,AH).data,A=function(X,Y){return X>=0&&Y>=0&&X<W&&Y<AH&&d[(Y*W+X)*4+3]>0};
    x.fillStyle="#1d1226";for(var Y=0;Y<AH;Y++)for(var X=0;X<W;X++)if(!A(X,Y)&&(A(X-1,Y)||A(X+1,Y)||A(X,Y-1)||A(X,Y+1)))x.fillRect(X,Y,1,1);
    return k}

  var CARAS={};function rosto(q){return CARAS[q]||(CARAS[q]=desenha(q))}
  /* fundo de pôr do sol, em pixels maiores, desenhado uma vez só */
  var fundo=folha(56,60),f=fundo.getContext("2d");
  for(var y=0;y<60;y++)for(var x=0;x<56;x++){var d=Math.hypot(x-28,y-40)/40,g=Math.max(0,Math.min(4.99,5.2-d*4.4)),n=Math.floor(g);f.fillStyle=CORES[g-n>BAYER[(y&3)*4+(x&3)]?n+1:n];f.fillRect(x,y,1,1)}
  function pinta(c,t,calmo){
    var s=t%7,k=rosto(calmo?"normal":s>5.4&&s<6.6?"feliz":t%3.1<.16?"pisca":"normal");
    c.imageSmoothingEnabled=false;c.drawImage(fundo,0,0,W,H);
    c.drawImage(k,0,calmo?3:Math.sin(t*5)>0?2:4);
    function r(X,Y,w,h,cor){c.fillStyle=cor;c.fillRect(X,Y,w,h)}
    /* notinhas saindo do fone */
    if(!calmo)[[5,0],[103,1.6]].forEach(function(a){var u=((t+a[1])%3.2)/3.2,X=Math.round(a[0]+Math.sin(u*6)*2),Y=Math.round(40-u*34);if(u<.85){r(X,Y,1,6,"#4a1f9e");r(X-2,Y+5,3,2,"#4a1f9e");r(X,Y,3,1,"#4a1f9e");r(X+2,Y+1,1,1,"#4a1f9e")}});
    r(0,103,W,17,"#f2a5b5");r(0,102,W,2,"#8f4f80");r(0,104,W,1,"#ffe4e8");
    for(var i=0,q=calmo?0:Math.floor(t*9);i<14;i++){var h=1+Math.round(Math.abs(Math.sin((i+q)*1.4)*Math.cos((i+q)*.45))*4);r(i*8+2,112-h,4,h*2,"#cd7a98")}
  }
  return {w:W,h:H,pinta:pinta};
})();
