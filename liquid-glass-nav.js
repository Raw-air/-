(()=>{var Mn=e=>!!e&&e!=="transparent"&&!/rgba\(.*,\s*0\)$/.test(e)&&!/\/\s*0\)$/.test(e);function tn(e,t){let s=[],p=0,d=0;for(let u=0;u<e.length;u++){let f=e[u];f==="("?p++:f===")"?p--:f===t&&p===0&&(s.push(e.slice(d,u)),d=u+1)}return s.push(e.slice(d)),s.map(u=>u.trim()).filter(Boolean)}var En=(e,t)=>e.endsWith("%")?t*parseFloat(e)/100:parseFloat(e)||0;function mn(e,t){if(!e)return t/2;let s=/^calc\(([-\d.]+)% ([+-]) ([\d.]+)px\)$/.exec(e);return s?t*Number(s[1])/100+(s[2]==="-"?-1:1)*Number(s[3]):/^-?[\d.]/.test(e)?En(e,t):e==="left"||e==="top"?0:e==="right"||e==="bottom"?t:t/2}function io(e,t,s){let[p,d,u,f]=tn(e," ");return f?[p==="right"?t-mn(d,t):mn(d,t),u==="bottom"?s-mn(f,s):mn(f,s)]:((p==="top"||p==="bottom"||d==="left"||d==="right")&&([p,d]=[d,p]),[mn(p,t),mn(d,s)])}var Do=new WeakMap;function pn(e,t=""){let s=Do.get(e);if(s&&s.key===t)return s.ok;let p=!1;try{let d=document.createElement("canvas");d.width=d.height=1;let u=d.getContext("2d",{willReadFrequently:!0});u&&(u.drawImage(e,0,0,1,1),u.getImageData(0,0,1,1),p=!0)}catch{}return Do.set(e,{key:t,ok:p}),p}var ao=new WeakMap;function lo(e,t){if(e.complete)return e.naturalWidth>0;if(!t)return!1;let s=ao.get(e);if(!s){let p=s=new Set;ao.set(e,p),e.addEventListener("load",()=>{ao.delete(e),p.forEach(d=>d())},{once:!0})}return s.add(t),!1}var zs=e=>{try{let t=new URL(e,location.href);return t.protocol==="data:"||t.protocol==="blob:"||t.origin===location.origin}catch{return!1}},In=new Map;function Wo(e){let t=In.get(e);return t||(In.size>200&&In.clear(),t=new Image,zs(e)||(t.crossOrigin="anonymous"),t.decoding="async",t.src=e,In.set(e,t)),t}function Oo(e,t,s,p,d,u,f){let E=f.objectFit,R=d.w,i=d.h;if(E!=="fill"){let F=Math.min(d.w/s,d.h/p),T=E==="cover"?Math.max(d.w/s,d.h/p):E==="none"?1:E==="scale-down"?Math.min(1,F):F;R=s*T,i=p*T}let[a,y]=io(f.objectPosition,d.w-R,d.h-i),M=u>0||R>d.w+.5||i>d.h+.5;M&&(e.save(),e.beginPath(),e.roundRect(d.x,d.y,d.w,d.h,u),e.clip()),e.drawImage(t,d.x+a,d.y+y,R,i),M&&e.restore()}var Go=new WeakMap,Ho=!1;function Us(e,t,s,p,d,u){if(Ho)return;let f=`${s}|${u}|${Math.round(p.w)}x${Math.round(p.h)}`,E=Go.get(t);if(!E||E.key!==f){let R=t.cloneNode(!0),i=[t,...t.querySelectorAll("*")],a=[R,...R.querySelectorAll("*")];i.forEach((M,F)=>{let T=getComputedStyle(M),N=a[F];N.removeAttribute("class"),N.style.fill=T.fill,N.style.stroke=T.stroke,N.style.animation="none"}),R.setAttribute("xmlns","http://www.w3.org/2000/svg"),R.setAttribute("width",String(p.w)),R.setAttribute("height",String(p.h)),R.style.color=s;let y=new Image;y.src=`data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(R))}`,E={key:f,image:y},Go.set(t,E)}lo(E.image,d)&&(pn(E.image)?e.drawImage(E.image,p.x,p.y,p.w,p.h):Ho=!0)}function Io(e,t){let s=[];for(let p of e){let d=tn(p," "),u=[];for(;d.length&&/^-?[\d.]+(%|px)$/.test(d[d.length-1]);)u.unshift(d.pop());if(!d.length)continue;let f=d.join(" ").replace(/currentcolor/gi,t);u.length||s.push({color:f,at:null,px:!1});for(let E of u)s.push({color:f,at:parseFloat(E),px:E.endsWith("px")})}return s.length>1?s:null}function Ws(e,t){let s=/^url\((['"]?)(.*)\1\)$/.exec(e);if(s)return{kind:"url",src:s[2]};let p=/^(repeating-)?(linear|radial)-gradient\(([\s\S]*)\)$/.exec(e);if(!p)return null;let d=!!p[1],u=tn(p[3],","),f=u[0]??"",E=f.replace(/\bin\s+[\w-]+(\s+\w+\s+hue)?/i,"").trim(),R=E===""&&f!=="";if(p[2]==="linear"){let T=Math.PI,N="",z=R;if(/^to\s/.test(E)){let S=/top/.test(E)?"t":/bottom/.test(E)?"b":"",U=/left/.test(E)?"l":/right/.test(E)?"r":"";S&&U?N=S+U:T={t:0,r:Math.PI/2,b:Math.PI,l:Math.PI*1.5}[S||U]??Math.PI,z=!0}else if(/^-?[\d.]+(deg|grad|rad|turn)$/.test(E)){let S=parseFloat(E);T=E.endsWith("turn")?S*Math.PI*2:E.endsWith("grad")?S*Math.PI/200:E.endsWith("rad")?S:S*Math.PI/180,z=!0}let D=Io(z?u.slice(1):u,t);return D&&{kind:"linear",repeating:d,stops:D,angle:T,corner:N}}let i=R||/^(circle|ellipse|closest-|farthest-|at\s|-?[\d.]+(px|%))/.test(E),[a="",y="center"]=i?E.split(/\s*\bat\s+/):[],M=a.match(/-?[\d.]+(px|%)/g)??[],F=Io(i?u.slice(1):u,t);return F&&{kind:"radial",repeating:d,stops:F,circle:/circle/.test(a)||M.length===1,extent:/(closest|farthest)-(side|corner)/.exec(a)?.[0]??"farthest-corner",size:M,at:y}}var Nn=new Map;function _s(e){let t=e.backgroundImage,s=/currentcolor/i.test(t)?`${t}|${e.color}`:t,p=Nn.get(s);return p||(Nn.size>300&&Nn.clear(),p=tn(t,",").map(d=>Ws(d,e.color)),Nn.set(s,p)),p}function No(e){let t=/^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)/.exec(e);if(t)return`rgba(${t[1]}, ${t[2]}, ${t[3]}, 0)`;let s=/^([a-z-]+\([^/)]+?)\s*(\/[^)]*)?\)$/.exec(e);return s?`${s[1]} / 0)`:e}function zo(e,t,s,p=1){let d=e.map(a=>a.at===null?null:a.px?a.at/Math.max(t,1e-6):a.at/100);d[0]===null&&(d[0]=0),d[d.length-1]===null&&(d[d.length-1]=1);for(let a=1;a<d.length;a++){if(d[a]===null){let y=a;for(;d[y]===null;)y++;let M=d[a-1],F=Math.max(d[y],M);for(let T=a;T<y;T++)d[T]=M+(F-M)*(T-a+1)/(y-a+1)}d[a]=Math.max(d[a],d[a-1])}let u=[];e.forEach((a,y)=>{let M=d[y],F=e[y-1],T=e[y+1],N=!Mn(a.color),z=N&&!!F&&Mn(F.color),D=N&&!!T&&Mn(T.color);z&&u.push([M,No(F.color)]),D&&u.push([M,No(T.color)]),!z&&!D&&u.push([M,a.color])});let f=u[0][0],E=u[u.length-1][0],R=E-f;if(s&&R>1e-4){let a=Math.floor(-f/R),y=Math.ceil((p-f)/R)-a;if(y>200)return null;let M=u;u=[];for(let F=a;F<a+y;F++)for(let[T,N]of M)u.push([T+F*R,N]);f+=a*R,E=f+y*R}let i=Math.max(E-f,.02/Math.max(t,1e-6));return{from:f,to:f+i,stops:u.map(([a,y])=>[Math.min(1,Math.max(0,(a-f)/i)),y])}}function Xs(e,t,s,p){if(t.kind==="linear"){let T=t.angle;if(t.corner){let ae=Math.atan2(p,s);T={tr:ae,br:Math.PI-ae,bl:Math.PI+ae,tl:-ae}[t.corner]??ae}let N=Math.sin(T),z=Math.cos(T),D=Math.abs(s*N)+Math.abs(p*z),S=zo(t.stops,D,t.repeating);if(!S)return;let U=ae=>s/2+N*D*(ae-.5),se=ae=>p/2-z*D*(ae-.5),G=e.createLinearGradient(U(S.from),se(S.from),U(S.to),se(S.to));for(let[ae,Te]of S.stops)G.addColorStop(ae,Te);e.fillStyle=G,e.fillRect(0,0,s,p);return}let[d,u]=io(t.at,s,p),f=[Math.abs(d),Math.abs(s-d)],E=[Math.abs(u),Math.abs(p-u)],R=t.extent.startsWith("closest")?Math.min:Math.max,i=R(...f),a=R(...E);if(t.size.length?(i=En(t.size[0],s),a=t.size[1]?En(t.size[1],p):i):t.circle?i=a=t.extent.endsWith("corner")?Math.hypot(i,a):R(i,a):t.extent.endsWith("corner")&&(i*=Math.SQRT2,a*=Math.SQRT2),i<.01||a<.01)return;let y=zo(t.stops,i,t.repeating,Math.hypot(Math.max(...f)/i,Math.max(...E)/a));if(!y)return;let M=Math.max(0,i*y.from),F=e.createRadialGradient(0,0,M,0,0,Math.max(i*y.to,M+.001));for(let[T,N]of y.stops)F.addColorStop(T,N);e.save(),e.translate(d,u),e.scale(1,a/i),e.fillStyle=F,e.fillRect(-d,-u*i/a,s,p*i/a),e.restore()}function $s(e,t,s,p,d){let u=_s(t),f=tn(t.backgroundSize,","),E=tn(t.backgroundPosition,","),R=tn(t.backgroundRepeat,",");for(let i=u.length-1;i>=0;i--){let a=u[i];if(!a)continue;let y=null,M=s.w,F=s.h;if(a.kind==="url"){if(y=Wo(a.src),!lo(y,d)||!pn(y))continue;M=y.naturalWidth,F=y.naturalHeight}let T=f[i%f.length]??"auto";if(T==="cover"||T==="contain"){let g=(T==="cover"?Math.max:Math.min)(s.w/M,s.h/F);M*=g,F*=g}else{let[g="auto",A="auto"]=tn(T," "),L=M/F;g!=="auto"&&(M=En(g,s.w)),A!=="auto"&&(F=En(A,s.h)),y&&g!=="auto"&&A==="auto"&&(F=M/L),y&&g==="auto"&&A!=="auto"&&(M=F*L)}if(!(M>=.5&&F>=.5))continue;let[N,z]=io(E[i%E.length]??"0% 0%",s.w-M,s.h-F),D=R[i%R.length]??"repeat",[S,U=S]=D.split(" "),se=D!=="repeat-y"&&S!=="no-repeat",G=D!=="repeat-x"&&U!=="no-repeat",ae=s.x+N,Te=s.y+z,he=se?Math.floor((p.x-ae)/M):0,be=se?Math.floor((p.x+p.w-ae-.01)/M):0,we=G?Math.floor((p.y-Te)/F):0,c=G?Math.floor((p.y+p.h-Te-.01)/F):0;if(!((be-he+1)*(c-we+1)>400))try{for(let g=we;g<=c;g++)for(let A=he;A<=be;A++)e.save(),e.translate(ae+A*M,Te+g*F),y?e.drawImage(y,0,0,M,F):Xs(e,a,M,F),e.restore()}catch{e.restore()}}}function qs(e,t,s,p,d,u,f,E){let R=t.textContent??"",i=R.replace(/\s+/g," ").trim();if(!i)return;E.selectNodeContents(t);let a=[...E.getClientRects()].filter(U=>U.width>.5);if(!a.some(f))return;let y=s.textTransform;y==="uppercase"?i=i.toLocaleUpperCase(u):y==="lowercase"?i=i.toLocaleLowerCase(u):y==="capitalize"&&(i=i.replace(/(^|\s)(\S)/g,(U,se,G)=>se+G.toUpperCase()));let M=s.direction==="rtl";e.font=`${s.fontStyle} ${s.fontWeight} ${s.fontSize} ${s.fontFamily}`,"letterSpacing"in e&&(e.letterSpacing=s.letterSpacing==="normal"?"0px":s.letterSpacing),e.direction=M?"rtl":"ltr",e.textAlign="left",e.fillStyle=s.color,e.textBaseline="alphabetic";let F=e.measureText("Hg\u0130\u015F"),T=F.fontBoundingBoxAscent,N=F.fontBoundingBoxDescent,z=e.measureText(" ").width,D=i.split(" "),S=0;a.forEach((U,se)=>{let G="";if(se===a.length-1)G=D.slice(S).join(" ");else for(;S<D.length;){let he=G?`${G} ${D[S]}`:D[S];if(G&&e.measureText(he).width>U.width+1)break;G=he,S++}if(!G||!f(U))return;let ae=se===0&&!M&&/^\s/.test(R)&&U.width-e.measureText(G).width>z*.5?z:0,Te=U.top-d+(U.height-(T+N))/2+T;e.fillText(G,U.left-p+ae,Te)})}var _t;function Vs(e,t,s,p){let d=e.getTransform(),u=d.a,f=d.d,E=Math.max(0,Math.floor(t.x*u+d.e)),R=Math.max(0,Math.floor(t.y*f+d.f)),i=Math.min(e.canvas.width,Math.ceil((t.x+t.w)*u+d.e))-E,a=Math.min(e.canvas.height,Math.ceil((t.y+t.h)*f+d.f))-R;if(i<1||a<1)return;let y=Math.ceil(p*u*3);_t??(_t=document.createElement("canvas")),_t.width=i+2*y,_t.height=a+2*y;let M=_t.getContext("2d");M&&(M.imageSmoothingEnabled=!1,M.drawImage(e.canvas,E,R,i,a,y,y,i,a),M.drawImage(_t,y,y,1,a,0,y,y,a),M.drawImage(_t,y+i-1,y,1,a,y+i,y,y,a),M.drawImage(_t,0,y,i+2*y,1,0,0,i+2*y,y),M.drawImage(_t,0,y+a-1,i+2*y,1,0,y+a,i+2*y,y),e.save(),e.beginPath(),e.roundRect(t.x,t.y,t.w,t.h,s),e.clip(),e.setTransform(1,0,0,1,0,0),e.globalAlpha=1,e.clearRect(E,R,i,a),e.filter=`blur(${p*u}px)`,e.drawImage(_t,E-y,R-y),e.restore())}function Ys(e,t){let s=e.position!=="static",p=(s||t)&&e.zIndex!=="auto"&&parseInt(e.zIndex,10)||0;return p?[p<0?0:3,p]:[s||e.opacity!=="1"||e.transform!=="none"||e.filter!=="none"||e.isolation==="isolate"||(e.backdropFilter||"none")!=="none"?2:1,0]}function Ks(e,t){if(!e||e==="none")return null;let s=/^path\((?:[a-z-]+\s*,\s*)?["'](.*)["']\)$/s.exec(e);if(s){let N=new Path2D;return N.addPath(new Path2D(s[1]),new DOMMatrix().translate(t.x,t.y)),N}let p=/^inset\((.*)\)$/s.exec(e);if(!p)return null;let[d,u=""]=p[1].split(/\s+round\s+/),f=(N,z)=>N.endsWith("%")?parseFloat(N)/100*z:parseFloat(N)||0,E=d.trim().split(/\s+/),R=f(E[0],t.h),i=f(E[1]??E[0],t.w),a=f(E[2]??E[0],t.h),y=f(E[3]??E[1]??E[0],t.w),M=Math.max(0,t.w-y-i),F=Math.max(0,t.h-R-a),T=new Path2D;return T.roundRect(t.x+y,t.y+R,M,F,Math.min(u?f(u.trim().split(/\s+/)[0],Math.min(M,F)):0,M/2,F/2)),T}var Uo=e=>e.width<=0||e.height<=0||e.width<=1&&e.height<=1,ro;function js(e){if(ro?.of===e)return ro.is;let t;try{t=Intl.getCanonicalLocales(e)[0]}catch{}return ro={of:e,is:t},t}function co(e,t,s){let{origin:p,region:d,pinnedIn:u,skip:f,onStale:E,cacheKey:R=document.documentElement.className,found:i}=s,a=p.left,y=p.top,M=[],F=S=>!d||S.right>d.left&&S.left<d.right&&S.bottom>d.top&&S.top<d.bottom,T=js(document.documentElement.lang),N=document.createRange(),z=(S,U,se=!1,G=getComputedStyle(S),ae)=>{if(f?.(S)||G.display==="none"||G.visibility==="hidden")return;let Te=U*Number(G.opacity);if(Te<.01)return;if(!se&&S!==t&&(G.position==="fixed"||G.position==="sticky")){M.push({element:S,opacity:U}),i?.pinned.push(S);return}let he=()=>{let g=/flex|grid/.test(G.display),A=[];for(let L of S.childNodes){if(!(L instanceof Element)){A.push({node:L,childStyle:null,layer:1,z:0});continue}let W=getComputedStyle(L),J;if(W.position!=="fixed"&&W.position!=="sticky"&&W.display!=="contents"&&(J=L.getBoundingClientRect(),Uo(J)||!F(J)))continue;let[ee,ge]=Ys(W,g);A.push({node:L,childStyle:W,layer:ee,z:ge,rect:J})}A.sort((L,W)=>L.layer-W.layer||L.z-W.z);for(let{node:L,childStyle:W,rect:J}of A)W?z(L,Te,!1,W,J):L.nodeType===Node.TEXT_NODE&&(e.globalAlpha=Te,qs(e,L,G,a,y,T,F,N))};if(G.display==="contents"){he();return}let be=ae??S.getBoundingClientRect();if(Uo(be)||!F(be))return;if(i){if(se)i.touched=!0;else if(!i.loose){let g=S.style;i.loose=G.animationName!=="none"||G.backgroundImage!=="none"&&G.backgroundAttachment.includes("fixed")||!!g&&!!(g.transform||g.translate||g.rotate||g.scale)}}let we={x:be.left-a,y:be.top-y,w:be.width,h:be.height},c=Ks(G.clipPath,we);c&&(e.save(),e.clip(c));try{D(S,G,be,we,Te,he)}finally{c&&e.restore()}},D=(S,U,se,G,ae,Te)=>{let he=Math.min(parseFloat(U.borderTopLeftRadius)||0,se.width/2,se.height/2),be=/blur\(([\d.]+)px\)/.exec(U.backdropFilter);be&&Vs(e,G,he,Number(be[1])),e.globalAlpha=ae;let we=U.backgroundClip!=="text";if(we&&Mn(U.backgroundColor)&&(e.beginPath(),e.roundRect(G.x,G.y,G.w,G.h,he),e.fillStyle=U.backgroundColor,e.fill()),we&&U.backgroundImage!=="none"){let A={...G};d&&(A.x=Math.max(G.x,d.left-a),A.y=Math.max(G.y,d.top-y),A.w=Math.min(G.x+G.w,d.right-a)-A.x,A.h=Math.min(G.y+G.h,d.bottom-y)-A.y);let L=U.backgroundAttachment.includes("fixed")?{x:-a,y:-y,w:innerWidth,h:innerHeight}:G;e.save(),e.beginPath(),e.roundRect(G.x,G.y,G.w,G.h,he),e.clip(),$s(e,U,L,A,E),e.restore()}let c=parseFloat(U.borderTopWidth)||0;if(c>0&&U.borderTopStyle!=="none"&&Mn(U.borderTopColor)&&(e.beginPath(),e.roundRect(G.x+c/2,G.y+c/2,G.w-c,G.h-c,Math.max(0,he-c/2)),e.lineWidth=c,e.strokeStyle=U.borderTopColor,e.setLineDash(U.borderTopStyle==="dashed"?[4,3]:[]),e.stroke(),e.setLineDash([])),S instanceof SVGSVGElement){Us(e,S,U.color,G,E,R);return}if(S instanceof HTMLCanvasElement){S.width&&S.height&&pn(S)&&e.drawImage(S,G.x,G.y,G.w,G.h);return}if(S instanceof HTMLImageElement){let A=S.currentSrc||S.src;if(!A)return;let L=S.complete&&S.naturalWidth&&pn(S,A)?S:Wo(A);lo(L,E)&&pn(L,A)&&Oo(e,L,L.naturalWidth,L.naturalHeight,G,he,U);return}if(S instanceof HTMLVideoElement){S.readyState>=2&&S.videoWidth&&pn(S,S.currentSrc)&&Oo(e,S,S.videoWidth,S.videoHeight,G,he,U);return}let g=S!==t&&U.overflow!=="visible"&&S!==document.body&&S!==document.documentElement;g&&(e.save(),e.beginPath(),e.roundRect(G.x,G.y,G.w,G.h,he),e.clip()),Te(),g&&e.restore()};z(t,1);for(let S=0;S<M.length;S++){if(u){let U=M[S].element.getBoundingClientRect();if(!(U.right>u.left&&U.left<u.right&&U.bottom>u.top&&U.top<u.bottom))continue}z(M[S].element,M[S].opacity,!0)}e.globalAlpha=1}function zn(e,t,s,p,d){co(e,t,{...d,origin:s,region:{left:s.left-p,top:s.top-p,right:s.left+s.width+p,bottom:s.top+s.height+p}})}function Be(e,t,{omega:s,zeta:p},d){let u=e.x-t;if(p>.9995){let R=e.v+s*u,i=Math.exp(-s*d);e.x=t+(u+R*d)*i,e.v=(e.v-s*R*d)*i}else{let R=s*Math.sqrt(1-p*p),i=(e.v+p*s*u)/R,a=Math.exp(-p*s*d),y=Math.cos(R*d),M=Math.sin(R*d),F=(u*y+i*M)*a;e.x=t+F,e.v=a*R*(i*y-u*M)-p*s*F}let f=Math.max(1,Math.abs(t)),E=Math.abs(e.x-t)<5e-4*f&&Math.abs(e.v)<.005*f;return E&&(e.x=t,e.v=0),!E}var ln={amount:3.55,stack:3,select:.45,selectReach:1.6,selectSpread:1.2,selectLeave:.5,reach:1.65,spread:3,hold:.2,riseSpeed:60,fadeSpeed:5.5,spreadSpeed:5,cover:.9,coverUntil:.1,coverFadeSpeed:10,halo:.35},Oe={line:1,band:.7,depth:.58,fall:1,soft:1,gain:1.8,dim:.65,under:.08,underFull:.24,reach:.55,reachMin:24,reachMax:96,near:.25,mid:.35,far:.4,bounce:.6,tint:1},Sn={...ln,reach:.7,spread:.7,riseSpeed:24,coverUntil:.5},Js={hold:.05,riseSpeed:90,fadeSpeed:11,spreadSpeed:10},Wn={...ln,stack:3.5,hold:.5},$o={...Sn,stack:Wn.stack,hold:Wn.hold},Fe={on:!0,strength:.3,strengthDark:.16,press:1,size:.9,sizeMin:36,sizeMax:180,rise:.24,riseBounce:.2,fade:.42},Ft={press:{omega:16,zeta:.6},hoverX:{omega:17,zeta:.42},hoverY:{omega:12,zeta:.34},dropletOut:{omega:5,zeta:.72},dropletIn:{omega:13,zeta:.7},budBody:{omega:9,zeta:.6},budOut:{omega:10.8,zeta:.75},budIn:{omega:31.46,zeta:1},slide:{omega:14,zeta:.75},drag:{omega:40,zeta:.999}},Ye={on:!0,smallUntil:72,smallReach:4,smallReachPerPx:.15,reach:3,reachPerPx:.04,reachMax:10,resistance:.55,follow:.18,followPerPx:5e-4,release:.5,releaseBounce:.42,stretch:.5,stretchPerSpeed:7e-5,stretchPerDrift:5e-5,smallStretchMax:.2,stretchMax:.12,driftIn:12,driftOut:10},Xt={on:!0,reach:1.2,reachMin:2,reachMax:6,light:.07,lightFade:1};function uo(e){return Xt.on?Math.min(Math.max(Xt.reach*e,Xt.reachMin),Math.max(Xt.reachMin,Xt.reachMax)):0}var Kt=new WeakSet,Tn={stretch:{open:2.12,close:1.12},morph:{open:3.4,close:2.08},menu:{open:.4,close:.27}},Qs="default";var qo=e=>e??Qs,ho=`[data-glass-tempo=quick]{--glass-swap-time:.25s;--glass-swap-ease:cubic-bezier(0.23,1,0.32,1);--glass-letter-time:.25s;--glass-letter-ease:cubic-bezier(0.23,1,0.32,1)}
[data-glass-tempo=default]{--glass-swap-time:.38s;--glass-swap-ease:cubic-bezier(.2,.8,.2,1);--glass-letter-time:.4s;--glass-letter-ease:ease-out}`;function _o(e,t,s=.55){return t>0?Math.sign(e)*t*(1-1/(Math.abs(e)*s/t+1)):0}var Vo={weight:6,openSpeed:11,openDamping:1,closeSpeed:26,detachAt:.1,snapSpeed:5.6,neckSoftness:50,neckPull:11,kick:6,recoilSpeed:4,recoilDamping:1,triggerJolt:0,panelJolt:0,triggerSag:6,itemsAt:.85,itemsGap:.06,itemsFade:.22,smallNeckSoftness:14,smallEdgeFade:1,smallEdgeReach:.5,smallNeck:.6,smallNeckWide:1.2},de={openSpeed:30,openDamping:1,crossSpeed:16,crossDamping:.58,pinch:0,calmSpeed:12,closePace:1.7,labelOut:.02,contentFade:.75,labelBlur:0,contentBlur:5.5,zoom:1,gooey:0,softness:40,seed:1,cornersFrom:.3,weight:8,kick:8,swingSpeed:17.5,swingDamping:.6,throw:80,openDelay:.1,drop:60,dropDelay:.2,dropSpeed:9,dropDamping:1,closeDelay:0,closeSoft:1,closeSpeed:14,closeFade:.12,closeGlowReach:1,closeKick:1,frostFrom:0,frostTo:.05},nt={open:.94,openBounce:.18,close:.56,closeBounce:.1,lead:1.6,follow:1.4,round:.34,roundFrom:.35,roundUntil:.8,labelFrom:.02,labelTo:.3,labelBlur:3,contentFrom:.4,contentTo:.9,closeFade:.12,contentBlur:6,frostFrom:0,frostTo:.3},j=(e,t,s)=>e+(t-e)*s,X=(e,t=0,s=1)=>Math.max(t,Math.min(s,e)),Xe=(e,t,s)=>{let p=X((s-e)/(t-e));return p*p*(3-2*p)},Ln=(e,t,s)=>[j(e[0],t[0],s),j(e[1],t[1],s),j(e[2],t[2],s)],Yo=e=>`rgb(${Math.round(e[0]*255)} ${Math.round(e[1]*255)} ${Math.round(e[2]*255)})`,Zs=e=>!!e&&e!=="transparent"&&!/rgba\(.*,\s*0\)$/.test(e)&&!/\/\s*0\)$/.test(e);function gn(e){for(let t=e;t;t=t.parentElement){let s=getComputedStyle(t).backgroundColor;if(Zs(s))return s}return getComputedStyle(document.documentElement).colorScheme.includes("dark")?"black":"white"}var _n=120,Xo=["uDrops[0]","uDrops[1]","uDrops[2]","uDrops[3]"],ea=`#version 300 es
in vec2 a;
void main() { gl_Position = vec4(a, 0.0, 1.0); }
`,ta=`#version 300 es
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
`;function na(){let e=document.createElement("canvas"),t=e.getContext("webgl2",{alpha:!0,premultipliedAlpha:!0,antialias:!1});if(!t)return null;let s=(n,o)=>{let h=t.createShader(n);return h?(t.shaderSource(h,o),t.compileShader(h),h):null},p=s(t.VERTEX_SHADER,ea),d=s(t.FRAGMENT_SHADER,ta),u=t.createProgram();if(!p||!d||!u)return null;if(t.attachShader(u,p),t.attachShader(u,d),t.linkProgram(u),!t.getProgramParameter(u,t.LINK_STATUS)){for(let n of[p,d])t.getShaderParameter(n,t.COMPILE_STATUS)||console.warn("[liquid-glass] shader failed to compile",t.getShaderInfoLog(n));return null}t.useProgram(u),t.bindBuffer(t.ARRAY_BUFFER,t.createBuffer()),t.bufferData(t.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),t.STATIC_DRAW);let f=t.getAttribLocation(u,"a");t.enableVertexAttribArray(f),t.vertexAttribPointer(f,2,t.FLOAT,!1,0,0);let E=()=>{let n=document.createElement("canvas");return{canvas:n,ctx:n.getContext("2d")}},R=n=>{t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_S,t.CLAMP_TO_EDGE),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_T,t.CLAMP_TO_EDGE),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MAG_FILTER,t.LINEAR),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,n?t.LINEAR_MIPMAP_LINEAR:t.LINEAR)},i=n=>{let o=t.createTexture();return t.bindTexture(t.TEXTURE_2D,o),t.texImage2D(t.TEXTURE_2D,0,t.RGBA,1,1,0,t.RGBA,t.UNSIGNED_BYTE,new Uint8Array(4)),R(n),n&&t.generateMipmap(t.TEXTURE_2D),o},a=E(),y=(n,o,h,m)=>{let r=o.width,b=o.height;if(!n.tex||n.w!==r||n.h!==b?(n.tex&&t.deleteTexture(n.tex),n.tex=t.createTexture(),t.bindTexture(t.TEXTURE_2D,n.tex),R(h),t.texStorage2D(t.TEXTURE_2D,h?Math.floor(Math.log2(Math.max(r,b)))+1:1,t.RGBA8,r,b),n.w=r,n.h=b,m=null):t.bindTexture(t.TEXTURE_2D,n.tex),m&&a.ctx){let l=Math.min(r,Math.max(a.canvas.width,m.w)),v=Math.min(b,Math.max(a.canvas.height,m.h));(a.canvas.width!==l||a.canvas.height!==v)&&(a.canvas.width=l,a.canvas.height=v),m={x:Math.min(m.x,r-l),y:Math.min(m.y,b-v),w:l,h:v};let x=a.ctx;x.globalCompositeOperation="copy",x.imageSmoothingEnabled=!1,x.drawImage(o,m.x,m.y,m.w,m.h,0,0,m.w,m.h),t.texSubImage2D(t.TEXTURE_2D,0,m.x,b-m.y-m.h,t.RGBA,t.UNSIGNED_BYTE,a.canvas)}else m=null,t.texSubImage2D(t.TEXTURE_2D,0,0,0,t.RGBA,t.UNSIGNED_BYTE,o);return h&&t.generateMipmap(t.TEXTURE_2D),m??null},M=E(),F=E();if(!M.ctx||!F.ctx)return null;let T=12,N=new Map,z=0,D=(n,o)=>{let h=E();return h.canvas.width=n,h.canvas.height=o,h},S=(n,o,h,m)=>{let r=`${n}x${o}|${h}x${m}`,b=N.get(r);if(!b){if(N.size>=T){let l="",v=1/0;for(let[_,B]of N)B.used<v&&([l,v]=[_,B.used]);let x=N.get(l);for(let _ of x?[x.back,x.front]:[])_&&(_.canvas.width=_.canvas.height=0);N.delete(l)}N.set(r,b={back:D(n,o),front:null,used:0})}return h&&!b.front&&(b.front=D(h,m)),b.used=++z,b},U={most:2},se=(n,o)=>{let h=n.refraction;if(!h||n.blob?.material||X(h.blurMix??1)<1)return 0;let m=Math.max(0,h.blur??0)*Math.min(1,Math.max(.05,n.tune?.frostEdge??1))*o;return m>0?X(Math.floor(Math.log2(m*.8)-.5),0,U.most):0},G=new Map,ae=E();if(!ae.ctx)return null;let Te=[],he=new Map,be=.5,we=400,c=2e3,g=!1,A=!1,L={back:i(!0),front:i(!1)};t.activeTexture(t.TEXTURE3),t.bindTexture(t.TEXTURE_2D,L.front),t.activeTexture(t.TEXTURE0);let W=120;t.pixelStorei(t.UNPACK_FLIP_Y_WEBGL,!0),t.pixelStorei(t.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!0),t.uniform1i(t.getUniformLocation(u,"uBack"),0),t.uniform1i(t.getUniformLocation(u,"uFront"),1),t.uniform1i(t.getUniformLocation(u,"uAround"),2);let J={area:15e4,sigma:5,texel:2.5,most:3};t.uniform1i(t.getUniformLocation(u,"uFrostPic"),3);let ee=t.getUniformLocation(u,"uFrostPass"),ge=0,C={tex:null,fbo:null,w:0,h:0,broken:!1},Z=(n,o)=>{if(C.broken)return!1;if(C.tex&&C.w>=n&&C.h>=o)return!0;let h=Math.max(C.w,n),m=Math.max(C.h,o);return C.tex&&t.deleteTexture(C.tex),C.tex=t.createTexture(),t.activeTexture(t.TEXTURE3),t.bindTexture(t.TEXTURE_2D,C.tex),R(!1),t.texStorage2D(t.TEXTURE_2D,1,t.RGBA8,h,m),C.fbo??(C.fbo=t.createFramebuffer()),t.bindFramebuffer(t.FRAMEBUFFER,C.fbo),t.framebufferTexture2D(t.FRAMEBUFFER,t.COLOR_ATTACHMENT0,t.TEXTURE_2D,C.tex,0),C.broken=t.checkFramebufferStatus(t.FRAMEBUFFER)!==t.FRAMEBUFFER_COMPLETE,t.bindFramebuffer(t.FRAMEBUFFER,null),C.w=h,C.h=m,!C.broken},$e=new Map,xt=n=>($e.has(n)||$e.set(n,t.getUniformLocation(u,n)),$e.get(n)??null),qe=[],Ve=[],Re=[],H=(n,o,h,m,r)=>{Ve.push(n),Re.push(h===void 0?1:m===void 0?2:r===void 0?3:4),qe.push(o,h??0,m??0,r??0)},rt=new Map,Dt=()=>{for(let n=0;n<Ve.length;n++){let o=n*4,h=qe[o],m=qe[o+1],r=qe[o+2],b=qe[o+3],l=rt.get(Ve[n]);if(l&&l[0]===h&&l[1]===m&&l[2]===r&&l[3]===b)continue;l?[l[0],l[1],l[2],l[3]]=[h,m,r,b]:rt.set(Ve[n],l=[h,m,r,b]);let v=xt(Ve[n]);Re[n]===1?t.uniform1f(v,h):Re[n]===2?t.uniform2f(v,h,m):Re[n]===3?t.uniform3f(v,h,m,r):t.uniform4f(v,h,m,r,b)}},Ue=new WeakMap,Ke=new Set,ft=window.matchMedia("(prefers-reduced-motion: reduce)"),dt=!1,yt=document.createElement("canvas");yt.width=yt.height=1;let Ge=yt.getContext("2d",{willReadFrequently:!0}),Ct=/^(?:#[0-9a-f]{3,8}|(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\([^()]*\)|black|white|transparent)$/i,Ie=new Map,Ot=n=>{if(!Ge)return[1,1,1,1];let o=Ct.test(n)&&!/currentcolor/i.test(n),h=o?Ie.get(n):void 0;if(h)return[h[0],h[1],h[2],h[3]];let m=document.createElement("span");m.style.color=n,document.body.appendChild(m);let r=getComputedStyle(m).color;m.remove(),Ge.clearRect(0,0,1,1),Ge.fillStyle=r,Ge.fillRect(0,0,1,1);let[b,l,v,x]=Ge.getImageData(0,0,1,1).data;return o&&(Ie.size>400&&Ie.clear(),Ie.set(n,[b/255,l/255,v/255,x/255])),[b/255,l/255,v/255,x/255]},We={x:0,y:0,active:!1,moved:!1,mix:0},Ee={x:0,y:0,over:null,id:-1},mt=new Map,pt=!1,I=n=>n.canvas.parentElement,ce=n=>!!n.blob&&Math.abs(Ee.x-(n.sx-n.bodyX+n.blob.x))<=n.blob.hx&&Math.abs(Ee.y-(n.sy+n.blob.y))<=n.blob.hy,Q=(n,o)=>{if((Math.abs(Ee.x-o.sx)>o.hx||Math.abs(Ee.y-o.sy)>o.hy)&&!ce(o))return!1;if(o.free)return!0;let h=I(n);return!!h&&Ee.over instanceof Node&&h.contains(Ee.over)&&!h.matches(':disabled, [data-disabled], [aria-disabled="true"]')},te=n=>{let o=I(n);for(let[h,m]of mt){let r=I(h);if(h!==n&&!m.free&&h.visible&&o&&r&&r!==o&&o.contains(r)&&Q(h,m))return!1}return!0},ye=(n,o,h)=>{let m=mt.get(n);if(!m)return!1;let r=m.press||m.key,b=Fe.on&&r?Fe.press:0;if(h){let l=m.glow.x!==b;return m.glow.x=b,m.glow.v=0,l}return Be(m.glow,b,r?{omega:2*Math.PI/Math.max(Fe.rise,.01),zeta:X(1-Fe.riseBounce,.05,1)}:{omega:2*Math.PI/Math.max(Fe.fade,.01),zeta:1},o)},Se=":is([role=option],[role=menuitem],[data-glass-item],[data-glass-pick])",xe=new Map,De=(n,o=!1)=>{if(o)return{...De(n),...Js};if(n<=0)return ln;if(n>=1)return Sn;let h={...ln};for(let m of Object.keys(h))h[m]=j(ln[m],Sn[m],n);return h},re=(n,o,h,m,r,b=!1,l=!1)=>{let v=I(n);if(!v)return null;let x=xe.get(n);x||xe.set(n,x={glow:{x:0,v:0},spread:{x:0,v:0},x:0,y:0,hold:0,level:0,small:0,height:0,by:-1,key:!1,choice:!1,halo:!1,brief:!1});let _=v.getBoundingClientRect();x.glow.x<.08&&(x.spread.x=x.spread.v=0),x.x=o===void 0?0:X(o-(_.left+_.width/2),-_.width/2,_.width/2),x.y=h===void 0?0:X(h-(_.top+_.height/2),-_.height/2,_.height/2),x.choice=!!m,x.halo=b,x.brief=l,x.height=(m??r??v).offsetHeight,x.small=m?0:1-Xe(2,2.4,(r??v).offsetWidth/Math.max(x.height,1));let B=De(x.small,x.brief);return x.level=Math.min(Math.max(x.glow.x,0)+(m?B.select:1),B.stack),x.hold=B.hold,oe(),x},Ae=(n,o,h)=>{let m=xe.get(n);if(!m)return!1;if(h){let _=m.glow.x!==0;return m.glow.x=m.glow.v=m.spread.x=m.spread.v=m.hold=0,_}let r=m.by!==-1||m.key||m.hold>0,b=m.hold>0;m.hold=Math.max(0,m.hold-o);let l=De(m.small,m.brief),v=Be(m.glow,r?m.level:0,{omega:r?l.riseSpeed:l.fadeSpeed,zeta:1},o),x=Be(m.spread,r||m.glow.x>.004?1:0,{omega:l.spreadSpeed,zeta:1},o);return b||v||x&&m.glow.x>.004},He=n=>{let o=xe.get(n);if(!o||o.glow.x<=.004)return;let h=De(o.small,o.brief),m=Math.max(.5,n.grow??1),r=X(o.spread.x),b=o.choice?h.selectReach+h.selectSpread*r:h.reach+h.spread*r;return{x:o.x/m,y:o.y/m,r:o.height*b,amount:Math.max(0,o.glow.x)*h.amount,blob:1,halo:o.halo?{around:"body",amount:h.halo}:void 0}},Ce=new Map,Mt=n=>{let o=Ce.get(n);return o||Ce.set(n,o={x:{x:0,v:0},y:{x:0,v:0},by:null,driftX:0,driftY:0,own:null,moved:"",scaled:""}),o},ot=(n,o)=>{let h=n.getBoundingClientRect();return{x:h.left+h.width/2-o.x.x,y:h.top+h.height/2-o.y.x}},gt=(n,o)=>{o.by=null,n.held=!1},it=(n,o,h)=>{let m=Ce.get(n);if(!m&&n.grow===void 0)return!1;let r=I(n);if(!r)return!1;let b=m??Mt(n);b.by&&(n.pull!==!0||!Ye.on)&&gt(n,b);let l=1,v=1,x=!1;if(h)b.x.x=b.x.v=b.y.x=b.y.v=b.driftX=b.driftY=0;else if(b.by||b.x.x!==0||b.y.x!==0||b.x.v!==0||b.y.v!==0||b.driftX!==0||b.driftY!==0){let lt=Math.max(r.offsetWidth,1),ne=Math.max(r.offsetHeight,1),le=Math.max(lt,ne),me=le<=Ye.smallUntil,Le=0,ct=0,pe=b.by;if(pe){let Ze=ot(r,b),$t=me?pe.nowX-pe.x-(Ze.x-pe.cx):pe.nowX-X(pe.nowX,Ze.x-lt/2,Ze.x+lt/2),et=me?pe.nowY-pe.y-(Ze.y-pe.cy):pe.nowY-X(pe.nowY,Ze.y-ne/2,Ze.y+ne/2),At=me?Ye.smallReach+Ye.smallReachPerPx*le:Math.min(Ye.reachMax,Ye.reach+Ye.reachPerPx*le);Le=_o($t,At,Ye.resistance),ct=_o(et,At,Ye.resistance),o>0&&(b.driftX+=((Ze.x-pe.lastX)/o-b.driftX)*Math.min(1,o*Ye.driftIn),b.driftY+=((Ze.y-pe.lastY)/o-b.driftY)*Math.min(1,o*Ye.driftIn)),pe.lastX=Ze.x,pe.lastY=Ze.y}else b.driftX=Math.abs(b.driftX)<1?0:b.driftX*Math.exp(-o*Ye.driftOut),b.driftY=Math.abs(b.driftY)<1?0:b.driftY*Math.exp(-o*Ye.driftOut);let Qe=pe?{omega:2*Math.PI/(Ye.follow+Ye.followPerPx*pe.size),zeta:1}:{omega:2*Math.PI/Ye.release,zeta:1-Ye.releaseBounce},St=Be(b.x,Le,Qe,o),at=Be(b.y,ct,Qe,o),wt=me?Ye.smallStretchMax:Ye.stretchMax,Tt=(Ze,$t,et)=>Math.min(wt,Ye.stretch*Math.abs(Ze.x)/$t+Ye.stretchPerSpeed*Math.abs(Ze.v)+Ye.stretchPerDrift*Math.abs(et)),Gt=Tt(b.x,lt,b.driftX),It=Tt(b.y,ne,b.driftY);l=(1+Gt)/Math.sqrt(1+It),v=(1+It)/Math.sqrt(1+Gt),x=!!pe||St||at||b.driftX!==0||b.driftY!==0}let _=Math.abs(b.x.x)>.01||Math.abs(b.y.x)>.01,B=`${b.x.x.toFixed(3)}px`,ie=`${b.y.x.toFixed(3)}px`,Y=_?b.own?`calc(${b.own[0]} + ${B}) calc(${b.own[1]??"0px"} + ${ie})`:`${B} ${ie}`:"",$=n.grow??1,Me=Math.abs(l-1)<1e-4&&Math.abs(v-1)<1e-4,Pe=Me?$===1?"":$.toFixed(4):`${($*l).toFixed(5)} ${($*v).toFixed(5)}`;(Y!==b.moved||Pe!==b.scaled)&&(x=!0),Y!==b.moved&&(r.style.translate=b.moved=Y),Pe!==b.scaled&&(r.style.scale=b.scaled=Pe);let Ne=n.pulled??(n.pulled={x:0,y:0,sx:1,sy:1});return Ne.x=_?b.x.x:0,Ne.y=_?b.y.x:0,Ne.sx=Me?1:l,Ne.sy=Me?1:v,x},bt=n=>{let o=We.x-n.screenX,h=We.y-n.screenY,m=Math.hypot(o,h),r=n.cursorLight?We.mix:0;return{aim:r>0&&m>.5?Math.round(Math.atan2(h,o)*(360/Math.PI))*Math.PI/360:-Math.PI/2,mix:r}},ht=(n,o)=>{let h=Fe.on&&o.pointerLight!==!1?X(n.glow.x):0;if(h<=0)return null;let m=.2126*o.surface[0]+.7152*o.surface[1]+.0722*o.surface[2],r=n.onBlob&&n.blob?Math.max(n.blob.hx,n.blob.hy):Math.max(o.hx,o.hy),b=X(Fe.size*2*r,Fe.sizeMin,Math.max(Fe.sizeMin,Fe.sizeMax));return[n.x,n.y,b,h*X(j(Fe.strengthDark,Fe.strength,Xe(.25,.6,m)))]},Wt=4,je=Array.from({length:Wt},(n,o)=>["uNear","uNearShape","uNearTint","uNearLine","uNearLook","uNearShade","uNearMirror","uNearGlow","uNearLight"].map(h=>`${h}[${o}]`)),nn=Array.from({length:Wt},(n,o)=>`uNearPair[${o}]`),Jt=je[0].length*4+2,on=n=>n.refraction?n.strength*Math.max(0,n.tune?.mirror??1)*X((1-n.refraction.frost)/.4):0,Zn=n=>{let o=n.reflection?X(n.reflection.height*Oe.reach,Oe.reachMin,Math.max(Oe.reachMin,Oe.reachMax)):0;return{deep:Math.max(.01,Oe.depth)*Math.max(1,Math.min(n.hx,n.hy,o||1/0)),reach:on(n)>0&&n.reflection?o:0,soft:Math.max(0,Oe.soft)*o}},Bt=new Map,wn=new Set,sn=!1,vn=(n,o)=>{let h=I(n);if(!h||!o||o.width<2||o.height<2)return null;let m=o.scale&&o.scale>0?o.scale:1,r=Math.max(0,Math.min(o.radius,o.hx-.5,o.hy-.5)),b=o.refraction?(o.band??0)*o.unit:0;return{v:n,m:o,host:h,g:m,sx:o.screenX,sy:o.screenY,x:o.screenX+o.bodyX*m,y:o.screenY,hx:Math.max(o.hx,.5*o.unit)*m,hy:Math.max(o.hy,.5*o.unit)*m,r:r*m,fr:Math.min(Math.max(r,b),Math.max(0,Math.min(o.hx,o.hy)-.5))*m,rest:_n*o.unit*m,du:o.unit*m}},Pn=(n,o,h,m,r)=>{let b=1/n.du,l=o.m,v=l.refraction,x=l.border?Math.max(0,l.borderWidth??1):0,_=l.border??l.color;r.push((o.x-n.sx)*b,(o.y-n.sy)*b,o.hx*b,o.hy*b),r.push(o.r*b,o.fr*b,Math.max(h*b,.001),Math.max(l.bevel,2)*o.du*b),r.push(l.color[0],l.color[1],l.color[2],v?X(v.frost):0),r.push(_[0],_[1],_[2],x>0?X(l.borderAlpha??1):0),r.push((v?.refract??0)*o.du*b,v?1:0,x*o.g*b,bt(l).aim),r.push(l.shadow*l.strength,l.shadowSoftness*o.du*b,l.shadowOffset*o.du*b,o.du*b);let B=Zn(l),ie=on(n.m);r.push(B.deep*o.g*b,B.reach*o.g*b,B.soft*o.g*b,ie>0?on(l)/ie:0);let Y=l.glow??He(o.v);Y?r.push((o.sx+Y.x*o.g-n.sx)*b,(o.sy+Y.y*o.g-n.sy)*b,Y.r*o.g*b,Math.max(0,Y.amount)):r.push(0,0,1,0);let $=mt.get(o.v),Me=$?ht($,l):null;Me?r.push((o.sx+Me[0]*o.g-n.sx)*b,(o.sy+Me[1]*o.g-n.sy)*b,Me[2]*o.g*b,Me[3]):r.push(0,0,1,0),r.push(n.host.compareDocumentPosition(o.host)&Node.DOCUMENT_POSITION_FOLLOWING?1:0,m)},eo=n=>{let o=[],h=new Set;for(let l of Ke){if(l.button!==!0||!l.visible)continue;h.add(l);let v=n.get(l);v===void 0&&n.set(l,v=l.lens(!1));let x=vn(l,v);x&&o.push(x)}wn=h;let m=new Set,r=new Set,b=new Set;for(let l of o){let v=[];for(let Y of o){if(Y===l||l.host.contains(Y.host)||Y.host.contains(l.host))continue;let $=uo(Math.min(l.rest,Y.rest));if($<=0)continue;let Me=Math.max(Math.abs(Y.x-l.x)-l.hx-Y.hx,Math.abs(Y.y-l.y)-l.hy-Y.hy),Pe=$*(1-Xe(.5,1,Me/$));Pe>.05&&v.push({b:Y,gap:Me,k:Pe,join:(1-Xe($/4,$/2,Me))*X(Xt.light)})}v.sort((Y,$)=>Y.gap-$.gap);let x=[],_=[];for(let{b:Y,k:$,join:Me}of v.slice(0,Wt))Pn(l,Y,$,Me,x),_.push(Y.host);let B=Bt.get(l.v);((B?.length??0)!==x.length||x.some((Y,$)=>Y!==B[$]))&&m.add(l.v),x.length?(Bt.set(l.v,x),b.add(l.v)):Bt.delete(l.v);let ie=l.v.near??[];(ie.length!==_.length||_.some(Y=>!ie.includes(Y)))&&(l.v.near=_.length?_:void 0,r.add(l.v))}for(let l of[...Bt.keys()])b.has(l)||(Bt.delete(l),m.add(l));return{changed:m,regrouped:r}},an={grain:32,most:.85},Fn=(n,o,h,m,r,b)=>{let l=o.refraction;if(!l?.part||b||(l.blur??0)>0||(l.radial??0)>0||l.bezel&&l.bezel.depth>0||l.magnify<=-1||o.blob||o.droplet&&o.droplet.r>0||o.droplets?.length||n.button===!0&&Xt.on&&Bt.get(n)?.length)return null;let v=o.unit,x=l.magnify>=0?1:1/(1+l.magnify),_=Math.max(o.hx,v/2)+2,B=Math.max(o.hy,v/2)+2,ie=Math.abs(l.refract)*(1+.35*Math.abs(l.dispersion))*v,Y=Math.max(l.blurCenter,l.blurEdge)+Math.log2(Math.max(v*h/2.27,.001)),$=2**(Math.ceil(Math.max(Y,0))+2)+4,Me=(le,me,Le)=>{let ct=Math.max(0,Math.floor(X(le*h,0,Le)-$)),pe=Math.min(Le,Math.ceil(X(me*h,0,Le)+$)),Qe=Math.min(Le,Math.ceil((pe-ct)/an.grain)*an.grain);return[Math.max(0,Math.min(ct,Le-Qe)),Qe]},[Pe,Ne]=Me(o.cx+Math.min(0,x*(o.bodyX-_))-ie,o.cx+Math.max(0,x*(o.bodyX+_))+ie,m),[lt,ne]=Me(o.cy-x*B-ie,o.cy+x*B+ie,r);return Ne*ne<an.most*m*r?{x:Pe,y:lt,w:Ne,h:ne}:null},Dn=(n,o)=>!n||!!o&&n.x<=o.x&&n.y<=o.y&&n.x+n.w>=o.x+o.w&&n.y+n.h>=o.y+o.h,Qt={pad:3,most:.85},to=(n,o,h,m,r,b)=>{if(r||b||n.blob||n.droplet&&n.droplet.r>0||n.droplets?.length)return null;let l=n.unit,v=Math.max(n.hx/l,.5),x=Math.max(n.hy/l,.5),_=v,B=x,ie=x;if(n.shadow*n.strength>0){let le=n.shadowSoftness,me=n.shadowOffset;if(!(le>0)||!Number.isFinite(me))return null;_=v+1.5*le,B=x+Math.max(0,le-me,1.5*le-1.6*me),ie=x+Math.max(0,le+me,1.5*le+1.6*me)}let Y=l*o,$=(n.cx+n.bodyX)/l,Me=n.cy/l,Pe=Math.max(0,Math.floor(($-_)*Y)-Qt.pad),Ne=Math.min(h,Math.ceil(($+_)*Y)+Qt.pad),lt=Math.max(0,Math.floor((Me-B)*Y)-Qt.pad),ne=Math.min(m,Math.ceil((Me+ie)*Y)+Qt.pad);return Ne>Pe&&ne>lt&&(Ne-Pe)*(ne-lt)<Qt.most*h*m?{x:Pe,y:lt,w:Ne-Pe,h:ne-lt}:null},Zt=(n,o,h,m)=>{let r=m!==void 0?m:n.lens(o),b=Ue.get(n);if(b||Ue.set(n,b={sent:[],box:""}),!r||r.width<2||r.height<2){n.ctx.clearRect(0,0,n.canvas.width,n.canvas.height),b.sent.length=0;return}let l=`${r.left}|${r.top}|${r.width}|${r.height}`;if(l!==b.box){b.box=l;let K=n.canvas.style;K.left=`${r.left}px`,K.top=`${r.top}px`,K.width=`${r.width}px`,K.height=`${r.height}px`}let v=Math.min(window.devicePixelRatio||1,2),x=Math.max(2,Math.round(r.width*v)),_=Math.max(2,Math.round(r.height*v));(n.canvas.width!==x||n.canvas.height!==_)&&(n.canvas.width=x,n.canvas.height=_,b.sent.length=0);let B=r.unit,ie=r.refraction,Y=!0,$,Me,Pe=!!ie&&ie.paint.length>1,Ne=se(r,v),lt=ie?.part?Fn(n,r,v,x,_,Ne):null;if(ie){$=G.get(n),$||G.set(n,$={back:{tex:null,w:0,h:0},front:{tex:null,w:0,h:0},w:0,h:0,skip:0,at:0,held:null});let K=performance.now(),Lt=$.w===x&&$.h===_&&$.skip===Ne,Rt=Dn($.held,lt);if(Y=!h&&Lt&&Rt&&K-$.at<W,!Y){let Ht=Ne?Math.max(2,Math.ceil(x/2**Ne)):x,Yt=Ne?Math.max(2,Math.ceil(_/2**Ne)):_,kt=S(Ht,Yt,Pe?x:0,Pe?_:0);kt.back.ctx.setTransform(1,0,0,1,0,0),kt.back.ctx.clearRect(0,0,Ht,Yt),Ne?kt.back.ctx.setTransform(Ht/r.width,0,0,Yt/r.height,0,0):kt.back.ctx.setTransform(v,0,0,v,0,0),Pe&&kt.front&&(kt.front.ctx.setTransform(1,0,0,1,0,0),kt.front.ctx.clearRect(0,0,x,_),kt.front.ctx.setTransform(v,0,0,v,0,0)),Y=ie.paint(kt.back.ctx,(kt.front??F).ctx)===!1&&Lt&&Rt,Y||(Me=kt,$.w=x,$.h=_,$.skip=Ne,$.at=K)}}qe.length=Ve.length=Re.length=0;let ne=ie?X((1-ie.frost)/.4):0,le=r.strength*Math.max(0,r.tune?.mirror??1)*ne,me=le>.001?r.reflection:void 0;if(o&&r.reflection&&!me){let K=he.get(n);K&&(K.due=!0)}let Le;if(me){let K=he.get(n);K||he.set(n,K={pic:{tex:null,w:0,h:0},w:0,h:0,at:0,left:0,top:0,reach:0,due:!0,timer:0,busy:!1});let Lt=K,Rt=X(me.height*Oe.reach,Oe.reachMin,Math.max(Oe.reachMin,Oe.reachMax)),Ht=Math.max(2,Math.ceil((r.width+2*Rt)*be)),Yt=Math.max(2,Math.ceil((r.height+2*Rt)*be)),kt=performance.now();if((o||me.live&&h||K.w!==Ht||K.h!==Yt||K.reach!==Rt)&&(K.due=!0),K.due&&K.w&&g&&!me.live&&kt-K.at<c)K.busy=!0;else if(K.due&&K.w&&kt-K.at<we)K.timer||(K.timer=window.setTimeout(()=>{Lt.timer=0,he.get(n)===Lt&&(n.repaint=!0,oe())},we-(kt-K.at)));else if(K.due){K.due=!1,(ae.canvas.width!==Ht||ae.canvas.height!==Yt)&&(ae.canvas.width=Ht,ae.canvas.height=Yt);let Hn=ae.ctx;Hn.setTransform(1,0,0,1,0,0),Hn.clearRect(0,0,Ht,Yt),Hn.setTransform(be,0,0,be,Rt*be,Rt*be),me.paint(Hn,Rt),Le=K,K.w=Ht,K.h=Yt,K.at=kt,K.left=r.left,K.top=r.top,K.reach=Rt,Te.push(K),Y=!1}H("uAroundBox",(K.left-r.left-K.reach)/B,(K.top-r.top-K.reach)/B,K.w/be/B,K.h/be/B),H("uAroundScale",be*B),H("uReach",Rt/B)}else H("uAroundBox",0,0,1,1),H("uAroundScale",1),H("uReach",0);H("uTextured",ie?1:0),H("uRefract",ie?.refract??0),H("uMag",ie?.magnify??0),H("uDisp",ie?.dispersion??0),H("uBlurCenter",ie?.blurCenter??0),H("uBlurEdge",ie?.blurEdge??0),H("uBlurShift",Math.log2(Math.max(B*v/2.27,.001))),H("uFrost",ie?.frost??0),H("uBackSkip",Ne),H("uFrostBlur",Math.max(0,ie?.blur??0)/B),H("uFrostMix",X(ie?.blurMix??1));let ct=Math.max(0,ie?.radial??0);H("uRadial",ct*window.innerWidth/B,ct*window.innerHeight/B);let pe=ie?.bezel&&ie.bezel.depth>0?ie.bezel:void 0;H("uBezel",pe?pe.depth/B:0,pe?pe.bend/B:0,pe?X(pe.zoom??1,.25,8):1,pe?Math.max(0,pe.split??0):0),H("uBezelShine",pe?X(pe.shine??0):0),H("uCssPx",1/B),H("uSize",x,_),H("uUnit",B*v),H("uDevicePx",1/(B*v)),H("uCenter",r.cx/B,r.cy/B),H("uHalf",Math.max(r.hx/B,.5),Math.max(r.hy/B,.5));let Qe=Math.max(0,Math.min(r.radius,r.hx-.5,r.hy-.5)/B);H("uRadius",Qe);let St=ie?pe?pe.depth/B:r.band??0:0;H("uBand",St);let at=K=>Math.min(Math.max(K,St),Math.max(0,(Math.min(r.hx,r.hy)-.5)/B));H("uFieldRadius",at(Qe));let[wt,Tt,Gt,It]=r.corners?r.corners.map(K=>Math.max(0,Math.min(K,r.hx-.5,r.hy-.5)/B)):[Qe,Qe,Qe,Qe];H("uCorners",wt,Tt,Gt,It),H("uFieldCorners",at(wt),at(Tt),at(Gt),at(It)),H("uBodyX",r.bodyX/B),H("uDrop",(r.droplet?.x??0)/B,(r.droplet?.r??0)/B,(r.droplet?.k??0)/B);let Ze=r.droplets,$t=Ze?Math.min(Xo.length,Ze.length):0;H("uDropCount",$t);for(let K=0;K<$t;K++)H(Xo[K],Ze[K].x/B,Ze[K].y/B,Ze[K].r/B,Ze[K].k/B);let et=r.blob;H("uBlob",(et?.x??0)/B,(et?.y??0)/B,(et?.hx??0)/B,(et?.hy??0)/B),H("uBlobShape",(et?.r??0)/B,(et?.k??0)/B),H("uBlobNeck",(et?.neck?.x??0)/B,(et?.neck?.w??0)/B),H("uBlobFade",et?.fade?.amount??0,et?.fade?.reach??.5);let At=et?.material;H("uBlobMat",X(At?.frost??0),Math.max(0,At?.blur??0)/B,Math.max(.05,At?.bendCurve??1.6),.35*Math.max(.05,At?.bendDepth??1)),H("uBlobLine",Math.max(0,At?.borderWidth??0)/B,X(At?.borderAlpha??0),At?1:0,X(At?.borderShade??1));let fn=At?.color??r.color;H("uBlobLook",fn[0],fn[1],fn[2],Math.max(0,At?.saturation??r.tune?.saturation??1)),H("uBevel",Math.max(r.bevel,2));let vt=r.tune??{};H("uRim",.55*r.strength*(vt.rim??1)),H("uCaustic",.08*r.strength*(vt.caustic??1)),H("uInner",.1*r.strength*(vt.inner??1)),H("uTopRefl",.3*r.strength*(vt.reflection??1)),H("uTopBase",.02*r.strength*(vt.reflection??1)),H("uRimWidth",Math.max(.05,vt.rimWidth??1)),H("uFresnel",.02*(vt.fresnel??1));let On=r.reflection?X(r.reflection.height*Oe.reach,Oe.reachMin,Math.max(Oe.reachMin,Oe.reachMax)):0,Is=Math.max(.01,Oe.depth)*Math.max(1,Math.min(r.hx,r.hy,On||1/0))/B;H("uMirror",X(Oe.line)*le,Oe.band*le,Is,X(Oe.dim)),H("uSoft",Math.max(0,Oe.soft)*On/B);let oo=Math.max(Oe.near+Oe.mid+Oe.far,.001);H("uSeen",Oe.near/oo,Oe.mid/oo,Oe.far/oo,Math.max(0,Oe.gain)),H("uBounce",Math.max(0,Oe.bounce),X(Oe.tint)*ne),H("uFall",Math.max(.05,Oe.fall)),H("uUnder",Math.max(0,Oe.under),Math.max(Oe.under+.001,Oe.underFull)),H("uBendCurve",Math.max(.05,vt.bendCurve??1.6)),H("uEdgeBand",.35*Math.max(.05,vt.bendDepth??1)),H("uSaturation",Math.max(0,vt.saturation??1)),H("uFrostEdge",Math.max(.05,vt.frostEdge??1)),H("uShadow",r.shadow*r.strength),H("uShadowSoft",r.shadowSoftness),H("uShadowOffset",r.shadowOffset),H("uShadowFlush",r.shadowFlush?1:0),H("uSurface",...r.surface),H("uColor",...r.color),H("uEdgeClear",r.edgeClear),H("uBorder",...r.border??r.color);let so=r.outline&&r.outline.alpha>0?Math.max(0,r.outline.width):0;H("uBorderWidth",r.border?(Math.max(0,r.borderWidth??1)+so)/B:0),H("uOutline",...r.outline?.color??r.color,so?X(r.outline.alpha):0),H("uOutlineWidth",so/B),H("uBorderAlpha",X(r.borderAlpha??1));let{aim:Bo,mix:Ns}=bt(r);H("uLightDir",Math.cos(Bo),Math.sin(Bo)),H("uLightMix",Ns);let qt=r.glow??He(n);H("uGlow",(qt?.x??0)/B,(qt?.y??0)/B,(qt?.r??0)/B,Math.max(0,qt?.amount??0)),H("uGlowHalo",qt?.halo?qt.halo.around==="blob"&&et?2:1:0,X(qt?.halo?.amount??0)),H("uGlowBlob",X(qt?.blob??1));let tt=mt.get(n),rn=r.lightOf&&r.lightOf!==n?mt.get(r.lightOf):void 0;if(rn)tt={...rn,x:rn.x+rn.sx-rn.bodyX-r.screenX,y:rn.y+rn.sy-r.screenY};else if(Fe.on&&r.pointerLight!==!1){if(!tt){let Lt=I(n);tt={glow:{x:0,v:0},x:0,y:0,press:!1,key:!1,free:!!Lt&&getComputedStyle(Lt).pointerEvents==="none",sx:0,sy:0,hx:0,hy:0,bodyX:0,blob:null,onBlob:!1},mt.set(n,tt)}tt.sx=r.screenX+r.bodyX,tt.sy=r.screenY,tt.hx=r.hx,tt.hy=r.hy,tt.bodyX=r.bodyX,tt.blob=et?{x:et.x,y:et.y,hx:et.hx,hy:et.hy}:null;let K=tt.press||Ee.id!==-1&&Q(n,tt)&&te(n);K!==tt.press&&(pt=!0,K&&(tt.x=Ee.x-r.screenX,tt.y=Ee.y-r.screenY,tt.onBlob=ce(tt)&&(Math.abs(Ee.x-tt.sx)>tt.hx||Math.abs(Ee.y-tt.sy)>tt.hy))),tt.press=K}let yn=tt?ht(tt,r):null;yn?H("uLight",yn[0]/B,yn[1]/B,yn[2]/B,yn[3]):H("uLight",0,0,1,0);let en=n.button===!0&&Xt.on?Bt.get(n):void 0,Gn=en?Math.min(Wt,en.length/Jt):0;H("uNearCount",Gn),Gn&&H("uNearFade",Math.max(.01,Xt.lightFade));for(let K=0;K<Gn;K++){let Lt=je[K];for(let Rt=0;Rt<Lt.length;Rt++){let Ht=K*Jt+Rt*4;H(Lt[Rt],en[Ht],en[Ht+1],en[Ht+2],en[Ht+3])}H(nn[K],en[K*Jt+Jt-2],en[K*Jt+Jt-1])}if(Y&&b.sent.length===qe.length&&qe.every((K,Lt)=>K===b.sent[Lt]))return;b.sent=qe.slice(),(e.width<x||e.height<_)&&(e.width=Math.max(e.width,x),e.height=Math.max(e.height,_)),t.viewport(0,0,x,_),t.activeTexture(t.TEXTURE0),$&&Me?$.held=y($.back,Me.back.canvas,!0,lt):t.bindTexture(t.TEXTURE_2D,$?.back.tex??L.back),t.activeTexture(t.TEXTURE1),$&&Me?.front&&Pe?y($.front,Me.front.canvas,!1):t.bindTexture(t.TEXTURE_2D,Pe&&$?.front.tex||L.front),t.activeTexture(t.TEXTURE2),Le?y(Le.pic,ae.canvas,!0):t.bindTexture(t.TEXTURE_2D,me&&he.get(n)?.pic.tex||L.back),Dt();let Ao=ie&&!et?.material?Math.max(0,ie.blur??0)*Math.min(1,Math.max(.05,vt.frostEdge??1))*v:0,Vt=Ao>=J.sigma&&4*r.hx*r.hy*v*v>=J.area?Math.min(J.most,Math.floor(Ao/J.texel)):0,Po=Vt>=2?Math.ceil(x/Vt)+1:0,Fo=Vt>=2?Math.ceil(_/Vt)+1:0;if(Vt>=2&&Z(Po,Fo)){let K=1/(Vt*C.w),Lt=1/(Vt*C.h);t.activeTexture(t.TEXTURE3),t.bindTexture(t.TEXTURE_2D,L.front),t.bindFramebuffer(t.FRAMEBUFFER,C.fbo),t.invalidateFramebuffer(t.FRAMEBUFFER,[t.COLOR_ATTACHMENT0]),t.viewport(0,0,Po,Fo),t.uniform4f(ee,1,Vt,K,Lt),t.drawArrays(t.TRIANGLES,0,3),t.bindFramebuffer(t.FRAMEBUFFER,null),t.viewport(0,0,x,_),t.bindTexture(t.TEXTURE_2D,C.tex),t.uniform4f(ee,2,Vt,K,Lt),ge=2}else ge&&(t.uniform4f(ee,0,1,0,0),ge=0);let Pt=to(r,v,x,_,Gn,!!qt?.halo);Pt&&(t.enable(t.SCISSOR_TEST),t.scissor(Pt.x,_-Pt.y-Pt.h,Pt.w,Pt.h)),t.drawArrays(t.TRIANGLES,0,3),n.ctx.clearRect(0,0,x,_),Pt?(t.disable(t.SCISSOR_TEST),n.ctx.drawImage(e,Pt.x,e.height-_+Pt.y,Pt.w,Pt.h,Pt.x,Pt.y,Pt.w,Pt.h)):n.ctx.drawImage(e,0,e.height-_,x,_,0,0,x,_),n.drawn?.()},hn=new Set,no=n=>{let o=!1;for(let h of[...hn])h(n)?o=!0:hn.delete(h);return o},w=!1,k=0,P=n=>{let o=k?Math.min((n-k)/1e3,.03333333333333333):.016666666666666666;k=n,w=no(o),w?requestAnimationFrame(P):k=0},O=()=>{w||!hn.size||(w=!0,requestAnimationFrame(P))},q=0,ue=0,V=n=>{if(q=0,dt)return;let o=ue?Math.min((n-ue)/1e3,1/30):1/60;ue=n;let h=ft.matches,m=We.active&&!h?1:0,r=We.mix;We.mix+=(m-We.mix)*Math.min(1,o*6),Math.abs(We.mix-m)<.002&&(We.mix=m);let b=We.moved||We.mix!==r;We.moved=!1;let l=We.mix!==m;g=A||l,no(o)&&(l=g=!0);let v=Xt.on;if(!v&&Bt.size){for(let B of Bt.keys())B.near=void 0,B.dirty=!0;Bt.clear()}let x=[],_=sn;sn=!1;for(let B of Ke){let ie=B.step(o,h),Y=it(B,o,h),$=ie||Y,Me=ye(B,o,h),Pe=Ae(B,o,h),Ne=Me||Pe;($||Ne)&&(l=g=!0);let lt=v&&B.button===!0;if(lt&&B.visible!==wn.has(B)&&(_=!0),!B.visible)continue;let ne=B.repaint===!0;if($||Ne||B.dirty||ne||b){let le=B.dirty;B.dirty=!1,B.repaint=!1,lt?x.push({v:B,refresh:le,repaint:$||le||ne}):Zt(B,le,$||le||ne)}}if(v&&(x.length||_)){let B=new Map;for(let $ of x)B.set($.v,$.v.lens($.refresh));let{changed:ie,regrouped:Y}=eo(B);for(let $ of x)Zt($.v,$.refresh,$.repaint||Y.has($.v),B.get($.v));for(let $ of ie)$.visible&&!x.some(Me=>Me.v===$)&&Zt($,!1,Y.has($),B.get($))}if(pt&&(l=!0),pt=!1,l)for(let B of Te)B.busy=!0;if(Te.length=0,A=l,l)oe();else{q||(ue=0);let B=!1;for(let[ie,Y]of he)Y.busy&&(Y.busy=!1,Y.due=!0,Y.at=0,ie.repaint=!0,B=!0);B&&oe()}},oe=()=>{!q&&!dt&&(q=requestAnimationFrame(V))},Je=()=>{for(let n of Ke)n.dirty=!0;oe()};window.addEventListener("pointermove",n=>{n.pointerType==="mouse"&&(We.x=n.clientX,We.y=n.clientY,We.active=!0,We.moved=!0,oe())},{passive:!0}),document.documentElement.addEventListener("pointerleave",()=>{We.active=!1,We.moved=!0,oe()}),window.addEventListener("pointerdown",n=>{if(!Ye.on||n.button!==0||ft.matches||!(n.target instanceof Node)||Kt.has(n))return;let o=null,h=null;for(let b of Ke){let l=I(b);if(!(b.pull!==!0||!l||!l.contains(n.target)||l.matches(':disabled, [data-disabled], [aria-disabled="true"]'))){if(Ce.get(b)?.by)return;(!h||h.contains(l))&&(o=b,h=l)}}if(!o||!h)return;let m=Mt(o);if(!m.moved){let b=getComputedStyle(h).translate;m.own=!b||b==="none"?null:b.split(" ")}let r=ot(h,m);m.by={id:n.pointerId,x:n.clientX,y:n.clientY,nowX:n.clientX,nowY:n.clientY,cx:r.x,cy:r.y,lastX:r.x,lastY:r.y,size:Math.max(h.offsetWidth,h.offsetHeight)},m.driftX=m.driftY=0,o.held=!0,oe()},{passive:!0,capture:!0}),window.addEventListener("pointermove",n=>{for(let o of Ce.values())o.by?.id===n.pointerId&&(o.by.nowX=n.clientX,o.by.nowY=n.clientY,oe())},{passive:!0,capture:!0});let ve=n=>{for(let[o,h]of Ce)h.by?.id===n.pointerId&&(gt(o,h),oe())};window.addEventListener("pointerup",ve,{passive:!0,capture:!0}),window.addEventListener("pointercancel",ve,{passive:!0,capture:!0});let ke=()=>{We.moved=!0,oe()};window.addEventListener("pointermove",n=>{!Fe.on||n.pointerId!==Ee.id||(Ee.x=n.clientX,Ee.y=n.clientY,Ee.over=n.target,ke())},{passive:!0,capture:!0}),window.addEventListener("pointerdown",n=>{!Fe.on||n.button!==0||Kt.has(n)||(Ee.x=n.clientX,Ee.y=n.clientY,Ee.over=n.target,Ee.id=n.pointerId,ke())},{passive:!0,capture:!0});let fe=n=>{if(n.pointerId===Ee.id){Ee.id=-1;for(let o of mt.values())o.press=!1;ke()}};window.addEventListener("pointerup",fe,{passive:!0,capture:!0}),window.addEventListener("pointercancel",fe,{passive:!0,capture:!0}),window.addEventListener("pointerdown",n=>{if(n.button!==0||Kt.has(n)||!(n.target instanceof Node))return;let o=n.target instanceof Element?n.target.closest(Se):null,h=o&&!o.matches('[data-disabled], [aria-disabled="true"]')?o:null,m=null,r=null;for(let l of Ke){let v=I(l);!v||v.matches(':disabled, [data-disabled], [aria-disabled="true"]')||(l.button===!0?!(l.pressArea??v).contains(n.target):!h||l.choices===!1||!l.visible||!v.contains(h))||(!r||r.contains(v))&&(m=l,r=v)}let b=m&&re(m,n.clientX,n.clientY,m.button===!0?void 0:h??void 0);b&&(b.by=n.pointerId)},{passive:!0,capture:!0});let _e=n=>{for(let o of xe.values())o.by===n.pointerId&&(o.by=-1,oe())};window.addEventListener("pointerup",_e,{passive:!0,capture:!0}),window.addEventListener("pointercancel",_e,{passive:!0,capture:!0});let st=n=>{if(n.key!==" "&&n.key!=="Enter")return;let o=n.type==="keydown";if(o&&n.repeat)return;if(!o){for(let v of xe.values())v.key=!1;return oe()}let h=document.activeElement;if(!h)return;let m=h.closest(Se),r=m&&!m.matches('[data-disabled], [aria-disabled="true"]')?m:null,b=null,l=null;for(let v of Ke){let x=I(v);if(!(!x||x.matches(':disabled, [data-disabled], [aria-disabled="true"]')))if(v.button===!0){if(!h.contains(v.canvas))continue;let _=re(v);_&&(_.key=!0)}else r&&v.choices!==!1&&v.visible&&x.contains(r)&&(!l||l.contains(x))&&(b=v,l=x)}if(b&&r){let v=r.getBoundingClientRect(),x=re(b,v.left+v.width/2,v.top+v.height/2,r);x&&(x.key=!0)}oe()};window.addEventListener("keydown",st,!0),window.addEventListener("keyup",st,!0),window.addEventListener("focusout",()=>{for(let n of xe.values())n.key=!1;oe()},!0);let Et=n=>{if(n.key!==" "&&n.key!=="Enter")return;let o=n.type==="keydown";if(o&&(!Fe.on||n.repeat))return;let h=document.activeElement;for(let[m,r]of mt){let b=o&&!r.free&&!!h&&h.contains(m.canvas);b&&!r.key&&!r.press&&(r.x=r.bodyX,r.y=0),r.key=b}oe()};return window.addEventListener("keydown",Et,!0),window.addEventListener("keyup",Et,!0),window.addEventListener("focusout",()=>{for(let n of mt.values())n.key=!1;oe()},!0),new MutationObserver(Je).observe(document.documentElement,{attributes:!0,attributeFilter:["class","data-theme","style"]}),new MutationObserver(Je).observe(document.body,{attributes:!0,attributeFilter:["data-theme"],subtree:!0}),window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change",Je),window.addEventListener("resize",Je,{passive:!0}),e.addEventListener("webglcontextlost",()=>{dt=!0;for(let n of Ke)n.lost(),n.ctx.clearRect(0,0,n.canvas.width,n.canvas.height);for(let[n,o]of Ce){let h=I(n);n.held=!1,h&&o.moved&&(h.style.translate=""),h&&o.scaled&&(h.style.scale="")}Ce.clear(),O(),Un=void 0}),{add:n=>{Ke.add(n),sn=!0,oe()},remove:n=>{Ke.delete(n),mt.delete(n),xe.delete(n),n.button===!0&&(sn=!0,oe()),Bt.delete(n),wn.delete(n),n.near=void 0;let o=Ce.get(n);if(o){Ce.delete(n),n.held=!1;let r=I(n);r&&o.moved&&(r.style.translate=""),r&&o.scaled&&(r.style.scale="")}let h=he.get(n);h&&(he.delete(n),clearTimeout(h.timer),t.deleteTexture(h.pic.tex));let m=G.get(n);m&&(G.delete(n),t.deleteTexture(m.back.tex),t.deleteTexture(m.front.tex))},wake:oe,light:(n,o)=>{n.button===!0||o?.press?re(n,void 0,void 0,void 0,o?.on,o?.press===!0&&n.button!==!0,o?.brief):re(n,void 0,void 0,o?.on??I(n)??void 0,void 0,!1,o?.brief)},lit:n=>(xe.get(n)?.glow.x??0)>.004||(mt.get(n)?.glow.x??0)>.004,drive:n=>(hn.add(n),dt?O():oe(),()=>{hn.delete(n)}),resolveColor:Ot}}var Un;function cn(){return typeof window>"u"?null:(Un===void 0&&(Un=na()),Un)}var fo=80,Xn=fo*1.35/120,oa=.12,sa=.35,aa=100,ra=80;function Ko(e,t,s){let p=getComputedStyle(e).borderTopLeftRadius;return p.endsWith("%")?Math.min(t,s)*parseFloat(p)/100:parseFloat(p)||0}var jo=new WeakMap;function Jo(e,t,s,p,d,u,f,E){let R=jo.get(t);R||jo.set(t,R=new Map);let i=R.get(s);if(!i){let a=t.cloneNode(!0);a.removeAttribute("class"),a.setAttribute("xmlns","http://www.w3.org/2000/svg"),a.setAttribute("width",String(u)),a.setAttribute("height",String(f)),a.style.color=s,i=new Image,i.onload=E,i.src=`data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(a))}`,R.set(s,i)}i.complete&&i.naturalWidth&&e.drawImage(i,p,d,u,f)}var Qo=e=>!!e&&e!=="transparent"&&!/rgba\(.*,\s*0\)$/.test(e)&&!/\/\s*0\)$/.test(e);function ia(e,t,s,p,d,u){let f=s.getBoundingClientRect(),E;try{E=Intl.getCanonicalLocales(document.documentElement.lang)[0]}catch{}let R=i=>{if(i instanceof HTMLCanvasElement||i.hasAttribute("data-glass-highlight"))return;let a=getComputedStyle(i);if(a.display==="none"||a.visibility==="hidden")return;let y=i.getBoundingClientRect(),M=y.left-f.left,F=y.top-f.top;if(i instanceof SVGSVGElement){if(y.width<1||y.height<1)return;Jo(e,i,d(a.color),M,F,y.width,y.height,u),Jo(t,i,p,M,F,y.width,y.height,u);return}if(a.display!=="contents"&&y.width>1&&y.height>1){let T=Math.min(parseFloat(a.borderTopLeftRadius)||0,y.width/2,y.height/2);Qo(a.backgroundColor)&&(e.beginPath(),e.roundRect(M,F,y.width,y.height,T),e.fillStyle=a.backgroundColor,e.fill());let N=parseFloat(a.borderTopWidth)||0;N>0&&a.borderTopStyle!=="none"&&Qo(a.borderTopColor)&&(e.beginPath(),e.roundRect(M+N/2,F+N/2,y.width-N,y.height-N,Math.max(0,T-N/2)),e.lineWidth=N,e.strokeStyle=a.borderTopColor,e.stroke())}for(let T of i.childNodes)if(T instanceof Element)R(T);else if(T.nodeType===Node.TEXT_NODE&&T.textContent?.trim()){let N=document.createRange();N.selectNodeContents(T);let z=N.getBoundingClientRect();if(z.width<1)continue;let D=T.textContent.trim(),S=a.textTransform==="uppercase"?D.toLocaleUpperCase(E):a.textTransform==="lowercase"?D.toLocaleLowerCase(E):D;for(let[U,se]of[[e,d(a.color)],[t,p]]){U.font=`${a.fontStyle} ${a.fontWeight} ${a.fontSize} ${a.fontFamily}`,U.letterSpacing=a.letterSpacing==="normal"?"0px":a.letterSpacing,U.textAlign="left",U.textBaseline="alphabetic";let G=U.measureText(S);U.fillStyle=se,U.fillText(S,z.left-f.left,z.top-f.top+(z.height-G.fontBoundingBoxAscent-G.fontBoundingBoxDescent)/2+G.fontBoundingBoxAscent)}}};R(s)}function la(e,t={}){let s=window.matchMedia("(prefers-reduced-motion: reduce)"),p=()=>s.matches||(t.isReducedMotion?t.isReducedMotion():!1),d=document.createElement("canvas");d.setAttribute("aria-hidden","true"),d.className="glass-lens-canvas",d.style.cssText="position:absolute;z-index:30;max-width:none;pointer-events:none;width:0;height:0;",e.prepend(d);let u=d.getContext("2d"),f=u?cn():null,E=I=>{e.style.setProperty("--lens-x",`${I.toFixed(1)}px`)},R=()=>[...e.querySelectorAll('[role="radio"], [role="tab"]')].map(I=>{let ce=e.getBoundingClientRect(),Q=I.getBoundingClientRect();return{el:I,x:Q.left-ce.left+Q.width/2,y:Q.top-ce.top+Q.height/2,w:Q.width,h:Q.height}}),i=(I,ce)=>{let Q=null,te=1/0;for(let ye of R()){let Se=Math.abs(ye.x-I)+Math.abs(ye.y-ce)*4;Se<te&&(te=Se,Q=ye)}return Q};if(!u||!f){d.remove();let I=-1,ce=0,Q=!1,te=null,ye=()=>{let Ae=e.querySelector("[data-glass-highlight]")?.parentElement;if(!Ae)return;let He=e.getBoundingClientRect(),Ce=Ae.getBoundingClientRect();Ce.width>=2&&E(Ce.left-He.left)},Se=re=>{if(re.pointerId!==I)return;let Ae=e.getBoundingClientRect(),He=re.clientX-Ae.left;if(!Q&&Math.abs(He-ce)<4)return;Q=!0;let Ce=R(),Mt=i(He,Ae.height/2);if(Mt&&Ce.length){let ot=Ce.map(it=>it.x),gt=X(He,Math.min(...ot),Math.max(...ot));E(gt-Mt.w/2),Mt.el!==te&&(te=Mt.el,t.onHoverChange?.(Mt.el))}},xe=re=>{if(re.pointerId===I){if(I=-1,removeEventListener("pointermove",Se),removeEventListener("pointerup",xe),removeEventListener("pointercancel",xe),Q&&re.type==="pointerup"){let Ae=e.getBoundingClientRect(),He=i(re.clientX-Ae.left,Ae.height/2);He&&!He.el.querySelector("[data-glass-highlight]")&&He.el.click()}te=null,ye()}},De=re=>{re.button!==0||I!==-1||!(re.target instanceof Element&&re.target.closest('[role="radio"], [role="tab"]'))||(I=re.pointerId,Q=!1,ce=re.clientX-e.getBoundingClientRect().left,addEventListener("pointermove",Se),addEventListener("pointerup",xe),addEventListener("pointercancel",xe))};return e.addEventListener("pointerdown",De),ye(),{sync:ye,refreshTheme:ye,destroy:()=>{e.removeEventListener("pointerdown",De),removeEventListener("pointermove",Se),removeEventListener("pointerup",xe),removeEventListener("pointercancel",xe)},hasWebGL:!1}}let a=null,y=!1,M=!1,F=-1,T=!1,N=null,z=null,D=!1,S=!1,U=0,se=0,G=null,ae=[0,0,0],Te=[1,1,1],he="white",be=[1,1,1],we=null,c=I=>{let[ce,Q,te]=I.map(ye=>ye<=.04045?ye/12.92:((ye+.055)/1.055)**2.4);return .2126*ce+.7152*Q+.0722*te},g=I=>{let ce=f.resolveColor(I),Q=c([0,1,2].map(ye=>j(be[ye],ce[ye],ce[3]))),te=c(be);return(Math.max(Q,te)+.05)/(Math.min(Q,te)+.05)},A=I=>g(he)>=g(I)?he:I,L={x:0,v:0},W={x:0,v:0},J={x:0,v:0},ee={x:0,v:0},ge={x:0,v:0},C={x:0,v:0},Z={x:1,v:0},$e=I=>{L.x=I.x,W.x=I.y,J.x=I.w,ee.x=I.h,ge.x=I.r??Math.min(I.w,I.h)/2,L.v=W.v=J.v=ee.v=ge.v=0,E(I.x-I.w/2)},xt=()=>{y=!1,C.x=C.v=0,D=S=!1,Z.x=1,Z.v=0,G?.cancel(),G=null,a&&$e(a),delete e.dataset.glassMoving,delete e.dataset.glassTraveling,Re.dirty=!0,setTimeout(()=>{let I=e.querySelector("[data-glass-highlight]")?.parentElement;!y&&I&&(he=getComputedStyle(I).color)},400)},qe=!1,Ve=()=>{y||!a||($e(a),y=!0)},Re={canvas:d,ctx:u,dirty:!1,visible:!1,step:(I,ce)=>{if(!y||!a)return!1;if(ce||p())return xt(),!1;let Q=a;if(N!==null){let gt=R(),it=i(N,z??W.x);if(it&&gt.length){let bt=gt.map(ht=>ht.x);Q={x:X(N,Math.min(...bt),Math.max(...bt)),y:it.y,w:it.w,h:it.h,r:a.r},it.el!==we&&(we=it.el,t.onHoverChange?.(it.el))}}else D&&(Q={x:L.x,y:W.x,w:J.x,h:ee.x,r:a.r});let te=N!==null?Ft.drag:Ft.slide,ye=Be(L,Q.x,te,I),Se=Be(W,Q.y,te,I),xe=Be(J,Q.w,te,I),De=Be(ee,Q.h,te,I),re=Q.r!==null&&Be(ge,Q.r,te,I);E(L.x-J.x/2);let Ae=N===null&&Math.hypot(L.x-Q.x,W.x-Q.y)>a.w*.06;qe&&!Ae&&!M&&!D&&!S&&f.light(Re,{brief:!0}),qe=Ae;let He=M||Ae||D;!He||S?delete e.dataset.glassTraveling:"glassMoving"in e.dataset&&(e.dataset.glassTraveling="");let Ce=Be(C,He?1:0,Ft.press,I),Mt=Be(Z,S?0:1,Ft.press,I);if(S&&Z.x<.02)return xt(),!1;let ot=ye||Se||xe||De||Ce||re||Mt;return!ot&&!M&&!D&&!f.lit(Re)&&xt(),ot},lens:()=>{if(!y||!a)return null;let I=X(Z.x,0,1.15);if(I<.02)return null;let ce=X(C.x,-.12,1.15),Q=X(C.x),te=1-Q,ye=16,Se=Math.max(a.h,ee.x),xe=Math.round(Se*.3+6),De=Math.round(Se*1.1+8),re=e.getBoundingClientRect(),Ae=ee.x/fo*I,He=1+sa*ce,Ce=J.x/2*(1+oa*ce)*I,Mt=ee.x/2*He*I,ot=j(fo*.42,62*Xn,Q),gt=a.r===null,it=gt?999:Math.min(ge.x*He*I,Ce,Mt);return{left:-ye,top:-xe,width:e.offsetWidth+2*ye,height:e.offsetHeight+xe+De,unit:Ae,cx:ye+L.x,cy:xe+W.x,hx:Ce,hy:Mt,radius:it,bodyX:0,bevel:gt?ot:Math.min(ot,it/Ae*1.2),band:gt?void 0:ot*.35,shadow:.12*j(.55,1,Q),shadowSoftness:34*Xn*j(.6,1,Q),shadowOffset:22*Xn*j(.5,1,Q),strength:Q,color:ae,surface:Te,edgeClear:0,refraction:{paint:(bt,ht)=>{bt.translate(ye,xe),ht.translate(ye,xe),ia(bt,ht,e,he,A,()=>{Re.dirty=!0,f.wake()})},refract:j(6,37,Q)*Xn*j(.06,1,Q),magnify:.12*Q,dispersion:.12*Q,blurCenter:j(.35,4,te),blurEdge:j(2.2,4,te),frost:te},cursorLight:!window.matchMedia("(pointer: coarse)").matches,pointerLight:!0,reflection:window.matchMedia("(pointer: coarse)").matches?void 0:{height:Se,paint:(bt,ht)=>{zn(bt,document.body,{left:re.left-ye,top:re.top-xe,width:e.offsetWidth+2*ye,height:e.offsetHeight+xe+De},ht,{skip:Wt=>Wt===d||Wt.hasAttribute("data-glass-skip"),onStale:()=>{Re.dirty=!0,f.wake()}})}},screenX:re.left+L.x,screenY:re.top+W.x}},drawn:()=>{!y||"glassMoving"in e.dataset||(e.dataset.glassMoving="",e.dataset.glassTraveling="")},lost:()=>{clearTimeout(U),clearTimeout(se),M=!1,F=-1,N=z=null,xt()}},H=()=>{let I=e.querySelector("[data-glass-highlight]"),ce=I?.parentElement;if(!I||!ce)return null;let Q=e.getBoundingClientRect(),te=ce.getBoundingClientRect();if(te.width<2||te.height<2)return null;let ye=f.resolveColor(getComputedStyle(I).backgroundColor);ae=[ye[0],ye[1],ye[2]];let Se=f.resolveColor(gn(e.parentElement));Te=[Se[0],Se[1],Se[2]];let xe=f.resolveColor(getComputedStyle(e).backgroundColor);be=[j(Se[0],xe[0],xe[3]),j(Se[1],xe[1],xe[3]),j(Se[2],xe[2],xe[3])];let De=getComputedStyle(ce);y||(he=De.color);let re=Ko(I,te.width,te.height);(De.overflowX!=="visible"||De.overflowY!=="visible")&&(re=Math.max(re,Ko(ce,te.width,te.height)));let Ae=te.width,He=te.height;return{x:te.left-Q.left+Ae/2,y:te.top-Q.top+He/2,w:Ae,h:He,r:re>=Math.min(Ae,He)/2-.5?null:re}},rt=(I=!0)=>{let ce=he,Q=a,te=H();if(!!te&&!!Q&&Math.abs(te.x-Q.x)<.5&&Math.abs(te.y-Q.y)<.5&&Math.abs(te.w-Q.w)<.5&&Math.abs(te.h-Q.h)<.5&&te.r===Q.r){te&&!y&&E(te.x-te.w/2);return}if(D&&(D=S=!1,clearTimeout(se),G?.cancel(),G=null),!I||T||!te||!Q||!Re.visible||p()){a=te,y&&!M?xt():te&&E(te.x-te.w/2);return}he=ce,Ve(),a=te,Re.dirty=!0,f.wake()},Dt=()=>{let I=H();I&&(a=I),Re.dirty=!0,y&&f.wake()};rt(!1);let Ue=0,Ke=0,ft=!1,dt=I=>I.clientX-e.getBoundingClientRect().left,yt=()=>{if(U=0,!M||y||!a||!Re.visible)return;let I=N??Ue,ce=i(I,Ke);if(!ce)return;let Q=R().map(ye=>ye.x);$e({x:X(I,Math.min(...Q),Math.max(...Q)),y:ce.y,w:ce.w,h:ce.h,r:a.r}),Z.x=Z.v=0,C.x=1,C.v=0,D=y=!0,N=I,z=Ke;let te=e.querySelector("[data-glass-highlight]");G=te?.animate([{opacity:getComputedStyle(te).opacity},{opacity:0}],{duration:140,easing:"ease-out",fill:"both"})??null,f.wake()},Ge=()=>{se=0,!(!D||M)&&(S=!0,G?.reverse(),f.wake())},Ct=I=>{if(I.pointerId!==F)return;let ce=dt(I);!ft&&Math.abs(ce-Ue)<4||(ft=!0,N=ce,U&&(clearTimeout(U),yt()),f.wake())},Ie=I=>{if(I.pointerId===F){if(F=-1,we=null,removeEventListener("pointermove",Ct),removeEventListener("pointerup",Ie),removeEventListener("pointercancel",Ie),clearTimeout(U),U=0,M=!1,ft&&N!==null&&I.type==="pointerup"){let ce=i(N,z??W.x);ce&&!ce.el.querySelector("[data-glass-highlight]")?(ce.el.dispatchEvent(new MouseEvent("mousedown",{bubbles:!0,cancelable:!0,button:0})),ce.el.click()):D=!1}D&&(I.type==="pointercancel"?Ge():se=window.setTimeout(Ge,ra)),N=z=null,f.wake()}},Ot=I=>{if(T=!1,I.button!==0||F!==-1||p()||!a||!Re.visible)return;let ce=I.target instanceof Element?I.target.closest('[role="radio"], [role="tab"]'):null;if(!ce)return;clearTimeout(U),clearTimeout(se),S&&xt(),M=!0,F=I.pointerId,ft=!1,we=ce,Ue=dt(I),Ke=I.clientY-e.getBoundingClientRect().top,!y&&!ce.querySelector("[data-glass-highlight]")&&!ce.matches(':disabled, [aria-disabled="true"], [data-disabled]')?U=window.setTimeout(yt,aa):Ve(),addEventListener("pointermove",Ct),addEventListener("pointerup",Ie),addEventListener("pointercancel",Ie),f.wake()},We=()=>{T=!0};e.addEventListener("pointerdown",Ot),e.addEventListener("keydown",We,{capture:!0});let Ee=e.style.touchAction;e.style.touchAction="pan-y";let mt=new IntersectionObserver(([I])=>{Re.visible=I.isIntersecting,Re.visible&&!a&&rt(!1)});mt.observe(e);let pt=new ResizeObserver(()=>{y||rt(!1)});return pt.observe(e),f.add(Re),{sync:rt,refreshTheme:Dt,hasWebGL:!0,destroy:()=>{f.remove(Re),u.clearRect(0,0,d.width,d.height),d.remove(),mt.disconnect(),pt.disconnect(),e.removeEventListener("pointerdown",Ot),e.removeEventListener("keydown",We,{capture:!0}),removeEventListener("pointermove",Ct),removeEventListener("pointerup",Ie),removeEventListener("pointercancel",Ie),clearTimeout(U),clearTimeout(se),G?.cancel(),e.style.touchAction=Ee,delete e.dataset.glassMoving,delete e.dataset.glassTraveling}}}window.LiquidGlassLens={mount:la};var mo=1.07,ca=1.035,ua=.06,da=5,un=new Map,$n=new Set,bn=null,ha=()=>window.matchMedia("(pointer: coarse)").matches;function Zo(){let e=window;return window.matchMedia("(prefers-reduced-motion: reduce)").matches||typeof e.sfReduceMotion=="function"&&e.sfReduceMotion()||document.body.classList.contains("power-save-mode")}function fa(e){return $n.add(e),bn||(bn=new MutationObserver(()=>{$n.forEach(t=>t())}),bn.observe(document.body,{attributes:!0,attributeFilter:["class"]})),()=>{$n.delete(e),$n.size===0&&bn&&(bn.disconnect(),bn=null)}}function ma(e,t={}){if(un.has(e))return un.get(e);let s=cn();if(!s)return()=>{};let p=t.swell??!0,d=t.pull??!0,u=ha();e.setAttribute("data-glass-host","");let f=document.createElement("canvas");f.setAttribute("aria-hidden","true"),f.className="lg-host-canvas",f.style.cssText="position:absolute;z-index:-1;max-width:none;pointer-events:none;width:0;height:0;",e.prepend(f);let E=f.getContext("2d");if(!E)return f.remove(),()=>{};let R=0,i=0,a=null,y=[[.2,.2,.24],[.2,.2,.24]],M=null,F=[.09,.09,.11],T=!1,N=!1,z=!1,D={x:0,v:0},S={x:1,v:0},U={x:0,v:0},se={x:0,v:0},G=!1,ae=!1,Te="",he="",be=()=>{let C=Math.max(R,i);return C>0?1+da/C:mo},we={canvas:f,ctx:E,host:d||p?e:void 0,dirty:!0,visible:!1,pull:d&&!Zo(),step:(C,Z)=>{if(Z||Zo())return D.x=ae?1:0,D.v=0,S.x=1,S.v=0,U.x=U.v=0,se.x=se.v=0,we.grow=1,!1;let $e=be(),xt=p?ae?Math.min(mo,$e):G?Math.min(ca,$e):1:1,qe=Be(D,ae?1:0,Ft.press,C),Ve=Be(S,xt,Ft.press,C),Re=Be(U,p&&G&&!ae?1:0,Ft.hoverX,C),H=Be(se,p&&G&&!ae?1:0,Ft.hoverY,C);return we.grow=S.x,qe||Ve||Re||H},lens:C=>{if(C){if(R=e.offsetWidth,i=e.offsetHeight,R<2||i<2)return null;let pt=getComputedStyle(e).borderTopLeftRadius,I=pt.endsWith("%")?Math.min(R,i)*parseFloat(pt)/100:parseFloat(pt)||0;a=I>=Math.min(R,i)/2-.5?null:I;let ce=s.resolveColor(gn(e.parentElement));F=[ce[0],ce[1],ce[2]];let Q=document.body.classList.contains("light-mode"),te="glassReady"in e.dataset,ye=e.style.transition;e.style.transition="none",te&&delete e.dataset.glassReady;let Se=getComputedStyle(e),xe=s.resolveColor(Se.backgroundColor),De=Se.borderTopStyle==="solid"&&parseFloat(Se.borderTopWidth)||0,re=s.resolveColor(Se.borderTopColor),Ae=[xe[0],xe[1],xe[2]],He=xe[3];if(Se.backgroundImage!=="none"&&He<.1){let it=Se.backgroundImage.match(/rgba?\([^)]+\)|#[0-9a-f]{3,8}/i);if(it){let bt=s.resolveColor(it[0]);Ae=[bt[0],bt[1],bt[2]],He=Math.max(bt[3],.9)}}te&&(e.dataset.glassReady="",getComputedStyle(e).backgroundColor),e.style.transition=ye,He<.28&&(Ae=Q?[.96,.97,.99]:[.22,.23,.28],He=Q?.85:.72);let Ce=Ln(F,Ae,He),ot=.2126*Ce[0]+.7152*Ce[1]+.0722*Ce[2]>.52?"light":"dark";e.dataset.glassTone!==ot&&(e.dataset.glassTone=ot);let gt=De>0&&re[3]>.02?Ln(Ce,[re[0],re[1],re[2]],re[3]):Q?[.82,.84,.9]:[.36,.38,.46];N=!1,y=[Ce,Ce],M=[gt,gt]}if(R<2||i<2||N)return T&&(T=!1,delete e.dataset.glassReady),null;let Z=X(D.x,-.12,1.15),$e=Math.max(.5,S.x),xt=j(1,Math.min(mo,be()),Z)/$e,qe=i*ua/$e,Ve=i/2*xt+qe*se.x,Re=R/2*xt+qe*U.x,H=we.pulled?.sx??1,rt=we.pulled?.sy??1,Dt=H===1&&rt===1?0:Math.max(R,i)<=Ye.smallUntil?Ye.smallStretchMax:Ye.stretchMax,Ue=p?Math.ceil(uo(i)/4)+2:0,Ke=Math.max(8,Math.ceil(Re*(1+Dt)-R/2+2),Ue),ft=Math.max(10,Math.ceil(Ve*(1+Dt)-i/2+2),Ue),dt=Math.max(ft,Math.round(i*.75+4)),yt=`${Ke+R/2}px ${ft+i/2}px`,Ge=H===1&&rt===1?"":`${(1/H).toFixed(6)} ${(1/rt).toFixed(6)}`;(Ge!==Te||Ge&&yt!==he)&&(f.style.transformOrigin=he=yt,f.style.scale=Te=Ge);let Ct=e.getBoundingClientRect(),Ie=X(D.x),Ot=i/_n,We=j(_n*.42,62,Ie),Ee=a===null?999:a*(Ve/(i/2));return{left:-Ke,top:-ft,width:R+2*Ke,height:i+ft+dt,unit:Ot,cx:Ke+R/2,cy:ft+i/2,hx:Re*H,hy:Ve*rt,radius:Ee,bodyX:0,bevel:We,shadow:.12*j(.55,1,Ie),shadowSoftness:34*j(.6,1,Ie),shadowOffset:22*j(.5,1,Ie),strength:1,color:y[1],border:M?M[1]:void 0,surface:F,edgeClear:.25,cursorLight:!u,pointerLight:!0,screenX:Ct.left+R/2,screenY:Ct.top+i/2}},drawn:()=>{T||(T=!0,e.dataset.glassReady="")},lost:()=>{T=!1,delete e.dataset.glassReady}},c=()=>{u||e.matches(':disabled, [aria-disabled="true"]')||(G=!0,z&&s.wake())},g=()=>{G=!1,ae=!1,z&&s.wake()},A=C=>{C.button!==0||e.matches(':disabled, [aria-disabled="true"]')||(ae=!0,z&&(s.light(we),s.wake()))},L=()=>{ae&&(ae=!1,z&&s.wake())};e.addEventListener("pointerenter",c),e.addEventListener("pointerleave",g),e.addEventListener("pointerdown",A),addEventListener("pointerup",L),addEventListener("pointercancel",L);let W=new IntersectionObserver(([C])=>{let Z=C.isIntersecting;we.visible=Z,Z&&!z?(z=!0,we.dirty=!0,s.add(we)):!Z&&z&&(z=!1,s.remove(we),E.clearRect(0,0,f.width,f.height),T=!1,delete e.dataset.glassReady)});W.observe(e);let J=new ResizeObserver(()=>{z&&(we.dirty=!0,s.wake())});J.observe(e);let ee=fa(()=>{z&&(we.dirty=!0,s.wake())}),ge=()=>{un.delete(e),z&&(z=!1,s.remove(we)),E.clearRect(0,0,f.width,f.height),f.remove(),W.disconnect(),J.disconnect(),ee(),e.removeEventListener("pointerenter",c),e.removeEventListener("pointerleave",g),e.removeEventListener("pointerdown",A),removeEventListener("pointerup",L),removeEventListener("pointercancel",L),delete e.dataset.glassReady,delete e.dataset.glassTone,e.removeAttribute("data-glass-host"),e.style.transform=""};return un.set(e,ge),ge}var pa=[".changelog-btn",".home-date",".submit-btn",".fab-empty-bed",".rc-confirm-action",".sf-save-action-btn","#sw-update-now"],Rn=null;function es(e=document){for(let t of pa)e.querySelectorAll(t).forEach(s=>{!un.has(s)&&!s.closest(".modal-card")&&!s.hasAttribute("data-glass-skip")&&ma(s,{swell:!0,pull:!0})})}function ts(){es(document),Rn||(Rn=new MutationObserver(e=>{for(let t of e)for(let s of t.addedNodes)s instanceof Element&&es(s)}),Rn.observe(document.body,{childList:!0,subtree:!0}))}function ns(){Rn?.disconnect(),Rn=null;for(let[,e]of[...un])e();un.clear()}var po={after:120,apart:50},os=0,ga=0;function ba(e,t){let s=()=>{let p=Math.max(os,ga+po.after)-performance.now();if(p>0)return e(window.setTimeout(s,p));os=performance.now()+po.apart,e(0),t()};e(window.setTimeout(s,po.after))}var hs=`
${ho}
@layer components{:where([data-glass-host]){position:relative;isolation:isolate}}
[data-glass-host],[data-glass-anchor]{-webkit-tap-highlight-color:transparent}
[data-glass-host][data-glass-ready]{background:transparent!important;border-color:transparent!important;box-shadow:none!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important}
`,ss=120,as=.6,ut={tint:.6,darkTint:.6,dark:[0,0,0],blur:10.25,frostMix:.89,frostEdge:1.15,saturation:1.5,bendCurve:12,bendDepth:.7},xa=.92,jt={alpha:.08,darkAlpha:.79,width:.3},Za={tint:ut.tint,blur:ut.blur,optics:{borderColor:"#000000",borderAlpha:jt.alpha,borderWidth:jt.width,frostMix:ut.frostMix,frostEdge:ut.frostEdge,saturation:ut.saturation,bendDepth:ut.bendDepth,bendCurve:ut.bendCurve,dark:{tintColor:"#000000",borderColor:"#ffffff",borderAlpha:jt.darkAlpha}}},qn=16,wa=1,go=28,va=56,ze=Vo,bo=":is([role=option],[role=menuitem],[data-glass-item])",rs=":is([role=option],[role=menuitem],[data-glass-item],[data-glass-pick])",ya=":is([role=listbox],[role=menu],[data-glass-list])",is=.07,fs=["--glass-ride-x","--glass-ride-y","--glass-zoom","--glass-clip","--glass-soft"],Ma={omega:28,zeta:1},Ea={omega:16,zeta:1},Sa=.3,ls=1.08,Ta=1.04,La=.08,Ra=6,ka=.16,cs=.7,xo={lift:.55,bloom:7,alpha:.65},wo={duration:.4,gap:.01,blur:10},Vn=1.06,Ca=2,us=(e,t)=>e*(window.devicePixelRatio||1)>=Ca?`blur(${e.toFixed(t)}px)`:"";function Ba(e,t,s,p,d){let u=Math.min(e.r,e.hx,e.hy),f=i=>{let a=Math.abs(t*i)+p*i,y=Math.abs(s*i)+d*i;if(a>e.hx+.5||y>e.hy+.5)return!1;let M=a-(e.hx-u),F=y-(e.hy-u);return M<=0||F<=0||M*M+F*F<=(u+.5)*(u+.5)};if(f(1))return 1;let E=.2,R=1;for(let i=0;i<12;i++){let a=(E+R)/2;f(a)?E=a:R=a}return E}var ms=`
${ho}
${[...fs,"--glass-list-lit"].map(e=>`@property ${e}{syntax:'*';inherits:false}`).join(`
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
[data-glass-anchor][data-glass-label=in] :is([data-glass-char],svg){animation:glass-char var(--glass-letter-time,${wo.duration}s) var(--glass-letter-ease,ease-out) both;animation-delay:calc(var(--glass-at,0s) + var(--glass-c,0) * ${wo.gap}s)}
[data-glass-anchor][data-glass-morphing] :is([data-glass-char],svg){opacity:0}
@keyframes glass-char{from{opacity:0;filter:blur(${wo.blur}px) brightness(0)}to{opacity:1;filter:blur(0) brightness(1)}}
@keyframes glass-char-fade{from{opacity:0}}
@keyframes glass-hold{to{opacity:0}}
[data-glass-popup]:not([data-glass-off])[data-ending-style]>[data-glass-hold]{animation:glass-hold 60s linear forwards}
@media (prefers-reduced-motion:reduce){
[data-glass-anchor]:not([data-glass-label=in]) :is([data-glass-char],svg){opacity:1!important;animation:none!important}
[data-glass-anchor][data-glass-label=in] :is([data-glass-char],svg){animation:glass-char-fade .15s ease-out both!important}
[data-glass-popup]:not([data-glass-off])[data-ending-style]>[data-glass-hold]{animation:none}
}
`,ds=()=>({canvas:document.createElement("canvas"),ctx:null,key:"",at:0,stale:!0,fill:"",size:"",left:0,top:0,sx:0,sy:0,pinned:[],rigid:!1,scrolled:!1,timer:0});function Yn(e,t,s){let p,d=()=>qo(p)==="quick",u=t==="morph",f=t==="grow",E=s==="bottom"?-1:1,R=null,i=null,a=null,y=null,M=null,F=null,T={x:0,v:0},N={x:0,v:0},z={x:0,v:0},D={x:0,v:0},S={x:0,v:0},U=0,se={x:0,v:0},G=0,ae=!1,Te={x:0,v:0},he={x:0,v:0},be={x:0,v:0},we={x:1,v:0},c={x:0,v:0},g={x:0,v:0},A={x:0,y:0},L=0,W=!1,J=!1,ee="",ge=w=>{ee!==w&&(ee=w,i&&(w?i.dataset.glassLabel=w:delete i.dataset.glassLabel))},C=0,Z=(w,k)=>1-Xe(2,2.4,w/Math.max(k,1)),$e=()=>{let w=u?Wn:ln,k=u?$o:Sn;if(C<=0)return w;if(C>=1)return k;let P={...w};for(let O of Object.keys(P))P[O]=j(w[O],k[O],C);return P},xt=0,qe=!1,Ve=!1,Re=!1,H=!1,rt=0,Dt=!0,Ue=!1,Ke=!1,ft=!1,dt=!1,yt=!1,Ge=[],Ct=0,Ie=null,Ot=!1,We=!1,Ee=1,mt=[1,1,1],pt=[1,1,1],I=as,ce=ut.tint,Q=[1,1,1],te=!0,ye=24,Se=()=>!!a&&a.hasAttribute("data-open")&&!a.hasAttribute("data-ending-style"),xe=()=>y?.getAnimations().forEach(w=>w.finish()),De=0,re=0,Ae=-1,He=-1,Ce=(w,k,P,O)=>{if(!a)return!1;if(f){let ke=P?w:Xe(nt.contentFrom,Math.max(nt.contentTo,nt.contentFrom+.01),X(T.x));re=!P&&!w?Math.min(ke,Math.max(0,re-k/Math.max(nt.closeFade,.01))):ke,De=re>0?99:0}else if(u){let ke=P?w:Xe(0,Math.max(de.contentFade,.01),X(S.x));re=!P&&!w&&de.closeSoft>.5?Math.min(ke,Math.max(0,re-k/Math.max(de.closeFade,.01))):ke,De=re>0?99:0}else O!==void 0?(De=O,re=Math.max(0,re-k/is)):P?(De=w?99:0,re=w):w?(re=1,T.x>ze.itemsAt&&(De=Math.min(De+k,99))):(re=Math.max(0,re-k/is),re||(De=0));let q=a.style,ue=(ke,fe)=>{q.getPropertyValue(ke)!==fe&&q.setProperty(ke,fe)},V=a.querySelectorAll(bo),oe=V.length;if(De===0)Ae=-1;else if(Ae<0||oe!==He){Ae=0,He=oe;for(let ke of V)Ae=Math.max(Ae,parseFloat(ke.style.getPropertyValue("--glass-i")||getComputedStyle(ke).getPropertyValue("--glass-i"))||0)}let Je=Math.max(ze.itemsFade,.01);ue("--glass-items",(Ae<0?De:Math.min(De,Math.max(Ae,oe)*ze.itemsGap+Je)).toFixed(3)),ue("--glass-out",re.toFixed(3)),ue("--glass-gap",String(ze.itemsGap)),ue("--glass-fade",String(Je));let ve=!u&&!f&&(!!w||O!==void 0)&&De<oe*ze.itemsGap+ze.itemsFade;return ve!=="glassArriving"in a.dataset&&(ve?a.dataset.glassArriving="":delete a.dataset.glassArriving),u||f?!1:w?ve:re>0},Mt=new WeakMap,ot=(w,k,P)=>{let O=Mt.get(w);O||Mt.set(w,O={}),O[k]!==P&&(O[k]=P,w.style.setProperty(k,P))},gt=null,it=()=>gt?.isConnected&&a?.contains(gt)?gt:gt=a?.querySelector(ya)??null,bt=()=>{let w=a?.getBoundingClientRect();return w&&w.width>2&&w.height>2?w:null},ht=!1,Wt=()=>{if(!u||!i||de.closeSoft>.5)return;let w=bt(),k=i.getBoundingClientRect(),P=w?w.top+w.height/2-(k.top+k.height/2):0;z.x=0,z.v=(P<-4?1:-1)*de.kick*de.closeKick/Math.max(de.weight,.1),ht=z.v!==0},je=()=>{M&&(M.dirty=!0),F&&(F.dirty=!0),R?.wake()},nn=(w,k,P=1,O=!1,q=!O&&!Se())=>{if(!i||f&&O)return;f&&(q=!1);let ue=i.getBoundingClientRect();c.x<.08&&(g.x=g.v=0);let V=O?1/0:.5;A.x=w===void 0?0:X(w-(ue.left+ue.width/2),-ue.width*V,ue.width*V),A.y=k===void 0?0:X(k-(ue.top+ue.height/2),-ue.height*V,ue.height*V),C=Z(i.offsetWidth,i.offsetHeight);let oe=$e();xt=Math.min(Math.max(c.x,0)+P*(O?oe.select:1),oe.stack),W=q,J=O,L=oe.hold},Jt=w=>{let k=W&&Se(),P=$e(),O=k?T.x<P.coverUntil:Ve||M?.held===!0||L>0;L=Math.max(0,L-w);let q=Be(c,O?xt:0,{omega:O?P.riseSpeed:k?P.coverFadeSpeed:P.fadeSpeed,zeta:1},w),ue=Be(g,O||c.x>.004?1:0,{omega:P.spreadSpeed,zeta:1},w);return L>0||q||ue&&c.x>.004},on=()=>1+2*Ra/Math.max(i?.offsetWidth??1,1),Zn=(w,k)=>{if(!i)return!1;let P=!Se()&&T.x<.004;if(k)return Te.x=he.x=be.x=Te.v=he.v=be.v=we.v=0,we.x=1,c.x=c.v=g.x=g.v=L=0,M&&(M.grow=1),rt=0,Dt=P,ge(""),!1;P&&!Dt&&(u&&de.closeSoft>.5||(rt=ka),u&&de.closeSoft<=.5&&c.x<cs&&nn(void 0,void 0,cs-Math.max(c.x,0),!1,!1),u&&ge("in")),P||ge(""),Dt=P;let O=rt>0;rt=Math.max(0,rt-w);let q=(qe||O)&&P?1:0;M&&(M.pull=P);let ue=(Ve||M?.held===!0)&&P,V=ue?Math.min(ls,on()):q?Math.min(Ta,on()):1,oe=Be(Te,ue?1:0,Ft.press,w),Je=Be(he,q,Ft.hoverX,w),ve=Be(be,q,Ft.hoverY,w),ke=Be(we,V,Ft.press,w);M&&(M.grow=we.x);let fe=Jt(w);return oe||Je||ve||ke||fe||O},Bt=()=>({frost:ce,blur:ut.blur,bendCurve:ut.bendCurve,bendDepth:ut.bendDepth,borderAlpha:te?jt.alpha:jt.darkAlpha,borderWidth:jt.width,color:Q,saturation:ut.saturation,borderShade:te?0:1}),wn=()=>{if(!i)return null;let w=i.getBoundingClientRect(),k=Math.max(.5,Number(we.x.toFixed(4))),P={x:M?.pulled?.sx??1,y:M?.pulled?.sy??1},O=k===1&&P.x===1&&P.y===1?w:new DOMRect(w.left+(w.width-i.offsetWidth)/2,w.top+(w.height-i.offsetHeight)/2,i.offsetWidth,i.offsetHeight);if(O.width<2||O.height<2)return null;C=Z(O.width,O.height);let q=j(1,Math.min(ls,on()),X(Te.x,-.12,1.15)),ue=O.height*La,V=bt(),oe=X(N.x,0,1.1),Je=Math.round(z.x*128)/128,ve=u?0:Je;V&&(Ee=V.top<O.top?-1:1);let ke=V?oe*Xe(0,.6,X(T.x)):0,fe={cx:O.left+O.width/2,cy:O.top+O.height/2+Ee*(ze.triggerSag*ke-ze.triggerJolt*ve)+(u?E*de.throw*Je:0),hx:(O.width/2*q+ue*he.x)*P.x-1.5*ke+3.2*ve,hy:(O.height/2*q+ue*be.x)*P.y+ke-2*ve},_e,st=0;if(Ke=!1,V&&!u&&!f){let ne=X(T.x,-.04,1.08),le=X(ne),me=Ee<0?O.top:O.bottom,Le=Ee<0?V.bottom:V.top,ct=Ee<0?V.top:V.bottom,pe=Ee*ze.panelJolt*ve*Xe(0,.35,le),Qe=j(me-Ee*6,Le-Ee*ze.neckPull*oe,Xe(0,Sa,le))+pe,St=j(me-Ee,ct,ne)+pe*.5,at=j(O.width*.3,V.width/2,ne)*(1-.012*ve),wt=Math.max(Math.abs(St-Qe)/2,.5);st=Xe(0,48,Ee*(St-me));let Tt=1-Xe(2,2.4,O.width/O.height),Gt=Math.max(j(ze.neckSoftness,ze.smallNeckSoftness,Tt)*oe*Xe(0,90,Ee*(St-me)),.05);Ke=Gt>2*Math.max(Ee*(Qe-(fe.cy+Ee*fe.hy)),0),_e={x:j(fe.cx,V.left+V.width/2,le)-fe.cx,y:(Qe+St)/2-fe.cy,hx:at,hy:wt,r:Math.min(j(ye,ye*1.8,oe),at,wt),k:Gt,neck:{x:0,w:Math.max(O.width*j(.2,.6,X(oe)),Tt*O.height*j(ze.smallNeck,ze.smallNeckWide,X(oe)))},fade:{amount:X(ze.smallEdgeFade)*Tt,reach:ze.smallEdgeReach},material:Bt()}}let Et;if(V&&u&&a){let ne=Math.abs(V.height-O.height)>=Math.abs(V.width-O.width),le=T.x,me=D.x,Le=X(1-de.pinch*(le-me),.5,1.3),ct=Math.max(j(j(Math.min(fe.hx,fe.hy),fe.hx,X(de.seed)),V.width/2,ne?me:le)*(ne?Le:1),1),pe=Math.max(j(fe.hy,V.height/2,ne?le:me)*(ne?1:Le),1),Qe=j(fe.cx,V.left+V.width/2,ne?me:le),St=j(fe.cy,V.top+V.height/2,ne?le:me)-E*de.drop*(X(le)-Math.min(se.x,X(le))),at=Math.min(j(Math.min(ct,pe),ye,Xe(Math.min(de.cornersFrom,.99),1,X(S.x))),ct,pe),wt=it();st=Xe(0,48,2*Math.max(ct-fe.hx,pe-fe.hy)),_e={x:Qe-fe.cx,y:St-fe.cy,hx:ct,hy:pe,r:at,k:de.gooey>.5?Math.max(de.softness,.05):.05,material:Bt()};let Tt=ct/(V.width/2),Gt=pe/(V.height/2),It=Math.sqrt(Tt*Gt);Et={cx:Qe,cy:St,hx:ct,hy:pe,r:at,zoomX:j(1,X(It*X(Tt/It,1/Vn,Vn),.1,1.5),X(de.zoom)),zoomY:j(1,X(It*X(Gt/It,1/Vn,Vn),.1,1.5),X(de.zoom)),list:wt&&{L:V.left+a.clientLeft+wt.offsetLeft,T:V.top+a.clientTop+wt.offsetTop,W:wt.offsetWidth,H:wt.offsetHeight}}}let n;if(V&&f&&a){let ne=T.x,le=V.top>=O.bottom-.5||V.bottom<=O.top+.5,me=V.left>=O.right-.5||V.right<=O.left+.5,Le=Math.abs(V.left+V.width/2-fe.cx)/Math.max(V.width,1),ct=Math.abs(V.top+V.height/2-fe.cy)/Math.max(V.height,1),pe=le===me?ct>=Le:le,Qe=On=>ne>=1?ne:On?1-(1-Math.max(ne,0))**nt.lead:Math.max(ne,0)**nt.follow,St=Qe(!pe),at=Qe(pe),wt=Math.max(j(fe.hx,V.width/2,St),.5),Tt=Math.max(j(fe.hy,V.height/2,at),.5),Gt=j(fe.cx,V.left+V.width/2,St),It=j(fe.cy,V.top+V.height/2,at),Ze=Math.min(wt,Tt),$t=X(ne),et=j(Math.min(fe.hx,fe.hy),Math.min(ye,Ze),$t),At=Math.min(Ze,Math.max(et,2*nt.round*Ze)),fn=Math.min(Ze,j(et,At,1-Xe(nt.roundFrom,Math.max(nt.roundUntil,nt.roundFrom+.01),$t))),vt=it();st=Xe(0,48,2*Math.max(wt-fe.hx,Tt-fe.hy)),_e={x:Gt-fe.cx,y:It-fe.cy,hx:wt,hy:Tt,r:fn,k:.05,material:Bt()},n={cx:Gt,cy:It,hx:wt,hy:Tt,r:fn,list:vt&&{L:V.left+a.clientLeft+vt.offsetLeft,T:V.top+a.clientTop+vt.offsetTop,W:vt.offsetWidth,H:vt.offsetHeight}}}let o=X(T.x),h=V?f?Xe(nt.frostFrom,Math.max(nt.frostTo,nt.frostFrom+.01),o):u?Xe(de.frostFrom,Math.max(de.frostTo,de.frostFrom+.01),X(S.x)):(1-Xe(0,.35,X(oe)))*Xe(.35,.8,o):0,m={y:fe.cy-(O.top+O.height/2),sx:1+(3.2*ve-1.5*ke)/(O.width/2),sy:1+(ke-2*ve)/(O.height/2)},r=V?.75*Ee*ze.panelJolt*ve*Xe(0,.35,X(T.x)):0,b=$e(),l=W&&_e&&b.cover>0?Xe(0,1,o):0,v=X(g.x),x=u&&J&&de.closeSoft>.5&&!Se(),_=x?1-Xe(0,1,o):0,B=O.height*k*(J?b.selectReach+b.selectSpread*v:b.reach+b.spread*v),ie=c.x>.004?{x:j(j(A.x,0,_),_e?.x??0,l),y:j(j(A.y-m.y,0,_),_e?.y??0,l),r:j(j(B,Math.min(B,O.height*k*de.closeGlowReach),_),Math.max(B,2*b.cover*Math.hypot(_e?.hx??0,_e?.hy??0)),l),amount:Math.max(0,c.x)*b.amount*(J&&!x?Xe(Math.min(b.selectLeave,.99),1,o):1),blob:W||J?1:0,spill:b.halo}:void 0,Y={hostLeft:i.clientLeft,hostTop:i.clientTop,left:a?.clientLeft??0,top:a?.clientTop??0},$=!!Et&&Ot&&(o>=.004||Se()),Me=window.devicePixelRatio||1,Pe=ne=>Math.round(ne*Me)/Me,Ne={left:Pe(O.left),top:Pe(O.top),right:Pe(O.right),bottom:Pe(O.bottom)},lt=!!n&&h>=.999&&o>=nt.labelTo;return{a:O,c:V,sc:k,stretch:P,seam:Ne,body:fe,blob:_e,t:o,card:h,out:st,sway:m,ride:r,lit:ie,edge:Y,morph:Et,grow:n,onPanel:$,parted:f?lt:u?!!_e&&h>=.999:h>0&&!Ke}},sn=null,vn=!1,Pn=()=>(vn||(vn=!0,sn=wn(),queueMicrotask(()=>vn=!1)),sn),eo=w=>{let k=(o,h,m,r)=>{o&&(m===r?o.style.removeProperty(h):o.style.getPropertyValue(h)!==m&&o.style.setProperty(h,m))},P=it();if(k(i,"--glass-sway-y",`${w.sway.y.toFixed(2)}px`,"0.00px"),k(i,"--glass-sway-sx",w.sway.sx.toFixed(4),"1.0000"),k(i,"--glass-sway-sy",w.sway.sy.toFixed(4),"1.0000"),f){let o=w.grow?Xe(nt.labelFrom,Math.max(nt.labelTo,nt.labelFrom+.01),w.t):0;i&&o>0!="glassMorphing"in i.dataset&&(o>0?i.dataset.glassMorphing="":delete i.dataset.glassMorphing),k(i,"--glass-label",(1-o).toFixed(3),"1.000"),k(i,"--glass-label-blur",`${(nt.labelBlur*o).toFixed(2)}px`,"0.00px");let h=w.grow,m=h?.list,r=h&&m?[h.cy-h.hy-m.T,m.L+m.W-(h.cx+h.hx),m.T+m.H-(h.cy+h.hy),h.cx-h.hx-m.L]:null,b=!!h&&!!r&&re>0&&r.some(v=>v>.5);k(P,"--glass-clip",b?`inset(${r.map(v=>`${v.toFixed(1)}px`).join(" ")} round ${h.r.toFixed(1)}px)`:"","");let l=re>0&&re<1?nt.contentBlur*(1-re):0;k(P,"--glass-soft",us(l,1),"");return}if(!u)return k(P,"--glass-ride-y",`${w.ride.toFixed(2)}px`,"0.00px");let O=Xe(0,de.labelOut,w.t);i&&O>0!="glassMorphing"in i.dataset&&(O>0?i.dataset.glassMorphing="":delete i.dataset.glassMorphing),k(i,"--glass-label",(1-O).toFixed(3),"1.000"),k(i,"--glass-label-blur",`${(de.labelBlur*O).toFixed(2)}px`,"0.00px");let q=w.morph,ue=q?.list,V=(o,h)=>{if(!w.lit)return"";let m=Math.hypot(o-w.lit.x,h-w.lit.y)/Math.max(w.lit.r,1),r=w.lit.amount*Math.exp(-m*m);return r<.02?"":`brightness(${(1+r*xo.lift).toFixed(3)}) drop-shadow(0 0 ${(xo.bloom*Math.min(r,1)).toFixed(1)}px rgb(255 255 255 / ${(xo.alpha*Math.min(r/2,1)).toFixed(3)}))`};if(k(i,"--glass-lit",V(0,0),""),k(P,"--glass-list-lit",q&&w.lit?.blob?V(q.cx-w.body.cx,q.cy-w.body.cy):"",""),!q||!ue||!w.c||Math.abs(T.x-1)<.001&&Math.abs(D.x-1)<.001&&S.x>.999&&se.x>.9995){for(let o of fs)k(P,o,"","");return}let oe=Ba(q,(ue.L+ue.W/2-(w.c.left+w.c.width/2))*q.zoomX,(ue.T+ue.H/2-(w.c.top+w.c.height/2))*q.zoomY,ue.W/2*q.zoomX,ue.H/2*q.zoomY),Je=q.zoomX*oe,ve=q.zoomY*oe,ke=ue.L+ue.W/2,fe=ue.T+ue.H/2,_e=q.cx+(ke-(w.c.left+w.c.width/2))*Je,st=q.cy+(fe-(w.c.top+w.c.height/2))*ve,Et=[ue.H/2+(q.cy-q.hy-st)/ve,ue.W/2-(q.cx+q.hx-_e)/Je,ue.H/2-(q.cy+q.hy-st)/ve,ue.W/2+(q.cx-q.hx-_e)/Je],n=de.contentBlur*(1-Xe(0,1,X(S.x)));k(P,"--glass-ride-x",`${(_e-ke).toFixed(2)}px`,""),k(P,"--glass-ride-y",`${(st-fe).toFixed(2)}px`,""),k(P,"--glass-zoom",`${Je.toFixed(4)} ${ve.toFixed(4)}`,""),k(P,"--glass-clip",`inset(${Et.map(o=>`${o.toFixed(1)}px`).join(" ")} round ${(q.r/Je).toFixed(1)}px / ${(q.r/ve).toFixed(1)}px)`,""),k(P,"--glass-soft",us(n,2),"")},an=(w,k,P,O,q=0)=>{let ue=k.a.height*k.sc/ss;return{width:w.W,height:w.H,unit:ue,cx:k.body.cx-w.L,cy:k.body.cy-w.T,hx:k.body.hx,hy:k.body.hy,radius:999,bodyX:0,blob:k.blob,bevel:ss*.42,shadow:.12*j(.55,1,k.t),shadowSoftness:34*j(.6,1,k.t),shadowOffset:22*j(.5,1,k.t),strength:1-q,tune:{bendCurve:j(1.6,ut.bendCurve,q),bendDepth:j(1,ut.bendDepth,q),saturation:j(1,ut.saturation,q),frostEdge:ut.frostEdge,fresnel:1-q},color:q>0?Ln(pt,Q,q):pt,border:q>0?te?[0,0,0]:[1,1,1]:void 0,borderAlpha:q>0?q*(te?jt.alpha:jt.darkAlpha):void 0,borderWidth:q>0?jt.width:void 0,surface:mt,edgeClear:.2,cursorLight:q<.5,glow:k.lit&&(k.blob&&!k.parted&&k.lit.blob?{...k.lit,halo:{around:"blob",amount:k.out*k.lit.spill}}:k.lit),refraction:{paint:V=>{let oe=Yo(mt),Je=oe!==P.fill;P.fill=oe,V.fillStyle=oe,V.fillRect(0,0,w.W,w.H);let ve=V.canvas,ke=`${ve.width}:${ve.height}:${w.L}:${w.T}:${Math.round(scrollX)}:${Math.round(scrollY)}`,fe=performance.now();P.ctx||(P.ctx=P.canvas.getContext("2d"));let _e={left:w.L,top:w.T,right:w.L+w.W,bottom:w.T+w.H},st=P.rigid&&P.size===`${ve.width}:${ve.height}`&&Math.abs(w.L-P.left+scrollX-P.sx)<.05&&Math.abs(w.T-P.top+scrollY-P.sy)<.05&&!P.pinned.some(h=>{let m=h.getBoundingClientRect();return m.width>0&&m.height>0&&m.right>_e.left&&m.left<_e.right&&m.bottom>_e.top&&m.top<_e.bottom}),Et=fe-P.at>120,n=st&&P.scrolled;P.scrolled=!1;let o=!!P.ctx&&(P.stale||ke!==P.key&&!st||!Ue&&Et&&!n);if(clearTimeout(P.timer),P.timer=0,n&&Et&&!o&&!Ue&&ba(h=>P.timer=h,()=>{P.stale=!0,M&&(M.repaint=!0),F&&(F.repaint=!0),R?.wake()}),P.ctx&&o){P.stale=!1,P.key=ke,P.at=fe,P.size=`${ve.width}:${ve.height}`,P.left=w.L,P.top=w.T,P.sx=scrollX,P.sy=scrollY,(P.canvas.width!==ve.width||P.canvas.height!==ve.height)&&(P.canvas.width=ve.width,P.canvas.height=ve.height),P.ctx.setTransform(1,0,0,1,0,0),P.ctx.clearRect(0,0,ve.width,ve.height),P.ctx.setTransform(V.getTransform());let h={pinned:[],touched:!1,loose:!1};co(P.ctx,document.body,{origin:{left:w.L,top:w.T},region:_e,skip:m=>m===i||m===a||m.hasAttribute("data-glass-skip"),onStale:()=>{P.stale=!0,O()},found:h}),P.pinned=h.pinned,P.rigid=!h.loose&&!h.touched}return V.save(),V.setTransform(1,0,0,1,0,0),V.drawImage(P.canvas,0,0),V.restore(),o||Je},refract:44,magnify:0,dispersion:j(.12,0,q),blurCenter:.35,blurEdge:2.2,frost:j(I,ce,q),blur:ut.blur*q,blurMix:ut.frostMix},screenX:k.body.cx,screenY:k.body.cy}},Fn=(w,k)=>({height:k,paint:(P,O)=>{zn(P,document.body,{left:w.L,top:w.T,width:w.W,height:w.H},O,{skip:q=>q===i||q===a||q.hasAttribute("data-glass-skip"),onStale:je})}}),Dn=(w,k)=>w.grow&&w.blob?{cx:w.grow.cx-k.L,cy:w.grow.cy-k.T,hx:w.grow.hx,hy:w.grow.hy,radius:w.grow.r,blob:void 0,glow:w.lit&&{...w.lit,x:w.lit.x-w.blob.x,y:w.lit.y-w.blob.y,halo:void 0},screenX:w.grow.cx,screenY:w.grow.cy}:null,Qt=()=>{if(!i||!R)return;let w=R.resolveColor(gn(i.parentElement));mt=[w[0],w[1],w[2]];let k=.2126*w[0]+.7152*w[1]+.0722*w[2]>.5;if(pt=k?[1,1,1]:[0,0,0],I=as,ce=k?ut.tint:ut.darkTint,Q=k?[1,1,1]:ut.dark,"glassFill"in i.dataset){let O="glassReady"in i.dataset;O&&delete i.dataset.glassReady;let q=R.resolveColor(getComputedStyle(i).backgroundColor);O&&(i.dataset.glassReady=""),q[3]>.02&&(pt=[q[0],q[1],q[2]],I=1,ce=xa,Q=pt,k=.2126*pt[0]+.7152*pt[1]+.0722*pt[2]>.5)}te=k;let P=k?"light":"dark";if(i.dataset.glassTone!==P&&(i.dataset.glassTone=P),a){a.dataset.glassTone!==P&&(a.dataset.glassTone=P),ye=parseFloat(getComputedStyle(a).borderTopLeftRadius)||24;let O=`${i.offsetWidth}px`;e&&a.style.width!==O&&(a.style.width=O)}},to=w=>{let k=w?.parentElement,P=w?.getContext("2d");if(R=cn(),!w||!k||!P||!R)return()=>{};let O=R;i=k,k.dataset.glassAnchor="",p&&(k.dataset.glassTempo=p);let q=ds(),ue=[q],V=(l,v)=>{let x=Se()?1:0,_=!!bt();if(v)return T.x=D.x=S.x=se.x=x,T.v=D.v=S.v=se.v=N.x=N.v=z.x=z.v=0,ht=!1,Ce(x,l,!0),Ge=[],Ie=null,x||xe(),Ue=!1;if(x&&T.x===0&&!dt){!Ve&&!L&&c.x<.08&&nn(void 0,void 0,1,!1,!0);for(let ne of[...ue,Zt])ne&&(ne.stale=!0);Ge=[],Ct=0}if(f){if(dt=!!x,x&&!_)return Ue=!0;let ne=x?{omega:2*Math.PI/Math.max(d()?Tn.menu.open:nt.open,.05),zeta:1-X(nt.openBounce,0,.95)}:{omega:2*Math.PI/Math.max(d()?Tn.menu.close:nt.close,.05),zeta:1-X(nt.closeBounce,0,.95)};return Ue=Be(T,x,ne,l),Ce(x,l,!1),!x&&T.x<=.012&&Math.abs(T.v)<=.15?(T.x=T.v=0,ae||(ae=!0,Ce(0,l,!0),xe(),je()),Ue=!1):ae=!1,Ue}if(d()){let ne=u?Tn.morph:Tn.stretch;l*=x?ne.open:ne.close}if(x)G=0,ht=!1;else if(u&&Ie===null&&T.x>.004&&G<de.closeDelay)return G+=l,Ue=!0;let B=u&&de.closeSoft>.5;if(!x&&Ie===null&&Ge.length>1&&T.x>.004&&!B){let ne=(a?.querySelectorAll(bo).length??0)*ze.itemsGap+ze.itemsFade,le=Ge.length-1,me=Le=>u?Math.abs(Le.open-1)<.012&&Math.abs(Le.cross-1)<.012&&Le.calm>.95&&Math.abs(Le.rc)<.01&&Le.drop>.995:Le.open>=.995&&Le.bridge<=.02&&Le.reveal>=ne;for(;le>0&&me(Ge[le]);)le--;Ie=Ge[Math.min(le+1,Ge.length-1)].t}if(x&&Ie!==null){let ne=Ie;Ge=Ge.filter(le=>le.t<=ne),Ct=ne,Ie=null,T.v=D.v=S.v=N.v=z.v=0,dt=T.x>.02}if(Ie!==null){if(Ie-=l*(u?de.closePace:ze.closeSpeed/Math.max(ze.openSpeed,.1)),Ie<=0)return Ie=null,Ge=[],T.x=T.v=D.x=D.v=S.x=S.v=se.x=se.v=N.x=N.v=z.x=z.v=0,dt=yt=ft=!1,Ce(0,l,!0),Wt(),xe(),je(),Ue=ht;let ne=Ge.length-2;for(;ne>0&&Ge[ne].t>Ie;)ne--;let le=Ge[ne],me=Ge[ne+1],Le=X((Ie-le.t)/Math.max(me.t-le.t,1e-4));return T.x=j(le.open,me.open,Le),N.x=j(le.bridge,me.bridge,Le),z.x=j(le.rc,me.rc,Le),D.x=j(le.cross,me.cross,Le),S.x=j(le.calm,me.calm,Le),se.x=j(le.drop,me.drop,Le),se.v=0,T.v=D.v=S.v=N.v=z.v=0,yt=le.snapped,ft=Ke,Ce(0,l,!1,j(le.reveal,me.reveal,Le)),Ue=!0}if(u){let ne={omega:B?de.closeSpeed:de.openSpeed*1.5,zeta:1},le=Math.max(de.weight,.1);x&&!dt&&(dt=!0,T.x>.02?U=Math.max(de.openDelay,de.dropDelay):(U=0,z.v+=de.kick/le)),x||(dt=!1);let me=x===1&&U<de.openDelay;x&&(U+=l);let Le=me||Be(T,x,x?{omega:de.openSpeed,zeta:de.openDamping}:ne,l),ct=me||Be(D,x,x?{omega:de.crossSpeed,zeta:de.crossDamping}:ne,l),pe=me||Be(S,x,x?{omega:de.calmSpeed,zeta:1}:ne,l),Qe=x===1&&U>=de.dropDelay,St=x===1&&!Qe||Be(se,Qe?1:x,x?{omega:de.dropSpeed,zeta:Math.min(de.dropDamping,1)}:ne,l),at=Be(z,0,x||ht?{omega:de.swingSpeed/Math.sqrt(le),zeta:Math.min(de.swingDamping,.999)}:ne,l);return at&&Math.abs(z.x)<.006&&Math.abs(z.v)<.02&&(z.x=z.v=0,at=!1),Ce(x,l,!1),!x&&Math.max(T.x,D.x,S.x)<.004?((T.x||D.x||S.x)&&(Wt(),at=ht),T.x=T.v=D.x=D.v=S.x=S.v=se.x=se.v=0,at||(z.x=z.v=0,ht=!1),(ht||!ae)&&(xe(),je()),ae=!ht,Ue=ht):(ae=!1,Ue=Le||ct||pe||at||St,x&&Ue&&Ge.length<1500&&(Ct+=l,Ge.push({t:Ct,open:T.x,bridge:0,rc:z.x,reveal:De,snapped:!1,cross:D.x,calm:S.x,drop:se.x})),Ue)}let ie=Math.max(ze.weight,.1),Y=ze.kick/ie,$=Be(T,x,x?{omega:ze.openSpeed,zeta:ze.openDamping}:{omega:ze.closeSpeed,zeta:.7},l),Me=_&&(x?T.x<ze.detachAt:!0),Pe=Be(N,Me?1:0,Me||!x?Ma:yt?Ea:{omega:ze.snapSpeed,zeta:1},l);x&&!dt&&T.x>.02&&(dt=!0,z.v+=Y*.5),x||(dt=yt=!1),ft&&!Ke&&x&&!yt&&(yt=!0,z.v+=Y),!ft&&Ke&&!x&&(z.v+=Y*.5),ft=Ke;let Ne=Be(z,0,{omega:ze.recoilSpeed/Math.sqrt(ie),zeta:Math.min(ze.recoilDamping,.999)},l);Ne&&Math.abs(z.x)<.006&&Math.abs(z.v)<.02&&(z.x=z.v=0,Ne=!1);let lt=Ce(x,l,!1);return!x&&T.x<.004&&xe(),Ue=$||Pe||Ne||lt,x&&Ue&&Ge.length<1500&&(Ct+=l,Ge.push({t:Ct,open:T.x,bridge:N.x,rc:z.x,reveal:De,snapped:yt,cross:0,calm:0,drop:0})),Ue},oe={canvas:w,ctx:P,dirty:!0,visible:!1,choices:f,pull:!0,grow:1,step:(l,v)=>{let x=Se(),_=v||x!==H&&Re;H=x;let B=V(l,_);return Zn(l,_)||B},lens:l=>{l&&Qt();let v=Pn();if(!v||(eo(v),v.onPanel||v.grow&&v.parted&&Ot))return null;let{a:x}=v,_=u?Math.ceil(Math.abs(de.throw)*de.kick/(Math.sqrt(Math.max(de.weight,.1))*Math.max(de.swingSpeed,1))):0,B=Math.ceil(Math.max(0,v.stretch.x-1)*x.width*.5),ie=Math.ceil(Math.max(0,v.stretch.y-1)*x.height*.5),Y={L:Math.floor(x.left-qn-B),T:Math.floor(x.top-qn-_-ie),W:Math.ceil(x.width+2*(qn+B))+1,H:Math.ceil(x.height*1.8+2*(qn+ie)+_)+1},$=v.sc*v.stretch.x,Me=v.sc*v.stretch.y;ot(w,"transform-origin",`${x.left+x.width/2-Y.L}px ${x.top+x.height/2-Y.T}px`),ot(w,"scale",$===1&&Me===1?"":$===Me?(1/$).toFixed(6):`${(1/$).toFixed(6)} ${(1/Me).toFixed(6)}`);let Pe=wa;return ot(w,"clip-path",v.c&&Ot&&!v.parted?`inset(${v.seam.top-Y.T-Pe}px ${Y.L+Y.W-v.seam.right-Pe}px ${Y.T+Y.H-v.seam.bottom-Pe}px ${v.seam.left-Y.L-Pe}px)`:""),{...an(Y,v,q,je,v.grow?v.card:0),reflection:Fn(Y,x.height),blob:v.parted?void 0:v.blob,...Dn(v,Y),left:Y.L-x.left-v.edge.hostLeft,top:Y.T-x.top-v.edge.hostTop}},drawn:()=>{We||(We=!0,k.dataset.glassReady="")},lost:()=>{We=!1,delete k.dataset.glassReady,oe.grow=1,delete k.dataset.glassMorphing,a&&(a.dataset.glassOff=""),xe()}};M=oe;let Je=()=>k.matches(":disabled, [aria-disabled='true']"),ve=l=>{Je()||l.button>0||Kt.has(l)||(Ve=!0,nn(l.clientX,l.clientY),je())},ke=()=>{Ve=!1,je()},fe=null,_e=l=>{if(Kt.has(l)||l.button!==0||l.pointerType==="touch"||!(l.target instanceof Element))return;let v=l.target.closest("[aria-haspopup]");!v||!k.contains(v)||v.matches(":disabled, [data-disabled], [aria-disabled='true']")||v.getAttribute("aria-expanded")==="true"||Se()||(l.stopPropagation(),fe={id:l.pointerId,control:v},ve(l))},st=l=>{let v=fe;if(!v||l.pointerId!==v.id||(fe=null,Ve=!1,je(),l.type!=="pointerup"||!(l.target instanceof Node)||!v.control.contains(l.target)))return;let x=new PointerEvent("pointerdown",{bubbles:!0,cancelable:!0,composed:!0,view:window,pointerId:l.pointerId,pointerType:l.pointerType,isPrimary:l.isPrimary,button:0,buttons:1,pressure:.5,width:l.width,height:l.height,clientX:l.clientX,clientY:l.clientY,screenX:l.screenX,screenY:l.screenY,ctrlKey:l.ctrlKey,shiftKey:l.shiftKey,altKey:l.altKey,metaKey:l.metaKey});Kt.add(x),v.control.dispatchEvent(x),je()},Et=l=>{l.pointerType!=="mouse"||Je()||(qe=!0,je())},n=()=>{Ve=qe=!1,je()},o=()=>{Re=!0},h=()=>{Re=!1};addEventListener("keydown",o,{capture:!0}),addEventListener("pointerdown",h,{capture:!0}),k.addEventListener("pointerdown",_e,{capture:!0}),addEventListener("pointerup",st,{capture:!0}),addEventListener("pointercancel",st,{capture:!0}),k.addEventListener("pointerdown",ve),k.addEventListener("pointerup",ke),k.addEventListener("pointercancel",ke),k.addEventListener("pointerenter",Et),k.addEventListener("pointerleave",n);let m=new IntersectionObserver(([l])=>{oe.visible=l.isIntersecting,je()});m.observe(k);let r=new ResizeObserver(je);r.observe(k);let b=l=>{if(!(l.target instanceof Element))for(let v of[...ue,Zt])v&&(v.scrolled=!0);M&&(M.repaint=!0),F&&(F.repaint=!0),O.wake()};return addEventListener("scroll",b,{passive:!0,capture:!0}),O.add(oe),()=>{removeEventListener("keydown",o,{capture:!0}),removeEventListener("pointerdown",h,{capture:!0}),k.removeEventListener("pointerdown",_e,{capture:!0}),removeEventListener("pointerup",st,{capture:!0}),removeEventListener("pointercancel",st,{capture:!0}),k.removeEventListener("pointerdown",ve),k.removeEventListener("pointerup",ke),k.removeEventListener("pointercancel",ke),k.removeEventListener("pointerenter",Et),k.removeEventListener("pointerleave",n);for(let l of["--glass-sway-y","--glass-sway-sx","--glass-sway-sy","--glass-label","--glass-label-blur","--glass-lit"])k.style.removeProperty(l);delete k.dataset.glassAnchor,delete k.dataset.glassMorphing,ge(""),Ve=qe=!1,O.remove(oe),P.clearRect(0,0,w.width,w.height),m.disconnect(),r.disconnect(),removeEventListener("scroll",b,{capture:!0});for(let l of ue)clearTimeout(l.timer);delete k.dataset.glassReady,delete k.dataset.glassTone,M=null,i=null}},Zt=null;return{setTrigger:to,setPanel:(w,k,P)=>{let O=w?.parentElement,q=w?.getContext("2d");if(!w||!O||!q)return()=>{};let ue=cn();if(!ue)return O.dataset.glassOff="",()=>{};R=ue,a=O,y=k;let V=Zt=ds(),oe={canvas:w,ctx:q,dirty:!0,visible:O.hasAttribute("data-open"),choices:f,step:()=>Ue,lens:n=>{n&&Qt();let o=Pn();if(!o?.c||o.t<.004&&!Se())return Ot=!1,null;let{a:h,c:m}=o,r=Math.floor(Math.min(h.left,m.left)-go),b=u?E*de.drop:0,l=Math.floor(Math.min(h.top,m.top)-go-Math.max(b,0)),v={L:r,T:l,W:Math.ceil(Math.max(h.right,m.right)+go-r),H:Math.ceil(Math.max(h.bottom,m.bottom)+va+Math.max(-b,0)-l)},x=o.seam.left-r,_=o.seam.top-l;if(ot(w,"clip-path",o.parted||o.morph?"":`path(evenodd,"M0 0H${v.W}V${v.H}H0Z M${x} ${_}H${o.seam.right-r}V${o.seam.bottom-l}H${x}Z")`),P&&o.blob){let Y=o.body.cx+o.blob.x,$=o.body.cy+o.blob.y;ot(P,"inset",`${($-o.blob.hy-m.top-o.edge.top).toFixed(1)}px ${(m.right-Y-o.blob.hx-o.edge.left).toFixed(1)}px ${(m.bottom-$-o.blob.hy-o.edge.top).toFixed(1)}px ${(Y-o.blob.hx-m.left-o.edge.left).toFixed(1)}px`),ot(P,"border-radius",`${o.blob.r.toFixed(1)}px`),ot(P,"opacity",o.out.toFixed(3))}let B=o.parted&&o.blob&&!o.grow?{cx:o.body.cx+o.blob.x-v.L,cy:o.body.cy+o.blob.y-v.T,hx:o.blob.hx,hy:o.blob.hy,radius:o.blob.r,blob:void 0,glow:o.lit&&o.lit.blob?{...o.lit,x:o.lit.x-o.blob.x,y:o.lit.y-o.blob.y,halo:{around:"body",amount:o.out*o.lit.spill}}:void 0,screenX:o.body.cx+o.blob.x,screenY:o.body.cy+o.blob.y}:{},ie=!o.parted&&!o.morph&&M?M:void 0;return o.grow?{...an(v,o,V,je,o.card),...Dn(o,v),reflection:o.parted?void 0:Fn(v,h.height),lightOf:ie,left:r-m.left-o.edge.left,top:l-m.top-o.edge.top}:{...an(v,o,V,je,o.parted?1:o.morph?o.card:0),...B,lightOf:ie,left:r-m.left-o.edge.left,top:l-m.top-o.edge.top}},drawn:()=>{Ot||(Ot=!0,M&&(M.dirty=!0))},lost:()=>{O.dataset.glassOff=""}};F=oe;let Je=n=>!!n&&!n.matches("[data-disabled], [aria-disabled='true']"),ve=n=>{n.button>0||!(n.target instanceof Element)||!Je(n.target.closest(rs))||(nn(n.clientX,n.clientY,1,!0),je())},ke=n=>{if(n.key!=="Enter"&&n.key!==" ")return;let o=document.activeElement?.closest(rs)??O.querySelector(`${bo}[data-highlighted]`);if(!Je(o)||!O.contains(o))return;let h=o.getBoundingClientRect();nn(h.left+h.width/2,h.top+h.height/2,1,!0),je()};O.addEventListener("pointerdown",ve),O.addEventListener("keydown",ke);let fe=/--glass-(?:items|out|gap|fade|ride-x|ride-y|zoom|clip|soft)\s*:[^;]*;?\s*/g,_e=new MutationObserver(n=>{let o=(O.getAttribute("style")??"").replace(fe,"");if(n.every(h=>h.attributeName==="style")){n.some(h=>(h.oldValue??"").replace(fe,"")!==o)&&(M&&(M.repaint=!0),oe.repaint=!0,ue.wake());return}Se()&&(oe.visible=!0),je()});_e.observe(O,{attributes:!0,attributeOldValue:!0,attributeFilter:["data-open","data-closed","data-ending-style","data-side","style"]});let st=new ResizeObserver(je);st.observe(O);let Et=new IntersectionObserver(([n])=>{oe.visible=n.isIntersecting,je()});return Et.observe(O),ue.add(oe),je(),()=>{ue.remove(oe),O.removeEventListener("pointerdown",ve),O.removeEventListener("keydown",ke),q.clearRect(0,0,w.width,w.height),_e.disconnect(),st.disconnect(),Et.disconnect(),delete O.dataset.glassTone,F=null,clearTimeout(V.timer),Zt=null,Ot=!1,a=null,y=null,je()}},setTempo:w=>{p=w,i&&(w?i.dataset.glassTempo=w:delete i.dataset.glassTempo)},refresh:je}}var Kn=null;function ps(){if(Kn)return;let e=document.getElementById("qm-toggle"),t=document.getElementById("qm-panel-gooey-off");if(!e||!t)return;let s=Yn(!1,"stretch","top");s.setTempo("quick"),e.setAttribute("data-glass-host",""),t.setAttribute("data-glass-popup",""),t.setAttribute("data-glass-skip","");let p=document.createElement("canvas");p.setAttribute("aria-hidden","true"),p.className="lg-qm-canvas",p.style.cssText="position:absolute;z-index:-1;max-width:none;pointer-events:none;width:0;height:0;",e.prepend(p);let d=document.createElement("canvas");d.setAttribute("aria-hidden","true"),d.className="lg-qm-canvas",d.style.cssText="position:absolute;z-index:-1;max-width:none;pointer-events:none;width:0;height:0;";let u=document.createElement("span");u.setAttribute("aria-hidden","true"),u.setAttribute("data-glass-hold","");let f=document.createElement("span");f.setAttribute("aria-hidden","true"),f.setAttribute("data-glass-card-shadow","");let E=document.createElement("div");E.className="lg-qm-list",E.setAttribute("data-glass-list","");let R=[...t.childNodes];for(let D of R)E.appendChild(D);E.querySelectorAll(".qm-item").forEach((D,S)=>{D.setAttribute("data-glass-item",""),D.style.setProperty("--glass-i",String(S))}),t.append(d,u,f,E);let i=null,a=null,y=0,M=new IntersectionObserver(([D])=>{D.isIntersecting?i||(i=s.setTrigger(p)):i&&!t.classList.contains("open")&&(i(),i=null)});M.observe(e);let F=()=>{clearTimeout(y),y=0,a?.(),a=null,delete t.dataset.endingStyle},T=()=>{t.classList.contains("open")?(clearTimeout(y),y=0,delete t.dataset.endingStyle,t.dataset.side="bottom",i||(i=s.setTrigger(p)),a||(a=s.setPanel(d,u,f)),t.dataset.open=""):"open"in t.dataset&&(delete t.dataset.open,t.dataset.endingStyle="",u.addEventListener("animationend",F,{once:!0}),y=window.setTimeout(F,340))},N=new MutationObserver(T);N.observe(t,{attributes:!0,attributeFilter:["class"]});let z=new MutationObserver(()=>s.refresh());z.observe(document.body,{attributes:!0,attributeFilter:["class"]}),T(),Kn=()=>{for(clearTimeout(y),N.disconnect(),z.disconnect(),M.disconnect(),a?.(),a=null,i?.(),i=null,p.remove(),d.remove(),u.remove(),f.remove();E.firstChild;)t.appendChild(E.firstChild);E.remove(),delete t.dataset.open,delete t.dataset.endingStyle,delete t.dataset.side,t.removeAttribute("data-glass-popup"),t.removeAttribute("data-glass-skip"),delete e.dataset.glassReady,delete e.dataset.glassTone,e.removeAttribute("data-glass-host"),Kn=null}}function gs(){Kn?.()}var kn=new Map,vo=new WeakMap,bs=!1,xn=null,Cn=null;function jn(){if(bs)return;bs=!0;let e=document.createElement("style");e.id="liquid-glass-popup-styles",e.textContent=hs+`
`+ms,document.head.appendChild(e)}function xs(){let e=window;return window.matchMedia("(prefers-reduced-motion: reduce)").matches||typeof e.sfReduceMotion=="function"&&e.sfReduceMotion()||document.body.classList.contains("power-save-mode")}function Aa(e,t){let s=vo.get(e);if(!s){s=new Set,vo.set(e,s);for(let p of["value","selectedIndex"]){let d=Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,p);if(!(!d||!d.get||!d.set))try{Object.defineProperty(e,p,{configurable:!0,get(){return d.get.call(this)},set(u){d.set.call(this,u),vo.get(e)?.forEach(f=>f())}})}catch{}}}return s.add(t),()=>{s?.delete(t)}}function yo(e){if(kn.has(e)||e.multiple||e.size>1||e.dataset.noLiquidSelect==="true")return;jn();let t=Yn(!0,"stretch","top");t.setTempo("quick");let s=document.createElement("div");s.className="lg-select-wrap",e.classList.contains("rm-status-filter")&&s.classList.add("lg-select-compact"),e.classList.contains("imp-map-select")&&s.classList.add("lg-select-compact");let p=document.createElement("button");p.type="button",p.className="lg-select-trigger",p.setAttribute("data-glass-host",""),p.setAttribute("aria-haspopup","listbox"),p.setAttribute("aria-expanded","false"),e.getAttribute("aria-label")&&p.setAttribute("aria-label",e.getAttribute("aria-label"));let d=document.createElement("canvas");d.setAttribute("aria-hidden","true"),d.style.cssText="position:absolute;z-index:-1;max-width:none;pointer-events:none;width:0;height:0;";let u=document.createElement("span");u.className="lg-select-value";let f=document.createElementNS("http://www.w3.org/2000/svg","svg");f.setAttribute("aria-hidden","true"),f.setAttribute("viewBox","0 0 24 24"),f.setAttribute("fill","none"),f.setAttribute("stroke","currentColor"),f.setAttribute("stroke-width","2"),f.setAttribute("stroke-linecap","round"),f.setAttribute("stroke-linejoin","round"),f.setAttribute("class","lg-select-chevron"),f.innerHTML='<path d="m6 9 6 6 6-6" />',p.append(d,u,f),s.appendChild(p),e.classList.add("lg-select-native"),e.setAttribute("tabindex","-1"),e.setAttribute("aria-hidden","true"),e.insertAdjacentElement("afterend",s);let E=null,R=new IntersectionObserver(([g])=>{g.isIntersecting?E||(E=t.setTrigger(d)):E&&!M&&(E(),E=null)});R.observe(p);let i=()=>{let g=e.options[e.selectedIndex];u.textContent=g&&g.textContent?.trim()||"",p.disabled=e.disabled};i();let a=null,y=null,M=!1,F=0,T=-1,N=()=>{if(!a)return;let g=p.getBoundingClientRect(),A=12,L=260,W=window.innerHeight-g.bottom-A-12,J=g.top-A-12,ee=W<Math.min(L,160)&&J>W,ge=ee?"top":"bottom";a.dataset.side=ge,a.style.width=`${Math.max(g.width,140)}px`,a.style.left=`${Math.max(8,Math.min(g.left,window.innerWidth-Math.max(g.width,140)-8))}px`;let C=a.querySelector('[role="listbox"]'),Z=Math.max(120,Math.min(L,ee?J:W));C&&(C.style.maxHeight=`${Z}px`),ee?(a.style.top="",a.style.bottom=`${window.innerHeight-g.top+A}px`):(a.style.bottom="",a.style.top=`${g.bottom+A}px`)},z=()=>{clearTimeout(F),F=0,y?.(),y=null,a?.remove(),a=null,xn===D&&(xn=null)},D=(g=!1)=>{if(!M&&!a||F&&!g||(M=!1,p.setAttribute("aria-expanded","false"),removeEventListener("pointerdown",S,!0),removeEventListener("keydown",ae,!0),removeEventListener("resize",N),removeEventListener("scroll",U,!0),!a))return;if(a.style.pointerEvents="none",g||xs()||a.hasAttribute("data-glass-off")){z();return}delete a.dataset.open,a.dataset.endingStyle="";let A=a.querySelector("[data-glass-hold]");A&&A.addEventListener("animationend",z,{once:!0}),F=window.setTimeout(z,320)},S=g=>{let A=g.target;A&&(p.contains(A)||a?.contains(A)||D())},U=g=>{a&&g.target instanceof Node&&a.contains(g.target)||N()},se=g=>{if(!a)return;let A=[...a.querySelectorAll('[role="option"]')];A.length&&(T=Math.max(0,Math.min(A.length-1,g)),A.forEach((L,W)=>{W===T?(L.dataset.highlighted="",L.scrollIntoView({block:"nearest"})):delete L.dataset.highlighted}))},G=g=>{let A=e.options[g];if(!A||A.disabled)return;let L=e.selectedIndex!==g;e.selectedIndex=g,i(),L&&e.dispatchEvent(new Event("change",{bubbles:!0})),D(),p.focus()},ae=g=>{if(!M||!a)return;let A=[...a.querySelectorAll('[role="option"]')];g.key==="Escape"?(g.preventDefault(),D(),p.focus()):g.key==="ArrowDown"?(g.preventDefault(),se(T+1)):g.key==="ArrowUp"?(g.preventDefault(),se(T-1)):g.key==="Home"?(g.preventDefault(),se(0)):g.key==="End"?(g.preventDefault(),se(A.length-1)):(g.key==="Enter"||g.key===" ")&&(g.preventDefault(),T>=0&&G(T))},Te=()=>{if(e.disabled||!e.options.length)return;xn&&xn!==D&&xn(),a&&z(),E||(E=t.setTrigger(d)),M=!0,xn=D,p.setAttribute("aria-expanded","true");let g=document.createElement("div");g.className="lg-select-popup",g.setAttribute("data-glass-popup",""),g.setAttribute("data-glass-skip",""),xs()&&g.setAttribute("data-glass-off","");let A=document.createElement("canvas");A.setAttribute("aria-hidden","true"),A.style.cssText="position:absolute;z-index:-1;max-width:none;pointer-events:none;width:0;height:0;";let L=document.createElement("span");L.setAttribute("aria-hidden","true"),L.setAttribute("data-glass-hold","");let W=document.createElement("span");W.setAttribute("aria-hidden","true"),W.setAttribute("data-glass-card-shadow","");let J=document.createElement("div");J.className="lg-select-list",J.setAttribute("role","listbox"),Array.from(e.options).forEach((ee,ge)=>{let C=document.createElement("div");C.className="lg-select-item",C.setAttribute("role","option"),C.style.setProperty("--glass-i",String(ge)),C.textContent=ee.textContent?.trim()||"",ee.disabled&&(C.dataset.disabled="",C.setAttribute("aria-disabled","true")),ge===e.selectedIndex&&(C.dataset.selected="",C.setAttribute("aria-selected","true")),C.addEventListener("pointerenter",()=>se(ge)),C.addEventListener("click",Z=>{Z.preventDefault(),Z.stopPropagation(),G(ge)}),J.appendChild(C)}),g.append(A,L,W,J),a=g,document.body.appendChild(g),N(),g.hasAttribute("data-glass-off")||(y=t.setPanel(A,L,W)),g.dataset.open="",T=Math.max(0,e.selectedIndex),se(T),addEventListener("pointerdown",S,!0),addEventListener("keydown",ae,!0),addEventListener("resize",N),addEventListener("scroll",U,!0)};p.addEventListener("click",g=>{g.preventDefault(),g.stopPropagation(),M?D():Te()}),p.addEventListener("keydown",g=>{(g.key==="ArrowDown"||g.key==="ArrowUp"||g.key==="Enter"||g.key===" ")&&(M||(g.preventDefault(),Te()))});let he=Aa(e,i);e.addEventListener("change",i);let be=new MutationObserver(()=>i());be.observe(e,{childList:!0,subtree:!0,attributes:!0,characterData:!0});let we=()=>{kn.delete(e),D(!0),R.disconnect(),E?.(),E=null,he(),e.removeEventListener("change",i),be.disconnect(),c.disconnect(),s.remove(),e.classList.remove("lg-select-native"),e.removeAttribute("tabindex"),e.removeAttribute("aria-hidden")},c=new MutationObserver(()=>{document.body.contains(e)||we()});e.parentElement&&c.observe(e.parentElement,{childList:!0}),kn.set(e,we)}function ws(){jn(),document.querySelectorAll("select").forEach(yo),Cn||(Cn=new MutationObserver(e=>{for(let t of e)for(let s of t.addedNodes)s instanceof Element&&(s instanceof HTMLSelectElement?yo(s):s.querySelectorAll("select").forEach(yo))}),Cn.observe(document.body,{childList:!0,subtree:!0}))}function vs(){Cn?.disconnect(),Cn=null;for(let[,e]of[...kn])e();kn.clear()}function ys(e,t,s,p,d,u){let f=Math.max(0,Math.min(u,p/2,d/2));e.beginPath(),e.roundRect(t,s,Math.max(p,0),Math.max(d,0),f)}function Ms(e,t){let{x:s,y:p,length:d,height:u,fillEnd:f}=t;ys(e,s,p-u/2,d,u,u/2),e.fillStyle=t.track,e.fill();let E=Math.max(s+u,f);f<=s||(t.fillOpacity??1)<=0||(e.save(),e.globalAlpha=t.fillOpacity??1,ys(e,s,p-u/2,E-s,u,u/2),e.fillStyle=t.accent,e.fill(),e.restore())}function Es(e,t){return{...e,refraction:e.refraction*t,restRefraction:e.restRefraction*t,bevelWidth:e.bevelWidth*t,shadowSoftness:e.shadowSoftness*t,shadowOffset:e.shadowOffset*t}}function Jn(e,t,s,p,d){let u=e.x-t;if(p>.9995){let E=e.v+s*u,R=Math.exp(-s*d);e.x=t+(u+E*d)*R,e.v=(e.v-s*E*d)*R}else{let E=s*Math.sqrt(1-p*p),R=(e.v+p*s*u)/E,i=Math.exp(-p*s*d),a=Math.cos(E*d),y=Math.sin(E*d),M=(u*a+R*y)*i;e.x=t+M,e.v=i*E*(R*a-u*y)-p*s*M}let f=Math.abs(e.x-t)<5e-4*Math.max(1,Math.abs(t))&&Math.abs(e.v)<.005;return f&&(e.x=t,e.v=0),!f}var Mo={omega:16,zeta:.6};var zt=(e,t,s)=>e+(t-e)*s,Qn=e=>Math.max(0,Math.min(1,e)),Eo={refraction:37,restRefraction:6,bevelWidth:62,cornerRadius:126,magnification:0,dispersion:.12,blurCenter:.35,blurEdge:2.2,frostBlur:4,rimIntensity:.55,topReflection:.3,innerShading:.1,causticStrength:.08,shadowOpacity:.12,shadowSoftness:34,shadowOffset:22};function Ss(e,t,s,p,d=Eo){let u=Math.max(-.12,Math.min(1.15,e)),f=Qn(e),E=zt(t.w/2,s.w/2,u),R=zt(t.h/2,s.h/2,u),i=p*(1-f),a=1-i;return{hx:E,hy:R,radius:Math.min(zt(t.h/2,d.cornerRadius,f),Math.min(E,R)-1),bevel:Math.max(zt(t.h*.42,d.bevelWidth,f),2),refract:zt(d.restRefraction,d.refraction,f)*zt(.06,1,a),mag:d.magnification*f,disp:d.dispersion*a,blurCenter:zt(d.blurCenter,d.frostBlur,i),blurEdge:zt(d.blurEdge,d.frostBlur,i),frost:i,rim:d.rimIntensity*zt(.04,1,a),caustic:d.causticStrength*a,inner:d.innerShading*a,topRefl:d.topReflection*a,shadowOpacity:d.shadowOpacity*zt(.55,1,f)*a,shadowSoftness:d.shadowSoftness*zt(.6,1,f),shadowOffset:d.shadowOffset*zt(.5,1,f)}}var Ts={light:{surface:"#dedfe2",track:"#c6c5c9",accent:"#00DA50",accentDeep:"#046B2C",frostCenter:"#f9fafc",frostEdge:"#e2e4e9",text:"#1d1d1f",textMuted:"#6e6e75",well:"rgba(0, 0, 0, 0.055)"},dark:{surface:"#17181c",track:"#34353b",accent:"#00DA50",accentDeep:"#046B2C",frostCenter:"#2a2c31",frostEdge:"#1c1d21",text:"#f5f5f7",textMuted:"#8d8d95",well:"rgba(255, 255, 255, 0.06)"}};function Ls(e){let t=e.replace("#",""),s=parseInt(t.length===3?t.replace(/./g,"$&$&"):t.slice(0,6),16);return[(s>>16&255)/255,(s>>8&255)/255,(s&255)/255]}var Pa=2.27;function Fa(){return{size:[1,1],unit:1,devicePx:1,blurShift:0,center:[0,0],half:[1,1],radius:1,bevel:1,refract:0,mag:0,disp:0,blurC:.35,blurE:2.2,frost:0,rim:.55,caustic:.08,inner:.1,topRefl:.3,shOp:.12,shSoft:34,shOff:22,stretch:[1,1],shift:[0,0],frostCenter:[.98,.98,.99],frostEdge:[.89,.89,.91],surface:[.87,.87,.89],lensOn:1,lightDir:[0,-1],lightMix:0,light:[0,0,1,0],fgHide:0}}var Da=new Float32Array([-1,1,0,1,-1,-1,0,0,1,1,1,1,-1,-1,0,0,1,-1,1,0,1,1,1,1]),Oa=`#version 300 es
in vec2 aPos;
in vec2 aUv;
out vec2 vUv;
void main() {
  vUv = aUv;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`,Ga=`#version 300 es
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
`,Rs=["uSize","uUnit","uCenter","uStretch","uHalf","uRadius","uBevel","uRefract","uShift","uMag","uDisp","uBlurC","uBlurE","uBlurShift","uSurface","uTopRefl","uFrostCenter","uFrostEdge","uFrost","uInner","uLightDir","uLightMix","uDevicePx","uRim","uCaustic","uLight","uLensOn","uFgHide","uShSoft","uShOff","uShOp"];function ks(){let e=document.createElement("canvas");return e.width=2,e.height=2,e}function Cs(e){let t=e.closest("[data-theme]")?.getAttribute("data-theme");return t?t==="dark"?"dark":"light":document.body.classList.contains("light-mode")?"light":"dark"}function So(e,t){let[s,p,d]=Ls(t);e[0]=s,e[1]=p,e[2]=d}async function Ha(){let e=document.createElement("canvas"),t=e.getContext("webgl2",{alpha:!0,premultipliedAlpha:!0,antialias:!1,depth:!1,stencil:!1});if(!t)throw new Error("WebGL2 is not available");let s=t,p=0,d=0,u,f=new Float32Array(0),E=!1;function R(){let c=(ee,ge)=>{let C=s.createShader(ee);return s.shaderSource(C,ge),s.compileShader(C),C},g=c(s.VERTEX_SHADER,Oa),A=c(s.FRAGMENT_SHADER,Ga),L=s.createProgram();if(s.attachShader(L,g),s.attachShader(L,A),s.bindAttribLocation(L,0,"aPos"),s.bindAttribLocation(L,1,"aUv"),s.linkProgram(L),!s.getProgramParameter(L,s.LINK_STATUS)){if(s.isContextLost())return!1;for(let ee of[g,A])s.getShaderParameter(ee,s.COMPILE_STATUS)||console.warn("[liquid-glass] control shader failed to compile",s.getShaderInfoLog(ee));throw new Error("The glass shader did not link")}s.useProgram(L),s.bindBuffer(s.ARRAY_BUFFER,s.createBuffer()),s.bufferData(s.ARRAY_BUFFER,Da,s.STATIC_DRAW),s.enableVertexAttribArray(0),s.vertexAttribPointer(0,2,s.FLOAT,!1,16,0),s.enableVertexAttribArray(1),s.vertexAttribPointer(1,2,s.FLOAT,!1,16,8);let W=s.getUniformBlockIndex(L,"Lens");s.uniformBlockBinding(L,W,0);let J=s.getActiveUniforms(L,s.getUniformIndices(L,[...Rs]),s.UNIFORM_OFFSET);return u=Object.fromEntries(Rs.map((ee,ge)=>[ee,J[ge]/4])),f=new Float32Array(s.getActiveUniformBlockParameter(L,W,s.UNIFORM_BLOCK_DATA_SIZE)/4),s.bindBufferBase(s.UNIFORM_BUFFER,0,s.createBuffer()),s.bufferData(s.UNIFORM_BUFFER,f.byteLength,s.DYNAMIC_DRAW),s.uniform1i(s.getUniformLocation(L,"uBack"),0),s.uniform1i(s.getUniformLocation(L,"uFront"),1),s.disable(s.BLEND),s.disable(s.DEPTH_TEST),s.pixelStorei(s.UNPACK_FLIP_Y_WEBGL,!0),s.pixelStorei(s.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!0),s.pixelStorei(s.UNPACK_COLORSPACE_CONVERSION_WEBGL,s.NONE),!0}E=R();function i(c,g,A,L){return s.activeTexture(s.TEXTURE0+g),c?s.bindTexture(s.TEXTURE_2D,c):(c=s.createTexture(),s.bindTexture(s.TEXTURE_2D,c),s.texParameteri(s.TEXTURE_2D,s.TEXTURE_WRAP_S,s.CLAMP_TO_EDGE),s.texParameteri(s.TEXTURE_2D,s.TEXTURE_WRAP_T,s.CLAMP_TO_EDGE),s.texParameteri(s.TEXTURE_2D,s.TEXTURE_MAG_FILTER,s.LINEAR),s.texParameteri(s.TEXTURE_2D,s.TEXTURE_MIN_FILTER,L?s.LINEAR_MIPMAP_LINEAR:s.LINEAR)),s.texImage2D(s.TEXTURE_2D,0,s.RGBA8,s.RGBA,s.UNSIGNED_BYTE,A),L&&s.generateMipmap(s.TEXTURE_2D),c}let a=new Set,y=window.matchMedia("(prefers-reduced-motion: reduce)"),M=0,F=()=>{M||(M=requestAnimationFrame(we))};e.addEventListener("webglcontextlost",c=>{c.preventDefault(),E=!1}),e.addEventListener("webglcontextrestored",()=>{for(let c of a)c.bgTex=c.fgTex=null,c.dirty=!0;p=e.width,d=e.height,E=R(),F()});let T=new IntersectionObserver(c=>{for(let g of c)for(let A of a)A.canvas===g.target&&(A.visible=g.isIntersecting,A.visible&&(A.dirty=!0));F()}),N=()=>{a.forEach(c=>c.dirty=!0),F()};new MutationObserver(N).observe(document.documentElement,{attributes:!0,attributeFilter:["data-theme"],subtree:!0}),new MutationObserver(N).observe(document.documentElement,{attributes:!0,attributeFilter:["class"]});function z(c,g){let A=Math.min(window.devicePixelRatio||1,2),L=Math.max(2,Math.round(g.width*A)),W=Math.max(2,Math.round(g.height*A));if(!(L===c.devW&&W===c.devH&&A===c.dpr)){c.devW=L,c.devH=W,c.dpr=A,c.canvas.width=L,c.canvas.height=W;for(let J of[c.bgCanvas,c.fgCanvas])J.width=L,J.height=W}}let D={x:0,y:0,active:!1,moved:!1,mix:0};window.addEventListener("pointermove",c=>{D.x=c.clientX,D.y=c.clientY,D.active=!0,D.moved=!0,F()},{passive:!0}),window.addEventListener("scroll",()=>{D.moved=!0,F()},{passive:!0,capture:!0}),document.documentElement.addEventListener("pointerleave",()=>{D.active=!1,D.moved=!0,F()});for(let c of["pointerdown","pointerup","pointercancel","pointerout"])window.addEventListener(c,F,{passive:!0,capture:!0});let S={x:0,y:0,over:null,id:-1};window.addEventListener("pointermove",c=>{!Fe.on||c.pointerId!==S.id||(S.x=c.clientX,S.y=c.clientY,S.over=c.target)},{passive:!0,capture:!0}),window.addEventListener("pointerdown",c=>{!Fe.on||c.button!==0||Kt.has(c)||(S.x=c.clientX,S.y=c.clientY,S.over=c.target,S.id=c.pointerId)},{passive:!0,capture:!0});let U=c=>{if(c.pointerId===S.id){S.id=-1;for(let g of a)g.light.press=!1}};window.addEventListener("pointerup",U,{passive:!0,capture:!0}),window.addEventListener("pointercancel",U,{passive:!0,capture:!0});let se=c=>{if(c.key!==" "&&c.key!=="Enter")return;let g=c.type==="keydown";if(g&&(!Fe.on||c.repeat))return;let A=document.activeElement;for(let L of a){let W=L.canvas.parentElement,J=g&&!!A&&!!W&&(W.contains(A)||A.contains(W));J&&!L.light.key&&!L.light.press&&(L.light.x=L.light.y=0),L.light.key=J}F()};window.addEventListener("keydown",se,!0),window.addEventListener("keyup",se,!0),window.addEventListener("focusout",()=>{for(let c of a)c.light.key=!1;F()},!0);function G(c,g,A,L){let W=c.light,J=c.u.light;if(!Fe.on&&W.glow.x===0&&J[3]===0)return{changed:!1,moving:!1};if(Fe.on&&c.lensHx>0&&S.id!==-1&&!W.press){let Re=c.canvas.getBoundingClientRect(),H=Re.left+c.lensX*g.unit,rt=Re.top+c.lensY*g.unit,Dt=c.canvas.parentElement;Math.abs(S.x-H)<=c.lensHx*g.unit&&Math.abs(S.y-rt)<=c.lensHy*g.unit&&Dt&&S.over instanceof Node&&Dt.contains(S.over)&&!Dt.matches(':disabled, [data-disabled], [aria-disabled="true"]')&&(W.press=!0,W.x=S.x-H,W.y=S.y-rt)}let ee=W.press||W.key,ge=Fe.on&&ee?Fe.press:0,C=!1;L?(W.glow.x=ge,W.glow.v=0):C=Be(W.glow,ge,ee?{omega:2*Math.PI/Math.max(Fe.rise,.01),zeta:Math.min(1,Math.max(.05,1-Fe.riseBounce))}:{omega:2*Math.PI/Math.max(Fe.fade,.01),zeta:1},A);let Z=Math.min(1,Math.max(0,W.glow.x)),$e=Cs(c.canvas)==="dark"?Fe.strengthDark:Fe.strength,xt=Math.min(Math.max(Fe.sizeMin,Fe.sizeMax),Math.max(Fe.sizeMin,Fe.size*2*Math.max(c.lensHx,c.lensHy)*g.unit)),qe=Z>0?[W.x/g.unit,W.y/g.unit,xt/g.unit,Z*Math.min(1,Math.max(0,$e))]:[0,0,1,0],Ve=qe[0]!==J[0]||qe[1]!==J[1]||qe[2]!==J[2]||qe[3]!==J[3];if(Ve)for(let Re=0;Re<4;Re++)J[Re]=qe[Re];return{changed:Ve,moving:C}}function ae(c,g){let A=c.canvas.getBoundingClientRect(),L=D.x-(A.left+c.lensX*g.unit),W=D.y-(A.top+c.lensY*g.unit),ee=Math.hypot(L,W)>.5?Math.round(Math.atan2(W,L)*(360/Math.PI)):c.aim,ge=g.cursorLight?D.mix:0,C=ge===c.u.lightMix&&(ge===0||ee===c.aim);return ee!==c.aim&&(c.aim=ee,c.u.lightDir[0]=Math.cos(ee*Math.PI/360),c.u.lightDir[1]=Math.sin(ee*Math.PI/360)),c.u.lightMix=ge,!C}function Te(c){if(!E||!c.bgTex||!c.fgTex)return;(p<c.devW||d<c.devH)&&(p=e.width=Math.max(p,c.devW),d=e.height=Math.max(d,c.devH)),s.viewport(0,d-c.devH,c.devW,c.devH),s.activeTexture(s.TEXTURE0),s.bindTexture(s.TEXTURE_2D,c.bgTex),s.activeTexture(s.TEXTURE1),s.bindTexture(s.TEXTURE_2D,c.fgTex);let g=c.u;f.set(g.size,u.uSize),f[u.uUnit]=g.unit,f[u.uDevicePx]=g.devicePx,f[u.uBlurShift]=g.blurShift,f.set(g.center,u.uCenter),f.set(g.half,u.uHalf),f[u.uRadius]=g.radius,f[u.uBevel]=g.bevel,f[u.uRefract]=g.refract,f[u.uMag]=g.mag,f[u.uDisp]=g.disp,f[u.uBlurC]=g.blurC,f[u.uBlurE]=g.blurE,f[u.uFrost]=g.frost,f[u.uRim]=g.rim,f[u.uCaustic]=g.caustic,f[u.uInner]=g.inner,f[u.uTopRefl]=g.topRefl,f[u.uShOp]=g.shOp,f[u.uShSoft]=g.shSoft,f[u.uShOff]=g.shOff,f.set(g.stretch,u.uStretch),f.set(g.shift,u.uShift),f.set(g.frostCenter,u.uFrostCenter),f.set(g.frostEdge,u.uFrostEdge),f.set(g.surface,u.uSurface),f[u.uLensOn]=g.lensOn,f.set(g.lightDir,u.uLightDir),f[u.uLightMix]=g.lightMix,f.set(g.light,u.uLight),f[u.uFgHide]=g.fgHide,s.bufferSubData(s.UNIFORM_BUFFER,0,f),s.drawArrays(s.TRIANGLES,0,6),c.ctx.clearRect(0,0,c.devW,c.devH),c.ctx.drawImage(e,0,0,c.devW,c.devH,0,0,c.devW,c.devH)}function he(c,g){let A=performance.now(),L=c.spec();z(c,L);let W=Cs(c.canvas),J=Ts[W],ee=c.bgCanvas.getContext("2d"),ge=c.fgCanvas.getContext("2d");for(let $e of[ee,ge])$e.setTransform(1,0,0,1,0,0),$e.clearRect(0,0,c.devW,c.devH),$e.setTransform(c.dpr,0,0,c.dpr,0,0);let C=L.draw(ee,ge,J,W);E&&(c.bgTex=i(c.bgTex,0,c.bgCanvas,!0),c.fgTex=i(c.fgTex,1,c.fgCanvas,!1));let Z=c.u;Z.size[0]=c.devW,Z.size[1]=c.devH,Z.unit=L.unit*c.dpr,Z.devicePx=1/(L.unit*c.dpr),Z.blurShift=Math.log2(Math.max(L.unit*c.dpr/Pa,.001)),Z.center[0]=C.x,Z.center[1]=C.y,Z.half[0]=Math.max(C.hx,.5),Z.half[1]=Math.max(C.hy,.5),Z.radius=Math.max(0,Math.min(C.radius,Math.min(C.hx,C.hy)-.5)),Z.bevel=Math.max(C.bevel,1),Z.refract=C.refract,Z.mag=C.mag,Z.disp=C.disp,Z.blurC=C.blurCenter,Z.blurE=C.blurEdge,Z.frost=C.frost,Z.rim=C.rim,Z.caustic=C.caustic,Z.inner=C.inner,Z.topRefl=C.topRefl,Z.shOp=C.shadowOpacity,Z.shSoft=C.shadowSoftness,Z.shOff=C.shadowOffset,Z.stretch[0]=C.stretchX,Z.stretch[1]=C.stretchY,Z.shift[0]=C.shiftX,Z.shift[1]=0,So(Z.frostCenter,C.frostCenter??J.frostCenter),So(Z.frostEdge,C.frostEdge??J.frostEdge),(g||!c.surface)&&(c.surface=getComputedStyle(c.canvas).getPropertyValue("--glass-surface").trim()||J.surface),So(Z.surface,c.surface.startsWith("#")?c.surface:J.surface),Z.lensOn=C.visible===!1?0:1,Z.fgHide=L.fgUnderLens??0,c.lensX=C.x,c.lensY=C.y,c.lensHx=C.visible===!1?0:C.hx*C.stretchX,c.lensHy=C.visible===!1?0:C.hy*C.stretchY,ae(c,L),Te(c),c.renders++,c.renderMs+=performance.now()-A}let be=0;function we(c){M=0;let g=be?Math.min((c-be)/1e3,1/30):1/60;be=c;let A=D.active?1:0,L=D.mix;D.mix=y.matches?A:D.mix+(A-D.mix)*Math.min(1,g*6),Math.abs(D.mix-A)<.002&&(D.mix=A);let W=D.moved||D.mix!==L;D.moved=!1;let J=D.mix!==A;for(let ee of a){let ge=ee.spec(),C=ge.step?.(g,y.matches)??!1;if(C&&(J=!0),!ee.visible)continue;let Z=G(ee,ge,g,y.matches);if(Z.moving&&(J=!0),C||ee.dirty||ge.alwaysRender){let $e=ee.dirty;ee.dirty=!1,he(ee,$e),ge.alwaysRender&&(J=!0)}else if(W&&ee.devW>0){let $e=ee.spec();($e.cursorLight&&ae(ee,$e)||Z.changed)&&Te(ee)}else Z.changed&&ee.devW>0&&Te(ee)}J?M=requestAnimationFrame(we):be=0}return F(),{async createView(c,g){let A={canvas:c,ctx:c.getContext("2d",{willReadFrequently:!1}),spec:g,bgCanvas:ks(),fgCanvas:ks(),bgTex:null,fgTex:null,u:Fa(),devW:0,devH:0,dpr:0,dirty:!0,visible:!0,surface:"",lensX:0,lensY:0,aim:9999,lensHx:0,lensHy:0,light:{glow:{x:0,v:0},x:0,y:0,press:!1,key:!1},renders:0,renderMs:0};return a.add(A),T.observe(c),z(A,g()),F(),{invalidate:()=>{A.dirty=!0,F()},stats:()=>({renders:A.renders,ms:A.renderMs}),dispose:()=>{a.delete(A),T.unobserve(c),s.deleteTexture(A.bgTex),s.deleteTexture(A.fgTex)}}}}}var To=null;function Bs(){return To??(To=Ha()),To}var Ut={w:137,h:60},dn={w:81,h:51},As=(Ut.h-dn.h)/2,Nt={x:60,top:50,bottom:130},Ia=28,Lo=1.55,Na=26,za=.3,Ro={speed:.11,window:80},Bn=new Map,ko=new WeakMap;function Ua(){let e=window;return window.matchMedia("(prefers-reduced-motion: reduce)").matches||typeof e.sfReduceMotion=="function"&&e.sfReduceMotion()||document.body.classList.contains("power-save-mode")}function Wa(e,t){let s=ko.get(e);if(!s){s=new Set,ko.set(e,s);let p=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,"checked");if(p&&p.get&&p.set)try{Object.defineProperty(e,"checked",{configurable:!0,get(){return p.get.call(this)},set(d){let u=p.get.call(this);p.set.call(this,d),u!==!!d&&ko.get(e)?.forEach(f=>f())}})}catch{}}return s.add(t),()=>{s?.delete(t)}}function _a(e){if(Bn.has(e))return;let t=e.querySelector('input[type="checkbox"]');if(!t)return;let s=Ia/Ut.h,p=Ut.w*s,d=Ut.h*s,u=Ut.w-dn.w-As*2,f=e.style.width,E=e.style.height;e.classList.add("lg-switch"),e.style.width=`${p.toFixed(2)}px`,e.style.height=`${d.toFixed(2)}px`;let R=document.createElement("canvas");R.setAttribute("aria-hidden","true"),R.className="lg-switch-canvas",R.style.left=`${(-Nt.x*s).toFixed(2)}px`,R.style.top=`${(-Nt.top*s).toFixed(2)}px`,R.style.width=`${((Ut.w+Nt.x*2)*s).toFixed(2)}px`,R.style.height=`${((Ut.h+Nt.top+Nt.bottom)*s).toFixed(2)}px`,e.appendChild(R);let i={pos:{x:t.checked?1:0,v:0},press:{x:0,v:0},pressed:!1,dragPos:null},a=null,y=!1,M=null,F=!1,T=!1,N=()=>M?.invalidate(),z=()=>{e.classList.toggle("is-checked",t.checked),N()},D=Wa(t,z);t.addEventListener("change",z),z();let S=()=>{M||T||F||(T=!0,Bs().then(c=>F?null:c.createView(R,()=>({width:(Ut.w+Nt.x*2)*s,height:(Ut.h+Nt.top+Nt.bottom)*s,unit:s,cursorLight:!1,step(g,A){let L=i.dragPos??(t.checked?1:0);if(A||Ua())return i.pos={x:L,v:0},i.press={x:i.pressed?1:0,v:0},!1;let W=i.dragPos===null&&Math.abs(i.pos.x-L)>.08,J=i.dragPos!==null?Jn(i.pos,L,40,1,g):Jn(i.pos,L,15,1-za,g),ee=Jn(i.press,i.pressed||W?1:0,Mo.omega,Mo.zeta,g);return J||ee},draw(g,A,L){Ms(g,{x:Nt.x*s,y:(Nt.top+Ut.h/2)*s,length:p,height:d,fillEnd:(Nt.x+Ut.w)*s,track:L.track,accent:L.accent,fillOpacity:Qn(i.pos.x)});let W=dn.h*Lo/120,J={...Es(Eo,W),refraction:Na,cornerRadius:999};return{...Ss(i.press.x,dn,{w:dn.w*Lo,h:dn.h*Lo},1,J),x:Nt.x+As+dn.w/2+i.pos.x*u,y:Nt.top+Ut.h/2,stretchX:1,stretchY:1,shiftX:0,frostCenter:"#ffffff",frostEdge:"#e9ebef"}}}))).then(c=>{if(T=!1,!!c){if(F){c.dispose();return}M=c,e.classList.add("lg-switch-ready"),M.invalidate()}}).catch(()=>{T=!1}))},U=()=>{M&&(M.dispose(),M=null,e.classList.remove("lg-switch-ready"))},se=new IntersectionObserver(([c])=>{c.isIntersecting?S():U()});se.observe(e);let G=c=>c.clientX-e.getBoundingClientRect().left,ae=c=>{if(!(t.disabled||c.button!==0||a)){try{e.setPointerCapture(c.pointerId)}catch{}i.pressed=!0,a={id:c.pointerId,startX:G(c),startPos:t.checked?1:0,moved:!1,trail:[{x:G(c),t:c.timeStamp}]},N()}},Te=c=>{if(!a||c.pointerId!==a.id)return;let g=G(c);for(a.trail.push({x:g,t:c.timeStamp});a.trail.length>2&&c.timeStamp-a.trail[0].t>Ro.window;)a.trail.shift();let A=g-a.startX;!a.moved&&Math.abs(A)<3||(a.moved=!0,i.dragPos=Qn(a.startPos+A/(u*s)),N())},he=c=>{if(!a||c.pointerId!==a.id)return;let g=a;a=null,i.pressed=!1;try{e.releasePointerCapture(c.pointerId)}catch{}if(c.type==="pointercancel"){i.dragPos=null,N();return}let A=g.trail[0],L=c.timeStamp-A.t,W=L>0&&L<=Ro.window*2?(G(c)-A.x)/L:0,J=t.checked,ee=g.moved?Math.abs(W)>=Ro.speed?W>0:(i.dragPos??0)>.5:!J;i.dragPos=null,y=!0;let ge=C=>{C.preventDefault(),C.stopPropagation()};e.addEventListener("click",ge,{capture:!0,once:!0}),setTimeout(()=>{y=!1,e.removeEventListener("click",ge,{capture:!0})},50),ee!==J&&(t.checked=ee,t.dispatchEvent(new Event("change",{bubbles:!0}))),N()},be=c=>{y&&(c.preventDefault(),c.stopPropagation())};e.addEventListener("pointerdown",ae),e.addEventListener("pointermove",Te),e.addEventListener("pointerup",he),e.addEventListener("pointercancel",he),e.addEventListener("click",be,!0);let we=()=>{F=!0,Bn.delete(e),se.disconnect(),M?.dispose(),M=null,R.remove(),D(),t.removeEventListener("change",z),e.removeEventListener("pointerdown",ae),e.removeEventListener("pointermove",Te),e.removeEventListener("pointerup",he),e.removeEventListener("pointercancel",he),e.removeEventListener("click",be,!0),e.classList.remove("lg-switch","lg-switch-ready","is-checked"),e.style.width=f,e.style.height=E};Bn.set(e,we)}function Ps(){document.querySelectorAll("label.switch").forEach(_a)}function Fs(){for(let[,e]of[...Bn])e();Bn.clear()}var An=!1;function Os(){return document.body.classList.contains("apple-glass-mode")&&!document.body.classList.contains("power-save-mode")}function Gs(){An||Os()&&(An=!0,jn(),Ps(),ws(),ps(),ts(),window.dispatchEvent(new CustomEvent("apple-glass:change",{detail:{enabled:!0}})))}function Hs(){An&&(An=!1,ns(),gs(),vs(),Fs(),window.dispatchEvent(new CustomEvent("apple-glass:change",{detail:{enabled:!1}})))}function Co(){Os()?Gs():Hs()}var Xa=window;Xa.LiquidGlassApp={enable:Gs,disable:Hs,sync:Co,isEnabled:()=>An};var Ds=()=>{new MutationObserver(()=>Co()).observe(document.body,{attributes:!0,attributeFilter:["class"]}),Co()};document.readyState==="loading"?document.addEventListener("DOMContentLoaded",Ds,{once:!0}):Ds();})();
