// 구형 브라우저(Chromium 63급)용: ES5 문법만 사용합니다. 좌표 단위는 m, x=동, z=남, y=위.
(function(){
'use strict';
/* ---------- 배치 데이터 ----------
   기존 탐방 지도의 관리자 수정 모드가 다시 만드는 places.json 을 그대로 읽습니다.
   파일로 직접 열었거나 읽지 못하면 이 파일 안에 들어 있는 배치(ROOMS, GRAPH)를 씁니다. */
var SRC=window.SRB_PLACES||'../components/explore/data/places.json',LOCAL='srb.explore.layoutEdits',raw='';
function localText(){try{return localStorage.getItem(LOCAL)||''}catch(e){return ''}}
function load(cb){if(location.protocol==='file:'){cb('');return}
 var x=new XMLHttpRequest(),done=false,end=function(v){if(!done){done=true;cb(v)}};
 try{x.open('GET',SRC+'?t='+Date.now());x.timeout=8000;x.onload=function(){end(x.status===200?x.responseText:'')};x.onerror=x.ontimeout=function(){end('')};x.send()}catch(e){end('')}}
function convert(text){
 var p=JSON.parse(text),rooms=[],g={n:{},e:[]},ed=null,by={};
 try{ed=JSON.parse(localText()||'null')}catch(e){}
 // 열쇠 없이 이 기기에만 저장한 이름·종류도 기존 지도와 똑같이 보여 줌
 if(ed&&ed.floors)Object.keys(ed.floors).forEach(function(f){['west','main'].forEach(function(w){['inner','outer'].forEach(function(s){((ed.floors[f][w]||{})[s]||[]).forEach(function(i){if(i.id)by[i.id]=i})})})});
 p.places.forEach(function(x){if(x.kind==='outdoor'||x.visible===false||!x.polygon||!x.node)return;
  var X=x.polygon.map(function(a){return a[0]}),Z=x.polygon.map(function(a){return a[1]}),i=by[x.id],n=x.label,c=x.category,m;
  if(i&&i.name){m=i.category==='classroom'&&/^(\d)-(\d+)$/.exec(i.name);n=m?m[1]+'학년 '+m[2]+'반':i.name}
  if(i&&i.category&&x.kind==='room')c=i.category;
  rooms.push({id:x.id,n:n,c:c,k:x.kind,f:x.floor,w:x.wing,r:[Math.min.apply(0,X),Math.min.apply(0,Z),Math.max.apply(0,X),Math.max.apply(0,Z)],d:x.door,node:x.node})});
 Object.keys(p.graph.floors).forEach(function(f){var v=p.graph.floors[f];v.nodes.forEach(function(n){g.n[n.id]=[+f,n.x,n.y]});v.edges.forEach(function(e){g.e.push([e[0],e[1],e[2],''])})});
 p.graph.vertical.forEach(function(v){g.e.push([v.a,v.b,v.cost,v.kind])});
 if(!rooms.length||!g.n[p.graph.kiosk.node])throw new Error('places.json 형식이 다릅니다');
 ROOMS=rooms;GRAPH=g;KIOSK=p.graph.kiosk}
load(function(v){if(v)try{convert(v);raw=v+localText()}catch(e){if(window.console)console.error(e)}boot()});

function boot(){
var FH=3.6,D=18,L1=104,WEND=74,ARCH=48;
var COL={classroom:'#f2c97d',office:'#8fb8dd',special:'#a9cf8c',care:'#f0a79a',service:'#d3cbc2',restroom:'#8fc4c4',lobby:'#fff1c9',stair:'#b9ab9c',ev:'#5a6470'};
var CAT={classroom:'교실',office:'교무실·행정',special:'특별실',care:'학생 지원',restroom:'화장실',service:'지원 공간'};
var OUT=[
 {id:'annex',n:'목련관',t:'1층 식생활관·조리실, 2층 강당',r:[132,70,162,92],h:9.5,path:[[56,18],[56,31],[122,31],[122,96],[136,96],[136,92]],s:['중앙현관 문으로 나갑니다','운동장을 오른쪽에 두고 정문 쪽으로 걷습니다','남쪽으로 돌면 목련관입니다']},
 {id:'field',n:'운동장',t:'건물 안쪽 마당',r:[21,31,102,104],h:0,path:[[56,18],[56,40]],s:['중앙현관 문으로 나가면 바로 앞입니다']},
 {id:'platform',n:'조회대',t:'중앙현관 옆',r:[63,18,74,28.4],h:1.5,path:[[56,18],[56,31],[66,31]],s:['중앙현관 문으로 나갑니다','바로 왼쪽에 있습니다']},
 {id:'fountain',n:'급수대',t:'운동장 북서쪽 모서리',r:[23,22.4,29,25.4],h:3,path:[[56,18],[56,29],[26,29],[26,26]],s:['중앙현관 문으로 나갑니다','오른쪽으로 건물을 따라 걷습니다','건물이 꺾이는 모서리에 있습니다']},
 {id:'east',n:'정문',t:'학교 동쪽',r:[171,20,177,32],h:4,path:[[56,18],[56,31],[172,31],[172,26]],s:['중앙현관 문으로 나갑니다','왼쪽으로 돌아 곧장 걸어갑니다']},
 {id:'north',n:'후문',t:'학교 북쪽',r:[64,-38,76,-34],h:3},
 {id:'archery',n:'양궁장',t:'교사 서편',r:[-22,20,-6,66],h:0},
 {id:'recycle',n:'분리수거장',t:'교사 서편',r:[-20,4,-8,13],h:3}];
var FAST=['1:room-1-1','2:room-2-6','1:room-1-3','2:room-2-5','3:room-3-6','4:room-4-6','4:room-4-11','3:room-3-9','0:annex','0:field']; // 자주 찾는 곳(층:실 id) - 이름을 바꿔도 유지됨
function $(s){return document.getElementById(s)}
function esc(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;')}
var byId={};ROOMS.forEach(function(r){r.key=r.f+':'+r.id;byId[r.key]=r});OUT.forEach(function(o){o.f=0;o.key='0:'+o.id;byId[o.key]=o});
var st={f:0,sel:null,ev:false,cat:null},view=null;
function listed(r){return r.k!=='stair'&&r.k!=='ev'&&r.k!=='lobby'}

/* ---------- 길찾기 ---------- */
var ADJ={};GRAPH.e.forEach(function(e){(ADJ[e[0]]=ADJ[e[0]]||[]).push([e[1],e[2],e[3]]);(ADJ[e[1]]=ADJ[e[1]]||[]).push([e[0],e[2],e[3]])});
function route(to,ev){
 var start=KIOSK.node,dist={},prev={},open=[start],i;dist[start]=0;
 while(open.length){var bi=0;for(i=1;i<open.length;i++)if(dist[open[i]]<dist[open[bi]])bi=i;
  var u=open.splice(bi,1)[0];if(u===to)break;
  (ADJ[u]||[]).forEach(function(e){if(e[2]&&e[2]!==(ev?'ev':'stair'))return;var d=dist[u]+e[1];
   if(dist[e[0]]===undefined||d<dist[e[0]]){if(open.indexOf(e[0])<0)open.push(e[0]);dist[e[0]]=d;prev[e[0]]=u}})}
 if(dist[to]===undefined)return null;
 var p=[to];while(p[0]!==start)p.unshift(prev[p[0]]);return p}
function lift(id){return /ev-ev/.test(id)?'엘리베이터':/central/.test(id)?'중앙계단':/corner/.test(id)?'꺾임 계단':/westMid/.test(id)?'서쪽 동 계단':/mainMid/.test(id)?'본관 동쪽 중간 계단':'동쪽 끝 계단'}
function leg(a,b,first){ // 같은 층에서 a -> b 방향 설명
 var aw=a[2]>10&&a[1]<=10,bw=b[2]>10&&b[1]<=10;
 if(aw&&bw)return Math.abs(b[2]-a[2])<4?'':b[2]>a[2]?'복도를 따라 남쪽 끝 방향으로 갑니다':'복도를 따라 본관 방향으로 갑니다';
 if(aw)return '복도를 따라 본관 쪽으로 꺾어 갑니다';
 var W=first?'왼쪽':'서쪽',E=first?'오른쪽':'동쪽';
 if(bw)return W+' 복도 끝에서 꺾어 서쪽 동으로 갑니다';
 var dx=b[1]-a[1];return Math.abs(dx)<4?'':(dx<0?W:E)+' 복도로 갑니다'}
function steps(p,name){
 var o=[],i=0,N=GRAPH.n;
 while(i<p.length){var j=i,f=N[p[i]][0];while(j+1<p.length&&N[p[j+1]][0]===f)j++;
  var t=leg(N[p[i]],N[p[j]],i===0);if(t)o.push(t);
  if(j+1<p.length){var k=j+1;while(k+1<p.length&&N[p[k+1]][0]!==N[p[k]][0])k++;
   o.push(lift(p[j])+(/ev-ev/.test(p[j])?'로 ':'으로 ')+N[p[k]][0]+'층까지 올라갑니다');i=k}
  else i=j+1}
 o.push('‘'+name+'’에 도착합니다');return o}

/* ---------- 패널 ---------- */
function btn(r,sub){return '<button data-k="'+esc(r.key)+'">'+esc(r.n)+(sub?'<small>'+esc(sub)+'</small>':'')+'</button>'}
function where(r){return r.f?r.f+'층 '+(r.w==='west'?'서쪽 동':'본관'):r.t}
function panel(){
 var h='',fl='';
 [0,4,3,2,1].forEach(function(f){fl+='<button data-f="'+f+'" aria-pressed="'+(st.f===f&&!(st.sel&&!st.sel.f&&f))+'">'+(f?f+'층':'전체')+'</button>'});
 $('floors').innerHTML=fl;
 if(st.sel){var r=st.sel,s=null;
  h='<button class="back" data-back="1">← 뒤로</button><h2>'+esc(r.n)+'</h2><p>'+esc(where(r))+(CAT[r.c]?' · '+CAT[r.c]:'')+'</p>';
  if(r.f>1)h+='<div class="seg"><button data-ev="0" aria-pressed="'+!st.ev+'">계단으로</button><button data-ev="1" aria-pressed="'+st.ev+'">엘리베이터로</button></div>';
  if(r.f){var p=route(r.node,st.ev&&r.f>1);if(p)s=steps(p,r.n)}else s=r.s;
  if(s)h+='<h3>지금 계신 중앙현관에서</h3><ol>'+s.map(function(x){return '<li>'+esc(x)+'</li>'}).join('')+'</ol>';
 }else if(st.cat){
  h='<button class="back" data-back="1">← 뒤로</button><h2>'+CAT[st.cat]+'</h2>';
  [1,2,3,4].forEach(function(f){var l=ROOMS.filter(function(r){return r.f===f&&r.c===st.cat&&listed(r)});
   if(l.length)h+='<h3>'+f+'층</h3><div class="g">'+l.map(function(r){return btn(r,r.w==='west'?'서쪽 동':'본관')}).join('')+'</div>'});
 }else if(st.f){
  h='<h2>'+st.f+'층</h2><p>방을 누르면 가는 길이 나옵니다</p>';
  [['main','본관'],['west','서쪽 동']].forEach(function(w){var l=ROOMS.filter(function(r){return r.f===st.f&&r.w===w[0]&&listed(r)});
   h+='<h3>'+w[1]+'</h3><div class="g">'+l.map(function(r){return btn(r)}).join('')+'</div>'});
 }else{
  h='<h2>어디를 찾으세요?</h2><h3>자주 찾는 곳</h3><div class="g">';
  FAST.forEach(function(k){var r=byId[k];if(r)h+=btn(r,r.f?where(r):r.t)});
  h+='</div><h3>종류로 찾기</h3><div class="g">'+Object.keys(CAT).map(function(c){return '<button data-c="'+c+'">'+CAT[c]+'</button>'}).join('')+'</div><h3>학교 바깥</h3><div class="g">';
  OUT.forEach(function(o){if(FAST.indexOf(o.key)<0)h+=btn(o,o.t)});h+='</div>'}
 $('body').innerHTML=h;$('body').scrollTop=0}
function go(n){for(var k in n)st[k]=n[k];panel();if(view)view.update()}
function pick(r){if(r)go({sel:r,f:r.f,cat:r.f?null:st.cat})}
$('panel').addEventListener('click',function(e){var b=e.target;while(b&&b.nodeName!=='BUTTON')b=b.parentNode===document?null:b.parentNode;if(!b)return;
 var g=function(k){return b.getAttribute('data-'+k)};
 if(g('f')!==null)go({f:+g('f'),sel:null,cat:null});else if(g('k'))pick(byId[g('k')]);else if(g('c'))go({cat:g('c')});
 else if(g('ev'))go({ev:g('ev')==='1'});else if(g('back'))go(st.sel?{sel:null}:{cat:null})});
function reset(){go({f:0,sel:null,cat:null,ev:false})}
$('home').onclick=function(){spin(false);reset()};
var spinning=false;function spin(v){spinning=v;$('spin').setAttribute('aria-pressed',v);if(view)view.spin(v)}
$('spin').onclick=function(){spin(!spinning)};
// 90초 동안 아무도 만지지 않으면 첫 화면으로 돌아가 천천히 회전
var last=Date.now(),idle=false;
['pointerdown','touchstart','mousedown','keydown','wheel'].forEach(function(t){document.addEventListener(t,function(){last=Date.now();if(idle){idle=false;spin(false)}},true)});
setInterval(function(){if(!idle&&Date.now()-last>90000){idle=true;reset();spin(true)}},5000);
// 하루 종일 켜 둔 화면도 관리자가 고치면 따라가도록, 쉬는 동안 5분마다 바뀐 배치를 확인
setInterval(function(){if(idle&&raw)load(function(v){if(idle&&v&&v+localText()!==raw){try{JSON.parse(v)}catch(e){return}location.reload()}})},300000);

/* ---------- 3D ---------- */
function make(){
 var T=THREE,cv=$('cv'),stage=$('stage');
 var ren=new T.WebGLRenderer({canvas:cv,antialias:true,alpha:true});
 var ratio=Math.min(window.devicePixelRatio||1,1.5);ren.setPixelRatio(ratio);
 var sc=new T.Scene(),cam=new T.PerspectiveCamera(32,1,2,1500),oc=new T.OrbitControls(cam,cv);
 oc.maxPolarAngle=1.35;oc.minPolarAngle=.12;oc.enableDamping=false;oc.autoRotateSpeed=.6;oc.rotateSpeed=.6;oc.screenSpacePanning=false;
 sc.add(new T.HemisphereLight(0xffffff,0xcbb596,.72));var sun=new T.DirectionalLight(0xfff2dc,.55);sun.position.set(60,110,120);sc.add(sun);

 // 상자들을 하나의 메시로 합치는 도구
 function Batch(){this.p=[];this.n=[];this.c=[];this.i=[]}
 Batch.prototype.geo=function(g,col,x,y,z){var c=new T.Color(col),P=g.attributes.position,N=g.attributes.normal,b=this.p.length/3,k;
  for(k=0;k<P.count;k++){this.p.push(P.getX(k)+x,P.getY(k)+y,P.getZ(k)+z);this.n.push(N.getX(k),N.getY(k),N.getZ(k));this.c.push(c.r,c.g,c.b)}
  if(g.index)for(k=0;k<g.index.count;k++)this.i.push(b+g.index.getX(k));else for(k=0;k<P.count;k++)this.i.push(b+k)};
 Batch.prototype.box=function(x0,y0,z0,x1,y1,z1,col){this.geo(new T.BoxGeometry(x1-x0,y1-y0,z1-z0),col,(x0+x1)/2,(y0+y1)/2,(z0+z1)/2)};
 var mat=new T.MeshLambertMaterial({vertexColors:true});
 Batch.prototype.mesh=function(){var g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(this.n,3));g.setAttribute('color',new T.Float32BufferAttribute(this.c,3));g.setIndex(this.p.length/3>65535?new T.Uint32BufferAttribute(this.i,1):new T.Uint16BufferAttribute(this.i,1));return new T.Mesh(g,mat)};
 function canvas(w,h,fn){var c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'));var t=new T.CanvasTexture(c);t.anisotropy=Math.min(4,ren.capabilities.getMaxAnisotropy());return t}

 // 땅: 그림 한 장에 운동장, 길, 화단, 그림자를 모두 그림
 var GX=-30,GZ=-42,GW=216,GH=158,OUTL=[[0,0],[L1,0],[L1,D],[D,D],[D,WEND],[0,WEND]];
 var tex=canvas(2048,1498,function(g){var k=2048/GW;g.scale(k,k);g.translate(-GX,-GZ);
  function R(c,x,z,w,h){g.fillStyle=c;g.fillRect(x,z,w,h)}
  R('#7fae5c',GX,GZ,GW,GH);R('#c9c2b8',-4,-10,182,122);R('#c9c2b8',64,-42,12,40);
  R('#dcc9a0',21,21,82,84);
  g.strokeStyle='#fff';g.lineWidth=.35;for(var i=0;i<4;i++){var r=18+i*2.4;g.beginPath();g.arc(61.5,43.5,r,Math.PI,0);g.lineTo(61.5+r,81.5);g.arc(61.5,81.5,r,0,Math.PI);g.closePath();g.stroke()}
  g.strokeRect(46,40,31,45);g.beginPath();g.moveTo(46,62.5);g.lineTo(77,62.5);g.stroke();g.beginPath();g.arc(61.5,62.5,5,0,7);g.stroke();
  R('#b0715a',18,18,86,4.6);R('#b0715a',18,18,4.6,56);R('#b0715a',104,24,70,7);
  R('#6f9f4c',18,106,146,5);R('#6f9f4c',168,36,6,72);
  R('#8dbb66',-22,20,16,46);g.strokeStyle='rgba(255,255,255,.8)';for(i=0;i<5;i++){g.beginPath();g.moveTo(-20+i*3,24);g.lineTo(-20+i*3,64);g.stroke()}
  g.fillStyle='rgba(48,34,40,.30)';function sh(P,h){var ox=-h*.45,oz=-h*.8;g.beginPath();P.forEach(function(a,q){var b=P[(q+1)%P.length],Q=[a,b,[b[0]+ox,b[1]+oz],[a[0]+ox,a[1]+oz]],s=0;Q.forEach(function(u,w){var v=Q[(w+1)%4];s+=u[0]*v[1]-v[0]*u[1]});if(s<0)Q.reverse();Q.forEach(function(u,w){w?g.lineTo(u[0],u[1]):g.moveTo(u[0],u[1])});g.closePath()});g.fill()}
  sh(OUTL,14.5);sh([[132,70],[162,70],[162,92],[132,92]],9.5)});
 var gm=new T.Mesh(new T.PlaneGeometry(GW,GH),new T.MeshBasicMaterial({map:tex}));gm.rotation.x=-Math.PI/2;gm.position.set(GX+GW/2,0,GZ+GH/2);sc.add(gm);
 var S=new Batch();S.box(GX,-3,GZ,GX+GW,-.1,GZ+GH,'#8a6b4e');

 // 외벽 한 칸(기둥 + 창) 그림
 function wall(base){return canvas(256,192,function(g){g.fillStyle=base;g.fillRect(0,0,256,192);
  for(var y=0;y<192;y+=8)for(var x=(y/8%2)*10-10;x<256;x+=20){var v=(x*7+y*13)%5;g.fillStyle='rgba('+(v<2?'60,15,8':'255,190,160')+','+(.05+v*.02)+')';g.fillRect(x,y,18,6)}
  g.fillStyle='rgba(60,15,8,.28)';g.fillRect(0,0,6,192);g.fillStyle='rgba(255,170,140,.22)';g.fillRect(6,0,16,192);
  g.fillStyle='#efeae2';g.fillRect(42,38,196,112);g.fillRect(36,28,208,12);g.fillStyle='#7fa3b8';g.fillRect(50,46,180,96);
  g.fillStyle='#a9c6d4';g.fillRect(50,46,180,30);g.fillStyle='#efeae2';[93,137,181].forEach(function(x){g.fillRect(x,46,6,96)});g.fillRect(50,76,180,6)})}
 var wt=wall('#a14a34');wt.wrapS=wt.wrapT=T.RepeatWrapping;var wm=new T.MeshLambertMaterial({map:wt,side:T.DoubleSide});
 function shell(P,y,h){var p=[],n=[],u=[],ix=[];P.forEach(function(a,i){var b=P[(i+1)%P.length],dx=b[0]-a[0],dz=b[1]-a[1],L=Math.sqrt(dx*dx+dz*dz),q=p.length/3,U=Math.max(1,Math.round(L/5.2)),nx=dz/L,nz=-dx/L;
   p.push(a[0],y,a[1],b[0],y,b[1],b[0],y+h,b[1],a[0],y+h,a[1]);for(var k=0;k<4;k++)n.push(nx,0,nz);u.push(0,0,U,0,U,1,0,1);ix.push(q,q+2,q+1,q,q+3,q+2)});
  var g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.setIndex(ix);return new T.Mesh(g,wm)}

 var FL=[];
 for(var f=1;f<=4;f++){(function(f){
  var grp=new T.Group(),y=(f-1)*FH,end=f===4?ARCH:WEND,B=new Batch(),I=new Batch(),out=f===4?[[0,0],[L1,0],[L1,D],[D,D],[D,ARCH],[0,ARCH]]:OUTL;
  var ow=shell(out,0,FH);grp.add(ow);
  B.box(0,0,0,L1,.18,D,'#e9dfd0');B.box(0,0,D,D,.18,end,'#e9dfd0');
  var H=1.35,W='#fffaf2';
  function wl(x0,z0,x1,z1){I.box(x0-.1,.18,z0-.1,x1+.1,H,z1+.1,W)}
  var EX='#a14a34';[[0,0,L1,0],[L1,0,L1,D],[D,D,L1,D],[D,D,D,end],[0,end,D,end],[0,0,0,end]].forEach(function(e){I.box(e[0]-.2,.18,e[1]-.2,e[2]+.2,H+.1,e[3]+.2,EX)});
  ROOMS.forEach(function(r){if(r.f!==f)return;var a=r.r,i,j,cx=(a[0]+a[2])/2,cz=(a[1]+a[3])/2;
   I.box(a[0],.18,a[1],a[2],.26,a[3],COL[r.k==='stair'||r.k==='ev'?r.k:r.c]||'#ddd');
   if(r.k!=='lobby'){wl(a[0],a[1],a[0],a[3]);wl(a[2],a[1],a[2],a[3]);wl(a[0],a[1],a[2],a[1]);wl(a[0],a[3],a[2],a[3]);
    if(r.d){var ver=Math.abs(r.d[0]-a[0])<.1||Math.abs(r.d[0]-a[2])<.1;I.box(r.d[0]-(ver?.16:.6),.2,r.d[1]-(ver?.6:.16),r.d[0]+(ver?.16:.6),H+.04,r.d[1]+(ver?.6:.16),'#7a4a2b')}}
   if(r.k==='stair'){var v=a[3]-a[1]>a[2]-a[0];for(i=0;i<7;i++){var q=.3+i*.2;if(v)I.box(a[0]+.4,.2,a[1]+.8+i*(a[3]-a[1]-1.6)/7,a[2]-.4,q+.2,a[1]+.8+(i+1)*(a[3]-a[1]-1.6)/7,i%2?'#d8ccbe':'#c6b8a8');else I.box(a[0]+.8+i*(a[2]-a[0]-1.6)/7,.2,a[1]+.4,a[0]+.8+(i+1)*(a[2]-a[0]-1.6)/7,q+.2,a[3]-.4,i%2?'#d8ccbe':'#c6b8a8')}}
   else if(r.k==='ev')I.box(a[0]+.6,.2,a[1]+1.2,a[2]-.6,1.7,a[3]-1.2,'#39424d');
   else if(r.c==='classroom')for(i=0;i<4;i++)for(j=0;j<4;j++){var ux=a[0]+(a[2]-a[0])*(i+1)/5,uz=a[1]+(a[3]-a[1])*(j+1.3)/5.4;I.box(ux-.4,.26,uz-.3,ux+.4,.8,uz+.3,'#b9813f')}
   else if(/도서관/.test(r.n))for(i=a[0]+2;i<a[2]-1;i+=2.4)I.box(i,.26,a[1]+1.5,i+.7,1.25,a[3]-1.5,'#8a5a35');
   else if(r.c==='special'&&a[2]-a[0]>4)for(i=0;i<2;i++)for(j=0;j<2;j++){var sx=a[0]+(a[2]-a[0])*(i*2+1)/4,sz=a[1]+(a[3]-a[1])*(j*2+1)/4;I.box(sx-1,.26,sz-.6,sx+1,.85,sz+.6,'#6f9b57')}
   else if(r.c==='restroom')for(i=a[0]+.8;i<a[2]-.8;i+=1.3)I.box(i,.26,a[1]+.4,i+.12,1.25,a[1]+2.2,'#dff0f0')});
  var im=I.mesh();im.visible=false;grp.add(B.mesh(),im);
  grp.position.y=y;sc.add(grp);FL.push({g:grp,shell:ow,inn:im,y:y,k:1})})(f)}
 // 지붕
 var RB=new Batch(),y4=4*FH,y3=3*FH;
 RB.box(-.3,y4,-.3,L1+.3,y4+.3,D+.3,'#b9b4a8');RB.box(-.3,y4,D,D+.3,y4+.3,ARCH+.3,'#b9b4a8');
 [[0,0,L1,0],[L1,0,L1,D],[D,D,L1,D],[D,D,D,ARCH],[0,ARCH,D,ARCH],[0,0,0,ARCH]].forEach(function(e){RB.box(e[0]-.3,y4+.3,e[1]-.3,e[2]+.3,y4+1,e[3]+.3,'#e6ddd0')});
 RB.box(10.5,y4,11.5,17.8,y4+3.4,19.2,'#93402c');RB.box(10.2,y4+3.4,11.2,18.1,y4+3.8,19.5,'#e6ddd0');
 RB.box(54,y4,1.5,58,y4+2.6,6.5,'#93402c');[34,42,72,86].forEach(function(x){RB.box(x,y4+.3,4,x+3,y4+1.5,6.5,'#d4d8da')});
 var roof4=RB.mesh();sc.add(roof4);
 var AB=new Batch();AB.box(-.2,y3,ARCH,D+.2,y3+.5,WEND+.2,'#e2d3b5');
 (function(){var g=new T.CylinderGeometry(D/2+.4,D/2+.4,WEND-ARCH,24,1,false,-Math.PI/2,Math.PI);g.rotateX(-Math.PI/2);g.scale(1,.47,1);g.computeVertexNormals();
  AB.geo(g,'#4f8fc6',D/2,y3+.5,(WEND+ARCH)/2);for(var z=ARCH+1.5;z<WEND;z+=2.4){var r=new T.CylinderGeometry(D/2+.55,D/2+.55,.25,24,1,false,-Math.PI/2,Math.PI);r.rotateX(-Math.PI/2);r.scale(1,.475,1);AB.geo(r,'#7db2de',D/2,y3+.5,z)}})();
 var arch=AB.mesh();arch.material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});sc.add(arch);
 // 학교 이름 간판(서쪽 동 끝, 운동장 쪽)
 var sg=new T.Mesh(new T.PlaneGeometry(17,1.7),new T.MeshBasicMaterial({transparent:true,map:canvas(1024,102,function(g){g.fillStyle='#fff6e4';g.font='bold 88px "Malgun Gothic","Noto Sans KR",sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('서라벌여자중학교',512,54)})}));
 sg.rotation.y=Math.PI/2;sg.position.set(D+.35,2*FH-.02,61);sc.add(sg);

 // 현관, 조회대, 나무, 별동 등
 S.box(49.5,3.3,D,62.5,4.7,22.6,'#4a4e55');S.box(49.8,3.5,22.55,62.2,4.5,22.75,'#f4f1ea');
 [51.7,60.3].forEach(function(x){S.geo(new T.CylinderGeometry(.4,.4,3.3,12),'#ffffff',x,1.65,21.9)});
 S.box(51.8,0,D,60.2,.3,24,'#bdb8b0');S.box(51.8,.3,D,60.2,.55,23,'#cbc6bd');
 S.box(54,.5,D-.05,58,3.1,D+.15,'#3c5666');[45.5,72.5].forEach(function(c,i){i?S.box(70.8,0,D,74.2,2.7,D+.15,'#3c5666'):S.box(D,0,44,D+.15,2.7,47.2,'#3c5666')});S.box(D,2.9,42.5,D+2.4,3.3,48.5,'#4a4e55');
 S.box(63,0,20,74,1.3,26,'#a9a59e');for(var q=0;q<4;q++)S.box(64,0,26+q*.6,68,1.3-q*.32,26.6+q*.6,'#bcb8b0');
 function rail(x0,z0,x1,z1){S.box(x0,2.2,z0,x1+.1,2.3,z1+.1,'#e4e8ea');var n=Math.max(1,Math.round((x1-x0+z1-z0)/1.6));for(var i=0;i<=n;i++){var x=x0+(x1-x0)*i/n,z=z0+(z1-z0)*i/n;S.box(x,1.3,z,x+.1,2.2,z+.1,'#e4e8ea')}}
 rail(68,25.8,73.8,25.8);rail(73.8,20,73.8,25.8);rail(63.1,20,63.1,25.8);
 var i;for(i=20.5;i<104;i+=3.2)if(i<48||i>76)S.box(i,0,18.7,i+2.6,.9,20.1,'#4f8a3c');for(i=22;i<73;i+=3.2)if(i<41||i>49)S.box(18.7,0,i,20.1,.9,i+2.6,'#4f8a3c');
 function pine(x,z,s){S.geo(new T.CylinderGeometry(.25*s,.35*s,2.2*s,6),'#6b4a30',x,1.1*s,z);[[2.3,2.4,2],[1.8,2,3.3],[1.2,1.8,4.6]].forEach(function(c){S.geo(new T.ConeGeometry(c[0]*s,c[1]*s,8),'#3d7a3f',x,(c[2]+.6)*s,z)})}
 function tree(x,z,s){S.geo(new T.CylinderGeometry(.3*s,.4*s,2.6*s,6),'#6b4a30',x,1.3*s,z);S.geo(new T.IcosahedronGeometry(2.4*s,1),'#6fae4a',x,4*s,z)}
 [[47.3,21],[43.5,21.4],[78,21],[84,21.3],[95,21],[21.4,28],[21.4,37],[21.4,56],[21.4,68]].forEach(function(a){pine(a[0],a[1],.85)});
 for(i=22;i<128;i+=8)tree(i,108.5,.9+(i%3)*.12);for(i=40;i<108;i+=8)tree(171,i,.9+(i%3)*.12);
 for(i=-18;i<60;i+=9)tree(i,-28-(i%4),1.1);for(i=84;i<176;i+=9)tree(i,-26-(i%5),1.1);for(i=76;i<110;i+=9)tree(-16,i,1.1);
 // 급수대
 S.box(24,0,23.3,28,1,24.5,'#b8bcbf');[[23.3,22.6],[28.6,22.6],[23.3,25.1],[28.6,25.1]].forEach(function(a){S.box(a[0],0,a[1],a[0]+.15,2.8,a[1]+.15,'#8a9296')});S.box(23,2.8,22.3,29,3,25.5,'#4e8f78');
 // 정문, 후문, 분리수거장, 양궁 과녁
 [19.5,31].forEach(function(z){S.box(173,0,z,175,4,z+1.8,'#a14a34');S.box(172.8,4,z-.2,175.2,4.4,z+2,'#efe6d8')});
 [62.5,76].forEach(function(x){S.box(x,0,-37,x+1.6,3.2,-35.4,'#a14a34');S.box(x-.2,3.2,-37.2,x+1.8,3.5,-35.2,'#efe6d8')});
 S.box(-20,0,4,-8,.3,13,'#a8a8a4');['#4f8fc6','#6fae4a','#e0a93b'].forEach(function(c,k){S.box(-19+k*3.6,.3,6,-16.2+k*3.6,2.2,9,c)});S.box(-20,3,4,-8,3.2,13,'#7d8a90');S.box(-20,0,4,-19.8,3,4.2,'#666');S.box(-8.2,0,4,-8,3,4.2,'#666');S.box(-20,0,12.8,-19.8,3,13,'#666');S.box(-8.2,0,12.8,-8,3,13,'#666');
 for(i=0;i<4;i++){S.box(-19.6+i*3.6,.6,21,-17.6+i*3.6,2.6,21.3,'#f6f0e2');S.box(-19.1+i*3.6,1.1,21.3,-18.1+i*3.6,2.1,21.4,'#d23c30')}
 // 목련관
 var AX=shell([[132,70],[162,70],[162,92],[132,92]],0,FH);sc.add(AX);var A2=shell([[132,70],[162,70],[162,92],[132,92]],FH,5);sc.add(A2);
 S.box(131.6,8.6,69.6,162.4,9.3,92.4,'#e6ddd0');S.box(133,9.3,71,161,9.8,91,'#4f8fc6');S.box(133.5,3,92,139.5,3.4,94.5,'#4a4e55');S.box(134.5,0,92,138.5,2.9,92.15,'#3c5666');
 sc.add(S.mesh());

 // 선택한 방 표시 + 현 위치 + 경로
 var hi=new T.Mesh(new T.BoxGeometry(1,1,1),new T.MeshBasicMaterial({color:0xd8342a,transparent:true,opacity:.62,depthWrite:false}));hi.visible=false;sc.add(hi);
 var me=new T.Mesh(new T.ConeGeometry(1.1,2.6,16),new T.MeshBasicMaterial({color:0x1c5f9c,depthTest:false,transparent:true}));me.rotation.x=Math.PI;me.position.set(KIOSK.x,2.4,KIOSK.y);me.renderOrder=9;sc.add(me);
 var rg=new T.Group();sc.add(rg);var rm=new T.MeshBasicMaterial({color:0x1573d1,depthTest:false,transparent:true}),rl=new T.MeshBasicMaterial({color:0x1573d1,depthTest:false,transparent:true,opacity:.35}),pts=[],grow=1,total=0;
 function setPath(P){while(rg.children.length){rg.children[0].geometry.dispose();rg.remove(rg.children[0])}pts=[];total=0;
  for(var i=1;i<P.length;i++){var a=new T.Vector3(P[i-1][0],P[i-1][1],P[i-1][2]),b=new T.Vector3(P[i][0],P[i][1],P[i][2]),L=a.distanceTo(b);if(L<.05)continue;var rq=st.f>1&&Math.min(a.y,b.y)<(st.f-1)*FH?rl:rm; // 아래층 구간은 흐리게
  
   var m=new T.Mesh(new T.BoxGeometry(.8,.25,1),rq);m.renderOrder=8;m.position.copy(a);m.lookAt(b);var jn=new T.Mesh(new T.SphereGeometry(.5,10,8),rq);jn.renderOrder=8;jn.position.copy(b);rg.add(m,jn);pts.push({m:m,j:jn,a:a,b:b,s:total,L:L});total+=L}}
 function drawPath(k){pts.forEach(function(s){var t=Math.max(0,Math.min(1,(k*total-s.s)/s.L));s.m.visible=t>0;s.j.visible=t>=1;if(t>0){s.m.scale.z=s.L*t;s.m.position.lerpVectors(s.a,s.b,t/2)}})}

 /* 라벨 */
 var LB=[],box=$('labels'),v3=new T.Vector3();
 function lab(t,cls,x,y,z,ref,pr,cpl){var e=document.createElement('div');e.className=cls;e.textContent=t;if(cpl&&t.length>cpl){e.className+=' nw';e.style.width=(cpl*1.02+.5)+'em'}box.appendChild(e);LB.push({e:e,x:x,y:y,z:z,ref:ref,pr:pr,w:0,h:0})}
 function labels(){box.innerHTML='';LB=[];var s=st.sel;
  if(st.f){ROOMS.forEach(function(r){if(r.f!==st.f)return;if(r.k==='lobby'&&st.f===1)return;var a=r.r,on=r===s,n=r.k==='stair'?(r.id==='stair-centralStair'?'중앙계단':'계단'):r.k==='ev'?'EV':r.n.replace(/^(\d)학년 (\d)반$/,'$1-$2');
    lab(n,'rm'+(on?' on':''),(a[0]+a[2])/2,(r.f-1)*FH+1.5,(a[1]+a[3])/2,r,on?99:r.k==='stair'?1:r.c==='classroom'||r.c==='office'?5:r.c==='service'?2:4,on?0:r.w==='west'?5:Math.max(2,Math.floor(((a[2]-a[0])*stage.clientWidth/138-7)/14)))}); // 방 너비에 맞춰 줄바꿈
  }else{lab('본관','big',84,y4+3,9,{go:1},6);lab('서쪽 동','big',9,y4+4,36,{go:1},6);OUT.forEach(function(o){lab(o.n,'big'+(o===s?' on':''),(o.r[0]+o.r[2])/2,o.h+1.5,(o.r[1]+o.r[3])/2,o,o===s?99:o.id==='annex'||o.id==='east'?5:3)})}
  if(st.f<=1||s)lab('현 위치','me',KIOSK.x,st.f?1:4.2,st.f?25:KIOSK.y,null,98);
  LB.forEach(function(l){l.w=l.e.offsetWidth;l.h=l.e.offsetHeight});LB.sort(function(a,b){return b.pr-a.pr})}
 function place(){var W=stage.clientWidth,H=stage.clientHeight,used=[],g=st.f?7:-3;LB.forEach(function(l){v3.set(l.x,l.y,l.z).project(cam);var x=(v3.x+1)/2*W-l.w/2,y=(1-v3.y)/2*H-l.h/2,ok=v3.z<1&&x>-l.w&&x<W&&y>-l.h&&y<H;
   if(ok&&l.pr<98)for(var i=0;i<used.length;i++){var u=used[i];if(x<u[0]+u[2]-g&&x+l.w-g>u[0]&&y<u[1]+u[3]-g&&y+l.h-g>u[1]){ok=false;break}}
   if(ok)used.push([x,y,l.w,l.h]);l.rx=ok?x:null;l.ry=y;l.e.style.visibility=ok?'visible':'hidden';if(ok)l.e.style.transform='translate('+Math.round(x)+'px,'+Math.round(y)+'px)'})}

 /* 카메라 */
 function fit(b,az,pol){var W=stage.clientWidth,H=stage.clientHeight,t=Math.tan(cam.fov*Math.PI/360),n=new T.Vector3().setFromSphericalCoords(1,pol,az),r=new T.Vector3(Math.cos(az),0,-Math.sin(az)),u=n.clone().cross(r),c=new T.Vector3((b[0]+b[3])/2,(b[1]+b[4])/2,(b[2]+b[5])/2),d,k,it;
  for(it=0;it<5;it++){d=0;var P=[],e=[9,-9,9,-9];for(k=0;k<8;k++){var q=new T.Vector3(b[k&1?3:0],b[k&2?4:1],b[k&4?5:2]).sub(c);P.push(q);d=Math.max(d,Math.abs(q.dot(r))/(t*W/H)*1.08+q.dot(n),Math.abs(q.dot(u))/t*1.2+q.dot(n))}
   P.forEach(function(q){var z=d-q.dot(n),x=q.dot(r)/z,y=q.dot(u)/z;e=[Math.min(e[0],x),Math.max(e[1],x),Math.min(e[2],y),Math.max(e[3],y)]});c.addScaledVector(r,(e[0]+e[1])/2*d).addScaledVector(u,(e[2]+e[3])/2*d)}
  return{t:c,p:n.multiplyScalar(d).add(c),d:d}}
 var an=null,calm=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
 function target(){var s=st.sel;if(s&&!s.f){var a=s.r;return fit([Math.min(a[0],40),0,Math.min(a[1],8),Math.max(a[2],66),10,Math.max(a[3],40)],.25,.85)}
  if(st.f)return fit([0,(st.f-1)*FH,0,L1,(st.f-1)*FH+2,st.f===4?ARCH+3:WEND],0,.62);
  return fit([-14,0,-8,172,12,104],.42,.98)}
 function update(){var s=st.sel,f=st.f;
  if(s&&s.f){var a=s.r;hi.visible=true;hi.scale.set(a[2]-a[0]-.1,1.7,a[3]-a[1]-.1);hi.position.set((a[0]+a[2])/2,(s.f-1)*FH+1.1,(a[1]+a[3])/2);
   var p=route(s.node,st.ev&&f>1);setPath(p?[[KIOSK.x,1,KIOSK.y]].concat(p.map(function(n){var g=GRAPH.n[n];return[g[1],(g[0]-1)*FH+1,g[2]]})):[])}
  else{hi.visible=false;setPath(s&&s.path?[[KIOSK.x,1,KIOSK.y]].concat(s.path.map(function(q){return[q[0],.8,q[1]]})):[])}
  FL.forEach(function(F,i){F.shell.visible=!(f===i+1);F.inn.visible=f===i+1;F.from=F.g.position.y;F.to=F.y+(f&&i+1>f?55:0);if(!(f&&i+1>f))F.g.visible=true});
  roof4.userData.from=roof4.position.y;roof4.userData.to=f?70:0;arch.userData.from=arch.position.y;arch.userData.to=f&&f<4?70:0;if(!f)roof4.visible=true;if(!f||f===4)arch.visible=true;
  sg.visible=!f||f>2;me.visible=f<=1||!!s;
  labels();var o=target();oc.minDistance=o.d*.15;oc.maxDistance=o.d*1.5;
  an={t0:performance.now(),p0:cam.position.clone(),c0:oc.target.clone(),o:o,ms:calm?1:900,g:calm?1:1400};drawPath(0);wake()}
 function step(now){var k=Math.min(1,(now-an.t0)/an.ms),e=k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2,up=calm?1:k*k;
  if(!an.free){cam.position.lerpVectors(an.p0,an.o.p,e);oc.target.lerpVectors(an.c0,an.o.t,e);cam.lookAt(oc.target)}
  FL.forEach(function(F){F.g.position.y=F.from+(F.to-F.from)*(F.to>F.from?up:e)});[roof4,arch].forEach(function(m){m.position.y=m.userData.from+(m.userData.to-m.userData.from)*(m.userData.to>m.userData.from?up:e)});
  if(k>=1){FL.forEach(function(F){if(F.to>F.y)F.g.visible=false});roof4.visible=roof4.userData.to===0;arch.visible=arch.userData.to===0;
   var g=Math.min(1,(now-an.t0-an.ms)/an.g);drawPath(pts.length?g:0);if(g>=1||!pts.length)an=null}}
 var raf=0,prev=0,slow=0;function wake(){if(!raf)raf=requestAnimationFrame(tick)}
 function tick(now){raf=0;var dt=now-prev;prev=now;
  if(dt<500){slow=dt>50?slow+1:Math.max(0,slow-1);if(slow>10&&ratio>.6){ratio*=.8;ren.setPixelRatio(ratio);size();slow=0}} // 느린 기기에서는 해상도를 자동으로 낮춤
  if(an)step(now);if(oc.autoRotate&&!an)oc.update();ren.render(sc,cam);place();if(an||oc.autoRotate)wake()}
 function size(){ren.setSize(stage.clientWidth,stage.clientHeight,false);cam.aspect=stage.clientWidth/stage.clientHeight;cam.updateProjectionMatrix()}
 oc.addEventListener('change',wake);oc.addEventListener('start',function(){if(an)an.free=true;if(spinning)spin(false)});
 window.addEventListener('resize',function(){size();update()});

 /* 누르기 */
 var dn=null,n=0,ray=new T.Raycaster(),hit=new T.Vector3();
 cv.addEventListener('pointerdown',function(e){n++;dn=n>1?null:[e.clientX,e.clientY]});
 window.addEventListener('pointercancel',function(){n=0;dn=null});
 window.addEventListener('pointerup',function(e){n=Math.max(0,n-1);if(!dn)return;var d=Math.abs(e.clientX-dn[0])+Math.abs(e.clientY-dn[1]);dn=null;if(d>14)return;
  var b=cv.getBoundingClientRect(),x=e.clientX-b.left,y=e.clientY-b.top,i,l;
  for(i=0;i<LB.length;i++){l=LB[i];if(l.rx!==null&&l.ref&&x>l.rx-4&&x<l.rx+l.w+4&&y>l.ry-4&&y<l.ry+l.h+4){tap(l.ref);return}}
  ray.setFromCamera(new T.Vector2(x/b.width*2-1,1-y/b.height*2),cam);
  if(st.f){if(!ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),-((st.f-1)*FH+.8)),hit))return;
   tap(ROOMS.filter(function(r){return r.f===st.f&&hit.x>r.r[0]&&hit.x<r.r[2]&&hit.z>r.r[1]&&hit.z<r.r[3]})[0]);return}
  var best=null,bd=1e9;[[0,0,0,L1,y4+1,D],[0,0,D,D,y4+1,WEND]].forEach(function(q){if(ray.ray.intersectBox(new T.Box3(new T.Vector3(q[0],q[1],q[2]),new T.Vector3(q[3],q[4],q[5])),hit)){var d=hit.distanceTo(cam.position);if(d<bd){bd=d;best={go:Math.max(1,Math.min(4,1+Math.floor(hit.y/FH)))}}}});
  OUT.forEach(function(o){if(ray.ray.intersectBox(new T.Box3(new T.Vector3(o.r[0],0,o.r[1]),new T.Vector3(o.r[2],Math.max(.1,o.h),o.r[3])),hit)){var d=hit.distanceTo(cam.position);if(d<bd){bd=d;best=o}}});tap(best)});
 function tap(r){if(!r)return;if(r.go)go({f:r.go,sel:null,cat:null});else pick(r)}
 cv.addEventListener('webglcontextlost',function(e){e.preventDefault();setTimeout(function(){location.reload()},3000)});
 size();var o=target();cam.position.copy(o.p);oc.target.copy(o.t);
 return{update:update,spin:function(v){oc.autoRotate=v;wake()},info:function(){return{calls:ren.info.render.calls,tris:ren.info.render.triangles,ratio:ratio}},
  at:function(k){for(var i=0;i<LB.length;i++)if(LB[i].ref&&LB[i].ref.key===k)return[LB[i].rx,LB[i].ry,LB[i].w,LB[i].h]}}}
panel();
try{view=make();view.update()}catch(e){if(window.console)console.error(e);$('err').hidden=false;$('labels').innerHTML=''}
window.srb={view:view,state:st,pick:pick,route:route,steps:steps,go:go,rooms:ROOMS,live:!!raw};
}
})();
