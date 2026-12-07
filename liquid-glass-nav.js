(()=>{var Bt=n=>!!n&&n!=="transparent"&&!/rgba\(.*,\s*0\)$/.test(n)&&!/\/\s*0\)$/.test(n);function lt(n,t){let c=[],f=0,d=0;for(let p=0;p<n.length;p++){let M=n[p];M==="("?f++:M===")"?f--:M===t&&f===0&&(c.push(n.slice(d,p)),d=p+1)}return c.push(n.slice(d)),c.map(p=>p.trim()).filter(Boolean)}var At=(n,t)=>n.endsWith("%")?t*parseFloat(n)/100:parseFloat(n)||0;function yt(n,t){if(!n)return t/2;let c=/^calc\(([-\d.]+)% ([+-]) ([\d.]+)px\)$/.exec(n);return c?t*Number(c[1])/100+(c[2]==="-"?-1:1)*Number(c[3]):/^-?[\d.]/.test(n)?At(n,t):n==="left"||n==="top"?0:n==="right"||n==="bottom"?t:t/2}function ln(n,t,c){let[f,d,p,M]=lt(n," ");return M?[f==="right"?t-yt(d,t):yt(d,t),p==="bottom"?c-yt(M,c):yt(M,c)]:((f==="top"||f==="bottom"||d==="left"||d==="right")&&([f,d]=[d,f]),[yt(f,t),yt(d,c)])}var Ln=new WeakMap;function Mt(n,t=""){let c=Ln.get(n);if(c&&c.key===t)return c.ok;let f=!1;try{let d=document.createElement("canvas");d.width=d.height=1;let p=d.getContext("2d",{willReadFrequently:!0});p&&(p.drawImage(n,0,0,1,1),p.getImageData(0,0,1,1),f=!0)}catch{}return Ln.set(n,{key:t,ok:f}),f}var an=new WeakMap;function un(n,t){if(n.complete)return n.naturalWidth>0;if(!t)return!1;let c=an.get(n);if(!c){let f=c=new Set;an.set(n,f),n.addEventListener("load",()=>{an.delete(n),f.forEach(d=>d())},{once:!0})}return c.add(t),!1}var oo=n=>{try{let t=new URL(n,location.href);return t.protocol==="data:"||t.protocol==="blob:"||t.origin===location.origin}catch{return!1}},Vt=new Map;function Pn(n){let t=Vt.get(n);return t||(Vt.size>200&&Vt.clear(),t=new Image,oo(n)||(t.crossOrigin="anonymous"),t.decoding="async",t.src=n,Vt.set(n,t)),t}function Rn(n,t,c,f,d,p,M){let S=M.objectFit,L=d.w,g=d.h;if(S!=="fill"){let B=Math.min(d.w/c,d.h/f),G=S==="cover"?Math.max(d.w/c,d.h/f):S==="none"?1:S==="scale-down"?Math.min(1,B):B;L=c*G,g=f*G}let[l,h]=ln(M.objectPosition,d.w-L,d.h-g),T=p>0||L>d.w+.5||g>d.h+.5;T&&(n.save(),n.beginPath(),n.roundRect(d.x,d.y,d.w,d.h,p),n.clip()),n.drawImage(t,d.x+l,d.y+h,L,g),T&&n.restore()}var Cn=new WeakMap,Bn=!1;function ro(n,t,c,f,d,p){if(Bn)return;let M=`${c}|${p}|${Math.round(f.w)}x${Math.round(f.h)}`,S=Cn.get(t);if(!S||S.key!==M){let L=t.cloneNode(!0),g=[t,...t.querySelectorAll("*")],l=[L,...L.querySelectorAll("*")];g.forEach((T,B)=>{let G=getComputedStyle(T),D=l[B];D.removeAttribute("class"),D.style.fill=G.fill,D.style.stroke=G.stroke,D.style.animation="none"}),L.setAttribute("xmlns","http://www.w3.org/2000/svg"),L.setAttribute("width",String(f.w)),L.setAttribute("height",String(f.h)),L.style.color=c;let h=new Image;h.src=`data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(L))}`,S={key:M,image:h},Cn.set(t,S)}un(S.image,d)&&(Mt(S.image)?n.drawImage(S.image,f.x,f.y,f.w,f.h):Bn=!0)}function An(n,t){let c=[];for(let f of n){let d=lt(f," "),p=[];for(;d.length&&/^-?[\d.]+(%|px)$/.test(d[d.length-1]);)p.unshift(d.pop());if(!d.length)continue;let M=d.join(" ").replace(/currentcolor/gi,t);p.length||c.push({color:M,at:null,px:!1});for(let S of p)c.push({color:M,at:parseFloat(S),px:S.endsWith("px")})}return c.length>1?c:null}function ao(n,t){let c=/^url\((['"]?)(.*)\1\)$/.exec(n);if(c)return{kind:"url",src:c[2]};let f=/^(repeating-)?(linear|radial)-gradient\(([\s\S]*)\)$/.exec(n);if(!f)return null;let d=!!f[1],p=lt(f[3],","),M=p[0]??"",S=M.replace(/\bin\s+[\w-]+(\s+\w+\s+hue)?/i,"").trim(),L=S===""&&M!=="";if(f[2]==="linear"){let G=Math.PI,D="",H=L;if(/^to\s/.test(S)){let y=/top/.test(S)?"t":/bottom/.test(S)?"b":"",A=/left/.test(S)?"l":/right/.test(S)?"r":"";y&&A?D=y+A:G={t:0,r:Math.PI/2,b:Math.PI,l:Math.PI*1.5}[y||A]??Math.PI,H=!0}else if(/^-?[\d.]+(deg|grad|rad|turn)$/.test(S)){let y=parseFloat(S);G=S.endsWith("turn")?y*Math.PI*2:S.endsWith("grad")?y*Math.PI/200:S.endsWith("rad")?y:y*Math.PI/180,H=!0}let U=An(H?p.slice(1):p,t);return U&&{kind:"linear",repeating:d,stops:U,angle:G,corner:D}}let g=L||/^(circle|ellipse|closest-|farthest-|at\s|-?[\d.]+(px|%))/.test(S),[l="",h="center"]=g?S.split(/\s*\bat\s+/):[],T=l.match(/-?[\d.]+(px|%)/g)??[],B=An(g?p.slice(1):p,t);return B&&{kind:"radial",repeating:d,stops:B,circle:/circle/.test(l)||T.length===1,extent:/(closest|farthest)-(side|corner)/.exec(l)?.[0]??"farthest-corner",size:T,at:h}}var $t=new Map;function so(n){let t=n.backgroundImage,c=/currentcolor/i.test(t)?`${t}|${n.color}`:t,f=$t.get(c);return f||($t.size>300&&$t.clear(),f=lt(t,",").map(d=>ao(d,n.color)),$t.set(c,f)),f}function Dn(n){let t=/^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)/.exec(n);if(t)return`rgba(${t[1]}, ${t[2]}, ${t[3]}, 0)`;let c=/^([a-z-]+\([^/)]+?)\s*(\/[^)]*)?\)$/.exec(n);return c?`${c[1]} / 0)`:n}function Fn(n,t,c,f=1){let d=n.map(l=>l.at===null?null:l.px?l.at/Math.max(t,1e-6):l.at/100);d[0]===null&&(d[0]=0),d[d.length-1]===null&&(d[d.length-1]=1);for(let l=1;l<d.length;l++){if(d[l]===null){let h=l;for(;d[h]===null;)h++;let T=d[l-1],B=Math.max(d[h],T);for(let G=l;G<h;G++)d[G]=T+(B-T)*(G-l+1)/(h-l+1)}d[l]=Math.max(d[l],d[l-1])}let p=[];n.forEach((l,h)=>{let T=d[h],B=n[h-1],G=n[h+1],D=!Bt(l.color),H=D&&!!B&&Bt(B.color),U=D&&!!G&&Bt(G.color);H&&p.push([T,Dn(B.color)]),U&&p.push([T,Dn(G.color)]),!H&&!U&&p.push([T,l.color])});let M=p[0][0],S=p[p.length-1][0],L=S-M;if(c&&L>1e-4){let l=Math.floor(-M/L),h=Math.ceil((f-M)/L)-l;if(h>200)return null;let T=p;p=[];for(let B=l;B<l+h;B++)for(let[G,D]of T)p.push([G+B*L,D]);M+=l*L,S=M+h*L}let g=Math.max(S-M,.02/Math.max(t,1e-6));return{from:M,to:M+g,stops:p.map(([l,h])=>[Math.min(1,Math.max(0,(l-M)/g)),h])}}function io(n,t,c,f){if(t.kind==="linear"){let G=t.angle;if(t.corner){let Y=Math.atan2(f,c);G={tr:Y,br:Math.PI-Y,bl:Math.PI+Y,tl:-Y}[t.corner]??Y}let D=Math.sin(G),H=Math.cos(G),U=Math.abs(c*D)+Math.abs(f*H),y=Fn(t.stops,U,t.repeating);if(!y)return;let A=Y=>c/2+D*U*(Y-.5),ee=Y=>f/2-H*U*(Y-.5),E=n.createLinearGradient(A(y.from),ee(y.from),A(y.to),ee(y.to));for(let[Y,he]of y.stops)E.addColorStop(Y,he);n.fillStyle=E,n.fillRect(0,0,c,f);return}let[d,p]=ln(t.at,c,f),M=[Math.abs(d),Math.abs(c-d)],S=[Math.abs(p),Math.abs(f-p)],L=t.extent.startsWith("closest")?Math.min:Math.max,g=L(...M),l=L(...S);if(t.size.length?(g=At(t.size[0],c),l=t.size[1]?At(t.size[1],f):g):t.circle?g=l=t.extent.endsWith("corner")?Math.hypot(g,l):L(g,l):t.extent.endsWith("corner")&&(g*=Math.SQRT2,l*=Math.SQRT2),g<.01||l<.01)return;let h=Fn(t.stops,g,t.repeating,Math.hypot(Math.max(...M)/g,Math.max(...S)/l));if(!h)return;let T=Math.max(0,g*h.from),B=n.createRadialGradient(0,0,T,0,0,Math.max(g*h.to,T+.001));for(let[G,D]of h.stops)B.addColorStop(G,D);n.save(),n.translate(d,p),n.scale(1,l/g),n.fillStyle=B,n.fillRect(-d,-p*g/l,c,f*g/l),n.restore()}function lo(n,t,c,f,d){let p=so(t),M=lt(t.backgroundSize,","),S=lt(t.backgroundPosition,","),L=lt(t.backgroundRepeat,",");for(let g=p.length-1;g>=0;g--){let l=p[g];if(!l)continue;let h=null,T=c.w,B=c.h;if(l.kind==="url"){if(h=Pn(l.src),!un(h,d)||!Mt(h))continue;T=h.naturalWidth,B=h.naturalHeight}let G=M[g%M.length]??"auto";if(G==="cover"||G==="contain"){let Z=(G==="cover"?Math.max:Math.min)(c.w/T,c.h/B);T*=Z,B*=Z}else{let[Z="auto",j="auto"]=lt(G," "),X=T/B;Z!=="auto"&&(T=At(Z,c.w)),j!=="auto"&&(B=At(j,c.h)),h&&Z!=="auto"&&j==="auto"&&(B=T/X),h&&Z==="auto"&&j!=="auto"&&(T=B*X)}if(!(T>=.5&&B>=.5))continue;let[D,H]=ln(S[g%S.length]??"0% 0%",c.w-T,c.h-B),U=L[g%L.length]??"repeat",[y,A=y]=U.split(" "),ee=U!=="repeat-y"&&y!=="no-repeat",E=U!=="repeat-x"&&A!=="no-repeat",Y=c.x+D,he=c.y+H,_=ee?Math.floor((f.x-Y)/T):0,te=ee?Math.floor((f.x+f.w-Y-.01)/T):0,Ee=E?Math.floor((f.y-he)/B):0,ve=E?Math.floor((f.y+f.h-he-.01)/B):0;if(!((te-_+1)*(ve-Ee+1)>400))try{for(let Z=Ee;Z<=ve;Z++)for(let j=_;j<=te;j++)n.save(),n.translate(Y+j*T,he+Z*B),h?n.drawImage(h,0,0,T,B):io(n,l,T,B),n.restore()}catch{n.restore()}}}function uo(n,t,c,f,d,p,M,S){let L=t.textContent??"",g=L.replace(/\s+/g," ").trim();if(!g)return;S.selectNodeContents(t);let l=[...S.getClientRects()].filter(A=>A.width>.5);if(!l.some(M))return;let h=c.textTransform;h==="uppercase"?g=g.toLocaleUpperCase(p):h==="lowercase"?g=g.toLocaleLowerCase(p):h==="capitalize"&&(g=g.replace(/(^|\s)(\S)/g,(A,ee,E)=>ee+E.toUpperCase()));let T=c.direction==="rtl";n.font=`${c.fontStyle} ${c.fontWeight} ${c.fontSize} ${c.fontFamily}`,"letterSpacing"in n&&(n.letterSpacing=c.letterSpacing==="normal"?"0px":c.letterSpacing),n.direction=T?"rtl":"ltr",n.textAlign="left",n.fillStyle=c.color,n.textBaseline="alphabetic";let B=n.measureText("Hg\u0130\u015F"),G=B.fontBoundingBoxAscent,D=B.fontBoundingBoxDescent,H=n.measureText(" ").width,U=g.split(" "),y=0;l.forEach((A,ee)=>{let E="";if(ee===l.length-1)E=U.slice(y).join(" ");else for(;y<U.length;){let _=E?`${E} ${U[y]}`:U[y];if(E&&n.measureText(_).width>A.width+1)break;E=_,y++}if(!E||!M(A))return;let Y=ee===0&&!T&&/^\s/.test(L)&&A.width-n.measureText(E).width>H*.5?H:0,he=A.top-d+(A.height-(G+D))/2+G;n.fillText(E,A.left-f+Y,he)})}var Ke;function co(n,t,c,f){let d=n.getTransform(),p=d.a,M=d.d,S=Math.max(0,Math.floor(t.x*p+d.e)),L=Math.max(0,Math.floor(t.y*M+d.f)),g=Math.min(n.canvas.width,Math.ceil((t.x+t.w)*p+d.e))-S,l=Math.min(n.canvas.height,Math.ceil((t.y+t.h)*M+d.f))-L;if(g<1||l<1)return;let h=Math.ceil(f*p*3);Ke??(Ke=document.createElement("canvas")),Ke.width=g+2*h,Ke.height=l+2*h;let T=Ke.getContext("2d");T&&(T.imageSmoothingEnabled=!1,T.drawImage(n.canvas,S,L,g,l,h,h,g,l),T.drawImage(Ke,h,h,1,l,0,h,h,l),T.drawImage(Ke,h+g-1,h,1,l,h+g,h,h,l),T.drawImage(Ke,0,h,g+2*h,1,0,0,g+2*h,h),T.drawImage(Ke,0,h+l-1,g+2*h,1,0,h+l,g+2*h,h),n.save(),n.beginPath(),n.roundRect(t.x,t.y,t.w,t.h,c),n.clip(),n.setTransform(1,0,0,1,0,0),n.globalAlpha=1,n.clearRect(S,L,g,l),n.filter=`blur(${f*p}px)`,n.drawImage(Ke,S-h,L-h),n.restore())}function ho(n,t){let c=n.position!=="static",f=(c||t)&&n.zIndex!=="auto"&&parseInt(n.zIndex,10)||0;return f?[f<0?0:3,f]:[c||n.opacity!=="1"||n.transform!=="none"||n.filter!=="none"||n.isolation==="isolate"||(n.backdropFilter||"none")!=="none"?2:1,0]}function fo(n,t){if(!n||n==="none")return null;let c=/^path\((?:[a-z-]+\s*,\s*)?["'](.*)["']\)$/s.exec(n);if(c){let D=new Path2D;return D.addPath(new Path2D(c[1]),new DOMMatrix().translate(t.x,t.y)),D}let f=/^inset\((.*)\)$/s.exec(n);if(!f)return null;let[d,p=""]=f[1].split(/\s+round\s+/),M=(D,H)=>D.endsWith("%")?parseFloat(D)/100*H:parseFloat(D)||0,S=d.trim().split(/\s+/),L=M(S[0],t.h),g=M(S[1]??S[0],t.w),l=M(S[2]??S[0],t.h),h=M(S[3]??S[1]??S[0],t.w),T=Math.max(0,t.w-h-g),B=Math.max(0,t.h-L-l),G=new Path2D;return G.roundRect(t.x+h,t.y+L,T,B,Math.min(p?M(p.trim().split(/\s+/)[0],Math.min(T,B)):0,T/2,B/2)),G}var Gn=n=>n.width<=0||n.height<=0||n.width<=1&&n.height<=1,sn;function mo(n){if(sn?.of===n)return sn.is;let t;try{t=Intl.getCanonicalLocales(n)[0]}catch{}return sn={of:n,is:t},t}function go(n,t,c){let{origin:f,region:d,pinnedIn:p,skip:M,onStale:S,cacheKey:L=document.documentElement.className,found:g}=c,l=f.left,h=f.top,T=[],B=y=>!d||y.right>d.left&&y.left<d.right&&y.bottom>d.top&&y.top<d.bottom,G=mo(document.documentElement.lang),D=document.createRange(),H=(y,A,ee=!1,E=getComputedStyle(y),Y)=>{if(M?.(y)||E.display==="none"||E.visibility==="hidden")return;let he=A*Number(E.opacity);if(he<.01)return;if(!ee&&y!==t&&(E.position==="fixed"||E.position==="sticky")){T.push({element:y,opacity:A}),g?.pinned.push(y);return}let _=()=>{let Z=/flex|grid/.test(E.display),j=[];for(let X of y.childNodes){if(!(X instanceof Element)){j.push({node:X,childStyle:null,layer:1,z:0});continue}let re=getComputedStyle(X),ye;if(re.position!=="fixed"&&re.position!=="sticky"&&re.display!=="contents"&&(ye=X.getBoundingClientRect(),Gn(ye)||!B(ye)))continue;let[Pe,qe]=ho(re,Z);j.push({node:X,childStyle:re,layer:Pe,z:qe,rect:ye})}j.sort((X,re)=>X.layer-re.layer||X.z-re.z);for(let{node:X,childStyle:re,rect:ye}of j)re?H(X,he,!1,re,ye):X.nodeType===Node.TEXT_NODE&&(n.globalAlpha=he,uo(n,X,E,l,h,G,B,D))};if(E.display==="contents"){_();return}let te=Y??y.getBoundingClientRect();if(Gn(te)||!B(te))return;if(g){if(ee)g.touched=!0;else if(!g.loose){let Z=y.style;g.loose=E.animationName!=="none"||E.backgroundImage!=="none"&&E.backgroundAttachment.includes("fixed")||!!Z&&!!(Z.transform||Z.translate||Z.rotate||Z.scale)}}let Ee={x:te.left-l,y:te.top-h,w:te.width,h:te.height},ve=fo(E.clipPath,Ee);ve&&(n.save(),n.clip(ve));try{U(y,E,te,Ee,he,_)}finally{ve&&n.restore()}},U=(y,A,ee,E,Y,he)=>{let _=Math.min(parseFloat(A.borderTopLeftRadius)||0,ee.width/2,ee.height/2),te=/blur\(([\d.]+)px\)/.exec(A.backdropFilter);te&&co(n,E,_,Number(te[1])),n.globalAlpha=Y;let Ee=A.backgroundClip!=="text";if(Ee&&Bt(A.backgroundColor)&&(n.beginPath(),n.roundRect(E.x,E.y,E.w,E.h,_),n.fillStyle=A.backgroundColor,n.fill()),Ee&&A.backgroundImage!=="none"){let j={...E};d&&(j.x=Math.max(E.x,d.left-l),j.y=Math.max(E.y,d.top-h),j.w=Math.min(E.x+E.w,d.right-l)-j.x,j.h=Math.min(E.y+E.h,d.bottom-h)-j.y);let X=A.backgroundAttachment.includes("fixed")?{x:-l,y:-h,w:innerWidth,h:innerHeight}:E;n.save(),n.beginPath(),n.roundRect(E.x,E.y,E.w,E.h,_),n.clip(),lo(n,A,X,j,S),n.restore()}let ve=parseFloat(A.borderTopWidth)||0;if(ve>0&&A.borderTopStyle!=="none"&&Bt(A.borderTopColor)&&(n.beginPath(),n.roundRect(E.x+ve/2,E.y+ve/2,E.w-ve,E.h-ve,Math.max(0,_-ve/2)),n.lineWidth=ve,n.strokeStyle=A.borderTopColor,n.setLineDash(A.borderTopStyle==="dashed"?[4,3]:[]),n.stroke(),n.setLineDash([])),y instanceof SVGSVGElement){ro(n,y,A.color,E,S,L);return}if(y instanceof HTMLCanvasElement){y.width&&y.height&&Mt(y)&&n.drawImage(y,E.x,E.y,E.w,E.h);return}if(y instanceof HTMLImageElement){let j=y.currentSrc||y.src;if(!j)return;let X=y.complete&&y.naturalWidth&&Mt(y,j)?y:Pn(j);un(X,S)&&Mt(X,j)&&Rn(n,X,X.naturalWidth,X.naturalHeight,E,_,A);return}if(y instanceof HTMLVideoElement){y.readyState>=2&&y.videoWidth&&Mt(y,y.currentSrc)&&Rn(n,y,y.videoWidth,y.videoHeight,E,_,A);return}let Z=y!==t&&A.overflow!=="visible"&&y!==document.body&&y!==document.documentElement;Z&&(n.save(),n.beginPath(),n.roundRect(E.x,E.y,E.w,E.h,_),n.clip()),he(),Z&&n.restore()};H(t,1);for(let y=0;y<T.length;y++){if(p){let A=T[y].element.getBoundingClientRect();if(!(A.right>p.left&&A.left<p.right&&A.bottom>p.top&&A.top<p.bottom))continue}H(T[y].element,T[y].opacity,!0)}n.globalAlpha=1}function Nn(n,t,c,f,d){go(n,t,{...d,origin:c,region:{left:c.left-f,top:c.top-f,right:c.left+c.width+f,bottom:c.top+c.height+f}})}function Oe(n,t,{omega:c,zeta:f},d){let p=n.x-t;if(f>.9995){let L=n.v+c*p,g=Math.exp(-c*d);n.x=t+(p+L*d)*g,n.v=(n.v-c*L*d)*g}else{let L=c*Math.sqrt(1-f*f),g=(n.v+f*c*p)/L,l=Math.exp(-f*c*d),h=Math.cos(L*d),T=Math.sin(L*d),B=(p*h+g*T)*l;n.x=t+B,n.v=l*L*(g*h-p*T)-f*c*B}let M=Math.max(1,Math.abs(t)),S=Math.abs(n.x-t)<5e-4*M&&Math.abs(n.v)<.005*M;return S&&(n.x=t,n.v=0),!S}var Dt={amount:3.55,stack:3,select:.45,selectReach:1.6,selectSpread:1.2,selectLeave:.5,reach:1.65,spread:3,hold:.2,riseSpeed:60,fadeSpeed:5.5,spreadSpeed:5,cover:.9,coverUntil:.1,coverFadeSpeed:10,halo:.35},q={line:1,band:.7,depth:.58,fall:1,soft:1,gain:1.8,dim:.65,under:.08,underFull:.24,reach:.55,reachMin:24,reachMax:96,near:.25,mid:.35,far:.4,bounce:.6,tint:1},dn={...Dt,reach:.7,spread:.7,riseSpeed:24,coverUntil:.5},po={hold:.05,riseSpeed:90,fadeSpeed:11,spreadSpeed:10},In={...Dt,stack:3.5,hold:.5},Bo={...dn,stack:In.stack,hold:In.hold},Ce={on:!0,strength:.3,strengthDark:.16,press:1,size:.9,sizeMin:36,sizeMax:180,rise:.24,riseBounce:.2,fade:.42},Ft={press:{omega:16,zeta:.6},hoverX:{omega:17,zeta:.42},hoverY:{omega:12,zeta:.34},dropletOut:{omega:5,zeta:.72},dropletIn:{omega:13,zeta:.7},budBody:{omega:9,zeta:.6},budOut:{omega:10.8,zeta:.75},budIn:{omega:31.46,zeta:1},slide:{omega:14,zeta:.75},drag:{omega:40,zeta:.999}},ie={on:!0,smallUntil:72,smallReach:4,smallReachPerPx:.15,reach:3,reachPerPx:.04,reachMax:10,resistance:.55,follow:.18,followPerPx:5e-4,release:.5,releaseBounce:.42,stretch:.5,stretchPerSpeed:7e-5,stretchPerDrift:5e-5,smallStretchMax:.2,stretchMax:.12,driftIn:12,driftOut:10},Je={on:!0,reach:1.2,reachMin:2,reachMax:6,light:.07,lightFade:1};function bo(n){return Je.on?Math.min(Math.max(Je.reach*n,Je.reachMin),Math.max(Je.reachMin,Je.reachMax)):0}var cn=new WeakSet;function zn(n,t,c=.55){return t>0?Math.sign(n)*t*(1-1/(Math.abs(n)*c/t+1)):0}var Ae=(n,t,c)=>n+(t-n)*c,O=(n,t=0,c=1)=>Math.max(t,Math.min(c,n)),Yt=(n,t,c)=>{let f=O((c-n)/(t-n));return f*f*(3-2*f)};var wo=n=>!!n&&n!=="transparent"&&!/rgba\(.*,\s*0\)$/.test(n)&&!/\/\s*0\)$/.test(n);function Un(n){for(let t=n;t;t=t.parentElement){let c=getComputedStyle(t).backgroundColor;if(wo(c))return c}return getComputedStyle(document.documentElement).colorScheme.includes("dark")?"black":"white"}var xo=120,On=["uDrops[0]","uDrops[1]","uDrops[2]","uDrops[3]"],vo=`#version 300 es
in vec2 a;
void main() { gl_Position = vec4(a, 0.0, 1.0); }
`,yo=`#version 300 es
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
`;function Mo(){let n=document.createElement("canvas"),t=n.getContext("webgl2",{alpha:!0,premultipliedAlpha:!0,antialias:!1});if(!t)return null;let c=(e,o)=>{let i=t.createShader(e);return i?(t.shaderSource(i,o),t.compileShader(i),i):null},f=c(t.VERTEX_SHADER,vo),d=c(t.FRAGMENT_SHADER,yo),p=t.createProgram();if(!f||!d||!p)return null;if(t.attachShader(p,f),t.attachShader(p,d),t.linkProgram(p),!t.getProgramParameter(p,t.LINK_STATUS)){for(let e of[f,d])t.getShaderParameter(e,t.COMPILE_STATUS)||console.warn("[liquid-glass] shader failed to compile",t.getShaderInfoLog(e));return null}t.useProgram(p),t.bindBuffer(t.ARRAY_BUFFER,t.createBuffer()),t.bufferData(t.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),t.STATIC_DRAW);let M=t.getAttribLocation(p,"a");t.enableVertexAttribArray(M),t.vertexAttribPointer(M,2,t.FLOAT,!1,0,0);let S=()=>{let e=document.createElement("canvas");return{canvas:e,ctx:e.getContext("2d")}},L=e=>{t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_S,t.CLAMP_TO_EDGE),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_T,t.CLAMP_TO_EDGE),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MAG_FILTER,t.LINEAR),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,e?t.LINEAR_MIPMAP_LINEAR:t.LINEAR)},g=e=>{let o=t.createTexture();return t.bindTexture(t.TEXTURE_2D,o),t.texImage2D(t.TEXTURE_2D,0,t.RGBA,1,1,0,t.RGBA,t.UNSIGNED_BYTE,new Uint8Array(4)),L(e),e&&t.generateMipmap(t.TEXTURE_2D),o},l=S(),h=(e,o,i,s)=>{let r=o.width,a=o.height;if(!e.tex||e.w!==r||e.h!==a?(e.tex&&t.deleteTexture(e.tex),e.tex=t.createTexture(),t.bindTexture(t.TEXTURE_2D,e.tex),L(i),t.texStorage2D(t.TEXTURE_2D,i?Math.floor(Math.log2(Math.max(r,a)))+1:1,t.RGBA8,r,a),e.w=r,e.h=a,s=null):t.bindTexture(t.TEXTURE_2D,e.tex),s&&l.ctx){let u=Math.min(r,Math.max(l.canvas.width,s.w)),x=Math.min(a,Math.max(l.canvas.height,s.h));(l.canvas.width!==u||l.canvas.height!==x)&&(l.canvas.width=u,l.canvas.height=x),s={x:Math.min(s.x,r-u),y:Math.min(s.y,a-x),w:u,h:x};let b=l.ctx;b.globalCompositeOperation="copy",b.imageSmoothingEnabled=!1,b.drawImage(o,s.x,s.y,s.w,s.h,0,0,s.w,s.h),t.texSubImage2D(t.TEXTURE_2D,0,s.x,a-s.y-s.h,t.RGBA,t.UNSIGNED_BYTE,l.canvas)}else s=null,t.texSubImage2D(t.TEXTURE_2D,0,0,0,t.RGBA,t.UNSIGNED_BYTE,o);return i&&t.generateMipmap(t.TEXTURE_2D),s??null},T=S(),B=S();if(!T.ctx||!B.ctx)return null;let G=12,D=new Map,H=0,U=(e,o)=>{let i=S();return i.canvas.width=e,i.canvas.height=o,i},y=(e,o,i,s)=>{let r=`${e}x${o}|${i}x${s}`,a=D.get(r);if(!a){if(D.size>=G){let u="",x=1/0;for(let[R,m]of D)m.used<x&&([u,x]=[R,m.used]);let b=D.get(u);for(let R of b?[b.back,b.front]:[])R&&(R.canvas.width=R.canvas.height=0);D.delete(u)}D.set(r,a={back:U(e,o),front:null,used:0})}return i&&!a.front&&(a.front=U(i,s)),a.used=++H,a},A={most:2},ee=(e,o)=>{let i=e.refraction;if(!i||e.blob?.material||O(i.blurMix??1)<1)return 0;let s=Math.max(0,i.blur??0)*Math.min(1,Math.max(.05,e.tune?.frostEdge??1))*o;return s>0?O(Math.floor(Math.log2(s*.8)-.5),0,A.most):0},E=new Map,Y=S();if(!Y.ctx)return null;let he=[],_=new Map,te=.5,Ee=400,ve=2e3,Z=!1,j=!1,X={back:g(!0),front:g(!1)};t.activeTexture(t.TEXTURE3),t.bindTexture(t.TEXTURE_2D,X.front),t.activeTexture(t.TEXTURE0);let re=120;t.pixelStorei(t.UNPACK_FLIP_Y_WEBGL,!0),t.pixelStorei(t.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!0),t.uniform1i(t.getUniformLocation(p,"uBack"),0),t.uniform1i(t.getUniformLocation(p,"uFront"),1),t.uniform1i(t.getUniformLocation(p,"uAround"),2);let ye={area:15e4,sigma:5,texel:2.5,most:3};t.uniform1i(t.getUniformLocation(p,"uFrostPic"),3);let Pe=t.getUniformLocation(p,"uFrostPass"),qe=0,K={tex:null,fbo:null,w:0,h:0,broken:!1},Qe=(e,o)=>{if(K.broken)return!1;if(K.tex&&K.w>=e&&K.h>=o)return!0;let i=Math.max(K.w,e),s=Math.max(K.h,o);return K.tex&&t.deleteTexture(K.tex),K.tex=t.createTexture(),t.activeTexture(t.TEXTURE3),t.bindTexture(t.TEXTURE_2D,K.tex),L(!1),t.texStorage2D(t.TEXTURE_2D,1,t.RGBA8,i,s),K.fbo??(K.fbo=t.createFramebuffer()),t.bindFramebuffer(t.FRAMEBUFFER,K.fbo),t.framebufferTexture2D(t.FRAMEBUFFER,t.COLOR_ATTACHMENT0,t.TEXTURE_2D,K.tex,0),K.broken=t.checkFramebufferStatus(t.FRAMEBUFFER)!==t.FRAMEBUFFER_COMPLETE,t.bindFramebuffer(t.FRAMEBUFFER,null),K.w=i,K.h=s,!K.broken},ut=new Map,rt=e=>(ut.has(e)||ut.set(e,t.getUniformLocation(p,e)),ut.get(e)??null),Ue=[],Ze=[],be=[],v=(e,o,i,s,r)=>{Ze.push(e),be.push(i===void 0?1:s===void 0?2:r===void 0?3:4),Ue.push(o,i??0,s??0,r??0)},ct=new Map,Kt=()=>{for(let e=0;e<Ze.length;e++){let o=e*4,i=Ue[o],s=Ue[o+1],r=Ue[o+2],a=Ue[o+3],u=ct.get(Ze[e]);if(u&&u[0]===i&&u[1]===s&&u[2]===r&&u[3]===a)continue;u?[u[0],u[1],u[2],u[3]]=[i,s,r,a]:ct.set(Ze[e],u=[i,s,r,a]);let x=rt(Ze[e]);be[e]===1?t.uniform1f(x,i):be[e]===2?t.uniform2f(x,i,s):be[e]===3?t.uniform3f(x,i,s,r):t.uniform4f(x,i,s,r,a)}},pt=new WeakMap,Ne=new Set,dt=window.matchMedia("(prefers-reduced-motion: reduce)"),ht=!1,bt=document.createElement("canvas");bt.width=bt.height=1;let at=bt.getContext("2d",{willReadFrequently:!0}),St=/^(?:#[0-9a-f]{3,8}|(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\([^()]*\)|black|white|transparent)$/i,Ve=new Map,Gt=e=>{if(!at)return[1,1,1,1];let o=St.test(e)&&!/currentcolor/i.test(e),i=o?Ve.get(e):void 0;if(i)return[i[0],i[1],i[2],i[3]];let s=document.createElement("span");s.style.color=e,document.body.appendChild(s);let r=getComputedStyle(s).color;s.remove(),at.clearRect(0,0,1,1),at.fillStyle=r,at.fillRect(0,0,1,1);let[a,u,x,b]=at.getImageData(0,0,1,1).data;return o&&(Ve.size>400&&Ve.clear(),Ve.set(e,[a/255,u/255,x/255,b/255])),[a/255,u/255,x/255,b/255]},ae={x:0,y:0,active:!1,moved:!1,mix:0},se={x:0,y:0,over:null,id:-1},De=new Map,wt=!1,w=e=>e.canvas.parentElement,z=e=>!!e.blob&&Math.abs(se.x-(e.sx-e.bodyX+e.blob.x))<=e.blob.hx&&Math.abs(se.y-(e.sy+e.blob.y))<=e.blob.hy,F=(e,o)=>{if((Math.abs(se.x-o.sx)>o.hx||Math.abs(se.y-o.sy)>o.hy)&&!z(o))return!1;if(o.free)return!0;let i=w(e);return!!i&&se.over instanceof Node&&i.contains(se.over)&&!i.matches(':disabled, [data-disabled], [aria-disabled="true"]')},P=e=>{let o=w(e);for(let[i,s]of De){let r=w(i);if(i!==e&&!s.free&&i.visible&&o&&r&&r!==o&&o.contains(r)&&F(i,s))return!1}return!0},W=(e,o,i)=>{let s=De.get(e);if(!s)return!1;let r=s.press||s.key,a=Ce.on&&r?Ce.press:0;if(i){let u=s.glow.x!==a;return s.glow.x=a,s.glow.v=0,u}return Oe(s.glow,a,r?{omega:2*Math.PI/Math.max(Ce.rise,.01),zeta:O(1-Ce.riseBounce,.05,1)}:{omega:2*Math.PI/Math.max(Ce.fade,.01),zeta:1},o)},le=":is([role=option],[role=menuitem],[data-glass-item],[data-glass-pick])",V=new Map,Te=(e,o=!1)=>{if(o)return{...Te(e),...po};if(e<=0)return Dt;if(e>=1)return dn;let i={...Dt};for(let s of Object.keys(i))i[s]=Ae(Dt[s],dn[s],e);return i},J=(e,o,i,s,r,a=!1,u=!1)=>{let x=w(e);if(!x)return null;let b=V.get(e);b||V.set(e,b={glow:{x:0,v:0},spread:{x:0,v:0},x:0,y:0,hold:0,level:0,small:0,height:0,by:-1,key:!1,choice:!1,halo:!1,brief:!1});let R=x.getBoundingClientRect();b.glow.x<.08&&(b.spread.x=b.spread.v=0),b.x=o===void 0?0:O(o-(R.left+R.width/2),-R.width/2,R.width/2),b.y=i===void 0?0:O(i-(R.top+R.height/2),-R.height/2,R.height/2),b.choice=!!s,b.halo=a,b.brief=u,b.height=(s??r??x).offsetHeight,b.small=s?0:1-Yt(2,2.4,(r??x).offsetWidth/Math.max(b.height,1));let m=Te(b.small,b.brief);return b.level=Math.min(Math.max(b.glow.x,0)+(s?m.select:1),m.stack),b.hold=m.hold,me(),b},ue=(e,o,i)=>{let s=V.get(e);if(!s)return!1;if(i){let R=s.glow.x!==0;return s.glow.x=s.glow.v=s.spread.x=s.spread.v=s.hold=0,R}let r=s.by!==-1||s.key||s.hold>0,a=s.hold>0;s.hold=Math.max(0,s.hold-o);let u=Te(s.small,s.brief),x=Oe(s.glow,r?s.level:0,{omega:r?u.riseSpeed:u.fadeSpeed,zeta:1},o),b=Oe(s.spread,r||s.glow.x>.004?1:0,{omega:u.spreadSpeed,zeta:1},o);return a||x||b&&s.glow.x>.004},ce=e=>{let o=V.get(e);if(!o||o.glow.x<=.004)return;let i=Te(o.small,o.brief),s=Math.max(.5,e.grow??1),r=O(o.spread.x),a=o.choice?i.selectReach+i.selectSpread*r:i.reach+i.spread*r;return{x:o.x/s,y:o.y/s,r:o.height*a,amount:Math.max(0,o.glow.x)*i.amount,blob:1,halo:o.halo?{around:"body",amount:i.halo}:void 0}},fe=new Map,Ie=e=>{let o=fe.get(e);return o||fe.set(e,o={x:{x:0,v:0},y:{x:0,v:0},by:null,driftX:0,driftY:0,own:null,moved:"",scaled:""}),o},Xe=(e,o)=>{let i=e.getBoundingClientRect();return{x:i.left+i.width/2-o.x.x,y:i.top+i.height/2-o.y.x}},$e=(e,o)=>{o.by=null,e.held=!1},Fe=(e,o,i)=>{let s=fe.get(e);if(!s&&e.grow===void 0)return!1;let r=w(e);if(!r)return!1;let a=s??Ie(e);a.by&&(e.pull!==!0||!ie.on)&&$e(e,a);let u=1,x=1,b=!1;if(i)a.x.x=a.x.v=a.y.x=a.y.v=a.driftX=a.driftY=0;else if(a.by||a.x.x!==0||a.y.x!==0||a.x.v!==0||a.y.v!==0||a.driftX!==0||a.driftY!==0){let Se=Math.max(r.offsetWidth,1),Me=Math.max(r.offsetHeight,1),pe=Math.max(Se,Me),we=pe<=ie.smallUntil,We=0,st=0,$=a.by;if($){let xe=Xe(r,a),vt=we?$.nowX-$.x-(xe.x-$.cx):$.nowX-O($.nowX,xe.x-Se/2,xe.x+Se/2),de=we?$.nowY-$.y-(xe.y-$.cy):$.nowY-O($.nowY,xe.y-Me/2,xe.y+Me/2),ze=we?ie.smallReach+ie.smallReachPerPx*pe:Math.min(ie.reachMax,ie.reach+ie.reachPerPx*pe);We=zn(vt,ze,ie.resistance),st=zn(de,ze,ie.resistance),o>0&&(a.driftX+=((xe.x-$.lastX)/o-a.driftX)*Math.min(1,o*ie.driftIn),a.driftY+=((xe.y-$.lastY)/o-a.driftY)*Math.min(1,o*ie.driftIn)),$.lastX=xe.x,$.lastY=xe.y}else a.driftX=Math.abs(a.driftX)<1?0:a.driftX*Math.exp(-o*ie.driftOut),a.driftY=Math.abs(a.driftY)<1?0:a.driftY*Math.exp(-o*ie.driftOut);let He=$?{omega:2*Math.PI/(ie.follow+ie.followPerPx*$.size),zeta:1}:{omega:2*Math.PI/ie.release,zeta:1-ie.releaseBounce},Xt=Oe(a.x,We,He,o),mt=Oe(a.y,st,He,o),Wt=we?ie.smallStretchMax:ie.stretchMax,kt=(xe,vt,de)=>Math.min(Wt,ie.stretch*Math.abs(xe.x)/vt+ie.stretchPerSpeed*Math.abs(xe.v)+ie.stretchPerDrift*Math.abs(de)),Lt=kt(a.x,Se,a.driftX),Rt=kt(a.y,Me,a.driftY);u=(1+Lt)/Math.sqrt(1+Rt),x=(1+Rt)/Math.sqrt(1+Lt),b=!!$||Xt||mt||a.driftX!==0||a.driftY!==0}let R=Math.abs(a.x.x)>.01||Math.abs(a.y.x)>.01,m=`${a.x.x.toFixed(3)}px`,I=`${a.y.x.toFixed(3)}px`,N=R?a.own?`calc(${a.own[0]} + ${m}) calc(${a.own[1]??"0px"} + ${I})`:`${m} ${I}`:"",C=e.grow??1,Q=Math.abs(u-1)<1e-4&&Math.abs(x-1)<1e-4,ge=Q?C===1?"":C.toFixed(4):`${(C*u).toFixed(5)} ${(C*x).toFixed(5)}`;(N!==a.moved||ge!==a.scaled)&&(b=!0),N!==a.moved&&(r.style.translate=a.moved=N),ge!==a.scaled&&(r.style.scale=a.scaled=ge);let ne=e.pulled??(e.pulled={x:0,y:0,sx:1,sy:1});return ne.x=R?a.x.x:0,ne.y=R?a.y.x:0,ne.sx=Q?1:u,ne.sy=Q?1:x,b},je=e=>{let o=ae.x-e.screenX,i=ae.y-e.screenY,s=Math.hypot(o,i),r=e.cursorLight?ae.mix:0;return{aim:r>0&&s>.5?Math.round(Math.atan2(i,o)*(360/Math.PI))*Math.PI/360:-Math.PI/2,mix:r}},et=(e,o)=>{let i=Ce.on&&o.pointerLight!==!1?O(e.glow.x):0;if(i<=0)return null;let s=.2126*o.surface[0]+.7152*o.surface[1]+.0722*o.surface[2],r=e.onBlob&&e.blob?Math.max(e.blob.hx,e.blob.hy):Math.max(o.hx,o.hy),a=O(Ce.size*2*r,Ce.sizeMin,Math.max(Ce.sizeMin,Ce.sizeMax));return[e.x,e.y,a,i*O(Ae(Ce.strengthDark,Ce.strength,Yt(.25,.6,s)))]},ft=4,fn=Array.from({length:ft},(e,o)=>["uNear","uNearShape","uNearTint","uNearLine","uNearLook","uNearShade","uNearMirror","uNearGlow","uNearLight"].map(i=>`${i}[${o}]`)),$n=Array.from({length:ft},(e,o)=>`uNearPair[${o}]`),xt=fn[0].length*4+2,Jt=e=>e.refraction?e.strength*Math.max(0,e.tune?.mirror??1)*O((1-e.refraction.frost)/.4):0,Yn=e=>{let o=e.reflection?O(e.reflection.height*q.reach,q.reachMin,Math.max(q.reachMin,q.reachMax)):0;return{deep:Math.max(.01,q.depth)*Math.max(1,Math.min(e.hx,e.hy,o||1/0)),reach:Jt(e)>0&&e.reflection?o:0,soft:Math.max(0,q.soft)*o}},Ye=new Map,Qt=new Set,Pt=!1,qn=(e,o)=>{let i=w(e);if(!i||!o||o.width<2||o.height<2)return null;let s=o.scale&&o.scale>0?o.scale:1,r=Math.max(0,Math.min(o.radius,o.hx-.5,o.hy-.5)),a=o.refraction?(o.band??0)*o.unit:0;return{v:e,m:o,host:i,g:s,sx:o.screenX,sy:o.screenY,x:o.screenX+o.bodyX*s,y:o.screenY,hx:Math.max(o.hx,.5*o.unit)*s,hy:Math.max(o.hy,.5*o.unit)*s,r:r*s,fr:Math.min(Math.max(r,a),Math.max(0,Math.min(o.hx,o.hy)-.5))*s,rest:xo*o.unit*s,du:o.unit*s}},jn=(e,o,i,s,r)=>{let a=1/e.du,u=o.m,x=u.refraction,b=u.border?Math.max(0,u.borderWidth??1):0,R=u.border??u.color;r.push((o.x-e.sx)*a,(o.y-e.sy)*a,o.hx*a,o.hy*a),r.push(o.r*a,o.fr*a,Math.max(i*a,.001),Math.max(u.bevel,2)*o.du*a),r.push(u.color[0],u.color[1],u.color[2],x?O(x.frost):0),r.push(R[0],R[1],R[2],b>0?O(u.borderAlpha??1):0),r.push((x?.refract??0)*o.du*a,x?1:0,b*o.g*a,je(u).aim),r.push(u.shadow*u.strength,u.shadowSoftness*o.du*a,u.shadowOffset*o.du*a,o.du*a);let m=Yn(u),I=Jt(e.m);r.push(m.deep*o.g*a,m.reach*o.g*a,m.soft*o.g*a,I>0?Jt(u)/I:0);let N=u.glow??ce(o.v);N?r.push((o.sx+N.x*o.g-e.sx)*a,(o.sy+N.y*o.g-e.sy)*a,N.r*o.g*a,Math.max(0,N.amount)):r.push(0,0,1,0);let C=De.get(o.v),Q=C?et(C,u):null;Q?r.push((o.sx+Q[0]*o.g-e.sx)*a,(o.sy+Q[1]*o.g-e.sy)*a,Q[2]*o.g*a,Q[3]):r.push(0,0,1,0),r.push(e.host.compareDocumentPosition(o.host)&Node.DOCUMENT_POSITION_FOLLOWING?1:0,s)},Kn=e=>{let o=[],i=new Set;for(let u of Ne){if(u.button!==!0||!u.visible)continue;i.add(u);let x=e.get(u);x===void 0&&e.set(u,x=u.lens(!1));let b=qn(u,x);b&&o.push(b)}Qt=i;let s=new Set,r=new Set,a=new Set;for(let u of o){let x=[];for(let N of o){if(N===u||u.host.contains(N.host)||N.host.contains(u.host))continue;let C=bo(Math.min(u.rest,N.rest));if(C<=0)continue;let Q=Math.max(Math.abs(N.x-u.x)-u.hx-N.hx,Math.abs(N.y-u.y)-u.hy-N.hy),ge=C*(1-Yt(.5,1,Q/C));ge>.05&&x.push({b:N,gap:Q,k:ge,join:(1-Yt(C/4,C/2,Q))*O(Je.light)})}x.sort((N,C)=>N.gap-C.gap);let b=[],R=[];for(let{b:N,k:C,join:Q}of x.slice(0,ft))jn(u,N,C,Q,b),R.push(N.host);let m=Ye.get(u.v);((m?.length??0)!==b.length||b.some((N,C)=>N!==m[C]))&&s.add(u.v),b.length?(Ye.set(u.v,b),a.add(u.v)):Ye.delete(u.v);let I=u.v.near??[];(I.length!==R.length||R.some(N=>!I.includes(N)))&&(u.v.near=R.length?R:void 0,r.add(u.v))}for(let u of[...Ye.keys()])a.has(u)||(Ye.delete(u),s.add(u));return{changed:s,regrouped:r}},Zt={grain:32,most:.85},Jn=(e,o,i,s,r,a)=>{let u=o.refraction;if(!u?.part||a||(u.blur??0)>0||(u.radial??0)>0||u.bezel&&u.bezel.depth>0||u.magnify<=-1||o.blob||o.droplet&&o.droplet.r>0||o.droplets?.length||e.button===!0&&Je.on&&Ye.get(e)?.length)return null;let x=o.unit,b=u.magnify>=0?1:1/(1+u.magnify),R=Math.max(o.hx,x/2)+2,m=Math.max(o.hy,x/2)+2,I=Math.abs(u.refract)*(1+.35*Math.abs(u.dispersion))*x,N=Math.max(u.blurCenter,u.blurEdge)+Math.log2(Math.max(x*i/2.27,.001)),C=2**(Math.ceil(Math.max(N,0))+2)+4,Q=(pe,we,We)=>{let st=Math.max(0,Math.floor(O(pe*i,0,We)-C)),$=Math.min(We,Math.ceil(O(we*i,0,We)+C)),He=Math.min(We,Math.ceil(($-st)/Zt.grain)*Zt.grain);return[Math.max(0,Math.min(st,We-He)),He]},[ge,ne]=Q(o.cx+Math.min(0,b*(o.bodyX-R))-I,o.cx+Math.max(0,b*(o.bodyX+R))+I,s),[Se,Me]=Q(o.cy-b*m-I,o.cy+b*m+I,r);return ne*Me<Zt.most*s*r?{x:ge,y:Se,w:ne,h:Me}:null},Qn=(e,o)=>!e||!!o&&e.x<=o.x&&e.y<=o.y&&e.x+e.w>=o.x+o.w&&e.y+e.h>=o.y+o.h,Et={pad:3,most:.85},Zn=(e,o,i,s,r,a)=>{if(r||a||e.blob||e.droplet&&e.droplet.r>0||e.droplets?.length)return null;let u=e.unit,x=Math.max(e.hx/u,.5),b=Math.max(e.hy/u,.5),R=x,m=b,I=b;if(e.shadow*e.strength>0){let pe=e.shadowSoftness,we=e.shadowOffset;if(!(pe>0)||!Number.isFinite(we))return null;R=x+1.5*pe,m=b+Math.max(0,pe-we,1.5*pe-1.6*we),I=b+Math.max(0,pe+we,1.5*pe+1.6*we)}let N=u*o,C=(e.cx+e.bodyX)/u,Q=e.cy/u,ge=Math.max(0,Math.floor((C-R)*N)-Et.pad),ne=Math.min(i,Math.ceil((C+R)*N)+Et.pad),Se=Math.max(0,Math.floor((Q-m)*N)-Et.pad),Me=Math.min(s,Math.ceil((Q+I)*N)+Et.pad);return ne>ge&&Me>Se&&(ne-ge)*(Me-Se)<Et.most*i*s?{x:ge,y:Se,w:ne-ge,h:Me-Se}:null},en=(e,o,i,s)=>{let r=s!==void 0?s:e.lens(o),a=pt.get(e);if(a||pt.set(e,a={sent:[],box:""}),!r||r.width<2||r.height<2){e.ctx.clearRect(0,0,e.canvas.width,e.canvas.height),a.sent.length=0;return}let u=`${r.left}|${r.top}|${r.width}|${r.height}`;if(u!==a.box){a.box=u;let k=e.canvas.style;k.left=`${r.left}px`,k.top=`${r.top}px`,k.width=`${r.width}px`,k.height=`${r.height}px`}let x=Math.min(window.devicePixelRatio||1,2),b=Math.max(2,Math.round(r.width*x)),R=Math.max(2,Math.round(r.height*x));(e.canvas.width!==b||e.canvas.height!==R)&&(e.canvas.width=b,e.canvas.height=R,a.sent.length=0);let m=r.unit,I=r.refraction,N=!0,C,Q,ge=!!I&&I.paint.length>1,ne=ee(r,x),Se=I?.part?Jn(e,r,x,b,R,ne):null;if(I){C=E.get(e),C||E.set(e,C={back:{tex:null,w:0,h:0},front:{tex:null,w:0,h:0},w:0,h:0,skip:0,at:0,held:null});let k=performance.now(),ke=C.w===b&&C.h===R&&C.skip===ne,Le=Qn(C.held,Se);if(N=!i&&ke&&Le&&k-C.at<re,!N){let Ge=ne?Math.max(2,Math.ceil(b/2**ne)):b,ot=ne?Math.max(2,Math.ceil(R/2**ne)):R,Re=y(Ge,ot,ge?b:0,ge?R:0);Re.back.ctx.setTransform(1,0,0,1,0,0),Re.back.ctx.clearRect(0,0,Ge,ot),ne?Re.back.ctx.setTransform(Ge/r.width,0,0,ot/r.height,0,0):Re.back.ctx.setTransform(x,0,0,x,0,0),ge&&Re.front&&(Re.front.ctx.setTransform(1,0,0,1,0,0),Re.front.ctx.clearRect(0,0,b,R),Re.front.ctx.setTransform(x,0,0,x,0,0)),N=I.paint(Re.back.ctx,(Re.front??B).ctx)===!1&&ke&&Le,N||(Q=Re,C.w=b,C.h=R,C.skip=ne,C.at=k)}}Ue.length=Ze.length=be.length=0;let Me=I?O((1-I.frost)/.4):0,pe=r.strength*Math.max(0,r.tune?.mirror??1)*Me,we=pe>.001?r.reflection:void 0;if(o&&r.reflection&&!we){let k=_.get(e);k&&(k.due=!0)}let We;if(we){let k=_.get(e);k||_.set(e,k={pic:{tex:null,w:0,h:0},w:0,h:0,at:0,left:0,top:0,reach:0,due:!0,timer:0,busy:!1});let ke=k,Le=O(we.height*q.reach,q.reachMin,Math.max(q.reachMin,q.reachMax)),Ge=Math.max(2,Math.ceil((r.width+2*Le)*te)),ot=Math.max(2,Math.ceil((r.height+2*Le)*te)),Re=performance.now();if((o||we.live&&i||k.w!==Ge||k.h!==ot||k.reach!==Le)&&(k.due=!0),k.due&&k.w&&Z&&!we.live&&Re-k.at<ve)k.busy=!0;else if(k.due&&k.w&&Re-k.at<Ee)k.timer||(k.timer=window.setTimeout(()=>{ke.timer=0,_.get(e)===ke&&(e.repaint=!0,me())},Ee-(Re-k.at)));else if(k.due){k.due=!1,(Y.canvas.width!==Ge||Y.canvas.height!==ot)&&(Y.canvas.width=Ge,Y.canvas.height=ot);let _t=Y.ctx;_t.setTransform(1,0,0,1,0,0),_t.clearRect(0,0,Ge,ot),_t.setTransform(te,0,0,te,Le*te,Le*te),we.paint(_t,Le),We=k,k.w=Ge,k.h=ot,k.at=Re,k.left=r.left,k.top=r.top,k.reach=Le,he.push(k),N=!1}v("uAroundBox",(k.left-r.left-k.reach)/m,(k.top-r.top-k.reach)/m,k.w/te/m,k.h/te/m),v("uAroundScale",te*m),v("uReach",Le/m)}else v("uAroundBox",0,0,1,1),v("uAroundScale",1),v("uReach",0);v("uTextured",I?1:0),v("uRefract",I?.refract??0),v("uMag",I?.magnify??0),v("uDisp",I?.dispersion??0),v("uBlurCenter",I?.blurCenter??0),v("uBlurEdge",I?.blurEdge??0),v("uBlurShift",Math.log2(Math.max(m*x/2.27,.001))),v("uFrost",I?.frost??0),v("uBackSkip",ne),v("uFrostBlur",Math.max(0,I?.blur??0)/m),v("uFrostMix",O(I?.blurMix??1));let st=Math.max(0,I?.radial??0);v("uRadial",st*window.innerWidth/m,st*window.innerHeight/m);let $=I?.bezel&&I.bezel.depth>0?I.bezel:void 0;v("uBezel",$?$.depth/m:0,$?$.bend/m:0,$?O($.zoom??1,.25,8):1,$?Math.max(0,$.split??0):0),v("uBezelShine",$?O($.shine??0):0),v("uCssPx",1/m),v("uSize",b,R),v("uUnit",m*x),v("uDevicePx",1/(m*x)),v("uCenter",r.cx/m,r.cy/m),v("uHalf",Math.max(r.hx/m,.5),Math.max(r.hy/m,.5));let He=Math.max(0,Math.min(r.radius,r.hx-.5,r.hy-.5)/m);v("uRadius",He);let Xt=I?$?$.depth/m:r.band??0:0;v("uBand",Xt);let mt=k=>Math.min(Math.max(k,Xt),Math.max(0,(Math.min(r.hx,r.hy)-.5)/m));v("uFieldRadius",mt(He));let[Wt,kt,Lt,Rt]=r.corners?r.corners.map(k=>Math.max(0,Math.min(k,r.hx-.5,r.hy-.5)/m)):[He,He,He,He];v("uCorners",Wt,kt,Lt,Rt),v("uFieldCorners",mt(Wt),mt(kt),mt(Lt),mt(Rt)),v("uBodyX",r.bodyX/m),v("uDrop",(r.droplet?.x??0)/m,(r.droplet?.r??0)/m,(r.droplet?.k??0)/m);let xe=r.droplets,vt=xe?Math.min(On.length,xe.length):0;v("uDropCount",vt);for(let k=0;k<vt;k++)v(On[k],xe[k].x/m,xe[k].y/m,xe[k].r/m,xe[k].k/m);let de=r.blob;v("uBlob",(de?.x??0)/m,(de?.y??0)/m,(de?.hx??0)/m,(de?.hy??0)/m),v("uBlobShape",(de?.r??0)/m,(de?.k??0)/m),v("uBlobNeck",(de?.neck?.x??0)/m,(de?.neck?.w??0)/m),v("uBlobFade",de?.fade?.amount??0,de?.fade?.reach??.5);let ze=de?.material;v("uBlobMat",O(ze?.frost??0),Math.max(0,ze?.blur??0)/m,Math.max(.05,ze?.bendCurve??1.6),.35*Math.max(.05,ze?.bendDepth??1)),v("uBlobLine",Math.max(0,ze?.borderWidth??0)/m,O(ze?.borderAlpha??0),ze?1:0,O(ze?.borderShade??1));let nn=ze?.color??r.color;v("uBlobLook",nn[0],nn[1],nn[2],Math.max(0,ze?.saturation??r.tune?.saturation??1)),v("uBevel",Math.max(r.bevel,2));let _e=r.tune??{};v("uRim",.55*r.strength*(_e.rim??1)),v("uCaustic",.08*r.strength*(_e.caustic??1)),v("uInner",.1*r.strength*(_e.inner??1)),v("uTopRefl",.3*r.strength*(_e.reflection??1)),v("uTopBase",.02*r.strength*(_e.reflection??1)),v("uRimWidth",Math.max(.05,_e.rimWidth??1)),v("uFresnel",.02*(_e.fresnel??1));let Mn=r.reflection?O(r.reflection.height*q.reach,q.reachMin,Math.max(q.reachMin,q.reachMax)):0,to=Math.max(.01,q.depth)*Math.max(1,Math.min(r.hx,r.hy,Mn||1/0))/m;v("uMirror",O(q.line)*pe,q.band*pe,to,O(q.dim)),v("uSoft",Math.max(0,q.soft)*Mn/m);let on=Math.max(q.near+q.mid+q.far,.001);v("uSeen",q.near/on,q.mid/on,q.far/on,Math.max(0,q.gain)),v("uBounce",Math.max(0,q.bounce),O(q.tint)*Me),v("uFall",Math.max(.05,q.fall)),v("uUnder",Math.max(0,q.under),Math.max(q.under+.001,q.underFull)),v("uBendCurve",Math.max(.05,_e.bendCurve??1.6)),v("uEdgeBand",.35*Math.max(.05,_e.bendDepth??1)),v("uSaturation",Math.max(0,_e.saturation??1)),v("uFrostEdge",Math.max(.05,_e.frostEdge??1)),v("uShadow",r.shadow*r.strength),v("uShadowSoft",r.shadowSoftness),v("uShadowOffset",r.shadowOffset),v("uShadowFlush",r.shadowFlush?1:0),v("uSurface",...r.surface),v("uColor",...r.color),v("uEdgeClear",r.edgeClear),v("uBorder",...r.border??r.color);let rn=r.outline&&r.outline.alpha>0?Math.max(0,r.outline.width):0;v("uBorderWidth",r.border?(Math.max(0,r.borderWidth??1)+rn)/m:0),v("uOutline",...r.outline?.color??r.color,rn?O(r.outline.alpha):0),v("uOutlineWidth",rn/m),v("uBorderAlpha",O(r.borderAlpha??1));let{aim:Sn,mix:no}=je(r);v("uLightDir",Math.cos(Sn),Math.sin(Sn)),v("uLightMix",no);let tt=r.glow??ce(e);v("uGlow",(tt?.x??0)/m,(tt?.y??0)/m,(tt?.r??0)/m,Math.max(0,tt?.amount??0)),v("uGlowHalo",tt?.halo?tt.halo.around==="blob"&&de?2:1:0,O(tt?.halo?.amount??0)),v("uGlowBlob",O(tt?.blob??1));let oe=De.get(e),gt=r.lightOf&&r.lightOf!==e?De.get(r.lightOf):void 0;if(gt)oe={...gt,x:gt.x+gt.sx-gt.bodyX-r.screenX,y:gt.y+gt.sy-r.screenY};else if(Ce.on&&r.pointerLight!==!1){if(!oe){let ke=w(e);oe={glow:{x:0,v:0},x:0,y:0,press:!1,key:!1,free:!!ke&&getComputedStyle(ke).pointerEvents==="none",sx:0,sy:0,hx:0,hy:0,bodyX:0,blob:null,onBlob:!1},De.set(e,oe)}oe.sx=r.screenX+r.bodyX,oe.sy=r.screenY,oe.hx=r.hx,oe.hy=r.hy,oe.bodyX=r.bodyX,oe.blob=de?{x:de.x,y:de.y,hx:de.hx,hy:de.hy}:null;let k=oe.press||se.id!==-1&&F(e,oe)&&P(e);k!==oe.press&&(wt=!0,k&&(oe.x=se.x-r.screenX,oe.y=se.y-r.screenY,oe.onBlob=z(oe)&&(Math.abs(se.x-oe.sx)>oe.hx||Math.abs(se.y-oe.sy)>oe.hy))),oe.press=k}let Ct=oe?et(oe,r):null;Ct?v("uLight",Ct[0]/m,Ct[1]/m,Ct[2]/m,Ct[3]):v("uLight",0,0,1,0);let it=e.button===!0&&Je.on?Ye.get(e):void 0,Ht=it?Math.min(ft,it.length/xt):0;v("uNearCount",Ht),Ht&&v("uNearFade",Math.max(.01,Je.lightFade));for(let k=0;k<Ht;k++){let ke=fn[k];for(let Le=0;Le<ke.length;Le++){let Ge=k*xt+Le*4;v(ke[Le],it[Ge],it[Ge+1],it[Ge+2],it[Ge+3])}v($n[k],it[k*xt+xt-2],it[k*xt+xt-1])}if(N&&a.sent.length===Ue.length&&Ue.every((k,ke)=>k===a.sent[ke]))return;a.sent=Ue.slice(),(n.width<b||n.height<R)&&(n.width=Math.max(n.width,b),n.height=Math.max(n.height,R)),t.viewport(0,0,b,R),t.activeTexture(t.TEXTURE0),C&&Q?C.held=h(C.back,Q.back.canvas,!0,Se):t.bindTexture(t.TEXTURE_2D,C?.back.tex??X.back),t.activeTexture(t.TEXTURE1),C&&Q?.front&&ge?h(C.front,Q.front.canvas,!1):t.bindTexture(t.TEXTURE_2D,ge&&C?.front.tex||X.front),t.activeTexture(t.TEXTURE2),We?h(We.pic,Y.canvas,!0):t.bindTexture(t.TEXTURE_2D,we&&_.get(e)?.pic.tex||X.back),Kt();let En=I&&!de?.material?Math.max(0,I.blur??0)*Math.min(1,Math.max(.05,_e.frostEdge??1))*x:0,nt=En>=ye.sigma&&4*r.hx*r.hy*x*x>=ye.area?Math.min(ye.most,Math.floor(En/ye.texel)):0,Tn=nt>=2?Math.ceil(b/nt)+1:0,kn=nt>=2?Math.ceil(R/nt)+1:0;if(nt>=2&&Qe(Tn,kn)){let k=1/(nt*K.w),ke=1/(nt*K.h);t.activeTexture(t.TEXTURE3),t.bindTexture(t.TEXTURE_2D,X.front),t.bindFramebuffer(t.FRAMEBUFFER,K.fbo),t.invalidateFramebuffer(t.FRAMEBUFFER,[t.COLOR_ATTACHMENT0]),t.viewport(0,0,Tn,kn),t.uniform4f(Pe,1,nt,k,ke),t.drawArrays(t.TRIANGLES,0,3),t.bindFramebuffer(t.FRAMEBUFFER,null),t.viewport(0,0,b,R),t.bindTexture(t.TEXTURE_2D,K.tex),t.uniform4f(Pe,2,nt,k,ke),qe=2}else qe&&(t.uniform4f(Pe,0,1,0,0),qe=0);let Be=Zn(r,x,b,R,Ht,!!tt?.halo);Be&&(t.enable(t.SCISSOR_TEST),t.scissor(Be.x,R-Be.y-Be.h,Be.w,Be.h)),t.drawArrays(t.TRIANGLES,0,3),e.ctx.clearRect(0,0,b,R),Be?(t.disable(t.SCISSOR_TEST),e.ctx.drawImage(n,Be.x,n.height-R+Be.y,Be.w,Be.h,Be.x,Be.y,Be.w,Be.h)):e.ctx.drawImage(n,0,n.height-R,b,R,0,0,b,R),e.drawn?.()},Tt=new Set,mn=e=>{let o=!1;for(let i of[...Tt])i(e)?o=!0:Tt.delete(i);return o},Nt=!1,It=0,gn=e=>{let o=It?Math.min((e-It)/1e3,.03333333333333333):.016666666666666666;It=e,Nt=mn(o),Nt?requestAnimationFrame(gn):It=0},pn=()=>{Nt||!Tt.size||(Nt=!0,requestAnimationFrame(gn))},zt=0,Ot=0,eo=e=>{if(zt=0,ht)return;let o=Ot?Math.min((e-Ot)/1e3,1/30):1/60;Ot=e;let i=dt.matches,s=ae.active&&!i?1:0,r=ae.mix;ae.mix+=(s-ae.mix)*Math.min(1,o*6),Math.abs(ae.mix-s)<.002&&(ae.mix=s);let a=ae.moved||ae.mix!==r;ae.moved=!1;let u=ae.mix!==s;Z=j||u,mn(o)&&(u=Z=!0);let x=Je.on;if(!x&&Ye.size){for(let m of Ye.keys())m.near=void 0,m.dirty=!0;Ye.clear()}let b=[],R=Pt;Pt=!1;for(let m of Ne){let I=m.step(o,i),N=Fe(m,o,i),C=I||N,Q=W(m,o,i),ge=ue(m,o,i),ne=Q||ge;(C||ne)&&(u=Z=!0);let Se=x&&m.button===!0;if(Se&&m.visible!==Qt.has(m)&&(R=!0),!m.visible)continue;let Me=m.repaint===!0;if(C||ne||m.dirty||Me||a){let pe=m.dirty;m.dirty=!1,m.repaint=!1,Se?b.push({v:m,refresh:pe,repaint:C||pe||Me}):en(m,pe,C||pe||Me)}}if(x&&(b.length||R)){let m=new Map;for(let C of b)m.set(C.v,C.v.lens(C.refresh));let{changed:I,regrouped:N}=Kn(m);for(let C of b)en(C.v,C.refresh,C.repaint||N.has(C.v),m.get(C.v));for(let C of I)C.visible&&!b.some(Q=>Q.v===C)&&en(C,!1,N.has(C),m.get(C))}if(wt&&(u=!0),wt=!1,u)for(let m of he)m.busy=!0;if(he.length=0,j=u,u)me();else{zt||(Ot=0);let m=!1;for(let[I,N]of _)N.busy&&(N.busy=!1,N.due=!0,N.at=0,I.repaint=!0,m=!0);m&&me()}},me=()=>{!zt&&!ht&&(zt=requestAnimationFrame(eo))},Ut=()=>{for(let e of Ne)e.dirty=!0;me()};window.addEventListener("pointermove",e=>{e.pointerType==="mouse"&&(ae.x=e.clientX,ae.y=e.clientY,ae.active=!0,ae.moved=!0,me())},{passive:!0}),document.documentElement.addEventListener("pointerleave",()=>{ae.active=!1,ae.moved=!0,me()}),window.addEventListener("pointerdown",e=>{if(!ie.on||e.button!==0||dt.matches||!(e.target instanceof Node)||cn.has(e))return;let o=null,i=null;for(let a of Ne){let u=w(a);if(!(a.pull!==!0||!u||!u.contains(e.target)||u.matches(':disabled, [data-disabled], [aria-disabled="true"]'))){if(fe.get(a)?.by)return;(!i||i.contains(u))&&(o=a,i=u)}}if(!o||!i)return;let s=Ie(o);if(!s.moved){let a=getComputedStyle(i).translate;s.own=!a||a==="none"?null:a.split(" ")}let r=Xe(i,s);s.by={id:e.pointerId,x:e.clientX,y:e.clientY,nowX:e.clientX,nowY:e.clientY,cx:r.x,cy:r.y,lastX:r.x,lastY:r.y,size:Math.max(i.offsetWidth,i.offsetHeight)},s.driftX=s.driftY=0,o.held=!0,me()},{passive:!0,capture:!0}),window.addEventListener("pointermove",e=>{for(let o of fe.values())o.by?.id===e.pointerId&&(o.by.nowX=e.clientX,o.by.nowY=e.clientY,me())},{passive:!0,capture:!0});let bn=e=>{for(let[o,i]of fe)i.by?.id===e.pointerId&&($e(o,i),me())};window.addEventListener("pointerup",bn,{passive:!0,capture:!0}),window.addEventListener("pointercancel",bn,{passive:!0,capture:!0});let tn=()=>{ae.moved=!0,me()};window.addEventListener("pointermove",e=>{!Ce.on||e.pointerId!==se.id||(se.x=e.clientX,se.y=e.clientY,se.over=e.target,tn())},{passive:!0,capture:!0}),window.addEventListener("pointerdown",e=>{!Ce.on||e.button!==0||cn.has(e)||(se.x=e.clientX,se.y=e.clientY,se.over=e.target,se.id=e.pointerId,tn())},{passive:!0,capture:!0});let wn=e=>{if(e.pointerId===se.id){se.id=-1;for(let o of De.values())o.press=!1;tn()}};window.addEventListener("pointerup",wn,{passive:!0,capture:!0}),window.addEventListener("pointercancel",wn,{passive:!0,capture:!0}),window.addEventListener("pointerdown",e=>{if(e.button!==0||cn.has(e)||!(e.target instanceof Node))return;let o=e.target instanceof Element?e.target.closest(le):null,i=o&&!o.matches('[data-disabled], [aria-disabled="true"]')?o:null,s=null,r=null;for(let u of Ne){let x=w(u);!x||x.matches(':disabled, [data-disabled], [aria-disabled="true"]')||(u.button===!0?!(u.pressArea??x).contains(e.target):!i||u.choices===!1||!u.visible||!x.contains(i))||(!r||r.contains(x))&&(s=u,r=x)}let a=s&&J(s,e.clientX,e.clientY,s.button===!0?void 0:i??void 0);a&&(a.by=e.pointerId)},{passive:!0,capture:!0});let xn=e=>{for(let o of V.values())o.by===e.pointerId&&(o.by=-1,me())};window.addEventListener("pointerup",xn,{passive:!0,capture:!0}),window.addEventListener("pointercancel",xn,{passive:!0,capture:!0});let vn=e=>{if(e.key!==" "&&e.key!=="Enter")return;let o=e.type==="keydown";if(o&&e.repeat)return;if(!o){for(let x of V.values())x.key=!1;return me()}let i=document.activeElement;if(!i)return;let s=i.closest(le),r=s&&!s.matches('[data-disabled], [aria-disabled="true"]')?s:null,a=null,u=null;for(let x of Ne){let b=w(x);if(!(!b||b.matches(':disabled, [data-disabled], [aria-disabled="true"]')))if(x.button===!0){if(!i.contains(x.canvas))continue;let R=J(x);R&&(R.key=!0)}else r&&x.choices!==!1&&x.visible&&b.contains(r)&&(!u||u.contains(b))&&(a=x,u=b)}if(a&&r){let x=r.getBoundingClientRect(),b=J(a,x.left+x.width/2,x.top+x.height/2,r);b&&(b.key=!0)}me()};window.addEventListener("keydown",vn,!0),window.addEventListener("keyup",vn,!0),window.addEventListener("focusout",()=>{for(let e of V.values())e.key=!1;me()},!0);let yn=e=>{if(e.key!==" "&&e.key!=="Enter")return;let o=e.type==="keydown";if(o&&(!Ce.on||e.repeat))return;let i=document.activeElement;for(let[s,r]of De){let a=o&&!r.free&&!!i&&i.contains(s.canvas);a&&!r.key&&!r.press&&(r.x=r.bodyX,r.y=0),r.key=a}me()};return window.addEventListener("keydown",yn,!0),window.addEventListener("keyup",yn,!0),window.addEventListener("focusout",()=>{for(let e of De.values())e.key=!1;me()},!0),new MutationObserver(Ut).observe(document.documentElement,{attributes:!0,attributeFilter:["class","data-theme","style"]}),new MutationObserver(Ut).observe(document.body,{attributes:!0,attributeFilter:["data-theme"],subtree:!0}),window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change",Ut),window.addEventListener("resize",Ut,{passive:!0}),n.addEventListener("webglcontextlost",()=>{ht=!0;for(let e of Ne)e.lost(),e.ctx.clearRect(0,0,e.canvas.width,e.canvas.height);for(let[e,o]of fe){let i=w(e);e.held=!1,i&&o.moved&&(i.style.translate=""),i&&o.scaled&&(i.style.scale="")}fe.clear(),pn(),qt=void 0}),{add:e=>{Ne.add(e),Pt=!0,me()},remove:e=>{Ne.delete(e),De.delete(e),V.delete(e),e.button===!0&&(Pt=!0,me()),Ye.delete(e),Qt.delete(e),e.near=void 0;let o=fe.get(e);if(o){fe.delete(e),e.held=!1;let r=w(e);r&&o.moved&&(r.style.translate=""),r&&o.scaled&&(r.style.scale="")}let i=_.get(e);i&&(_.delete(e),clearTimeout(i.timer),t.deleteTexture(i.pic.tex));let s=E.get(e);s&&(E.delete(e),t.deleteTexture(s.back.tex),t.deleteTexture(s.front.tex))},wake:me,light:(e,o)=>{e.button===!0||o?.press?J(e,void 0,void 0,void 0,o?.on,o?.press===!0&&e.button!==!0,o?.brief):J(e,void 0,void 0,o?.on??w(e)??void 0,void 0,!1,o?.brief)},lit:e=>(V.get(e)?.glow.x??0)>.004||(De.get(e)?.glow.x??0)>.004,drive:e=>(Tt.add(e),ht?pn():me(),()=>{Tt.delete(e)}),resolveColor:Gt}}var qt;function Xn(){return typeof window>"u"?null:(qt===void 0&&(qt=Mo()),qt)}var hn=80,jt=hn*1.35/120,So=.12,Eo=.35,To=100,ko=80;function Wn(n,t,c){let f=getComputedStyle(n).borderTopLeftRadius;return f.endsWith("%")?Math.min(t,c)*parseFloat(f)/100:parseFloat(f)||0}var Hn=new WeakMap;function _n(n,t,c,f,d,p,M,S){let L=Hn.get(t);L||Hn.set(t,L=new Map);let g=L.get(c);if(!g){let l=t.cloneNode(!0);l.removeAttribute("class"),l.setAttribute("xmlns","http://www.w3.org/2000/svg"),l.setAttribute("width",String(p)),l.setAttribute("height",String(M)),l.style.color=c,g=new Image,g.onload=S,g.src=`data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(l))}`,L.set(c,g)}g.complete&&g.naturalWidth&&n.drawImage(g,f,d,p,M)}var Vn=n=>!!n&&n!=="transparent"&&!/rgba\(.*,\s*0\)$/.test(n)&&!/\/\s*0\)$/.test(n);function Lo(n,t,c,f,d,p){let M=c.getBoundingClientRect(),S;try{S=Intl.getCanonicalLocales(document.documentElement.lang)[0]}catch{}let L=g=>{if(g instanceof HTMLCanvasElement||g.hasAttribute("data-glass-highlight"))return;let l=getComputedStyle(g);if(l.display==="none"||l.visibility==="hidden")return;let h=g.getBoundingClientRect(),T=h.left-M.left,B=h.top-M.top;if(g instanceof SVGSVGElement){if(h.width<1||h.height<1)return;_n(n,g,d(l.color),T,B,h.width,h.height,p),_n(t,g,f,T,B,h.width,h.height,p);return}if(l.display!=="contents"&&h.width>1&&h.height>1){let G=Math.min(parseFloat(l.borderTopLeftRadius)||0,h.width/2,h.height/2);Vn(l.backgroundColor)&&(n.beginPath(),n.roundRect(T,B,h.width,h.height,G),n.fillStyle=l.backgroundColor,n.fill());let D=parseFloat(l.borderTopWidth)||0;D>0&&l.borderTopStyle!=="none"&&Vn(l.borderTopColor)&&(n.beginPath(),n.roundRect(T+D/2,B+D/2,h.width-D,h.height-D,Math.max(0,G-D/2)),n.lineWidth=D,n.strokeStyle=l.borderTopColor,n.stroke())}for(let G of g.childNodes)if(G instanceof Element)L(G);else if(G.nodeType===Node.TEXT_NODE&&G.textContent?.trim()){let D=document.createRange();D.selectNodeContents(G);let H=D.getBoundingClientRect();if(H.width<1)continue;let U=G.textContent.trim(),y=l.textTransform==="uppercase"?U.toLocaleUpperCase(S):l.textTransform==="lowercase"?U.toLocaleLowerCase(S):U;for(let[A,ee]of[[n,d(l.color)],[t,f]]){A.font=`${l.fontStyle} ${l.fontWeight} ${l.fontSize} ${l.fontFamily}`,A.letterSpacing=l.letterSpacing==="normal"?"0px":l.letterSpacing,A.textAlign="left",A.textBaseline="alphabetic";let E=A.measureText(y);A.fillStyle=ee,A.fillText(y,H.left-M.left,H.top-M.top+(H.height-E.fontBoundingBoxAscent-E.fontBoundingBoxDescent)/2+E.fontBoundingBoxAscent)}}};L(c)}function Ro(n,t={}){let c=window.matchMedia("(prefers-reduced-motion: reduce)"),f=()=>c.matches||(t.isReducedMotion?t.isReducedMotion():!1),d=document.createElement("canvas");d.setAttribute("aria-hidden","true"),d.className="glass-lens-canvas",d.style.cssText="position:absolute;z-index:30;max-width:none;pointer-events:none;width:0;height:0;",n.prepend(d);let p=d.getContext("2d"),M=p?Xn():null,S=w=>{n.style.setProperty("--lens-x",`${w.toFixed(1)}px`)},L=()=>[...n.querySelectorAll('[role="radio"], [role="tab"]')].map(w=>{let z=n.getBoundingClientRect(),F=w.getBoundingClientRect();return{el:w,x:F.left-z.left+F.width/2,y:F.top-z.top+F.height/2,w:F.width,h:F.height}}),g=(w,z)=>{let F=null,P=1/0;for(let W of L()){let le=Math.abs(W.x-w)+Math.abs(W.y-z)*4;le<P&&(P=le,F=W)}return F};if(!p||!M){d.remove();let w=-1,z=0,F=!1,P=null,W=()=>{let ue=n.querySelector("[data-glass-highlight]")?.parentElement;if(!ue)return;let ce=n.getBoundingClientRect(),fe=ue.getBoundingClientRect();fe.width>=2&&S(fe.left-ce.left)},le=J=>{if(J.pointerId!==w)return;let ue=n.getBoundingClientRect(),ce=J.clientX-ue.left;if(!F&&Math.abs(ce-z)<4)return;F=!0;let fe=L(),Ie=g(ce,ue.height/2);if(Ie&&fe.length){let Xe=fe.map(Fe=>Fe.x),$e=O(ce,Math.min(...Xe),Math.max(...Xe));S($e-Ie.w/2),Ie.el!==P&&(P=Ie.el,t.onHoverChange?.(Ie.el))}},V=J=>{if(J.pointerId===w){if(w=-1,removeEventListener("pointermove",le),removeEventListener("pointerup",V),removeEventListener("pointercancel",V),F&&J.type==="pointerup"){let ue=n.getBoundingClientRect(),ce=g(J.clientX-ue.left,ue.height/2);ce&&!ce.el.querySelector("[data-glass-highlight]")&&ce.el.click()}P=null,W()}},Te=J=>{J.button!==0||w!==-1||!(J.target instanceof Element&&J.target.closest('[role="radio"], [role="tab"]'))||(w=J.pointerId,F=!1,z=J.clientX-n.getBoundingClientRect().left,addEventListener("pointermove",le),addEventListener("pointerup",V),addEventListener("pointercancel",V))};return n.addEventListener("pointerdown",Te),W(),{sync:W,refreshTheme:W,destroy:()=>{n.removeEventListener("pointerdown",Te),removeEventListener("pointermove",le),removeEventListener("pointerup",V),removeEventListener("pointercancel",V)},hasWebGL:!1}}let l=null,h=!1,T=!1,B=-1,G=!1,D=null,H=null,U=!1,y=!1,A=0,ee=0,E=null,Y=[0,0,0],he=[1,1,1],_="white",te=[1,1,1],Ee=null,ve=w=>{let[z,F,P]=w.map(W=>W<=.04045?W/12.92:((W+.055)/1.055)**2.4);return .2126*z+.7152*F+.0722*P},Z=w=>{let z=M.resolveColor(w),F=ve([0,1,2].map(W=>Ae(te[W],z[W],z[3]))),P=ve(te);return(Math.max(F,P)+.05)/(Math.min(F,P)+.05)},j=w=>Z(_)>=Z(w)?_:w,X={x:0,v:0},re={x:0,v:0},ye={x:0,v:0},Pe={x:0,v:0},qe={x:0,v:0},K={x:0,v:0},Qe={x:1,v:0},ut=w=>{X.x=w.x,re.x=w.y,ye.x=w.w,Pe.x=w.h,qe.x=w.r??Math.min(w.w,w.h)/2,X.v=re.v=ye.v=Pe.v=qe.v=0,S(w.x-w.w/2)},rt=()=>{h=!1,K.x=K.v=0,U=y=!1,Qe.x=1,Qe.v=0,E?.cancel(),E=null,l&&ut(l),delete n.dataset.glassMoving,delete n.dataset.glassTraveling,be.dirty=!0,setTimeout(()=>{let w=n.querySelector("[data-glass-highlight]")?.parentElement;!h&&w&&(_=getComputedStyle(w).color)},400)},Ue=!1,Ze=()=>{h||!l||(ut(l),h=!0)},be={canvas:d,ctx:p,dirty:!1,visible:!1,step:(w,z)=>{if(!h||!l)return!1;if(z||f())return rt(),!1;let F=l;if(D!==null){let $e=L(),Fe=g(D,H??re.x);if(Fe&&$e.length){let je=$e.map(et=>et.x);F={x:O(D,Math.min(...je),Math.max(...je)),y:Fe.y,w:Fe.w,h:Fe.h,r:l.r},Fe.el!==Ee&&(Ee=Fe.el,t.onHoverChange?.(Fe.el))}}else U&&(F={x:X.x,y:re.x,w:ye.x,h:Pe.x,r:l.r});let P=D!==null?Ft.drag:Ft.slide,W=Oe(X,F.x,P,w),le=Oe(re,F.y,P,w),V=Oe(ye,F.w,P,w),Te=Oe(Pe,F.h,P,w),J=F.r!==null&&Oe(qe,F.r,P,w);S(X.x-ye.x/2);let ue=D===null&&Math.hypot(X.x-F.x,re.x-F.y)>l.w*.06;Ue&&!ue&&!T&&!U&&!y&&M.light(be,{brief:!0}),Ue=ue;let ce=T||ue||U;!ce||y?delete n.dataset.glassTraveling:"glassMoving"in n.dataset&&(n.dataset.glassTraveling="");let fe=Oe(K,ce?1:0,Ft.press,w),Ie=Oe(Qe,y?0:1,Ft.press,w);if(y&&Qe.x<.02)return rt(),!1;let Xe=W||le||V||Te||fe||J||Ie;return!Xe&&!T&&!U&&!M.lit(be)&&rt(),Xe},lens:()=>{if(!h||!l)return null;let w=O(Qe.x,0,1.15);if(w<.02)return null;let z=O(K.x,-.12,1.15),F=O(K.x),P=1-F,W=16,le=Math.max(l.h,Pe.x),V=Math.round(le*.3+6),Te=Math.round(le*1.1+8),J=n.getBoundingClientRect(),ue=Pe.x/hn*w,ce=1+Eo*z,fe=ye.x/2*(1+So*z)*w,Ie=Pe.x/2*ce*w,Xe=Ae(hn*.42,62*jt,F),$e=l.r===null,Fe=$e?999:Math.min(qe.x*ce*w,fe,Ie);return{left:-W,top:-V,width:n.offsetWidth+2*W,height:n.offsetHeight+V+Te,unit:ue,cx:W+X.x,cy:V+re.x,hx:fe,hy:Ie,radius:Fe,bodyX:0,bevel:$e?Xe:Math.min(Xe,Fe/ue*1.2),band:$e?void 0:Xe*.35,shadow:.12*Ae(.55,1,F),shadowSoftness:34*jt*Ae(.6,1,F),shadowOffset:22*jt*Ae(.5,1,F),strength:F,color:Y,surface:he,edgeClear:0,refraction:{paint:(je,et)=>{je.translate(W,V),et.translate(W,V),Lo(je,et,n,_,j,()=>{be.dirty=!0,M.wake()})},refract:Ae(6,37,F)*jt*Ae(.06,1,F),magnify:.12*F,dispersion:.12*F,blurCenter:Ae(.35,4,P),blurEdge:Ae(2.2,4,P),frost:P},cursorLight:!0,pointerLight:!0,reflection:{height:le,paint:(je,et)=>{Nn(je,document.body,{left:J.left-W,top:J.top-V,width:n.offsetWidth+2*W,height:n.offsetHeight+V+Te},et,{skip:ft=>ft===d||ft.hasAttribute("data-glass-skip"),onStale:()=>{be.dirty=!0,M.wake()}})}},screenX:J.left+X.x,screenY:J.top+re.x}},drawn:()=>{!h||"glassMoving"in n.dataset||(n.dataset.glassMoving="",n.dataset.glassTraveling="")},lost:()=>{clearTimeout(A),clearTimeout(ee),T=!1,B=-1,D=H=null,rt()}},v=()=>{let w=n.querySelector("[data-glass-highlight]"),z=w?.parentElement;if(!w||!z)return null;let F=n.getBoundingClientRect(),P=z.getBoundingClientRect();if(P.width<2||P.height<2)return null;let W=M.resolveColor(getComputedStyle(w).backgroundColor);Y=[W[0],W[1],W[2]];let le=M.resolveColor(Un(n.parentElement));he=[le[0],le[1],le[2]];let V=M.resolveColor(getComputedStyle(n).backgroundColor);te=[Ae(le[0],V[0],V[3]),Ae(le[1],V[1],V[3]),Ae(le[2],V[2],V[3])];let Te=getComputedStyle(z);h||(_=Te.color);let J=Wn(w,P.width,P.height);(Te.overflowX!=="visible"||Te.overflowY!=="visible")&&(J=Math.max(J,Wn(z,P.width,P.height)));let ue=P.width,ce=P.height;return{x:P.left-F.left+ue/2,y:P.top-F.top+ce/2,w:ue,h:ce,r:J>=Math.min(ue,ce)/2-.5?null:J}},ct=(w=!0)=>{let z=_,F=l,P=v();if(!!P&&!!F&&Math.abs(P.x-F.x)<.5&&Math.abs(P.y-F.y)<.5&&Math.abs(P.w-F.w)<.5&&Math.abs(P.h-F.h)<.5&&P.r===F.r){P&&!h&&S(P.x-P.w/2);return}if(U&&(U=y=!1,clearTimeout(ee),E?.cancel(),E=null),!w||G||!P||!F||!be.visible||f()){l=P,h&&!T?rt():P&&S(P.x-P.w/2);return}_=z,Ze(),l=P,be.dirty=!0,M.wake()},Kt=()=>{let w=v();w&&(l=w),be.dirty=!0,h&&M.wake()};ct(!1);let pt=0,Ne=0,dt=!1,ht=w=>w.clientX-n.getBoundingClientRect().left,bt=()=>{if(A=0,!T||h||!l||!be.visible)return;let w=D??pt,z=g(w,Ne);if(!z)return;let F=L().map(W=>W.x);ut({x:O(w,Math.min(...F),Math.max(...F)),y:z.y,w:z.w,h:z.h,r:l.r}),Qe.x=Qe.v=0,K.x=1,K.v=0,U=h=!0,D=w,H=Ne;let P=n.querySelector("[data-glass-highlight]");E=P?.animate([{opacity:getComputedStyle(P).opacity},{opacity:0}],{duration:140,easing:"ease-out",fill:"both"})??null,M.wake()},at=()=>{ee=0,!(!U||T)&&(y=!0,E?.reverse(),M.wake())},St=w=>{if(w.pointerId!==B)return;let z=ht(w);!dt&&Math.abs(z-pt)<4||(dt=!0,D=z,A&&(clearTimeout(A),bt()),M.wake())},Ve=w=>{if(w.pointerId===B){if(B=-1,Ee=null,removeEventListener("pointermove",St),removeEventListener("pointerup",Ve),removeEventListener("pointercancel",Ve),clearTimeout(A),A=0,T=!1,dt&&D!==null&&w.type==="pointerup"){let z=g(D,H??re.x);z&&!z.el.querySelector("[data-glass-highlight]")?(z.el.dispatchEvent(new MouseEvent("mousedown",{bubbles:!0,cancelable:!0,button:0})),z.el.click()):U=!1}U&&(w.type==="pointercancel"?at():ee=window.setTimeout(at,ko)),D=H=null,M.wake()}},Gt=w=>{if(G=!1,w.button!==0||B!==-1||f()||!l||!be.visible)return;let z=w.target instanceof Element?w.target.closest('[role="radio"], [role="tab"]'):null;if(!z)return;clearTimeout(A),clearTimeout(ee),y&&rt(),T=!0,B=w.pointerId,dt=!1,Ee=z,pt=ht(w),Ne=w.clientY-n.getBoundingClientRect().top,!h&&!z.querySelector("[data-glass-highlight]")&&!z.matches(':disabled, [aria-disabled="true"], [data-disabled]')?A=window.setTimeout(bt,To):Ze(),addEventListener("pointermove",St),addEventListener("pointerup",Ve),addEventListener("pointercancel",Ve),M.wake()},ae=()=>{G=!0};n.addEventListener("pointerdown",Gt),n.addEventListener("keydown",ae,{capture:!0});let se=n.style.touchAction;n.style.touchAction="pan-y";let De=new IntersectionObserver(([w])=>{be.visible=w.isIntersecting,be.visible&&!l&&ct(!1)});De.observe(n);let wt=new ResizeObserver(()=>{h||ct(!1)});return wt.observe(n),M.add(be),{sync:ct,refreshTheme:Kt,hasWebGL:!0,destroy:()=>{M.remove(be),p.clearRect(0,0,d.width,d.height),d.remove(),De.disconnect(),wt.disconnect(),n.removeEventListener("pointerdown",Gt),n.removeEventListener("keydown",ae,{capture:!0}),removeEventListener("pointermove",St),removeEventListener("pointerup",Ve),removeEventListener("pointercancel",Ve),clearTimeout(A),clearTimeout(ee),E?.cancel(),n.style.touchAction=se,delete n.dataset.glassMoving,delete n.dataset.glassTraveling}}}window.LiquidGlassLens={mount:Ro};})();
