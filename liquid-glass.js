(()=>{var Kt=n=>!!n&&n!=="transparent"&&!/rgba\(.*,\s*0\)$/.test(n)&&!/\/\s*0\)$/.test(n);function Mt(n,e){let s=[],d=0,c=0;for(let g=0;g<n.length;g++){let B=n[g];B==="("?d++:B===")"?d--:B===e&&d===0&&(s.push(n.slice(c,g)),c=g+1)}return s.push(n.slice(c)),s.map(g=>g.trim()).filter(Boolean)}var Jt=(n,e)=>n.endsWith("%")?e*parseFloat(n)/100:parseFloat(n)||0;function Pt(n,e){if(!n)return e/2;let s=/^calc\(([-\d.]+)% ([+-]) ([\d.]+)px\)$/.exec(n);return s?e*Number(s[1])/100+(s[2]==="-"?-1:1)*Number(s[3]):/^-?[\d.]/.test(n)?Jt(n,e):n==="left"||n==="top"?0:n==="right"||n==="bottom"?e:e/2}function Mn(n,e,s){let[d,c,g,B]=Mt(n," ");return B?[d==="right"?e-Pt(c,e):Pt(c,e),g==="bottom"?s-Pt(B,s):Pt(B,s)]:((d==="top"||d==="bottom"||c==="left"||c==="right")&&([d,c]=[c,d]),[Pt(d,e),Pt(c,s)])}var Xn=new WeakMap;function Nt(n,e=""){let s=Xn.get(n);if(s&&s.key===e)return s.ok;let d=!1;try{let c=document.createElement("canvas");c.width=c.height=1;let g=c.getContext("2d",{willReadFrequently:!0});g&&(g.drawImage(n,0,0,1,1),g.getImageData(0,0,1,1),d=!0)}catch{}return Xn.set(n,{key:e,ok:d}),d}var yn=new WeakMap;function Sn(n,e){if(n.complete)return n.naturalWidth>0;if(!e)return!1;let s=yn.get(n);if(!s){let d=s=new Set;yn.set(n,d),n.addEventListener("load",()=>{yn.delete(n),d.forEach(c=>c())},{once:!0})}return s.add(e),!1}var ho=n=>{try{let e=new URL(n,location.href);return e.protocol==="data:"||e.protocol==="blob:"||e.origin===location.origin}catch{return!1}},dn=new Map;function jn(n){let e=dn.get(n);return e||(dn.size>200&&dn.clear(),e=new Image,ho(n)||(e.crossOrigin="anonymous"),e.decoding="async",e.src=n,dn.set(n,e)),e}function Wn(n,e,s,d,c,g,B){let M=B.objectFit,R=c.w,y=c.h;if(M!=="fill"){let D=Math.min(c.w/s,c.h/d),C=M==="cover"?Math.max(c.w/s,c.h/d):M==="none"?1:M==="scale-down"?Math.min(1,D):D;R=s*C,y=d*C}let[p,w]=Mn(B.objectPosition,c.w-R,c.h-y),L=g>0||R>c.w+.5||y>c.h+.5;L&&(n.save(),n.beginPath(),n.roundRect(c.x,c.y,c.w,c.h,g),n.clip()),n.drawImage(e,c.x+p,c.y+w,R,y),L&&n.restore()}var _n=new WeakMap,Hn=!1;function fo(n,e,s,d,c,g){if(Hn)return;let B=`${s}|${g}|${Math.round(d.w)}x${Math.round(d.h)}`,M=_n.get(e);if(!M||M.key!==B){let R=e.cloneNode(!0),y=[e,...e.querySelectorAll("*")],p=[R,...R.querySelectorAll("*")];y.forEach((L,D)=>{let C=getComputedStyle(L),A=p[D];A.removeAttribute("class"),A.style.fill=C.fill,A.style.stroke=C.stroke,A.style.animation="none"}),R.setAttribute("xmlns","http://www.w3.org/2000/svg"),R.setAttribute("width",String(d.w)),R.setAttribute("height",String(d.h)),R.style.color=s;let w=new Image;w.src=`data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(R))}`,M={key:B,image:w},_n.set(e,M)}Sn(M.image,c)&&(Nt(M.image)?n.drawImage(M.image,d.x,d.y,d.w,d.h):Hn=!0)}function $n(n,e){let s=[];for(let d of n){let c=Mt(d," "),g=[];for(;c.length&&/^-?[\d.]+(%|px)$/.test(c[c.length-1]);)g.unshift(c.pop());if(!c.length)continue;let B=c.join(" ").replace(/currentcolor/gi,e);g.length||s.push({color:B,at:null,px:!1});for(let M of g)s.push({color:B,at:parseFloat(M),px:M.endsWith("px")})}return s.length>1?s:null}function mo(n,e){let s=/^url\((['"]?)(.*)\1\)$/.exec(n);if(s)return{kind:"url",src:s[2]};let d=/^(repeating-)?(linear|radial)-gradient\(([\s\S]*)\)$/.exec(n);if(!d)return null;let c=!!d[1],g=Mt(d[3],","),B=g[0]??"",M=B.replace(/\bin\s+[\w-]+(\s+\w+\s+hue)?/i,"").trim(),R=M===""&&B!=="";if(d[2]==="linear"){let C=Math.PI,A="",H=R;if(/^to\s/.test(M)){let v=/top/.test(M)?"t":/bottom/.test(M)?"b":"",F=/left/.test(M)?"l":/right/.test(M)?"r":"";v&&F?A=v+F:C={t:0,r:Math.PI/2,b:Math.PI,l:Math.PI*1.5}[v||F]??Math.PI,H=!0}else if(/^-?[\d.]+(deg|grad|rad|turn)$/.test(M)){let v=parseFloat(M);C=M.endsWith("turn")?v*Math.PI*2:M.endsWith("grad")?v*Math.PI/200:M.endsWith("rad")?v:v*Math.PI/180,H=!0}let j=$n(H?g.slice(1):g,e);return j&&{kind:"linear",repeating:c,stops:j,angle:C,corner:A}}let y=R||/^(circle|ellipse|closest-|farthest-|at\s|-?[\d.]+(px|%))/.test(M),[p="",w="center"]=y?M.split(/\s*\bat\s+/):[],L=p.match(/-?[\d.]+(px|%)/g)??[],D=$n(y?g.slice(1):g,e);return D&&{kind:"radial",repeating:c,stops:D,circle:/circle/.test(p)||L.length===1,extent:/(closest|farthest)-(side|corner)/.exec(p)?.[0]??"farthest-corner",size:L,at:w}}var hn=new Map;function po(n){let e=n.backgroundImage,s=/currentcolor/i.test(e)?`${e}|${n.color}`:e,d=hn.get(s);return d||(hn.size>300&&hn.clear(),d=Mt(e,",").map(c=>mo(c,n.color)),hn.set(s,d)),d}function Vn(n){let e=/^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)/.exec(n);if(e)return`rgba(${e[1]}, ${e[2]}, ${e[3]}, 0)`;let s=/^([a-z-]+\([^/)]+?)\s*(\/[^)]*)?\)$/.exec(n);return s?`${s[1]} / 0)`:n}function Yn(n,e,s,d=1){let c=n.map(p=>p.at===null?null:p.px?p.at/Math.max(e,1e-6):p.at/100);c[0]===null&&(c[0]=0),c[c.length-1]===null&&(c[c.length-1]=1);for(let p=1;p<c.length;p++){if(c[p]===null){let w=p;for(;c[w]===null;)w++;let L=c[p-1],D=Math.max(c[w],L);for(let C=p;C<w;C++)c[C]=L+(D-L)*(C-p+1)/(w-p+1)}c[p]=Math.max(c[p],c[p-1])}let g=[];n.forEach((p,w)=>{let L=c[w],D=n[w-1],C=n[w+1],A=!Kt(p.color),H=A&&!!D&&Kt(D.color),j=A&&!!C&&Kt(C.color);H&&g.push([L,Vn(D.color)]),j&&g.push([L,Vn(C.color)]),!H&&!j&&g.push([L,p.color])});let B=g[0][0],M=g[g.length-1][0],R=M-B;if(s&&R>1e-4){let p=Math.floor(-B/R),w=Math.ceil((d-B)/R)-p;if(w>200)return null;let L=g;g=[];for(let D=p;D<p+w;D++)for(let[C,A]of L)g.push([C+D*R,A]);B+=p*R,M=B+w*R}let y=Math.max(M-B,.02/Math.max(e,1e-6));return{from:B,to:B+y,stops:g.map(([p,w])=>[Math.min(1,Math.max(0,(p-B)/y)),w])}}function go(n,e,s,d){if(e.kind==="linear"){let C=e.angle;if(e.corner){let z=Math.atan2(d,s);C={tr:z,br:Math.PI-z,bl:Math.PI+z,tl:-z}[e.corner]??z}let A=Math.sin(C),H=Math.cos(C),j=Math.abs(s*A)+Math.abs(d*H),v=Yn(e.stops,j,e.repeating);if(!v)return;let F=z=>s/2+A*j*(z-.5),Y=z=>d/2-H*j*(z-.5),E=n.createLinearGradient(F(v.from),Y(v.from),F(v.to),Y(v.to));for(let[z,W]of v.stops)E.addColorStop(z,W);n.fillStyle=E,n.fillRect(0,0,s,d);return}let[c,g]=Mn(e.at,s,d),B=[Math.abs(c),Math.abs(s-c)],M=[Math.abs(g),Math.abs(d-g)],R=e.extent.startsWith("closest")?Math.min:Math.max,y=R(...B),p=R(...M);if(e.size.length?(y=Jt(e.size[0],s),p=e.size[1]?Jt(e.size[1],d):y):e.circle?y=p=e.extent.endsWith("corner")?Math.hypot(y,p):R(y,p):e.extent.endsWith("corner")&&(y*=Math.SQRT2,p*=Math.SQRT2),y<.01||p<.01)return;let w=Yn(e.stops,y,e.repeating,Math.hypot(Math.max(...B)/y,Math.max(...M)/p));if(!w)return;let L=Math.max(0,y*w.from),D=n.createRadialGradient(0,0,L,0,0,Math.max(y*w.to,L+.001));for(let[C,A]of w.stops)D.addColorStop(C,A);n.save(),n.translate(c,g),n.scale(1,p/y),n.fillStyle=D,n.fillRect(-c,-g*y/p,s,d*y/p),n.restore()}function bo(n,e,s,d,c){let g=po(e),B=Mt(e.backgroundSize,","),M=Mt(e.backgroundPosition,","),R=Mt(e.backgroundRepeat,",");for(let y=g.length-1;y>=0;y--){let p=g[y];if(!p)continue;let w=null,L=s.w,D=s.h;if(p.kind==="url"){if(w=jn(p.src),!Sn(w,c)||!Nt(w))continue;L=w.naturalWidth,D=w.naturalHeight}let C=B[y%B.length]??"auto";if(C==="cover"||C==="contain"){let I=(C==="cover"?Math.max:Math.min)(s.w/L,s.h/D);L*=I,D*=I}else{let[I="auto",x="auto"]=Mt(C," "),O=L/D;I!=="auto"&&(L=Jt(I,s.w)),x!=="auto"&&(D=Jt(x,s.h)),w&&I!=="auto"&&x==="auto"&&(D=L/O),w&&I==="auto"&&x!=="auto"&&(L=D*O)}if(!(L>=.5&&D>=.5))continue;let[A,H]=Mn(M[y%M.length]??"0% 0%",s.w-L,s.h-D),j=R[y%R.length]??"repeat",[v,F=v]=j.split(" "),Y=j!=="repeat-y"&&v!=="no-repeat",E=j!=="repeat-x"&&F!=="no-repeat",z=s.x+A,W=s.y+H,$=Y?Math.floor((d.x-z)/L):0,V=Y?Math.floor((d.x+d.w-z-.01)/L):0,xe=E?Math.floor((d.y-W)/D):0,de=E?Math.floor((d.y+d.h-W-.01)/D):0;if(!((V-$+1)*(de-xe+1)>400))try{for(let I=xe;I<=de;I++)for(let x=$;x<=V;x++)n.save(),n.translate(z+x*L,W+I*D),w?n.drawImage(w,0,0,L,D):go(n,p,L,D),n.restore()}catch{n.restore()}}}function wo(n,e,s,d,c,g,B,M){let R=e.textContent??"",y=R.replace(/\s+/g," ").trim();if(!y)return;M.selectNodeContents(e);let p=[...M.getClientRects()].filter(F=>F.width>.5);if(!p.some(B))return;let w=s.textTransform;w==="uppercase"?y=y.toLocaleUpperCase(g):w==="lowercase"?y=y.toLocaleLowerCase(g):w==="capitalize"&&(y=y.replace(/(^|\s)(\S)/g,(F,Y,E)=>Y+E.toUpperCase()));let L=s.direction==="rtl";n.font=`${s.fontStyle} ${s.fontWeight} ${s.fontSize} ${s.fontFamily}`,"letterSpacing"in n&&(n.letterSpacing=s.letterSpacing==="normal"?"0px":s.letterSpacing),n.direction=L?"rtl":"ltr",n.textAlign="left",n.fillStyle=s.color,n.textBaseline="alphabetic";let D=n.measureText("Hg\u0130\u015F"),C=D.fontBoundingBoxAscent,A=D.fontBoundingBoxDescent,H=n.measureText(" ").width,j=y.split(" "),v=0;p.forEach((F,Y)=>{let E="";if(Y===p.length-1)E=j.slice(v).join(" ");else for(;v<j.length;){let $=E?`${E} ${j[v]}`:j[v];if(E&&n.measureText($).width>F.width+1)break;E=$,v++}if(!E||!B(F))return;let z=Y===0&&!L&&/^\s/.test(R)&&F.width-n.measureText(E).width>H*.5?H:0,W=F.top-c+(F.height-(C+A))/2+C;n.fillText(E,F.left-d+z,W)})}var ot;function xo(n,e,s,d){let c=n.getTransform(),g=c.a,B=c.d,M=Math.max(0,Math.floor(e.x*g+c.e)),R=Math.max(0,Math.floor(e.y*B+c.f)),y=Math.min(n.canvas.width,Math.ceil((e.x+e.w)*g+c.e))-M,p=Math.min(n.canvas.height,Math.ceil((e.y+e.h)*B+c.f))-R;if(y<1||p<1)return;let w=Math.ceil(d*g*3);ot??(ot=document.createElement("canvas")),ot.width=y+2*w,ot.height=p+2*w;let L=ot.getContext("2d");L&&(L.imageSmoothingEnabled=!1,L.drawImage(n.canvas,M,R,y,p,w,w,y,p),L.drawImage(ot,w,w,1,p,0,w,w,p),L.drawImage(ot,w+y-1,w,1,p,w+y,w,w,p),L.drawImage(ot,0,w,y+2*w,1,0,0,y+2*w,w),L.drawImage(ot,0,w+p-1,y+2*w,1,0,w+p,y+2*w,w),n.save(),n.beginPath(),n.roundRect(e.x,e.y,e.w,e.h,s),n.clip(),n.setTransform(1,0,0,1,0,0),n.globalAlpha=1,n.clearRect(M,R,y,p),n.filter=`blur(${d*g}px)`,n.drawImage(ot,M-w,R-w),n.restore())}function yo(n,e){let s=n.position!=="static",d=(s||e)&&n.zIndex!=="auto"&&parseInt(n.zIndex,10)||0;return d?[d<0?0:3,d]:[s||n.opacity!=="1"||n.transform!=="none"||n.filter!=="none"||n.isolation==="isolate"||(n.backdropFilter||"none")!=="none"?2:1,0]}function vo(n,e){if(!n||n==="none")return null;let s=/^path\((?:[a-z-]+\s*,\s*)?["'](.*)["']\)$/s.exec(n);if(s){let A=new Path2D;return A.addPath(new Path2D(s[1]),new DOMMatrix().translate(e.x,e.y)),A}let d=/^inset\((.*)\)$/s.exec(n);if(!d)return null;let[c,g=""]=d[1].split(/\s+round\s+/),B=(A,H)=>A.endsWith("%")?parseFloat(A)/100*H:parseFloat(A)||0,M=c.trim().split(/\s+/),R=B(M[0],e.h),y=B(M[1]??M[0],e.w),p=B(M[2]??M[0],e.h),w=B(M[3]??M[1]??M[0],e.w),L=Math.max(0,e.w-w-y),D=Math.max(0,e.h-R-p),C=new Path2D;return C.roundRect(e.x+w,e.y+R,L,D,Math.min(g?B(g.trim().split(/\s+/)[0],Math.min(L,D)):0,L/2,D/2)),C}var qn=n=>n.width<=0||n.height<=0||n.width<=1&&n.height<=1,vn;function Mo(n){if(vn?.of===n)return vn.is;let e;try{e=Intl.getCanonicalLocales(n)[0]}catch{}return vn={of:n,is:e},e}function En(n,e,s){let{origin:d,region:c,pinnedIn:g,skip:B,onStale:M,cacheKey:R=document.documentElement.className,found:y}=s,p=d.left,w=d.top,L=[],D=v=>!c||v.right>c.left&&v.left<c.right&&v.bottom>c.top&&v.top<c.bottom,C=Mo(document.documentElement.lang),A=document.createRange(),H=(v,F,Y=!1,E=getComputedStyle(v),z)=>{if(B?.(v)||E.display==="none"||E.visibility==="hidden")return;let W=F*Number(E.opacity);if(W<.01)return;if(!Y&&v!==e&&(E.position==="fixed"||E.position==="sticky")){L.push({element:v,opacity:F}),y?.pinned.push(v);return}let $=()=>{let I=/flex|grid/.test(E.display),x=[];for(let O of v.childNodes){if(!(O instanceof Element)){x.push({node:O,childStyle:null,layer:1,z:0});continue}let pe=getComputedStyle(O),Ee;if(pe.position!=="fixed"&&pe.position!=="sticky"&&pe.display!=="contents"&&(Ee=O.getBoundingClientRect(),qn(Ee)||!D(Ee)))continue;let[Ke,ft]=yo(pe,I);x.push({node:O,childStyle:pe,layer:Ke,z:ft,rect:Ee})}x.sort((O,pe)=>O.layer-pe.layer||O.z-pe.z);for(let{node:O,childStyle:pe,rect:Ee}of x)pe?H(O,W,!1,pe,Ee):O.nodeType===Node.TEXT_NODE&&(n.globalAlpha=W,wo(n,O,E,p,w,C,D,A))};if(E.display==="contents"){$();return}let V=z??v.getBoundingClientRect();if(qn(V)||!D(V))return;if(y){if(Y)y.touched=!0;else if(!y.loose){let I=v.style;y.loose=E.animationName!=="none"||E.backgroundImage!=="none"&&E.backgroundAttachment.includes("fixed")||!!I&&!!(I.transform||I.translate||I.rotate||I.scale)}}let xe={x:V.left-p,y:V.top-w,w:V.width,h:V.height},de=vo(E.clipPath,xe);de&&(n.save(),n.clip(de));try{j(v,E,V,xe,W,$)}finally{de&&n.restore()}},j=(v,F,Y,E,z,W)=>{let $=Math.min(parseFloat(F.borderTopLeftRadius)||0,Y.width/2,Y.height/2),V=/blur\(([\d.]+)px\)/.exec(F.backdropFilter);V&&xo(n,E,$,Number(V[1])),n.globalAlpha=z;let xe=F.backgroundClip!=="text";if(xe&&Kt(F.backgroundColor)&&(n.beginPath(),n.roundRect(E.x,E.y,E.w,E.h,$),n.fillStyle=F.backgroundColor,n.fill()),xe&&F.backgroundImage!=="none"){let x={...E};c&&(x.x=Math.max(E.x,c.left-p),x.y=Math.max(E.y,c.top-w),x.w=Math.min(E.x+E.w,c.right-p)-x.x,x.h=Math.min(E.y+E.h,c.bottom-w)-x.y);let O=F.backgroundAttachment.includes("fixed")?{x:-p,y:-w,w:innerWidth,h:innerHeight}:E;n.save(),n.beginPath(),n.roundRect(E.x,E.y,E.w,E.h,$),n.clip(),bo(n,F,O,x,M),n.restore()}let de=parseFloat(F.borderTopWidth)||0;if(de>0&&F.borderTopStyle!=="none"&&Kt(F.borderTopColor)&&(n.beginPath(),n.roundRect(E.x+de/2,E.y+de/2,E.w-de,E.h-de,Math.max(0,$-de/2)),n.lineWidth=de,n.strokeStyle=F.borderTopColor,n.setLineDash(F.borderTopStyle==="dashed"?[4,3]:[]),n.stroke(),n.setLineDash([])),v instanceof SVGSVGElement){fo(n,v,F.color,E,M,R);return}if(v instanceof HTMLCanvasElement){v.width&&v.height&&Nt(v)&&n.drawImage(v,E.x,E.y,E.w,E.h);return}if(v instanceof HTMLImageElement){let x=v.currentSrc||v.src;if(!x)return;let O=v.complete&&v.naturalWidth&&Nt(v,x)?v:jn(x);Sn(O,M)&&Nt(O,x)&&Wn(n,O,O.naturalWidth,O.naturalHeight,E,$,F);return}if(v instanceof HTMLVideoElement){v.readyState>=2&&v.videoWidth&&Nt(v,v.currentSrc)&&Wn(n,v,v.videoWidth,v.videoHeight,E,$,F);return}let I=v!==e&&F.overflow!=="visible"&&v!==document.body&&v!==document.documentElement;I&&(n.save(),n.beginPath(),n.roundRect(E.x,E.y,E.w,E.h,$),n.clip()),W(),I&&n.restore()};H(e,1);for(let v=0;v<L.length;v++){if(g){let F=L[v].element.getBoundingClientRect();if(!(F.right>g.left&&F.left<g.right&&F.bottom>g.top&&F.top<g.bottom))continue}H(L[v].element,L[v].opacity,!0)}n.globalAlpha=1}function Kn(n,e,s,d,c){En(n,e,{...c,origin:s,region:{left:s.left-d,top:s.top-d,right:s.left+s.width+d,bottom:s.top+s.height+d}})}function at(n,e,{omega:s,zeta:d},c){let g=n.x-e;if(d>.9995){let R=n.v+s*g,y=Math.exp(-s*c);n.x=e+(g+R*c)*y,n.v=(n.v-s*R*c)*y}else{let R=s*Math.sqrt(1-d*d),y=(n.v+d*s*g)/R,p=Math.exp(-d*s*c),w=Math.cos(R*c),L=Math.sin(R*c),D=(g*w+y*L)*p;n.x=e+D,n.v=p*R*(y*w-g*L)-d*s*D}let B=Math.max(1,Math.abs(e)),M=Math.abs(n.x-e)<5e-4*B&&Math.abs(n.v)<.005*B;return M&&(n.x=e,n.v=0),!M}var Qt={amount:3.55,stack:3,select:.45,selectReach:1.6,selectSpread:1.2,selectLeave:.5,reach:1.65,spread:3,hold:.2,riseSpeed:60,fadeSpeed:5.5,spreadSpeed:5,cover:.9,coverUntil:.1,coverFadeSpeed:10,halo:.35},X={line:1,band:.7,depth:.58,fall:1,soft:1,gain:1.8,dim:.65,under:.08,underFull:.24,reach:.55,reachMin:24,reachMax:96,near:.25,mid:.35,far:.4,bounce:.6,tint:1},Tn={...Qt,reach:.7,spread:.7,riseSpeed:24,coverUntil:.5},So={hold:.05,riseSpeed:90,fadeSpeed:11,spreadSpeed:10},Jn={...Qt,stack:3.5,hold:.5},No={...Tn,stack:Jn.stack,hold:Jn.hold},Ae={on:!0,strength:.3,strengthDark:.16,press:1,size:.9,sizeMin:36,sizeMax:180,rise:.24,riseBounce:.2,fade:.42},Zt={press:{omega:16,zeta:.6},hoverX:{omega:17,zeta:.42},hoverY:{omega:12,zeta:.34},dropletOut:{omega:5,zeta:.72},dropletIn:{omega:13,zeta:.7},budBody:{omega:9,zeta:.6},budOut:{omega:10.8,zeta:.75},budIn:{omega:31.46,zeta:1},slide:{omega:14,zeta:.75},drag:{omega:40,zeta:.999}},K={on:!0,smallUntil:72,smallReach:4,smallReachPerPx:.15,reach:3,reachPerPx:.04,reachMax:10,resistance:.55,follow:.18,followPerPx:5e-4,release:.5,releaseBounce:.42,stretch:.5,stretchPerSpeed:7e-5,stretchPerDrift:5e-5,smallStretchMax:.2,stretchMax:.12,driftIn:12,driftOut:10},rt={on:!0,reach:1.2,reachMin:2,reachMax:6,light:.07,lightFade:1};function Rn(n){return rt.on?Math.min(Math.max(rt.reach*n,rt.reachMin),Math.max(rt.reachMin,rt.reachMax)):0}var kn=new WeakSet;var eo=`[data-glass-tempo=quick]{--glass-swap-time:.25s;--glass-swap-ease:cubic-bezier(0.23,1,0.32,1);--glass-letter-time:.25s;--glass-letter-ease:cubic-bezier(0.23,1,0.32,1)}
[data-glass-tempo=default]{--glass-swap-time:.38s;--glass-swap-ease:cubic-bezier(.2,.8,.2,1);--glass-letter-time:.4s;--glass-letter-ease:ease-out}`;function Qn(n,e,s=.55){return e>0?Math.sign(n)*e*(1-1/(Math.abs(n)*s/e+1)):0}var je=(n,e,s)=>n+(e-n)*s,N=(n,e=0,s=1)=>Math.max(e,Math.min(s,n)),fn=(n,e,s)=>{let d=N((s-n)/(e-n));return d*d*(3-2*d)},Bt=(n,e,s)=>[je(n[0],e[0],s),je(n[1],e[1],s),je(n[2],e[2],s)],to=n=>`rgb(${Math.round(n[0]*255)} ${Math.round(n[1]*255)} ${Math.round(n[2]*255)})`,Eo=n=>!!n&&n!=="transparent"&&!/rgba\(.*,\s*0\)$/.test(n)&&!/\/\s*0\)$/.test(n);function no(n){for(let e=n;e;e=e.parentElement){let s=getComputedStyle(e).backgroundColor;if(Eo(s))return s}return getComputedStyle(document.documentElement).colorScheme.includes("dark")?"black":"white"}var en=120,Zn=["uDrops[0]","uDrops[1]","uDrops[2]","uDrops[3]"],ko=`#version 300 es
in vec2 a;
void main() { gl_Position = vec4(a, 0.0, 1.0); }
`,To=`#version 300 es
precision highp float;
uniform vec2 uSize, uCenter, uHalf, uLightDir;
uniform float uUnit, uDevicePx, uRadius, uBevel, uBodyX, uBand, uFieldRadius;
// The body's four corners, where they differ (GlassLens.corners): top left, top right, bottom
// right, bottom left. uCorners is their radius, uFieldCorners the radius the bend follows at each
// (as uRadius and uFieldRadius, which all four equal on every other glass).
uniform vec4 uCorners, uFieldCorners;
uniform vec3 uDrop;
// More droplets (GlassLens.droplets), four at most: centre, radius, bridge softness.
uniform vec4 uDrops[4];
uniform float uDropCount;
uniform vec4 uBlob;
uniform vec2 uBlobShape, uBlobNeck, uBlobFade;
uniform float uRim, uCaustic, uInner, uTopRefl, uTopBase, uRimWidth, uFresnel;
uniform float uShadow, uShadowSoft, uShadowOffset, uShadowFlush;
uniform float uLightMix, uEdgeClear;
uniform vec3 uSurface, uColor, uBorder;
uniform float uBorderWidth, uBorderAlpha;
// An outline (GlassLens.outline): its colour and opacity, and its width.
uniform vec4 uOutline;
uniform float uOutlineWidth;
uniform sampler2D uBack, uFront;
uniform float uTextured, uRefract, uMag, uDisp, uBlurCenter, uBlurEdge, uBlurShift, uFrost, uFrostBlur, uFrostMix;
uniform float uFrostEdge, uSaturation, uBendCurve, uEdgeBand;
uniform vec2 uRadial;
uniform vec4 uBezel;
uniform float uBezelShine;
uniform vec4 uGlow;
uniform vec2 uGlowHalo;
uniform float uGlowBlob;
uniform vec4 uLight;
uniform vec4 uBlobMat;
uniform vec4 uBlobLine;
uniform vec4 uBlobLook;
// The frost of large glass, worked out beforehand at a fraction of the size (FROST_PASS in the
// engine). uFrostPass.x: 0 = no such picture, the frost is worked out here as ever; 1 = this draw
// is that picture; 2 = this draw reads it. Then how many pixels one of its texels covers each
// way, and 1 / (that x the picture's size), to find a pixel in it.
uniform sampler2D uFrostPic;
uniform vec4 uFrostPass;
// How many halvings smaller the picture of the page was painted (BACK_SKIP in the engine): its
// mip levels are read that many lower.
uniform float uBackSkip;
uniform float uCssPx;
uniform sampler2D uAround;
uniform vec4 uAroundBox;
uniform float uAroundScale, uReach;
uniform vec4 uMirror, uSeen;
uniform vec2 uBounce;
uniform float uFall, uSoft;
uniform vec2 uUnder;
// The glass this one melts into (COHESION), up to four, in this glass's design units. uNear: centre
// (from the lens centre) and half size. uNearShape: corner radius, the radius its bend follows (as
// uFieldRadius), the bridge's softness, bevel. What the two share across the bridge: uNearTint
// (tint colour and how much of it covers clear glass, or the colour of tinted glass), uNearLine
// (rim line colour and opacity), uNearLook (bend, 1 = clear, rim line width, cursor light angle),
// uNearShade (shadow, its softness and offset, its design unit in this glass's), uNearMirror (as
// uMirror.z, uReach and uSoft, and how much it mirrors, \xD7 this glass's) and the light of a press,
// uNearGlow and uNearLight (as uGlow and uLight).
// uNearPair: 1 = that glass's canvas lies over this one's; how joined the two are (0 = apart, 1 =
// the bridge between them has some body: the light of a press on either fills both).
uniform float uNearCount;
uniform vec4 uNear[4], uNearShape[4], uNearTint[4], uNearLine[4], uNearLook[4], uNearShade[4], uNearMirror[4], uNearGlow[4], uNearLight[4];
uniform vec2 uNearPair[4];
// How far the light of a press runs into the glass it reaches before it has faded (\xD7 its half height).
uniform float uNearFade;
out vec4 outColor;

// design units -> texture uv (textures are uploaded flipped: top row at v = 1)
vec2 toUv(vec2 d) {
  vec2 q = d * uUnit;
  return clamp(vec2(q.x / uSize.x, 1.0 - q.y / uSize.y), vec2(0.0005), vec2(0.9995));
}
vec3 backdrop(vec2 st, float lod) {
  vec4 c = textureLod(uBack, st, max(lod - uBackSkip, 0.0));
  return c.rgb + (1.0 - c.a) * uSurface;
}
// What surrounds the glass (GlassLens.reflection), at a point of the canvas in design units and
// blurred over spread. Where the picture is empty, or there is none, it is the surface colour.
vec3 around(vec2 d, float spread) {
  vec2 st = clamp((d - uAroundBox.xy) / uAroundBox.zw, vec2(0.002), vec2(0.998));
  vec4 c = textureLod(uAround, vec2(st.x, 1.0 - st.y), log2(max(spread * uAroundScale, 1.0)));
  return c.rgb + (1.0 - c.a) * uSurface;
}
// Frosted glass: the backdrop under a gaussian blur of deviation sigma (design units),
// gathered from 32 taps on a golden-angle spiral out to 2.5 deviations. Each tap reads a
// mip about as wide as the gap between taps, so the frost stays smooth while the backdrop moves.
vec3 frosted(vec2 p, float sigma) {
  float lod = max(log2(sigma * 0.8 * uUnit) - 0.5, 0.0);
  vec3 sum = vec3(0.0);
  float total = 0.0;
  for (int i = 0; i < 32; i++) {
    float f = float(i) + 0.5;
    float r = sqrt(f / 32.0) * 2.5 * sigma;
    float a = f * 2.39996323;
    float w = exp(-0.5 * r * r / (sigma * sigma));
    sum += backdrop(toUv(p + r * vec2(cos(a), sin(a))), lod) * w;
    total += w;
  }
  return sum / total;
}
// The sharp bend: the backdrop at p pushed by bend, its colours split slightly.
vec3 bent(vec2 p, vec2 bend, float split, float lod) {
  return vec3(
    backdrop(toUv(p + bend * (1.0 + split)), lod).r,
    backdrop(toUv(p + bend), lod).g,
    backdrop(toUv(p + bend * (1.0 - split)), lod).b);
}
float roundRect(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
// The body: a rounded box with a radius of its own in each corner. (The four distances agree
// where the quadrants meet: away from a corner, a rounded box does not depend on its radius.)
float bodyRect(vec2 p, vec4 r) {
  return roundRect(p, uHalf, p.x < 0.0 ? (p.y < 0.0 ? r.x : r.w) : (p.y < 0.0 ? r.y : r.z));
}
float melt(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (a - b) / k, 0.0, 1.0);
  return mix(a, b, h) - k * h * (1.0 - h);
}
// The glass shape: a pill body, smoothly unioned with a separating droplet.
float bodyShape(vec2 p) {
  float body = bodyRect(p - vec2(uBodyX, 0.0), uCorners);
  if (uDrop.y > 0.0) {
    float d = length(p - vec2(uDrop.x, 0.0)) - uDrop.y;
    float k = max(uDrop.z, 1e-3);
    float h = clamp(0.5 + 0.5 * (d - body) / k, 0.0, 1.0);
    body = mix(d, body, h) - k * h * (1.0 - h);
  }
  // A row of droplets: each melts into the body and the droplets before it, so they leave as a chain.
  for (int i = 0; i < 4; i++) {
    if (float(i) >= uDropCount) break;
    body = melt(length(p - uDrops[i].xy) - uDrops[i].z, body, max(uDrops[i].w, 1e-3));
  }
  return body;
}
// ...and with the optional second box (uBlobShape.y = its bridge softness, 0 = none).
float blobSoft(vec2 p) {
  float k = uBlobShape.y;
  if (uBlobNeck.y > 0.0) {
    float n = (p.x - uBlobNeck.x) / uBlobNeck.y;
    // A peaked falloff: as the softness drops, the bridge thins into a thread before it breaks.
    k *= exp(0.2 - sqrt(n * n + 0.04));
  }
  // On a small body the bridge belongs to the side that faces the second box: towards the far
  // edge the softness fades out (uBlobFade: how much, and how far in), or it raises a ridge there.
  if (uBlobFade.x > 0.0) {
    float back = smoothstep(-uHalf.y, -uHalf.y + 2.0 * uHalf.y * max(uBlobFade.y, 0.01), p.y * sign(uBlob.y));
    k *= mix(1.0, back, uBlobFade.x);
  }
  return max(k, 1e-3);
}
// The glass's own shape: the body, its droplet and its blob.
float selfShape(vec2 p) {
  float s = bodyShape(p);
  if (uBlobShape.y <= 0.0) return s;
  return melt(roundRect(p - uBlob.xy, uBlob.zw, uBlobShape.x), s, blobSoft(p));
}
// A glass this one melts into (COHESION): a rounded box.
float nearBox(int i, vec2 p) {
  return roundRect(p - uNear[i].xy, uNear[i].zw, uNearShape[i].x);
}
// The shape: its own, melted into every glass within reach.
float shape(vec2 p) {
  float s = selfShape(p);
  for (int i = 0; i < 4; i++) {
    if (float(i) >= uNearCount) break;
    s = melt(nearBox(i, p), s, max(uNearShape[i].z, 1e-3));
  }
  return s;
}
// What casts the drop shadow: the body alone once a blob has a glass of its own.
float caster(vec2 p) {
  return uBlobShape.y > 0.0 && uBlobLine.z > 0.5 ? bodyShape(p) : shape(p);
}
// The body with corners at least as round as the bend is deep (see uBand in main).
float field(vec2 p) {
  float f = bodyRect(p - vec2(uBodyX, 0.0), uFieldCorners);
  if (uBlobShape.y > 0.0) f = melt(roundRect(p - uBlob.xy, uBlob.zw, uBlobShape.x), f, blobSoft(p));
  for (int i = 0; i < 4; i++) {
    if (float(i) >= uNearCount) break;
    f = melt(roundRect(p - uNear[i].xy, uNear[i].zw, uNearShape[i].y), f, max(uNearShape[i].z, 1e-3));
  }
  return f;
}
// The reference darkens linear colour; on sRGB values the same factor is k^(1/2.2).
float dim(float k) { return pow(clamp(k, 0.0, 1.0), 1.0 / 2.2); }
vec3 dim(vec3 k) { return pow(clamp(k, 0.0, 1.0), vec3(1.0 / 2.2)); }
float height(vec2 p, float bevel) {
  float t = pow(clamp(-shape(p) / bevel, 0.0, 1.0), 1.0 / 1.4);
  return sqrt(1.0 - (1.0 - t) * (1.0 - t));
}
// Radial bend (the SVG card's): towards the centre, strongest at the rim, fading over the
// half size. uRadial is the full bend per axis (design units); uEdgeBand / 0.35 = bendDepth.
float radialRatio(float d) {
  return clamp(1.0 - abs(d) / (min(uHalf.x, uHalf.y) * uEdgeBand / 0.35), 0.0, 1.0);
}
// d = shape(q): the caller has it already.
vec2 radialBend(vec2 q, float d) {
  vec2 c = q - vec2(uBodyX, 0.0);
  float k = pow(radialRatio(d), uBendCurve) * smoothstep(1.5 * uCssPx, -0.5 * uCssPx, d);
  return -c / max(length(c), 1e-4) * k * uRadial;
}
// Frost after the bend: every tap is bent on its own, and taps outside the glass are left
// out (the SVG filter saw nothing beyond the card), so the rim keeps its colour.
vec3 frostedRadial(vec2 q, float dq, float sigma) {
  float lod = max(log2(sigma * 0.8 * uUnit) - 0.5, 0.0);
  vec3 sum = vec3(0.0);
  float total = 0.0;
  for (int i = 0; i < 32; i++) {
    float f = float(i) + 0.5;
    float r = sqrt(f / 32.0) * 2.5 * sigma;
    float a = f * 2.39996323;
    vec2 t = q + r * vec2(cos(a), sin(a));
    // One shape per tap: it masks the tap and bends it.
    float dt = shape(t);
    float w = exp(-0.5 * r * r / (sigma * sigma)) * step(dt, 0.0);
    sum += backdrop(toUv(uCenter + t + radialBend(t, dt)), lod) * w;
    total += w;
  }
  return total > 1e-4 ? sum / total : backdrop(toUv(uCenter + q + radialBend(q, dq)), lod);
}
// How much of the frost this deep in the glass is read from the picture (0 = worked out here).
// Within four of the picture's texels of the rim it is worked out in full: it changes too fast
// there for a smaller picture. The picture fades in over the inner half of that band.
float frostDeep(float d) {
  if (uFrostPass.x < 1.5) return 0.0;
  float band = 4.0 * uFrostPass.y * uDevicePx;
  return 1.0 - smoothstep(-band, -0.5 * band, d);
}
vec3 frostPicture() {
  return texture(uFrostPic, gl_FragCoord.xy * uFrostPass.zw).rgb;
}

void main() {
  // The frost's own pass draws one texel for every uFrostPass.y pixels each way, and a little
  // past the rim, so that a pixel on the rim finds its neighbours in the picture.
  bool pre = uFrostPass.x > 0.5 && uFrostPass.x < 1.5;
  vec2 fc = pre ? gl_FragCoord.xy * uFrostPass.y : gl_FragCoord.xy;
  float frostReach = pre ? 1.0 + 2.0 * uFrostPass.y * uDevicePx : 1.0;
  vec2 px = vec2(fc.x, uSize.y - fc.y);
  vec2 local = px / uUnit - uCenter;
  float dist = shape(local);

  // Melted into other glass (COHESION), both canvases draw one body: each its own side of the line
  // where the two glasses are as near (side: how much nearer the nearest neighbour is here). What
  // the look depends on is shared across the bridge: a neighbour takes r / (1 + \u03A3 r) of it, none
  // deep in this glass, half on that line, all of it deep in its own glass. Both canvases work out
  // the same values on the line, so it does not show. Without neighbours, each is this glass's own.
  float side = -1.0;
  float share = 1.0;
  float mine = dist;
  float nearTotal = 1.0;
  float nearT[4] = float[4](0.0, 0.0, 0.0, 0.0);
  float nearD[4] = float[4](0.0, 0.0, 0.0, 0.0);
  float scale = 1.0;
  float bevel = uBevel;
  float refract = uRefract;
  float blurShift = uBlurShift;
  float shadowAmount = uShadow;
  float shadowSoft = uShadowSoft;
  float shadowOffset = uShadowOffset;
  float ny = local.y / uHalf.y;
  float nx = (local.x - uBodyX) / uHalf.x;
  float ly = local.y;
  vec2 lightDir = uLightDir;
  vec3 lineColor = uBorder;
  float lineAlpha = step(1e-4, uBorderWidth) * uBorderAlpha;
  float lineWidth = uBorderWidth;
  vec3 mirrorShape = vec3(uMirror.z, uReach, uSoft);
  float glowNear = 0.0;
  float lightNear = 0.0;
  float ownLight = 1.0;
  if (uNearCount > 0.0) {
    mine = selfShape(local);
    float nearest = 1e9;
    float sumScale = 1.0;
    float sumBevel = uBevel;
    float sumRefract = uRefract;
    vec3 sumShadow = vec3(uShadow, uShadowSoft, uShadowOffset);
    vec3 sumPlace = vec3(ny, nx, ly);
    vec2 sumDir = uLightDir;
    vec3 sumLine = uBorder * lineAlpha;
    float sumAlpha = lineAlpha;
    float sumWidth = uBorderWidth * lineAlpha;
    vec3 sumMirror = mirrorShape;
    float apartAll = 0.0;
    float glowJoined = 0.0;
    float lightJoined = 0.0;
    for (int i = 0; i < 4; i++) {
      if (float(i) >= uNearCount) break;
      float d = nearBox(i, local);
      nearD[i] = d;
      nearest = min(nearest, d);
      // How far this point has gone over to the neighbour: 0 to 1 across the bridge's softness.
      float t = clamp(0.5 + (mine - d) / max(uNearShape[i].z, 1e-3), 0.0, 1.0);
      nearT[i] = t;
      float r = t / max(1.0 - t, 1e-4);
      nearTotal += r;
      vec4 n = uNear[i];
      sumScale += r * uNearShade[i].w;
      sumBevel += r * uNearShape[i].w;
      sumRefract += r * uNearLook[i].x;
      sumShadow += r * uNearShade[i].xyz;
      sumPlace += r * vec3((local.y - n.y) / n.w, (local.x - n.x) / n.z, local.y - n.y);
      sumDir += r * vec2(cos(uNearLook[i].w), sin(uNearLook[i].w));
      float a = uNearLine[i].w;
      sumLine += r * a * uNearLine[i].rgb;
      sumAlpha += r * a;
      sumWidth += r * a * uNearLook[i].z;
      sumMirror += r * uNearMirror[i].xyz;
      // The light of a press on either glass: shared like the rest while they are apart, and all of
      // it everywhere once they are joined, so it runs on through the whole body.
      // ...fading as it goes deeper into this glass from the line between them, as a reflection would.
      float join = uNearPair[i].y * exp(-max(d - mine, 0.0) / max(uHalf.y * uNearFade, 0.5));
      float apart = r * (1.0 - join);
      apartAll += apart;
      vec2 gd = (local - uNearGlow[i].xy) / max(uNearGlow[i].z, 1.0);
      float glow = uNearGlow[i].w * exp(-dot(gd, gd));
      float light = uNearLight[i].w * max(1.0 - length(local - uNearLight[i].xy) / max(uNearLight[i].z, 1e-3), 0.0);
      glowNear += apart * glow;
      lightNear += apart * light;
      glowJoined += join * glow;
      lightJoined += join * light;
    }
    side = mine - nearest;
    share = clamp(0.5 - side / (4.0 * uDevicePx), 0.0, 1.0);
    // Lengths built into the look (in design units) follow the shared design unit.
    scale = sumScale / nearTotal;
    bevel = sumBevel / nearTotal;
    refract = sumRefract / nearTotal;
    blurShift = uBlurShift + log2(max(scale, 1e-3));
    shadowAmount = sumShadow.x / nearTotal;
    shadowSoft = sumShadow.y / nearTotal;
    shadowOffset = sumShadow.z / nearTotal;
    ny = sumPlace.x / nearTotal;
    nx = sumPlace.y / nearTotal;
    ly = sumPlace.z / nearTotal;
    if (dot(sumDir, sumDir) > 1e-6) lightDir = normalize(sumDir);
    lineAlpha = sumAlpha / nearTotal;
    if (sumAlpha > 1e-4) {
      lineColor = sumLine / sumAlpha;
      lineWidth = sumWidth / sumAlpha;
    }
    mirrorShape = sumMirror / nearTotal;
    glowNear = glowNear / nearTotal + glowJoined;
    lightNear = lightNear / nearTotal + lightJoined;
    ownLight = 1.0 - apartAll / nearTotal;
  }

  // Drop shadow: tight + ambient, kept near the glass, faded before the canvas edge.
  float vFade = smoothstep(-0.1, 0.9, ny) * 0.92 + 0.08;
  // (uShadowFlush: the shadow is whole from the edge on, with no lighter band between it and the glass.)
  float outside = mix(smoothstep(-4.0 * scale, 14.0 * scale, dist), 1.0, uShadowFlush);
  float near = 1.0 - smoothstep(-6.0 * scale, shadowSoft, caster(local - vec2(0.0, shadowOffset)));
  float far = 1.0 - smoothstep(-10.0 * scale, shadowSoft * 1.5, caster(local - vec2(0.0, shadowOffset * 1.6)));
  float border = min(min(px.x, px.y), min(uSize.x - px.x, uSize.y - px.y));
  float sh = clamp((near + far) * shadowAmount * vFade * outside, 0.0, 0.85) * smoothstep(0.0, 14.0, border);
  vec4 outsideCol = vec4(0.0, 0.0, 0.0, 1.0 - dim(1.0 - sh));

  // Glow (see below): its strength here. It stays inside the glass unless a halo is asked for
  // (uGlowHalo: 1 = around the body, 2 = around the blob; and how much).
  float glowAt = 0.0;
  if (uGlow.w > 0.0) {
    vec2 gd = (local - uGlow.xy) / max(uGlow.z, 1.0);
    glowAt = uGlow.w * exp(-dot(gd, gd));
    if (uGlowHalo.x > 0.5) {
      // Past that edge it brightens the page the same way: the page's own colour at its
      // brightest, laid over just thick enough to lift the surface colour to L^(1 / (1 + halo)).
      float edgeDist = uGlowHalo.x > 1.5 ? roundRect(local - uBlob.xy, uBlob.zw, uBlobShape.x) : bodyRect(local - vec2(uBodyX, 0.0), uCorners);
      float halo = glowAt * uGlowHalo.y * exp(-max(edgeDist, 0.0) / 28.0) * smoothstep(0.0, 14.0, border);
      float pageL = max(dot(uSurface, vec3(0.2126, 0.7152, 0.0722)), 1e-4);
      float pageMax = max(max(uSurface.r, uSurface.g), uSurface.b);
      float cover = clamp((pow(pageL, 1.0 / (1.0 + halo)) / pageL - 1.0) * pageMax / max(1.0 - pageMax, 1e-3), 0.0, 1.0);
      outsideCol = vec4(uSurface / max(pageMax, 1e-3) * cover, cover + outsideCol.a * (1.0 - cover));
    }
  }

  // Outside the glass the shadow (and the halo) is the whole pixel: about half of every canvas
  // stops here, before the bevel, the bend and the light are worked out.
  float aa = max(fwidth(dist), 1e-4);
  float mask = 1.0 - smoothstep(-aa, aa, dist);
  // Past the line, the neighbour's own canvas draws the body: here only this glass's share of the
  // shadow the two cast together. Along the line the two canvases cross-fade over a few px: the
  // one beneath draws its glass a little past the line, and the one above fades in over it, so
  // what little the two pictures differ by (each blurs its own picture of the page) does not show
  // as a line. cover: how much of the glass this canvas draws here.
  float cover = 1.0;
  if (uNearCount > 0.0) {
    outsideCol *= share;
    float fade = 4.0 * uCssPx;
    for (int i = 0; i < 4; i++) {
      if (float(i) >= uNearCount) break;
      float s = mine - nearD[i];
      if (uNearPair[i].x > 0.5) cover *= step(s, fade + 2.0 * uDevicePx);
      else cover *= smoothstep(fade, -fade, s);
    }
    if (cover <= 0.0 && !pre) {
      outColor = outsideCol * (1.0 - mask);
      return;
    }
  }
  if (mask <= 0.0 && !pre) {
    outColor = outsideCol;
    return;
  }

  // The lighting belongs to the body. A melted blob takes none of it (no reflection, inner
  // shading, rim light or caustic): its face stays flat, and the light fades out where it begins.
  float lit = 1.0;
  if (uBlobShape.y > 0.0) lit = 1.0 - smoothstep(-2.0, 8.0, bodyRect(local - vec2(uBodyX, 0.0), uCorners));
  // A blob with a glass of its own: its tint, frost and bend take over where the light leaves.
  float own = (1.0 - lit) * uBlobLine.z;
  float frostCover = mix(uFrost, uBlobMat.x, own);
  float frostBlur = mix(uFrostBlur, uBlobMat.y, own);
  float bendCurve = mix(uBendCurve, uBlobMat.z, own);
  float edgeBand = mix(uEdgeBand, uBlobMat.w, own);

  // Surface normal from the bevel height field.
  float e = 1.25 * scale;
  float h = height(local, bevel);
  vec2 grad = vec2(height(local + vec2(e, 0.0), bevel) - h, height(local + vec2(0.0, e), bevel) - h) / e;
  vec3 normal = normalize(vec3(-grad * 42.0 * scale, 1.0));
  float depth = clamp(1.0 - h, 0.0, 1.0);
  float edge = 1.0 - smoothstep(0.0, bevel * edgeBand, -dist);
  vec2 dir = normalize(vec2(shape(local + vec2(e, 0.0)) - dist, shape(local + vec2(0.0, e)) - dist) + 1e-6);

  vec3 glass;
  if (uTextured > 0.5 && uBezel.x > 0.0) {
    // Bezel bend (Glisse's optics, MIT). uBezel: the bevel's width, the pull at the very edge
    // (design units), the zoom, and how far apart the colours are read along the pull.
    // The way in from the rim turns smoothly round each corner: that of a shape whose corners
    // are at least as round as the bevel is wide (the field; see uFieldRadius).
    float fd = field(local);
    vec2 way = normalize(vec2(field(local + vec2(e, 0.0)) - fd, field(local + vec2(0.0, e)) - fd) + 1e-6);
    float x = clamp(-dist / uBezel.x, 0.0, 1.0);
    float pull = uBezel.y * (1.0 - sqrt((2.0 - x) * x));
    vec2 middle = uCenter + vec2(uBodyX, 0.0);
    vec2 base = middle + (local - vec2(uBodyX, 0.0)) / uBezel.z - way * pull;
    vec2 spread = way * pull * uBezel.w;
    // (Read apart by under a fifth of a device px, the colours are one reading.)
    bool split = dot(spread, spread) * uUnit * uUnit >= 0.04;
    if (frostBlur > 0.0 && dist < frostReach) {
      // Frosted: each colour gathers its own patch, where the weight of its readings lies.
      // (Deep in large glass it is read from the frost's own picture, as on every other bend.)
      float deep = frostDeep(dist);
      vec3 frost = deep > 0.0 ? frostPicture() : vec3(0.0);
      if (deep < 1.0) {
        vec3 here = split
          ? vec3(frosted(base + spread * 0.7778, frostBlur).r, frosted(base, frostBlur).g, frosted(base - spread * 0.7778, frostBlur).b)
          : frosted(base, frostBlur);
        frost = mix(here, frost, deep);
      }
      if (pre) {
        outColor = vec4(frost, 1.0);
        return;
      }
      glass = frost;
    } else if (split) {
      // Seven readings along the bend: red weighted to the far end, blue to the near, green
      // between, each as soft as the readings are apart, so the colours run into each other.
      float wide = max(log2(max(length(spread) * uUnit / 3.0, 1.0)), 0.0);
      vec3 a = backdrop(toUv(base + spread), wide);
      vec3 b = backdrop(toUv(base + spread * 0.6667), wide);
      vec3 c = backdrop(toUv(base + spread * 0.3333), wide);
      vec3 d = backdrop(toUv(base), wide);
      vec3 f = backdrop(toUv(base - spread * 0.3333), wide);
      vec3 g = backdrop(toUv(base - spread * 0.6667), wide);
      vec3 k = backdrop(toUv(base - spread), wide);
      glass = vec3(
        (a.r + b.r * 0.6667 + c.r * 0.3333) * 0.5,
        (b.g * 0.3333 + c.g * 0.6667 + d.g + f.g * 0.6667 + g.g * 0.3333) / 3.0,
        (f.b * 0.3333 + g.b * 0.6667 + k.b) * 0.5);
    } else {
      glass = backdrop(toUv(base), 0.0);
    }
    if (uSaturation != 1.0) glass = max(mix(vec3(dot(glass, vec3(0.2126, 0.7152, 0.0722))), glass, uSaturation), 0.0);
  } else if (uTextured > 0.5 && (uRadial.x > 0.0 || uRadial.y > 0.0)) {
    // Radial bend, then frost: the old SVG card's rim.
    float ratio = radialRatio(dist);
    float sharpLod = max(uBlurShift, 0.0);
    if (uFrostBlur > 0.0 && dist < frostReach) {
      float deep = frostDeep(dist);
      vec3 frost = deep > 0.0 ? frostPicture() : vec3(0.0);
      if (deep < 1.0) frost = mix(frostedRadial(local, dist, uFrostBlur * mix(1.0, uFrostEdge, pow(ratio, 1.3))), frost, deep);
      if (pre) {
        outColor = vec4(frost, 1.0);
        return;
      }
      glass = uFrostMix < 1.0 ? mix(bent(uCenter + local, radialBend(local, dist), uDisp * 0.35, sharpLod), frost, uFrostMix) : frost;
    } else {
      glass = bent(uCenter + local, radialBend(local, dist), uDisp * 0.35, sharpLod);
    }
    if (uSaturation != 1.0) glass = max(mix(vec3(dot(glass, vec3(0.2126, 0.7152, 0.0722))), glass, uSaturation), 0.0);
  } else if (uTextured > 0.5) {
    // Refraction: magnify the middle, bend inwards at the rim, split colours slightly.
    // A lens with square corners (uBand > 0) bends deeper than its corner radius. The
    // bend then follows a shape whose corners are at least that round: on the real
    // shape its direction would break along the diagonals. Mask and light keep the real shape.
    float bendEdge = edge;
    vec2 bendDir = dir;
    if (uBand > 0.0) {
      float fd = field(local);
      bendDir = normalize(vec2(field(local + vec2(e, 0.0)) - fd, field(local + vec2(0.0, e)) - fd) + 1e-6);
      bendEdge = 1.0 - smoothstep(0.0, uBand, -fd);
    }
    vec2 magnified = local / (uMag * h + 1.0);
    vec2 bend = -bendDir * refract * pow(bendEdge, bendCurve);
    float split = uDisp * 0.35 * (1.0 - own);
    float lod = max(mix(uBlurCenter, uBlurEdge, pow(bendEdge, 1.3)) + blurShift, 0.0);
    vec2 at = uCenter + magnified;
    if (frostBlur > 0.0 && dist < frostReach) {
      // Frosted (inside the glass only: outside, nothing of it shows). The frost hides the
      // colour split, so one bent point is enough; uFrostMix lets the sharp bend show through.
      float deep = frostDeep(dist);
      vec3 frost = deep > 0.0 ? frostPicture() : vec3(0.0);
      if (deep < 1.0) frost = mix(frosted(at + bend, frostBlur * mix(1.0, uFrostEdge, pow(bendEdge, 1.3))), frost, deep);
      if (pre) {
        outColor = vec4(frost, 1.0);
        return;
      }
      glass = uFrostMix < 1.0 ? mix(bent(at, bend, split, lod), frost, uFrostMix) : frost;
    } else {
      glass = bent(at, bend, split, lod);
    }
    // Vibrancy: what shows through, more (or less) saturated; a blob's own glass has its own.
    float vivid = mix(uSaturation, uBlobLook.w, own);
    if (vivid != 1.0) glass = max(mix(vec3(dot(glass, vec3(0.2126, 0.7152, 0.0722))), glass, vivid), 0.0);
  } else {
    // Tinted glass: its own colour in the middle, thinning towards the rim.
    glass = mix(uSurface, uColor, 1.0 - edge * uEdgeClear);
  }

  // (The frost's own pass ends here: where there is no frost, its picture is empty.)
  if (pre) {
    outColor = vec4(0.0);
    return;
  }

  // Top reflection.
  float top = ((1.0 - smoothstep(-0.05, 0.75, ny)) * (1.0 - nx * 0.12) * uTopRefl * 0.6 + uTopBase) * lit;
  vec3 topDim = dim(1.0 - vec3(1.0, 1.0, 0.72) * top);
  glass *= topDim;
  vec3 seenThrough = glass;

  // Frosted resting state: a still lens is the flat highlight colour.
  glass = mix(glass, mix(uColor, uBlobLook.rgb, own), frostCover * step(0.5, uTextured));
  // Melted into a neighbour (COHESION), the glass turns into that one's tint or colour across the
  // bridge. Clear glass beside tinted turns all the way by the line, for the tinted side cannot
  // draw what lies behind: that one keeps its own look, and the clear side meets it there.
  float mirrorShare = 1.0;
  if (uNearCount > 0.0) {
    vec3 sumLook = glass;
    float sumW = 1.0;
    float sumMirrors = 1.0;
    for (int i = 0; i < 4; i++) {
      if (float(i) >= uNearCount) break;
      bool clearNear = uNearLook[i].y > 0.5;
      float t = clearNear == (uTextured > 0.5) ? nearT[i] : (clearNear ? 0.0 : min(1.0, 2.0 * nearT[i]));
      float w = t / max(1.0 - t, 1e-4);
      vec3 look = clearNear ? mix(seenThrough, uNearTint[i].rgb, uNearTint[i].a) : mix(uSurface, uNearTint[i].rgb, 1.0 - edge * uEdgeClear) * topDim;
      sumLook += w * look;
      sumW += w;
      sumMirrors += w * uNearMirror[i].w;
    }
    glass = sumLook / sumW;
    // What it mirrors is shared the same way: towards tinted glass, which mirrors nothing, it fades
    // out. Each canvas mirrors its own picture of the surroundings, so the mirror fades out across
    // the bridge too, to nothing on the line: the middle of one body mirrors nothing anyway.
    mirrorShare = sumMirrors / sumW;
    for (int i = 0; i < 4; i++) {
      if (float(i) >= uNearCount) break;
      mirrorShare *= 1.0 - 4.0 * nearT[i] * (1.0 - nearT[i]);
    }
  }

  // Inner shading: just inside the rim, a wide band on the left, a deep ring.
  float up = clamp(-dir.y, 0.0, 1.0);
  float right = clamp(dir.x, 0.0, 1.0);
  float left = clamp(-dir.x, 0.0, 1.0);
  float down = clamp(dir.y, 0.0, 1.0);
  float inner = uInner * lit;
  float innerBand = smoothstep(bevel * -0.19, bevel * -0.024, dist);
  glass *= dim(1.0 - innerBand * (up + left * 0.6 + right * 0.3 + down * 0.15) * inner * 2.2);
  float deepBand = smoothstep(bevel * -0.73, bevel * -0.13, dist);
  glass *= dim(1.0 - deepBand * left * inner * 2.0);
  float hx = (dist + bevel * 0.45) / (bevel * 0.26);
  float ring = exp(-hx * hx);
  glass *= dim(1.0 - ring * (right * 0.9 + up * 0.5 + left * 0.4 + down * 0.3) * inner * 1.5);

  // Rim light + fresnel; leans a little towards the cursor when there is one.
  float fresnel = pow(clamp(1.0 - normal.z, 0.0, 1.0), 6.0);
  float rimW = max(uDevicePx * 1.1, scale) * uRimWidth;
  float rimLine = 1.0 - smoothstep(0.0, rimW * 1.6, abs(dist + rimW * 1.8));
  float fall = exp(-(ly / (30.0 * scale)) * (ly / (30.0 * scale)));
  float studio = right * right * fall * 0.9 + down * down * 0.2 + left * left * 0.55;
  float lightCos = dot(dir, lightDir);
  float facing = clamp(lightCos, 0.0, 1.0);
  float away = clamp(-lightCos, 0.0, 1.0);
  float aimed = facing * facing * 0.9 + away * away * 0.55;
  float lean = uLightMix * 0.4;
  float rimDir = mix(studio, aimed, lean);
  float front = mix(right, facing, lean);
  float back = mix(left, away, lean);
  // What this point of the glass mirrors. The bevel is a curved mirror: its very edge looks far
  // out, the way the rim faces there, and the look shortens with depth, down to nothing at the
  // band's inner end (uMirror.z). So a neighbour's picture is squeezed into the rim, deepest
  // where it is nearest and thinner as the rim turns away from it: a crescent on a round glass,
  // on a pill a band that tapers round the ends. Each point gathers a soft patch of the
  // surroundings (uSoft wide) at three places along its look, so the picture has no hard edge.
  // What the glass lies on is gathered the same way on the rim's inner side, as far in as the
  // look goes out (no further than the glass's shorter half): the mirror shows what differs from
  // that, so a picture the glass lies on is not taken for a neighbour. It counts once it differs
  // from the page's surface by more than a neighbour's colour can reach in through those soft
  // patches (uUnder: from where, and where in full): on a plain page it is the surface itself.
  float into = clamp(-dist / mirrorShape.x, 0.0, 1.0);
  float look = mirrorShape.y * (1.0 - into);
  vec2 rimAt = uCenter + local - dir * dist;
  vec2 across = vec2(-dir.y, dir.x) * mirrorShape.z * 0.7;
  bool mirrors = uMirror.x + uMirror.y > 0.0 && into < 1.0;
  float inside = min(uHalf.x, uHalf.y);
  vec3 seen = vec3(0.0);
  vec3 under = mirrors ? vec3(0.0) : uSurface;
  for (int i = 0; i < 3; i++) {
    float ahead = look * (0.4 + 0.3 * float(i));
    vec2 at = rimAt + dir * ahead;
    seen += (around(at, mirrorShape.z) * 0.4 + around(at + across, mirrorShape.z) * 0.3 + around(at - across, mirrorShape.z) * 0.3) * uSeen[i];
    if (mirrors) {
      vec2 below = rimAt - dir * min(ahead, inside);
      under += (around(below, mirrorShape.z) * 0.4 + around(below + across, mirrorShape.z) * 0.3 + around(below - across, mirrorShape.z) * 0.3) * uSeen[i];
    }
  }
  vec3 lies = abs(under - uSurface);
  under = mix(uSurface, under, smoothstep(uUnder.x, uUnder.y, max(max(lies.r, lies.g), lies.b)));
  // The light is white where it lands; the far side and the bottom are lit by what bounces back
  // from the surroundings, and take their colour (white from anything dark or grey).
  float seenMax = max(max(seen.r, seen.g), seen.b);
  vec3 bounce = mix(vec3(1.0), seen / max(seenMax, 1e-3), smoothstep(0.08, 0.5, seenMax) * uBounce.y);
  vec3 rimCol = mix(vec3(1.0), bounce, down * 0.6);
  rimCol = mix(rimCol, bounce * uBounce.x, back * 0.85);
  glass += rimCol * (rimLine * rimDir * uRim + fresnel * front * uFresnel * step(0.001, uRim)) * lit;

  // Reflection: the rim mirrors what differs from what the glass lies on (the page's surface, or
  // the picture under it). A neighbour of another colour shows on the rim that faces it; a darker
  // one dims it a little. What lies under the glass itself shows through it and is mirrored
  // nowhere: the tint covers the glass to its edge.
  // (uMirror: on the line, in the band inside it, that band's depth, the dimming. uSeen.w: the gain.)
  // much: how far what is seen differs from what is under; hue: that difference at full strength.
  vec3 differs = (seen - under) * uSeen.w;
  float much = max(max(abs(differs.r), abs(differs.g)), abs(differs.b));
  vec3 hue = differs / max(much, 1e-4);
  much = min(much, 1.0);
  // On the rim it is the rim light's own line, no thicker; the band begins inside that line.
  float band = pow(1.0 - into, uFall) * uMirror.y * smoothstep(0.0, rimW * 1.8, -dist);
  float mirror = min(lit * max(rimLine * uMirror.x, band), 1.0) * much * mirrorShare;
  // What it lacks of the colour under the glass is taken out of the glass; then the glass is
  // lifted towards the neighbour's colour: dark glass mirrors it on any page.
  glass *= 1.0 - max(-hue, 0.0) * mirror * uMirror.w;
  glass += max(clamp(under + hue, 0.0, 1.0) - glass, 0.0) * mirror;

  // Glow: light let in at one point, fading smoothly with distance. It brightens whatever glass
  // is near, evenly from the middle to the rim, a melted blob included (the halo is above),
  // unless the light is kept to the body (uGlowBlob: how much of it the blob takes).
  // Melted, the light of a press on a neighbour runs on into this side of the bridge.
  float glassL = max(dot(glass, vec3(0.2126, 0.7152, 0.0722)), 1e-4);
  float glowHere = glowAt * mix(uGlowBlob, 1.0, lit);
  if (uNearCount > 0.0) glowHere = glowHere * ownLight + glowNear;
  glass *= pow(glassL, 1.0 / (1.0 + glowHere)) / glassL;

  // Pointer light (LIGHT): white laid over the glass, strongest where the press landed and falling
  // off evenly to nothing at its radius. (uLight: its centre, its radius, how white.)
  float white = uLight.w > 0.0 ? uLight.w * max(1.0 - length(local - uLight.xy) / max(uLight.z, 1e-3), 0.0) : 0.0;
  if (uNearCount > 0.0) white = white * ownLight + lightNear;
  if (white > 0.0) glass = mix(glass, vec3(1.0), min(white, 1.0));

  // Caustic: warm light gathering inside the bottom edge.
  glass += vec3(1.0, 0.92, 0.86) * smoothstep(0.72, 0.98, depth) * down * uCaustic * lit;

  // Bordered body (outline buttons): a flat line just inside the edge.
  glass = mix(glass, lineColor, smoothstep(-lineWidth - aa, -lineWidth + aa, dist) * lineAlpha);
  // An outline on the very edge, over that line: what is left of the line shows just inside it.
  if (uOutlineWidth > 0.0) glass = mix(glass, uOutline.rgb, smoothstep(-uOutlineWidth - aa, -uOutlineWidth + aa, dist) * uOutline.a);
  // The light on a bezel's rim (Glisse's, as iOS draws it): a line brightest at the very edge
  // and gone 1.22px in, slightly bowed. A light from the upper left lights the left side and the
  // top, its echo the right side and the bottom; it fades out over the corners between and is a
  // little wider on the two it faces.
  if (uBezelShine > 0.0) {
    float toLight = abs(dir.x + dir.y);
    float along = max(-dist, 0.0) / (1.22 * uCssPx * sqrt(max(1.0, toLight)));
    if (along < 1.0) glass = mix(glass, vec3(1.0), uBezelShine * pow(min(1.0, toLight), 1.5) * (1.0 - pow(along, 1.5)));
  }
  // ...and the line of a blob with its own glass, in its own shade.
  glass = mix(glass, vec3(uBlobLine.w), smoothstep(-uBlobLine.x - aa, -uBlobLine.x + aa, dist) * uBlobLine.y * own);
  vec4 col = mix(outsideCol, vec4(clamp(glass, 0.0, 1.0), 1.0), mask * cover);
  // Front layer (selected labels) sits on the frosted pill and fades as the lens clears.
  vec4 fg = texture(uFront, gl_FragCoord.xy / uSize) * mask * cover * uFrost * step(0.5, uTextured);
  outColor = fg + col * (1.0 - fg.a);
}
`;function Ro(){let n=document.createElement("canvas"),e=n.getContext("webgl2",{alpha:!0,premultipliedAlpha:!0,antialias:!1});if(!e)return null;let s=(t,o)=>{let l=e.createShader(t);return l?(e.shaderSource(l,o),e.compileShader(l),l):null},d=s(e.VERTEX_SHADER,ko),c=s(e.FRAGMENT_SHADER,To),g=e.createProgram();if(!d||!c||!g)return null;if(e.attachShader(g,d),e.attachShader(g,c),e.linkProgram(g),!e.getProgramParameter(g,e.LINK_STATUS)){for(let t of[d,c])e.getShaderParameter(t,e.COMPILE_STATUS)||console.warn("[liquid-glass] shader failed to compile",e.getShaderInfoLog(t));return null}e.useProgram(g),e.bindBuffer(e.ARRAY_BUFFER,e.createBuffer()),e.bufferData(e.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),e.STATIC_DRAW);let B=e.getAttribLocation(g,"a");e.enableVertexAttribArray(B),e.vertexAttribPointer(B,2,e.FLOAT,!1,0,0);let M=()=>{let t=document.createElement("canvas");return{canvas:t,ctx:t.getContext("2d")}},R=t=>{e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,t?e.LINEAR_MIPMAP_LINEAR:e.LINEAR)},y=t=>{let o=e.createTexture();return e.bindTexture(e.TEXTURE_2D,o),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,1,1,0,e.RGBA,e.UNSIGNED_BYTE,new Uint8Array(4)),R(t),t&&e.generateMipmap(e.TEXTURE_2D),o},p=M(),w=(t,o,l,i)=>{let a=o.width,r=o.height;if(!t.tex||t.w!==a||t.h!==r?(t.tex&&e.deleteTexture(t.tex),t.tex=e.createTexture(),e.bindTexture(e.TEXTURE_2D,t.tex),R(l),e.texStorage2D(e.TEXTURE_2D,l?Math.floor(Math.log2(Math.max(a,r)))+1:1,e.RGBA8,a,r),t.w=a,t.h=r,i=null):e.bindTexture(e.TEXTURE_2D,t.tex),i&&p.ctx){let u=Math.min(a,Math.max(p.canvas.width,i.w)),m=Math.min(r,Math.max(p.canvas.height,i.h));(p.canvas.width!==u||p.canvas.height!==m)&&(p.canvas.width=u,p.canvas.height=m),i={x:Math.min(i.x,a-u),y:Math.min(i.y,r-m),w:u,h:m};let f=p.ctx;f.globalCompositeOperation="copy",f.imageSmoothingEnabled=!1,f.drawImage(o,i.x,i.y,i.w,i.h,0,0,i.w,i.h),e.texSubImage2D(e.TEXTURE_2D,0,i.x,r-i.y-i.h,e.RGBA,e.UNSIGNED_BYTE,p.canvas)}else i=null,e.texSubImage2D(e.TEXTURE_2D,0,0,0,e.RGBA,e.UNSIGNED_BYTE,o);return l&&e.generateMipmap(e.TEXTURE_2D),i??null},L=M(),D=M();if(!L.ctx||!D.ctx)return null;let C=12,A=new Map,H=0,j=(t,o)=>{let l=M();return l.canvas.width=t,l.canvas.height=o,l},v=(t,o,l,i)=>{let a=`${t}x${o}|${l}x${i}`,r=A.get(a);if(!r){if(A.size>=C){let u="",m=1/0;for(let[k,h]of A)h.used<m&&([u,m]=[k,h.used]);let f=A.get(u);for(let k of f?[f.back,f.front]:[])k&&(k.canvas.width=k.canvas.height=0);A.delete(u)}A.set(a,r={back:j(t,o),front:null,used:0})}return l&&!r.front&&(r.front=j(l,i)),r.used=++H,r},F={most:2},Y=(t,o)=>{let l=t.refraction;if(!l||t.blob?.material||N(l.blurMix??1)<1)return 0;let i=Math.max(0,l.blur??0)*Math.min(1,Math.max(.05,t.tune?.frostEdge??1))*o;return i>0?N(Math.floor(Math.log2(i*.8)-.5),0,F.most):0},E=new Map,z=M();if(!z.ctx)return null;let W=[],$=new Map,V=.5,xe=400,de=2e3,I=!1,x=!1,O={back:y(!0),front:y(!1)};e.activeTexture(e.TEXTURE3),e.bindTexture(e.TEXTURE_2D,O.front),e.activeTexture(e.TEXTURE0);let pe=120;e.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,!0),e.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!0),e.uniform1i(e.getUniformLocation(g,"uBack"),0),e.uniform1i(e.getUniformLocation(g,"uFront"),1),e.uniform1i(e.getUniformLocation(g,"uAround"),2);let Ee={area:15e4,sigma:5,texel:2.5,most:3};e.uniform1i(e.getUniformLocation(g,"uFrostPic"),3);let Ke=e.getUniformLocation(g,"uFrostPass"),ft=0,J={tex:null,fbo:null,w:0,h:0,broken:!1},Ct=(t,o)=>{if(J.broken)return!1;if(J.tex&&J.w>=t&&J.h>=o)return!0;let l=Math.max(J.w,t),i=Math.max(J.h,o);return J.tex&&e.deleteTexture(J.tex),J.tex=e.createTexture(),e.activeTexture(e.TEXTURE3),e.bindTexture(e.TEXTURE_2D,J.tex),R(!1),e.texStorage2D(e.TEXTURE_2D,1,e.RGBA8,l,i),J.fbo??(J.fbo=e.createFramebuffer()),e.bindFramebuffer(e.FRAMEBUFFER,J.fbo),e.framebufferTexture2D(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,J.tex,0),J.broken=e.checkFramebufferStatus(e.FRAMEBUFFER)!==e.FRAMEBUFFER_COMPLETE,e.bindFramebuffer(e.FRAMEBUFFER,null),J.w=l,J.h=i,!J.broken},ae=new Map,tn=t=>(ae.has(t)||ae.set(t,e.getUniformLocation(g,t)),ae.get(t)??null),ke=[],st=[],Ze=[],b=(t,o,l,i,a)=>{st.push(t),Ze.push(l===void 0?1:i===void 0?2:a===void 0?3:4),ke.push(o,l??0,i??0,a??0)},Ot=new Map,nn=()=>{for(let t=0;t<st.length;t++){let o=t*4,l=ke[o],i=ke[o+1],a=ke[o+2],r=ke[o+3],u=Ot.get(st[t]);if(u&&u[0]===l&&u[1]===i&&u[2]===a&&u[3]===r)continue;u?[u[0],u[1],u[2],u[3]]=[l,i,a,r]:Ot.set(st[t],u=[l,i,a,r]);let m=tn(st[t]);Ze[t]===1?e.uniform1f(m,l):Ze[t]===2?e.uniform2f(m,l,i):Ze[t]===3?e.uniform3f(m,l,i,a):e.uniform4f(m,l,i,a,r)}},zt=new WeakMap,He=new Set,It=window.matchMedia("(prefers-reduced-motion: reduce)"),Et=!1,ge=document.createElement("canvas");ge.width=ge.height=1;let Ie=ge.getContext("2d",{willReadFrequently:!0}),Ue=/^(?:#[0-9a-f]{3,8}|(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\([^()]*\)|black|white|transparent)$/i,Te=new Map,kt=t=>{if(!Ie)return[1,1,1,1];let o=Ue.test(t)&&!/currentcolor/i.test(t),l=o?Te.get(t):void 0;if(l)return[l[0],l[1],l[2],l[3]];let i=document.createElement("span");i.style.color=t,document.body.appendChild(i);let a=getComputedStyle(i).color;i.remove(),Ie.clearRect(0,0,1,1),Ie.fillStyle=a,Ie.fillRect(0,0,1,1);let[r,u,m,f]=Ie.getImageData(0,0,1,1).data;return o&&(Te.size>400&&Te.clear(),Te.set(t,[r/255,u/255,m/255,f/255])),[r/255,u/255,m/255,f/255]},Q={x:0,y:0,active:!1,moved:!1,mix:0},q={x:0,y:0,over:null,id:-1},De=new Map,Je=!1,re=t=>t.canvas.parentElement,mt=t=>!!t.blob&&Math.abs(q.x-(t.sx-t.bodyX+t.blob.x))<=t.blob.hx&&Math.abs(q.y-(t.sy+t.blob.y))<=t.blob.hy,pt=(t,o)=>{if((Math.abs(q.x-o.sx)>o.hx||Math.abs(q.y-o.sy)>o.hy)&&!mt(o))return!1;if(o.free)return!0;let l=re(t);return!!l&&q.over instanceof Node&&l.contains(q.over)&&!l.matches(':disabled, [data-disabled], [aria-disabled="true"]')},Fe=t=>{let o=re(t);for(let[l,i]of De){let a=re(l);if(l!==t&&!i.free&&l.visible&&o&&a&&a!==o&&o.contains(a)&&pt(l,i))return!1}return!0},Xe=(t,o,l)=>{let i=De.get(t);if(!i)return!1;let a=i.press||i.key,r=Ae.on&&a?Ae.press:0;if(l){let u=i.glow.x!==r;return i.glow.x=r,i.glow.v=0,u}return at(i.glow,r,a?{omega:2*Math.PI/Math.max(Ae.rise,.01),zeta:N(1-Ae.riseBounce,.05,1)}:{omega:2*Math.PI/Math.max(Ae.fade,.01),zeta:1},o)},on=":is([role=option],[role=menuitem],[data-glass-item],[data-glass-pick])",Qe=new Map,et=(t,o=!1)=>{if(o)return{...et(t),...So};if(t<=0)return Qt;if(t>=1)return Tn;let l={...Qt};for(let i of Object.keys(l))l[i]=je(Qt[i],Tn[i],t);return l},gt=(t,o,l,i,a,r=!1,u=!1)=>{let m=re(t);if(!m)return null;let f=Qe.get(t);f||Qe.set(t,f={glow:{x:0,v:0},spread:{x:0,v:0},x:0,y:0,hold:0,level:0,small:0,height:0,by:-1,key:!1,choice:!1,halo:!1,brief:!1});let k=m.getBoundingClientRect();f.glow.x<.08&&(f.spread.x=f.spread.v=0),f.x=o===void 0?0:N(o-(k.left+k.width/2),-k.width/2,k.width/2),f.y=l===void 0?0:N(l-(k.top+k.height/2),-k.height/2,k.height/2),f.choice=!!i,f.halo=r,f.brief=u,f.height=(i??a??m).offsetHeight,f.small=i?0:1-fn(2,2.4,(a??m).offsetWidth/Math.max(f.height,1));let h=et(f.small,f.brief);return f.level=Math.min(Math.max(f.glow.x,0)+(i?h.select:1),h.stack),f.hold=h.hold,le(),f},Ut=(t,o,l)=>{let i=Qe.get(t);if(!i)return!1;if(l){let k=i.glow.x!==0;return i.glow.x=i.glow.v=i.spread.x=i.spread.v=i.hold=0,k}let a=i.by!==-1||i.key||i.hold>0,r=i.hold>0;i.hold=Math.max(0,i.hold-o);let u=et(i.small,i.brief),m=at(i.glow,a?i.level:0,{omega:a?u.riseSpeed:u.fadeSpeed,zeta:1},o),f=at(i.spread,a||i.glow.x>.004?1:0,{omega:u.spreadSpeed,zeta:1},o);return r||m||f&&i.glow.x>.004},bt=t=>{let o=Qe.get(t);if(!o||o.glow.x<=.004)return;let l=et(o.small,o.brief),i=Math.max(.5,t.grow??1),a=N(o.spread.x),r=o.choice?l.selectReach+l.selectSpread*a:l.reach+l.spread*a;return{x:o.x/i,y:o.y/i,r:o.height*r,amount:Math.max(0,o.glow.x)*l.amount,blob:1,halo:o.halo?{around:"body",amount:l.halo}:void 0}},Re=new Map,Xt=t=>{let o=Re.get(t);return o||Re.set(t,o={x:{x:0,v:0},y:{x:0,v:0},by:null,driftX:0,driftY:0,own:null,moved:"",scaled:""}),o},At=(t,o)=>{let l=t.getBoundingClientRect();return{x:l.left+l.width/2-o.x.x,y:l.top+l.height/2-o.y.x}},Wt=(t,o)=>{o.by=null,t.held=!1},pn=(t,o,l)=>{let i=Re.get(t);if(!i&&t.grow===void 0)return!1;let a=re(t);if(!a)return!1;let r=i??Xt(t);r.by&&(t.pull!==!0||!K.on)&&Wt(t,r);let u=1,m=1,f=!1;if(l)r.x.x=r.x.v=r.y.x=r.y.v=r.driftX=r.driftY=0;else if(r.by||r.x.x!==0||r.y.x!==0||r.x.v!==0||r.y.v!==0||r.driftX!==0||r.driftY!==0){let Se=Math.max(a.offsetWidth,1),we=Math.max(a.offsetHeight,1),ce=Math.max(Se,we),fe=ce<=K.smallUntil,Ve=0,yt=0,U=r.by;if(U){let me=At(a,r),Gt=fe?U.nowX-U.x-(me.x-U.cx):U.nowX-N(U.nowX,me.x-Se/2,me.x+Se/2),oe=fe?U.nowY-U.y-(me.y-U.cy):U.nowY-N(U.nowY,me.y-we/2,me.y+we/2),_e=fe?K.smallReach+K.smallReachPerPx*ce:Math.min(K.reachMax,K.reach+K.reachPerPx*ce);Ve=Qn(Gt,_e,K.resistance),yt=Qn(oe,_e,K.resistance),o>0&&(r.driftX+=((me.x-U.lastX)/o-r.driftX)*Math.min(1,o*K.driftIn),r.driftY+=((me.y-U.lastY)/o-r.driftY)*Math.min(1,o*K.driftIn)),U.lastX=me.x,U.lastY=me.y}else r.driftX=Math.abs(r.driftX)<1?0:r.driftX*Math.exp(-o*K.driftOut),r.driftY=Math.abs(r.driftY)<1?0:r.driftY*Math.exp(-o*K.driftOut);let Ye=U?{omega:2*Math.PI/(K.follow+K.followPerPx*U.size),zeta:1}:{omega:2*Math.PI/K.release,zeta:1-K.releaseBounce},sn=at(r.x,Ve,Ye,o),Rt=at(r.y,yt,Ye,o),ln=fe?K.smallStretchMax:K.stretchMax,Vt=(me,Gt,oe)=>Math.min(ln,K.stretch*Math.abs(me.x)/Gt+K.stretchPerSpeed*Math.abs(me.v)+K.stretchPerDrift*Math.abs(oe)),Yt=Vt(r.x,Se,r.driftX),qt=Vt(r.y,we,r.driftY);u=(1+Yt)/Math.sqrt(1+qt),m=(1+qt)/Math.sqrt(1+Yt),f=!!U||sn||Rt||r.driftX!==0||r.driftY!==0}let k=Math.abs(r.x.x)>.01||Math.abs(r.y.x)>.01,h=`${r.x.x.toFixed(3)}px`,P=`${r.y.x.toFixed(3)}px`,G=k?r.own?`calc(${r.own[0]} + ${h}) calc(${r.own[1]??"0px"} + ${P})`:`${h} ${P}`:"",T=t.grow??1,_=Math.abs(u-1)<1e-4&&Math.abs(m-1)<1e-4,ue=_?T===1?"":T.toFixed(4):`${(T*u).toFixed(5)} ${(T*m).toFixed(5)}`;(G!==r.moved||ue!==r.scaled)&&(f=!0),G!==r.moved&&(a.style.translate=r.moved=G),ue!==r.scaled&&(a.style.scale=r.scaled=ue);let te=t.pulled??(t.pulled={x:0,y:0,sx:1,sy:1});return te.x=k?r.x.x:0,te.y=k?r.y.x:0,te.sx=_?1:u,te.sy=_?1:m,f},se=t=>{let o=Q.x-t.screenX,l=Q.y-t.screenY,i=Math.hypot(o,l),a=t.cursorLight?Q.mix:0;return{aim:a>0&&i>.5?Math.round(Math.atan2(l,o)*(360/Math.PI))*Math.PI/360:-Math.PI/2,mix:a}},We=(t,o)=>{let l=Ae.on&&o.pointerLight!==!1?N(t.glow.x):0;if(l<=0)return null;let i=.2126*o.surface[0]+.7152*o.surface[1]+.0722*o.surface[2],a=t.onBlob&&t.blob?Math.max(t.blob.hx,t.blob.hy):Math.max(o.hx,o.hy),r=N(Ae.size*2*a,Ae.sizeMin,Math.max(Ae.sizeMin,Ae.sizeMax));return[t.x,t.y,r,l*N(je(Ae.strengthDark,Ae.strength,fn(.25,.6,i)))]},ye=4,$e=Array.from({length:ye},(t,o)=>["uNear","uNearShape","uNearTint","uNearLine","uNearLook","uNearShade","uNearMirror","uNearGlow","uNearLight"].map(l=>`${l}[${o}]`)),ve=Array.from({length:ye},(t,o)=>`uNearPair[${o}]`),Z=$e[0].length*4+2,ie=t=>t.refraction?t.strength*Math.max(0,t.tune?.mirror??1)*N((1-t.refraction.frost)/.4):0,Me=t=>{let o=t.reflection?N(t.reflection.height*X.reach,X.reachMin,Math.max(X.reachMin,X.reachMax)):0;return{deep:Math.max(.01,X.depth)*Math.max(1,Math.min(t.hx,t.hy,o||1/0)),reach:ie(t)>0&&t.reflection?o:0,soft:Math.max(0,X.soft)*o}},ee=new Map,he=new Set,Oe=!1,Tt=(t,o)=>{let l=re(t);if(!l||!o||o.width<2||o.height<2)return null;let i=o.scale&&o.scale>0?o.scale:1,a=Math.max(0,Math.min(o.radius,o.hx-.5,o.hy-.5)),r=o.refraction?(o.band??0)*o.unit:0;return{v:t,m:o,host:l,g:i,sx:o.screenX,sy:o.screenY,x:o.screenX+o.bodyX*i,y:o.screenY,hx:Math.max(o.hx,.5*o.unit)*i,hy:Math.max(o.hy,.5*o.unit)*i,r:a*i,fr:Math.min(Math.max(a,r),Math.max(0,Math.min(o.hx,o.hy)-.5))*i,rest:en*o.unit*i,du:o.unit*i}},tt=(t,o,l,i,a)=>{let r=1/t.du,u=o.m,m=u.refraction,f=u.border?Math.max(0,u.borderWidth??1):0,k=u.border??u.color;a.push((o.x-t.sx)*r,(o.y-t.sy)*r,o.hx*r,o.hy*r),a.push(o.r*r,o.fr*r,Math.max(l*r,.001),Math.max(u.bevel,2)*o.du*r),a.push(u.color[0],u.color[1],u.color[2],m?N(m.frost):0),a.push(k[0],k[1],k[2],f>0?N(u.borderAlpha??1):0),a.push((m?.refract??0)*o.du*r,m?1:0,f*o.g*r,se(u).aim),a.push(u.shadow*u.strength,u.shadowSoftness*o.du*r,u.shadowOffset*o.du*r,o.du*r);let h=Me(u),P=ie(t.m);a.push(h.deep*o.g*r,h.reach*o.g*r,h.soft*o.g*r,P>0?ie(u)/P:0);let G=u.glow??bt(o.v);G?a.push((o.sx+G.x*o.g-t.sx)*r,(o.sy+G.y*o.g-t.sy)*r,G.r*o.g*r,Math.max(0,G.amount)):a.push(0,0,1,0);let T=De.get(o.v),_=T?We(T,u):null;_?a.push((o.sx+_[0]*o.g-t.sx)*r,(o.sy+_[1]*o.g-t.sy)*r,_[2]*o.g*r,_[3]):a.push(0,0,1,0),a.push(t.host.compareDocumentPosition(o.host)&Node.DOCUMENT_POSITION_FOLLOWING?1:0,i)},wt=t=>{let o=[],l=new Set;for(let u of He){if(u.button!==!0||!u.visible)continue;l.add(u);let m=t.get(u);m===void 0&&t.set(u,m=u.lens(!1));let f=Tt(u,m);f&&o.push(f)}he=l;let i=new Set,a=new Set,r=new Set;for(let u of o){let m=[];for(let G of o){if(G===u||u.host.contains(G.host)||G.host.contains(u.host))continue;let T=Rn(Math.min(u.rest,G.rest));if(T<=0)continue;let _=Math.max(Math.abs(G.x-u.x)-u.hx-G.hx,Math.abs(G.y-u.y)-u.hy-G.hy),ue=T*(1-fn(.5,1,_/T));ue>.05&&m.push({b:G,gap:_,k:ue,join:(1-fn(T/4,T/2,_))*N(rt.light)})}m.sort((G,T)=>G.gap-T.gap);let f=[],k=[];for(let{b:G,k:T,join:_}of m.slice(0,ye))tt(u,G,T,_,f),k.push(G.host);let h=ee.get(u.v);((h?.length??0)!==f.length||f.some((G,T)=>G!==h[T]))&&i.add(u.v),f.length?(ee.set(u.v,f),r.add(u.v)):ee.delete(u.v);let P=u.v.near??[];(P.length!==k.length||k.some(G=>!P.includes(G)))&&(u.v.near=k.length?k:void 0,a.add(u.v))}for(let u of[...ee.keys()])r.has(u)||(ee.delete(u),i.add(u));return{changed:i,regrouped:a}},it={grain:32,most:.85},nt=(t,o,l,i,a,r)=>{let u=o.refraction;if(!u?.part||r||(u.blur??0)>0||(u.radial??0)>0||u.bezel&&u.bezel.depth>0||u.magnify<=-1||o.blob||o.droplet&&o.droplet.r>0||o.droplets?.length||t.button===!0&&rt.on&&ee.get(t)?.length)return null;let m=o.unit,f=u.magnify>=0?1:1/(1+u.magnify),k=Math.max(o.hx,m/2)+2,h=Math.max(o.hy,m/2)+2,P=Math.abs(u.refract)*(1+.35*Math.abs(u.dispersion))*m,G=Math.max(u.blurCenter,u.blurEdge)+Math.log2(Math.max(m*l/2.27,.001)),T=2**(Math.ceil(Math.max(G,0))+2)+4,_=(ce,fe,Ve)=>{let yt=Math.max(0,Math.floor(N(ce*l,0,Ve)-T)),U=Math.min(Ve,Math.ceil(N(fe*l,0,Ve)+T)),Ye=Math.min(Ve,Math.ceil((U-yt)/it.grain)*it.grain);return[Math.max(0,Math.min(yt,Ve-Ye)),Ye]},[ue,te]=_(o.cx+Math.min(0,f*(o.bodyX-k))-P,o.cx+Math.max(0,f*(o.bodyX+k))+P,i),[Se,we]=_(o.cy-f*h-P,o.cy+f*h+P,a);return te*we<it.most*i*a?{x:ue,y:Se,w:te,h:we}:null},Dt=(t,o)=>!t||!!o&&t.x<=o.x&&t.y<=o.y&&t.x+t.w>=o.x+o.w&&t.y+t.h>=o.y+o.h,lt={pad:3,most:.85},_t=(t,o,l,i,a,r)=>{if(a||r||t.blob||t.droplet&&t.droplet.r>0||t.droplets?.length)return null;let u=t.unit,m=Math.max(t.hx/u,.5),f=Math.max(t.hy/u,.5),k=m,h=f,P=f;if(t.shadow*t.strength>0){let ce=t.shadowSoftness,fe=t.shadowOffset;if(!(ce>0)||!Number.isFinite(fe))return null;k=m+1.5*ce,h=f+Math.max(0,ce-fe,1.5*ce-1.6*fe),P=f+Math.max(0,ce+fe,1.5*ce+1.6*fe)}let G=u*o,T=(t.cx+t.bodyX)/u,_=t.cy/u,ue=Math.max(0,Math.floor((T-k)*G)-lt.pad),te=Math.min(l,Math.ceil((T+k)*G)+lt.pad),Se=Math.max(0,Math.floor((_-h)*G)-lt.pad),we=Math.min(i,Math.ceil((_+P)*G)+lt.pad);return te>ue&&we>Se&&(te-ue)*(we-Se)<lt.most*l*i?{x:ue,y:Se,w:te-ue,h:we-Se}:null},Ht=(t,o,l,i)=>{let a=i!==void 0?i:t.lens(o),r=zt.get(t);if(r||zt.set(t,r={sent:[],box:""}),!a||a.width<2||a.height<2){t.ctx.clearRect(0,0,t.canvas.width,t.canvas.height),r.sent.length=0;return}let u=`${a.left}|${a.top}|${a.width}|${a.height}`;if(u!==r.box){r.box=u;let S=t.canvas.style;S.left=`${a.left}px`,S.top=`${a.top}px`,S.width=`${a.width}px`,S.height=`${a.height}px`}let m=Math.min(window.devicePixelRatio||1,2),f=Math.max(2,Math.round(a.width*m)),k=Math.max(2,Math.round(a.height*m));(t.canvas.width!==f||t.canvas.height!==k)&&(t.canvas.width=f,t.canvas.height=k,r.sent.length=0);let h=a.unit,P=a.refraction,G=!0,T,_,ue=!!P&&P.paint.length>1,te=Y(a,m),Se=P?.part?nt(t,a,m,f,k,te):null;if(P){T=E.get(t),T||E.set(t,T={back:{tex:null,w:0,h:0},front:{tex:null,w:0,h:0},w:0,h:0,skip:0,at:0,held:null});let S=performance.now(),Le=T.w===f&&T.h===k&&T.skip===te,Be=Dt(T.held,Se);if(G=!l&&Le&&Be&&S-T.at<pe,!G){let ze=te?Math.max(2,Math.ceil(f/2**te)):f,ht=te?Math.max(2,Math.ceil(k/2**te)):k,Ce=v(ze,ht,ue?f:0,ue?k:0);Ce.back.ctx.setTransform(1,0,0,1,0,0),Ce.back.ctx.clearRect(0,0,ze,ht),te?Ce.back.ctx.setTransform(ze/a.width,0,0,ht/a.height,0,0):Ce.back.ctx.setTransform(m,0,0,m,0,0),ue&&Ce.front&&(Ce.front.ctx.setTransform(1,0,0,1,0,0),Ce.front.ctx.clearRect(0,0,f,k),Ce.front.ctx.setTransform(m,0,0,m,0,0)),G=P.paint(Ce.back.ctx,(Ce.front??D).ctx)===!1&&Le&&Be,G||(_=Ce,T.w=f,T.h=k,T.skip=te,T.at=S)}}ke.length=st.length=Ze.length=0;let we=P?N((1-P.frost)/.4):0,ce=a.strength*Math.max(0,a.tune?.mirror??1)*we,fe=ce>.001?a.reflection:void 0;if(o&&a.reflection&&!fe){let S=$.get(t);S&&(S.due=!0)}let Ve;if(fe){let S=$.get(t);S||$.set(t,S={pic:{tex:null,w:0,h:0},w:0,h:0,at:0,left:0,top:0,reach:0,due:!0,timer:0,busy:!1});let Le=S,Be=N(fe.height*X.reach,X.reachMin,Math.max(X.reachMin,X.reachMax)),ze=Math.max(2,Math.ceil((a.width+2*Be)*V)),ht=Math.max(2,Math.ceil((a.height+2*Be)*V)),Ce=performance.now();if((o||fe.live&&l||S.w!==ze||S.h!==ht||S.reach!==Be)&&(S.due=!0),S.due&&S.w&&I&&!fe.live&&Ce-S.at<de)S.busy=!0;else if(S.due&&S.w&&Ce-S.at<xe)S.timer||(S.timer=window.setTimeout(()=>{Le.timer=0,$.get(t)===Le&&(t.repaint=!0,le())},xe-(Ce-S.at)));else if(S.due){S.due=!1,(z.canvas.width!==ze||z.canvas.height!==ht)&&(z.canvas.width=ze,z.canvas.height=ht);let cn=z.ctx;cn.setTransform(1,0,0,1,0,0),cn.clearRect(0,0,ze,ht),cn.setTransform(V,0,0,V,Be*V,Be*V),fe.paint(cn,Be),Ve=S,S.w=ze,S.h=ht,S.at=Ce,S.left=a.left,S.top=a.top,S.reach=Be,W.push(S),G=!1}b("uAroundBox",(S.left-a.left-S.reach)/h,(S.top-a.top-S.reach)/h,S.w/V/h,S.h/V/h),b("uAroundScale",V*h),b("uReach",Be/h)}else b("uAroundBox",0,0,1,1),b("uAroundScale",1),b("uReach",0);b("uTextured",P?1:0),b("uRefract",P?.refract??0),b("uMag",P?.magnify??0),b("uDisp",P?.dispersion??0),b("uBlurCenter",P?.blurCenter??0),b("uBlurEdge",P?.blurEdge??0),b("uBlurShift",Math.log2(Math.max(h*m/2.27,.001))),b("uFrost",P?.frost??0),b("uBackSkip",te),b("uFrostBlur",Math.max(0,P?.blur??0)/h),b("uFrostMix",N(P?.blurMix??1));let yt=Math.max(0,P?.radial??0);b("uRadial",yt*window.innerWidth/h,yt*window.innerHeight/h);let U=P?.bezel&&P.bezel.depth>0?P.bezel:void 0;b("uBezel",U?U.depth/h:0,U?U.bend/h:0,U?N(U.zoom??1,.25,8):1,U?Math.max(0,U.split??0):0),b("uBezelShine",U?N(U.shine??0):0),b("uCssPx",1/h),b("uSize",f,k),b("uUnit",h*m),b("uDevicePx",1/(h*m)),b("uCenter",a.cx/h,a.cy/h),b("uHalf",Math.max(a.hx/h,.5),Math.max(a.hy/h,.5));let Ye=Math.max(0,Math.min(a.radius,a.hx-.5,a.hy-.5)/h);b("uRadius",Ye);let sn=P?U?U.depth/h:a.band??0:0;b("uBand",sn);let Rt=S=>Math.min(Math.max(S,sn),Math.max(0,(Math.min(a.hx,a.hy)-.5)/h));b("uFieldRadius",Rt(Ye));let[ln,Vt,Yt,qt]=a.corners?a.corners.map(S=>Math.max(0,Math.min(S,a.hx-.5,a.hy-.5)/h)):[Ye,Ye,Ye,Ye];b("uCorners",ln,Vt,Yt,qt),b("uFieldCorners",Rt(ln),Rt(Vt),Rt(Yt),Rt(qt)),b("uBodyX",a.bodyX/h),b("uDrop",(a.droplet?.x??0)/h,(a.droplet?.r??0)/h,(a.droplet?.k??0)/h);let me=a.droplets,Gt=me?Math.min(Zn.length,me.length):0;b("uDropCount",Gt);for(let S=0;S<Gt;S++)b(Zn[S],me[S].x/h,me[S].y/h,me[S].r/h,me[S].k/h);let oe=a.blob;b("uBlob",(oe?.x??0)/h,(oe?.y??0)/h,(oe?.hx??0)/h,(oe?.hy??0)/h),b("uBlobShape",(oe?.r??0)/h,(oe?.k??0)/h),b("uBlobNeck",(oe?.neck?.x??0)/h,(oe?.neck?.w??0)/h),b("uBlobFade",oe?.fade?.amount??0,oe?.fade?.reach??.5);let _e=oe?.material;b("uBlobMat",N(_e?.frost??0),Math.max(0,_e?.blur??0)/h,Math.max(.05,_e?.bendCurve??1.6),.35*Math.max(.05,_e?.bendDepth??1)),b("uBlobLine",Math.max(0,_e?.borderWidth??0)/h,N(_e?.borderAlpha??0),_e?1:0,N(_e?.borderShade??1));let bn=_e?.color??a.color;b("uBlobLook",bn[0],bn[1],bn[2],Math.max(0,_e?.saturation??a.tune?.saturation??1)),b("uBevel",Math.max(a.bevel,2));let qe=a.tune??{};b("uRim",.55*a.strength*(qe.rim??1)),b("uCaustic",.08*a.strength*(qe.caustic??1)),b("uInner",.1*a.strength*(qe.inner??1)),b("uTopRefl",.3*a.strength*(qe.reflection??1)),b("uTopBase",.02*a.strength*(qe.reflection??1)),b("uRimWidth",Math.max(.05,qe.rimWidth??1)),b("uFresnel",.02*(qe.fresnel??1));let Nn=a.reflection?N(a.reflection.height*X.reach,X.reachMin,Math.max(X.reachMin,X.reachMax)):0,uo=Math.max(.01,X.depth)*Math.max(1,Math.min(a.hx,a.hy,Nn||1/0))/h;b("uMirror",N(X.line)*ce,X.band*ce,uo,N(X.dim)),b("uSoft",Math.max(0,X.soft)*Nn/h);let wn=Math.max(X.near+X.mid+X.far,.001);b("uSeen",X.near/wn,X.mid/wn,X.far/wn,Math.max(0,X.gain)),b("uBounce",Math.max(0,X.bounce),N(X.tint)*we),b("uFall",Math.max(.05,X.fall)),b("uUnder",Math.max(0,X.under),Math.max(X.under+.001,X.underFull)),b("uBendCurve",Math.max(.05,qe.bendCurve??1.6)),b("uEdgeBand",.35*Math.max(.05,qe.bendDepth??1)),b("uSaturation",Math.max(0,qe.saturation??1)),b("uFrostEdge",Math.max(.05,qe.frostEdge??1)),b("uShadow",a.shadow*a.strength),b("uShadowSoft",a.shadowSoftness),b("uShadowOffset",a.shadowOffset),b("uShadowFlush",a.shadowFlush?1:0),b("uSurface",...a.surface),b("uColor",...a.color),b("uEdgeClear",a.edgeClear),b("uBorder",...a.border??a.color);let xn=a.outline&&a.outline.alpha>0?Math.max(0,a.outline.width):0;b("uBorderWidth",a.border?(Math.max(0,a.borderWidth??1)+xn)/h:0),b("uOutline",...a.outline?.color??a.color,xn?N(a.outline.alpha):0),b("uOutlineWidth",xn/h),b("uBorderAlpha",N(a.borderAlpha??1));let{aim:On,mix:co}=se(a);b("uLightDir",Math.cos(On),Math.sin(On)),b("uLightMix",co);let ct=a.glow??bt(t);b("uGlow",(ct?.x??0)/h,(ct?.y??0)/h,(ct?.r??0)/h,Math.max(0,ct?.amount??0)),b("uGlowHalo",ct?.halo?ct.halo.around==="blob"&&oe?2:1:0,N(ct?.halo?.amount??0)),b("uGlowBlob",N(ct?.blob??1));let ne=De.get(t),Lt=a.lightOf&&a.lightOf!==t?De.get(a.lightOf):void 0;if(Lt)ne={...Lt,x:Lt.x+Lt.sx-Lt.bodyX-a.screenX,y:Lt.y+Lt.sy-a.screenY};else if(Ae.on&&a.pointerLight!==!1){if(!ne){let Le=re(t);ne={glow:{x:0,v:0},x:0,y:0,press:!1,key:!1,free:!!Le&&getComputedStyle(Le).pointerEvents==="none",sx:0,sy:0,hx:0,hy:0,bodyX:0,blob:null,onBlob:!1},De.set(t,ne)}ne.sx=a.screenX+a.bodyX,ne.sy=a.screenY,ne.hx=a.hx,ne.hy=a.hy,ne.bodyX=a.bodyX,ne.blob=oe?{x:oe.x,y:oe.y,hx:oe.hx,hy:oe.hy}:null;let S=ne.press||q.id!==-1&&pt(t,ne)&&Fe(t);S!==ne.press&&(Je=!0,S&&(ne.x=q.x-a.screenX,ne.y=q.y-a.screenY,ne.onBlob=mt(ne)&&(Math.abs(q.x-ne.sx)>ne.hx||Math.abs(q.y-ne.sy)>ne.hy))),ne.press=S}let jt=ne?We(ne,a):null;jt?b("uLight",jt[0]/h,jt[1]/h,jt[2]/h,jt[3]):b("uLight",0,0,1,0);let vt=t.button===!0&&rt.on?ee.get(t):void 0,un=vt?Math.min(ye,vt.length/Z):0;b("uNearCount",un),un&&b("uNearFade",Math.max(.01,rt.lightFade));for(let S=0;S<un;S++){let Le=$e[S];for(let Be=0;Be<Le.length;Be++){let ze=S*Z+Be*4;b(Le[Be],vt[ze],vt[ze+1],vt[ze+2],vt[ze+3])}b(ve[S],vt[S*Z+Z-2],vt[S*Z+Z-1])}if(G&&r.sent.length===ke.length&&ke.every((S,Le)=>S===r.sent[Le]))return;r.sent=ke.slice(),(n.width<f||n.height<k)&&(n.width=Math.max(n.width,f),n.height=Math.max(n.height,k)),e.viewport(0,0,f,k),e.activeTexture(e.TEXTURE0),T&&_?T.held=w(T.back,_.back.canvas,!0,Se):e.bindTexture(e.TEXTURE_2D,T?.back.tex??O.back),e.activeTexture(e.TEXTURE1),T&&_?.front&&ue?w(T.front,_.front.canvas,!1):e.bindTexture(e.TEXTURE_2D,ue&&T?.front.tex||O.front),e.activeTexture(e.TEXTURE2),Ve?w(Ve.pic,z.canvas,!0):e.bindTexture(e.TEXTURE_2D,fe&&$.get(t)?.pic.tex||O.back),nn();let zn=P&&!oe?.material?Math.max(0,P.blur??0)*Math.min(1,Math.max(.05,qe.frostEdge??1))*m:0,dt=zn>=Ee.sigma&&4*a.hx*a.hy*m*m>=Ee.area?Math.min(Ee.most,Math.floor(zn/Ee.texel)):0,In=dt>=2?Math.ceil(f/dt)+1:0,Un=dt>=2?Math.ceil(k/dt)+1:0;if(dt>=2&&Ct(In,Un)){let S=1/(dt*J.w),Le=1/(dt*J.h);e.activeTexture(e.TEXTURE3),e.bindTexture(e.TEXTURE_2D,O.front),e.bindFramebuffer(e.FRAMEBUFFER,J.fbo),e.invalidateFramebuffer(e.FRAMEBUFFER,[e.COLOR_ATTACHMENT0]),e.viewport(0,0,In,Un),e.uniform4f(Ke,1,dt,S,Le),e.drawArrays(e.TRIANGLES,0,3),e.bindFramebuffer(e.FRAMEBUFFER,null),e.viewport(0,0,f,k),e.bindTexture(e.TEXTURE_2D,J.tex),e.uniform4f(Ke,2,dt,S,Le),ft=2}else ft&&(e.uniform4f(Ke,0,1,0,0),ft=0);let Ne=_t(a,m,f,k,un,!!ct?.halo);Ne&&(e.enable(e.SCISSOR_TEST),e.scissor(Ne.x,k-Ne.y-Ne.h,Ne.w,Ne.h)),e.drawArrays(e.TRIANGLES,0,3),t.ctx.clearRect(0,0,f,k),Ne?(e.disable(e.SCISSOR_TEST),t.ctx.drawImage(n,Ne.x,n.height-k+Ne.y,Ne.w,Ne.h,Ne.x,Ne.y,Ne.w,Ne.h)):t.ctx.drawImage(n,0,n.height-k,f,k,0,0,f,k),t.drawn?.()},xt=new Set,$t=t=>{let o=!1;for(let l of[...xt])l(t)?o=!0:xt.delete(l);return o},Ft=!1,be=0,Ge=t=>{let o=be?Math.min((t-be)/1e3,.03333333333333333):.016666666666666666;be=t,Ft=$t(o),Ft?requestAnimationFrame(Ge):be=0},ut=()=>{Ft||!xt.size||(Ft=!0,requestAnimationFrame(Ge))},Pe=0,an=0,lo=t=>{if(Pe=0,Et)return;let o=an?Math.min((t-an)/1e3,1/30):1/60;an=t;let l=It.matches,i=Q.active&&!l?1:0,a=Q.mix;Q.mix+=(i-Q.mix)*Math.min(1,o*6),Math.abs(Q.mix-i)<.002&&(Q.mix=i);let r=Q.moved||Q.mix!==a;Q.moved=!1;let u=Q.mix!==i;I=x||u,$t(o)&&(u=I=!0);let m=rt.on;if(!m&&ee.size){for(let h of ee.keys())h.near=void 0,h.dirty=!0;ee.clear()}let f=[],k=Oe;Oe=!1;for(let h of He){let P=h.step(o,l),G=pn(h,o,l),T=P||G,_=Xe(h,o,l),ue=Ut(h,o,l),te=_||ue;(T||te)&&(u=I=!0);let Se=m&&h.button===!0;if(Se&&h.visible!==he.has(h)&&(k=!0),!h.visible)continue;let we=h.repaint===!0;if(T||te||h.dirty||we||r){let ce=h.dirty;h.dirty=!1,h.repaint=!1,Se?f.push({v:h,refresh:ce,repaint:T||ce||we}):Ht(h,ce,T||ce||we)}}if(m&&(f.length||k)){let h=new Map;for(let T of f)h.set(T.v,T.v.lens(T.refresh));let{changed:P,regrouped:G}=wt(h);for(let T of f)Ht(T.v,T.refresh,T.repaint||G.has(T.v),h.get(T.v));for(let T of P)T.visible&&!f.some(_=>_.v===T)&&Ht(T,!1,G.has(T),h.get(T))}if(Je&&(u=!0),Je=!1,u)for(let h of W)h.busy=!0;if(W.length=0,x=u,u)le();else{Pe||(an=0);let h=!1;for(let[P,G]of $)G.busy&&(G.busy=!1,G.due=!0,G.at=0,P.repaint=!0,h=!0);h&&le()}},le=()=>{!Pe&&!Et&&(Pe=requestAnimationFrame(lo))},rn=()=>{for(let t of He)t.dirty=!0;le()};window.addEventListener("pointermove",t=>{t.pointerType==="mouse"&&(Q.x=t.clientX,Q.y=t.clientY,Q.active=!0,Q.moved=!0,le())},{passive:!0}),document.documentElement.addEventListener("pointerleave",()=>{Q.active=!1,Q.moved=!0,le()}),window.addEventListener("pointerdown",t=>{if(!K.on||t.button!==0||It.matches||!(t.target instanceof Node)||kn.has(t))return;let o=null,l=null;for(let r of He){let u=re(r);if(!(r.pull!==!0||!u||!u.contains(t.target)||u.matches(':disabled, [data-disabled], [aria-disabled="true"]'))){if(Re.get(r)?.by)return;(!l||l.contains(u))&&(o=r,l=u)}}if(!o||!l)return;let i=Xt(o);if(!i.moved){let r=getComputedStyle(l).translate;i.own=!r||r==="none"?null:r.split(" ")}let a=At(l,i);i.by={id:t.pointerId,x:t.clientX,y:t.clientY,nowX:t.clientX,nowY:t.clientY,cx:a.x,cy:a.y,lastX:a.x,lastY:a.y,size:Math.max(l.offsetWidth,l.offsetHeight)},i.driftX=i.driftY=0,o.held=!0,le()},{passive:!0,capture:!0}),window.addEventListener("pointermove",t=>{for(let o of Re.values())o.by?.id===t.pointerId&&(o.by.nowX=t.clientX,o.by.nowY=t.clientY,le())},{passive:!0,capture:!0});let An=t=>{for(let[o,l]of Re)l.by?.id===t.pointerId&&(Wt(o,l),le())};window.addEventListener("pointerup",An,{passive:!0,capture:!0}),window.addEventListener("pointercancel",An,{passive:!0,capture:!0});let gn=()=>{Q.moved=!0,le()};window.addEventListener("pointermove",t=>{!Ae.on||t.pointerId!==q.id||(q.x=t.clientX,q.y=t.clientY,q.over=t.target,gn())},{passive:!0,capture:!0}),window.addEventListener("pointerdown",t=>{!Ae.on||t.button!==0||kn.has(t)||(q.x=t.clientX,q.y=t.clientY,q.over=t.target,q.id=t.pointerId,gn())},{passive:!0,capture:!0});let Dn=t=>{if(t.pointerId===q.id){q.id=-1;for(let o of De.values())o.press=!1;gn()}};window.addEventListener("pointerup",Dn,{passive:!0,capture:!0}),window.addEventListener("pointercancel",Dn,{passive:!0,capture:!0}),window.addEventListener("pointerdown",t=>{if(t.button!==0||kn.has(t)||!(t.target instanceof Node))return;let o=t.target instanceof Element?t.target.closest(on):null,l=o&&!o.matches('[data-disabled], [aria-disabled="true"]')?o:null,i=null,a=null;for(let u of He){let m=re(u);!m||m.matches(':disabled, [data-disabled], [aria-disabled="true"]')||(u.button===!0?!(u.pressArea??m).contains(t.target):!l||u.choices===!1||!u.visible||!m.contains(l))||(!a||a.contains(m))&&(i=u,a=m)}let r=i&&gt(i,t.clientX,t.clientY,i.button===!0?void 0:l??void 0);r&&(r.by=t.pointerId)},{passive:!0,capture:!0});let Fn=t=>{for(let o of Qe.values())o.by===t.pointerId&&(o.by=-1,le())};window.addEventListener("pointerup",Fn,{passive:!0,capture:!0}),window.addEventListener("pointercancel",Fn,{passive:!0,capture:!0});let Gn=t=>{if(t.key!==" "&&t.key!=="Enter")return;let o=t.type==="keydown";if(o&&t.repeat)return;if(!o){for(let m of Qe.values())m.key=!1;return le()}let l=document.activeElement;if(!l)return;let i=l.closest(on),a=i&&!i.matches('[data-disabled], [aria-disabled="true"]')?i:null,r=null,u=null;for(let m of He){let f=re(m);if(!(!f||f.matches(':disabled, [data-disabled], [aria-disabled="true"]')))if(m.button===!0){if(!l.contains(m.canvas))continue;let k=gt(m);k&&(k.key=!0)}else a&&m.choices!==!1&&m.visible&&f.contains(a)&&(!u||u.contains(f))&&(r=m,u=f)}if(r&&a){let m=a.getBoundingClientRect(),f=gt(r,m.left+m.width/2,m.top+m.height/2,a);f&&(f.key=!0)}le()};window.addEventListener("keydown",Gn,!0),window.addEventListener("keyup",Gn,!0),window.addEventListener("focusout",()=>{for(let t of Qe.values())t.key=!1;le()},!0);let Pn=t=>{if(t.key!==" "&&t.key!=="Enter")return;let o=t.type==="keydown";if(o&&(!Ae.on||t.repeat))return;let l=document.activeElement;for(let[i,a]of De){let r=o&&!a.free&&!!l&&l.contains(i.canvas);r&&!a.key&&!a.press&&(a.x=a.bodyX,a.y=0),a.key=r}le()};return window.addEventListener("keydown",Pn,!0),window.addEventListener("keyup",Pn,!0),window.addEventListener("focusout",()=>{for(let t of De.values())t.key=!1;le()},!0),new MutationObserver(rn).observe(document.documentElement,{attributes:!0,attributeFilter:["class","data-theme","style"]}),new MutationObserver(rn).observe(document.body,{attributes:!0,attributeFilter:["data-theme"],subtree:!0}),window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change",rn),window.addEventListener("resize",rn,{passive:!0}),n.addEventListener("webglcontextlost",()=>{Et=!0;for(let t of He)t.lost(),t.ctx.clearRect(0,0,t.canvas.width,t.canvas.height);for(let[t,o]of Re){let l=re(t);t.held=!1,l&&o.moved&&(l.style.translate=""),l&&o.scaled&&(l.style.scale="")}Re.clear(),ut(),mn=void 0}),{add:t=>{He.add(t),Oe=!0,le()},remove:t=>{He.delete(t),De.delete(t),Qe.delete(t),t.button===!0&&(Oe=!0,le()),ee.delete(t),he.delete(t),t.near=void 0;let o=Re.get(t);if(o){Re.delete(t),t.held=!1;let a=re(t);a&&o.moved&&(a.style.translate=""),a&&o.scaled&&(a.style.scale="")}let l=$.get(t);l&&($.delete(t),clearTimeout(l.timer),e.deleteTexture(l.pic.tex));let i=E.get(t);i&&(E.delete(t),e.deleteTexture(i.back.tex),e.deleteTexture(i.front.tex))},wake:le,light:(t,o)=>{t.button===!0||o?.press?gt(t,void 0,void 0,void 0,o?.on,o?.press===!0&&t.button!==!0,o?.brief):gt(t,void 0,void 0,o?.on??re(t)??void 0,void 0,!1,o?.brief)},lit:t=>(Qe.get(t)?.glow.x??0)>.004||(De.get(t)?.glow.x??0)>.004,drive:t=>(xt.add(t),Et?ut():le(),()=>{xt.delete(t)}),resolveColor:kt}}var mn;function oo(){return typeof window>"u"?null:(mn===void 0&&(mn=Ro()),mn)}var Ln=1.08,Lo=1.04,Bo=.08,Co=6,Ao=`
${eo}
:where([data-glass-host]){isolation:isolate}
[data-glass-host],[data-glass-anchor]{-webkit-tap-highlight-color:transparent}
[data-glass-host][data-glass-ready]{background:transparent!important;border-color:transparent!important;box-shadow:none!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important;animation:none!important;transition:opacity 0.2s,visibility 0.2s!important}
[data-glass-host][data-glass-ready]:active{transform:none!important}
[data-glass-host][data-glass-ready]::before{display:none!important}
`,ao=!1;function Do(){if(ao||typeof document>"u")return;ao=!0;let n=document.createElement("style");n.id="liquid-glass-vanilla-styles",n.textContent=Ao,document.head.appendChild(n)}var St=new Map;function Bn(n,e={}){if(St.has(n))return St.get(n);if(document.body.classList.contains("power-save-mode"))return()=>{};Do();let s=oo();if(!s)return()=>{};let d=n.querySelector(":scope > canvas[data-glass-canvas]");d||(d=document.createElement("canvas"),d.setAttribute("aria-hidden","true"),d.dataset.glassCanvas="",d.style.cssText="position:absolute;z-index:-1;max-width:none;pointer-events:none;width:0;height:0;",n.insertBefore(d,n.firstChild));let c=d.getContext("2d");if(!c)return()=>{};let B=getComputedStyle(n).position==="static";B&&(n.style.position="relative"),n.dataset.glassHost="";let R=(e.material??"clear")==="clear",y=e.swell??!0,p=e.pull??!0,w=e.tint??(R?.14:0),L=e.darkTint??.22,D=e.blur??0,C=0,A=0,H=null,j=null,v=[1,1,1],F=[[1,1,1],[1,1,1]],Y=null,E=1,z=!1,W=1,$=!1,V=!1,xe=!1,de=!1,I=!1,x={canvas:document.createElement("canvas"),ctx:null,key:"",at:0,stale:!0,fill:"",size:"",lx:0,ly:0,sx:0,sy:0,pinned:[],painted:[],pins:[],rigid:!1,read:"",scrolled:!1,near:void 0},O={x:0,v:0},pe={x:0,v:0},Ee={x:0,v:0},Ke={x:1,v:0},ft="",J="",Ct=()=>1+Co/Math.max(Math.min(C,A)/2,1),ae={host:n,canvas:d,ctx:c,visible:!1,dirty:!0,repaint:!0,swell:y,pull:y&&p,grow:1,step:(ge,Ie)=>{if(!y||Ie){let mt=y&&(xe||ae.held===!0),pt=mt?Math.min(Ln,Ct()):1;return O.x=mt?1:0,O.v=0,pe.x=pe.v=Ee.x=Ee.v=0,Ke.x=pt,Ke.v=0,ae.grow=pt,W!==1&&(ae.dirty=!0),W=1,!1}let Ue=de?1:0,Te=xe||ae.held===!0,kt=Te?Math.min(Ln,Ct()):Ue?Math.min(Lo,Ct()):1,Q=at(O,Te?1:0,Zt.press,ge),q=at(pe,Ue,Zt.hoverX,ge),De=at(Ee,Ue,Zt.hoverY,ge),Je=at(Ke,kt,Zt.press,ge);ae.grow=Ke.x;let re=1-W>.004;return W=re?W+(1-W)*Math.min(1,ge*14):1,Q||q||De||Je||re},lens:ge=>{if(document.documentElement.classList.contains("vt-active"))return null;if(ge){C=n.offsetWidth,A=n.offsetHeight;let se=getComputedStyle(n),We=Z=>Z.endsWith("%")?Math.min(C,A)*parseFloat(Z)/100:parseFloat(Z)||0,ye=We(se.borderTopLeftRadius);H=ye>=Math.min(C,A)/2-.5?null:ye;let $e=[ye,We(se.borderTopRightRadius),We(se.borderBottomRightRadius),We(se.borderBottomLeftRadius)];j=H!==null&&$e.some(Z=>Math.abs(Z-ye)>.01)?$e:null;let ve=s.resolveColor(no(n.parentElement));if(v=[ve[0],ve[1],ve[2]],R){let Z=.2126*v[0]+.7152*v[1]+.0722*v[2],ie=getComputedStyle(n).getPropertyValue("--glass-tint").trim(),Me=ie?s.resolveColor(ie):null,ee=Me?[Me[0],Me[1],Me[2]]:Z>.5?[1,1,1]:[0,0,0],he=.2126*ee[0]+.7152*ee[1]+.0722*ee[2]>.5?"light":"dark";n.dataset.glassTone!==he&&(n.dataset.glassTone=he),z=he==="dark",F=[ee,ee],Y=z?[[1,1,1],[1,1,1]]:[[0,0,0],[0,0,0]],E=z?.14:.08,W=1,V=!0,$=!1}else{let Z="glassReady"in n.dataset,ie=n.style.transition;n.style.transition="none",Z&&delete n.dataset.glassReady;let Me=getComputedStyle(n),ee=s.resolveColor(Me.backgroundColor),he=Me.borderTopStyle==="solid"&&parseFloat(Me.borderTopWidth)||0,Oe=s.resolveColor(Me.borderTopColor),Tt=Me.backgroundImage!=="none"||Me.borderTopStyle!=="solid"&&Me.borderTopStyle!=="none";Z&&(n.dataset.glassReady="",getComputedStyle(n).backgroundColor),n.style.transition=ie;let tt=Bt(v,[ee[0],ee[1],ee[2]],ee[3]),wt=he>0&&Oe[3]>.02?Bt(tt,[Oe[0],Oe[1],Oe[2]],Oe[3]):null;$=Tt||ee[3]<.02&&!wt;let it=V?Bt(F[0],F[1],W):tt,nt=V&&Y?Bt(Y[0],Y[1],W):wt??tt,Dt=V&&(it.some((lt,_t)=>Math.abs(lt-tt[_t])>.004)||!!Y!=!!wt);F=[it,tt],Y=wt?[nt,wt]:null,W=Dt?0:1,V=!0,Dt&&s.wake()}}if(C<2||A<2)return null;if($)return I&&(I=!1,delete n.dataset.glassReady),null;let Ie=N(O.x,-.12,1.15),Ue=Math.max(.5,Ke.x),Te=je(1,Math.min(Ln,Ct()),Ie)/Ue,kt=A*Bo/Ue,Q=Math.max(1,A),q=A/2*Te+kt*Ee.x,De=C/2*Te+kt*pe.x,Je=ae.pulled?.sx??1,re=ae.pulled?.sy??1,mt=Je===1&&re===1?0:Math.max(C,A)<=K.smallUntil?K.smallStretchMax:K.stretchMax,pt=y?Math.ceil(Rn(A)/4)+3:0,Fe=Math.max(8,Math.ceil(De*(1+mt)-C/2+2),pt),Xe=Math.max(10,Math.ceil(q*(1+mt)-A/2+2),pt),on=(y?34:34*.6)*1.5,Qe=((y?22:22*.5)*1.6+on)/en,et=Math.round(Q*Math.max(.8,Qe+.08)+4),gt=`${Fe+C/2}px ${Xe+A/2}px`,Ut=Je===1&&re===1?"":`${(1/Je).toFixed(6)} ${(1/re).toFixed(6)}`;(Ut!==ft||Ut&&gt!==J)&&(d.style.transformOrigin=J=gt,d.style.scale=ft=Ut);let bt=n.getBoundingClientRect(),Re=N(O.x),Xt=Q/en,At=je(en*.42,62,Re),Wt=H===null?999:H*(q/(A/2)),pn=j?j.map(se=>se*(q/(A/2))):void 0;return{left:-Fe-n.clientLeft,top:-Xe-n.clientTop,width:C+2*Fe,height:A+Xe+et,unit:Xt,cx:Fe+C/2,cy:Xe+A/2,hx:(C/2*Te+kt*pe.x)*Je,hy:q*re,radius:Wt,corners:pn,bevel:H===null?At:Math.min(At,Wt/Xt*1.2),band:H===null?void 0:At*.35,shadow:.12*je(.55,1,Re),shadowSoftness:34*je(.6,1,Re),shadowOffset:22*je(.5,1,Re),strength:1,color:Bt(F[0],F[1],W),border:Y?Bt(Y[0],Y[1],W):void 0,borderAlpha:R?E:void 0,surface:v,edgeClear:.2,cursorLight:!0,pointerLight:!0,reflection:R?{height:Q,paint:(se,We)=>{let ye=n.getBoundingClientRect(),$e={left:ye.left+(ye.width-C)/2-Fe,top:ye.top+(ye.height-A)/2-Xe,width:C+2*Fe,height:A+Xe+et};Kn(se,document.body,$e,We,{skip:ve=>ve===n||ve.hasAttribute("data-glass-skip"),onStale:ke})}}:void 0,refraction:R?{paint:se=>{se.translate(Fe,Xe);let We=to(v),ye=We!==x.fill;x.fill=We,se.fillStyle=We,se.fillRect(-Fe,-Xe,C+2*Fe,A+Xe+et);let $e=n.getBoundingClientRect(),ve=$e.left+($e.width-C)/2,Z=$e.top+($e.height-A)/2,ie=se.canvas,Me=`${ie.width}:${ie.height}:${Math.round(ve*2)}:${Math.round(Z*2)}:${Math.round(scrollX)}:${Math.round(scrollY)}`,ee=performance.now();x.ctx||(x.ctx=x.canvas.getContext("2d"));let he={left:ve-Fe,top:Z-Xe,right:ve+C+Fe,bottom:Z+A+et},Oe=ve-x.lx+scrollX-x.sx,Tt=Z-x.ly+scrollY-x.sy,tt=x.pinned.filter(be=>{let Ge=be.getBoundingClientRect();return Ge.width>0&&Ge.height>0&&Ge.right>he.left&&Ge.left<he.right&&Ge.bottom>he.top&&Ge.top<he.bottom}),it=(scrollX===x.sx&&scrollY===x.sy?tt.every(be=>x.painted.includes(be)):x.rigid&&!tt.length&&!x.pins.some(be=>be.right>Oe-Fe&&be.left<Oe+C+Fe&&be.bottom>Tt-Xe&&be.top<Tt+A+et))&&x.size===`${ie.width}:${ie.height}`&&Math.abs(Oe)<.05&&Math.abs(Tt)<.05,nt=se.getTransform(),Dt=Me!==x.key,lt=x.scrolled;x.scrolled=!1,x.near!==ae.near&&(x.near=ae.near,x.stale=!0);let _t=ee-x.at>120,Ht=it&&lt,xt=!!x.ctx&&(x.stale||ye||Dt&&!it||_t&&!Ht);if(x.ctx&&xt){x.stale=!1,x.key=Me,x.at=ee,x.size=`${ie.width}:${ie.height}`,x.lx=ve,x.ly=Z,x.sx=scrollX,x.sy=scrollY,(x.canvas.width!==ie.width||x.canvas.height!==ie.height)&&(x.canvas.width=ie.width,x.canvas.height=ie.height);let be=x.ctx;be.setTransform(1,0,0,1,0,0),be.clearRect(0,0,x.canvas.width,x.canvas.height),be.setTransform(nt.a,nt.b,nt.c,nt.d,nt.e,nt.f);let Ge={pinned:[],touched:!1,loose:!1};En(be,document.body,{origin:{left:ve,top:Z},region:he,pinnedIn:he,skip:ut=>ut===n||ut.hasAttribute("data-glass-skip")||!!ae.near?.includes(ut),onStale:()=>{x.stale=!0,ae.dirty=!0,s.wake()},found:Ge}),x.pinned=Ge.pinned,x.rigid=!Ge.loose,x.painted=[],x.pins=[];for(let ut of Ge.touched?Ge.pinned:[]){let Pe=ut.getBoundingClientRect();Pe.width>0&&Pe.height>0&&Pe.right>he.left&&Pe.left<he.right&&Pe.bottom>he.top&&Pe.top<he.bottom&&(x.painted.push(ut),x.pins.push({left:Pe.left-ve,top:Pe.top-Z,right:Pe.right-ve,bottom:Pe.bottom-Z}))}}se.save(),se.setTransform(1,0,0,1,0,0),se.drawImage(x.canvas,0,0),se.restore();let $t=`${ie.width}:${ie.height}`,Ft=$t!==x.read;return x.read=$t,xt||ye||Ft},refract:je(44,37,Re),magnify:0,dispersion:.12,blurCenter:.35,blurEdge:2.2,frost:N(z?L:w),blur:D}:void 0,screenX:bt.left+bt.width/2,screenY:bt.top+bt.height/2,scale:bt.width/Math.max(C*Je,.001)}},drawn:()=>{I||(I=!0,n.dataset.glassReady="")},lost:()=>{I=!1,delete n.dataset.glassReady,ae.grow=1}},tn=()=>n.matches(":disabled, [aria-disabled='true']"),ke=()=>{ae.dirty=!0,s.wake()},st=()=>{!y||tn()||(xe=!0,s.wake())},Ze=()=>{xe=!1,s.wake()},b=ge=>{!y||ge.pointerType!=="mouse"||tn()||(de=!0,ke())},Ot=()=>{xe=!1,de=!1,ke()};n.addEventListener("pointerdown",st),n.addEventListener("pointerup",Ze),n.addEventListener("pointercancel",Ze),n.addEventListener("pointerenter",b),n.addEventListener("pointerleave",Ot);let nn=new IntersectionObserver(([ge])=>{ae.visible=ge.isIntersecting,ke()});nn.observe(n);let zt=new ResizeObserver(ke);zt.observe(n);let He=new MutationObserver(ke);He.observe(n,{childList:!0,attributes:!0,attributeFilter:["class","disabled","aria-pressed","aria-checked","aria-selected","aria-expanded","data-state"]});let It=ge=>{let Ie=ge.target instanceof Element?ge.target:null;if(!Ie)x.scrolled=!0;else if(Ie.contains(n))x.stale=!0;else{let Ue=Ie.getBoundingClientRect(),Te=d.getBoundingClientRect();if(!(Ue.right>Te.left&&Ue.left<Te.right&&Ue.bottom>Te.top&&Ue.top<Te.bottom))return}ae.repaint=!0,s.wake()};R&&addEventListener("scroll",It,{passive:!0,capture:!0}),s.add(ae);let Et=()=>{St.delete(n),s.remove(ae),c.clearRect(0,0,d.width,d.height),d.remove(),nn.disconnect(),zt.disconnect(),He.disconnect(),R&&removeEventListener("scroll",It,{capture:!0}),n.removeEventListener("pointerdown",st),n.removeEventListener("pointerup",Ze),n.removeEventListener("pointercancel",Ze),n.removeEventListener("pointerenter",b),n.removeEventListener("pointerleave",Ot),delete n.dataset.glassReady,delete n.dataset.glassTone,delete n.dataset.glassHost,B&&(n.style.position=""),St.delete(n)};return St.set(n,Et),Et}var Fo=[".submit-btn",".fab-empty-bed",".modal-btn.confirm",".confirm-btn.primary-btn",".confirm-btn.danger-btn",".rc-confirm-action",".review-approve-btn",".review-reject-btn",".repair-done-btn",".sf-save-action-btn","#sw-update-now",".action-btn.primary",".action-btn.warning",".action-btn.danger",'button[onclick*="duty-roster-upload"]'],Go=[".back-btn",".changelog-btn",".feedback-pill",".empty-bed-action",".la-btn",".rc-date-clickable",".modal-btn.cancel",".confirm-btn.cancel-btn",".action-btn:not(.primary):not(.warning):not(.danger)",".summary-detail-back",".summary-detail-related",".ll-back",".ll-change-btn",".ll-result-btn",".pl-step",".pl-today",".rm-row-save",".qm-toggle"];function Cn(n=document){if(!(typeof document>"u")&&!document.body.classList.contains("power-save-mode")){for(let e of Fo)n.querySelectorAll(e).forEach(s=>{!St.has(s)&&!s.hasAttribute("data-glass-skip")&&Bn(s,{material:"tinted"})});for(let e of Go)n.querySelectorAll(e).forEach(s=>{!St.has(s)&&!s.hasAttribute("data-glass-skip")&&Bn(s,{material:"clear"})})}}function io(){for(let n of[...St.values()])n()}var ro=!1;function so(){if(ro||typeof document>"u")return;ro=!0;let n=document.body.classList.contains("power-save-mode"),e=(B=!1)=>{let M=document.body.classList.contains("power-save-mode");!B&&M===n||(n=M,M?io():Cn(document))};e(!0);let s=0,d=()=>{s||document.body.classList.contains("power-save-mode")||(s=requestAnimationFrame(()=>{s=0,Cn(document)}))};new MutationObserver(B=>{if(!document.body.classList.contains("power-save-mode")){for(let M of B)if(M.type==="childList"&&M.addedNodes.length>0){for(let R of M.addedNodes)if(R instanceof HTMLElement&&!R.hasAttribute("data-glass-canvas")){d();return}}}}).observe(document.body,{childList:!0,subtree:!0}),new MutationObserver(()=>{e(!1)}).observe(document.body,{attributes:!0,attributeFilter:["class"]})}window.LiquidGlass={mount:Bn,refresh:()=>Cn(document),unmountAll:io};document.readyState==="loading"?document.addEventListener("DOMContentLoaded",so):so();})();
