(()=>{var xn=e=>!!e&&e!=="transparent"&&!/rgba\(.*,\s*0\)$/.test(e)&&!/\/\s*0\)$/.test(e);function tn(e,t){let a=[],m=0,f=0;for(let h=0;h<e.length;h++){let p=e[h];p==="("?m++:p===")"?m--:p===t&&m===0&&(a.push(e.slice(f,h)),f=h+1)}return a.push(e.slice(f)),a.map(h=>h.trim()).filter(Boolean)}var wn=(e,t)=>e.endsWith("%")?t*parseFloat(e)/100:parseFloat(e)||0;function hn(e,t){if(!e)return t/2;let a=/^calc\(([-\d.]+)% ([+-]) ([\d.]+)px\)$/.exec(e);return a?t*Number(a[1])/100+(a[2]==="-"?-1:1)*Number(a[3]):/^-?[\d.]/.test(e)?wn(e,t):e==="left"||e==="top"?0:e==="right"||e==="bottom"?t:t/2}function Kn(e,t,a){let[m,f,h,p]=tn(e," ");return p?[m==="right"?t-hn(f,t):hn(f,t),h==="bottom"?a-hn(p,a):hn(p,a)]:((m==="top"||m==="bottom"||f==="left"||f==="right")&&([m,f]=[f,m]),[hn(m,t),hn(f,a)])}var wo=new WeakMap;function fn(e,t=""){let a=wo.get(e);if(a&&a.key===t)return a.ok;let m=!1;try{let f=document.createElement("canvas");f.width=f.height=1;let h=f.getContext("2d",{willReadFrequently:!0});h&&(h.drawImage(e,0,0,1,1),h.getImageData(0,0,1,1),m=!0)}catch{}return wo.set(e,{key:t,ok:m}),m}var qn=new WeakMap;function jn(e,t){if(e.complete)return e.naturalWidth>0;if(!t)return!1;let a=qn.get(e);if(!a){let m=a=new Set;qn.set(e,m),e.addEventListener("load",()=>{qn.delete(e),m.forEach(f=>f())},{once:!0})}return a.add(t),!1}var xa=e=>{try{let t=new URL(e,location.href);return t.protocol==="data:"||t.protocol==="blob:"||t.origin===location.origin}catch{return!1}},Bn=new Map;function Ro(e){let t=Bn.get(e);return t||(Bn.size>200&&Bn.clear(),t=new Image,xa(e)||(t.crossOrigin="anonymous"),t.decoding="async",t.src=e,Bn.set(e,t)),t}function vo(e,t,a,m,f,h,p){let M=p.objectFit,R=f.w,c=f.h;if(M!=="fill"){let A=Math.min(f.w/a,f.h/m),B=M==="cover"?Math.max(f.w/a,f.h/m):M==="none"?1:M==="scale-down"?Math.min(1,A):A;R=a*B,c=m*B}let[i,v]=Kn(p.objectPosition,f.w-R,f.h-c),E=h>0||R>f.w+.5||c>f.h+.5;E&&(e.save(),e.beginPath(),e.roundRect(f.x,f.y,f.w,f.h,h),e.clip()),e.drawImage(t,f.x+i,f.y+v,R,c),E&&e.restore()}var yo=new WeakMap,Mo=!1;function wa(e,t,a,m,f,h){if(Mo)return;let p=`${a}|${h}|${Math.round(m.w)}x${Math.round(m.h)}`,M=yo.get(t);if(!M||M.key!==p){let R=t.cloneNode(!0),c=[t,...t.querySelectorAll("*")],i=[R,...R.querySelectorAll("*")];c.forEach((E,A)=>{let B=getComputedStyle(E),C=i[A];C.removeAttribute("class"),C.style.fill=B.fill,C.style.stroke=B.stroke,C.style.animation="none"}),R.setAttribute("xmlns","http://www.w3.org/2000/svg"),R.setAttribute("width",String(m.w)),R.setAttribute("height",String(m.h)),R.style.color=a;let v=new Image;v.src=`data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(R))}`,M={key:p,image:v},yo.set(t,M)}jn(M.image,f)&&(fn(M.image)?e.drawImage(M.image,m.x,m.y,m.w,m.h):Mo=!0)}function Eo(e,t){let a=[];for(let m of e){let f=tn(m," "),h=[];for(;f.length&&/^-?[\d.]+(%|px)$/.test(f[f.length-1]);)h.unshift(f.pop());if(!f.length)continue;let p=f.join(" ").replace(/currentcolor/gi,t);h.length||a.push({color:p,at:null,px:!1});for(let M of h)a.push({color:p,at:parseFloat(M),px:M.endsWith("px")})}return a.length>1?a:null}function va(e,t){let a=/^url\((['"]?)(.*)\1\)$/.exec(e);if(a)return{kind:"url",src:a[2]};let m=/^(repeating-)?(linear|radial)-gradient\(([\s\S]*)\)$/.exec(e);if(!m)return null;let f=!!m[1],h=tn(m[3],","),p=h[0]??"",M=p.replace(/\bin\s+[\w-]+(\s+\w+\s+hue)?/i,"").trim(),R=M===""&&p!=="";if(m[2]==="linear"){let B=Math.PI,C="",z=R;if(/^to\s/.test(M)){let y=/top/.test(M)?"t":/bottom/.test(M)?"b":"",U=/left/.test(M)?"l":/right/.test(M)?"r":"";y&&U?C=y+U:B={t:0,r:Math.PI/2,b:Math.PI,l:Math.PI*1.5}[y||U]??Math.PI,z=!0}else if(/^-?[\d.]+(deg|grad|rad|turn)$/.test(M)){let y=parseFloat(M);B=M.endsWith("turn")?y*Math.PI*2:M.endsWith("grad")?y*Math.PI/200:M.endsWith("rad")?y:y*Math.PI/180,z=!0}let H=Eo(z?h.slice(1):h,t);return H&&{kind:"linear",repeating:f,stops:H,angle:B,corner:C}}let c=R||/^(circle|ellipse|closest-|farthest-|at\s|-?[\d.]+(px|%))/.test(M),[i="",v="center"]=c?M.split(/\s*\bat\s+/):[],E=i.match(/-?[\d.]+(px|%)/g)??[],A=Eo(c?h.slice(1):h,t);return A&&{kind:"radial",repeating:f,stops:A,circle:/circle/.test(i)||E.length===1,extent:/(closest|farthest)-(side|corner)/.exec(i)?.[0]??"farthest-corner",size:E,at:v}}var An=new Map;function ya(e){let t=e.backgroundImage,a=/currentcolor/i.test(t)?`${t}|${e.color}`:t,m=An.get(a);return m||(An.size>300&&An.clear(),m=tn(t,",").map(f=>va(f,e.color)),An.set(a,m)),m}function So(e){let t=/^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)/.exec(e);if(t)return`rgba(${t[1]}, ${t[2]}, ${t[3]}, 0)`;let a=/^([a-z-]+\([^/)]+?)\s*(\/[^)]*)?\)$/.exec(e);return a?`${a[1]} / 0)`:e}function To(e,t,a,m=1){let f=e.map(i=>i.at===null?null:i.px?i.at/Math.max(t,1e-6):i.at/100);f[0]===null&&(f[0]=0),f[f.length-1]===null&&(f[f.length-1]=1);for(let i=1;i<f.length;i++){if(f[i]===null){let v=i;for(;f[v]===null;)v++;let E=f[i-1],A=Math.max(f[v],E);for(let B=i;B<v;B++)f[B]=E+(A-E)*(B-i+1)/(v-i+1)}f[i]=Math.max(f[i],f[i-1])}let h=[];e.forEach((i,v)=>{let E=f[v],A=e[v-1],B=e[v+1],C=!xn(i.color),z=C&&!!A&&xn(A.color),H=C&&!!B&&xn(B.color);z&&h.push([E,So(A.color)]),H&&h.push([E,So(B.color)]),!z&&!H&&h.push([E,i.color])});let p=h[0][0],M=h[h.length-1][0],R=M-p;if(a&&R>1e-4){let i=Math.floor(-p/R),v=Math.ceil((m-p)/R)-i;if(v>200)return null;let E=h;h=[];for(let A=i;A<i+v;A++)for(let[B,C]of E)h.push([B+A*R,C]);p+=i*R,M=p+v*R}let c=Math.max(M-p,.02/Math.max(t,1e-6));return{from:p,to:p+c,stops:h.map(([i,v])=>[Math.min(1,Math.max(0,(i-p)/c)),v])}}function Ma(e,t,a,m){if(t.kind==="linear"){let B=t.angle;if(t.corner){let ge=Math.atan2(m,a);B={tr:ge,br:Math.PI-ge,bl:Math.PI+ge,tl:-ge}[t.corner]??ge}let C=Math.sin(B),z=Math.cos(B),H=Math.abs(a*C)+Math.abs(m*z),y=To(t.stops,H,t.repeating);if(!y)return;let U=ge=>a/2+C*H*(ge-.5),ie=ge=>m/2-z*H*(ge-.5),G=e.createLinearGradient(U(y.from),ie(y.from),U(y.to),ie(y.to));for(let[ge,Le]of y.stops)G.addColorStop(ge,Le);e.fillStyle=G,e.fillRect(0,0,a,m);return}let[f,h]=Kn(t.at,a,m),p=[Math.abs(f),Math.abs(a-f)],M=[Math.abs(h),Math.abs(m-h)],R=t.extent.startsWith("closest")?Math.min:Math.max,c=R(...p),i=R(...M);if(t.size.length?(c=wn(t.size[0],a),i=t.size[1]?wn(t.size[1],m):c):t.circle?c=i=t.extent.endsWith("corner")?Math.hypot(c,i):R(c,i):t.extent.endsWith("corner")&&(c*=Math.SQRT2,i*=Math.SQRT2),c<.01||i<.01)return;let v=To(t.stops,c,t.repeating,Math.hypot(Math.max(...p)/c,Math.max(...M)/i));if(!v)return;let E=Math.max(0,c*v.from),A=e.createRadialGradient(0,0,E,0,0,Math.max(c*v.to,E+.001));for(let[B,C]of v.stops)A.addColorStop(B,C);e.save(),e.translate(f,h),e.scale(1,i/c),e.fillStyle=A,e.fillRect(-f,-h*c/i,a,m*c/i),e.restore()}function Ea(e,t,a,m,f){let h=ya(t),p=tn(t.backgroundSize,","),M=tn(t.backgroundPosition,","),R=tn(t.backgroundRepeat,",");for(let c=h.length-1;c>=0;c--){let i=h[c];if(!i)continue;let v=null,E=a.w,A=a.h;if(i.kind==="url"){if(v=Ro(i.src),!jn(v,f)||!fn(v))continue;E=v.naturalWidth,A=v.naturalHeight}let B=p[c%p.length]??"auto";if(B==="cover"||B==="contain"){let S=(B==="cover"?Math.max:Math.min)(a.w/E,a.h/A);E*=S,A*=S}else{let[S="auto",N="auto"]=tn(B," "),P=E/A;S!=="auto"&&(E=wn(S,a.w)),N!=="auto"&&(A=wn(N,a.h)),v&&S!=="auto"&&N==="auto"&&(A=E/P),v&&S==="auto"&&N!=="auto"&&(E=A*P)}if(!(E>=.5&&A>=.5))continue;let[C,z]=Kn(M[c%M.length]??"0% 0%",a.w-E,a.h-A),H=R[c%R.length]??"repeat",[y,U=y]=H.split(" "),ie=H!=="repeat-y"&&y!=="no-repeat",G=H!=="repeat-x"&&U!=="no-repeat",ge=a.x+C,Le=a.y+z,xe=ie?Math.floor((m.x-ge)/E):0,Me=ie?Math.floor((m.x+m.w-ge-.01)/E):0,W=G?Math.floor((m.y-Le)/A):0,l=G?Math.floor((m.y+m.h-Le-.01)/A):0;if(!((Me-xe+1)*(l-W+1)>400))try{for(let S=W;S<=l;S++)for(let N=xe;N<=Me;N++)e.save(),e.translate(ge+N*E,Le+S*A),v?e.drawImage(v,0,0,E,A):Ma(e,i,E,A),e.restore()}catch{e.restore()}}}function Sa(e,t,a,m,f,h,p,M){let R=t.textContent??"",c=R.replace(/\s+/g," ").trim();if(!c)return;M.selectNodeContents(t);let i=[...M.getClientRects()].filter(U=>U.width>.5);if(!i.some(p))return;let v=a.textTransform;v==="uppercase"?c=c.toLocaleUpperCase(h):v==="lowercase"?c=c.toLocaleLowerCase(h):v==="capitalize"&&(c=c.replace(/(^|\s)(\S)/g,(U,ie,G)=>ie+G.toUpperCase()));let E=a.direction==="rtl";e.font=`${a.fontStyle} ${a.fontWeight} ${a.fontSize} ${a.fontFamily}`,"letterSpacing"in e&&(e.letterSpacing=a.letterSpacing==="normal"?"0px":a.letterSpacing),e.direction=E?"rtl":"ltr",e.textAlign="left",e.fillStyle=a.color,e.textBaseline="alphabetic";let A=e.measureText("Hg\u0130\u015F"),B=A.fontBoundingBoxAscent,C=A.fontBoundingBoxDescent,z=e.measureText(" ").width,H=c.split(" "),y=0;i.forEach((U,ie)=>{let G="";if(ie===i.length-1)G=H.slice(y).join(" ");else for(;y<H.length;){let xe=G?`${G} ${H[y]}`:H[y];if(G&&e.measureText(xe).width>U.width+1)break;G=xe,y++}if(!G||!p(U))return;let ge=ie===0&&!E&&/^\s/.test(R)&&U.width-e.measureText(G).width>z*.5?z:0,Le=U.top-f+(U.height-(B+C))/2+B;e.fillText(G,U.left-m+ge,Le)})}var Wt;function Ta(e,t,a,m){let f=e.getTransform(),h=f.a,p=f.d,M=Math.max(0,Math.floor(t.x*h+f.e)),R=Math.max(0,Math.floor(t.y*p+f.f)),c=Math.min(e.canvas.width,Math.ceil((t.x+t.w)*h+f.e))-M,i=Math.min(e.canvas.height,Math.ceil((t.y+t.h)*p+f.f))-R;if(c<1||i<1)return;let v=Math.ceil(m*h*3);Wt??(Wt=document.createElement("canvas")),Wt.width=c+2*v,Wt.height=i+2*v;let E=Wt.getContext("2d");E&&(E.imageSmoothingEnabled=!1,E.drawImage(e.canvas,M,R,c,i,v,v,c,i),E.drawImage(Wt,v,v,1,i,0,v,v,i),E.drawImage(Wt,v+c-1,v,1,i,v+c,v,v,i),E.drawImage(Wt,0,v,c+2*v,1,0,0,c+2*v,v),E.drawImage(Wt,0,v+i-1,c+2*v,1,0,v+i,c+2*v,v),e.save(),e.beginPath(),e.roundRect(t.x,t.y,t.w,t.h,a),e.clip(),e.setTransform(1,0,0,1,0,0),e.globalAlpha=1,e.clearRect(M,R,c,i),e.filter=`blur(${m*h}px)`,e.drawImage(Wt,M-v,R-v),e.restore())}function La(e,t){let a=e.position!=="static",m=(a||t)&&e.zIndex!=="auto"&&parseInt(e.zIndex,10)||0;return m?[m<0?0:3,m]:[a||e.opacity!=="1"||e.transform!=="none"||e.filter!=="none"||e.isolation==="isolate"||(e.backdropFilter||"none")!=="none"?2:1,0]}function Ra(e,t){if(!e||e==="none")return null;let a=/^path\((?:[a-z-]+\s*,\s*)?["'](.*)["']\)$/s.exec(e);if(a){let C=new Path2D;return C.addPath(new Path2D(a[1]),new DOMMatrix().translate(t.x,t.y)),C}let m=/^inset\((.*)\)$/s.exec(e);if(!m)return null;let[f,h=""]=m[1].split(/\s+round\s+/),p=(C,z)=>C.endsWith("%")?parseFloat(C)/100*z:parseFloat(C)||0,M=f.trim().split(/\s+/),R=p(M[0],t.h),c=p(M[1]??M[0],t.w),i=p(M[2]??M[0],t.h),v=p(M[3]??M[1]??M[0],t.w),E=Math.max(0,t.w-v-c),A=Math.max(0,t.h-R-i),B=new Path2D;return B.roundRect(t.x+v,t.y+R,E,A,Math.min(h?p(h.trim().split(/\s+/)[0],Math.min(E,A)):0,E/2,A/2)),B}var Lo=e=>e.width<=0||e.height<=0||e.width<=1&&e.height<=1,Yn;function ka(e){if(Yn?.of===e)return Yn.is;let t;try{t=Intl.getCanonicalLocales(e)[0]}catch{}return Yn={of:e,is:t},t}function Jn(e,t,a){let{origin:m,region:f,pinnedIn:h,skip:p,onStale:M,cacheKey:R=document.documentElement.className,found:c}=a,i=m.left,v=m.top,E=[],A=y=>!f||y.right>f.left&&y.left<f.right&&y.bottom>f.top&&y.top<f.bottom,B=ka(document.documentElement.lang),C=document.createRange(),z=(y,U,ie=!1,G=getComputedStyle(y),ge)=>{if(p?.(y)||G.display==="none"||G.visibility==="hidden")return;let Le=U*Number(G.opacity);if(Le<.01)return;if(!ie&&y!==t&&(G.position==="fixed"||G.position==="sticky")){E.push({element:y,opacity:U}),c?.pinned.push(y);return}let xe=()=>{let S=/flex|grid/.test(G.display),N=[];for(let P of y.childNodes){if(!(P instanceof Element)){N.push({node:P,childStyle:null,layer:1,z:0});continue}let j=getComputedStyle(P),se;if(j.position!=="fixed"&&j.position!=="sticky"&&j.display!=="contents"&&(se=P.getBoundingClientRect(),Lo(se)||!A(se)))continue;let[ne,fe]=La(j,S);N.push({node:P,childStyle:j,layer:ne,z:fe,rect:se})}N.sort((P,j)=>P.layer-j.layer||P.z-j.z);for(let{node:P,childStyle:j,rect:se}of N)j?z(P,Le,!1,j,se):P.nodeType===Node.TEXT_NODE&&(e.globalAlpha=Le,Sa(e,P,G,i,v,B,A,C))};if(G.display==="contents"){xe();return}let Me=ge??y.getBoundingClientRect();if(Lo(Me)||!A(Me))return;if(c){if(ie)c.touched=!0;else if(!c.loose){let S=y.style;c.loose=G.animationName!=="none"||G.backgroundImage!=="none"&&G.backgroundAttachment.includes("fixed")||!!S&&!!(S.transform||S.translate||S.rotate||S.scale)}}let W={x:Me.left-i,y:Me.top-v,w:Me.width,h:Me.height},l=Ra(G.clipPath,W);l&&(e.save(),e.clip(l));try{H(y,G,Me,W,Le,xe)}finally{l&&e.restore()}},H=(y,U,ie,G,ge,Le)=>{let xe=Math.min(parseFloat(U.borderTopLeftRadius)||0,ie.width/2,ie.height/2),Me=/blur\(([\d.]+)px\)/.exec(U.backdropFilter);Me&&Ta(e,G,xe,Number(Me[1])),e.globalAlpha=ge;let W=U.backgroundClip!=="text";if(W&&xn(U.backgroundColor)&&(e.beginPath(),e.roundRect(G.x,G.y,G.w,G.h,xe),e.fillStyle=U.backgroundColor,e.fill()),W&&U.backgroundImage!=="none"){let N={...G};f&&(N.x=Math.max(G.x,f.left-i),N.y=Math.max(G.y,f.top-v),N.w=Math.min(G.x+G.w,f.right-i)-N.x,N.h=Math.min(G.y+G.h,f.bottom-v)-N.y);let P=U.backgroundAttachment.includes("fixed")?{x:-i,y:-v,w:innerWidth,h:innerHeight}:G;e.save(),e.beginPath(),e.roundRect(G.x,G.y,G.w,G.h,xe),e.clip(),Ea(e,U,P,N,M),e.restore()}let l=parseFloat(U.borderTopWidth)||0;if(l>0&&U.borderTopStyle!=="none"&&xn(U.borderTopColor)&&(e.beginPath(),e.roundRect(G.x+l/2,G.y+l/2,G.w-l,G.h-l,Math.max(0,xe-l/2)),e.lineWidth=l,e.strokeStyle=U.borderTopColor,e.setLineDash(U.borderTopStyle==="dashed"?[4,3]:[]),e.stroke(),e.setLineDash([])),y instanceof SVGSVGElement){wa(e,y,U.color,G,M,R);return}if(y instanceof HTMLCanvasElement){y.width&&y.height&&fn(y)&&e.drawImage(y,G.x,G.y,G.w,G.h);return}if(y instanceof HTMLImageElement){let N=y.currentSrc||y.src;if(!N)return;let P=y.complete&&y.naturalWidth&&fn(y,N)?y:Ro(N);jn(P,M)&&fn(P,N)&&vo(e,P,P.naturalWidth,P.naturalHeight,G,xe,U);return}if(y instanceof HTMLVideoElement){y.readyState>=2&&y.videoWidth&&fn(y,y.currentSrc)&&vo(e,y,y.videoWidth,y.videoHeight,G,xe,U);return}let S=y!==t&&U.overflow!=="visible"&&y!==document.body&&y!==document.documentElement;S&&(e.save(),e.beginPath(),e.roundRect(G.x,G.y,G.w,G.h,xe),e.clip()),Le(),S&&e.restore()};z(t,1);for(let y=0;y<E.length;y++){if(h){let U=E[y].element.getBoundingClientRect();if(!(U.right>h.left&&U.left<h.right&&U.bottom>h.top&&U.top<h.bottom))continue}z(E[y].element,E[y].opacity,!0)}e.globalAlpha=1}function Fn(e,t,a,m,f){Jn(e,t,{...f,origin:a,region:{left:a.left-m,top:a.top-m,right:a.left+a.width+m,bottom:a.top+a.height+m}})}function Fe(e,t,{omega:a,zeta:m},f){let h=e.x-t;if(m>.9995){let R=e.v+a*h,c=Math.exp(-a*f);e.x=t+(h+R*f)*c,e.v=(e.v-a*R*f)*c}else{let R=a*Math.sqrt(1-m*m),c=(e.v+m*a*h)/R,i=Math.exp(-m*a*f),v=Math.cos(R*f),E=Math.sin(R*f),A=(h*v+c*E)*i;e.x=t+A,e.v=i*R*(c*v-h*E)-m*a*A}let p=Math.max(1,Math.abs(t)),M=Math.abs(e.x-t)<5e-4*p&&Math.abs(e.v)<.005*p;return M&&(e.x=t,e.v=0),!M}var ln={amount:3.55,stack:3,select:.45,selectReach:1.6,selectSpread:1.2,selectLeave:.5,reach:1.65,spread:3,hold:.2,riseSpeed:60,fadeSpeed:5.5,spreadSpeed:5,cover:.9,coverUntil:.1,coverFadeSpeed:10,halo:.35},Ae={line:1,band:.7,depth:.58,fall:1,soft:1,gain:1.8,dim:.65,under:.08,underFull:.24,reach:.55,reachMin:24,reachMax:96,near:.25,mid:.35,far:.4,bounce:.6,tint:1},vn={...ln,reach:.7,spread:.7,riseSpeed:24,coverUntil:.5},Ca={hold:.05,riseSpeed:90,fadeSpeed:11,spreadSpeed:10},Dn={...ln,stack:3.5,hold:.5},Bo={...vn,stack:Dn.stack,hold:Dn.hold},Ce={on:!0,strength:.3,strengthDark:.16,press:1,size:.9,sizeMin:36,sizeMax:180,rise:.24,riseBounce:.2,fade:.42},Xt={press:{omega:16,zeta:.6},hoverX:{omega:17,zeta:.42},hoverY:{omega:12,zeta:.34},dropletOut:{omega:5,zeta:.72},dropletIn:{omega:13,zeta:.7},budBody:{omega:9,zeta:.6},budOut:{omega:10.8,zeta:.75},budIn:{omega:31.46,zeta:1},slide:{omega:14,zeta:.75},drag:{omega:40,zeta:.999}},Ze={on:!0,smallUntil:72,smallReach:4,smallReachPerPx:.15,reach:3,reachPerPx:.04,reachMax:10,resistance:.55,follow:.18,followPerPx:5e-4,release:.5,releaseBounce:.42,stretch:.5,stretchPerSpeed:7e-5,stretchPerDrift:5e-5,smallStretchMax:.2,stretchMax:.12,driftIn:12,driftOut:10},_t={on:!0,reach:1.2,reachMin:2,reachMax:6,light:.07,lightFade:1};function Ba(e){return _t.on?Math.min(Math.max(_t.reach*e,_t.reachMin),Math.max(_t.reachMin,_t.reachMax)):0}var Kt=new WeakSet,yn={stretch:{open:2.12,close:1.12},morph:{open:3.4,close:2.08},menu:{open:.4,close:.27}},Aa="default";var Ao=e=>e??Aa,Qn=`[data-glass-tempo=quick]{--glass-swap-time:.25s;--glass-swap-ease:cubic-bezier(0.23,1,0.32,1);--glass-letter-time:.25s;--glass-letter-ease:cubic-bezier(0.23,1,0.32,1)}
[data-glass-tempo=default]{--glass-swap-time:.38s;--glass-swap-ease:cubic-bezier(.2,.8,.2,1);--glass-letter-time:.4s;--glass-letter-ease:ease-out}`;function ko(e,t,a=.55){return t>0?Math.sign(e)*t*(1-1/(Math.abs(e)*a/t+1)):0}var Fo={weight:6,openSpeed:11,openDamping:1,closeSpeed:26,detachAt:.1,snapSpeed:5.6,neckSoftness:50,neckPull:11,kick:6,recoilSpeed:4,recoilDamping:1,triggerJolt:0,panelJolt:0,triggerSag:6,itemsAt:.85,itemsGap:.06,itemsFade:.22,smallNeckSoftness:14,smallEdgeFade:1,smallEdgeReach:.5,smallNeck:.6,smallNeckWide:1.2},ce={openSpeed:30,openDamping:1,crossSpeed:16,crossDamping:.58,pinch:0,calmSpeed:12,closePace:1.7,labelOut:.02,contentFade:.75,labelBlur:0,contentBlur:5.5,zoom:1,gooey:0,softness:40,seed:1,cornersFrom:.3,weight:8,kick:8,swingSpeed:17.5,swingDamping:.6,throw:80,openDelay:.1,drop:60,dropDelay:.2,dropSpeed:9,dropDamping:1,closeDelay:0,closeSoft:1,closeSpeed:14,closeFade:.12,closeGlowReach:1,closeKick:1,frostFrom:0,frostTo:.05},Je={open:.94,openBounce:.18,close:.56,closeBounce:.1,lead:1.6,follow:1.4,round:.34,roundFrom:.35,roundUntil:.8,labelFrom:.02,labelTo:.3,labelBlur:3,contentFrom:.4,contentTo:.9,closeFade:.12,contentBlur:6,frostFrom:0,frostTo:.3},Q=(e,t,a)=>e+(t-e)*a,q=(e,t=0,a=1)=>Math.max(t,Math.min(a,e)),Ie=(e,t,a)=>{let m=q((a-e)/(t-e));return m*m*(3-2*m)},Po=(e,t,a)=>[Q(e[0],t[0],a),Q(e[1],t[1],a),Q(e[2],t[2],a)],Do=e=>`rgb(${Math.round(e[0]*255)} ${Math.round(e[1]*255)} ${Math.round(e[2]*255)})`,Fa=e=>!!e&&e!=="transparent"&&!/rgba\(.*,\s*0\)$/.test(e)&&!/\/\s*0\)$/.test(e);function Gn(e){for(let t=e;t;t=t.parentElement){let a=getComputedStyle(t).backgroundColor;if(Fa(a))return a}return getComputedStyle(document.documentElement).colorScheme.includes("dark")?"black":"white"}var Pa=120,Co=["uDrops[0]","uDrops[1]","uDrops[2]","uDrops[3]"],Da=`#version 300 es
in vec2 a;
void main() { gl_Position = vec4(a, 0.0, 1.0); }
`,Ga=`#version 300 es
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
`;function Oa(){let e=document.createElement("canvas"),t=e.getContext("webgl2",{alpha:!0,premultipliedAlpha:!0,antialias:!1});if(!t)return null;let a=(n,o)=>{let u=t.createShader(n);return u?(t.shaderSource(u,o),t.compileShader(u),u):null},m=a(t.VERTEX_SHADER,Da),f=a(t.FRAGMENT_SHADER,Ga),h=t.createProgram();if(!m||!f||!h)return null;if(t.attachShader(h,m),t.attachShader(h,f),t.linkProgram(h),!t.getProgramParameter(h,t.LINK_STATUS)){for(let n of[m,f])t.getShaderParameter(n,t.COMPILE_STATUS)||console.warn("[liquid-glass] shader failed to compile",t.getShaderInfoLog(n));return null}t.useProgram(h),t.bindBuffer(t.ARRAY_BUFFER,t.createBuffer()),t.bufferData(t.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),t.STATIC_DRAW);let p=t.getAttribLocation(h,"a");t.enableVertexAttribArray(p),t.vertexAttribPointer(p,2,t.FLOAT,!1,0,0);let M=()=>{let n=document.createElement("canvas");return{canvas:n,ctx:n.getContext("2d")}},R=n=>{t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_S,t.CLAMP_TO_EDGE),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_T,t.CLAMP_TO_EDGE),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MAG_FILTER,t.LINEAR),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,n?t.LINEAR_MIPMAP_LINEAR:t.LINEAR)},c=n=>{let o=t.createTexture();return t.bindTexture(t.TEXTURE_2D,o),t.texImage2D(t.TEXTURE_2D,0,t.RGBA,1,1,0,t.RGBA,t.UNSIGNED_BYTE,new Uint8Array(4)),R(n),n&&t.generateMipmap(t.TEXTURE_2D),o},i=M(),v=(n,o,u,d)=>{let s=o.width,g=o.height;if(!n.tex||n.w!==s||n.h!==g?(n.tex&&t.deleteTexture(n.tex),n.tex=t.createTexture(),t.bindTexture(t.TEXTURE_2D,n.tex),R(u),t.texStorage2D(t.TEXTURE_2D,u?Math.floor(Math.log2(Math.max(s,g)))+1:1,t.RGBA8,s,g),n.w=s,n.h=g,d=null):t.bindTexture(t.TEXTURE_2D,n.tex),d&&i.ctx){let r=Math.min(s,Math.max(i.canvas.width,d.w)),w=Math.min(g,Math.max(i.canvas.height,d.h));(i.canvas.width!==r||i.canvas.height!==w)&&(i.canvas.width=r,i.canvas.height=w),d={x:Math.min(d.x,s-r),y:Math.min(d.y,g-w),w:r,h:w};let b=i.ctx;b.globalCompositeOperation="copy",b.imageSmoothingEnabled=!1,b.drawImage(o,d.x,d.y,d.w,d.h,0,0,d.w,d.h),t.texSubImage2D(t.TEXTURE_2D,0,d.x,g-d.y-d.h,t.RGBA,t.UNSIGNED_BYTE,i.canvas)}else d=null,t.texSubImage2D(t.TEXTURE_2D,0,0,0,t.RGBA,t.UNSIGNED_BYTE,o);return u&&t.generateMipmap(t.TEXTURE_2D),d??null},E=M(),A=M();if(!E.ctx||!A.ctx)return null;let B=12,C=new Map,z=0,H=(n,o)=>{let u=M();return u.canvas.width=n,u.canvas.height=o,u},y=(n,o,u,d)=>{let s=`${n}x${o}|${u}x${d}`,g=C.get(s);if(!g){if(C.size>=B){let r="",w=1/0;for(let[_,L]of C)L.used<w&&([r,w]=[_,L.used]);let b=C.get(r);for(let _ of b?[b.back,b.front]:[])_&&(_.canvas.width=_.canvas.height=0);C.delete(r)}C.set(s,g={back:H(n,o),front:null,used:0})}return u&&!g.front&&(g.front=H(u,d)),g.used=++z,g},U={most:2},ie=(n,o)=>{let u=n.refraction;if(!u||n.blob?.material||q(u.blurMix??1)<1)return 0;let d=Math.max(0,u.blur??0)*Math.min(1,Math.max(.05,n.tune?.frostEdge??1))*o;return d>0?q(Math.floor(Math.log2(d*.8)-.5),0,U.most):0},G=new Map,ge=M();if(!ge.ctx)return null;let Le=[],xe=new Map,Me=.5,W=400,l=2e3,S=!1,N=!1,P={back:c(!0),front:c(!1)};t.activeTexture(t.TEXTURE3),t.bindTexture(t.TEXTURE_2D,P.front),t.activeTexture(t.TEXTURE0);let j=120;t.pixelStorei(t.UNPACK_FLIP_Y_WEBGL,!0),t.pixelStorei(t.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!0),t.uniform1i(t.getUniformLocation(h,"uBack"),0),t.uniform1i(t.getUniformLocation(h,"uFront"),1),t.uniform1i(t.getUniformLocation(h,"uAround"),2);let se={area:15e4,sigma:5,texel:2.5,most:3};t.uniform1i(t.getUniformLocation(h,"uFrostPic"),3);let ne=t.getUniformLocation(h,"uFrostPass"),fe=0,I={tex:null,fbo:null,w:0,h:0,broken:!1},le=(n,o)=>{if(I.broken)return!1;if(I.tex&&I.w>=n&&I.h>=o)return!0;let u=Math.max(I.w,n),d=Math.max(I.h,o);return I.tex&&t.deleteTexture(I.tex),I.tex=t.createTexture(),t.activeTexture(t.TEXTURE3),t.bindTexture(t.TEXTURE_2D,I.tex),R(!1),t.texStorage2D(t.TEXTURE_2D,1,t.RGBA8,u,d),I.fbo??(I.fbo=t.createFramebuffer()),t.bindFramebuffer(t.FRAMEBUFFER,I.fbo),t.framebufferTexture2D(t.FRAMEBUFFER,t.COLOR_ATTACHMENT0,t.TEXTURE_2D,I.tex,0),I.broken=t.checkFramebufferStatus(t.FRAMEBUFFER)!==t.FRAMEBUFFER_COMPLETE,t.bindFramebuffer(t.FRAMEBUFFER,null),I.w=u,I.h=d,!I.broken},et=new Map,Ft=n=>(et.has(n)||et.set(n,t.getUniformLocation(h,n)),et.get(n)??null),Qe=[],ot=[],Be=[],O=(n,o,u,d,s)=>{ot.push(n),Be.push(u===void 0?1:d===void 0?2:s===void 0?3:4),Qe.push(o,u??0,d??0,s??0)},xt=new Map,zt=()=>{for(let n=0;n<ot.length;n++){let o=n*4,u=Qe[o],d=Qe[o+1],s=Qe[o+2],g=Qe[o+3],r=xt.get(ot[n]);if(r&&r[0]===u&&r[1]===d&&r[2]===s&&r[3]===g)continue;r?[r[0],r[1],r[2],r[3]]=[u,d,s,g]:xt.set(ot[n],r=[u,d,s,g]);let w=Ft(ot[n]);Be[n]===1?t.uniform1f(w,u):Be[n]===2?t.uniform2f(w,u,d):Be[n]===3?t.uniform3f(w,u,d,s):t.uniform4f(w,u,d,s,g)}},We=new WeakMap,at=new Set,Pt=window.matchMedia("(prefers-reduced-motion: reduce)"),ut=!1,kt=document.createElement("canvas");kt.width=kt.height=1;let ze=kt.getContext("2d",{willReadFrequently:!0}),Ot=/^(?:#[0-9a-f]{3,8}|(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\([^()]*\)|black|white|transparent)$/i,Xe=new Map,Ht=n=>{if(!ze)return[1,1,1,1];let o=Ot.test(n)&&!/currentcolor/i.test(n),u=o?Xe.get(n):void 0;if(u)return[u[0],u[1],u[2],u[3]];let d=document.createElement("span");d.style.color=n,document.body.appendChild(d);let s=getComputedStyle(d).color;d.remove(),ze.clearRect(0,0,1,1),ze.fillStyle=s,ze.fillRect(0,0,1,1);let[g,r,w,b]=ze.getImageData(0,0,1,1).data;return o&&(Xe.size>400&&Xe.clear(),Xe.set(n,[g/255,r/255,w/255,b/255])),[g/255,r/255,w/255,b/255]},Ue={x:0,y:0,active:!1,moved:!1,mix:0},Ee={x:0,y:0,over:null,id:-1},dt=new Map,St=!1,D=n=>n.canvas.parentElement,de=n=>!!n.blob&&Math.abs(Ee.x-(n.sx-n.bodyX+n.blob.x))<=n.blob.hx&&Math.abs(Ee.y-(n.sy+n.blob.y))<=n.blob.hy,J=(n,o)=>{if((Math.abs(Ee.x-o.sx)>o.hx||Math.abs(Ee.y-o.sy)>o.hy)&&!de(o))return!1;if(o.free)return!0;let u=D(n);return!!u&&Ee.over instanceof Node&&u.contains(Ee.over)&&!u.matches(':disabled, [data-disabled], [aria-disabled="true"]')},te=n=>{let o=D(n);for(let[u,d]of dt){let s=D(u);if(u!==n&&!d.free&&u.visible&&o&&s&&s!==o&&o.contains(s)&&J(u,d))return!1}return!0},ve=(n,o,u)=>{let d=dt.get(n);if(!d)return!1;let s=d.press||d.key,g=Ce.on&&s?Ce.press:0;if(u){let r=d.glow.x!==g;return d.glow.x=g,d.glow.v=0,r}return Fe(d.glow,g,s?{omega:2*Math.PI/Math.max(Ce.rise,.01),zeta:q(1-Ce.riseBounce,.05,1)}:{omega:2*Math.PI/Math.max(Ce.fade,.01),zeta:1},o)},Re=":is([role=option],[role=menuitem],[data-glass-item],[data-glass-pick])",ye=new Map,Pe=(n,o=!1)=>{if(o)return{...Pe(n),...Ca};if(n<=0)return ln;if(n>=1)return vn;let u={...ln};for(let d of Object.keys(u))u[d]=Q(ln[d],vn[d],n);return u},ue=(n,o,u,d,s,g=!1,r=!1)=>{let w=D(n);if(!w)return null;let b=ye.get(n);b||ye.set(n,b={glow:{x:0,v:0},spread:{x:0,v:0},x:0,y:0,hold:0,level:0,small:0,height:0,by:-1,key:!1,choice:!1,halo:!1,brief:!1});let _=w.getBoundingClientRect();b.glow.x<.08&&(b.spread.x=b.spread.v=0),b.x=o===void 0?0:q(o-(_.left+_.width/2),-_.width/2,_.width/2),b.y=u===void 0?0:q(u-(_.top+_.height/2),-_.height/2,_.height/2),b.choice=!!d,b.halo=g,b.brief=r,b.height=(d??s??w).offsetHeight,b.small=d?0:1-Ie(2,2.4,(s??w).offsetWidth/Math.max(b.height,1));let L=Pe(b.small,b.brief);return b.level=Math.min(Math.max(b.glow.x,0)+(d?L.select:1),L.stack),b.hold=L.hold,ee(),b},De=(n,o,u)=>{let d=ye.get(n);if(!d)return!1;if(u){let _=d.glow.x!==0;return d.glow.x=d.glow.v=d.spread.x=d.spread.v=d.hold=0,_}let s=d.by!==-1||d.key||d.hold>0,g=d.hold>0;d.hold=Math.max(0,d.hold-o);let r=Pe(d.small,d.brief),w=Fe(d.glow,s?d.level:0,{omega:s?r.riseSpeed:r.fadeSpeed,zeta:1},o),b=Fe(d.spread,s||d.glow.x>.004?1:0,{omega:r.spreadSpeed,zeta:1},o);return g||w||b&&d.glow.x>.004},$e=n=>{let o=ye.get(n);if(!o||o.glow.x<=.004)return;let u=Pe(o.small,o.brief),d=Math.max(.5,n.grow??1),s=q(o.spread.x),g=o.choice?u.selectReach+u.selectSpread*s:u.reach+u.spread*s;return{x:o.x/d,y:o.y/d,r:o.height*g,amount:Math.max(0,o.glow.x)*u.amount,blob:1,halo:o.halo?{around:"body",amount:u.halo}:void 0}},He=new Map,wt=n=>{let o=He.get(n);return o||He.set(n,o={x:{x:0,v:0},y:{x:0,v:0},by:null,driftX:0,driftY:0,own:null,moved:"",scaled:""}),o},lt=(n,o)=>{let u=n.getBoundingClientRect();return{x:u.left+u.width/2-o.x.x,y:u.top+u.height/2-o.y.x}},vt=(n,o)=>{o.by=null,n.held=!1},ht=(n,o,u)=>{let d=He.get(n);if(!d&&n.grow===void 0)return!1;let s=D(n);if(!s)return!1;let g=d??wt(n);g.by&&(n.pull!==!0||!Ze.on)&&vt(n,g);let r=1,w=1,b=!1;if(u)g.x.x=g.x.v=g.y.x=g.y.v=g.driftX=g.driftY=0;else if(g.by||g.x.x!==0||g.y.x!==0||g.x.v!==0||g.y.v!==0||g.driftX!==0||g.driftY!==0){let st=Math.max(s.offsetWidth,1),Z=Math.max(s.offsetHeight,1),ae=Math.max(st,Z),me=ae<=Ze.smallUntil,Se=0,rt=0,pe=g.by;if(pe){let Ye=lt(s,g),$t=me?pe.nowX-pe.x-(Ye.x-pe.cx):pe.nowX-q(pe.nowX,Ye.x-st/2,Ye.x+st/2),Ke=me?pe.nowY-pe.y-(Ye.y-pe.cy):pe.nowY-q(pe.nowY,Ye.y-Z/2,Ye.y+Z/2),Lt=me?Ze.smallReach+Ze.smallReachPerPx*ae:Math.min(Ze.reachMax,Ze.reach+Ze.reachPerPx*ae);Se=ko($t,Lt,Ze.resistance),rt=ko(Ke,Lt,Ze.resistance),o>0&&(g.driftX+=((Ye.x-pe.lastX)/o-g.driftX)*Math.min(1,o*Ze.driftIn),g.driftY+=((Ye.y-pe.lastY)/o-g.driftY)*Math.min(1,o*Ze.driftIn)),pe.lastX=Ye.x,pe.lastY=Ye.y}else g.driftX=Math.abs(g.driftX)<1?0:g.driftX*Math.exp(-o*Ze.driftOut),g.driftY=Math.abs(g.driftY)<1?0:g.driftY*Math.exp(-o*Ze.driftOut);let qe=pe?{omega:2*Math.PI/(Ze.follow+Ze.followPerPx*pe.size),zeta:1}:{omega:2*Math.PI/Ze.release,zeta:1-Ze.releaseBounce},gt=Fe(g.x,Se,qe,o),nt=Fe(g.y,rt,qe,o),ft=me?Ze.smallStretchMax:Ze.stretchMax,bt=(Ye,$t,Ke)=>Math.min(ft,Ze.stretch*Math.abs(Ye.x)/$t+Ze.stretchPerSpeed*Math.abs(Ye.v)+Ze.stretchPerDrift*Math.abs(Ke)),Bt=bt(g.x,st,g.driftX),Dt=bt(g.y,Z,g.driftY);r=(1+Bt)/Math.sqrt(1+Dt),w=(1+Dt)/Math.sqrt(1+Bt),b=!!pe||gt||nt||g.driftX!==0||g.driftY!==0}let _=Math.abs(g.x.x)>.01||Math.abs(g.y.x)>.01,L=`${g.x.x.toFixed(3)}px`,oe=`${g.y.x.toFixed(3)}px`,Y=_?g.own?`calc(${g.own[0]} + ${L}) calc(${g.own[1]??"0px"} + ${oe})`:`${L} ${oe}`:"",X=n.grow??1,we=Math.abs(r-1)<1e-4&&Math.abs(w-1)<1e-4,ke=we?X===1?"":X.toFixed(4):`${(X*r).toFixed(5)} ${(X*w).toFixed(5)}`;(Y!==g.moved||ke!==g.scaled)&&(b=!0),Y!==g.moved&&(s.style.translate=g.moved=Y),ke!==g.scaled&&(s.style.scale=g.scaled=ke);let Ge=n.pulled??(n.pulled={x:0,y:0,sx:1,sy:1});return Ge.x=_?g.x.x:0,Ge.y=_?g.y.x:0,Ge.sx=we?1:r,Ge.sy=we?1:w,b},Ct=n=>{let o=Ue.x-n.screenX,u=Ue.y-n.screenY,d=Math.hypot(o,u),s=n.cursorLight?Ue.mix:0;return{aim:s>0&&d>.5?Math.round(Math.atan2(u,o)*(360/Math.PI))*Math.PI/360:-Math.PI/2,mix:s}},ct=(n,o)=>{let u=Ce.on&&o.pointerLight!==!1?q(n.glow.x):0;if(u<=0)return null;let d=.2126*o.surface[0]+.7152*o.surface[1]+.0722*o.surface[2],s=n.onBlob&&n.blob?Math.max(n.blob.hx,n.blob.hy):Math.max(o.hx,o.hy),g=q(Ce.size*2*s,Ce.sizeMin,Math.max(Ce.sizeMin,Ce.sizeMax));return[n.x,n.y,g,u*q(Q(Ce.strengthDark,Ce.strength,Ie(.25,.6,d)))]},Ut=4,Ve=Array.from({length:Ut},(n,o)=>["uNear","uNearShape","uNearTint","uNearLine","uNearLook","uNearShade","uNearMirror","uNearGlow","uNearLight"].map(u=>`${u}[${o}]`)),nn=Array.from({length:Ut},(n,o)=>`uNearPair[${o}]`),Jt=Ve[0].length*4+2,on=n=>n.refraction?n.strength*Math.max(0,n.tune?.mirror??1)*q((1-n.refraction.frost)/.4):0,Un=n=>{let o=n.reflection?q(n.reflection.height*Ae.reach,Ae.reachMin,Math.max(Ae.reachMin,Ae.reachMax)):0;return{deep:Math.max(.01,Ae.depth)*Math.max(1,Math.min(n.hx,n.hy,o||1/0)),reach:on(n)>0&&n.reflection?o:0,soft:Math.max(0,Ae.soft)*o}},Tt=new Map,pn=new Set,an=!1,gn=(n,o)=>{let u=D(n);if(!u||!o||o.width<2||o.height<2)return null;let d=o.scale&&o.scale>0?o.scale:1,s=Math.max(0,Math.min(o.radius,o.hx-.5,o.hy-.5)),g=o.refraction?(o.band??0)*o.unit:0;return{v:n,m:o,host:u,g:d,sx:o.screenX,sy:o.screenY,x:o.screenX+o.bodyX*d,y:o.screenY,hx:Math.max(o.hx,.5*o.unit)*d,hy:Math.max(o.hy,.5*o.unit)*d,r:s*d,fr:Math.min(Math.max(s,g),Math.max(0,Math.min(o.hx,o.hy)-.5))*d,rest:Pa*o.unit*d,du:o.unit*d}},Sn=(n,o,u,d,s)=>{let g=1/n.du,r=o.m,w=r.refraction,b=r.border?Math.max(0,r.borderWidth??1):0,_=r.border??r.color;s.push((o.x-n.sx)*g,(o.y-n.sy)*g,o.hx*g,o.hy*g),s.push(o.r*g,o.fr*g,Math.max(u*g,.001),Math.max(r.bevel,2)*o.du*g),s.push(r.color[0],r.color[1],r.color[2],w?q(w.frost):0),s.push(_[0],_[1],_[2],b>0?q(r.borderAlpha??1):0),s.push((w?.refract??0)*o.du*g,w?1:0,b*o.g*g,Ct(r).aim),s.push(r.shadow*r.strength,r.shadowSoftness*o.du*g,r.shadowOffset*o.du*g,o.du*g);let L=Un(r),oe=on(n.m);s.push(L.deep*o.g*g,L.reach*o.g*g,L.soft*o.g*g,oe>0?on(r)/oe:0);let Y=r.glow??$e(o.v);Y?s.push((o.sx+Y.x*o.g-n.sx)*g,(o.sy+Y.y*o.g-n.sy)*g,Y.r*o.g*g,Math.max(0,Y.amount)):s.push(0,0,1,0);let X=dt.get(o.v),we=X?ct(X,r):null;we?s.push((o.sx+we[0]*o.g-n.sx)*g,(o.sy+we[1]*o.g-n.sy)*g,we[2]*o.g*g,we[3]):s.push(0,0,1,0),s.push(n.host.compareDocumentPosition(o.host)&Node.DOCUMENT_POSITION_FOLLOWING?1:0,d)},Wn=n=>{let o=[],u=new Set;for(let r of at){if(r.button!==!0||!r.visible)continue;u.add(r);let w=n.get(r);w===void 0&&n.set(r,w=r.lens(!1));let b=gn(r,w);b&&o.push(b)}pn=u;let d=new Set,s=new Set,g=new Set;for(let r of o){let w=[];for(let Y of o){if(Y===r||r.host.contains(Y.host)||Y.host.contains(r.host))continue;let X=Ba(Math.min(r.rest,Y.rest));if(X<=0)continue;let we=Math.max(Math.abs(Y.x-r.x)-r.hx-Y.hx,Math.abs(Y.y-r.y)-r.hy-Y.hy),ke=X*(1-Ie(.5,1,we/X));ke>.05&&w.push({b:Y,gap:we,k:ke,join:(1-Ie(X/4,X/2,we))*q(_t.light)})}w.sort((Y,X)=>Y.gap-X.gap);let b=[],_=[];for(let{b:Y,k:X,join:we}of w.slice(0,Ut))Sn(r,Y,X,we,b),_.push(Y.host);let L=Tt.get(r.v);((L?.length??0)!==b.length||b.some((Y,X)=>Y!==L[X]))&&d.add(r.v),b.length?(Tt.set(r.v,b),g.add(r.v)):Tt.delete(r.v);let oe=r.v.near??[];(oe.length!==_.length||_.some(Y=>!oe.includes(Y)))&&(r.v.near=_.length?_:void 0,s.add(r.v))}for(let r of[...Tt.keys()])g.has(r)||(Tt.delete(r),d.add(r));return{changed:d,regrouped:s}},sn={grain:32,most:.85},Tn=(n,o,u,d,s,g)=>{let r=o.refraction;if(!r?.part||g||(r.blur??0)>0||(r.radial??0)>0||r.bezel&&r.bezel.depth>0||r.magnify<=-1||o.blob||o.droplet&&o.droplet.r>0||o.droplets?.length||n.button===!0&&_t.on&&Tt.get(n)?.length)return null;let w=o.unit,b=r.magnify>=0?1:1/(1+r.magnify),_=Math.max(o.hx,w/2)+2,L=Math.max(o.hy,w/2)+2,oe=Math.abs(r.refract)*(1+.35*Math.abs(r.dispersion))*w,Y=Math.max(r.blurCenter,r.blurEdge)+Math.log2(Math.max(w*u/2.27,.001)),X=2**(Math.ceil(Math.max(Y,0))+2)+4,we=(ae,me,Se)=>{let rt=Math.max(0,Math.floor(q(ae*u,0,Se)-X)),pe=Math.min(Se,Math.ceil(q(me*u,0,Se)+X)),qe=Math.min(Se,Math.ceil((pe-rt)/sn.grain)*sn.grain);return[Math.max(0,Math.min(rt,Se-qe)),qe]},[ke,Ge]=we(o.cx+Math.min(0,b*(o.bodyX-_))-oe,o.cx+Math.max(0,b*(o.bodyX+_))+oe,d),[st,Z]=we(o.cy-b*L-oe,o.cy+b*L+oe,s);return Ge*Z<sn.most*d*s?{x:ke,y:st,w:Ge,h:Z}:null},Ln=(n,o)=>!n||!!o&&n.x<=o.x&&n.y<=o.y&&n.x+n.w>=o.x+o.w&&n.y+n.h>=o.y+o.h,Qt={pad:3,most:.85},_n=(n,o,u,d,s,g)=>{if(s||g||n.blob||n.droplet&&n.droplet.r>0||n.droplets?.length)return null;let r=n.unit,w=Math.max(n.hx/r,.5),b=Math.max(n.hy/r,.5),_=w,L=b,oe=b;if(n.shadow*n.strength>0){let ae=n.shadowSoftness,me=n.shadowOffset;if(!(ae>0)||!Number.isFinite(me))return null;_=w+1.5*ae,L=b+Math.max(0,ae-me,1.5*ae-1.6*me),oe=b+Math.max(0,ae+me,1.5*ae+1.6*me)}let Y=r*o,X=(n.cx+n.bodyX)/r,we=n.cy/r,ke=Math.max(0,Math.floor((X-_)*Y)-Qt.pad),Ge=Math.min(u,Math.ceil((X+_)*Y)+Qt.pad),st=Math.max(0,Math.floor((we-L)*Y)-Qt.pad),Z=Math.min(d,Math.ceil((we+oe)*Y)+Qt.pad);return Ge>ke&&Z>st&&(Ge-ke)*(Z-st)<Qt.most*u*d?{x:ke,y:st,w:Ge-ke,h:Z-st}:null},Zt=(n,o,u,d)=>{let s=d!==void 0?d:n.lens(o),g=We.get(n);if(g||We.set(n,g={sent:[],box:""}),!s||s.width<2||s.height<2){n.ctx.clearRect(0,0,n.canvas.width,n.canvas.height),g.sent.length=0;return}let r=`${s.left}|${s.top}|${s.width}|${s.height}`;if(r!==g.box){g.box=r;let K=n.canvas.style;K.left=`${s.left}px`,K.top=`${s.top}px`,K.width=`${s.width}px`,K.height=`${s.height}px`}let w=Math.min(window.devicePixelRatio||1,2),b=Math.max(2,Math.round(s.width*w)),_=Math.max(2,Math.round(s.height*w));(n.canvas.width!==b||n.canvas.height!==_)&&(n.canvas.width=b,n.canvas.height=_,g.sent.length=0);let L=s.unit,oe=s.refraction,Y=!0,X,we,ke=!!oe&&oe.paint.length>1,Ge=ie(s,w),st=oe?.part?Tn(n,s,w,b,_,Ge):null;if(oe){X=G.get(n),X||G.set(n,X={back:{tex:null,w:0,h:0},front:{tex:null,w:0,h:0},w:0,h:0,skip:0,at:0,held:null});let K=performance.now(),yt=X.w===b&&X.h===_&&X.skip===Ge,Mt=Ln(X.held,st);if(Y=!u&&yt&&Mt&&K-X.at<j,!Y){let At=Ge?Math.max(2,Math.ceil(b/2**Ge)):b,Yt=Ge?Math.max(2,Math.ceil(_/2**Ge)):_,Et=y(At,Yt,ke?b:0,ke?_:0);Et.back.ctx.setTransform(1,0,0,1,0,0),Et.back.ctx.clearRect(0,0,At,Yt),Ge?Et.back.ctx.setTransform(At/s.width,0,0,Yt/s.height,0,0):Et.back.ctx.setTransform(w,0,0,w,0,0),ke&&Et.front&&(Et.front.ctx.setTransform(1,0,0,1,0,0),Et.front.ctx.clearRect(0,0,b,_),Et.front.ctx.setTransform(w,0,0,w,0,0)),Y=oe.paint(Et.back.ctx,(Et.front??A).ctx)===!1&&yt&&Mt,Y||(we=Et,X.w=b,X.h=_,X.skip=Ge,X.at=K)}}Qe.length=ot.length=Be.length=0;let Z=oe?q((1-oe.frost)/.4):0,ae=s.strength*Math.max(0,s.tune?.mirror??1)*Z,me=ae>.001?s.reflection:void 0;if(o&&s.reflection&&!me){let K=xe.get(n);K&&(K.due=!0)}let Se;if(me){let K=xe.get(n);K||xe.set(n,K={pic:{tex:null,w:0,h:0},w:0,h:0,at:0,left:0,top:0,reach:0,due:!0,timer:0,busy:!1});let yt=K,Mt=q(me.height*Ae.reach,Ae.reachMin,Math.max(Ae.reachMin,Ae.reachMax)),At=Math.max(2,Math.ceil((s.width+2*Mt)*Me)),Yt=Math.max(2,Math.ceil((s.height+2*Mt)*Me)),Et=performance.now();if((o||me.live&&u||K.w!==At||K.h!==Yt||K.reach!==Mt)&&(K.due=!0),K.due&&K.w&&S&&!me.live&&Et-K.at<l)K.busy=!0;else if(K.due&&K.w&&Et-K.at<W)K.timer||(K.timer=window.setTimeout(()=>{yt.timer=0,xe.get(n)===yt&&(n.repaint=!0,ee())},W-(Et-K.at)));else if(K.due){K.due=!1,(ge.canvas.width!==At||ge.canvas.height!==Yt)&&(ge.canvas.width=At,ge.canvas.height=Yt);let Cn=ge.ctx;Cn.setTransform(1,0,0,1,0,0),Cn.clearRect(0,0,At,Yt),Cn.setTransform(Me,0,0,Me,Mt*Me,Mt*Me),me.paint(Cn,Mt),Se=K,K.w=At,K.h=Yt,K.at=Et,K.left=s.left,K.top=s.top,K.reach=Mt,Le.push(K),Y=!1}O("uAroundBox",(K.left-s.left-K.reach)/L,(K.top-s.top-K.reach)/L,K.w/Me/L,K.h/Me/L),O("uAroundScale",Me*L),O("uReach",Mt/L)}else O("uAroundBox",0,0,1,1),O("uAroundScale",1),O("uReach",0);O("uTextured",oe?1:0),O("uRefract",oe?.refract??0),O("uMag",oe?.magnify??0),O("uDisp",oe?.dispersion??0),O("uBlurCenter",oe?.blurCenter??0),O("uBlurEdge",oe?.blurEdge??0),O("uBlurShift",Math.log2(Math.max(L*w/2.27,.001))),O("uFrost",oe?.frost??0),O("uBackSkip",Ge),O("uFrostBlur",Math.max(0,oe?.blur??0)/L),O("uFrostMix",q(oe?.blurMix??1));let rt=Math.max(0,oe?.radial??0);O("uRadial",rt*window.innerWidth/L,rt*window.innerHeight/L);let pe=oe?.bezel&&oe.bezel.depth>0?oe.bezel:void 0;O("uBezel",pe?pe.depth/L:0,pe?pe.bend/L:0,pe?q(pe.zoom??1,.25,8):1,pe?Math.max(0,pe.split??0):0),O("uBezelShine",pe?q(pe.shine??0):0),O("uCssPx",1/L),O("uSize",b,_),O("uUnit",L*w),O("uDevicePx",1/(L*w)),O("uCenter",s.cx/L,s.cy/L),O("uHalf",Math.max(s.hx/L,.5),Math.max(s.hy/L,.5));let qe=Math.max(0,Math.min(s.radius,s.hx-.5,s.hy-.5)/L);O("uRadius",qe);let gt=oe?pe?pe.depth/L:s.band??0:0;O("uBand",gt);let nt=K=>Math.min(Math.max(K,gt),Math.max(0,(Math.min(s.hx,s.hy)-.5)/L));O("uFieldRadius",nt(qe));let[ft,bt,Bt,Dt]=s.corners?s.corners.map(K=>Math.max(0,Math.min(K,s.hx-.5,s.hy-.5)/L)):[qe,qe,qe,qe];O("uCorners",ft,bt,Bt,Dt),O("uFieldCorners",nt(ft),nt(bt),nt(Bt),nt(Dt)),O("uBodyX",s.bodyX/L),O("uDrop",(s.droplet?.x??0)/L,(s.droplet?.r??0)/L,(s.droplet?.k??0)/L);let Ye=s.droplets,$t=Ye?Math.min(Co.length,Ye.length):0;O("uDropCount",$t);for(let K=0;K<$t;K++)O(Co[K],Ye[K].x/L,Ye[K].y/L,Ye[K].r/L,Ye[K].k/L);let Ke=s.blob;O("uBlob",(Ke?.x??0)/L,(Ke?.y??0)/L,(Ke?.hx??0)/L,(Ke?.hy??0)/L),O("uBlobShape",(Ke?.r??0)/L,(Ke?.k??0)/L),O("uBlobNeck",(Ke?.neck?.x??0)/L,(Ke?.neck?.w??0)/L),O("uBlobFade",Ke?.fade?.amount??0,Ke?.fade?.reach??.5);let Lt=Ke?.material;O("uBlobMat",q(Lt?.frost??0),Math.max(0,Lt?.blur??0)/L,Math.max(.05,Lt?.bendCurve??1.6),.35*Math.max(.05,Lt?.bendDepth??1)),O("uBlobLine",Math.max(0,Lt?.borderWidth??0)/L,q(Lt?.borderAlpha??0),Lt?1:0,q(Lt?.borderShade??1));let dn=Lt?.color??s.color;O("uBlobLook",dn[0],dn[1],dn[2],Math.max(0,Lt?.saturation??s.tune?.saturation??1)),O("uBevel",Math.max(s.bevel,2));let mt=s.tune??{};O("uRim",.55*s.strength*(mt.rim??1)),O("uCaustic",.08*s.strength*(mt.caustic??1)),O("uInner",.1*s.strength*(mt.inner??1)),O("uTopRefl",.3*s.strength*(mt.reflection??1)),O("uTopBase",.02*s.strength*(mt.reflection??1)),O("uRimWidth",Math.max(.05,mt.rimWidth??1)),O("uFresnel",.02*(mt.fresnel??1));let Rn=s.reflection?q(s.reflection.height*Ae.reach,Ae.reachMin,Math.max(Ae.reachMin,Ae.reachMax)):0,ga=Math.max(.01,Ae.depth)*Math.max(1,Math.min(s.hx,s.hy,Rn||1/0))/L;O("uMirror",q(Ae.line)*ae,Ae.band*ae,ga,q(Ae.dim)),O("uSoft",Math.max(0,Ae.soft)*Rn/L);let $n=Math.max(Ae.near+Ae.mid+Ae.far,.001);O("uSeen",Ae.near/$n,Ae.mid/$n,Ae.far/$n,Math.max(0,Ae.gain)),O("uBounce",Math.max(0,Ae.bounce),q(Ae.tint)*Z),O("uFall",Math.max(.05,Ae.fall)),O("uUnder",Math.max(0,Ae.under),Math.max(Ae.under+.001,Ae.underFull)),O("uBendCurve",Math.max(.05,mt.bendCurve??1.6)),O("uEdgeBand",.35*Math.max(.05,mt.bendDepth??1)),O("uSaturation",Math.max(0,mt.saturation??1)),O("uFrostEdge",Math.max(.05,mt.frostEdge??1)),O("uShadow",s.shadow*s.strength),O("uShadowSoft",s.shadowSoftness),O("uShadowOffset",s.shadowOffset),O("uShadowFlush",s.shadowFlush?1:0),O("uSurface",...s.surface),O("uColor",...s.color),O("uEdgeClear",s.edgeClear),O("uBorder",...s.border??s.color);let Vn=s.outline&&s.outline.alpha>0?Math.max(0,s.outline.width):0;O("uBorderWidth",s.border?(Math.max(0,s.borderWidth??1)+Vn)/L:0),O("uOutline",...s.outline?.color??s.color,Vn?q(s.outline.alpha):0),O("uOutlineWidth",Vn/L),O("uBorderAlpha",q(s.borderAlpha??1));let{aim:po,mix:ba}=Ct(s);O("uLightDir",Math.cos(po),Math.sin(po)),O("uLightMix",ba);let Vt=s.glow??$e(n);O("uGlow",(Vt?.x??0)/L,(Vt?.y??0)/L,(Vt?.r??0)/L,Math.max(0,Vt?.amount??0)),O("uGlowHalo",Vt?.halo?Vt.halo.around==="blob"&&Ke?2:1:0,q(Vt?.halo?.amount??0)),O("uGlowBlob",q(Vt?.blob??1));let je=dt.get(n),rn=s.lightOf&&s.lightOf!==n?dt.get(s.lightOf):void 0;if(rn)je={...rn,x:rn.x+rn.sx-rn.bodyX-s.screenX,y:rn.y+rn.sy-s.screenY};else if(Ce.on&&s.pointerLight!==!1){if(!je){let yt=D(n);je={glow:{x:0,v:0},x:0,y:0,press:!1,key:!1,free:!!yt&&getComputedStyle(yt).pointerEvents==="none",sx:0,sy:0,hx:0,hy:0,bodyX:0,blob:null,onBlob:!1},dt.set(n,je)}je.sx=s.screenX+s.bodyX,je.sy=s.screenY,je.hx=s.hx,je.hy=s.hy,je.bodyX=s.bodyX,je.blob=Ke?{x:Ke.x,y:Ke.y,hx:Ke.hx,hy:Ke.hy}:null;let K=je.press||Ee.id!==-1&&J(n,je)&&te(n);K!==je.press&&(St=!0,K&&(je.x=Ee.x-s.screenX,je.y=Ee.y-s.screenY,je.onBlob=de(je)&&(Math.abs(Ee.x-je.sx)>je.hx||Math.abs(Ee.y-je.sy)>je.hy))),je.press=K}let bn=je?ct(je,s):null;bn?O("uLight",bn[0]/L,bn[1]/L,bn[2]/L,bn[3]):O("uLight",0,0,1,0);let en=n.button===!0&&_t.on?Tt.get(n):void 0,kn=en?Math.min(Ut,en.length/Jt):0;O("uNearCount",kn),kn&&O("uNearFade",Math.max(.01,_t.lightFade));for(let K=0;K<kn;K++){let yt=Ve[K];for(let Mt=0;Mt<yt.length;Mt++){let At=K*Jt+Mt*4;O(yt[Mt],en[At],en[At+1],en[At+2],en[At+3])}O(nn[K],en[K*Jt+Jt-2],en[K*Jt+Jt-1])}if(Y&&g.sent.length===Qe.length&&Qe.every((K,yt)=>K===g.sent[yt]))return;g.sent=Qe.slice(),(e.width<b||e.height<_)&&(e.width=Math.max(e.width,b),e.height=Math.max(e.height,_)),t.viewport(0,0,b,_),t.activeTexture(t.TEXTURE0),X&&we?X.held=v(X.back,we.back.canvas,!0,st):t.bindTexture(t.TEXTURE_2D,X?.back.tex??P.back),t.activeTexture(t.TEXTURE1),X&&we?.front&&ke?v(X.front,we.front.canvas,!1):t.bindTexture(t.TEXTURE_2D,ke&&X?.front.tex||P.front),t.activeTexture(t.TEXTURE2),Se?v(Se.pic,ge.canvas,!0):t.bindTexture(t.TEXTURE_2D,me&&xe.get(n)?.pic.tex||P.back),zt();let go=oe&&!Ke?.material?Math.max(0,oe.blur??0)*Math.min(1,Math.max(.05,mt.frostEdge??1))*w:0,qt=go>=se.sigma&&4*s.hx*s.hy*w*w>=se.area?Math.min(se.most,Math.floor(go/se.texel)):0,bo=qt>=2?Math.ceil(b/qt)+1:0,xo=qt>=2?Math.ceil(_/qt)+1:0;if(qt>=2&&le(bo,xo)){let K=1/(qt*I.w),yt=1/(qt*I.h);t.activeTexture(t.TEXTURE3),t.bindTexture(t.TEXTURE_2D,P.front),t.bindFramebuffer(t.FRAMEBUFFER,I.fbo),t.invalidateFramebuffer(t.FRAMEBUFFER,[t.COLOR_ATTACHMENT0]),t.viewport(0,0,bo,xo),t.uniform4f(ne,1,qt,K,yt),t.drawArrays(t.TRIANGLES,0,3),t.bindFramebuffer(t.FRAMEBUFFER,null),t.viewport(0,0,b,_),t.bindTexture(t.TEXTURE_2D,I.tex),t.uniform4f(ne,2,qt,K,yt),fe=2}else fe&&(t.uniform4f(ne,0,1,0,0),fe=0);let Rt=_n(s,w,b,_,kn,!!Vt?.halo);Rt&&(t.enable(t.SCISSOR_TEST),t.scissor(Rt.x,_-Rt.y-Rt.h,Rt.w,Rt.h)),t.drawArrays(t.TRIANGLES,0,3),n.ctx.clearRect(0,0,b,_),Rt?(t.disable(t.SCISSOR_TEST),n.ctx.drawImage(e,Rt.x,e.height-_+Rt.y,Rt.w,Rt.h,Rt.x,Rt.y,Rt.w,Rt.h)):n.ctx.drawImage(e,0,e.height-_,b,_,0,0,b,_),n.drawn?.()},un=new Set,Xn=n=>{let o=!1;for(let u of[...un])u(n)?o=!0:un.delete(u);return o},x=!1,T=0,k=n=>{let o=T?Math.min((n-T)/1e3,.03333333333333333):.016666666666666666;T=n,x=Xn(o),x?requestAnimationFrame(k):T=0},F=()=>{x||!un.size||(x=!0,requestAnimationFrame(k))},$=0,re=0,V=n=>{if($=0,ut)return;let o=re?Math.min((n-re)/1e3,1/30):1/60;re=n;let u=Pt.matches,d=Ue.active&&!u?1:0,s=Ue.mix;Ue.mix+=(d-Ue.mix)*Math.min(1,o*6),Math.abs(Ue.mix-d)<.002&&(Ue.mix=d);let g=Ue.moved||Ue.mix!==s;Ue.moved=!1;let r=Ue.mix!==d;S=N||r,Xn(o)&&(r=S=!0);let w=_t.on;if(!w&&Tt.size){for(let L of Tt.keys())L.near=void 0,L.dirty=!0;Tt.clear()}let b=[],_=an;an=!1;for(let L of at){let oe=L.step(o,u),Y=ht(L,o,u),X=oe||Y,we=ve(L,o,u),ke=De(L,o,u),Ge=we||ke;(X||Ge)&&(r=S=!0);let st=w&&L.button===!0;if(st&&L.visible!==pn.has(L)&&(_=!0),!L.visible)continue;let Z=L.repaint===!0;if(X||Ge||L.dirty||Z||g){let ae=L.dirty;L.dirty=!1,L.repaint=!1,st?b.push({v:L,refresh:ae,repaint:X||ae||Z}):Zt(L,ae,X||ae||Z)}}if(w&&(b.length||_)){let L=new Map;for(let X of b)L.set(X.v,X.v.lens(X.refresh));let{changed:oe,regrouped:Y}=Wn(L);for(let X of b)Zt(X.v,X.refresh,X.repaint||Y.has(X.v),L.get(X.v));for(let X of oe)X.visible&&!b.some(we=>we.v===X)&&Zt(X,!1,Y.has(X),L.get(X))}if(St&&(r=!0),St=!1,r)for(let L of Le)L.busy=!0;if(Le.length=0,N=r,r)ee();else{$||(re=0);let L=!1;for(let[oe,Y]of xe)Y.busy&&(Y.busy=!1,Y.due=!0,Y.at=0,oe.repaint=!0,L=!0);L&&ee()}},ee=()=>{!$&&!ut&&($=requestAnimationFrame(V))},_e=()=>{for(let n of at)n.dirty=!0;ee()};window.addEventListener("pointermove",n=>{n.pointerType==="mouse"&&(Ue.x=n.clientX,Ue.y=n.clientY,Ue.active=!0,Ue.moved=!0,ee())},{passive:!0}),document.documentElement.addEventListener("pointerleave",()=>{Ue.active=!1,Ue.moved=!0,ee()}),window.addEventListener("pointerdown",n=>{if(!Ze.on||n.button!==0||Pt.matches||!(n.target instanceof Node)||Kt.has(n))return;let o=null,u=null;for(let g of at){let r=D(g);if(!(g.pull!==!0||!r||!r.contains(n.target)||r.matches(':disabled, [data-disabled], [aria-disabled="true"]'))){if(He.get(g)?.by)return;(!u||u.contains(r))&&(o=g,u=r)}}if(!o||!u)return;let d=wt(o);if(!d.moved){let g=getComputedStyle(u).translate;d.own=!g||g==="none"?null:g.split(" ")}let s=lt(u,d);d.by={id:n.pointerId,x:n.clientX,y:n.clientY,nowX:n.clientX,nowY:n.clientY,cx:s.x,cy:s.y,lastX:s.x,lastY:s.y,size:Math.max(u.offsetWidth,u.offsetHeight)},d.driftX=d.driftY=0,o.held=!0,ee()},{passive:!0,capture:!0}),window.addEventListener("pointermove",n=>{for(let o of He.values())o.by?.id===n.pointerId&&(o.by.nowX=n.clientX,o.by.nowY=n.clientY,ee())},{passive:!0,capture:!0});let be=n=>{for(let[o,u]of He)u.by?.id===n.pointerId&&(vt(o,u),ee())};window.addEventListener("pointerup",be,{passive:!0,capture:!0}),window.addEventListener("pointercancel",be,{passive:!0,capture:!0});let Te=()=>{Ue.moved=!0,ee()};window.addEventListener("pointermove",n=>{!Ce.on||n.pointerId!==Ee.id||(Ee.x=n.clientX,Ee.y=n.clientY,Ee.over=n.target,Te())},{passive:!0,capture:!0}),window.addEventListener("pointerdown",n=>{!Ce.on||n.button!==0||Kt.has(n)||(Ee.x=n.clientX,Ee.y=n.clientY,Ee.over=n.target,Ee.id=n.pointerId,Te())},{passive:!0,capture:!0});let he=n=>{if(n.pointerId===Ee.id){Ee.id=-1;for(let o of dt.values())o.press=!1;Te()}};window.addEventListener("pointerup",he,{passive:!0,capture:!0}),window.addEventListener("pointercancel",he,{passive:!0,capture:!0}),window.addEventListener("pointerdown",n=>{if(n.button!==0||Kt.has(n)||!(n.target instanceof Node))return;let o=n.target instanceof Element?n.target.closest(Re):null,u=o&&!o.matches('[data-disabled], [aria-disabled="true"]')?o:null,d=null,s=null;for(let r of at){let w=D(r);!w||w.matches(':disabled, [data-disabled], [aria-disabled="true"]')||(r.button===!0?!(r.pressArea??w).contains(n.target):!u||r.choices===!1||!r.visible||!w.contains(u))||(!s||s.contains(w))&&(d=r,s=w)}let g=d&&ue(d,n.clientX,n.clientY,d.button===!0?void 0:u??void 0);g&&(g.by=n.pointerId)},{passive:!0,capture:!0});let Ne=n=>{for(let o of ye.values())o.by===n.pointerId&&(o.by=-1,ee())};window.addEventListener("pointerup",Ne,{passive:!0,capture:!0}),window.addEventListener("pointercancel",Ne,{passive:!0,capture:!0});let tt=n=>{if(n.key!==" "&&n.key!=="Enter")return;let o=n.type==="keydown";if(o&&n.repeat)return;if(!o){for(let w of ye.values())w.key=!1;return ee()}let u=document.activeElement;if(!u)return;let d=u.closest(Re),s=d&&!d.matches('[data-disabled], [aria-disabled="true"]')?d:null,g=null,r=null;for(let w of at){let b=D(w);if(!(!b||b.matches(':disabled, [data-disabled], [aria-disabled="true"]')))if(w.button===!0){if(!u.contains(w.canvas))continue;let _=ue(w);_&&(_.key=!0)}else s&&w.choices!==!1&&w.visible&&b.contains(s)&&(!r||r.contains(b))&&(g=w,r=b)}if(g&&s){let w=s.getBoundingClientRect(),b=ue(g,w.left+w.width/2,w.top+w.height/2,s);b&&(b.key=!0)}ee()};window.addEventListener("keydown",tt,!0),window.addEventListener("keyup",tt,!0),window.addEventListener("focusout",()=>{for(let n of ye.values())n.key=!1;ee()},!0);let pt=n=>{if(n.key!==" "&&n.key!=="Enter")return;let o=n.type==="keydown";if(o&&(!Ce.on||n.repeat))return;let u=document.activeElement;for(let[d,s]of dt){let g=o&&!s.free&&!!u&&u.contains(d.canvas);g&&!s.key&&!s.press&&(s.x=s.bodyX,s.y=0),s.key=g}ee()};return window.addEventListener("keydown",pt,!0),window.addEventListener("keyup",pt,!0),window.addEventListener("focusout",()=>{for(let n of dt.values())n.key=!1;ee()},!0),new MutationObserver(_e).observe(document.documentElement,{attributes:!0,attributeFilter:["class","data-theme","style"]}),new MutationObserver(_e).observe(document.body,{attributes:!0,attributeFilter:["data-theme"],subtree:!0}),window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change",_e),window.addEventListener("resize",_e,{passive:!0}),e.addEventListener("webglcontextlost",()=>{ut=!0;for(let n of at)n.lost(),n.ctx.clearRect(0,0,n.canvas.width,n.canvas.height);for(let[n,o]of He){let u=D(n);n.held=!1,u&&o.moved&&(u.style.translate=""),u&&o.scaled&&(u.style.scale="")}He.clear(),F(),Pn=void 0}),{add:n=>{at.add(n),an=!0,ee()},remove:n=>{at.delete(n),dt.delete(n),ye.delete(n),n.button===!0&&(an=!0,ee()),Tt.delete(n),pn.delete(n),n.near=void 0;let o=He.get(n);if(o){He.delete(n),n.held=!1;let s=D(n);s&&o.moved&&(s.style.translate=""),s&&o.scaled&&(s.style.scale="")}let u=xe.get(n);u&&(xe.delete(n),clearTimeout(u.timer),t.deleteTexture(u.pic.tex));let d=G.get(n);d&&(G.delete(n),t.deleteTexture(d.back.tex),t.deleteTexture(d.front.tex))},wake:ee,light:(n,o)=>{n.button===!0||o?.press?ue(n,void 0,void 0,void 0,o?.on,o?.press===!0&&n.button!==!0,o?.brief):ue(n,void 0,void 0,o?.on??D(n)??void 0,void 0,!1,o?.brief)},lit:n=>(ye.get(n)?.glow.x??0)>.004||(dt.get(n)?.glow.x??0)>.004,drive:n=>(un.add(n),ut?F():ee(),()=>{un.delete(n)}),resolveColor:Ht}}var Pn;function Mn(){return typeof window>"u"?null:(Pn===void 0&&(Pn=Oa()),Pn)}var Zn=80,On=Zn*1.35/120,Ha=.12,Na=.35,Ia=100,za=80;function Go(e,t,a){let m=getComputedStyle(e).borderTopLeftRadius;return m.endsWith("%")?Math.min(t,a)*parseFloat(m)/100:parseFloat(m)||0}var Oo=new WeakMap;function Ho(e,t,a,m,f,h,p,M){let R=Oo.get(t);R||Oo.set(t,R=new Map);let c=R.get(a);if(!c){let i=t.cloneNode(!0);i.removeAttribute("class"),i.setAttribute("xmlns","http://www.w3.org/2000/svg"),i.setAttribute("width",String(h)),i.setAttribute("height",String(p)),i.style.color=a,c=new Image,c.onload=M,c.src=`data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(i))}`,R.set(a,c)}c.complete&&c.naturalWidth&&e.drawImage(c,m,f,h,p)}var No=e=>!!e&&e!=="transparent"&&!/rgba\(.*,\s*0\)$/.test(e)&&!/\/\s*0\)$/.test(e);function Ua(e,t,a,m,f,h){let p=a.getBoundingClientRect(),M;try{M=Intl.getCanonicalLocales(document.documentElement.lang)[0]}catch{}let R=c=>{if(c instanceof HTMLCanvasElement||c.hasAttribute("data-glass-highlight"))return;let i=getComputedStyle(c);if(i.display==="none"||i.visibility==="hidden")return;let v=c.getBoundingClientRect(),E=v.left-p.left,A=v.top-p.top;if(c instanceof SVGSVGElement){if(v.width<1||v.height<1)return;Ho(e,c,f(i.color),E,A,v.width,v.height,h),Ho(t,c,m,E,A,v.width,v.height,h);return}if(i.display!=="contents"&&v.width>1&&v.height>1){let B=Math.min(parseFloat(i.borderTopLeftRadius)||0,v.width/2,v.height/2);No(i.backgroundColor)&&(e.beginPath(),e.roundRect(E,A,v.width,v.height,B),e.fillStyle=i.backgroundColor,e.fill());let C=parseFloat(i.borderTopWidth)||0;C>0&&i.borderTopStyle!=="none"&&No(i.borderTopColor)&&(e.beginPath(),e.roundRect(E+C/2,A+C/2,v.width-C,v.height-C,Math.max(0,B-C/2)),e.lineWidth=C,e.strokeStyle=i.borderTopColor,e.stroke())}for(let B of c.childNodes)if(B instanceof Element)R(B);else if(B.nodeType===Node.TEXT_NODE&&B.textContent?.trim()){let C=document.createRange();C.selectNodeContents(B);let z=C.getBoundingClientRect();if(z.width<1)continue;let H=B.textContent.trim(),y=i.textTransform==="uppercase"?H.toLocaleUpperCase(M):i.textTransform==="lowercase"?H.toLocaleLowerCase(M):H;for(let[U,ie]of[[e,f(i.color)],[t,m]]){U.font=`${i.fontStyle} ${i.fontWeight} ${i.fontSize} ${i.fontFamily}`,U.letterSpacing=i.letterSpacing==="normal"?"0px":i.letterSpacing,U.textAlign="left",U.textBaseline="alphabetic";let G=U.measureText(y);U.fillStyle=ie,U.fillText(y,z.left-p.left,z.top-p.top+(z.height-G.fontBoundingBoxAscent-G.fontBoundingBoxDescent)/2+G.fontBoundingBoxAscent)}}};R(a)}function Wa(e,t={}){let a=window.matchMedia("(prefers-reduced-motion: reduce)"),m=()=>a.matches||(t.isReducedMotion?t.isReducedMotion():!1),f=document.createElement("canvas");f.setAttribute("aria-hidden","true"),f.className="glass-lens-canvas",f.style.cssText="position:absolute;z-index:30;max-width:none;pointer-events:none;width:0;height:0;",e.prepend(f);let h=f.getContext("2d"),p=h?Mn():null,M=D=>{e.style.setProperty("--lens-x",`${D.toFixed(1)}px`)},R=()=>[...e.querySelectorAll('[role="radio"], [role="tab"]')].map(D=>{let de=e.getBoundingClientRect(),J=D.getBoundingClientRect();return{el:D,x:J.left-de.left+J.width/2,y:J.top-de.top+J.height/2,w:J.width,h:J.height}}),c=(D,de)=>{let J=null,te=1/0;for(let ve of R()){let Re=Math.abs(ve.x-D)+Math.abs(ve.y-de)*4;Re<te&&(te=Re,J=ve)}return J};if(!h||!p){f.remove();let D=-1,de=0,J=!1,te=null,ve=()=>{let De=e.querySelector("[data-glass-highlight]")?.parentElement;if(!De)return;let $e=e.getBoundingClientRect(),He=De.getBoundingClientRect();He.width>=2&&M(He.left-$e.left)},Re=ue=>{if(ue.pointerId!==D)return;let De=e.getBoundingClientRect(),$e=ue.clientX-De.left;if(!J&&Math.abs($e-de)<4)return;J=!0;let He=R(),wt=c($e,De.height/2);if(wt&&He.length){let lt=He.map(ht=>ht.x),vt=q($e,Math.min(...lt),Math.max(...lt));M(vt-wt.w/2),wt.el!==te&&(te=wt.el,t.onHoverChange?.(wt.el))}},ye=ue=>{if(ue.pointerId===D){if(D=-1,removeEventListener("pointermove",Re),removeEventListener("pointerup",ye),removeEventListener("pointercancel",ye),J&&ue.type==="pointerup"){let De=e.getBoundingClientRect(),$e=c(ue.clientX-De.left,De.height/2);$e&&!$e.el.querySelector("[data-glass-highlight]")&&$e.el.click()}te=null,ve()}},Pe=ue=>{ue.button!==0||D!==-1||!(ue.target instanceof Element&&ue.target.closest('[role="radio"], [role="tab"]'))||(D=ue.pointerId,J=!1,de=ue.clientX-e.getBoundingClientRect().left,addEventListener("pointermove",Re),addEventListener("pointerup",ye),addEventListener("pointercancel",ye))};return e.addEventListener("pointerdown",Pe),ve(),{sync:ve,refreshTheme:ve,destroy:()=>{e.removeEventListener("pointerdown",Pe),removeEventListener("pointermove",Re),removeEventListener("pointerup",ye),removeEventListener("pointercancel",ye)},hasWebGL:!1}}let i=null,v=!1,E=!1,A=-1,B=!1,C=null,z=null,H=!1,y=!1,U=0,ie=0,G=null,ge=[0,0,0],Le=[1,1,1],xe="white",Me=[1,1,1],W=null,l=D=>{let[de,J,te]=D.map(ve=>ve<=.04045?ve/12.92:((ve+.055)/1.055)**2.4);return .2126*de+.7152*J+.0722*te},S=D=>{let de=p.resolveColor(D),J=l([0,1,2].map(ve=>Q(Me[ve],de[ve],de[3]))),te=l(Me);return(Math.max(J,te)+.05)/(Math.min(J,te)+.05)},N=D=>S(xe)>=S(D)?xe:D,P={x:0,v:0},j={x:0,v:0},se={x:0,v:0},ne={x:0,v:0},fe={x:0,v:0},I={x:0,v:0},le={x:1,v:0},et=D=>{P.x=D.x,j.x=D.y,se.x=D.w,ne.x=D.h,fe.x=D.r??Math.min(D.w,D.h)/2,P.v=j.v=se.v=ne.v=fe.v=0,M(D.x-D.w/2)},Ft=()=>{v=!1,I.x=I.v=0,H=y=!1,le.x=1,le.v=0,G?.cancel(),G=null,i&&et(i),delete e.dataset.glassMoving,delete e.dataset.glassTraveling,Be.dirty=!0,setTimeout(()=>{let D=e.querySelector("[data-glass-highlight]")?.parentElement;!v&&D&&(xe=getComputedStyle(D).color)},400)},Qe=!1,ot=()=>{v||!i||(et(i),v=!0)},Be={canvas:f,ctx:h,dirty:!1,visible:!1,step:(D,de)=>{if(!v||!i)return!1;if(de||m())return Ft(),!1;let J=i;if(C!==null){let vt=R(),ht=c(C,z??j.x);if(ht&&vt.length){let Ct=vt.map(ct=>ct.x);J={x:q(C,Math.min(...Ct),Math.max(...Ct)),y:ht.y,w:ht.w,h:ht.h,r:i.r},ht.el!==W&&(W=ht.el,t.onHoverChange?.(ht.el))}}else H&&(J={x:P.x,y:j.x,w:se.x,h:ne.x,r:i.r});let te=C!==null?Xt.drag:Xt.slide,ve=Fe(P,J.x,te,D),Re=Fe(j,J.y,te,D),ye=Fe(se,J.w,te,D),Pe=Fe(ne,J.h,te,D),ue=J.r!==null&&Fe(fe,J.r,te,D);M(P.x-se.x/2);let De=C===null&&Math.hypot(P.x-J.x,j.x-J.y)>i.w*.06;Qe&&!De&&!E&&!H&&!y&&p.light(Be,{brief:!0}),Qe=De;let $e=E||De||H;!$e||y?delete e.dataset.glassTraveling:"glassMoving"in e.dataset&&(e.dataset.glassTraveling="");let He=Fe(I,$e?1:0,Xt.press,D),wt=Fe(le,y?0:1,Xt.press,D);if(y&&le.x<.02)return Ft(),!1;let lt=ve||Re||ye||Pe||He||ue||wt;return!lt&&!E&&!H&&!p.lit(Be)&&Ft(),lt},lens:()=>{if(!v||!i)return null;let D=q(le.x,0,1.15);if(D<.02)return null;let de=q(I.x,-.12,1.15),J=q(I.x),te=1-J,ve=16,Re=Math.max(i.h,ne.x),ye=Math.round(Re*.3+6),Pe=Math.round(Re*1.1+8),ue=e.getBoundingClientRect(),De=ne.x/Zn*D,$e=1+Na*de,He=se.x/2*(1+Ha*de)*D,wt=ne.x/2*$e*D,lt=Q(Zn*.42,62*On,J),vt=i.r===null,ht=vt?999:Math.min(fe.x*$e*D,He,wt);return{left:-ve,top:-ye,width:e.offsetWidth+2*ve,height:e.offsetHeight+ye+Pe,unit:De,cx:ve+P.x,cy:ye+j.x,hx:He,hy:wt,radius:ht,bodyX:0,bevel:vt?lt:Math.min(lt,ht/De*1.2),band:vt?void 0:lt*.35,shadow:.12*Q(.55,1,J),shadowSoftness:34*On*Q(.6,1,J),shadowOffset:22*On*Q(.5,1,J),strength:J,color:ge,surface:Le,edgeClear:0,refraction:{paint:(Ct,ct)=>{Ct.translate(ve,ye),ct.translate(ve,ye),Ua(Ct,ct,e,xe,N,()=>{Be.dirty=!0,p.wake()})},refract:Q(6,37,J)*On*Q(.06,1,J),magnify:.12*J,dispersion:.12*J,blurCenter:Q(.35,4,te),blurEdge:Q(2.2,4,te),frost:te},cursorLight:!0,pointerLight:!0,reflection:{height:Re,paint:(Ct,ct)=>{Fn(Ct,document.body,{left:ue.left-ve,top:ue.top-ye,width:e.offsetWidth+2*ve,height:e.offsetHeight+ye+Pe},ct,{skip:Ut=>Ut===f||Ut.hasAttribute("data-glass-skip"),onStale:()=>{Be.dirty=!0,p.wake()}})}},screenX:ue.left+P.x,screenY:ue.top+j.x}},drawn:()=>{!v||"glassMoving"in e.dataset||(e.dataset.glassMoving="",e.dataset.glassTraveling="")},lost:()=>{clearTimeout(U),clearTimeout(ie),E=!1,A=-1,C=z=null,Ft()}},O=()=>{let D=e.querySelector("[data-glass-highlight]"),de=D?.parentElement;if(!D||!de)return null;let J=e.getBoundingClientRect(),te=de.getBoundingClientRect();if(te.width<2||te.height<2)return null;let ve=p.resolveColor(getComputedStyle(D).backgroundColor);ge=[ve[0],ve[1],ve[2]];let Re=p.resolveColor(Gn(e.parentElement));Le=[Re[0],Re[1],Re[2]];let ye=p.resolveColor(getComputedStyle(e).backgroundColor);Me=[Q(Re[0],ye[0],ye[3]),Q(Re[1],ye[1],ye[3]),Q(Re[2],ye[2],ye[3])];let Pe=getComputedStyle(de);v||(xe=Pe.color);let ue=Go(D,te.width,te.height);(Pe.overflowX!=="visible"||Pe.overflowY!=="visible")&&(ue=Math.max(ue,Go(de,te.width,te.height)));let De=te.width,$e=te.height;return{x:te.left-J.left+De/2,y:te.top-J.top+$e/2,w:De,h:$e,r:ue>=Math.min(De,$e)/2-.5?null:ue}},xt=(D=!0)=>{let de=xe,J=i,te=O();if(!!te&&!!J&&Math.abs(te.x-J.x)<.5&&Math.abs(te.y-J.y)<.5&&Math.abs(te.w-J.w)<.5&&Math.abs(te.h-J.h)<.5&&te.r===J.r){te&&!v&&M(te.x-te.w/2);return}if(H&&(H=y=!1,clearTimeout(ie),G?.cancel(),G=null),!D||B||!te||!J||!Be.visible||m()){i=te,v&&!E?Ft():te&&M(te.x-te.w/2);return}xe=de,ot(),i=te,Be.dirty=!0,p.wake()},zt=()=>{let D=O();D&&(i=D),Be.dirty=!0,v&&p.wake()};xt(!1);let We=0,at=0,Pt=!1,ut=D=>D.clientX-e.getBoundingClientRect().left,kt=()=>{if(U=0,!E||v||!i||!Be.visible)return;let D=C??We,de=c(D,at);if(!de)return;let J=R().map(ve=>ve.x);et({x:q(D,Math.min(...J),Math.max(...J)),y:de.y,w:de.w,h:de.h,r:i.r}),le.x=le.v=0,I.x=1,I.v=0,H=v=!0,C=D,z=at;let te=e.querySelector("[data-glass-highlight]");G=te?.animate([{opacity:getComputedStyle(te).opacity},{opacity:0}],{duration:140,easing:"ease-out",fill:"both"})??null,p.wake()},ze=()=>{ie=0,!(!H||E)&&(y=!0,G?.reverse(),p.wake())},Ot=D=>{if(D.pointerId!==A)return;let de=ut(D);!Pt&&Math.abs(de-We)<4||(Pt=!0,C=de,U&&(clearTimeout(U),kt()),p.wake())},Xe=D=>{if(D.pointerId===A){if(A=-1,W=null,removeEventListener("pointermove",Ot),removeEventListener("pointerup",Xe),removeEventListener("pointercancel",Xe),clearTimeout(U),U=0,E=!1,Pt&&C!==null&&D.type==="pointerup"){let de=c(C,z??j.x);de&&!de.el.querySelector("[data-glass-highlight]")?(de.el.dispatchEvent(new MouseEvent("mousedown",{bubbles:!0,cancelable:!0,button:0})),de.el.click()):H=!1}H&&(D.type==="pointercancel"?ze():ie=window.setTimeout(ze,za)),C=z=null,p.wake()}},Ht=D=>{if(B=!1,D.button!==0||A!==-1||m()||!i||!Be.visible)return;let de=D.target instanceof Element?D.target.closest('[role="radio"], [role="tab"]'):null;if(!de)return;clearTimeout(U),clearTimeout(ie),y&&Ft(),E=!0,A=D.pointerId,Pt=!1,W=de,We=ut(D),at=D.clientY-e.getBoundingClientRect().top,!v&&!de.querySelector("[data-glass-highlight]")&&!de.matches(':disabled, [aria-disabled="true"], [data-disabled]')?U=window.setTimeout(kt,Ia):ot(),addEventListener("pointermove",Ot),addEventListener("pointerup",Xe),addEventListener("pointercancel",Xe),p.wake()},Ue=()=>{B=!0};e.addEventListener("pointerdown",Ht),e.addEventListener("keydown",Ue,{capture:!0});let Ee=e.style.touchAction;e.style.touchAction="pan-y";let dt=new IntersectionObserver(([D])=>{Be.visible=D.isIntersecting,Be.visible&&!i&&xt(!1)});dt.observe(e);let St=new ResizeObserver(()=>{v||xt(!1)});return St.observe(e),p.add(Be),{sync:xt,refreshTheme:zt,hasWebGL:!0,destroy:()=>{p.remove(Be),h.clearRect(0,0,f.width,f.height),f.remove(),dt.disconnect(),St.disconnect(),e.removeEventListener("pointerdown",Ht),e.removeEventListener("keydown",Ue,{capture:!0}),removeEventListener("pointermove",Ot),removeEventListener("pointerup",Xe),removeEventListener("pointercancel",Xe),clearTimeout(U),clearTimeout(ie),G?.cancel(),e.style.touchAction=Ee,delete e.dataset.glassMoving,delete e.dataset.glassTraveling}}}window.LiquidGlassLens={mount:Wa};function Io(e,t,a,m,f,h){let p=Math.max(0,Math.min(h,m/2,f/2));e.beginPath(),e.roundRect(t,a,Math.max(m,0),Math.max(f,0),p)}function zo(e,t){let{x:a,y:m,length:f,height:h,fillEnd:p}=t;Io(e,a,m-h/2,f,h,h/2),e.fillStyle=t.track,e.fill();let M=Math.max(a+h,p);p<=a||(t.fillOpacity??1)<=0||(e.save(),e.globalAlpha=t.fillOpacity??1,Io(e,a,m-h/2,M-a,h,h/2),e.fillStyle=t.accent,e.fill(),e.restore())}function Uo(e,t){return{...e,refraction:e.refraction*t,restRefraction:e.restRefraction*t,bevelWidth:e.bevelWidth*t,shadowSoftness:e.shadowSoftness*t,shadowOffset:e.shadowOffset*t}}function Hn(e,t,a,m,f){let h=e.x-t;if(m>.9995){let M=e.v+a*h,R=Math.exp(-a*f);e.x=t+(h+M*f)*R,e.v=(e.v-a*M*f)*R}else{let M=a*Math.sqrt(1-m*m),R=(e.v+m*a*h)/M,c=Math.exp(-m*a*f),i=Math.cos(M*f),v=Math.sin(M*f),E=(h*i+R*v)*c;e.x=t+E,e.v=c*M*(R*i-h*v)-m*a*E}let p=Math.abs(e.x-t)<5e-4*Math.max(1,Math.abs(t))&&Math.abs(e.v)<.005;return p&&(e.x=t,e.v=0),!p}var eo={omega:16,zeta:.6};var Nt=(e,t,a)=>e+(t-e)*a,Nn=e=>Math.max(0,Math.min(1,e)),to={refraction:37,restRefraction:6,bevelWidth:62,cornerRadius:126,magnification:0,dispersion:.12,blurCenter:.35,blurEdge:2.2,frostBlur:4,rimIntensity:.55,topReflection:.3,innerShading:.1,causticStrength:.08,shadowOpacity:.12,shadowSoftness:34,shadowOffset:22};function Wo(e,t,a,m,f=to){let h=Math.max(-.12,Math.min(1.15,e)),p=Nn(e),M=Nt(t.w/2,a.w/2,h),R=Nt(t.h/2,a.h/2,h),c=m*(1-p),i=1-c;return{hx:M,hy:R,radius:Math.min(Nt(t.h/2,f.cornerRadius,p),Math.min(M,R)-1),bevel:Math.max(Nt(t.h*.42,f.bevelWidth,p),2),refract:Nt(f.restRefraction,f.refraction,p)*Nt(.06,1,i),mag:f.magnification*p,disp:f.dispersion*i,blurCenter:Nt(f.blurCenter,f.frostBlur,c),blurEdge:Nt(f.blurEdge,f.frostBlur,c),frost:c,rim:f.rimIntensity*Nt(.04,1,i),caustic:f.causticStrength*i,inner:f.innerShading*i,topRefl:f.topReflection*i,shadowOpacity:f.shadowOpacity*Nt(.55,1,p)*i,shadowSoftness:f.shadowSoftness*Nt(.6,1,p),shadowOffset:f.shadowOffset*Nt(.5,1,p)}}var _o={light:{surface:"#dedfe2",track:"#c6c5c9",accent:"#3291FF",accentDeep:"#02458f",frostCenter:"#f9fafc",frostEdge:"#e2e4e9",text:"#1d1d1f",textMuted:"#6e6e75",well:"rgba(0, 0, 0, 0.055)"},dark:{surface:"#17181c",track:"#34353b",accent:"#3291FF",accentDeep:"#02458f",frostCenter:"#2a2c31",frostEdge:"#1c1d21",text:"#f5f5f7",textMuted:"#8d8d95",well:"rgba(255, 255, 255, 0.06)"}};function Xo(e){let t=e.replace("#",""),a=parseInt(t.length===3?t.replace(/./g,"$&$&"):t.slice(0,6),16);return[(a>>16&255)/255,(a>>8&255)/255,(a&255)/255]}var _a=2.27;function Xa(){return{size:[1,1],unit:1,devicePx:1,blurShift:0,center:[0,0],half:[1,1],radius:1,bevel:1,refract:0,mag:0,disp:0,blurC:.35,blurE:2.2,frost:0,rim:.55,caustic:.08,inner:.1,topRefl:.3,shOp:.12,shSoft:34,shOff:22,stretch:[1,1],shift:[0,0],frostCenter:[.98,.98,.99],frostEdge:[.89,.89,.91],surface:[.87,.87,.89],lensOn:1,lightDir:[0,-1],lightMix:0,light:[0,0,1,0],fgHide:0}}var $a=new Float32Array([-1,1,0,1,-1,-1,0,0,1,1,1,1,-1,-1,0,0,1,-1,1,0,1,1,1,1]),Va=`#version 300 es
in vec2 aPos;
in vec2 aUv;
out vec2 vUv;
void main() {
  vUv = aUv;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`,qa=`#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;

layout( std140 ) uniform Lens {
  vec2 uSize;
  float uUnit;
  vec2 uCenter;
  vec2 uStretch;
  vec2 uHalf;
  float uRadius;
  float uBevel;
  float uRefract;
  vec2 uShift;
  float uMag;
  float uDisp;
  float uBlurC;
  float uBlurE;
  float uBlurShift;
  vec3 uSurface;
  float uTopRefl;
  vec3 uFrostCenter;
  vec3 uFrostEdge;
  float uFrost;
  float uInner;
  vec2 uLightDir;
  float uLightMix;
  float uDevicePx;
  float uRim;
  float uCaustic;
  vec4 uLight;
  float uLensOn;
  float uFgHide;
  float uShSoft;
  float uShOff;
  float uShOp;
};
uniform sampler2D uBack;
uniform sampler2D uFront;

in vec2 vUv;
out vec4 outColor;

vec2 px;
vec2 p;
vec2 st;
vec2 stBack;
vec4 baseTexel;
vec4 base;
vec2 local;
vec2 q;
float dist;
vec2 qH;
float h;
vec2 qHx;
vec2 qHy;
vec3 normal;
float depth;
float edge;
vec2 qDx;
vec2 qDy;
vec2 sdfDir;
vec2 refr;
vec2 origin;
vec2 magnified;
vec2 atG;
vec2 uvG;
float disp;
vec2 atR;
vec2 uvR;
vec2 stR;
float lod;
vec4 texelR;
vec2 uvGreen;
vec2 stG;
vec4 texelG;
vec2 atB;
vec2 uvB;
vec2 stB;
vec4 texelB;
vec3 glass;
float nx;
float up;
float left;
float right;
float down;
float lightCos;
float facing;
vec3 rimCol;
float away;
float lean;
float rimW;
float aa;
float mask;
vec2 stFg;
vec2 stFront;
vec4 fgTexel;
vec4 fg;
vec2 qNear;
vec2 qFar;
float keep;
vec4 col;

void main() {
  px = ( vec2( vUv.x, ( 1.0 - vUv.y ) ) * uSize );
  p = ( px / vec2( uUnit ) );
  st = vec2( vUv.x, vUv.y );
  stBack = st;
  baseTexel = texture( uBack, stBack );
  base = baseTexel;

  // The lens: this pixel from its centre, and how far outside its edge (negative inside)
  local = ( ( p - uCenter ) / uStretch );
  q = ( ( abs( local ) - uHalf ) + vec2( uRadius ) );
  dist = ( ( length( max( q, 0.0 ) ) + min( max( q.x, q.y ), 0.0 ) ) - uRadius );

  // Surface normal from the bevel height field (0 at the rim, 1 across the flat middle)
  qH = ( ( abs( local ) - uHalf ) + vec2( uRadius ) );
  h = sqrt( ( 1.0 - pow( ( 1.0 - pow( clamp( ( ( - ( ( length( max( qH, 0.0 ) ) + min( max( qH.x, qH.y ), 0.0 ) ) - uRadius ) ) / uBevel ), 0.0, 1.0 ), 0.7142857142857143 ) ), 2.0 ) ) );
  qHx = ( ( abs( ( local + vec2( 1.25, 0.0 ) ) ) - uHalf ) + vec2( uRadius ) );
  qHy = ( ( abs( ( local + vec2( 0.0, 1.25 ) ) ) - uHalf ) + vec2( uRadius ) );
  normal = normalize( vec3( ( - ( ( vec2( ( sqrt( ( 1.0 - pow( ( 1.0 - pow( clamp( ( ( - ( ( length( max( qHx, 0.0 ) ) + min( max( qHx.x, qHx.y ), 0.0 ) ) - uRadius ) ) / uBevel ), 0.0, 1.0 ), 0.7142857142857143 ) ), 2.0 ) ) ) - h ), ( sqrt( ( 1.0 - pow( ( 1.0 - pow( clamp( ( ( - ( ( length( max( qHy, 0.0 ) ) + min( max( qHy.x, qHy.y ), 0.0 ) ) - uRadius ) ) / uBevel ), 0.0, 1.0 ), 0.7142857142857143 ) ), 2.0 ) ) ) - h ) ) / vec2( 1.25 ) ) * vec2( 42.0 ) ) ), 1.0 ) );
  depth = clamp( ( 1.0 - h ), 0.0, 1.0 );
  edge = smoothstep( ( uBevel * 0.35 ), 0.0, ( - dist ) );
  qDx = ( ( abs( ( local + vec2( 1.25, 0.0 ) ) ) - uHalf ) + vec2( uRadius ) );
  qDy = ( ( abs( ( local + vec2( 0.0, 1.25 ) ) ) - uHalf ) + vec2( uRadius ) );
  sdfDir = normalize( vec2( ( ( ( length( max( qDx, 0.0 ) ) + min( max( qDx.x, qDx.y ), 0.0 ) ) - uRadius ) - dist ), ( ( ( length( max( qDy, 0.0 ) ) + min( max( qDy.x, qDy.y ), 0.0 ) ) - uRadius ) - dist ) ) );

  // Refraction with chromatic dispersion; the layers are read where nothing was drawn as the
  // surface the control sits on
  refr = ( - ( ( sdfDir * vec2( uRefract ) ) * vec2( pow( edge, 1.6 ) ) ) );
  origin = ( uCenter + uShift );
  magnified = ( local * vec2( ( 1.0 / ( ( uMag * h ) + 1.0 ) ) ) );
  atG = ( ( ( origin + magnified ) + refr ) * vec2( uUnit ) );
  uvG = clamp( vec2( ( atG.x / uSize.x ), ( 1.0 - ( atG.y / uSize.y ) ) ), vec2( 0.0005, 0.0005 ), vec2( 0.9995, 0.9995 ) );
  disp = ( uDisp * 0.35 );
  atR = ( ( ( origin + magnified ) + ( refr * vec2( ( disp + 1.0 ) ) ) ) * vec2( uUnit ) );
  uvR = clamp( vec2( ( atR.x / uSize.x ), ( 1.0 - ( atR.y / uSize.y ) ) ), vec2( 0.0005, 0.0005 ), vec2( 0.9995, 0.9995 ) );
  stR = uvR;
  lod = max( ( mix( uBlurC, uBlurE, pow( edge, 1.3 ) ) + uBlurShift ), 0.0 );
  texelR = textureLod( uBack, stR, lod );
  uvGreen = uvG;
  stG = uvGreen;
  texelG = textureLod( uBack, stG, lod );
  atB = ( ( ( origin + magnified ) + ( refr * vec2( ( 1.0 - disp ) ) ) ) * vec2( uUnit ) );
  uvB = clamp( vec2( ( atB.x / uSize.x ), ( 1.0 - ( atB.y / uSize.y ) ) ), vec2( 0.0005, 0.0005 ), vec2( 0.9995, 0.9995 ) );
  stB = uvB;
  texelB = textureLod( uBack, stB, lod );
  glass = vec3( ( texelR.xyz + ( vec3( ( 1.0 - texelR.w ) ) * uSurface ) ).x, ( texelG.xyz + ( vec3( ( 1.0 - texelG.w ) ) * uSurface ) ).y, ( texelB.xyz + ( vec3( ( 1.0 - texelB.w ) ) * uSurface ) ).z );

  // Top reflection
  nx = ( local.x / uHalf.x );
  glass = ( glass * pow( clamp( ( vec3( 1.0 ) - ( vec3( 1.0, 1.0, 0.72 ) * vec3( ( ( ( ( smoothstep( 0.75, -0.05, ( local.y / uHalf.y ) ) * ( ( nx * -0.12 ) + 1.0 ) ) * uTopRefl ) * 0.6 ) + 0.02 ) ) ) ), vec3( 0.0 ), vec3( 1.0 ) ), vec3( 0.45454545454545453 ) ) );

  // Frosted resting state
  glass = mix( glass, mix( uFrostCenter, uFrostEdge, pow( depth, 1.6 ) ), uFrost );

  // Inner shading
  up = clamp( ( - sdfDir.y ), 0.0, 1.0 );
  left = clamp( ( - sdfDir.x ), 0.0, 1.0 );
  right = clamp( sdfDir.x, 0.0, 1.0 );
  down = clamp( sdfDir.y, 0.0, 1.0 );
  glass = ( glass * vec3( pow( clamp( ( 1.0 - ( ( ( smoothstep( ( uBevel * -0.19 ), ( uBevel * -0.024 ), dist ) * ( ( ( up + ( left * 0.6 ) ) + ( right * 0.3 ) ) + ( down * 0.15 ) ) ) * uInner ) * 2.2 ) ), 0.0, 1.0 ), 0.45454545454545453 ) ) );
  glass = ( glass * vec3( pow( clamp( ( 1.0 - ( ( ( smoothstep( ( uBevel * -0.73 ), ( uBevel * -0.13 ), dist ) * left ) * uInner ) * 2.0 ) ), 0.0, 1.0 ), 0.45454545454545453 ) ) );
  glass = ( glass * vec3( pow( clamp( ( 1.0 - ( ( ( exp( ( - pow( ( ( dist + ( uBevel * 0.45 ) ) / ( uBevel * 0.26 ) ), 2.0 ) ) ) * ( ( ( ( right * 0.9 ) + ( up * 0.5 ) ) + ( left * 0.4 ) ) + ( down * 0.3 ) ) ) * uInner ) * 1.5 ) ), 0.0, 1.0 ), 0.45454545454545453 ) ) );

  // Rim light + fresnel. With a pointer on the page the rim faces the cursor instead: a bright
  // lit side and a faint cool bounce on the far side, so the highlight drifts a little as the
  // cursor moves. Only lean the fixed studio lighting toward the cursor (0.4): a full swing
  // reads as fake.
  lightCos = dot( sdfDir, uLightDir );
  facing = clamp( lightCos, 0.0, 1.0 );
  rimCol = mix( vec3( 1.0, 1.0, 1.0 ), mix( vec3( 0.82, 0.9, 1.08 ), vec3( 1.2, 0.95, 0.78 ), smoothstep( 0.1, -0.5, nx ) ), ( down * 0.6 ) );
  away = clamp( ( - lightCos ), 0.0, 1.0 );
  lean = ( uLightMix * 0.4 );
  rimCol = mix( rimCol, vec3( 0.12, 0.6, 1.2 ), ( mix( left, away, lean ) * 0.85 ) );
  rimW = max( ( uDevicePx * 1.1 ), 1.0 );
  glass = ( glass + ( rimCol * vec3( ( ( ( smoothstep( ( rimW * 1.6 ), 0.0, abs( ( dist + ( rimW * 1.8 ) ) ) ) * mix( ( ( ( ( pow( right, 2.0 ) * exp( ( - pow( ( local.y / 30.0 ), 2.0 ) ) ) ) * 0.9 ) + ( pow( down, 2.0 ) * 0.2 ) ) + ( pow( left, 2.0 ) * 0.55 ) ), ( ( pow( facing, 2.0 ) * 0.9 ) + ( pow( away, 2.0 ) * 0.55 ) ), lean ) ) * uRim ) + ( ( pow( clamp( ( 1.0 - normal.z ), 0.0, 1.0 ), 6.0 ) * mix( right, facing, lean ) ) * 0.02 ) ) ) ) );

  // Caustic
  glass = ( glass + ( vec3( 1.0, 0.92, 0.86 ) * vec3( ( ( smoothstep( 0.72, 0.98, depth ) * down ) * uCaustic ) ) ) );

  // Pointer light (LIGHT in engine.ts): white laid over the glass, strongest under the
  // pointer and falling off evenly to nothing at its radius.
  glass = mix( glass, vec3( 1.0, 1.0, 1.0 ), ( uLight.w * max( ( 1.0 - ( length( ( ( p - uCenter ) - uLight.xy ) ) / max( uLight.z, 0.001 ) ) ), 0.0 ) ) );

  // The edge of the lens, one pixel soft
  aa = max( fwidth( dist ), 0.0001 );
  mask = ( smoothstep( aa, ( - aa ), dist ) * uLensOn );

  // Foreground layer on top (optionally hidden inside the clear lens)
  stFg = vec2( vUv.x, vUv.y );
  stFront = stFg;
  fgTexel = texture( uFront, stFront );
  fg = ( fgTexel * vec4( ( 1.0 - ( ( mask * ( 1.0 - uFrost ) ) * uFgHide ) ) ) );

  // Glass drop shadow (tight + ambient), kept close to the glass and faded at the canvas border
  qNear = ( ( abs( ( local - vec2( 0.0, uShOff ) ) ) - uHalf ) + vec2( uRadius ) );
  qFar = ( ( abs( ( local - vec2( 0.0, ( uShOff * 1.6 ) ) ) ) - uHalf ) + vec2( uRadius ) );
  keep = pow( clamp( ( 1.0 - ( ( clamp( ( ( ( ( ( 1.0 - smoothstep( -6.0, uShSoft, ( ( length( max( qNear, 0.0 ) ) + min( max( qNear.x, qNear.y ), 0.0 ) ) - uRadius ) ) ) * uShOp ) + ( ( 1.0 - smoothstep( -10.0, ( uShSoft * 1.5 ), ( ( length( max( qFar, 0.0 ) ) + min( max( qFar.x, qFar.y ), 0.0 ) ) - uRadius ) ) ) * uShOp ) ) * ( ( smoothstep( -0.1, 0.9, ( local.y / uHalf.y ) ) * 0.92 ) + 0.08 ) ) * smoothstep( -4.0, 14.0, dist ) ), 0.0, 0.85 ) * smoothstep( 0.0, 14.0, min( min( px.x, px.y ), min( ( uSize.x - px.x ), ( uSize.y - px.y ) ) ) ) ) * uLensOn ) ), 0.0, 1.0 ), 0.45454545454545453 );

  // Outside the lens the backdrop under its shadow, inside it the glass, and the foreground over both
  col = ( fg + ( mix( vec4( ( base.xyz * vec3( keep ) ), ( base.w + ( ( 1.0 - base.w ) * ( 1.0 - keep ) ) ) ), vec4( clamp( glass, vec3( 0.0 ), vec3( 1.0 ) ), 1.0 ), mask ) * vec4( ( 1.0 - fg.w ) ) ) );
  outColor = max( vec4( col.xyz, col.w ), 0.0 );
}
`,$o=["uSize","uUnit","uCenter","uStretch","uHalf","uRadius","uBevel","uRefract","uShift","uMag","uDisp","uBlurC","uBlurE","uBlurShift","uSurface","uTopRefl","uFrostCenter","uFrostEdge","uFrost","uInner","uLightDir","uLightMix","uDevicePx","uRim","uCaustic","uLight","uLensOn","uFgHide","uShSoft","uShOff","uShOp"];function Vo(){let e=document.createElement("canvas");return e.width=2,e.height=2,e}function qo(e){let t=e.closest("[data-theme]")?.getAttribute("data-theme");return t?t==="dark"?"dark":"light":document.body.classList.contains("light-mode")?"light":"dark"}function no(e,t){let[a,m,f]=Xo(t);e[0]=a,e[1]=m,e[2]=f}async function Ya(){let e=document.createElement("canvas"),t=e.getContext("webgl2",{alpha:!0,premultipliedAlpha:!0,antialias:!1,depth:!1,stencil:!1});if(!t)throw new Error("WebGL2 is not available");let a=t,m=0,f=0,h,p=new Float32Array(0),M=!1;function R(){let l=(ne,fe)=>{let I=a.createShader(ne);return a.shaderSource(I,fe),a.compileShader(I),I},S=l(a.VERTEX_SHADER,Va),N=l(a.FRAGMENT_SHADER,qa),P=a.createProgram();if(a.attachShader(P,S),a.attachShader(P,N),a.bindAttribLocation(P,0,"aPos"),a.bindAttribLocation(P,1,"aUv"),a.linkProgram(P),!a.getProgramParameter(P,a.LINK_STATUS)){if(a.isContextLost())return!1;for(let ne of[S,N])a.getShaderParameter(ne,a.COMPILE_STATUS)||console.warn("[liquid-glass] control shader failed to compile",a.getShaderInfoLog(ne));throw new Error("The glass shader did not link")}a.useProgram(P),a.bindBuffer(a.ARRAY_BUFFER,a.createBuffer()),a.bufferData(a.ARRAY_BUFFER,$a,a.STATIC_DRAW),a.enableVertexAttribArray(0),a.vertexAttribPointer(0,2,a.FLOAT,!1,16,0),a.enableVertexAttribArray(1),a.vertexAttribPointer(1,2,a.FLOAT,!1,16,8);let j=a.getUniformBlockIndex(P,"Lens");a.uniformBlockBinding(P,j,0);let se=a.getActiveUniforms(P,a.getUniformIndices(P,[...$o]),a.UNIFORM_OFFSET);return h=Object.fromEntries($o.map((ne,fe)=>[ne,se[fe]/4])),p=new Float32Array(a.getActiveUniformBlockParameter(P,j,a.UNIFORM_BLOCK_DATA_SIZE)/4),a.bindBufferBase(a.UNIFORM_BUFFER,0,a.createBuffer()),a.bufferData(a.UNIFORM_BUFFER,p.byteLength,a.DYNAMIC_DRAW),a.uniform1i(a.getUniformLocation(P,"uBack"),0),a.uniform1i(a.getUniformLocation(P,"uFront"),1),a.disable(a.BLEND),a.disable(a.DEPTH_TEST),a.pixelStorei(a.UNPACK_FLIP_Y_WEBGL,!0),a.pixelStorei(a.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!0),a.pixelStorei(a.UNPACK_COLORSPACE_CONVERSION_WEBGL,a.NONE),!0}M=R();function c(l,S,N,P){return a.activeTexture(a.TEXTURE0+S),l?a.bindTexture(a.TEXTURE_2D,l):(l=a.createTexture(),a.bindTexture(a.TEXTURE_2D,l),a.texParameteri(a.TEXTURE_2D,a.TEXTURE_WRAP_S,a.CLAMP_TO_EDGE),a.texParameteri(a.TEXTURE_2D,a.TEXTURE_WRAP_T,a.CLAMP_TO_EDGE),a.texParameteri(a.TEXTURE_2D,a.TEXTURE_MAG_FILTER,a.LINEAR),a.texParameteri(a.TEXTURE_2D,a.TEXTURE_MIN_FILTER,P?a.LINEAR_MIPMAP_LINEAR:a.LINEAR)),a.texImage2D(a.TEXTURE_2D,0,a.RGBA8,a.RGBA,a.UNSIGNED_BYTE,N),P&&a.generateMipmap(a.TEXTURE_2D),l}let i=new Set,v=window.matchMedia("(prefers-reduced-motion: reduce)"),E=0,A=()=>{E||(E=requestAnimationFrame(W))};e.addEventListener("webglcontextlost",l=>{l.preventDefault(),M=!1}),e.addEventListener("webglcontextrestored",()=>{for(let l of i)l.bgTex=l.fgTex=null,l.dirty=!0;m=e.width,f=e.height,M=R(),A()});let B=new IntersectionObserver(l=>{for(let S of l)for(let N of i)N.canvas===S.target&&(N.visible=S.isIntersecting,N.visible&&(N.dirty=!0));A()}),C=()=>{i.forEach(l=>l.dirty=!0),A()};new MutationObserver(C).observe(document.documentElement,{attributes:!0,attributeFilter:["data-theme"],subtree:!0}),new MutationObserver(C).observe(document.documentElement,{attributes:!0,attributeFilter:["class"]});function z(l,S){let N=Math.min(window.devicePixelRatio||1,2),P=Math.max(2,Math.round(S.width*N)),j=Math.max(2,Math.round(S.height*N));if(!(P===l.devW&&j===l.devH&&N===l.dpr)){l.devW=P,l.devH=j,l.dpr=N,l.canvas.width=P,l.canvas.height=j;for(let se of[l.bgCanvas,l.fgCanvas])se.width=P,se.height=j}}let H={x:0,y:0,active:!1,moved:!1,mix:0};window.addEventListener("pointermove",l=>{H.x=l.clientX,H.y=l.clientY,H.active=!0,H.moved=!0,A()},{passive:!0}),window.addEventListener("scroll",()=>{H.moved=!0,A()},{passive:!0,capture:!0}),document.documentElement.addEventListener("pointerleave",()=>{H.active=!1,H.moved=!0,A()});for(let l of["pointerdown","pointerup","pointercancel","pointerout"])window.addEventListener(l,A,{passive:!0,capture:!0});let y={x:0,y:0,over:null,id:-1};window.addEventListener("pointermove",l=>{!Ce.on||l.pointerId!==y.id||(y.x=l.clientX,y.y=l.clientY,y.over=l.target)},{passive:!0,capture:!0}),window.addEventListener("pointerdown",l=>{!Ce.on||l.button!==0||Kt.has(l)||(y.x=l.clientX,y.y=l.clientY,y.over=l.target,y.id=l.pointerId)},{passive:!0,capture:!0});let U=l=>{if(l.pointerId===y.id){y.id=-1;for(let S of i)S.light.press=!1}};window.addEventListener("pointerup",U,{passive:!0,capture:!0}),window.addEventListener("pointercancel",U,{passive:!0,capture:!0});let ie=l=>{if(l.key!==" "&&l.key!=="Enter")return;let S=l.type==="keydown";if(S&&(!Ce.on||l.repeat))return;let N=document.activeElement;for(let P of i){let j=P.canvas.parentElement,se=S&&!!N&&!!j&&(j.contains(N)||N.contains(j));se&&!P.light.key&&!P.light.press&&(P.light.x=P.light.y=0),P.light.key=se}A()};window.addEventListener("keydown",ie,!0),window.addEventListener("keyup",ie,!0),window.addEventListener("focusout",()=>{for(let l of i)l.light.key=!1;A()},!0);function G(l,S,N,P){let j=l.light,se=l.u.light;if(!Ce.on&&j.glow.x===0&&se[3]===0)return{changed:!1,moving:!1};if(Ce.on&&l.lensHx>0&&y.id!==-1&&!j.press){let Be=l.canvas.getBoundingClientRect(),O=Be.left+l.lensX*S.unit,xt=Be.top+l.lensY*S.unit,zt=l.canvas.parentElement;Math.abs(y.x-O)<=l.lensHx*S.unit&&Math.abs(y.y-xt)<=l.lensHy*S.unit&&zt&&y.over instanceof Node&&zt.contains(y.over)&&!zt.matches(':disabled, [data-disabled], [aria-disabled="true"]')&&(j.press=!0,j.x=y.x-O,j.y=y.y-xt)}let ne=j.press||j.key,fe=Ce.on&&ne?Ce.press:0,I=!1;P?(j.glow.x=fe,j.glow.v=0):I=Fe(j.glow,fe,ne?{omega:2*Math.PI/Math.max(Ce.rise,.01),zeta:Math.min(1,Math.max(.05,1-Ce.riseBounce))}:{omega:2*Math.PI/Math.max(Ce.fade,.01),zeta:1},N);let le=Math.min(1,Math.max(0,j.glow.x)),et=qo(l.canvas)==="dark"?Ce.strengthDark:Ce.strength,Ft=Math.min(Math.max(Ce.sizeMin,Ce.sizeMax),Math.max(Ce.sizeMin,Ce.size*2*Math.max(l.lensHx,l.lensHy)*S.unit)),Qe=le>0?[j.x/S.unit,j.y/S.unit,Ft/S.unit,le*Math.min(1,Math.max(0,et))]:[0,0,1,0],ot=Qe[0]!==se[0]||Qe[1]!==se[1]||Qe[2]!==se[2]||Qe[3]!==se[3];if(ot)for(let Be=0;Be<4;Be++)se[Be]=Qe[Be];return{changed:ot,moving:I}}function ge(l,S){let N=l.canvas.getBoundingClientRect(),P=H.x-(N.left+l.lensX*S.unit),j=H.y-(N.top+l.lensY*S.unit),ne=Math.hypot(P,j)>.5?Math.round(Math.atan2(j,P)*(360/Math.PI)):l.aim,fe=S.cursorLight?H.mix:0,I=fe===l.u.lightMix&&(fe===0||ne===l.aim);return ne!==l.aim&&(l.aim=ne,l.u.lightDir[0]=Math.cos(ne*Math.PI/360),l.u.lightDir[1]=Math.sin(ne*Math.PI/360)),l.u.lightMix=fe,!I}function Le(l){if(!M||!l.bgTex||!l.fgTex)return;(m<l.devW||f<l.devH)&&(m=e.width=Math.max(m,l.devW),f=e.height=Math.max(f,l.devH)),a.viewport(0,f-l.devH,l.devW,l.devH),a.activeTexture(a.TEXTURE0),a.bindTexture(a.TEXTURE_2D,l.bgTex),a.activeTexture(a.TEXTURE1),a.bindTexture(a.TEXTURE_2D,l.fgTex);let S=l.u;p.set(S.size,h.uSize),p[h.uUnit]=S.unit,p[h.uDevicePx]=S.devicePx,p[h.uBlurShift]=S.blurShift,p.set(S.center,h.uCenter),p.set(S.half,h.uHalf),p[h.uRadius]=S.radius,p[h.uBevel]=S.bevel,p[h.uRefract]=S.refract,p[h.uMag]=S.mag,p[h.uDisp]=S.disp,p[h.uBlurC]=S.blurC,p[h.uBlurE]=S.blurE,p[h.uFrost]=S.frost,p[h.uRim]=S.rim,p[h.uCaustic]=S.caustic,p[h.uInner]=S.inner,p[h.uTopRefl]=S.topRefl,p[h.uShOp]=S.shOp,p[h.uShSoft]=S.shSoft,p[h.uShOff]=S.shOff,p.set(S.stretch,h.uStretch),p.set(S.shift,h.uShift),p.set(S.frostCenter,h.uFrostCenter),p.set(S.frostEdge,h.uFrostEdge),p.set(S.surface,h.uSurface),p[h.uLensOn]=S.lensOn,p.set(S.lightDir,h.uLightDir),p[h.uLightMix]=S.lightMix,p.set(S.light,h.uLight),p[h.uFgHide]=S.fgHide,a.bufferSubData(a.UNIFORM_BUFFER,0,p),a.drawArrays(a.TRIANGLES,0,6),l.ctx.clearRect(0,0,l.devW,l.devH),l.ctx.drawImage(e,0,0,l.devW,l.devH,0,0,l.devW,l.devH)}function xe(l,S){let N=performance.now(),P=l.spec();z(l,P);let j=qo(l.canvas),se=_o[j],ne=l.bgCanvas.getContext("2d"),fe=l.fgCanvas.getContext("2d");for(let et of[ne,fe])et.setTransform(1,0,0,1,0,0),et.clearRect(0,0,l.devW,l.devH),et.setTransform(l.dpr,0,0,l.dpr,0,0);let I=P.draw(ne,fe,se,j);M&&(l.bgTex=c(l.bgTex,0,l.bgCanvas,!0),l.fgTex=c(l.fgTex,1,l.fgCanvas,!1));let le=l.u;le.size[0]=l.devW,le.size[1]=l.devH,le.unit=P.unit*l.dpr,le.devicePx=1/(P.unit*l.dpr),le.blurShift=Math.log2(Math.max(P.unit*l.dpr/_a,.001)),le.center[0]=I.x,le.center[1]=I.y,le.half[0]=Math.max(I.hx,.5),le.half[1]=Math.max(I.hy,.5),le.radius=Math.max(0,Math.min(I.radius,Math.min(I.hx,I.hy)-.5)),le.bevel=Math.max(I.bevel,1),le.refract=I.refract,le.mag=I.mag,le.disp=I.disp,le.blurC=I.blurCenter,le.blurE=I.blurEdge,le.frost=I.frost,le.rim=I.rim,le.caustic=I.caustic,le.inner=I.inner,le.topRefl=I.topRefl,le.shOp=I.shadowOpacity,le.shSoft=I.shadowSoftness,le.shOff=I.shadowOffset,le.stretch[0]=I.stretchX,le.stretch[1]=I.stretchY,le.shift[0]=I.shiftX,le.shift[1]=0,no(le.frostCenter,I.frostCenter??se.frostCenter),no(le.frostEdge,I.frostEdge??se.frostEdge),(S||!l.surface)&&(l.surface=getComputedStyle(l.canvas).getPropertyValue("--glass-surface").trim()||se.surface),no(le.surface,l.surface.startsWith("#")?l.surface:se.surface),le.lensOn=I.visible===!1?0:1,le.fgHide=P.fgUnderLens??0,l.lensX=I.x,l.lensY=I.y,l.lensHx=I.visible===!1?0:I.hx*I.stretchX,l.lensHy=I.visible===!1?0:I.hy*I.stretchY,ge(l,P),Le(l),l.renders++,l.renderMs+=performance.now()-N}let Me=0;function W(l){E=0;let S=Me?Math.min((l-Me)/1e3,1/30):1/60;Me=l;let N=H.active?1:0,P=H.mix;H.mix=v.matches?N:H.mix+(N-H.mix)*Math.min(1,S*6),Math.abs(H.mix-N)<.002&&(H.mix=N);let j=H.moved||H.mix!==P;H.moved=!1;let se=H.mix!==N;for(let ne of i){let fe=ne.spec(),I=fe.step?.(S,v.matches)??!1;if(I&&(se=!0),!ne.visible)continue;let le=G(ne,fe,S,v.matches);if(le.moving&&(se=!0),I||ne.dirty||fe.alwaysRender){let et=ne.dirty;ne.dirty=!1,xe(ne,et),fe.alwaysRender&&(se=!0)}else if(j&&ne.devW>0){let et=ne.spec();(et.cursorLight&&ge(ne,et)||le.changed)&&Le(ne)}else le.changed&&ne.devW>0&&Le(ne)}se?E=requestAnimationFrame(W):Me=0}return A(),{async createView(l,S){let N={canvas:l,ctx:l.getContext("2d",{willReadFrequently:!1}),spec:S,bgCanvas:Vo(),fgCanvas:Vo(),bgTex:null,fgTex:null,u:Xa(),devW:0,devH:0,dpr:0,dirty:!0,visible:!0,surface:"",lensX:0,lensY:0,aim:9999,lensHx:0,lensHy:0,light:{glow:{x:0,v:0},x:0,y:0,press:!1,key:!1},renders:0,renderMs:0};return i.add(N),B.observe(l),z(N,S()),A(),{invalidate:()=>{N.dirty=!0,A()},stats:()=>({renders:N.renders,ms:N.renderMs}),dispose:()=>{i.delete(N),B.unobserve(l),a.deleteTexture(N.bgTex),a.deleteTexture(N.fgTex)}}}}}var oo=null;function Yo(){return oo??(oo=Ya()),oo}var It={w:137,h:60},cn={w:81,h:51},Ko=(It.h-cn.h)/2,Gt={x:60,top:50,bottom:130},Ka=28,ao=1.55,ja=26,Ja=.3,so={speed:.11,window:80},jo=new WeakSet;function Qa(){let e=window;return window.matchMedia("(prefers-reduced-motion: reduce)").matches||typeof e.sfReduceMotion=="function"&&e.sfReduceMotion()||document.body.classList.contains("power-save-mode")}function Za(e,t){let a=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,"checked");if(!(!a||!a.get||!a.set))try{Object.defineProperty(e,"checked",{configurable:!0,get(){return a.get.call(this)},set(m){let f=a.get.call(this);a.set.call(this,m),f!==!!m&&t()}})}catch{}}function ro(e){if(jo.has(e))return;let t=e.querySelector('input[type="checkbox"]');if(!t)return;jo.add(e);let a=Ka/It.h,m=It.w*a,f=It.h*a,h=It.w-cn.w-Ko*2;e.classList.add("lg-switch"),e.style.width=`${m.toFixed(2)}px`,e.style.height=`${f.toFixed(2)}px`;let p=document.createElement("canvas");p.setAttribute("aria-hidden","true"),p.className="lg-switch-canvas",p.style.left=`${(-Gt.x*a).toFixed(2)}px`,p.style.top=`${(-Gt.top*a).toFixed(2)}px`,p.style.width=`${((It.w+Gt.x*2)*a).toFixed(2)}px`,p.style.height=`${((It.h+Gt.top+Gt.bottom)*a).toFixed(2)}px`,e.appendChild(p);let M={pos:{x:t.checked?1:0,v:0},press:{x:0,v:0},pressed:!1,dragPos:null},R=null,c=!1,i=null,v=()=>i?.invalidate(),E=()=>{e.classList.toggle("is-checked",t.checked),v()};Za(t,E),t.addEventListener("change",E),E(),Yo().then(C=>C.createView(p,()=>({width:(It.w+Gt.x*2)*a,height:(It.h+Gt.top+Gt.bottom)*a,unit:a,cursorLight:!0,step(z,H){let y=M.dragPos??(t.checked?1:0);if(H||Qa())return M.pos={x:y,v:0},M.press={x:M.pressed?1:0,v:0},!1;let U=M.dragPos===null&&Math.abs(M.pos.x-y)>.08,ie=M.dragPos!==null?Hn(M.pos,y,40,1,z):Hn(M.pos,y,15,1-Ja,z),G=Hn(M.press,M.pressed||U?1:0,eo.omega,eo.zeta,z);return ie||G},draw(z,H,y){zo(z,{x:Gt.x*a,y:(Gt.top+It.h/2)*a,length:m,height:f,fillEnd:(Gt.x+It.w)*a,track:y.track,accent:y.accent,fillOpacity:Nn(M.pos.x)});let U=cn.h*ao/120,ie={...Uo(to,U),refraction:ja,cornerRadius:999};return{...Wo(M.press.x,cn,{w:cn.w*ao,h:cn.h*ao},1,ie),x:Gt.x+Ko+cn.w/2+M.pos.x*h,y:Gt.top+It.h/2,stretchX:1,stretchY:1,shiftX:0,frostCenter:"#ffffff",frostEdge:"#e9ebef"}}}))).then(C=>{i=C,e.classList.add("lg-switch-ready"),i.invalidate()}).catch(()=>{});let A=C=>C.clientX-e.getBoundingClientRect().left;e.addEventListener("pointerdown",C=>{if(!(t.disabled||C.button!==0||R)){try{e.setPointerCapture(C.pointerId)}catch{}M.pressed=!0,R={id:C.pointerId,startX:A(C),startPos:t.checked?1:0,moved:!1,trail:[{x:A(C),t:C.timeStamp}]},v()}}),e.addEventListener("pointermove",C=>{if(!R||C.pointerId!==R.id)return;let z=A(C);for(R.trail.push({x:z,t:C.timeStamp});R.trail.length>2&&C.timeStamp-R.trail[0].t>so.window;)R.trail.shift();let H=z-R.startX;!R.moved&&Math.abs(H)<3||(R.moved=!0,M.dragPos=Nn(R.startPos+H/(h*a)),v())});let B=C=>{if(!R||C.pointerId!==R.id)return;let z=R;R=null,M.pressed=!1;try{e.releasePointerCapture(C.pointerId)}catch{}if(C.type==="pointercancel"){M.dragPos=null,v();return}let H=z.trail[0],y=C.timeStamp-H.t,U=y>0&&y<=so.window*2?(A(C)-H.x)/y:0,ie=t.checked,G=z.moved?Math.abs(U)>=so.speed?U>0:(M.dragPos??0)>.5:!ie;M.dragPos=null,c=!0,setTimeout(()=>{c=!1},0),G!==ie&&(t.checked=G,t.dispatchEvent(new Event("change",{bubbles:!0}))),v()};e.addEventListener("pointerup",B),e.addEventListener("pointercancel",B),e.addEventListener("click",C=>{c&&(C.preventDefault(),C.stopPropagation())},!0)}function io(){document.querySelectorAll("label.switch").forEach(ro)}var lo={after:120,apart:50},Jo=0,es=0;function ts(e,t){let a=()=>{let m=Math.max(Jo,es+lo.after)-performance.now();if(m>0)return e(window.setTimeout(a,m));Jo=performance.now()+lo.apart,e(0),t()};e(window.setTimeout(a,lo.after))}var ra=`
${Qn}
@layer components{:where([data-glass-host]){position:relative;isolation:isolate}}
[data-glass-host],[data-glass-anchor]{-webkit-tap-highlight-color:transparent}
[data-glass-host][data-glass-ready]{background:transparent!important;border-color:transparent!important;box-shadow:none!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important}
`,Qo=120,Zo=.6,it={tint:.6,darkTint:.6,dark:[0,0,0],blur:10.25,frostMix:.89,frostEdge:1.15,saturation:1.5,bendCurve:12,bendDepth:.7},ns=.92,jt={alpha:.08,darkAlpha:.79,width:.3},Fs={tint:it.tint,blur:it.blur,optics:{borderColor:"#000000",borderAlpha:jt.alpha,borderWidth:jt.width,frostMix:it.frostMix,frostEdge:it.frostEdge,saturation:it.saturation,bendDepth:it.bendDepth,bendCurve:it.bendCurve,dark:{tintColor:"#000000",borderColor:"#ffffff",borderAlpha:jt.darkAlpha}}},In=16,os=1,co=28,as=56,Oe=Fo,uo=":is([role=option],[role=menuitem],[data-glass-item])",ea=":is([role=option],[role=menuitem],[data-glass-item],[data-glass-pick])",ss=":is([role=listbox],[role=menu],[data-glass-list])",ta=.07,ia=["--glass-ride-x","--glass-ride-y","--glass-zoom","--glass-clip","--glass-soft"],rs={omega:28,zeta:1},is={omega:16,zeta:1},ls=.3,na=1.08,cs=1.04,us=.08,ds=6,hs=.16,oa=.7,ho={lift:.55,bloom:7,alpha:.65},fo={duration:.4,gap:.01,blur:10},zn=1.06,fs=2,aa=(e,t)=>e*(window.devicePixelRatio||1)>=fs?`blur(${e.toFixed(t)}px)`:"";function ms(e,t,a,m,f){let h=Math.min(e.r,e.hx,e.hy),p=c=>{let i=Math.abs(t*c)+m*c,v=Math.abs(a*c)+f*c;if(i>e.hx+.5||v>e.hy+.5)return!1;let E=i-(e.hx-h),A=v-(e.hy-h);return E<=0||A<=0||E*E+A*A<=(h+.5)*(h+.5)};if(p(1))return 1;let M=.2,R=1;for(let c=0;c<12;c++){let i=(M+R)/2;p(i)?M=i:R=i}return M}var la=`
${Qn}
${[...ia,"--glass-list-lit"].map(e=>`@property ${e}{syntax:'*';inherits:false}`).join(`
`)}
[data-glass-popup]{isolation:isolate;overflow:visible!important;background:transparent}
[data-glass-popup][data-glass-off]{background:rgb(255 255 255 / .86);border:1px solid rgb(0 0 0 / .1);-webkit-backdrop-filter:blur(16px);backdrop-filter:blur(16px)}
body:not(.light-mode) [data-glass-popup][data-glass-off]{background:rgb(23 23 23 / .86);border-color:rgb(255 255 255 / .14)}
[data-glass-popup]:not([data-glass-off]) :is([role=listbox],[role=menu],[data-glass-list]){opacity:var(--glass-out,0)}
[data-glass-popup]:not([data-glass-off]) :is([role=option],[role=menuitem],[data-glass-item]){--glass-in:clamp(0,calc((var(--glass-items,0) - var(--glass-i,0) * var(--glass-gap)) / var(--glass-fade)),1);opacity:calc(var(--glass-base,1) * var(--glass-in));translate:0 calc((1 - var(--glass-in)) * 6px)}
[data-glass-popup] :is([role=option],[role=menuitem],[data-glass-item])[data-disabled]{--glass-base:.4}
[data-glass-popup][data-glass-arriving] :is([role=listbox],[role=menu],[data-glass-list]){overflow:hidden}
[data-glass-popup][data-glass-off] :is([role=listbox],[role=menu],[data-glass-list]){transition:opacity .16s ease}
[data-glass-popup][data-glass-off]:is([data-starting-style],[data-ending-style]) :is([role=listbox],[role=menu],[data-glass-list]){opacity:0}
[data-glass-anchor]>:not(canvas){translate:0 var(--glass-sway-y,0px);scale:var(--glass-sway-sx,1) var(--glass-sway-sy,1);filter:var(--glass-lit,none)}
[data-glass-popup]:not([data-glass-off]) :is([role=listbox],[role=menu],[data-glass-list]){translate:var(--glass-ride-x,0px) var(--glass-ride-y,0px);scale:var(--glass-zoom,1);clip-path:var(--glass-clip,none);filter:var(--glass-list-lit,) var(--glass-soft,)}
[data-glass-anchor][data-glass-morphing]>:not(canvas){filter:var(--glass-lit,) blur(var(--glass-label-blur,0px)) opacity(var(--glass-label,1))}
[data-glass-hold]{position:absolute;width:0;height:0;opacity:1;pointer-events:none}
[data-glass-card-shadow]{position:absolute;inset:0;z-index:-2;border-radius:inherit;pointer-events:none;opacity:0;box-shadow:0 20px 48px oklch(0 0 0 / .105),0 3px 10px oklch(0 0 0 / .045)}
[data-glass-popup][data-glass-tone=dark]>[data-glass-card-shadow]{box-shadow:0 22px 55px oklch(0 0 0 / .34)}
[data-glass-popup][data-glass-off]>[data-glass-card-shadow]{opacity:1!important}
[data-glass-anchor][data-glass-label=in] :is([data-glass-char],svg){animation:glass-char var(--glass-letter-time,${fo.duration}s) var(--glass-letter-ease,ease-out) both;animation-delay:calc(var(--glass-at,0s) + var(--glass-c,0) * ${fo.gap}s)}
[data-glass-anchor][data-glass-morphing] :is([data-glass-char],svg){opacity:0}
@keyframes glass-char{from{opacity:0;filter:blur(${fo.blur}px) brightness(0)}to{opacity:1;filter:blur(0) brightness(1)}}
@keyframes glass-char-fade{from{opacity:0}}
@keyframes glass-hold{to{opacity:0}}
[data-glass-popup]:not([data-glass-off])[data-ending-style]>[data-glass-hold]{animation:glass-hold 60s linear forwards}
@media (prefers-reduced-motion:reduce){
[data-glass-anchor]:not([data-glass-label=in]) :is([data-glass-char],svg){opacity:1!important;animation:none!important}
[data-glass-anchor][data-glass-label=in] :is([data-glass-char],svg){animation:glass-char-fade .15s ease-out both!important}
[data-glass-popup]:not([data-glass-off])[data-ending-style]>[data-glass-hold]{animation:none}
}
`,sa=()=>({canvas:document.createElement("canvas"),ctx:null,key:"",at:0,stale:!0,fill:"",size:"",left:0,top:0,sx:0,sy:0,pinned:[],rigid:!1,scrolled:!1,timer:0});function ca(e,t,a){let m,f=()=>Ao(m)==="quick",h=t==="morph",p=t==="grow",M=a==="bottom"?-1:1,R=null,c=null,i=null,v=null,E=null,A=null,B={x:0,v:0},C={x:0,v:0},z={x:0,v:0},H={x:0,v:0},y={x:0,v:0},U=0,ie={x:0,v:0},G=0,ge=!1,Le={x:0,v:0},xe={x:0,v:0},Me={x:0,v:0},W={x:1,v:0},l={x:0,v:0},S={x:0,v:0},N={x:0,y:0},P=0,j=!1,se=!1,ne="",fe=x=>{ne!==x&&(ne=x,c&&(x?c.dataset.glassLabel=x:delete c.dataset.glassLabel))},I=0,le=(x,T)=>1-Ie(2,2.4,x/Math.max(T,1)),et=()=>{let x=h?Dn:ln,T=h?Bo:vn;if(I<=0)return x;if(I>=1)return T;let k={...x};for(let F of Object.keys(k))k[F]=Q(x[F],T[F],I);return k},Ft=0,Qe=!1,ot=!1,Be=!1,O=!1,xt=0,zt=!0,We=!1,at=!1,Pt=!1,ut=!1,kt=!1,ze=[],Ot=0,Xe=null,Ht=!1,Ue=!1,Ee=1,dt=[1,1,1],St=[1,1,1],D=Zo,de=it.tint,J=[1,1,1],te=!0,ve=24,Re=()=>!!i&&i.hasAttribute("data-open")&&!i.hasAttribute("data-ending-style"),ye=()=>v?.getAnimations().forEach(x=>x.finish()),Pe=0,ue=0,De=-1,$e=-1,He=(x,T,k,F)=>{if(!i)return!1;if(p){let Te=k?x:Ie(Je.contentFrom,Math.max(Je.contentTo,Je.contentFrom+.01),q(B.x));ue=!k&&!x?Math.min(Te,Math.max(0,ue-T/Math.max(Je.closeFade,.01))):Te,Pe=ue>0?99:0}else if(h){let Te=k?x:Ie(0,Math.max(ce.contentFade,.01),q(y.x));ue=!k&&!x&&ce.closeSoft>.5?Math.min(Te,Math.max(0,ue-T/Math.max(ce.closeFade,.01))):Te,Pe=ue>0?99:0}else F!==void 0?(Pe=F,ue=Math.max(0,ue-T/ta)):k?(Pe=x?99:0,ue=x):x?(ue=1,B.x>Oe.itemsAt&&(Pe=Math.min(Pe+T,99))):(ue=Math.max(0,ue-T/ta),ue||(Pe=0));let $=i.style,re=(Te,he)=>{$.getPropertyValue(Te)!==he&&$.setProperty(Te,he)},V=i.querySelectorAll(uo),ee=V.length;if(Pe===0)De=-1;else if(De<0||ee!==$e){De=0,$e=ee;for(let Te of V)De=Math.max(De,parseFloat(Te.style.getPropertyValue("--glass-i")||getComputedStyle(Te).getPropertyValue("--glass-i"))||0)}let _e=Math.max(Oe.itemsFade,.01);re("--glass-items",(De<0?Pe:Math.min(Pe,Math.max(De,ee)*Oe.itemsGap+_e)).toFixed(3)),re("--glass-out",ue.toFixed(3)),re("--glass-gap",String(Oe.itemsGap)),re("--glass-fade",String(_e));let be=!h&&!p&&(!!x||F!==void 0)&&Pe<ee*Oe.itemsGap+Oe.itemsFade;return be!=="glassArriving"in i.dataset&&(be?i.dataset.glassArriving="":delete i.dataset.glassArriving),h||p?!1:x?be:ue>0},wt=new WeakMap,lt=(x,T,k)=>{let F=wt.get(x);F||wt.set(x,F={}),F[T]!==k&&(F[T]=k,x.style.setProperty(T,k))},vt=null,ht=()=>vt?.isConnected&&i?.contains(vt)?vt:vt=i?.querySelector(ss)??null,Ct=()=>{let x=i?.getBoundingClientRect();return x&&x.width>2&&x.height>2?x:null},ct=!1,Ut=()=>{if(!h||!c||ce.closeSoft>.5)return;let x=Ct(),T=c.getBoundingClientRect(),k=x?x.top+x.height/2-(T.top+T.height/2):0;z.x=0,z.v=(k<-4?1:-1)*ce.kick*ce.closeKick/Math.max(ce.weight,.1),ct=z.v!==0},Ve=()=>{E&&(E.dirty=!0),A&&(A.dirty=!0),R?.wake()},nn=(x,T,k=1,F=!1,$=!F&&!Re())=>{if(!c||p&&F)return;p&&($=!1);let re=c.getBoundingClientRect();l.x<.08&&(S.x=S.v=0);let V=F?1/0:.5;N.x=x===void 0?0:q(x-(re.left+re.width/2),-re.width*V,re.width*V),N.y=T===void 0?0:q(T-(re.top+re.height/2),-re.height*V,re.height*V),I=le(c.offsetWidth,c.offsetHeight);let ee=et();Ft=Math.min(Math.max(l.x,0)+k*(F?ee.select:1),ee.stack),j=$,se=F,P=ee.hold},Jt=x=>{let T=j&&Re(),k=et(),F=T?B.x<k.coverUntil:ot||E?.held===!0||P>0;P=Math.max(0,P-x);let $=Fe(l,F?Ft:0,{omega:F?k.riseSpeed:T?k.coverFadeSpeed:k.fadeSpeed,zeta:1},x),re=Fe(S,F||l.x>.004?1:0,{omega:k.spreadSpeed,zeta:1},x);return P>0||$||re&&l.x>.004},on=()=>1+2*ds/Math.max(c?.offsetWidth??1,1),Un=(x,T)=>{if(!c)return!1;let k=!Re()&&B.x<.004;if(T)return Le.x=xe.x=Me.x=Le.v=xe.v=Me.v=W.v=0,W.x=1,l.x=l.v=S.x=S.v=P=0,E&&(E.grow=1),xt=0,zt=k,fe(""),!1;k&&!zt&&(h&&ce.closeSoft>.5||(xt=hs),h&&ce.closeSoft<=.5&&l.x<oa&&nn(void 0,void 0,oa-Math.max(l.x,0),!1,!1),h&&fe("in")),k||fe(""),zt=k;let F=xt>0;xt=Math.max(0,xt-x);let $=(Qe||F)&&k?1:0;E&&(E.pull=k);let re=(ot||E?.held===!0)&&k,V=re?Math.min(na,on()):$?Math.min(cs,on()):1,ee=Fe(Le,re?1:0,Xt.press,x),_e=Fe(xe,$,Xt.hoverX,x),be=Fe(Me,$,Xt.hoverY,x),Te=Fe(W,V,Xt.press,x);E&&(E.grow=W.x);let he=Jt(x);return ee||_e||be||Te||he||F},Tt=()=>({frost:de,blur:it.blur,bendCurve:it.bendCurve,bendDepth:it.bendDepth,borderAlpha:te?jt.alpha:jt.darkAlpha,borderWidth:jt.width,color:J,saturation:it.saturation,borderShade:te?0:1}),pn=()=>{if(!c)return null;let x=c.getBoundingClientRect(),T=Math.max(.5,Number(W.x.toFixed(4))),k={x:E?.pulled?.sx??1,y:E?.pulled?.sy??1},F=T===1&&k.x===1&&k.y===1?x:new DOMRect(x.left+(x.width-c.offsetWidth)/2,x.top+(x.height-c.offsetHeight)/2,c.offsetWidth,c.offsetHeight);if(F.width<2||F.height<2)return null;I=le(F.width,F.height);let $=Q(1,Math.min(na,on()),q(Le.x,-.12,1.15)),re=F.height*us,V=Ct(),ee=q(C.x,0,1.1),_e=Math.round(z.x*128)/128,be=h?0:_e;V&&(Ee=V.top<F.top?-1:1);let Te=V?ee*Ie(0,.6,q(B.x)):0,he={cx:F.left+F.width/2,cy:F.top+F.height/2+Ee*(Oe.triggerSag*Te-Oe.triggerJolt*be)+(h?M*ce.throw*_e:0),hx:(F.width/2*$+re*xe.x)*k.x-1.5*Te+3.2*be,hy:(F.height/2*$+re*Me.x)*k.y+Te-2*be},Ne,tt=0;if(at=!1,V&&!h&&!p){let Z=q(B.x,-.04,1.08),ae=q(Z),me=Ee<0?F.top:F.bottom,Se=Ee<0?V.bottom:V.top,rt=Ee<0?V.top:V.bottom,pe=Ee*Oe.panelJolt*be*Ie(0,.35,ae),qe=Q(me-Ee*6,Se-Ee*Oe.neckPull*ee,Ie(0,ls,ae))+pe,gt=Q(me-Ee,rt,Z)+pe*.5,nt=Q(F.width*.3,V.width/2,Z)*(1-.012*be),ft=Math.max(Math.abs(gt-qe)/2,.5);tt=Ie(0,48,Ee*(gt-me));let bt=1-Ie(2,2.4,F.width/F.height),Bt=Math.max(Q(Oe.neckSoftness,Oe.smallNeckSoftness,bt)*ee*Ie(0,90,Ee*(gt-me)),.05);at=Bt>2*Math.max(Ee*(qe-(he.cy+Ee*he.hy)),0),Ne={x:Q(he.cx,V.left+V.width/2,ae)-he.cx,y:(qe+gt)/2-he.cy,hx:nt,hy:ft,r:Math.min(Q(ve,ve*1.8,ee),nt,ft),k:Bt,neck:{x:0,w:Math.max(F.width*Q(.2,.6,q(ee)),bt*F.height*Q(Oe.smallNeck,Oe.smallNeckWide,q(ee)))},fade:{amount:q(Oe.smallEdgeFade)*bt,reach:Oe.smallEdgeReach},material:Tt()}}let pt;if(V&&h&&i){let Z=Math.abs(V.height-F.height)>=Math.abs(V.width-F.width),ae=B.x,me=H.x,Se=q(1-ce.pinch*(ae-me),.5,1.3),rt=Math.max(Q(Q(Math.min(he.hx,he.hy),he.hx,q(ce.seed)),V.width/2,Z?me:ae)*(Z?Se:1),1),pe=Math.max(Q(he.hy,V.height/2,Z?ae:me)*(Z?1:Se),1),qe=Q(he.cx,V.left+V.width/2,Z?me:ae),gt=Q(he.cy,V.top+V.height/2,Z?ae:me)-M*ce.drop*(q(ae)-Math.min(ie.x,q(ae))),nt=Math.min(Q(Math.min(rt,pe),ve,Ie(Math.min(ce.cornersFrom,.99),1,q(y.x))),rt,pe),ft=ht();tt=Ie(0,48,2*Math.max(rt-he.hx,pe-he.hy)),Ne={x:qe-he.cx,y:gt-he.cy,hx:rt,hy:pe,r:nt,k:ce.gooey>.5?Math.max(ce.softness,.05):.05,material:Tt()};let bt=rt/(V.width/2),Bt=pe/(V.height/2),Dt=Math.sqrt(bt*Bt);pt={cx:qe,cy:gt,hx:rt,hy:pe,r:nt,zoomX:Q(1,q(Dt*q(bt/Dt,1/zn,zn),.1,1.5),q(ce.zoom)),zoomY:Q(1,q(Dt*q(Bt/Dt,1/zn,zn),.1,1.5),q(ce.zoom)),list:ft&&{L:V.left+i.clientLeft+ft.offsetLeft,T:V.top+i.clientTop+ft.offsetTop,W:ft.offsetWidth,H:ft.offsetHeight}}}let n;if(V&&p&&i){let Z=B.x,ae=V.top>=F.bottom-.5||V.bottom<=F.top+.5,me=V.left>=F.right-.5||V.right<=F.left+.5,Se=Math.abs(V.left+V.width/2-he.cx)/Math.max(V.width,1),rt=Math.abs(V.top+V.height/2-he.cy)/Math.max(V.height,1),pe=ae===me?rt>=Se:ae,qe=Rn=>Z>=1?Z:Rn?1-(1-Math.max(Z,0))**Je.lead:Math.max(Z,0)**Je.follow,gt=qe(!pe),nt=qe(pe),ft=Math.max(Q(he.hx,V.width/2,gt),.5),bt=Math.max(Q(he.hy,V.height/2,nt),.5),Bt=Q(he.cx,V.left+V.width/2,gt),Dt=Q(he.cy,V.top+V.height/2,nt),Ye=Math.min(ft,bt),$t=q(Z),Ke=Q(Math.min(he.hx,he.hy),Math.min(ve,Ye),$t),Lt=Math.min(Ye,Math.max(Ke,2*Je.round*Ye)),dn=Math.min(Ye,Q(Ke,Lt,1-Ie(Je.roundFrom,Math.max(Je.roundUntil,Je.roundFrom+.01),$t))),mt=ht();tt=Ie(0,48,2*Math.max(ft-he.hx,bt-he.hy)),Ne={x:Bt-he.cx,y:Dt-he.cy,hx:ft,hy:bt,r:dn,k:.05,material:Tt()},n={cx:Bt,cy:Dt,hx:ft,hy:bt,r:dn,list:mt&&{L:V.left+i.clientLeft+mt.offsetLeft,T:V.top+i.clientTop+mt.offsetTop,W:mt.offsetWidth,H:mt.offsetHeight}}}let o=q(B.x),u=V?p?Ie(Je.frostFrom,Math.max(Je.frostTo,Je.frostFrom+.01),o):h?Ie(ce.frostFrom,Math.max(ce.frostTo,ce.frostFrom+.01),q(y.x)):(1-Ie(0,.35,q(ee)))*Ie(.35,.8,o):0,d={y:he.cy-(F.top+F.height/2),sx:1+(3.2*be-1.5*Te)/(F.width/2),sy:1+(Te-2*be)/(F.height/2)},s=V?.75*Ee*Oe.panelJolt*be*Ie(0,.35,q(B.x)):0,g=et(),r=j&&Ne&&g.cover>0?Ie(0,1,o):0,w=q(S.x),b=h&&se&&ce.closeSoft>.5&&!Re(),_=b?1-Ie(0,1,o):0,L=F.height*T*(se?g.selectReach+g.selectSpread*w:g.reach+g.spread*w),oe=l.x>.004?{x:Q(Q(N.x,0,_),Ne?.x??0,r),y:Q(Q(N.y-d.y,0,_),Ne?.y??0,r),r:Q(Q(L,Math.min(L,F.height*T*ce.closeGlowReach),_),Math.max(L,2*g.cover*Math.hypot(Ne?.hx??0,Ne?.hy??0)),r),amount:Math.max(0,l.x)*g.amount*(se&&!b?Ie(Math.min(g.selectLeave,.99),1,o):1),blob:j||se?1:0,spill:g.halo}:void 0,Y={hostLeft:c.clientLeft,hostTop:c.clientTop,left:i?.clientLeft??0,top:i?.clientTop??0},X=!!pt&&Ht&&(o>=.004||Re()),we=window.devicePixelRatio||1,ke=Z=>Math.round(Z*we)/we,Ge={left:ke(F.left),top:ke(F.top),right:ke(F.right),bottom:ke(F.bottom)},st=!!n&&u>=.999&&o>=Je.labelTo;return{a:F,c:V,sc:T,stretch:k,seam:Ge,body:he,blob:Ne,t:o,card:u,out:tt,sway:d,ride:s,lit:oe,edge:Y,morph:pt,grow:n,onPanel:X,parted:p?st:h?!!Ne&&u>=.999:u>0&&!at}},an=null,gn=!1,Sn=()=>(gn||(gn=!0,an=pn(),queueMicrotask(()=>gn=!1)),an),Wn=x=>{let T=(o,u,d,s)=>{o&&(d===s?o.style.removeProperty(u):o.style.getPropertyValue(u)!==d&&o.style.setProperty(u,d))},k=ht();if(T(c,"--glass-sway-y",`${x.sway.y.toFixed(2)}px`,"0.00px"),T(c,"--glass-sway-sx",x.sway.sx.toFixed(4),"1.0000"),T(c,"--glass-sway-sy",x.sway.sy.toFixed(4),"1.0000"),p){let o=x.grow?Ie(Je.labelFrom,Math.max(Je.labelTo,Je.labelFrom+.01),x.t):0;c&&o>0!="glassMorphing"in c.dataset&&(o>0?c.dataset.glassMorphing="":delete c.dataset.glassMorphing),T(c,"--glass-label",(1-o).toFixed(3),"1.000"),T(c,"--glass-label-blur",`${(Je.labelBlur*o).toFixed(2)}px`,"0.00px");let u=x.grow,d=u?.list,s=u&&d?[u.cy-u.hy-d.T,d.L+d.W-(u.cx+u.hx),d.T+d.H-(u.cy+u.hy),u.cx-u.hx-d.L]:null,g=!!u&&!!s&&ue>0&&s.some(w=>w>.5);T(k,"--glass-clip",g?`inset(${s.map(w=>`${w.toFixed(1)}px`).join(" ")} round ${u.r.toFixed(1)}px)`:"","");let r=ue>0&&ue<1?Je.contentBlur*(1-ue):0;T(k,"--glass-soft",aa(r,1),"");return}if(!h)return T(k,"--glass-ride-y",`${x.ride.toFixed(2)}px`,"0.00px");let F=Ie(0,ce.labelOut,x.t);c&&F>0!="glassMorphing"in c.dataset&&(F>0?c.dataset.glassMorphing="":delete c.dataset.glassMorphing),T(c,"--glass-label",(1-F).toFixed(3),"1.000"),T(c,"--glass-label-blur",`${(ce.labelBlur*F).toFixed(2)}px`,"0.00px");let $=x.morph,re=$?.list,V=(o,u)=>{if(!x.lit)return"";let d=Math.hypot(o-x.lit.x,u-x.lit.y)/Math.max(x.lit.r,1),s=x.lit.amount*Math.exp(-d*d);return s<.02?"":`brightness(${(1+s*ho.lift).toFixed(3)}) drop-shadow(0 0 ${(ho.bloom*Math.min(s,1)).toFixed(1)}px rgb(255 255 255 / ${(ho.alpha*Math.min(s/2,1)).toFixed(3)}))`};if(T(c,"--glass-lit",V(0,0),""),T(k,"--glass-list-lit",$&&x.lit?.blob?V($.cx-x.body.cx,$.cy-x.body.cy):"",""),!$||!re||!x.c||Math.abs(B.x-1)<.001&&Math.abs(H.x-1)<.001&&y.x>.999&&ie.x>.9995){for(let o of ia)T(k,o,"","");return}let ee=ms($,(re.L+re.W/2-(x.c.left+x.c.width/2))*$.zoomX,(re.T+re.H/2-(x.c.top+x.c.height/2))*$.zoomY,re.W/2*$.zoomX,re.H/2*$.zoomY),_e=$.zoomX*ee,be=$.zoomY*ee,Te=re.L+re.W/2,he=re.T+re.H/2,Ne=$.cx+(Te-(x.c.left+x.c.width/2))*_e,tt=$.cy+(he-(x.c.top+x.c.height/2))*be,pt=[re.H/2+($.cy-$.hy-tt)/be,re.W/2-($.cx+$.hx-Ne)/_e,re.H/2-($.cy+$.hy-tt)/be,re.W/2+($.cx-$.hx-Ne)/_e],n=ce.contentBlur*(1-Ie(0,1,q(y.x)));T(k,"--glass-ride-x",`${(Ne-Te).toFixed(2)}px`,""),T(k,"--glass-ride-y",`${(tt-he).toFixed(2)}px`,""),T(k,"--glass-zoom",`${_e.toFixed(4)} ${be.toFixed(4)}`,""),T(k,"--glass-clip",`inset(${pt.map(o=>`${o.toFixed(1)}px`).join(" ")} round ${($.r/_e).toFixed(1)}px / ${($.r/be).toFixed(1)}px)`,""),T(k,"--glass-soft",aa(n,2),"")},sn=(x,T,k,F,$=0)=>{let re=T.a.height*T.sc/Qo;return{width:x.W,height:x.H,unit:re,cx:T.body.cx-x.L,cy:T.body.cy-x.T,hx:T.body.hx,hy:T.body.hy,radius:999,bodyX:0,blob:T.blob,bevel:Qo*.42,shadow:.12*Q(.55,1,T.t),shadowSoftness:34*Q(.6,1,T.t),shadowOffset:22*Q(.5,1,T.t),strength:1-$,tune:{bendCurve:Q(1.6,it.bendCurve,$),bendDepth:Q(1,it.bendDepth,$),saturation:Q(1,it.saturation,$),frostEdge:it.frostEdge,fresnel:1-$},color:$>0?Po(St,J,$):St,border:$>0?te?[0,0,0]:[1,1,1]:void 0,borderAlpha:$>0?$*(te?jt.alpha:jt.darkAlpha):void 0,borderWidth:$>0?jt.width:void 0,surface:dt,edgeClear:.2,cursorLight:$<.5,glow:T.lit&&(T.blob&&!T.parted&&T.lit.blob?{...T.lit,halo:{around:"blob",amount:T.out*T.lit.spill}}:T.lit),refraction:{paint:V=>{let ee=Do(dt),_e=ee!==k.fill;k.fill=ee,V.fillStyle=ee,V.fillRect(0,0,x.W,x.H);let be=V.canvas,Te=`${be.width}:${be.height}:${x.L}:${x.T}:${Math.round(scrollX)}:${Math.round(scrollY)}`,he=performance.now();k.ctx||(k.ctx=k.canvas.getContext("2d"));let Ne={left:x.L,top:x.T,right:x.L+x.W,bottom:x.T+x.H},tt=k.rigid&&k.size===`${be.width}:${be.height}`&&Math.abs(x.L-k.left+scrollX-k.sx)<.05&&Math.abs(x.T-k.top+scrollY-k.sy)<.05&&!k.pinned.some(u=>{let d=u.getBoundingClientRect();return d.width>0&&d.height>0&&d.right>Ne.left&&d.left<Ne.right&&d.bottom>Ne.top&&d.top<Ne.bottom}),pt=he-k.at>120,n=tt&&k.scrolled;k.scrolled=!1;let o=!!k.ctx&&(k.stale||Te!==k.key&&!tt||!We&&pt&&!n);if(clearTimeout(k.timer),k.timer=0,n&&pt&&!o&&!We&&ts(u=>k.timer=u,()=>{k.stale=!0,E&&(E.repaint=!0),A&&(A.repaint=!0),R?.wake()}),k.ctx&&o){k.stale=!1,k.key=Te,k.at=he,k.size=`${be.width}:${be.height}`,k.left=x.L,k.top=x.T,k.sx=scrollX,k.sy=scrollY,(k.canvas.width!==be.width||k.canvas.height!==be.height)&&(k.canvas.width=be.width,k.canvas.height=be.height),k.ctx.setTransform(1,0,0,1,0,0),k.ctx.clearRect(0,0,be.width,be.height),k.ctx.setTransform(V.getTransform());let u={pinned:[],touched:!1,loose:!1};Jn(k.ctx,document.body,{origin:{left:x.L,top:x.T},region:Ne,skip:d=>d===c||d===i||d.hasAttribute("data-glass-skip"),onStale:()=>{k.stale=!0,F()},found:u}),k.pinned=u.pinned,k.rigid=!u.loose&&!u.touched}return V.save(),V.setTransform(1,0,0,1,0,0),V.drawImage(k.canvas,0,0),V.restore(),o||_e},refract:44,magnify:0,dispersion:Q(.12,0,$),blurCenter:.35,blurEdge:2.2,frost:Q(D,de,$),blur:it.blur*$,blurMix:it.frostMix},screenX:T.body.cx,screenY:T.body.cy}},Tn=(x,T)=>({height:T,paint:(k,F)=>{Fn(k,document.body,{left:x.L,top:x.T,width:x.W,height:x.H},F,{skip:$=>$===c||$===i||$.hasAttribute("data-glass-skip"),onStale:Ve})}}),Ln=(x,T)=>x.grow&&x.blob?{cx:x.grow.cx-T.L,cy:x.grow.cy-T.T,hx:x.grow.hx,hy:x.grow.hy,radius:x.grow.r,blob:void 0,glow:x.lit&&{...x.lit,x:x.lit.x-x.blob.x,y:x.lit.y-x.blob.y,halo:void 0},screenX:x.grow.cx,screenY:x.grow.cy}:null,Qt=()=>{if(!c||!R)return;let x=R.resolveColor(Gn(c.parentElement));dt=[x[0],x[1],x[2]];let T=.2126*x[0]+.7152*x[1]+.0722*x[2]>.5;if(St=T?[1,1,1]:[0,0,0],D=Zo,de=T?it.tint:it.darkTint,J=T?[1,1,1]:it.dark,"glassFill"in c.dataset){let F="glassReady"in c.dataset;F&&delete c.dataset.glassReady;let $=R.resolveColor(getComputedStyle(c).backgroundColor);F&&(c.dataset.glassReady=""),$[3]>.02&&(St=[$[0],$[1],$[2]],D=1,de=ns,J=St,T=.2126*St[0]+.7152*St[1]+.0722*St[2]>.5)}te=T;let k=T?"light":"dark";if(c.dataset.glassTone!==k&&(c.dataset.glassTone=k),i){i.dataset.glassTone!==k&&(i.dataset.glassTone=k),ve=parseFloat(getComputedStyle(i).borderTopLeftRadius)||24;let F=`${c.offsetWidth}px`;e&&i.style.width!==F&&(i.style.width=F)}},_n=x=>{let T=x?.parentElement,k=x?.getContext("2d");if(R=Mn(),!x||!T||!k||!R)return()=>{};let F=R;c=T,T.dataset.glassAnchor="",m&&(T.dataset.glassTempo=m);let $=sa(),re=[$],V=(r,w)=>{let b=Re()?1:0,_=!!Ct();if(w)return B.x=H.x=y.x=ie.x=b,B.v=H.v=y.v=ie.v=C.x=C.v=z.x=z.v=0,ct=!1,He(b,r,!0),ze=[],Xe=null,b||ye(),We=!1;if(b&&B.x===0&&!ut){!ot&&!P&&l.x<.08&&nn(void 0,void 0,1,!1,!0);for(let Z of[...re,Zt])Z&&(Z.stale=!0);ze=[],Ot=0}if(p){if(ut=!!b,b&&!_)return We=!0;let Z=b?{omega:2*Math.PI/Math.max(f()?yn.menu.open:Je.open,.05),zeta:1-q(Je.openBounce,0,.95)}:{omega:2*Math.PI/Math.max(f()?yn.menu.close:Je.close,.05),zeta:1-q(Je.closeBounce,0,.95)};return We=Fe(B,b,Z,r),He(b,r,!1),!b&&B.x<=.012&&Math.abs(B.v)<=.15?(B.x=B.v=0,ge||(ge=!0,He(0,r,!0),ye(),Ve()),We=!1):ge=!1,We}if(f()){let Z=h?yn.morph:yn.stretch;r*=b?Z.open:Z.close}if(b)G=0,ct=!1;else if(h&&Xe===null&&B.x>.004&&G<ce.closeDelay)return G+=r,We=!0;let L=h&&ce.closeSoft>.5;if(!b&&Xe===null&&ze.length>1&&B.x>.004&&!L){let Z=(i?.querySelectorAll(uo).length??0)*Oe.itemsGap+Oe.itemsFade,ae=ze.length-1,me=Se=>h?Math.abs(Se.open-1)<.012&&Math.abs(Se.cross-1)<.012&&Se.calm>.95&&Math.abs(Se.rc)<.01&&Se.drop>.995:Se.open>=.995&&Se.bridge<=.02&&Se.reveal>=Z;for(;ae>0&&me(ze[ae]);)ae--;Xe=ze[Math.min(ae+1,ze.length-1)].t}if(b&&Xe!==null){let Z=Xe;ze=ze.filter(ae=>ae.t<=Z),Ot=Z,Xe=null,B.v=H.v=y.v=C.v=z.v=0,ut=B.x>.02}if(Xe!==null){if(Xe-=r*(h?ce.closePace:Oe.closeSpeed/Math.max(Oe.openSpeed,.1)),Xe<=0)return Xe=null,ze=[],B.x=B.v=H.x=H.v=y.x=y.v=ie.x=ie.v=C.x=C.v=z.x=z.v=0,ut=kt=Pt=!1,He(0,r,!0),Ut(),ye(),Ve(),We=ct;let Z=ze.length-2;for(;Z>0&&ze[Z].t>Xe;)Z--;let ae=ze[Z],me=ze[Z+1],Se=q((Xe-ae.t)/Math.max(me.t-ae.t,1e-4));return B.x=Q(ae.open,me.open,Se),C.x=Q(ae.bridge,me.bridge,Se),z.x=Q(ae.rc,me.rc,Se),H.x=Q(ae.cross,me.cross,Se),y.x=Q(ae.calm,me.calm,Se),ie.x=Q(ae.drop,me.drop,Se),ie.v=0,B.v=H.v=y.v=C.v=z.v=0,kt=ae.snapped,Pt=at,He(0,r,!1,Q(ae.reveal,me.reveal,Se)),We=!0}if(h){let Z={omega:L?ce.closeSpeed:ce.openSpeed*1.5,zeta:1},ae=Math.max(ce.weight,.1);b&&!ut&&(ut=!0,B.x>.02?U=Math.max(ce.openDelay,ce.dropDelay):(U=0,z.v+=ce.kick/ae)),b||(ut=!1);let me=b===1&&U<ce.openDelay;b&&(U+=r);let Se=me||Fe(B,b,b?{omega:ce.openSpeed,zeta:ce.openDamping}:Z,r),rt=me||Fe(H,b,b?{omega:ce.crossSpeed,zeta:ce.crossDamping}:Z,r),pe=me||Fe(y,b,b?{omega:ce.calmSpeed,zeta:1}:Z,r),qe=b===1&&U>=ce.dropDelay,gt=b===1&&!qe||Fe(ie,qe?1:b,b?{omega:ce.dropSpeed,zeta:Math.min(ce.dropDamping,1)}:Z,r),nt=Fe(z,0,b||ct?{omega:ce.swingSpeed/Math.sqrt(ae),zeta:Math.min(ce.swingDamping,.999)}:Z,r);return nt&&Math.abs(z.x)<.006&&Math.abs(z.v)<.02&&(z.x=z.v=0,nt=!1),He(b,r,!1),!b&&Math.max(B.x,H.x,y.x)<.004?((B.x||H.x||y.x)&&(Ut(),nt=ct),B.x=B.v=H.x=H.v=y.x=y.v=ie.x=ie.v=0,nt||(z.x=z.v=0,ct=!1),(ct||!ge)&&(ye(),Ve()),ge=!ct,We=ct):(ge=!1,We=Se||rt||pe||nt||gt,b&&We&&ze.length<1500&&(Ot+=r,ze.push({t:Ot,open:B.x,bridge:0,rc:z.x,reveal:Pe,snapped:!1,cross:H.x,calm:y.x,drop:ie.x})),We)}let oe=Math.max(Oe.weight,.1),Y=Oe.kick/oe,X=Fe(B,b,b?{omega:Oe.openSpeed,zeta:Oe.openDamping}:{omega:Oe.closeSpeed,zeta:.7},r),we=_&&(b?B.x<Oe.detachAt:!0),ke=Fe(C,we?1:0,we||!b?rs:kt?is:{omega:Oe.snapSpeed,zeta:1},r);b&&!ut&&B.x>.02&&(ut=!0,z.v+=Y*.5),b||(ut=kt=!1),Pt&&!at&&b&&!kt&&(kt=!0,z.v+=Y),!Pt&&at&&!b&&(z.v+=Y*.5),Pt=at;let Ge=Fe(z,0,{omega:Oe.recoilSpeed/Math.sqrt(oe),zeta:Math.min(Oe.recoilDamping,.999)},r);Ge&&Math.abs(z.x)<.006&&Math.abs(z.v)<.02&&(z.x=z.v=0,Ge=!1);let st=He(b,r,!1);return!b&&B.x<.004&&ye(),We=X||ke||Ge||st,b&&We&&ze.length<1500&&(Ot+=r,ze.push({t:Ot,open:B.x,bridge:C.x,rc:z.x,reveal:Pe,snapped:kt,cross:0,calm:0,drop:0})),We},ee={canvas:x,ctx:k,dirty:!0,visible:!1,choices:p,pull:!0,grow:1,step:(r,w)=>{let b=Re(),_=w||b!==O&&Be;O=b;let L=V(r,_);return Un(r,_)||L},lens:r=>{r&&Qt();let w=Sn();if(!w||(Wn(w),w.onPanel||w.grow&&w.parted&&Ht))return null;let{a:b}=w,_=h?Math.ceil(Math.abs(ce.throw)*ce.kick/(Math.sqrt(Math.max(ce.weight,.1))*Math.max(ce.swingSpeed,1))):0,L=Math.ceil(Math.max(0,w.stretch.x-1)*b.width*.5),oe=Math.ceil(Math.max(0,w.stretch.y-1)*b.height*.5),Y={L:Math.floor(b.left-In-L),T:Math.floor(b.top-In-_-oe),W:Math.ceil(b.width+2*(In+L))+1,H:Math.ceil(b.height*1.8+2*(In+oe)+_)+1},X=w.sc*w.stretch.x,we=w.sc*w.stretch.y;lt(x,"transform-origin",`${b.left+b.width/2-Y.L}px ${b.top+b.height/2-Y.T}px`),lt(x,"scale",X===1&&we===1?"":X===we?(1/X).toFixed(6):`${(1/X).toFixed(6)} ${(1/we).toFixed(6)}`);let ke=os;return lt(x,"clip-path",w.c&&Ht&&!w.parted?`inset(${w.seam.top-Y.T-ke}px ${Y.L+Y.W-w.seam.right-ke}px ${Y.T+Y.H-w.seam.bottom-ke}px ${w.seam.left-Y.L-ke}px)`:""),{...sn(Y,w,$,Ve,w.grow?w.card:0),reflection:Tn(Y,b.height),blob:w.parted?void 0:w.blob,...Ln(w,Y),left:Y.L-b.left-w.edge.hostLeft,top:Y.T-b.top-w.edge.hostTop}},drawn:()=>{Ue||(Ue=!0,T.dataset.glassReady="")},lost:()=>{Ue=!1,delete T.dataset.glassReady,ee.grow=1,delete T.dataset.glassMorphing,i&&(i.dataset.glassOff=""),ye()}};E=ee;let _e=()=>T.matches(":disabled, [aria-disabled='true']"),be=r=>{_e()||r.button>0||Kt.has(r)||(ot=!0,nn(r.clientX,r.clientY),Ve())},Te=()=>{ot=!1,Ve()},he=null,Ne=r=>{if(Kt.has(r)||r.button!==0||r.pointerType==="touch"||!(r.target instanceof Element))return;let w=r.target.closest("[aria-haspopup]");!w||!T.contains(w)||w.matches(":disabled, [data-disabled], [aria-disabled='true']")||w.getAttribute("aria-expanded")==="true"||Re()||(r.stopPropagation(),he={id:r.pointerId,control:w},be(r))},tt=r=>{let w=he;if(!w||r.pointerId!==w.id||(he=null,ot=!1,Ve(),r.type!=="pointerup"||!(r.target instanceof Node)||!w.control.contains(r.target)))return;let b=new PointerEvent("pointerdown",{bubbles:!0,cancelable:!0,composed:!0,view:window,pointerId:r.pointerId,pointerType:r.pointerType,isPrimary:r.isPrimary,button:0,buttons:1,pressure:.5,width:r.width,height:r.height,clientX:r.clientX,clientY:r.clientY,screenX:r.screenX,screenY:r.screenY,ctrlKey:r.ctrlKey,shiftKey:r.shiftKey,altKey:r.altKey,metaKey:r.metaKey});Kt.add(b),w.control.dispatchEvent(b),Ve()},pt=r=>{r.pointerType!=="mouse"||_e()||(Qe=!0,Ve())},n=()=>{ot=Qe=!1,Ve()},o=()=>{Be=!0},u=()=>{Be=!1};addEventListener("keydown",o,{capture:!0}),addEventListener("pointerdown",u,{capture:!0}),T.addEventListener("pointerdown",Ne,{capture:!0}),addEventListener("pointerup",tt,{capture:!0}),addEventListener("pointercancel",tt,{capture:!0}),T.addEventListener("pointerdown",be),T.addEventListener("pointerup",Te),T.addEventListener("pointercancel",Te),T.addEventListener("pointerenter",pt),T.addEventListener("pointerleave",n);let d=new IntersectionObserver(([r])=>{ee.visible=r.isIntersecting,Ve()});d.observe(T);let s=new ResizeObserver(Ve);s.observe(T);let g=r=>{if(!(r.target instanceof Element))for(let w of[...re,Zt])w&&(w.scrolled=!0);E&&(E.repaint=!0),A&&(A.repaint=!0),F.wake()};return addEventListener("scroll",g,{passive:!0,capture:!0}),F.add(ee),()=>{removeEventListener("keydown",o,{capture:!0}),removeEventListener("pointerdown",u,{capture:!0}),T.removeEventListener("pointerdown",Ne,{capture:!0}),removeEventListener("pointerup",tt,{capture:!0}),removeEventListener("pointercancel",tt,{capture:!0}),T.removeEventListener("pointerdown",be),T.removeEventListener("pointerup",Te),T.removeEventListener("pointercancel",Te),T.removeEventListener("pointerenter",pt),T.removeEventListener("pointerleave",n);for(let r of["--glass-sway-y","--glass-sway-sx","--glass-sway-sy","--glass-label","--glass-label-blur","--glass-lit"])T.style.removeProperty(r);delete T.dataset.glassAnchor,delete T.dataset.glassMorphing,fe(""),ot=Qe=!1,F.remove(ee),k.clearRect(0,0,x.width,x.height),d.disconnect(),s.disconnect(),removeEventListener("scroll",g,{capture:!0});for(let r of re)clearTimeout(r.timer);delete T.dataset.glassReady,delete T.dataset.glassTone,E=null,c=null}},Zt=null;return{setTrigger:_n,setPanel:(x,T,k)=>{let F=x?.parentElement,$=x?.getContext("2d");if(!x||!F||!$)return()=>{};let re=Mn();if(!re)return F.dataset.glassOff="",()=>{};R=re,i=F,v=T;let V=Zt=sa(),ee={canvas:x,ctx:$,dirty:!0,visible:F.hasAttribute("data-open"),choices:p,step:()=>We,lens:n=>{n&&Qt();let o=Sn();if(!o?.c||o.t<.004&&!Re())return Ht=!1,null;let{a:u,c:d}=o,s=Math.floor(Math.min(u.left,d.left)-co),g=h?M*ce.drop:0,r=Math.floor(Math.min(u.top,d.top)-co-Math.max(g,0)),w={L:s,T:r,W:Math.ceil(Math.max(u.right,d.right)+co-s),H:Math.ceil(Math.max(u.bottom,d.bottom)+as+Math.max(-g,0)-r)},b=o.seam.left-s,_=o.seam.top-r;if(lt(x,"clip-path",o.parted||o.morph?"":`path(evenodd,"M0 0H${w.W}V${w.H}H0Z M${b} ${_}H${o.seam.right-s}V${o.seam.bottom-r}H${b}Z")`),k&&o.blob){let Y=o.body.cx+o.blob.x,X=o.body.cy+o.blob.y;lt(k,"inset",`${(X-o.blob.hy-d.top-o.edge.top).toFixed(1)}px ${(d.right-Y-o.blob.hx-o.edge.left).toFixed(1)}px ${(d.bottom-X-o.blob.hy-o.edge.top).toFixed(1)}px ${(Y-o.blob.hx-d.left-o.edge.left).toFixed(1)}px`),lt(k,"border-radius",`${o.blob.r.toFixed(1)}px`),lt(k,"opacity",o.out.toFixed(3))}let L=o.parted&&o.blob&&!o.grow?{cx:o.body.cx+o.blob.x-w.L,cy:o.body.cy+o.blob.y-w.T,hx:o.blob.hx,hy:o.blob.hy,radius:o.blob.r,blob:void 0,glow:o.lit&&o.lit.blob?{...o.lit,x:o.lit.x-o.blob.x,y:o.lit.y-o.blob.y,halo:{around:"body",amount:o.out*o.lit.spill}}:void 0,screenX:o.body.cx+o.blob.x,screenY:o.body.cy+o.blob.y}:{},oe=!o.parted&&!o.morph&&E?E:void 0;return o.grow?{...sn(w,o,V,Ve,o.card),...Ln(o,w),reflection:o.parted?void 0:Tn(w,u.height),lightOf:oe,left:s-d.left-o.edge.left,top:r-d.top-o.edge.top}:{...sn(w,o,V,Ve,o.parted?1:o.morph?o.card:0),...L,lightOf:oe,left:s-d.left-o.edge.left,top:r-d.top-o.edge.top}},drawn:()=>{Ht||(Ht=!0,E&&(E.dirty=!0))},lost:()=>{F.dataset.glassOff=""}};A=ee;let _e=n=>!!n&&!n.matches("[data-disabled], [aria-disabled='true']"),be=n=>{n.button>0||!(n.target instanceof Element)||!_e(n.target.closest(ea))||(nn(n.clientX,n.clientY,1,!0),Ve())},Te=n=>{if(n.key!=="Enter"&&n.key!==" ")return;let o=document.activeElement?.closest(ea)??F.querySelector(`${uo}[data-highlighted]`);if(!_e(o)||!F.contains(o))return;let u=o.getBoundingClientRect();nn(u.left+u.width/2,u.top+u.height/2,1,!0),Ve()};F.addEventListener("pointerdown",be),F.addEventListener("keydown",Te);let he=/--glass-(?:items|out|gap|fade|ride-x|ride-y|zoom|clip|soft)\s*:[^;]*;?\s*/g,Ne=new MutationObserver(n=>{let o=(F.getAttribute("style")??"").replace(he,"");if(n.every(u=>u.attributeName==="style")){n.some(u=>(u.oldValue??"").replace(he,"")!==o)&&(E&&(E.repaint=!0),ee.repaint=!0,re.wake());return}Re()&&(ee.visible=!0),Ve()});Ne.observe(F,{attributes:!0,attributeOldValue:!0,attributeFilter:["data-open","data-closed","data-ending-style","data-side","style"]});let tt=new ResizeObserver(Ve);tt.observe(F);let pt=new IntersectionObserver(([n])=>{ee.visible=n.isIntersecting,Ve()});return pt.observe(F),re.add(ee),Ve(),()=>{re.remove(ee),F.removeEventListener("pointerdown",be),F.removeEventListener("keydown",Te),$.clearRect(0,0,x.width,x.height),Ne.disconnect(),tt.disconnect(),pt.disconnect(),delete F.dataset.glassTone,A=null,clearTimeout(V.timer),Zt=null,Ht=!1,i=null,v=null,Ve()}},setTempo:x=>{m=x,c&&(x?c.dataset.glassTempo=x:delete c.dataset.glassTempo)}}}var ua=new WeakSet,da=!1,mn=null;function ps(){if(da)return;da=!0;let e=document.createElement("style");e.id="liquid-glass-popup-styles",e.textContent=ra+`
`+la,document.head.appendChild(e)}function ha(){let e=window;return window.matchMedia("(prefers-reduced-motion: reduce)").matches||typeof e.sfReduceMotion=="function"&&e.sfReduceMotion()||document.body.classList.contains("power-save-mode")}function fa(e,t,a){let m=Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,t);if(!(!m||!m.get||!m.set))try{Object.defineProperty(e,t,{configurable:!0,get(){return m.get.call(this)},set(f){m.set.call(this,f),a()}})}catch{}}function En(e){if(ua.has(e)||e.multiple||e.size>1||e.dataset.noLiquidSelect==="true")return;ua.add(e),ps();let t=ca(!0,"stretch","top");t.setTempo("quick");let a=document.createElement("div");a.className="lg-select-wrap",e.classList.contains("rm-status-filter")&&a.classList.add("lg-select-compact"),e.classList.contains("imp-map-select")&&a.classList.add("lg-select-compact");let m=document.createElement("button");m.type="button",m.className="lg-select-trigger",m.setAttribute("data-glass-host",""),m.setAttribute("aria-haspopup","listbox"),m.setAttribute("aria-expanded","false"),e.getAttribute("aria-label")&&m.setAttribute("aria-label",e.getAttribute("aria-label"));let f=document.createElement("canvas");f.setAttribute("aria-hidden","true"),f.style.cssText="position:absolute;z-index:-1;max-width:none;pointer-events:none;width:0;height:0;";let h=document.createElement("span");h.className="lg-select-value";let p=document.createElementNS("http://www.w3.org/2000/svg","svg");p.setAttribute("aria-hidden","true"),p.setAttribute("viewBox","0 0 24 24"),p.setAttribute("fill","none"),p.setAttribute("stroke","currentColor"),p.setAttribute("stroke-width","2"),p.setAttribute("stroke-linecap","round"),p.setAttribute("stroke-linejoin","round"),p.setAttribute("class","lg-select-chevron"),p.innerHTML='<path d="m6 9 6 6 6-6" />',m.append(f,h,p),a.appendChild(m),e.classList.add("lg-select-native"),e.setAttribute("tabindex","-1"),e.setAttribute("aria-hidden","true"),e.insertAdjacentElement("afterend",a);let M=t.setTrigger(f),R=()=>{let W=e.options[e.selectedIndex];h.textContent=W&&W.textContent?.trim()||"",m.disabled=e.disabled};R();let c=null,i=null,v=!1,E=0,A=-1,B=()=>{if(!c)return;let W=m.getBoundingClientRect(),l=12,S=260,N=window.innerHeight-W.bottom-l-12,P=W.top-l-12,j=N<Math.min(S,160)&&P>N,se=j?"top":"bottom";c.dataset.side=se,c.style.width=`${Math.max(W.width,140)}px`,c.style.left=`${Math.max(8,Math.min(W.left,window.innerWidth-Math.max(W.width,140)-8))}px`;let ne=c.querySelector('[role="listbox"]'),fe=Math.max(120,Math.min(S,j?P:N));ne&&(ne.style.maxHeight=`${fe}px`),j?(c.style.top="",c.style.bottom=`${window.innerHeight-W.top+l}px`):(c.style.bottom="",c.style.top=`${W.bottom+l}px`)},C=()=>{clearTimeout(E),E=0,i?.(),i=null,c?.remove(),c=null,mn===z&&(mn=null)},z=(W=!1)=>{if(!v&&!c||E&&!W||(v=!1,m.setAttribute("aria-expanded","false"),removeEventListener("pointerdown",H,!0),removeEventListener("keydown",G,!0),removeEventListener("resize",B),removeEventListener("scroll",y,!0),!c))return;if(c.style.pointerEvents="none",W||ha()||c.hasAttribute("data-glass-off")){C();return}delete c.dataset.open,c.dataset.endingStyle="";let l=c.querySelector("[data-glass-hold]");l&&l.addEventListener("animationend",C,{once:!0}),E=window.setTimeout(C,320)},H=W=>{let l=W.target;l&&(m.contains(l)||c?.contains(l)||z())},y=W=>{c&&W.target instanceof Node&&c.contains(W.target)||B()},U=W=>{if(!c)return;let l=[...c.querySelectorAll('[role="option"]')];l.length&&(A=Math.max(0,Math.min(l.length-1,W)),l.forEach((S,N)=>{N===A?(S.dataset.highlighted="",S.scrollIntoView({block:"nearest"})):delete S.dataset.highlighted}))},ie=W=>{let l=e.options[W];if(!l||l.disabled)return;let S=e.selectedIndex!==W;e.selectedIndex=W,R(),S&&e.dispatchEvent(new Event("change",{bubbles:!0})),z(),m.focus()},G=W=>{if(!v||!c)return;let l=[...c.querySelectorAll('[role="option"]')];W.key==="Escape"?(W.preventDefault(),z(),m.focus()):W.key==="ArrowDown"?(W.preventDefault(),U(A+1)):W.key==="ArrowUp"?(W.preventDefault(),U(A-1)):W.key==="Home"?(W.preventDefault(),U(0)):W.key==="End"?(W.preventDefault(),U(l.length-1)):(W.key==="Enter"||W.key===" ")&&(W.preventDefault(),A>=0&&ie(A))},ge=()=>{if(e.disabled||!e.options.length)return;mn&&mn!==z&&mn(),c&&C(),v=!0,mn=z,m.setAttribute("aria-expanded","true");let W=document.createElement("div");W.className="lg-select-popup",W.setAttribute("data-glass-popup",""),W.setAttribute("data-glass-skip",""),ha()&&W.setAttribute("data-glass-off","");let l=document.createElement("canvas");l.setAttribute("aria-hidden","true"),l.style.cssText="position:absolute;z-index:-1;max-width:none;pointer-events:none;width:0;height:0;";let S=document.createElement("span");S.setAttribute("aria-hidden","true"),S.setAttribute("data-glass-hold","");let N=document.createElement("span");N.setAttribute("aria-hidden","true"),N.setAttribute("data-glass-card-shadow","");let P=document.createElement("div");P.className="lg-select-list",P.setAttribute("role","listbox"),Array.from(e.options).forEach((se,ne)=>{let fe=document.createElement("div");fe.className="lg-select-item",fe.setAttribute("role","option"),fe.style.setProperty("--glass-i",String(ne)),fe.textContent=se.textContent?.trim()||"",se.disabled&&(fe.dataset.disabled="",fe.setAttribute("aria-disabled","true")),ne===e.selectedIndex&&(fe.dataset.selected="",fe.setAttribute("aria-selected","true")),fe.addEventListener("pointerenter",()=>U(ne)),fe.addEventListener("click",I=>{I.preventDefault(),I.stopPropagation(),ie(ne)}),P.appendChild(fe)}),W.append(l,S,N,P),c=W,document.body.appendChild(W),B(),W.hasAttribute("data-glass-off")||(i=t.setPanel(l,S,N)),W.dataset.open="",A=Math.max(0,e.selectedIndex),U(A),addEventListener("pointerdown",H,!0),addEventListener("keydown",G,!0),addEventListener("resize",B),addEventListener("scroll",y,!0)};m.addEventListener("click",W=>{W.preventDefault(),W.stopPropagation(),v?z():ge()}),m.addEventListener("keydown",W=>{(W.key==="ArrowDown"||W.key==="ArrowUp"||W.key==="Enter"||W.key===" ")&&(v||(W.preventDefault(),ge()))}),fa(e,"value",R),fa(e,"selectedIndex",R),e.addEventListener("change",R);let Le=new MutationObserver(()=>{R()});Le.observe(e,{childList:!0,subtree:!0,attributes:!0,characterData:!0});let xe=()=>{document.body.contains(e)||(z(!0),M(),Le.disconnect(),a.remove())},Me=new MutationObserver(xe);e.parentElement&&Me.observe(e.parentElement,{childList:!0})}function mo(){document.querySelectorAll("select").forEach(En),new MutationObserver(t=>{for(let a of t)for(let m of a.addedNodes)m instanceof Element&&(m instanceof HTMLSelectElement?En(m):m.querySelectorAll("select").forEach(En))}).observe(document.body,{childList:!0,subtree:!0})}var pa=window;pa.LiquidGlassSwitch={init:io,upgrade:ro};pa.LiquidGlassSelect={init:mo,upgrade:En};var ma=()=>{io(),mo()};document.readyState==="loading"?document.addEventListener("DOMContentLoaded",ma,{once:!0}):ma();})();
