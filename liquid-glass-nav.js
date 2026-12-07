(()=>{var Bn=e=>!!e&&e!=="transparent"&&!/rgba\(.*,\s*0\)$/.test(e)&&!/\/\s*0\)$/.test(e);function hn(e,t){let o=[],m=0,d=0;for(let l=0;l<e.length;l++){let p=e[l];p==="("?m++:p===")"?m--:p===t&&m===0&&(o.push(e.slice(d,l)),d=l+1)}return o.push(e.slice(d)),o.map(l=>l.trim()).filter(Boolean)}var An=(e,t)=>e.endsWith("%")?t*parseFloat(e)/100:parseFloat(e)||0;function Mn(e,t){if(!e)return t/2;let o=/^calc\(([-\d.]+)% ([+-]) ([\d.]+)px\)$/.exec(e);return o?t*Number(o[1])/100+(o[2]==="-"?-1:1)*Number(o[3]):/^-?[\d.]/.test(e)?An(e,t):e==="left"||e==="top"?0:e==="right"||e==="bottom"?t:t/2}function ho(e,t,o){let[m,d,l,p]=hn(e," ");return p?[m==="right"?t-Mn(d,t):Mn(d,t),l==="bottom"?o-Mn(p,o):Mn(p,o)]:((m==="top"||m==="bottom"||d==="left"||d==="right")&&([m,d]=[d,m]),[Mn(m,t),Mn(d,o)])}var No=new WeakMap;function En(e,t=""){let o=No.get(e);if(o&&o.key===t)return o.ok;let m=!1;try{let d=document.createElement("canvas");d.width=d.height=1;let l=d.getContext("2d",{willReadFrequently:!0});l&&(l.drawImage(e,0,0,1,1),l.getImageData(0,0,1,1),m=!0)}catch{}return No.set(e,{key:t,ok:m}),m}var co=new WeakMap;function fo(e,t){if(e.complete)return e.naturalWidth>0;if(!t)return!1;let o=co.get(e);if(!o){let m=o=new Set;co.set(e,m),e.addEventListener("load",()=>{co.delete(e),m.forEach(d=>d())},{once:!0})}return o.add(t),!1}var Xs=e=>{try{let t=new URL(e,location.href);return t.protocol==="data:"||t.protocol==="blob:"||t.origin===location.origin}catch{return!1}},Xn=new Map;function qo(e){let t=Xn.get(e);return t||(Xn.size>200&&Xn.clear(),t=new Image,Xs(e)||(t.crossOrigin="anonymous"),t.decoding="async",t.src=e,Xn.set(e,t)),t}function Io(e,t,o,m,d,l,p){let T=p.objectFit,B=d.w,c=d.h;if(T!=="fill"){let L=Math.min(d.w/o,d.h/m),M=T==="cover"?Math.max(d.w/o,d.h/m):T==="none"?1:T==="scale-down"?Math.min(1,L):L;B=o*M,c=m*M}let[r,x]=ho(p.objectPosition,d.w-B,d.h-c),S=l>0||B>d.w+.5||c>d.h+.5;S&&(e.save(),e.beginPath(),e.roundRect(d.x,d.y,d.w,d.h,l),e.clip()),e.drawImage(t,d.x+r,d.y+x,B,c),S&&e.restore()}var zo=new WeakMap,Uo=!1;function $s(e,t,o,m,d,l){if(Uo)return;let p=`${o}|${l}|${Math.round(m.w)}x${Math.round(m.h)}`,T=zo.get(t);if(!T||T.key!==p){let B=t.cloneNode(!0),c=[t,...t.querySelectorAll("*")],r=[B,...B.querySelectorAll("*")];c.forEach((S,L)=>{let M=getComputedStyle(S),I=r[L];I.removeAttribute("class"),I.style.fill=M.fill,I.style.stroke=M.stroke,I.style.animation="none"}),B.setAttribute("xmlns","http://www.w3.org/2000/svg"),B.setAttribute("width",String(m.w)),B.setAttribute("height",String(m.h)),B.style.color=o;let x=new Image;x.src=`data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(B))}`,T={key:p,image:x},zo.set(t,T)}fo(T.image,d)&&(En(T.image)?e.drawImage(T.image,m.x,m.y,m.w,m.h):Uo=!0)}function Wo(e,t){let o=[];for(let m of e){let d=hn(m," "),l=[];for(;d.length&&/^-?[\d.]+(%|px)$/.test(d[d.length-1]);)l.unshift(d.pop());if(!d.length)continue;let p=d.join(" ").replace(/currentcolor/gi,t);l.length||o.push({color:p,at:null,px:!1});for(let T of l)o.push({color:p,at:parseFloat(T),px:T.endsWith("px")})}return o.length>1?o:null}function qs(e,t){let o=/^url\((['"]?)(.*)\1\)$/.exec(e);if(o)return{kind:"url",src:o[2]};let m=/^(repeating-)?(linear|radial)-gradient\(([\s\S]*)\)$/.exec(e);if(!m)return null;let d=!!m[1],l=hn(m[3],","),p=l[0]??"",T=p.replace(/\bin\s+[\w-]+(\s+\w+\s+hue)?/i,"").trim(),B=T===""&&p!=="";if(m[2]==="linear"){let M=Math.PI,I="",z=B;if(/^to\s/.test(T)){let E=/top/.test(T)?"t":/bottom/.test(T)?"b":"",U=/left/.test(T)?"l":/right/.test(T)?"r":"";E&&U?I=E+U:M={t:0,r:Math.PI/2,b:Math.PI,l:Math.PI*1.5}[E||U]??Math.PI,z=!0}else if(/^-?[\d.]+(deg|grad|rad|turn)$/.test(T)){let E=parseFloat(T);M=T.endsWith("turn")?E*Math.PI*2:T.endsWith("grad")?E*Math.PI/200:T.endsWith("rad")?E:E*Math.PI/180,z=!0}let H=Wo(z?l.slice(1):l,t);return H&&{kind:"linear",repeating:d,stops:H,angle:M,corner:I}}let c=B||/^(circle|ellipse|closest-|farthest-|at\s|-?[\d.]+(px|%))/.test(T),[r="",x="center"]=c?T.split(/\s*\bat\s+/):[],S=r.match(/-?[\d.]+(px|%)/g)??[],L=Wo(c?l.slice(1):l,t);return L&&{kind:"radial",repeating:d,stops:L,circle:/circle/.test(r)||S.length===1,extent:/(closest|farthest)-(side|corner)/.exec(r)?.[0]??"farthest-corner",size:S,at:x}}var $n=new Map;function Vs(e){let t=e.backgroundImage,o=/currentcolor/i.test(t)?`${t}|${e.color}`:t,m=$n.get(o);return m||($n.size>300&&$n.clear(),m=hn(t,",").map(d=>qs(d,e.color)),$n.set(o,m)),m}function _o(e){let t=/^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)/.exec(e);if(t)return`rgba(${t[1]}, ${t[2]}, ${t[3]}, 0)`;let o=/^([a-z-]+\([^/)]+?)\s*(\/[^)]*)?\)$/.exec(e);return o?`${o[1]} / 0)`:e}function Xo(e,t,o,m=1){let d=e.map(r=>r.at===null?null:r.px?r.at/Math.max(t,1e-6):r.at/100);d[0]===null&&(d[0]=0),d[d.length-1]===null&&(d[d.length-1]=1);for(let r=1;r<d.length;r++){if(d[r]===null){let x=r;for(;d[x]===null;)x++;let S=d[r-1],L=Math.max(d[x],S);for(let M=r;M<x;M++)d[M]=S+(L-S)*(M-r+1)/(x-r+1)}d[r]=Math.max(d[r],d[r-1])}let l=[];e.forEach((r,x)=>{let S=d[x],L=e[x-1],M=e[x+1],I=!Bn(r.color),z=I&&!!L&&Bn(L.color),H=I&&!!M&&Bn(M.color);z&&l.push([S,_o(L.color)]),H&&l.push([S,_o(M.color)]),!z&&!H&&l.push([S,r.color])});let p=l[0][0],T=l[l.length-1][0],B=T-p;if(o&&B>1e-4){let r=Math.floor(-p/B),x=Math.ceil((m-p)/B)-r;if(x>200)return null;let S=l;l=[];for(let L=r;L<r+x;L++)for(let[M,I]of S)l.push([M+L*B,I]);p+=r*B,T=p+x*B}let c=Math.max(T-p,.02/Math.max(t,1e-6));return{from:p,to:p+c,stops:l.map(([r,x])=>[Math.min(1,Math.max(0,(r-p)/c)),x])}}function Ys(e,t,o,m){if(t.kind==="linear"){let M=t.angle;if(t.corner){let me=Math.atan2(m,o);M={tr:me,br:Math.PI-me,bl:Math.PI+me,tl:-me}[t.corner]??me}let I=Math.sin(M),z=Math.cos(M),H=Math.abs(o*I)+Math.abs(m*z),E=Xo(t.stops,H,t.repeating);if(!E)return;let U=me=>o/2+I*H*(me-.5),ie=me=>m/2-z*H*(me-.5),P=e.createLinearGradient(U(E.from),ie(E.from),U(E.to),ie(E.to));for(let[me,Z]of E.stops)P.addColorStop(me,Z);e.fillStyle=P,e.fillRect(0,0,o,m);return}let[d,l]=ho(t.at,o,m),p=[Math.abs(d),Math.abs(o-d)],T=[Math.abs(l),Math.abs(m-l)],B=t.extent.startsWith("closest")?Math.min:Math.max,c=B(...p),r=B(...T);if(t.size.length?(c=An(t.size[0],o),r=t.size[1]?An(t.size[1],m):c):t.circle?c=r=t.extent.endsWith("corner")?Math.hypot(c,r):B(c,r):t.extent.endsWith("corner")&&(c*=Math.SQRT2,r*=Math.SQRT2),c<.01||r<.01)return;let x=Xo(t.stops,c,t.repeating,Math.hypot(Math.max(...p)/c,Math.max(...T)/r));if(!x)return;let S=Math.max(0,c*x.from),L=e.createRadialGradient(0,0,S,0,0,Math.max(c*x.to,S+.001));for(let[M,I]of x.stops)L.addColorStop(M,I);e.save(),e.translate(d,l),e.scale(1,r/c),e.fillStyle=L,e.fillRect(-d,-l*c/r,o,m*c/r),e.restore()}function Ks(e,t,o,m,d){let l=Vs(t),p=hn(t.backgroundSize,","),T=hn(t.backgroundPosition,","),B=hn(t.backgroundRepeat,",");for(let c=l.length-1;c>=0;c--){let r=l[c];if(!r)continue;let x=null,S=o.w,L=o.h;if(r.kind==="url"){if(x=qo(r.src),!fo(x,d)||!En(x))continue;S=x.naturalWidth,L=x.naturalHeight}let M=p[c%p.length]??"auto";if(M==="cover"||M==="contain"){let y=(M==="cover"?Math.max:Math.min)(o.w/S,o.h/L);S*=y,L*=y}else{let[y="auto",F="auto"]=hn(M," "),C=S/L;y!=="auto"&&(S=An(y,o.w)),F!=="auto"&&(L=An(F,o.h)),x&&y!=="auto"&&F==="auto"&&(L=S/C),x&&y==="auto"&&F!=="auto"&&(S=L*C)}if(!(S>=.5&&L>=.5))continue;let[I,z]=ho(T[c%T.length]??"0% 0%",o.w-S,o.h-L),H=B[c%B.length]??"repeat",[E,U=E]=H.split(" "),ie=H!=="repeat-y"&&E!=="no-repeat",P=H!=="repeat-x"&&U!=="no-repeat",me=o.x+I,Z=o.y+z,oe=ie?Math.floor((m.x-me)/S):0,ue=ie?Math.floor((m.x+m.w-me-.01)/S):0,we=P?Math.floor((m.y-Z)/L):0,a=P?Math.floor((m.y+m.h-Z-.01)/L):0;if(!((ue-oe+1)*(a-we+1)>400))try{for(let y=we;y<=a;y++)for(let F=oe;F<=ue;F++)e.save(),e.translate(me+F*S,Z+y*L),x?e.drawImage(x,0,0,S,L):Ys(e,r,S,L),e.restore()}catch{e.restore()}}}function js(e,t,o,m,d,l,p,T){let B=t.textContent??"",c=B.replace(/\s+/g," ").trim();if(!c)return;T.selectNodeContents(t);let r=[...T.getClientRects()].filter(U=>U.width>.5);if(!r.some(p))return;let x=o.textTransform;x==="uppercase"?c=c.toLocaleUpperCase(l):x==="lowercase"?c=c.toLocaleLowerCase(l):x==="capitalize"&&(c=c.replace(/(^|\s)(\S)/g,(U,ie,P)=>ie+P.toUpperCase()));let S=o.direction==="rtl";e.font=`${o.fontStyle} ${o.fontWeight} ${o.fontSize} ${o.fontFamily}`,"letterSpacing"in e&&(e.letterSpacing=o.letterSpacing==="normal"?"0px":o.letterSpacing),e.direction=S?"rtl":"ltr",e.textAlign="left",e.fillStyle=o.color,e.textBaseline="alphabetic";let L=e.measureText("Hg\u0130\u015F"),M=L.fontBoundingBoxAscent,I=L.fontBoundingBoxDescent,z=e.measureText(" ").width,H=c.split(" "),E=0;r.forEach((U,ie)=>{let P="";if(ie===r.length-1)P=H.slice(E).join(" ");else for(;E<H.length;){let oe=P?`${P} ${H[E]}`:H[E];if(P&&e.measureText(oe).width>U.width+1)break;P=oe,E++}if(!P||!p(U))return;let me=ie===0&&!S&&/^\s/.test(B)&&U.width-e.measureText(P).width>z*.5?z:0,Z=U.top-d+(U.height-(M+I))/2+M;e.fillText(P,U.left-m+me,Z)})}var jt;function Js(e,t,o,m){let d=e.getTransform(),l=d.a,p=d.d,T=Math.max(0,Math.floor(t.x*l+d.e)),B=Math.max(0,Math.floor(t.y*p+d.f)),c=Math.min(e.canvas.width,Math.ceil((t.x+t.w)*l+d.e))-T,r=Math.min(e.canvas.height,Math.ceil((t.y+t.h)*p+d.f))-B;if(c<1||r<1)return;let x=Math.ceil(m*l*3);jt??(jt=document.createElement("canvas")),jt.width=c+2*x,jt.height=r+2*x;let S=jt.getContext("2d");S&&(S.imageSmoothingEnabled=!1,S.drawImage(e.canvas,T,B,c,r,x,x,c,r),S.drawImage(jt,x,x,1,r,0,x,x,r),S.drawImage(jt,x+c-1,x,1,r,x+c,x,x,r),S.drawImage(jt,0,x,c+2*x,1,0,0,c+2*x,x),S.drawImage(jt,0,x+r-1,c+2*x,1,0,x+r,c+2*x,x),e.save(),e.beginPath(),e.roundRect(t.x,t.y,t.w,t.h,o),e.clip(),e.setTransform(1,0,0,1,0,0),e.globalAlpha=1,e.clearRect(T,B,c,r),e.filter=`blur(${m*l}px)`,e.drawImage(jt,T-x,B-x),e.restore())}function Qs(e,t){let o=e.position!=="static",m=(o||t)&&e.zIndex!=="auto"&&parseInt(e.zIndex,10)||0;return m?[m<0?0:3,m]:[o||e.opacity!=="1"||e.transform!=="none"||e.filter!=="none"||e.isolation==="isolate"||(e.backdropFilter||"none")!=="none"?2:1,0]}function Zs(e,t){if(!e||e==="none")return null;let o=/^path\((?:[a-z-]+\s*,\s*)?["'](.*)["']\)$/s.exec(e);if(o){let I=new Path2D;return I.addPath(new Path2D(o[1]),new DOMMatrix().translate(t.x,t.y)),I}let m=/^inset\((.*)\)$/s.exec(e);if(!m)return null;let[d,l=""]=m[1].split(/\s+round\s+/),p=(I,z)=>I.endsWith("%")?parseFloat(I)/100*z:parseFloat(I)||0,T=d.trim().split(/\s+/),B=p(T[0],t.h),c=p(T[1]??T[0],t.w),r=p(T[2]??T[0],t.h),x=p(T[3]??T[1]??T[0],t.w),S=Math.max(0,t.w-x-c),L=Math.max(0,t.h-B-r),M=new Path2D;return M.roundRect(t.x+x,t.y+B,S,L,Math.min(l?p(l.trim().split(/\s+/)[0],Math.min(S,L)):0,S/2,L/2)),M}var $o=e=>e.width<=0||e.height<=0||e.width<=1&&e.height<=1,uo;function ea(e){if(uo?.of===e)return uo.is;let t;try{t=Intl.getCanonicalLocales(e)[0]}catch{}return uo={of:e,is:t},t}function Pn(e,t,o){let{origin:m,region:d,pinnedIn:l,skip:p,onStale:T,cacheKey:B=document.documentElement.className,found:c}=o,r=m.left,x=m.top,S=[],L=E=>!d||E.right>d.left&&E.left<d.right&&E.bottom>d.top&&E.top<d.bottom,M=ea(document.documentElement.lang),I=document.createRange(),z=(E,U,ie=!1,P=getComputedStyle(E),me)=>{if(p?.(E)||P.display==="none"||P.visibility==="hidden")return;let Z=U*Number(P.opacity);if(Z<.01)return;if(!ie&&E!==t&&(P.position==="fixed"||P.position==="sticky")){S.push({element:E,opacity:U}),c?.pinned.push(E);return}let oe=()=>{let y=/flex|grid/.test(P.display),F=[];for(let C of E.childNodes){if(!(C instanceof Element)){F.push({node:C,childStyle:null,layer:1,z:0});continue}let $=getComputedStyle(C),te;if($.position!=="fixed"&&$.position!=="sticky"&&$.display!=="contents"&&(te=C.getBoundingClientRect(),$o(te)||!L(te)))continue;let[se,de]=Qs($,y);F.push({node:C,childStyle:$,layer:se,z:de,rect:te})}F.sort((C,$)=>C.layer-$.layer||C.z-$.z);for(let{node:C,childStyle:$,rect:te}of F)$?z(C,Z,!1,$,te):C.nodeType===Node.TEXT_NODE&&(e.globalAlpha=Z,js(e,C,P,r,x,M,L,I))};if(P.display==="contents"){oe();return}let ue=me??E.getBoundingClientRect();if($o(ue)||!L(ue))return;if(c){if(ie)c.touched=!0;else if(!c.loose){let y=E.style;c.loose=P.animationName!=="none"||P.backgroundImage!=="none"&&P.backgroundAttachment.includes("fixed")||!!y&&!!(y.transform||y.translate||y.rotate||y.scale)}}let we={x:ue.left-r,y:ue.top-x,w:ue.width,h:ue.height},a=Zs(P.clipPath,we);a&&(e.save(),e.clip(a));try{H(E,P,ue,we,Z,oe)}finally{a&&e.restore()}},H=(E,U,ie,P,me,Z)=>{let oe=Math.min(parseFloat(U.borderTopLeftRadius)||0,ie.width/2,ie.height/2),ue=/blur\(([\d.]+)px\)/.exec(U.backdropFilter);ue&&Js(e,P,oe,Number(ue[1])),e.globalAlpha=me;let we=U.backgroundClip!=="text";if(we&&Bn(U.backgroundColor)&&(e.beginPath(),e.roundRect(P.x,P.y,P.w,P.h,oe),e.fillStyle=U.backgroundColor,e.fill()),we&&U.backgroundImage!=="none"){let F={...P};d&&(F.x=Math.max(P.x,d.left-r),F.y=Math.max(P.y,d.top-x),F.w=Math.min(P.x+P.w,d.right-r)-F.x,F.h=Math.min(P.y+P.h,d.bottom-x)-F.y);let C=U.backgroundAttachment.includes("fixed")?{x:-r,y:-x,w:innerWidth,h:innerHeight}:P;e.save(),e.beginPath(),e.roundRect(P.x,P.y,P.w,P.h,oe),e.clip(),Ks(e,U,C,F,T),e.restore()}let a=parseFloat(U.borderTopWidth)||0;if(a>0&&U.borderTopStyle!=="none"&&Bn(U.borderTopColor)&&(e.beginPath(),e.roundRect(P.x+a/2,P.y+a/2,P.w-a,P.h-a,Math.max(0,oe-a/2)),e.lineWidth=a,e.strokeStyle=U.borderTopColor,e.setLineDash(U.borderTopStyle==="dashed"?[4,3]:[]),e.stroke(),e.setLineDash([])),E instanceof SVGSVGElement){$s(e,E,U.color,P,T,B);return}if(E instanceof HTMLCanvasElement){E.width&&E.height&&En(E)&&e.drawImage(E,P.x,P.y,P.w,P.h);return}if(E instanceof HTMLImageElement){let F=E.currentSrc||E.src;if(!F)return;let C=E.complete&&E.naturalWidth&&En(E,F)?E:qo(F);fo(C,T)&&En(C,F)&&Io(e,C,C.naturalWidth,C.naturalHeight,P,oe,U);return}if(E instanceof HTMLVideoElement){E.readyState>=2&&E.videoWidth&&En(E,E.currentSrc)&&Io(e,E,E.videoWidth,E.videoHeight,P,oe,U);return}let y=E!==t&&U.overflow!=="visible"&&E!==document.body&&E!==document.documentElement;y&&(e.save(),e.beginPath(),e.roundRect(P.x,P.y,P.w,P.h,oe),e.clip()),Z(),y&&e.restore()};z(t,1);for(let E=0;E<S.length;E++){if(l){let U=S[E].element.getBoundingClientRect();if(!(U.right>l.left&&U.left<l.right&&U.bottom>l.top&&U.top<l.bottom))continue}z(S[E].element,S[E].opacity,!0)}e.globalAlpha=1}function Sn(e,t,o,m,d){Pn(e,t,{...d,origin:o,region:{left:o.left-m,top:o.top-m,right:o.left+o.width+m,bottom:o.top+o.height+m}})}function Ae(e,t,{omega:o,zeta:m},d){let l=e.x-t;if(m>.9995){let B=e.v+o*l,c=Math.exp(-o*d);e.x=t+(l+B*d)*c,e.v=(e.v-o*B*d)*c}else{let B=o*Math.sqrt(1-m*m),c=(e.v+m*o*l)/B,r=Math.exp(-m*o*d),x=Math.cos(B*d),S=Math.sin(B*d),L=(l*x+c*S)*r;e.x=t+L,e.v=r*B*(c*x-l*S)-m*o*L}let p=Math.max(1,Math.abs(t)),T=Math.abs(e.x-t)<5e-4*p&&Math.abs(e.v)<.005*p;return T&&(e.x=t,e.v=0),!T}var gn={amount:3.55,stack:3,select:.45,selectReach:1.6,selectSpread:1.2,selectLeave:.5,reach:1.65,spread:3,hold:.2,riseSpeed:60,fadeSpeed:5.5,spreadSpeed:5,cover:.9,coverUntil:.1,coverFadeSpeed:10,halo:.35},He={line:1,band:.7,depth:.58,fall:1,soft:1,gain:1.8,dim:.65,under:.08,underFull:.24,reach:.55,reachMin:24,reachMax:96,near:.25,mid:.35,far:.4,bounce:.6,tint:1},Fn={...gn,reach:.7,spread:.7,riseSpeed:24,coverUntil:.5},ta={hold:.05,riseSpeed:90,fadeSpeed:11,spreadSpeed:10},Vn={...gn,stack:3.5,hold:.5},Ko={...Fn,stack:Vn.stack,hold:Vn.hold},Ge={on:!0,strength:.3,strengthDark:.16,press:1,size:.9,sizeMin:36,sizeMax:180,rise:.24,riseBounce:.2,fade:.42},It={press:{omega:16,zeta:.6},hoverX:{omega:17,zeta:.42},hoverY:{omega:12,zeta:.34},dropletOut:{omega:5,zeta:.72},dropletIn:{omega:13,zeta:.7},budBody:{omega:9,zeta:.6},budOut:{omega:10.8,zeta:.75},budIn:{omega:31.46,zeta:1},slide:{omega:14,zeta:.75},drag:{omega:40,zeta:.999}},Qe={on:!0,smallUntil:72,smallReach:4,smallReachPerPx:.15,reach:3,reachPerPx:.04,reachMax:10,resistance:.55,follow:.18,followPerPx:5e-4,release:.5,releaseBounce:.42,stretch:.5,stretchPerSpeed:7e-5,stretchPerDrift:5e-5,smallStretchMax:.2,stretchMax:.12,driftIn:12,driftOut:10},Jt={on:!0,reach:1.2,reachMin:2,reachMax:6,light:.07,lightFade:1};function mo(e){return Jt.on?Math.min(Math.max(Jt.reach*e,Jt.reachMin),Math.max(Jt.reachMin,Jt.reachMax)):0}var an=new WeakSet,Dn={stretch:{open:2.12,close:1.12},morph:{open:3.4,close:2.08},menu:{open:.4,close:.27}},na="default";var jo=e=>e??na,po=`[data-glass-tempo=quick]{--glass-swap-time:.25s;--glass-swap-ease:cubic-bezier(0.23,1,0.32,1);--glass-letter-time:.25s;--glass-letter-ease:cubic-bezier(0.23,1,0.32,1)}
[data-glass-tempo=default]{--glass-swap-time:.38s;--glass-swap-ease:cubic-bezier(.2,.8,.2,1);--glass-letter-time:.4s;--glass-letter-ease:ease-out}`;function Vo(e,t,o=.55){return t>0?Math.sign(e)*t*(1-1/(Math.abs(e)*o/t+1)):0}var Jo={weight:6,openSpeed:11,openDamping:1,closeSpeed:26,detachAt:.1,snapSpeed:5.6,neckSoftness:50,neckPull:11,kick:6,recoilSpeed:4,recoilDamping:1,triggerJolt:0,panelJolt:0,triggerSag:6,itemsAt:.85,itemsGap:.06,itemsFade:.22,smallNeckSoftness:14,smallEdgeFade:1,smallEdgeReach:.5,smallNeck:.6,smallNeckWide:1.2},pe={openSpeed:30,openDamping:1,crossSpeed:16,crossDamping:.58,pinch:0,calmSpeed:12,closePace:1.7,labelOut:.02,contentFade:.75,labelBlur:0,contentBlur:5.5,zoom:1,gooey:0,softness:40,seed:1,cornersFrom:.3,weight:8,kick:8,swingSpeed:17.5,swingDamping:.6,throw:80,openDelay:.1,drop:60,dropDelay:.2,dropSpeed:9,dropDamping:1,closeDelay:0,closeSoft:1,closeSpeed:14,closeFade:.12,closeGlowReach:1,closeKick:1,frostFrom:0,frostTo:.05},ct={open:.94,openBounce:.18,close:.56,closeBounce:.1,lead:1.6,follow:1.4,round:.34,roundFrom:.35,roundUntil:.8,labelFrom:.02,labelTo:.3,labelBlur:3,contentFrom:.4,contentTo:.9,closeFade:.12,contentBlur:6,frostFrom:0,frostTo:.3},Q=(e,t,o)=>e+(t-e)*o,_=(e,t=0,o=1)=>Math.max(t,Math.min(o,e)),Ye=(e,t,o)=>{let m=_((o-e)/(t-e));return m*m*(3-2*m)},rn=(e,t,o)=>[Q(e[0],t[0],o),Q(e[1],t[1],o),Q(e[2],t[2],o)],Yn=e=>`rgb(${Math.round(e[0]*255)} ${Math.round(e[1]*255)} ${Math.round(e[2]*255)})`,oa=e=>!!e&&e!=="transparent"&&!/rgba\(.*,\s*0\)$/.test(e)&&!/\/\s*0\)$/.test(e);function Tn(e){for(let t=e;t;t=t.parentElement){let o=getComputedStyle(t).backgroundColor;if(oa(o))return o}return getComputedStyle(document.documentElement).colorScheme.includes("dark")?"black":"white"}var Kn=120,Yo=["uDrops[0]","uDrops[1]","uDrops[2]","uDrops[3]"],sa=`#version 300 es
in vec2 a;
void main() { gl_Position = vec4(a, 0.0, 1.0); }
`,aa=`#version 300 es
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
`;function ra(){let e=document.createElement("canvas"),t=e.getContext("webgl2",{alpha:!0,premultipliedAlpha:!0,antialias:!1});if(!t)return null;let o=(n,s)=>{let h=t.createShader(n);return h?(t.shaderSource(h,s),t.compileShader(h),h):null},m=o(t.VERTEX_SHADER,sa),d=o(t.FRAGMENT_SHADER,aa),l=t.createProgram();if(!m||!d||!l)return null;if(t.attachShader(l,m),t.attachShader(l,d),t.linkProgram(l),!t.getProgramParameter(l,t.LINK_STATUS)){for(let n of[m,d])t.getShaderParameter(n,t.COMPILE_STATUS)||console.warn("[liquid-glass] shader failed to compile",t.getShaderInfoLog(n));return null}t.useProgram(l),t.bindBuffer(t.ARRAY_BUFFER,t.createBuffer()),t.bufferData(t.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),t.STATIC_DRAW);let p=t.getAttribLocation(l,"a");t.enableVertexAttribArray(p),t.vertexAttribPointer(p,2,t.FLOAT,!1,0,0);let T=()=>{let n=document.createElement("canvas");return{canvas:n,ctx:n.getContext("2d")}},B=n=>{t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_S,t.CLAMP_TO_EDGE),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_T,t.CLAMP_TO_EDGE),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MAG_FILTER,t.LINEAR),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,n?t.LINEAR_MIPMAP_LINEAR:t.LINEAR)},c=n=>{let s=t.createTexture();return t.bindTexture(t.TEXTURE_2D,s),t.texImage2D(t.TEXTURE_2D,0,t.RGBA,1,1,0,t.RGBA,t.UNSIGNED_BYTE,new Uint8Array(4)),B(n),n&&t.generateMipmap(t.TEXTURE_2D),s},r=T(),x=(n,s,h,f)=>{let i=s.width,g=s.height;if(!n.tex||n.w!==i||n.h!==g?(n.tex&&t.deleteTexture(n.tex),n.tex=t.createTexture(),t.bindTexture(t.TEXTURE_2D,n.tex),B(h),t.texStorage2D(t.TEXTURE_2D,h?Math.floor(Math.log2(Math.max(i,g)))+1:1,t.RGBA8,i,g),n.w=i,n.h=g,f=null):t.bindTexture(t.TEXTURE_2D,n.tex),f&&r.ctx){let u=Math.min(i,Math.max(r.canvas.width,f.w)),v=Math.min(g,Math.max(r.canvas.height,f.h));(r.canvas.width!==u||r.canvas.height!==v)&&(r.canvas.width=u,r.canvas.height=v),f={x:Math.min(f.x,i-u),y:Math.min(f.y,g-v),w:u,h:v};let b=r.ctx;b.globalCompositeOperation="copy",b.imageSmoothingEnabled=!1,b.drawImage(s,f.x,f.y,f.w,f.h,0,0,f.w,f.h),t.texSubImage2D(t.TEXTURE_2D,0,f.x,g-f.y-f.h,t.RGBA,t.UNSIGNED_BYTE,r.canvas)}else f=null,t.texSubImage2D(t.TEXTURE_2D,0,0,0,t.RGBA,t.UNSIGNED_BYTE,s);return h&&t.generateMipmap(t.TEXTURE_2D),f??null},S=T(),L=T();if(!S.ctx||!L.ctx)return null;let M=12,I=new Map,z=0,H=(n,s)=>{let h=T();return h.canvas.width=n,h.canvas.height=s,h},E=(n,s,h,f)=>{let i=`${n}x${s}|${h}x${f}`,g=I.get(i);if(!g){if(I.size>=M){let u="",v=1/0;for(let[W,k]of I)k.used<v&&([u,v]=[W,k.used]);let b=I.get(u);for(let W of b?[b.back,b.front]:[])W&&(W.canvas.width=W.canvas.height=0);I.delete(u)}I.set(i,g={back:H(n,s),front:null,used:0})}return h&&!g.front&&(g.front=H(h,f)),g.used=++z,g},U={most:2},ie=(n,s)=>{let h=n.refraction;if(!h||n.blob?.material||_(h.blurMix??1)<1)return 0;let f=Math.max(0,h.blur??0)*Math.min(1,Math.max(.05,n.tune?.frostEdge??1))*s;return f>0?_(Math.floor(Math.log2(f*.8)-.5),0,U.most):0},P=new Map,me=T();if(!me.ctx)return null;let Z=[],oe=new Map,ue=.5,we=400,a=2e3,y=!1,F=!1,C={back:c(!0),front:c(!1)};t.activeTexture(t.TEXTURE3),t.bindTexture(t.TEXTURE_2D,C.front),t.activeTexture(t.TEXTURE0);let $=120;t.pixelStorei(t.UNPACK_FLIP_Y_WEBGL,!0),t.pixelStorei(t.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!0),t.uniform1i(t.getUniformLocation(l,"uBack"),0),t.uniform1i(t.getUniformLocation(l,"uFront"),1),t.uniform1i(t.getUniformLocation(l,"uAround"),2);let te={area:15e4,sigma:5,texel:2.5,most:3};t.uniform1i(t.getUniformLocation(l,"uFrostPic"),3);let se=t.getUniformLocation(l,"uFrostPass"),de=0,G={tex:null,fbo:null,w:0,h:0,broken:!1},le=(n,s)=>{if(G.broken)return!1;if(G.tex&&G.w>=n&&G.h>=s)return!0;let h=Math.max(G.w,n),f=Math.max(G.h,s);return G.tex&&t.deleteTexture(G.tex),G.tex=t.createTexture(),t.activeTexture(t.TEXTURE3),t.bindTexture(t.TEXTURE_2D,G.tex),B(!1),t.texStorage2D(t.TEXTURE_2D,1,t.RGBA8,h,f),G.fbo??(G.fbo=t.createFramebuffer()),t.bindFramebuffer(t.FRAMEBUFFER,G.fbo),t.framebufferTexture2D(t.FRAMEBUFFER,t.COLOR_ATTACHMENT0,t.TEXTURE_2D,G.tex,0),G.broken=t.checkFramebufferStatus(t.FRAMEBUFFER)!==t.FRAMEBUFFER_COMPLETE,t.bindFramebuffer(t.FRAMEBUFFER,null),G.w=h,G.h=f,!G.broken},nt=new Map,wt=n=>(nt.has(n)||nt.set(n,t.getUniformLocation(l,n)),nt.get(n)??null),Ze=[],Ce=[],Pe=[],N=(n,s,h,f,i)=>{Ce.push(n),Pe.push(h===void 0?1:f===void 0?2:i===void 0?3:4),Ze.push(s,h??0,f??0,i??0)},vt=new Map,At=()=>{for(let n=0;n<Ce.length;n++){let s=n*4,h=Ze[s],f=Ze[s+1],i=Ze[s+2],g=Ze[s+3],u=vt.get(Ce[n]);if(u&&u[0]===h&&u[1]===f&&u[2]===i&&u[3]===g)continue;u?[u[0],u[1],u[2],u[3]]=[h,f,i,g]:vt.set(Ce[n],u=[h,f,i,g]);let v=wt(Ce[n]);Pe[n]===1?t.uniform1f(v,h):Pe[n]===2?t.uniform2f(v,h,f):Pe[n]===3?t.uniform3f(v,h,f,i):t.uniform4f(v,h,f,i,g)}},Xe=new WeakMap,it=new Set,Gt=window.matchMedia("(prefers-reduced-motion: reduce)"),pt=!1,$e=document.createElement("canvas");$e.width=$e.height=1;let Ne=$e.getContext("2d",{willReadFrequently:!0}),Mt=/^(?:#[0-9a-f]{3,8}|(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\([^()]*\)|black|white|transparent)$/i,ze=new Map,Lt=n=>{if(!Ne)return[1,1,1,1];let s=Mt.test(n)&&!/currentcolor/i.test(n),h=s?ze.get(n):void 0;if(h)return[h[0],h[1],h[2],h[3]];let f=document.createElement("span");f.style.color=n,document.body.appendChild(f);let i=getComputedStyle(f).color;f.remove(),Ne.clearRect(0,0,1,1),Ne.fillStyle=i,Ne.fillRect(0,0,1,1);let[g,u,v,b]=Ne.getImageData(0,0,1,1).data;return s&&(ze.size>400&&ze.clear(),ze.set(n,[g/255,u/255,v/255,b/255])),[g/255,u/255,v/255,b/255]},Fe={x:0,y:0,active:!1,moved:!1,mix:0},Me={x:0,y:0,over:null,id:-1},ot=new Map,ut=!1,O=n=>n.canvas.parentElement,fe=n=>!!n.blob&&Math.abs(Me.x-(n.sx-n.bodyX+n.blob.x))<=n.blob.hx&&Math.abs(Me.y-(n.sy+n.blob.y))<=n.blob.hy,Y=(n,s)=>{if((Math.abs(Me.x-s.sx)>s.hx||Math.abs(Me.y-s.sy)>s.hy)&&!fe(s))return!1;if(s.free)return!0;let h=O(n);return!!h&&Me.over instanceof Node&&h.contains(Me.over)&&!h.matches(':disabled, [data-disabled], [aria-disabled="true"]')},J=n=>{let s=O(n);for(let[h,f]of ot){let i=O(h);if(h!==n&&!f.free&&h.visible&&s&&i&&i!==s&&s.contains(i)&&Y(h,f))return!1}return!0},ve=(n,s,h)=>{let f=ot.get(n);if(!f)return!1;let i=f.press||f.key,g=Ge.on&&i?Ge.press:0;if(h){let u=f.glow.x!==g;return f.glow.x=g,f.glow.v=0,u}return Ae(f.glow,g,i?{omega:2*Math.PI/Math.max(Ge.rise,.01),zeta:_(1-Ge.riseBounce,.05,1)}:{omega:2*Math.PI/Math.max(Ge.fade,.01),zeta:1},s)},Be=":is([role=option],[role=menuitem],[data-glass-item],[data-glass-pick])",ye=new Map,Le=(n,s=!1)=>{if(s)return{...Le(n),...ta};if(n<=0)return gn;if(n>=1)return Fn;let h={...gn};for(let f of Object.keys(h))h[f]=Q(gn[f],Fn[f],n);return h},ce=(n,s,h,f,i,g=!1,u=!1)=>{let v=O(n);if(!v)return null;let b=ye.get(n);b||ye.set(n,b={glow:{x:0,v:0},spread:{x:0,v:0},x:0,y:0,hold:0,level:0,small:0,height:0,by:-1,key:!1,choice:!1,halo:!1,brief:!1});let W=v.getBoundingClientRect();b.glow.x<.08&&(b.spread.x=b.spread.v=0),b.x=s===void 0?0:_(s-(W.left+W.width/2),-W.width/2,W.width/2),b.y=h===void 0?0:_(h-(W.top+W.height/2),-W.height/2,W.height/2),b.choice=!!f,b.halo=g,b.brief=u,b.height=(f??i??v).offsetHeight,b.small=f?0:1-Ye(2,2.4,(i??v).offsetWidth/Math.max(b.height,1));let k=Le(b.small,b.brief);return b.level=Math.min(Math.max(b.glow.x,0)+(f?k.select:1),k.stack),b.hold=k.hold,ne(),b},Oe=(n,s,h)=>{let f=ye.get(n);if(!f)return!1;if(h){let W=f.glow.x!==0;return f.glow.x=f.glow.v=f.spread.x=f.spread.v=f.hold=0,W}let i=f.by!==-1||f.key||f.hold>0,g=f.hold>0;f.hold=Math.max(0,f.hold-s);let u=Le(f.small,f.brief),v=Ae(f.glow,i?f.level:0,{omega:i?u.riseSpeed:u.fadeSpeed,zeta:1},s),b=Ae(f.spread,i||f.glow.x>.004?1:0,{omega:u.spreadSpeed,zeta:1},s);return g||v||b&&f.glow.x>.004},Ke=n=>{let s=ye.get(n);if(!s||s.glow.x<=.004)return;let h=Le(s.small,s.brief),f=Math.max(.5,n.grow??1),i=_(s.spread.x),g=s.choice?h.selectReach+h.selectSpread*i:h.reach+h.spread*i;return{x:s.x/f,y:s.y/f,r:s.height*g,amount:Math.max(0,s.glow.x)*h.amount,blob:1,halo:s.halo?{around:"body",amount:h.halo}:void 0}},Ie=new Map,Et=n=>{let s=Ie.get(n);return s||Ie.set(n,s={x:{x:0,v:0},y:{x:0,v:0},by:null,driftX:0,driftY:0,own:null,moved:"",scaled:""}),s},ht=(n,s)=>{let h=n.getBoundingClientRect();return{x:h.left+h.width/2-s.x.x,y:h.top+h.height/2-s.y.x}},Ue=(n,s)=>{s.by=null,n.held=!1},qe=(n,s,h)=>{let f=Ie.get(n);if(!f&&n.grow===void 0)return!1;let i=O(n);if(!i)return!1;let g=f??Et(n);g.by&&(n.pull!==!0||!Qe.on)&&Ue(n,g);let u=1,v=1,b=!1;if(h)g.x.x=g.x.v=g.y.x=g.y.v=g.driftX=g.driftY=0;else if(g.by||g.x.x!==0||g.y.x!==0||g.x.v!==0||g.y.v!==0||g.driftX!==0||g.driftY!==0){let gt=Math.max(i.offsetWidth,1),ee=Math.max(i.offsetHeight,1),re=Math.max(gt,ee),be=re<=Qe.smallUntil,Re=0,bt=0,xe=g.by;if(xe){let at=ht(i,g),tn=be?xe.nowX-xe.x-(at.x-xe.cx):xe.nowX-_(xe.nowX,at.x-gt/2,at.x+gt/2),rt=be?xe.nowY-xe.y-(at.y-xe.cy):xe.nowY-_(xe.nowY,at.y-ee/2,at.y+ee/2),Ht=be?Qe.smallReach+Qe.smallReachPerPx*re:Math.min(Qe.reachMax,Qe.reach+Qe.reachPerPx*re);Re=Vo(tn,Ht,Qe.resistance),bt=Vo(rt,Ht,Qe.resistance),s>0&&(g.driftX+=((at.x-xe.lastX)/s-g.driftX)*Math.min(1,s*Qe.driftIn),g.driftY+=((at.y-xe.lastY)/s-g.driftY)*Math.min(1,s*Qe.driftIn)),xe.lastX=at.x,xe.lastY=at.y}else g.driftX=Math.abs(g.driftX)<1?0:g.driftX*Math.exp(-s*Qe.driftOut),g.driftY=Math.abs(g.driftY)<1?0:g.driftY*Math.exp(-s*Qe.driftOut);let st=xe?{omega:2*Math.PI/(Qe.follow+Qe.followPerPx*xe.size),zeta:1}:{omega:2*Math.PI/Qe.release,zeta:1-Qe.releaseBounce},Ct=Ae(g.x,Re,st,s),mt=Ae(g.y,bt,st,s),St=be?Qe.smallStretchMax:Qe.stretchMax,Bt=(at,tn,rt)=>Math.min(St,Qe.stretch*Math.abs(at.x)/tn+Qe.stretchPerSpeed*Math.abs(at.v)+Qe.stretchPerDrift*Math.abs(rt)),zt=Bt(g.x,gt,g.driftX),Wt=Bt(g.y,ee,g.driftY);u=(1+zt)/Math.sqrt(1+Wt),v=(1+Wt)/Math.sqrt(1+zt),b=!!xe||Ct||mt||g.driftX!==0||g.driftY!==0}let W=Math.abs(g.x.x)>.01||Math.abs(g.y.x)>.01,k=`${g.x.x.toFixed(3)}px`,ae=`${g.y.x.toFixed(3)}px`,K=W?g.own?`calc(${g.own[0]} + ${k}) calc(${g.own[1]??"0px"} + ${ae})`:`${k} ${ae}`:"",X=n.grow??1,Te=Math.abs(u-1)<1e-4&&Math.abs(v-1)<1e-4,De=Te?X===1?"":X.toFixed(4):`${(X*u).toFixed(5)} ${(X*v).toFixed(5)}`;(K!==g.moved||De!==g.scaled)&&(b=!0),K!==g.moved&&(i.style.translate=g.moved=K),De!==g.scaled&&(i.style.scale=g.scaled=De);let We=n.pulled??(n.pulled={x:0,y:0,sx:1,sy:1});return We.x=W?g.x.x:0,We.y=W?g.y.x:0,We.sx=Te?1:u,We.sy=Te?1:v,b},et=n=>{let s=Fe.x-n.screenX,h=Fe.y-n.screenY,f=Math.hypot(s,h),i=n.cursorLight?Fe.mix:0;return{aim:i>0&&f>.5?Math.round(Math.atan2(h,s)*(360/Math.PI))*Math.PI/360:-Math.PI/2,mix:i}},je=(n,s)=>{let h=Ge.on&&s.pointerLight!==!1?_(n.glow.x):0;if(h<=0)return null;let f=.2126*s.surface[0]+.7152*s.surface[1]+.0722*s.surface[2],i=n.onBlob&&n.blob?Math.max(n.blob.hx,n.blob.hy):Math.max(s.hx,s.hy),g=_(Ge.size*2*i,Ge.sizeMin,Math.max(Ge.sizeMin,Ge.sizeMax));return[n.x,n.y,g,h*_(Q(Ge.strengthDark,Ge.strength,Ye(.25,.6,f)))]},Ot=4,Se=Array.from({length:Ot},(n,s)=>["uNear","uNearShape","uNearTint","uNearLine","uNearLook","uNearShade","uNearMirror","uNearGlow","uNearLight"].map(h=>`${h}[${s}]`)),Rt=Array.from({length:Ot},(n,s)=>`uNearPair[${s}]`),Je=Se[0].length*4+2,yt=n=>n.refraction?n.strength*Math.max(0,n.tune?.mirror??1)*_((1-n.refraction.frost)/.4):0,Yt=n=>{let s=n.reflection?_(n.reflection.height*He.reach,He.reachMin,Math.max(He.reachMin,He.reachMax)):0;return{deep:Math.max(.01,He.depth)*Math.max(1,Math.min(n.hx,n.hy,s||1/0)),reach:yt(n)>0&&n.reflection?s:0,soft:Math.max(0,He.soft)*s}},dt=new Map,Xt=new Set,$t=!1,Kt=(n,s)=>{let h=O(n);if(!h||!s||s.width<2||s.height<2)return null;let f=s.scale&&s.scale>0?s.scale:1,i=Math.max(0,Math.min(s.radius,s.hx-.5,s.hy-.5)),g=s.refraction?(s.band??0)*s.unit:0;return{v:n,m:s,host:h,g:f,sx:s.screenX,sy:s.screenY,x:s.screenX+s.bodyX*f,y:s.screenY,hx:Math.max(s.hx,.5*s.unit)*f,hy:Math.max(s.hy,.5*s.unit)*f,r:i*f,fr:Math.min(Math.max(i,g),Math.max(0,Math.min(s.hx,s.hy)-.5))*f,rest:Kn*s.unit*f,du:s.unit*f}},Qt=(n,s,h,f,i)=>{let g=1/n.du,u=s.m,v=u.refraction,b=u.border?Math.max(0,u.borderWidth??1):0,W=u.border??u.color;i.push((s.x-n.sx)*g,(s.y-n.sy)*g,s.hx*g,s.hy*g),i.push(s.r*g,s.fr*g,Math.max(h*g,.001),Math.max(u.bevel,2)*s.du*g),i.push(u.color[0],u.color[1],u.color[2],v?_(v.frost):0),i.push(W[0],W[1],W[2],b>0?_(u.borderAlpha??1):0),i.push((v?.refract??0)*s.du*g,v?1:0,b*s.g*g,et(u).aim),i.push(u.shadow*u.strength,u.shadowSoftness*s.du*g,u.shadowOffset*s.du*g,s.du*g);let k=Yt(u),ae=yt(n.m);i.push(k.deep*s.g*g,k.reach*s.g*g,k.soft*s.g*g,ae>0?yt(u)/ae:0);let K=u.glow??Ke(s.v);K?i.push((s.sx+K.x*s.g-n.sx)*g,(s.sy+K.y*s.g-n.sy)*g,K.r*s.g*g,Math.max(0,K.amount)):i.push(0,0,1,0);let X=ot.get(s.v),Te=X?je(X,u):null;Te?i.push((s.sx+Te[0]*s.g-n.sx)*g,(s.sy+Te[1]*s.g-n.sy)*g,Te[2]*s.g*g,Te[3]):i.push(0,0,1,0),i.push(n.host.compareDocumentPosition(s.host)&Node.DOCUMENT_POSITION_FOLLOWING?1:0,f)},kn=n=>{let s=[],h=new Set;for(let u of it){if(u.button!==!0||!u.visible)continue;h.add(u);let v=n.get(u);v===void 0&&n.set(u,v=u.lens(!1));let b=Kt(u,v);b&&s.push(b)}Xt=h;let f=new Set,i=new Set,g=new Set;for(let u of s){let v=[];for(let K of s){if(K===u||u.host.contains(K.host)||K.host.contains(u.host))continue;let X=mo(Math.min(u.rest,K.rest));if(X<=0)continue;let Te=Math.max(Math.abs(K.x-u.x)-u.hx-K.hx,Math.abs(K.y-u.y)-u.hy-K.hy),De=X*(1-Ye(.5,1,Te/X));De>.05&&v.push({b:K,gap:Te,k:De,join:(1-Ye(X/4,X/2,Te))*_(Jt.light)})}v.sort((K,X)=>K.gap-X.gap);let b=[],W=[];for(let{b:K,k:X,join:Te}of v.slice(0,Ot))Qt(u,K,X,Te,b),W.push(K.host);let k=dt.get(u.v);((k?.length??0)!==b.length||b.some((K,X)=>K!==k[X]))&&f.add(u.v),b.length?(dt.set(u.v,b),g.add(u.v)):dt.delete(u.v);let ae=u.v.near??[];(ae.length!==W.length||W.some(K=>!ae.includes(K)))&&(u.v.near=W.length?W:void 0,i.add(u.v))}for(let u of[...dt.keys()])g.has(u)||(dt.delete(u),f.add(u));return{changed:f,regrouped:i}},Zt={grain:32,most:.85},mn=(n,s,h,f,i,g)=>{let u=s.refraction;if(!u?.part||g||(u.blur??0)>0||(u.radial??0)>0||u.bezel&&u.bezel.depth>0||u.magnify<=-1||s.blob||s.droplet&&s.droplet.r>0||s.droplets?.length||n.button===!0&&Jt.on&&dt.get(n)?.length)return null;let v=s.unit,b=u.magnify>=0?1:1/(1+u.magnify),W=Math.max(s.hx,v/2)+2,k=Math.max(s.hy,v/2)+2,ae=Math.abs(u.refract)*(1+.35*Math.abs(u.dispersion))*v,K=Math.max(u.blurCenter,u.blurEdge)+Math.log2(Math.max(v*h/2.27,.001)),X=2**(Math.ceil(Math.max(K,0))+2)+4,Te=(re,be,Re)=>{let bt=Math.max(0,Math.floor(_(re*h,0,Re)-X)),xe=Math.min(Re,Math.ceil(_(be*h,0,Re)+X)),st=Math.min(Re,Math.ceil((xe-bt)/Zt.grain)*Zt.grain);return[Math.max(0,Math.min(bt,Re-st)),st]},[De,We]=Te(s.cx+Math.min(0,b*(s.bodyX-W))-ae,s.cx+Math.max(0,b*(s.bodyX+W))+ae,f),[gt,ee]=Te(s.cy-b*k-ae,s.cy+b*k+ae,i);return We*ee<Zt.most*f*i?{x:De,y:gt,w:We,h:ee}:null},en=(n,s)=>!n||!!s&&n.x<=s.x&&n.y<=s.y&&n.x+n.w>=s.x+s.w&&n.y+n.h>=s.y+s.h,cn={pad:3,most:.85},ao=(n,s,h,f,i,g)=>{if(i||g||n.blob||n.droplet&&n.droplet.r>0||n.droplets?.length)return null;let u=n.unit,v=Math.max(n.hx/u,.5),b=Math.max(n.hy/u,.5),W=v,k=b,ae=b;if(n.shadow*n.strength>0){let re=n.shadowSoftness,be=n.shadowOffset;if(!(re>0)||!Number.isFinite(be))return null;W=v+1.5*re,k=b+Math.max(0,re-be,1.5*re-1.6*be),ae=b+Math.max(0,re+be,1.5*re+1.6*be)}let K=u*s,X=(n.cx+n.bodyX)/u,Te=n.cy/u,De=Math.max(0,Math.floor((X-W)*K)-cn.pad),We=Math.min(h,Math.ceil((X+W)*K)+cn.pad),gt=Math.max(0,Math.floor((Te-k)*K)-cn.pad),ee=Math.min(f,Math.ceil((Te+ae)*K)+cn.pad);return We>De&&ee>gt&&(We-De)*(ee-gt)<cn.most*h*f?{x:De,y:gt,w:We-De,h:ee-gt}:null},un=(n,s,h,f)=>{let i=f!==void 0?f:n.lens(s),g=Xe.get(n);if(g||Xe.set(n,g={sent:[],box:""}),!i||i.width<2||i.height<2){n.ctx.clearRect(0,0,n.canvas.width,n.canvas.height),g.sent.length=0;return}let u=`${i.left}|${i.top}|${i.width}|${i.height}`;if(u!==g.box){g.box=u;let j=n.canvas.style;j.left=`${i.left}px`,j.top=`${i.top}px`,j.width=`${i.width}px`,j.height=`${i.height}px`}let v=Math.min(window.devicePixelRatio||1,2),b=Math.max(2,Math.round(i.width*v)),W=Math.max(2,Math.round(i.height*v));(n.canvas.width!==b||n.canvas.height!==W)&&(n.canvas.width=b,n.canvas.height=W,g.sent.length=0);let k=i.unit,ae=i.refraction,K=!0,X,Te,De=!!ae&&ae.paint.length>1,We=ie(i,v),gt=ae?.part?mn(n,i,v,b,W,We):null;if(ae){X=P.get(n),X||P.set(n,X={back:{tex:null,w:0,h:0},front:{tex:null,w:0,h:0},w:0,h:0,skip:0,at:0,held:null});let j=performance.now(),Pt=X.w===b&&X.h===W&&X.skip===We,Ft=en(X.held,gt);if(K=!h&&Pt&&Ft&&j-X.at<$,!K){let Ut=We?Math.max(2,Math.ceil(b/2**We)):b,sn=We?Math.max(2,Math.ceil(W/2**We)):W,Dt=E(Ut,sn,De?b:0,De?W:0);Dt.back.ctx.setTransform(1,0,0,1,0,0),Dt.back.ctx.clearRect(0,0,Ut,sn),We?Dt.back.ctx.setTransform(Ut/i.width,0,0,sn/i.height,0,0):Dt.back.ctx.setTransform(v,0,0,v,0,0),De&&Dt.front&&(Dt.front.ctx.setTransform(1,0,0,1,0,0),Dt.front.ctx.clearRect(0,0,b,W),Dt.front.ctx.setTransform(v,0,0,v,0,0)),K=ae.paint(Dt.back.ctx,(Dt.front??L).ctx)===!1&&Pt&&Ft,K||(Te=Dt,X.w=b,X.h=W,X.skip=We,X.at=j)}}Ze.length=Ce.length=Pe.length=0;let ee=ae?_((1-ae.frost)/.4):0,re=i.strength*Math.max(0,i.tune?.mirror??1)*ee,be=re>.001?i.reflection:void 0;if(s&&i.reflection&&!be){let j=oe.get(n);j&&(j.due=!0)}let Re;if(be){let j=oe.get(n);j||oe.set(n,j={pic:{tex:null,w:0,h:0},w:0,h:0,at:0,left:0,top:0,reach:0,due:!0,timer:0,busy:!1});let Pt=j,Ft=_(be.height*He.reach,He.reachMin,Math.max(He.reachMin,He.reachMax)),Ut=Math.max(2,Math.ceil((i.width+2*Ft)*ue)),sn=Math.max(2,Math.ceil((i.height+2*Ft)*ue)),Dt=performance.now();if((s||be.live&&h||j.w!==Ut||j.h!==sn||j.reach!==Ft)&&(j.due=!0),j.due&&j.w&&y&&!be.live&&Dt-j.at<a)j.busy=!0;else if(j.due&&j.w&&Dt-j.at<we)j.timer||(j.timer=window.setTimeout(()=>{Pt.timer=0,oe.get(n)===Pt&&(n.repaint=!0,ne())},we-(Dt-j.at)));else if(j.due){j.due=!1,(me.canvas.width!==Ut||me.canvas.height!==sn)&&(me.canvas.width=Ut,me.canvas.height=sn);let _n=me.ctx;_n.setTransform(1,0,0,1,0,0),_n.clearRect(0,0,Ut,sn),_n.setTransform(ue,0,0,ue,Ft*ue,Ft*ue),be.paint(_n,Ft),Re=j,j.w=Ut,j.h=sn,j.at=Dt,j.left=i.left,j.top=i.top,j.reach=Ft,Z.push(j),K=!1}N("uAroundBox",(j.left-i.left-j.reach)/k,(j.top-i.top-j.reach)/k,j.w/ue/k,j.h/ue/k),N("uAroundScale",ue*k),N("uReach",Ft/k)}else N("uAroundBox",0,0,1,1),N("uAroundScale",1),N("uReach",0);N("uTextured",ae?1:0),N("uRefract",ae?.refract??0),N("uMag",ae?.magnify??0),N("uDisp",ae?.dispersion??0),N("uBlurCenter",ae?.blurCenter??0),N("uBlurEdge",ae?.blurEdge??0),N("uBlurShift",Math.log2(Math.max(k*v/2.27,.001))),N("uFrost",ae?.frost??0),N("uBackSkip",We),N("uFrostBlur",Math.max(0,ae?.blur??0)/k),N("uFrostMix",_(ae?.blurMix??1));let bt=Math.max(0,ae?.radial??0);N("uRadial",bt*window.innerWidth/k,bt*window.innerHeight/k);let xe=ae?.bezel&&ae.bezel.depth>0?ae.bezel:void 0;N("uBezel",xe?xe.depth/k:0,xe?xe.bend/k:0,xe?_(xe.zoom??1,.25,8):1,xe?Math.max(0,xe.split??0):0),N("uBezelShine",xe?_(xe.shine??0):0),N("uCssPx",1/k),N("uSize",b,W),N("uUnit",k*v),N("uDevicePx",1/(k*v)),N("uCenter",i.cx/k,i.cy/k),N("uHalf",Math.max(i.hx/k,.5),Math.max(i.hy/k,.5));let st=Math.max(0,Math.min(i.radius,i.hx-.5,i.hy-.5)/k);N("uRadius",st);let Ct=ae?xe?xe.depth/k:i.band??0:0;N("uBand",Ct);let mt=j=>Math.min(Math.max(j,Ct),Math.max(0,(Math.min(i.hx,i.hy)-.5)/k));N("uFieldRadius",mt(st));let[St,Bt,zt,Wt]=i.corners?i.corners.map(j=>Math.max(0,Math.min(j,i.hx-.5,i.hy-.5)/k)):[st,st,st,st];N("uCorners",St,Bt,zt,Wt),N("uFieldCorners",mt(St),mt(Bt),mt(zt),mt(Wt)),N("uBodyX",i.bodyX/k),N("uDrop",(i.droplet?.x??0)/k,(i.droplet?.r??0)/k,(i.droplet?.k??0)/k);let at=i.droplets,tn=at?Math.min(Yo.length,at.length):0;N("uDropCount",tn);for(let j=0;j<tn;j++)N(Yo[j],at[j].x/k,at[j].y/k,at[j].r/k,at[j].k/k);let rt=i.blob;N("uBlob",(rt?.x??0)/k,(rt?.y??0)/k,(rt?.hx??0)/k,(rt?.hy??0)/k),N("uBlobShape",(rt?.r??0)/k,(rt?.k??0)/k),N("uBlobNeck",(rt?.neck?.x??0)/k,(rt?.neck?.w??0)/k),N("uBlobFade",rt?.fade?.amount??0,rt?.fade?.reach??.5);let Ht=rt?.material;N("uBlobMat",_(Ht?.frost??0),Math.max(0,Ht?.blur??0)/k,Math.max(.05,Ht?.bendCurve??1.6),.35*Math.max(.05,Ht?.bendDepth??1)),N("uBlobLine",Math.max(0,Ht?.borderWidth??0)/k,_(Ht?.borderAlpha??0),Ht?1:0,_(Ht?.borderShade??1));let yn=Ht?.color??i.color;N("uBlobLook",yn[0],yn[1],yn[2],Math.max(0,Ht?.saturation??i.tune?.saturation??1)),N("uBevel",Math.max(i.bevel,2));let Tt=i.tune??{};N("uRim",.55*i.strength*(Tt.rim??1)),N("uCaustic",.08*i.strength*(Tt.caustic??1)),N("uInner",.1*i.strength*(Tt.inner??1)),N("uTopRefl",.3*i.strength*(Tt.reflection??1)),N("uTopBase",.02*i.strength*(Tt.reflection??1)),N("uRimWidth",Math.max(.05,Tt.rimWidth??1)),N("uFresnel",.02*(Tt.fresnel??1));let Un=i.reflection?_(i.reflection.height*He.reach,He.reachMin,Math.max(He.reachMin,He.reachMax)):0,Ws=Math.max(.01,He.depth)*Math.max(1,Math.min(i.hx,i.hy,Un||1/0))/k;N("uMirror",_(He.line)*re,He.band*re,Ws,_(He.dim)),N("uSoft",Math.max(0,He.soft)*Un/k);let io=Math.max(He.near+He.mid+He.far,.001);N("uSeen",He.near/io,He.mid/io,He.far/io,Math.max(0,He.gain)),N("uBounce",Math.max(0,He.bounce),_(He.tint)*ee),N("uFall",Math.max(.05,He.fall)),N("uUnder",Math.max(0,He.under),Math.max(He.under+.001,He.underFull)),N("uBendCurve",Math.max(.05,Tt.bendCurve??1.6)),N("uEdgeBand",.35*Math.max(.05,Tt.bendDepth??1)),N("uSaturation",Math.max(0,Tt.saturation??1)),N("uFrostEdge",Math.max(.05,Tt.frostEdge??1)),N("uShadow",i.shadow*i.strength),N("uShadowSoft",i.shadowSoftness),N("uShadowOffset",i.shadowOffset),N("uShadowFlush",i.shadowFlush?1:0),N("uSurface",...i.surface),N("uColor",...i.color),N("uEdgeClear",i.edgeClear),N("uBorder",...i.border??i.color);let lo=i.outline&&i.outline.alpha>0?Math.max(0,i.outline.width):0;N("uBorderWidth",i.border?(Math.max(0,i.borderWidth??1)+lo)/k:0),N("uOutline",...i.outline?.color??i.color,lo?_(i.outline.alpha):0),N("uOutlineWidth",lo/k),N("uBorderAlpha",_(i.borderAlpha??1));let{aim:Do,mix:_s}=et(i);N("uLightDir",Math.cos(Do),Math.sin(Do)),N("uLightMix",_s);let nn=i.glow??Ke(n);N("uGlow",(nn?.x??0)/k,(nn?.y??0)/k,(nn?.r??0)/k,Math.max(0,nn?.amount??0)),N("uGlowHalo",nn?.halo?nn.halo.around==="blob"&&rt?2:1:0,_(nn?.halo?.amount??0)),N("uGlowBlob",_(nn?.blob??1));let lt=ot.get(n),pn=i.lightOf&&i.lightOf!==n?ot.get(i.lightOf):void 0;if(pn)lt={...pn,x:pn.x+pn.sx-pn.bodyX-i.screenX,y:pn.y+pn.sy-i.screenY};else if(Ge.on&&i.pointerLight!==!1){if(!lt){let Pt=O(n);lt={glow:{x:0,v:0},x:0,y:0,press:!1,key:!1,free:!!Pt&&getComputedStyle(Pt).pointerEvents==="none",sx:0,sy:0,hx:0,hy:0,bodyX:0,blob:null,onBlob:!1},ot.set(n,lt)}lt.sx=i.screenX+i.bodyX,lt.sy=i.screenY,lt.hx=i.hx,lt.hy=i.hy,lt.bodyX=i.bodyX,lt.blob=rt?{x:rt.x,y:rt.y,hx:rt.hx,hy:rt.hy}:null;let j=lt.press||Me.id!==-1&&Y(n,lt)&&J(n);j!==lt.press&&(ut=!0,j&&(lt.x=Me.x-i.screenX,lt.y=Me.y-i.screenY,lt.onBlob=fe(lt)&&(Math.abs(Me.x-lt.sx)>lt.hx||Math.abs(Me.y-lt.sy)>lt.hy))),lt.press=j}let Cn=lt?je(lt,i):null;Cn?N("uLight",Cn[0]/k,Cn[1]/k,Cn[2]/k,Cn[3]):N("uLight",0,0,1,0);let dn=n.button===!0&&Jt.on?dt.get(n):void 0,Wn=dn?Math.min(Ot,dn.length/Je):0;N("uNearCount",Wn),Wn&&N("uNearFade",Math.max(.01,Jt.lightFade));for(let j=0;j<Wn;j++){let Pt=Se[j];for(let Ft=0;Ft<Pt.length;Ft++){let Ut=j*Je+Ft*4;N(Pt[Ft],dn[Ut],dn[Ut+1],dn[Ut+2],dn[Ut+3])}N(Rt[j],dn[j*Je+Je-2],dn[j*Je+Je-1])}if(K&&g.sent.length===Ze.length&&Ze.every((j,Pt)=>j===g.sent[Pt]))return;g.sent=Ze.slice(),(e.width<b||e.height<W)&&(e.width=Math.max(e.width,b),e.height=Math.max(e.height,W)),t.viewport(0,0,b,W),t.activeTexture(t.TEXTURE0),X&&Te?X.held=x(X.back,Te.back.canvas,!0,gt):t.bindTexture(t.TEXTURE_2D,X?.back.tex??C.back),t.activeTexture(t.TEXTURE1),X&&Te?.front&&De?x(X.front,Te.front.canvas,!1):t.bindTexture(t.TEXTURE_2D,De&&X?.front.tex||C.front),t.activeTexture(t.TEXTURE2),Re?x(Re.pic,me.canvas,!0):t.bindTexture(t.TEXTURE_2D,be&&oe.get(n)?.pic.tex||C.back),At();let Go=ae&&!rt?.material?Math.max(0,ae.blur??0)*Math.min(1,Math.max(.05,Tt.frostEdge??1))*v:0,on=Go>=te.sigma&&4*i.hx*i.hy*v*v>=te.area?Math.min(te.most,Math.floor(Go/te.texel)):0,Oo=on>=2?Math.ceil(b/on)+1:0,Ho=on>=2?Math.ceil(W/on)+1:0;if(on>=2&&le(Oo,Ho)){let j=1/(on*G.w),Pt=1/(on*G.h);t.activeTexture(t.TEXTURE3),t.bindTexture(t.TEXTURE_2D,C.front),t.bindFramebuffer(t.FRAMEBUFFER,G.fbo),t.invalidateFramebuffer(t.FRAMEBUFFER,[t.COLOR_ATTACHMENT0]),t.viewport(0,0,Oo,Ho),t.uniform4f(se,1,on,j,Pt),t.drawArrays(t.TRIANGLES,0,3),t.bindFramebuffer(t.FRAMEBUFFER,null),t.viewport(0,0,b,W),t.bindTexture(t.TEXTURE_2D,G.tex),t.uniform4f(se,2,on,j,Pt),de=2}else de&&(t.uniform4f(se,0,1,0,0),de=0);let Nt=ao(i,v,b,W,Wn,!!nn?.halo);Nt&&(t.enable(t.SCISSOR_TEST),t.scissor(Nt.x,W-Nt.y-Nt.h,Nt.w,Nt.h)),t.drawArrays(t.TRIANGLES,0,3),n.ctx.clearRect(0,0,b,W),Nt?(t.disable(t.SCISSOR_TEST),n.ctx.drawImage(e,Nt.x,e.height-W+Nt.y,Nt.w,Nt.h,Nt.x,Nt.y,Nt.w,Nt.h)):n.ctx.drawImage(e,0,e.height-W,b,W,0,0,b,W),n.drawn?.()},vn=new Set,ro=n=>{let s=!1;for(let h of[...vn])h(n)?s=!0:vn.delete(h);return s},w=!1,R=0,A=n=>{let s=R?Math.min((n-R)/1e3,.03333333333333333):.016666666666666666;R=n,w=ro(s),w?requestAnimationFrame(A):R=0},D=()=>{w||!vn.size||(w=!0,requestAnimationFrame(A))},q=0,he=0,V=n=>{if(q=0,pt)return;let s=he?Math.min((n-he)/1e3,1/30):1/60;he=n;let h=Gt.matches,f=Fe.active&&!h?1:0,i=Fe.mix;Fe.mix+=(f-Fe.mix)*Math.min(1,s*6),Math.abs(Fe.mix-f)<.002&&(Fe.mix=f);let g=Fe.moved||Fe.mix!==i;Fe.moved=!1;let u=Fe.mix!==f;y=F||u,ro(s)&&(u=y=!0);let v=Jt.on;if(!v&&dt.size){for(let k of dt.keys())k.near=void 0,k.dirty=!0;dt.clear()}let b=[],W=$t;$t=!1;for(let k of it){let ae=k.step(s,h),K=qe(k,s,h),X=ae||K,Te=ve(k,s,h),De=Oe(k,s,h),We=Te||De;(X||We)&&(u=y=!0);let gt=v&&k.button===!0;if(gt&&k.visible!==Xt.has(k)&&(W=!0),!k.visible)continue;let ee=k.repaint===!0;if(X||We||k.dirty||ee||g){let re=k.dirty;k.dirty=!1,k.repaint=!1,gt?b.push({v:k,refresh:re,repaint:X||re||ee}):un(k,re,X||re||ee)}}if(v&&(b.length||W)){let k=new Map;for(let X of b)k.set(X.v,X.v.lens(X.refresh));let{changed:ae,regrouped:K}=kn(k);for(let X of b)un(X.v,X.refresh,X.repaint||K.has(X.v),k.get(X.v));for(let X of ae)X.visible&&!b.some(Te=>Te.v===X)&&un(X,!1,K.has(X),k.get(X))}if(ut&&(u=!0),ut=!1,u)for(let k of Z)k.busy=!0;if(Z.length=0,F=u,u)ne();else{q||(he=0);let k=!1;for(let[ae,K]of oe)K.busy&&(K.busy=!1,K.due=!0,K.at=0,ae.repaint=!0,k=!0);k&&ne()}},ne=()=>{!q&&!pt&&(q=requestAnimationFrame(V))},tt=()=>{for(let n of it)n.dirty=!0;ne()};window.addEventListener("pointermove",n=>{n.pointerType==="mouse"&&(Fe.x=n.clientX,Fe.y=n.clientY,Fe.active=!0,Fe.moved=!0,ne())},{passive:!0}),document.documentElement.addEventListener("pointerleave",()=>{Fe.active=!1,Fe.moved=!0,ne()}),window.addEventListener("pointerdown",n=>{if(!Qe.on||n.button!==0||Gt.matches||!(n.target instanceof Node)||an.has(n))return;let s=null,h=null;for(let g of it){let u=O(g);if(!(g.pull!==!0||!u||!u.contains(n.target)||u.matches(':disabled, [data-disabled], [aria-disabled="true"]'))){if(Ie.get(g)?.by)return;(!h||h.contains(u))&&(s=g,h=u)}}if(!s||!h)return;let f=Et(s);if(!f.moved){let g=getComputedStyle(h).translate;f.own=!g||g==="none"?null:g.split(" ")}let i=ht(h,f);f.by={id:n.pointerId,x:n.clientX,y:n.clientY,nowX:n.clientX,nowY:n.clientY,cx:i.x,cy:i.y,lastX:i.x,lastY:i.y,size:Math.max(h.offsetWidth,h.offsetHeight)},f.driftX=f.driftY=0,s.held=!0,ne()},{passive:!0,capture:!0}),window.addEventListener("pointermove",n=>{for(let s of Ie.values())s.by?.id===n.pointerId&&(s.by.nowX=n.clientX,s.by.nowY=n.clientY,ne())},{passive:!0,capture:!0});let Ee=n=>{for(let[s,h]of Ie)h.by?.id===n.pointerId&&(Ue(s,h),ne())};window.addEventListener("pointerup",Ee,{passive:!0,capture:!0}),window.addEventListener("pointercancel",Ee,{passive:!0,capture:!0});let ke=()=>{Fe.moved=!0,ne()};window.addEventListener("pointermove",n=>{!Ge.on||n.pointerId!==Me.id||(Me.x=n.clientX,Me.y=n.clientY,Me.over=n.target,ke())},{passive:!0,capture:!0}),window.addEventListener("pointerdown",n=>{!Ge.on||n.button!==0||an.has(n)||(Me.x=n.clientX,Me.y=n.clientY,Me.over=n.target,Me.id=n.pointerId,ke())},{passive:!0,capture:!0});let ge=n=>{if(n.pointerId===Me.id){Me.id=-1;for(let s of ot.values())s.press=!1;ke()}};window.addEventListener("pointerup",ge,{passive:!0,capture:!0}),window.addEventListener("pointercancel",ge,{passive:!0,capture:!0}),window.addEventListener("pointerdown",n=>{if(n.button!==0||an.has(n)||!(n.target instanceof Node))return;let s=n.target instanceof Element?n.target.closest(Be):null,h=s&&!s.matches('[data-disabled], [aria-disabled="true"]')?s:null,f=null,i=null;for(let u of it){let v=O(u);!v||v.matches(':disabled, [data-disabled], [aria-disabled="true"]')||(u.button===!0?!(u.pressArea??v).contains(n.target):!h||u.choices===!1||!u.visible||!v.contains(h))||(!i||i.contains(v))&&(f=u,i=v)}let g=f&&ce(f,n.clientX,n.clientY,f.button===!0?void 0:h??void 0);g&&(g.by=n.pointerId)},{passive:!0,capture:!0});let Ve=n=>{for(let s of ye.values())s.by===n.pointerId&&(s.by=-1,ne())};window.addEventListener("pointerup",Ve,{passive:!0,capture:!0}),window.addEventListener("pointercancel",Ve,{passive:!0,capture:!0});let ft=n=>{if(n.key!==" "&&n.key!=="Enter")return;let s=n.type==="keydown";if(s&&n.repeat)return;if(!s){for(let v of ye.values())v.key=!1;return ne()}let h=document.activeElement;if(!h)return;let f=h.closest(Be),i=f&&!f.matches('[data-disabled], [aria-disabled="true"]')?f:null,g=null,u=null;for(let v of it){let b=O(v);if(!(!b||b.matches(':disabled, [data-disabled], [aria-disabled="true"]')))if(v.button===!0){if(!h.contains(v.canvas))continue;let W=ce(v);W&&(W.key=!0)}else i&&v.choices!==!1&&v.visible&&b.contains(i)&&(!u||u.contains(b))&&(g=v,u=b)}if(g&&i){let v=i.getBoundingClientRect(),b=ce(g,v.left+v.width/2,v.top+v.height/2,i);b&&(b.key=!0)}ne()};window.addEventListener("keydown",ft,!0),window.addEventListener("keyup",ft,!0),window.addEventListener("focusout",()=>{for(let n of ye.values())n.key=!1;ne()},!0);let kt=n=>{if(n.key!==" "&&n.key!=="Enter")return;let s=n.type==="keydown";if(s&&(!Ge.on||n.repeat))return;let h=document.activeElement;for(let[f,i]of ot){let g=s&&!i.free&&!!h&&h.contains(f.canvas);g&&!i.key&&!i.press&&(i.x=i.bodyX,i.y=0),i.key=g}ne()};return window.addEventListener("keydown",kt,!0),window.addEventListener("keyup",kt,!0),window.addEventListener("focusout",()=>{for(let n of ot.values())n.key=!1;ne()},!0),new MutationObserver(tt).observe(document.documentElement,{attributes:!0,attributeFilter:["class","data-theme","style"]}),new MutationObserver(tt).observe(document.body,{attributes:!0,attributeFilter:["data-theme"],subtree:!0}),window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change",tt),window.addEventListener("resize",tt,{passive:!0}),e.addEventListener("webglcontextlost",()=>{pt=!0;for(let n of it)n.lost(),n.ctx.clearRect(0,0,n.canvas.width,n.canvas.height);for(let[n,s]of Ie){let h=O(n);n.held=!1,h&&s.moved&&(h.style.translate=""),h&&s.scaled&&(h.style.scale="")}Ie.clear(),D(),qn=void 0}),{add:n=>{it.add(n),$t=!0,ne()},remove:n=>{it.delete(n),ot.delete(n),ye.delete(n),n.button===!0&&($t=!0,ne()),dt.delete(n),Xt.delete(n),n.near=void 0;let s=Ie.get(n);if(s){Ie.delete(n),n.held=!1;let i=O(n);i&&s.moved&&(i.style.translate=""),i&&s.scaled&&(i.style.scale="")}let h=oe.get(n);h&&(oe.delete(n),clearTimeout(h.timer),t.deleteTexture(h.pic.tex));let f=P.get(n);f&&(P.delete(n),t.deleteTexture(f.back.tex),t.deleteTexture(f.front.tex))},wake:ne,light:(n,s)=>{n.button===!0||s?.press?ce(n,void 0,void 0,void 0,s?.on,s?.press===!0&&n.button!==!0,s?.brief):ce(n,void 0,void 0,s?.on??O(n)??void 0,void 0,!1,s?.brief)},lit:n=>(ye.get(n)?.glow.x??0)>.004||(ot.get(n)?.glow.x??0)>.004,drive:n=>(vn.add(n),pt?D():ne(),()=>{vn.delete(n)}),resolveColor:Lt}}var qn;function bn(){return typeof window>"u"?null:(qn===void 0&&(qn=ra()),qn)}var go=80,jn=go*1.35/120,ia=.12,la=.35,ca=100,ua=80;function Qo(e,t,o){let m=getComputedStyle(e).borderTopLeftRadius;return m.endsWith("%")?Math.min(t,o)*parseFloat(m)/100:parseFloat(m)||0}var Zo=new WeakMap;function es(e,t,o,m,d,l,p,T){let B=Zo.get(t);B||Zo.set(t,B=new Map);let c=B.get(o);if(!c){let r=t.cloneNode(!0);r.removeAttribute("class"),r.setAttribute("xmlns","http://www.w3.org/2000/svg"),r.setAttribute("width",String(l)),r.setAttribute("height",String(p)),r.style.color=o,c=new Image,c.onload=T,c.src=`data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(r))}`,B.set(o,c)}c.complete&&c.naturalWidth&&e.drawImage(c,m,d,l,p)}var ts=e=>!!e&&e!=="transparent"&&!/rgba\(.*,\s*0\)$/.test(e)&&!/\/\s*0\)$/.test(e);function da(e,t,o,m,d,l){let p=o.getBoundingClientRect(),T;try{T=Intl.getCanonicalLocales(document.documentElement.lang)[0]}catch{}let B=c=>{if(c instanceof HTMLCanvasElement||c.hasAttribute("data-glass-highlight"))return;let r=getComputedStyle(c);if(r.display==="none"||r.visibility==="hidden")return;let x=c.getBoundingClientRect(),S=x.left-p.left,L=x.top-p.top;if(c instanceof SVGSVGElement){if(x.width<1||x.height<1)return;es(e,c,d(r.color),S,L,x.width,x.height,l),es(t,c,m,S,L,x.width,x.height,l);return}if(r.display!=="contents"&&x.width>1&&x.height>1){let M=Math.min(parseFloat(r.borderTopLeftRadius)||0,x.width/2,x.height/2);ts(r.backgroundColor)&&(e.beginPath(),e.roundRect(S,L,x.width,x.height,M),e.fillStyle=r.backgroundColor,e.fill());let I=parseFloat(r.borderTopWidth)||0;I>0&&r.borderTopStyle!=="none"&&ts(r.borderTopColor)&&(e.beginPath(),e.roundRect(S+I/2,L+I/2,x.width-I,x.height-I,Math.max(0,M-I/2)),e.lineWidth=I,e.strokeStyle=r.borderTopColor,e.stroke())}for(let M of c.childNodes)if(M instanceof Element)B(M);else if(M.nodeType===Node.TEXT_NODE&&M.textContent?.trim()){let I=document.createRange();I.selectNodeContents(M);let z=I.getBoundingClientRect();if(z.width<1)continue;let H=M.textContent.trim(),E=r.textTransform==="uppercase"?H.toLocaleUpperCase(T):r.textTransform==="lowercase"?H.toLocaleLowerCase(T):H;for(let[U,ie]of[[e,d(r.color)],[t,m]]){U.font=`${r.fontStyle} ${r.fontWeight} ${r.fontSize} ${r.fontFamily}`,U.letterSpacing=r.letterSpacing==="normal"?"0px":r.letterSpacing,U.textAlign="left",U.textBaseline="alphabetic";let P=U.measureText(E);U.fillStyle=ie,U.fillText(E,z.left-p.left,z.top-p.top+(z.height-P.fontBoundingBoxAscent-P.fontBoundingBoxDescent)/2+P.fontBoundingBoxAscent)}}};B(o)}function ha(e,t={}){let o=window.matchMedia("(prefers-reduced-motion: reduce)"),m=()=>o.matches||(t.isReducedMotion?t.isReducedMotion():!1),d=document.createElement("canvas");d.setAttribute("aria-hidden","true"),d.className="glass-lens-canvas",d.style.cssText="position:absolute;z-index:30;max-width:none;pointer-events:none;width:0;height:0;",e.prepend(d);let l=d.getContext("2d"),p=l?bn():null,T=O=>{e.style.setProperty("--lens-x",`${O.toFixed(1)}px`)},B=()=>[...e.querySelectorAll('[role="radio"], [role="tab"]')].map(O=>{let fe=e.getBoundingClientRect(),Y=O.getBoundingClientRect();return{el:O,x:Y.left-fe.left+Y.width/2,y:Y.top-fe.top+Y.height/2,w:Y.width,h:Y.height}}),c=(O,fe)=>{let Y=null,J=1/0;for(let ve of B()){let Be=Math.abs(ve.x-O)+Math.abs(ve.y-fe)*4;Be<J&&(J=Be,Y=ve)}return Y};if(!l||!p){d.remove();let O=-1,fe=0,Y=!1,J=null,ve=()=>{let Oe=e.querySelector("[data-glass-highlight]")?.parentElement;if(!Oe)return;let Ke=e.getBoundingClientRect(),Ie=Oe.getBoundingClientRect();Ie.width>=2&&T(Ie.left-Ke.left)},Be=ce=>{if(ce.pointerId!==O)return;let Oe=e.getBoundingClientRect(),Ke=ce.clientX-Oe.left;if(!Y&&Math.abs(Ke-fe)<4)return;Y=!0;let Ie=B(),Et=c(Ke,Oe.height/2);if(Et&&Ie.length){let ht=Ie.map(qe=>qe.x),Ue=_(Ke,Math.min(...ht),Math.max(...ht));T(Ue-Et.w/2),Et.el!==J&&(J=Et.el,t.onHoverChange?.(Et.el))}},ye=ce=>{if(ce.pointerId===O){if(O=-1,removeEventListener("pointermove",Be),removeEventListener("pointerup",ye),removeEventListener("pointercancel",ye),Y&&ce.type==="pointerup"){let Oe=e.getBoundingClientRect(),Ke=c(ce.clientX-Oe.left,Oe.height/2);Ke&&!Ke.el.querySelector("[data-glass-highlight]")&&Ke.el.click()}J=null,ve()}},Le=ce=>{ce.button!==0||O!==-1||!(ce.target instanceof Element&&ce.target.closest('[role="radio"], [role="tab"]'))||(O=ce.pointerId,Y=!1,fe=ce.clientX-e.getBoundingClientRect().left,addEventListener("pointermove",Be),addEventListener("pointerup",ye),addEventListener("pointercancel",ye))};return e.addEventListener("pointerdown",Le),ve(),{sync:ve,refreshTheme:ve,destroy:()=>{e.removeEventListener("pointerdown",Le),removeEventListener("pointermove",Be),removeEventListener("pointerup",ye),removeEventListener("pointercancel",ye)},hasWebGL:!1}}let r=null,x=!1,S=!1,L=-1,M=!1,I=null,z=null,H=!1,E=!1,U=0,ie=0,P=null,me=[0,0,0],Z=[1,1,1],oe="white",ue=[1,1,1],we=null,a=O=>{let[fe,Y,J]=O.map(ve=>ve<=.04045?ve/12.92:((ve+.055)/1.055)**2.4);return .2126*fe+.7152*Y+.0722*J},y=O=>{let fe=p.resolveColor(O),Y=a([0,1,2].map(ve=>Q(ue[ve],fe[ve],fe[3]))),J=a(ue);return(Math.max(Y,J)+.05)/(Math.min(Y,J)+.05)},F=O=>y(oe)>=y(O)?oe:O,C={x:0,v:0},$={x:0,v:0},te={x:0,v:0},se={x:0,v:0},de={x:0,v:0},G={x:0,v:0},le={x:1,v:0},nt=O=>{C.x=O.x,$.x=O.y,te.x=O.w,se.x=O.h,de.x=O.r??Math.min(O.w,O.h)/2,C.v=$.v=te.v=se.v=de.v=0,T(O.x-O.w/2)},wt=()=>{x=!1,G.x=G.v=0,H=E=!1,le.x=1,le.v=0,P?.cancel(),P=null,r&&nt(r),delete e.dataset.glassMoving,delete e.dataset.glassTraveling,Pe.dirty=!0,setTimeout(()=>{let O=e.querySelector("[data-glass-highlight]")?.parentElement;!x&&O&&(oe=getComputedStyle(O).color)},400)},Ze=!1,Ce=()=>{x||!r||(nt(r),x=!0)},Pe={canvas:d,ctx:l,dirty:!1,visible:!1,step:(O,fe)=>{if(!x||!r)return!1;if(fe||m())return wt(),!1;let Y=r;if(I!==null){let Ue=B(),qe=c(I,z??$.x);if(qe&&Ue.length){let et=Ue.map(je=>je.x);Y={x:_(I,Math.min(...et),Math.max(...et)),y:qe.y,w:qe.w,h:qe.h,r:r.r},qe.el!==we&&(we=qe.el,t.onHoverChange?.(qe.el))}}else H&&(Y={x:C.x,y:$.x,w:te.x,h:se.x,r:r.r});let J=I!==null?It.drag:It.slide,ve=Ae(C,Y.x,J,O),Be=Ae($,Y.y,J,O),ye=Ae(te,Y.w,J,O),Le=Ae(se,Y.h,J,O),ce=Y.r!==null&&Ae(de,Y.r,J,O);T(C.x-te.x/2);let Oe=I===null&&Math.hypot(C.x-Y.x,$.x-Y.y)>r.w*.06;Ze&&!Oe&&!S&&!H&&!E&&p.light(Pe,{brief:!0}),Ze=Oe;let Ke=S||Oe||H;!Ke||E?delete e.dataset.glassTraveling:"glassMoving"in e.dataset&&(e.dataset.glassTraveling="");let Ie=Ae(G,Ke?1:0,It.press,O),Et=Ae(le,E?0:1,It.press,O);if(E&&le.x<.02)return wt(),!1;let ht=ve||Be||ye||Le||Ie||ce||Et;return!ht&&!S&&!H&&!p.lit(Pe)&&wt(),ht},lens:()=>{if(!x||!r)return null;let O=_(le.x,0,1.15);if(O<.02)return null;let fe=_(G.x,-.12,1.15),Y=_(G.x),J=1-Y,ve=16,Be=Math.max(r.h,se.x),ye=Math.round(Be*.3+6),Le=Math.round(Be*1.1+8),ce=e.getBoundingClientRect(),Oe=se.x/go*O,Ke=1+la*fe,Ie=te.x/2*(1+ia*fe)*O,Et=se.x/2*Ke*O,ht=Q(go*.42,62*jn,Y),Ue=r.r===null,qe=Ue?999:Math.min(de.x*Ke*O,Ie,Et);return{left:-ve,top:-ye,width:e.offsetWidth+2*ve,height:e.offsetHeight+ye+Le,unit:Oe,cx:ve+C.x,cy:ye+$.x,hx:Ie,hy:Et,radius:qe,bodyX:0,bevel:Ue?ht:Math.min(ht,qe/Oe*1.2),band:Ue?void 0:ht*.35,shadow:.12*Q(.55,1,Y),shadowSoftness:34*jn*Q(.6,1,Y),shadowOffset:22*jn*Q(.5,1,Y),strength:Y,color:me,surface:Z,edgeClear:0,refraction:{paint:(et,je)=>{et.translate(ve,ye),je.translate(ve,ye),da(et,je,e,oe,F,()=>{Pe.dirty=!0,p.wake()})},refract:Q(6,37,Y)*jn*Q(.06,1,Y),magnify:.12*Y,dispersion:.12*Y,blurCenter:Q(.35,4,J),blurEdge:Q(2.2,4,J),frost:J},cursorLight:!0,pointerLight:!0,reflection:{height:Be,paint:(et,je)=>{Sn(et,document.body,{left:ce.left-ve,top:ce.top-ye,width:e.offsetWidth+2*ve,height:e.offsetHeight+ye+Le},je,{skip:Ot=>Ot===d||Ot.hasAttribute("data-glass-skip"),onStale:()=>{Pe.dirty=!0,p.wake()}})}},screenX:ce.left+C.x,screenY:ce.top+$.x}},drawn:()=>{!x||"glassMoving"in e.dataset||(e.dataset.glassMoving="",e.dataset.glassTraveling="")},lost:()=>{clearTimeout(U),clearTimeout(ie),S=!1,L=-1,I=z=null,wt()}},N=()=>{let O=e.querySelector("[data-glass-highlight]"),fe=O?.parentElement;if(!O||!fe)return null;let Y=e.getBoundingClientRect(),J=fe.getBoundingClientRect();if(J.width<2||J.height<2)return null;let ve=p.resolveColor(getComputedStyle(O).backgroundColor);me=[ve[0],ve[1],ve[2]];let Be=p.resolveColor(Tn(e.parentElement));Z=[Be[0],Be[1],Be[2]];let ye=p.resolveColor(getComputedStyle(e).backgroundColor);ue=[Q(Be[0],ye[0],ye[3]),Q(Be[1],ye[1],ye[3]),Q(Be[2],ye[2],ye[3])];let Le=getComputedStyle(fe);x||(oe=Le.color);let ce=Qo(O,J.width,J.height);(Le.overflowX!=="visible"||Le.overflowY!=="visible")&&(ce=Math.max(ce,Qo(fe,J.width,J.height)));let Oe=J.width,Ke=J.height;return{x:J.left-Y.left+Oe/2,y:J.top-Y.top+Ke/2,w:Oe,h:Ke,r:ce>=Math.min(Oe,Ke)/2-.5?null:ce}},vt=(O=!0)=>{let fe=oe,Y=r,J=N();if(!!J&&!!Y&&Math.abs(J.x-Y.x)<.5&&Math.abs(J.y-Y.y)<.5&&Math.abs(J.w-Y.w)<.5&&Math.abs(J.h-Y.h)<.5&&J.r===Y.r){J&&!x&&T(J.x-J.w/2);return}if(H&&(H=E=!1,clearTimeout(ie),P?.cancel(),P=null),!O||M||!J||!Y||!Pe.visible||m()){r=J,x&&!S?wt():J&&T(J.x-J.w/2);return}oe=fe,Ce(),r=J,Pe.dirty=!0,p.wake()},At=()=>{let O=N();O&&(r=O),Pe.dirty=!0,x&&p.wake()};vt(!1);let Xe=0,it=0,Gt=!1,pt=O=>O.clientX-e.getBoundingClientRect().left,$e=()=>{if(U=0,!S||x||!r||!Pe.visible)return;let O=I??Xe,fe=c(O,it);if(!fe)return;let Y=B().map(ve=>ve.x);nt({x:_(O,Math.min(...Y),Math.max(...Y)),y:fe.y,w:fe.w,h:fe.h,r:r.r}),le.x=le.v=0,G.x=1,G.v=0,H=x=!0,I=O,z=it;let J=e.querySelector("[data-glass-highlight]");P=J?.animate([{opacity:getComputedStyle(J).opacity},{opacity:0}],{duration:140,easing:"ease-out",fill:"both"})??null,p.wake()},Ne=()=>{ie=0,!(!H||S)&&(E=!0,P?.reverse(),p.wake())},Mt=O=>{if(O.pointerId!==L)return;let fe=pt(O);!Gt&&Math.abs(fe-Xe)<4||(Gt=!0,I=fe,U&&(clearTimeout(U),$e()),p.wake())},ze=O=>{if(O.pointerId===L){if(L=-1,we=null,removeEventListener("pointermove",Mt),removeEventListener("pointerup",ze),removeEventListener("pointercancel",ze),clearTimeout(U),U=0,S=!1,Gt&&I!==null&&O.type==="pointerup"){let fe=c(I,z??$.x);fe&&!fe.el.querySelector("[data-glass-highlight]")?(fe.el.dispatchEvent(new MouseEvent("mousedown",{bubbles:!0,cancelable:!0,button:0})),fe.el.click()):H=!1}H&&(O.type==="pointercancel"?Ne():ie=window.setTimeout(Ne,ua)),I=z=null,p.wake()}},Lt=O=>{if(M=!1,O.button!==0||L!==-1||m()||!r||!Pe.visible)return;let fe=O.target instanceof Element?O.target.closest('[role="radio"], [role="tab"]'):null;if(!fe)return;clearTimeout(U),clearTimeout(ie),E&&wt(),S=!0,L=O.pointerId,Gt=!1,we=fe,Xe=pt(O),it=O.clientY-e.getBoundingClientRect().top,!x&&!fe.querySelector("[data-glass-highlight]")&&!fe.matches(':disabled, [aria-disabled="true"], [data-disabled]')?U=window.setTimeout($e,ca):Ce(),addEventListener("pointermove",Mt),addEventListener("pointerup",ze),addEventListener("pointercancel",ze),p.wake()},Fe=()=>{M=!0};e.addEventListener("pointerdown",Lt),e.addEventListener("keydown",Fe,{capture:!0});let Me=e.style.touchAction;e.style.touchAction="pan-y";let ot=new IntersectionObserver(([O])=>{Pe.visible=O.isIntersecting,Pe.visible&&!r&&vt(!1)});ot.observe(e);let ut=new ResizeObserver(()=>{x||vt(!1)});return ut.observe(e),p.add(Pe),{sync:vt,refreshTheme:At,hasWebGL:!0,destroy:()=>{p.remove(Pe),l.clearRect(0,0,d.width,d.height),d.remove(),ot.disconnect(),ut.disconnect(),e.removeEventListener("pointerdown",Lt),e.removeEventListener("keydown",Fe,{capture:!0}),removeEventListener("pointermove",Mt),removeEventListener("pointerup",ze),removeEventListener("pointercancel",ze),clearTimeout(U),clearTimeout(ie),P?.cancel(),e.style.touchAction=Me,delete e.dataset.glassMoving,delete e.dataset.glassTraveling}}}window.LiquidGlassLens={mount:ha};var bo=1.08,fa=1.04,ma=.08,pa=6,fn=new Map,Jn=new Set,Ln=null;function ga(e){return Jn.add(e),Ln||(Ln=new MutationObserver(()=>{Jn.forEach(t=>t())}),Ln.observe(document.body,{attributes:!0,attributeFilter:["class"]})),()=>{Jn.delete(e),Jn.size===0&&Ln&&(Ln.disconnect(),Ln=null)}}function ns(){let e=window;return window.matchMedia("(prefers-reduced-motion: reduce)").matches||typeof e.sfReduceMotion=="function"&&e.sfReduceMotion()||document.body.classList.contains("power-save-mode")}function xo(e,t={}){if(fn.has(e))return fn.get(e);let o=bn();if(!o)return()=>{};let d=(t.material??"clear")==="clear",l=t.pane===!0,p=l?!1:t.swell??!0,T=l?!1:t.pull??!0,B=t.tint??(l?.6:d?.14:0),c=t.darkTint??(l?.6:.1),r=t.blur??(l?10.25:0);e.setAttribute("data-glass-host","");let x=document.createElement("canvas");x.setAttribute("aria-hidden","true"),x.className="lg-host-canvas",x.style.cssText="position:absolute;z-index:-1;max-width:none;pointer-events:none;width:0;height:0;",e.prepend(x);let S=x.getContext("2d");if(!S)return x.remove(),()=>{};let L=0,M=0,I=null,z=[[1,1,1],[1,1,1]],H=null,E=1,U=[.1,.1,.12],ie=!1,P=1,me=!1,Z=!1,oe=!1,ue={x:0,v:0},we={x:1,v:0},a={x:0,v:0},y={x:0,v:0},F=!1,C=!1,$="",te="",se=()=>{let $e=Math.max(L,M);return $e>0?1+pa/$e:bo},de=document.createElement("canvas"),G=null,le="",nt=0,wt=!0,Ze="",Ce={canvas:x,ctx:S,host:T||p?e:void 0,dirty:!0,visible:!1,pull:T&&!ns(),choices:l,step:($e,Ne)=>{if(Ne||ns())return ue.x=C?1:0,ue.v=0,we.x=1,we.v=0,a.x=a.v=0,y.x=y.v=0,Ce.grow=1,P=1,!1;let Mt=se(),ze=p?C?Math.min(bo,Mt):F?Math.min(fa,Mt):1:1,Lt=Ae(ue,C?1:0,It.press,$e),Fe=Ae(we,ze,It.press,$e),Me=Ae(a,p&&F&&!C?1:0,It.hoverX,$e),ot=Ae(y,p&&F&&!C?1:0,It.hoverY,$e);Ce.grow=we.x;let ut=1-P>.004;return P=ut?P+(1-P)*Math.min(1,$e*14):1,Lt||Fe||Me||ot||ut},lens:$e=>{if($e){L=e.offsetWidth,M=e.offsetHeight;let Ue=getComputedStyle(e),qe=Ue.borderTopLeftRadius,et=qe.endsWith("%")?Math.min(L,M)*parseFloat(qe)/100:parseFloat(qe)||0;I=et>=Math.min(L,M)/2-.5?null:et;let je=o.resolveColor(Tn(e.parentElement));U=[je[0],je[1],je[2]];let Ot=document.body.classList.contains("light-mode");if(d){let Se=!Ot;if(l){let Rt=Se?[.06,.06,.08]:[1,1,1],Je=Se?"dark":"light";e.dataset.glassTone!==Je&&(e.dataset.glassTone=Je),ie=Se,z=[Rt,Rt],H=Se?[[1,1,1],[1,1,1]]:[[0,0,0],[0,0,0]],E=Se?.55:.08}else{let Rt=Ue.getPropertyValue("--glass-tint").trim(),Je=Rt?o.resolveColor(Rt):null,yt=Je?[Je[0],Je[1],Je[2]]:Se?[.92,.94,1]:[1,1,1],Yt=Se?"dark":"light";e.dataset.glassTone!==Yt&&(e.dataset.glassTone=Yt),ie=Se,z=[yt,yt],H=Se?[[1,1,1],[1,1,1]]:[[0,0,0],[0,0,0]],E=Se?.24:.09}P=1,me=!0,oe=!1}else{let Se="glassReady"in e.dataset,Rt=e.style.transition;e.style.transition="none",Se&&delete e.dataset.glassReady;let Je=getComputedStyle(e),yt=o.resolveColor(Je.backgroundColor),Yt=Je.borderTopStyle==="solid"&&parseFloat(Je.borderTopWidth)||0,dt=o.resolveColor(Je.borderTopColor),Xt=[yt[0],yt[1],yt[2]],$t=yt[3];if(Je.backgroundImage!=="none"&&$t<.1){let mn=Je.backgroundImage.match(/rgba?\([^)]+\)|#[0-9a-f]{3,8}/i);if(mn){let en=o.resolveColor(mn[0]);Xt=[en[0],en[1],en[2]],$t=Math.max(en[3],.92)}}Se&&(e.dataset.glassReady="",getComputedStyle(e).backgroundColor),e.style.transition=Rt;let Kt=rn(U,Xt,$t),Qt=Yt>0&&dt[3]>.02?rn(Kt,[dt[0],dt[1],dt[2]],dt[3]):null;oe=$t<.04&&!Qt;let kn=me?rn(z[0],z[1],P):Kt,Zt=me&&H?rn(H[0],H[1],P):Qt??Kt;z=[kn,Kt],H=Qt?[Zt,Qt]:null,P=1,me=!0}}if(L<2||M<2||oe)return Z&&(Z=!1,delete e.dataset.glassReady),null;let Ne=_(ue.x,-.12,1.15),Mt=Math.max(.5,we.x),ze=Q(1,Math.min(bo,se()),Ne)/Mt,Lt=M*ma/Mt,Fe=M/2*ze+Lt*y.x,Me=L/2*ze+Lt*a.x,ot=Ce.pulled?.sx??1,ut=Ce.pulled?.sy??1,O=ot===1&&ut===1?0:Math.max(L,M)<=Qe.smallUntil?Qe.smallStretchMax:Qe.stretchMax,fe=p?Math.ceil(mo(M)/4)+3:0,Y=Math.max(8,Math.ceil(Me*(1+O)-L/2+2),fe),J=Math.max(10,Math.ceil(Fe*(1+O)-M/2+2),fe),ve=l?J:Math.max(J,Math.round(M*.85+4)),Be=`${Y+L/2}px ${J+M/2}px`,ye=ot===1&&ut===1?"":`${(1/ot).toFixed(6)} ${(1/ut).toFixed(6)}`;(ye!==$||ye&&Be!==te)&&(x.style.transformOrigin=te=Be,x.style.scale=$=ye);let Le=e.getBoundingClientRect(),ce=_(ue.x),Oe=M/Kn,Ke=Q(Kn*.42,62,ce),Ie=I===null?999:I*(Fe/(M/2)),Et=d?ie?c:B:0,ht=Ue=>{let qe=Ue.canvas.width,et=Ue.canvas.height,je=`${Math.round(Le.left)},${Math.round(Le.top)},${L},${M},${qe},${et},${document.body.className}`,Ot=performance.now();if(wt||je!==le||Ot-nt>450){if(de.width=qe,de.height=et,G=de.getContext("2d"),G){G.setTransform(1,0,0,1,0,0),G.clearRect(0,0,qe,et);let Se=qe/(L+2*Y),Rt=et/(M+J+ve);G.scale(Se,Rt),Ze=Yn(U),G.fillStyle=Ze,G.fillRect(0,0,L+2*Y,M+J+ve);let Je=Le.left-Y,yt=Le.top-J,Yt=L+2*Y,dt=M+J+ve;Pn(G,document.body,{origin:{left:Je,top:yt},region:{left:Je,top:yt,right:Je+Yt,bottom:yt+dt},skip:Xt=>Xt===e||e.contains(Xt)||Xt.hasAttribute("data-glass-skip"),onStale:()=>{wt=!0,Ce.dirty=!0,o.wake()}})}le=je,nt=Ot,wt=!1}Ue.save(),Ue.setTransform(1,0,0,1,0,0),Ue.drawImage(de,0,0),Ue.restore()};return{left:-Y,top:-J,width:L+2*Y,height:M+J+ve,unit:Oe,cx:Y+L/2,cy:J+M/2,hx:Me*ot,hy:Fe*ut,radius:Ie,bodyX:0,bevel:Ke,shadow:l?0:.12*Q(.55,1,ce),shadowSoftness:34*Q(.6,1,ce),shadowOffset:22*Q(.5,1,ce),strength:l?1e-4:1,tune:d&&ie&&!l?{rim:1.35,fresnel:1.35,reflection:1.25,inner:1.15}:void 0,color:rn(z[0],z[1],P),border:H?rn(H[0],H[1],P):void 0,borderAlpha:d?E:void 0,borderWidth:l?.3:void 0,surface:U,edgeClear:d?0:.25,refraction:d?{paint:Ue=>ht(Ue),refract:l?1:22,magnify:l?0:.04,dispersion:l?0:.12,blurCenter:r,blurEdge:l?r*1.15:r+1.4,frost:Et,frostMix:l?.89:1,saturation:l?1.5:1.25,bendMode:l?"radial":void 0,bendDepth:l?.7:void 0,bendCurve:l?12:void 0}:void 0,reflection:!l&&d?{height:M,paint:(Ue,qe)=>{Sn(Ue,document.body,{left:Le.left-Y,top:Le.top-J,width:L+2*Y,height:M+J+ve},qe,{skip:et=>et===e||e.contains(et)||et.hasAttribute("data-glass-skip")})}}:void 0,cursorLight:!l,pointerLight:!l,screenX:Le.left+L/2,screenY:Le.top+M/2}},drawn:()=>{Z||(Z=!0,e.dataset.glassReady="")},lost:()=>{Z=!1,delete e.dataset.glassReady}},Pe=()=>{e.matches(':disabled, [aria-disabled="true"]')||(F=!0,o.wake())},N=()=>{F=!1,C=!1,o.wake()},vt=$e=>{$e.button!==0||e.matches(':disabled, [aria-disabled="true"]')||(C=!0,l||o.light(Ce),o.wake())},At=()=>{C&&(C=!1,o.wake())};l||(e.addEventListener("pointerenter",Pe),e.addEventListener("pointerleave",N),e.addEventListener("pointerdown",vt),addEventListener("pointerup",At),addEventListener("pointercancel",At));let Xe=new IntersectionObserver(([$e])=>{Ce.visible=$e.isIntersecting,Ce.visible&&(wt=!0,Ce.dirty=!0,o.wake())});Xe.observe(e);let it=new ResizeObserver(()=>{wt=!0,Ce.dirty=!0,o.wake()});it.observe(e);let Gt=ga(()=>{wt=!0,Ce.dirty=!0,Ce.visible&&o.wake()});o.add(Ce);let pt=()=>{fn.delete(e),o.remove(Ce),S.clearRect(0,0,x.width,x.height),x.remove(),Xe.disconnect(),it.disconnect(),Gt(),l||(e.removeEventListener("pointerenter",Pe),e.removeEventListener("pointerleave",N),e.removeEventListener("pointerdown",vt),removeEventListener("pointerup",At),removeEventListener("pointercancel",At)),delete e.dataset.glassReady,delete e.dataset.glassTone,e.style.transform=""};return fn.set(e,pt),pt}var ba=[".submit-btn",".modal-btn.confirm",".action-btn.primary",".action-btn.warning",".action-btn.danger",".fab-empty-bed",".review-approve-btn",".repair-done-btn","#sw-update-now"],xa=[".changelog-btn",".home-date",".back-btn",".modal-btn.cancel",".action-btn:not(.primary):not(.warning):not(.danger)",".rc-confirm-action",".rc-date-clickable",".sf-save-action-btn",".feedback-pill",".empty-bed-action",".la-btn",".review-reject-btn",".duty-banner"],Gn=null,On=null,xn=new Map;function os(){document.querySelectorAll(".modal-overlay").forEach(e=>{let t=e.querySelector(".modal-card");if(!t)return;if(e.classList.contains("visible")||e.classList.contains("show")){if(!xn.has(t)){t.querySelectorAll(".modal-btn, .action-btn").forEach(d=>{d.setAttribute("data-glass-pick","")});let m=xo(t,{material:"clear",pane:!0});xn.set(t,m)}}else xn.has(t)&&(xn.get(t)(),xn.delete(t))})}function ss(e=document){for(let t of ba)e.querySelectorAll(t).forEach(o=>{!fn.has(o)&&!o.closest(".modal-card")&&!o.hasAttribute("data-glass-skip")&&xo(o,{material:"tinted",swell:!0,pull:!0})});for(let t of xa)e.querySelectorAll(t).forEach(o=>{!fn.has(o)&&!o.closest(".modal-card")&&!o.hasAttribute("data-glass-skip")&&xo(o,{material:"clear",swell:!0,pull:!0,tint:.14,darkTint:.1})})}function as(){ss(document),os(),Gn||(Gn=new MutationObserver(()=>os()),document.querySelectorAll(".modal-overlay").forEach(e=>{Gn.observe(e,{attributes:!0,attributeFilter:["class"]})})),On||(On=new MutationObserver(e=>{for(let t of e)for(let o of t.addedNodes)o instanceof Element&&ss(o)}),On.observe(document.body,{childList:!0,subtree:!0}))}function rs(){Gn?.disconnect(),Gn=null,On?.disconnect(),On=null;for(let[,e]of[...xn])e();xn.clear();for(let[,e]of[...fn])e();fn.clear()}var wo={after:120,apart:50},is=0,wa=0;function va(e,t){let o=()=>{let m=Math.max(is,wa+wo.after)-performance.now();if(m>0)return e(window.setTimeout(o,m));is=performance.now()+wo.apart,e(0),t()};e(window.setTimeout(o,wo.after))}var gs=`
${po}
@layer components{:where([data-glass-host]){position:relative;isolation:isolate}}
[data-glass-host],[data-glass-anchor]{-webkit-tap-highlight-color:transparent}
[data-glass-host][data-glass-ready]{background:transparent!important;border-color:transparent!important;box-shadow:none!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important}
`,ls=120,cs=.6,xt={tint:.6,darkTint:.6,dark:[0,0,0],blur:10.25,frostMix:.89,frostEdge:1.15,saturation:1.5,bendCurve:12,bendDepth:.7},ya=.92,ln={alpha:.08,darkAlpha:.79,width:.3},or={tint:xt.tint,blur:xt.blur,optics:{borderColor:"#000000",borderAlpha:ln.alpha,borderWidth:ln.width,frostMix:xt.frostMix,frostEdge:xt.frostEdge,saturation:xt.saturation,bendDepth:xt.bendDepth,bendCurve:xt.bendCurve,dark:{tintColor:"#000000",borderColor:"#ffffff",borderAlpha:ln.darkAlpha}}},Qn=16,Ma=1,vo=28,Ea=56,_e=Jo,yo=":is([role=option],[role=menuitem],[data-glass-item])",us=":is([role=option],[role=menuitem],[data-glass-item],[data-glass-pick])",Sa=":is([role=listbox],[role=menu],[data-glass-list])",ds=.07,bs=["--glass-ride-x","--glass-ride-y","--glass-zoom","--glass-clip","--glass-soft"],Ta={omega:28,zeta:1},La={omega:16,zeta:1},Ra=.3,hs=1.08,ka=1.04,Ca=.08,Ba=6,Aa=.16,fs=.7,Mo={lift:.55,bloom:7,alpha:.65},Eo={duration:.4,gap:.01,blur:10},Zn=1.06,Pa=2,ms=(e,t)=>e*(window.devicePixelRatio||1)>=Pa?`blur(${e.toFixed(t)}px)`:"";function Fa(e,t,o,m,d){let l=Math.min(e.r,e.hx,e.hy),p=c=>{let r=Math.abs(t*c)+m*c,x=Math.abs(o*c)+d*c;if(r>e.hx+.5||x>e.hy+.5)return!1;let S=r-(e.hx-l),L=x-(e.hy-l);return S<=0||L<=0||S*S+L*L<=(l+.5)*(l+.5)};if(p(1))return 1;let T=.2,B=1;for(let c=0;c<12;c++){let r=(T+B)/2;p(r)?T=r:B=r}return T}var xs=`
${po}
${[...bs,"--glass-list-lit"].map(e=>`@property ${e}{syntax:'*';inherits:false}`).join(`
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
[data-glass-anchor][data-glass-label=in] :is([data-glass-char],svg){animation:glass-char var(--glass-letter-time,${Eo.duration}s) var(--glass-letter-ease,ease-out) both;animation-delay:calc(var(--glass-at,0s) + var(--glass-c,0) * ${Eo.gap}s)}
[data-glass-anchor][data-glass-morphing] :is([data-glass-char],svg){opacity:0}
@keyframes glass-char{from{opacity:0;filter:blur(${Eo.blur}px) brightness(0)}to{opacity:1;filter:blur(0) brightness(1)}}
@keyframes glass-char-fade{from{opacity:0}}
@keyframes glass-hold{to{opacity:0}}
[data-glass-popup]:not([data-glass-off])[data-ending-style]>[data-glass-hold]{animation:glass-hold 60s linear forwards}
@media (prefers-reduced-motion:reduce){
[data-glass-anchor]:not([data-glass-label=in]) :is([data-glass-char],svg){opacity:1!important;animation:none!important}
[data-glass-anchor][data-glass-label=in] :is([data-glass-char],svg){animation:glass-char-fade .15s ease-out both!important}
[data-glass-popup]:not([data-glass-off])[data-ending-style]>[data-glass-hold]{animation:none}
}
`,ps=()=>({canvas:document.createElement("canvas"),ctx:null,key:"",at:0,stale:!0,fill:"",size:"",left:0,top:0,sx:0,sy:0,pinned:[],rigid:!1,scrolled:!1,timer:0});function eo(e,t,o){let m,d=()=>jo(m)==="quick",l=t==="morph",p=t==="grow",T=o==="bottom"?-1:1,B=null,c=null,r=null,x=null,S=null,L=null,M={x:0,v:0},I={x:0,v:0},z={x:0,v:0},H={x:0,v:0},E={x:0,v:0},U=0,ie={x:0,v:0},P=0,me=!1,Z={x:0,v:0},oe={x:0,v:0},ue={x:0,v:0},we={x:1,v:0},a={x:0,v:0},y={x:0,v:0},F={x:0,y:0},C=0,$=!1,te=!1,se="",de=w=>{se!==w&&(se=w,c&&(w?c.dataset.glassLabel=w:delete c.dataset.glassLabel))},G=0,le=(w,R)=>1-Ye(2,2.4,w/Math.max(R,1)),nt=()=>{let w=l?Vn:gn,R=l?Ko:Fn;if(G<=0)return w;if(G>=1)return R;let A={...w};for(let D of Object.keys(A))A[D]=Q(w[D],R[D],G);return A},wt=0,Ze=!1,Ce=!1,Pe=!1,N=!1,vt=0,At=!0,Xe=!1,it=!1,Gt=!1,pt=!1,$e=!1,Ne=[],Mt=0,ze=null,Lt=!1,Fe=!1,Me=1,ot=[1,1,1],ut=[1,1,1],O=cs,fe=xt.tint,Y=[1,1,1],J=!0,ve=24,Be=()=>!!r&&r.hasAttribute("data-open")&&!r.hasAttribute("data-ending-style"),ye=()=>x?.getAnimations().forEach(w=>w.finish()),Le=0,ce=0,Oe=-1,Ke=-1,Ie=(w,R,A,D)=>{if(!r)return!1;if(p){let ke=A?w:Ye(ct.contentFrom,Math.max(ct.contentTo,ct.contentFrom+.01),_(M.x));ce=!A&&!w?Math.min(ke,Math.max(0,ce-R/Math.max(ct.closeFade,.01))):ke,Le=ce>0?99:0}else if(l){let ke=A?w:Ye(0,Math.max(pe.contentFade,.01),_(E.x));ce=!A&&!w&&pe.closeSoft>.5?Math.min(ke,Math.max(0,ce-R/Math.max(pe.closeFade,.01))):ke,Le=ce>0?99:0}else D!==void 0?(Le=D,ce=Math.max(0,ce-R/ds)):A?(Le=w?99:0,ce=w):w?(ce=1,M.x>_e.itemsAt&&(Le=Math.min(Le+R,99))):(ce=Math.max(0,ce-R/ds),ce||(Le=0));let q=r.style,he=(ke,ge)=>{q.getPropertyValue(ke)!==ge&&q.setProperty(ke,ge)},V=r.querySelectorAll(yo),ne=V.length;if(Le===0)Oe=-1;else if(Oe<0||ne!==Ke){Oe=0,Ke=ne;for(let ke of V)Oe=Math.max(Oe,parseFloat(ke.style.getPropertyValue("--glass-i")||getComputedStyle(ke).getPropertyValue("--glass-i"))||0)}let tt=Math.max(_e.itemsFade,.01);he("--glass-items",(Oe<0?Le:Math.min(Le,Math.max(Oe,ne)*_e.itemsGap+tt)).toFixed(3)),he("--glass-out",ce.toFixed(3)),he("--glass-gap",String(_e.itemsGap)),he("--glass-fade",String(tt));let Ee=!l&&!p&&(!!w||D!==void 0)&&Le<ne*_e.itemsGap+_e.itemsFade;return Ee!=="glassArriving"in r.dataset&&(Ee?r.dataset.glassArriving="":delete r.dataset.glassArriving),l||p?!1:w?Ee:ce>0},Et=new WeakMap,ht=(w,R,A)=>{let D=Et.get(w);D||Et.set(w,D={}),D[R]!==A&&(D[R]=A,w.style.setProperty(R,A))},Ue=null,qe=()=>Ue?.isConnected&&r?.contains(Ue)?Ue:Ue=r?.querySelector(Sa)??null,et=()=>{let w=r?.getBoundingClientRect();return w&&w.width>2&&w.height>2?w:null},je=!1,Ot=()=>{if(!l||!c||pe.closeSoft>.5)return;let w=et(),R=c.getBoundingClientRect(),A=w?w.top+w.height/2-(R.top+R.height/2):0;z.x=0,z.v=(A<-4?1:-1)*pe.kick*pe.closeKick/Math.max(pe.weight,.1),je=z.v!==0},Se=()=>{S&&(S.dirty=!0),L&&(L.dirty=!0),B?.wake()},Rt=(w,R,A=1,D=!1,q=!D&&!Be())=>{if(!c||p&&D)return;p&&(q=!1);let he=c.getBoundingClientRect();a.x<.08&&(y.x=y.v=0);let V=D?1/0:.5;F.x=w===void 0?0:_(w-(he.left+he.width/2),-he.width*V,he.width*V),F.y=R===void 0?0:_(R-(he.top+he.height/2),-he.height*V,he.height*V),G=le(c.offsetWidth,c.offsetHeight);let ne=nt();wt=Math.min(Math.max(a.x,0)+A*(D?ne.select:1),ne.stack),$=q,te=D,C=ne.hold},Je=w=>{let R=$&&Be(),A=nt(),D=R?M.x<A.coverUntil:Ce||S?.held===!0||C>0;C=Math.max(0,C-w);let q=Ae(a,D?wt:0,{omega:D?A.riseSpeed:R?A.coverFadeSpeed:A.fadeSpeed,zeta:1},w),he=Ae(y,D||a.x>.004?1:0,{omega:A.spreadSpeed,zeta:1},w);return C>0||q||he&&a.x>.004},yt=()=>1+2*Ba/Math.max(c?.offsetWidth??1,1),Yt=(w,R)=>{if(!c)return!1;let A=!Be()&&M.x<.004;if(R)return Z.x=oe.x=ue.x=Z.v=oe.v=ue.v=we.v=0,we.x=1,a.x=a.v=y.x=y.v=C=0,S&&(S.grow=1),vt=0,At=A,de(""),!1;A&&!At&&(l&&pe.closeSoft>.5||(vt=Aa),l&&pe.closeSoft<=.5&&a.x<fs&&Rt(void 0,void 0,fs-Math.max(a.x,0),!1,!1),l&&de("in")),A||de(""),At=A;let D=vt>0;vt=Math.max(0,vt-w);let q=(Ze||D)&&A?1:0;S&&(S.pull=A);let he=(Ce||S?.held===!0)&&A,V=he?Math.min(hs,yt()):q?Math.min(ka,yt()):1,ne=Ae(Z,he?1:0,It.press,w),tt=Ae(oe,q,It.hoverX,w),Ee=Ae(ue,q,It.hoverY,w),ke=Ae(we,V,It.press,w);S&&(S.grow=we.x);let ge=Je(w);return ne||tt||Ee||ke||ge||D},dt=()=>({frost:fe,blur:xt.blur,bendCurve:xt.bendCurve,bendDepth:xt.bendDepth,borderAlpha:J?ln.alpha:ln.darkAlpha,borderWidth:ln.width,color:Y,saturation:xt.saturation,borderShade:J?0:1}),Xt=()=>{if(!c)return null;let w=c.getBoundingClientRect(),R=Math.max(.5,Number(we.x.toFixed(4))),A={x:S?.pulled?.sx??1,y:S?.pulled?.sy??1},D=R===1&&A.x===1&&A.y===1?w:new DOMRect(w.left+(w.width-c.offsetWidth)/2,w.top+(w.height-c.offsetHeight)/2,c.offsetWidth,c.offsetHeight);if(D.width<2||D.height<2)return null;G=le(D.width,D.height);let q=Q(1,Math.min(hs,yt()),_(Z.x,-.12,1.15)),he=D.height*Ca,V=et(),ne=_(I.x,0,1.1),tt=Math.round(z.x*128)/128,Ee=l?0:tt;V&&(Me=V.top<D.top?-1:1);let ke=V?ne*Ye(0,.6,_(M.x)):0,ge={cx:D.left+D.width/2,cy:D.top+D.height/2+Me*(_e.triggerSag*ke-_e.triggerJolt*Ee)+(l?T*pe.throw*tt:0),hx:(D.width/2*q+he*oe.x)*A.x-1.5*ke+3.2*Ee,hy:(D.height/2*q+he*ue.x)*A.y+ke-2*Ee},Ve,ft=0;if(it=!1,V&&!l&&!p){let ee=_(M.x,-.04,1.08),re=_(ee),be=Me<0?D.top:D.bottom,Re=Me<0?V.bottom:V.top,bt=Me<0?V.top:V.bottom,xe=Me*_e.panelJolt*Ee*Ye(0,.35,re),st=Q(be-Me*6,Re-Me*_e.neckPull*ne,Ye(0,Ra,re))+xe,Ct=Q(be-Me,bt,ee)+xe*.5,mt=Q(D.width*.3,V.width/2,ee)*(1-.012*Ee),St=Math.max(Math.abs(Ct-st)/2,.5);ft=Ye(0,48,Me*(Ct-be));let Bt=1-Ye(2,2.4,D.width/D.height),zt=Math.max(Q(_e.neckSoftness,_e.smallNeckSoftness,Bt)*ne*Ye(0,90,Me*(Ct-be)),.05);it=zt>2*Math.max(Me*(st-(ge.cy+Me*ge.hy)),0),Ve={x:Q(ge.cx,V.left+V.width/2,re)-ge.cx,y:(st+Ct)/2-ge.cy,hx:mt,hy:St,r:Math.min(Q(ve,ve*1.8,ne),mt,St),k:zt,neck:{x:0,w:Math.max(D.width*Q(.2,.6,_(ne)),Bt*D.height*Q(_e.smallNeck,_e.smallNeckWide,_(ne)))},fade:{amount:_(_e.smallEdgeFade)*Bt,reach:_e.smallEdgeReach},material:dt()}}let kt;if(V&&l&&r){let ee=Math.abs(V.height-D.height)>=Math.abs(V.width-D.width),re=M.x,be=H.x,Re=_(1-pe.pinch*(re-be),.5,1.3),bt=Math.max(Q(Q(Math.min(ge.hx,ge.hy),ge.hx,_(pe.seed)),V.width/2,ee?be:re)*(ee?Re:1),1),xe=Math.max(Q(ge.hy,V.height/2,ee?re:be)*(ee?1:Re),1),st=Q(ge.cx,V.left+V.width/2,ee?be:re),Ct=Q(ge.cy,V.top+V.height/2,ee?re:be)-T*pe.drop*(_(re)-Math.min(ie.x,_(re))),mt=Math.min(Q(Math.min(bt,xe),ve,Ye(Math.min(pe.cornersFrom,.99),1,_(E.x))),bt,xe),St=qe();ft=Ye(0,48,2*Math.max(bt-ge.hx,xe-ge.hy)),Ve={x:st-ge.cx,y:Ct-ge.cy,hx:bt,hy:xe,r:mt,k:pe.gooey>.5?Math.max(pe.softness,.05):.05,material:dt()};let Bt=bt/(V.width/2),zt=xe/(V.height/2),Wt=Math.sqrt(Bt*zt);kt={cx:st,cy:Ct,hx:bt,hy:xe,r:mt,zoomX:Q(1,_(Wt*_(Bt/Wt,1/Zn,Zn),.1,1.5),_(pe.zoom)),zoomY:Q(1,_(Wt*_(zt/Wt,1/Zn,Zn),.1,1.5),_(pe.zoom)),list:St&&{L:V.left+r.clientLeft+St.offsetLeft,T:V.top+r.clientTop+St.offsetTop,W:St.offsetWidth,H:St.offsetHeight}}}let n;if(V&&p&&r){let ee=M.x,re=V.top>=D.bottom-.5||V.bottom<=D.top+.5,be=V.left>=D.right-.5||V.right<=D.left+.5,Re=Math.abs(V.left+V.width/2-ge.cx)/Math.max(V.width,1),bt=Math.abs(V.top+V.height/2-ge.cy)/Math.max(V.height,1),xe=re===be?bt>=Re:re,st=Un=>ee>=1?ee:Un?1-(1-Math.max(ee,0))**ct.lead:Math.max(ee,0)**ct.follow,Ct=st(!xe),mt=st(xe),St=Math.max(Q(ge.hx,V.width/2,Ct),.5),Bt=Math.max(Q(ge.hy,V.height/2,mt),.5),zt=Q(ge.cx,V.left+V.width/2,Ct),Wt=Q(ge.cy,V.top+V.height/2,mt),at=Math.min(St,Bt),tn=_(ee),rt=Q(Math.min(ge.hx,ge.hy),Math.min(ve,at),tn),Ht=Math.min(at,Math.max(rt,2*ct.round*at)),yn=Math.min(at,Q(rt,Ht,1-Ye(ct.roundFrom,Math.max(ct.roundUntil,ct.roundFrom+.01),tn))),Tt=qe();ft=Ye(0,48,2*Math.max(St-ge.hx,Bt-ge.hy)),Ve={x:zt-ge.cx,y:Wt-ge.cy,hx:St,hy:Bt,r:yn,k:.05,material:dt()},n={cx:zt,cy:Wt,hx:St,hy:Bt,r:yn,list:Tt&&{L:V.left+r.clientLeft+Tt.offsetLeft,T:V.top+r.clientTop+Tt.offsetTop,W:Tt.offsetWidth,H:Tt.offsetHeight}}}let s=_(M.x),h=V?p?Ye(ct.frostFrom,Math.max(ct.frostTo,ct.frostFrom+.01),s):l?Ye(pe.frostFrom,Math.max(pe.frostTo,pe.frostFrom+.01),_(E.x)):(1-Ye(0,.35,_(ne)))*Ye(.35,.8,s):0,f={y:ge.cy-(D.top+D.height/2),sx:1+(3.2*Ee-1.5*ke)/(D.width/2),sy:1+(ke-2*Ee)/(D.height/2)},i=V?.75*Me*_e.panelJolt*Ee*Ye(0,.35,_(M.x)):0,g=nt(),u=$&&Ve&&g.cover>0?Ye(0,1,s):0,v=_(y.x),b=l&&te&&pe.closeSoft>.5&&!Be(),W=b?1-Ye(0,1,s):0,k=D.height*R*(te?g.selectReach+g.selectSpread*v:g.reach+g.spread*v),ae=a.x>.004?{x:Q(Q(F.x,0,W),Ve?.x??0,u),y:Q(Q(F.y-f.y,0,W),Ve?.y??0,u),r:Q(Q(k,Math.min(k,D.height*R*pe.closeGlowReach),W),Math.max(k,2*g.cover*Math.hypot(Ve?.hx??0,Ve?.hy??0)),u),amount:Math.max(0,a.x)*g.amount*(te&&!b?Ye(Math.min(g.selectLeave,.99),1,s):1),blob:$||te?1:0,spill:g.halo}:void 0,K={hostLeft:c.clientLeft,hostTop:c.clientTop,left:r?.clientLeft??0,top:r?.clientTop??0},X=!!kt&&Lt&&(s>=.004||Be()),Te=window.devicePixelRatio||1,De=ee=>Math.round(ee*Te)/Te,We={left:De(D.left),top:De(D.top),right:De(D.right),bottom:De(D.bottom)},gt=!!n&&h>=.999&&s>=ct.labelTo;return{a:D,c:V,sc:R,stretch:A,seam:We,body:ge,blob:Ve,t:s,card:h,out:ft,sway:f,ride:i,lit:ae,edge:K,morph:kt,grow:n,onPanel:X,parted:p?gt:l?!!Ve&&h>=.999:h>0&&!it}},$t=null,Kt=!1,Qt=()=>(Kt||(Kt=!0,$t=Xt(),queueMicrotask(()=>Kt=!1)),$t),kn=w=>{let R=(s,h,f,i)=>{s&&(f===i?s.style.removeProperty(h):s.style.getPropertyValue(h)!==f&&s.style.setProperty(h,f))},A=qe();if(R(c,"--glass-sway-y",`${w.sway.y.toFixed(2)}px`,"0.00px"),R(c,"--glass-sway-sx",w.sway.sx.toFixed(4),"1.0000"),R(c,"--glass-sway-sy",w.sway.sy.toFixed(4),"1.0000"),p){let s=w.grow?Ye(ct.labelFrom,Math.max(ct.labelTo,ct.labelFrom+.01),w.t):0;c&&s>0!="glassMorphing"in c.dataset&&(s>0?c.dataset.glassMorphing="":delete c.dataset.glassMorphing),R(c,"--glass-label",(1-s).toFixed(3),"1.000"),R(c,"--glass-label-blur",`${(ct.labelBlur*s).toFixed(2)}px`,"0.00px");let h=w.grow,f=h?.list,i=h&&f?[h.cy-h.hy-f.T,f.L+f.W-(h.cx+h.hx),f.T+f.H-(h.cy+h.hy),h.cx-h.hx-f.L]:null,g=!!h&&!!i&&ce>0&&i.some(v=>v>.5);R(A,"--glass-clip",g?`inset(${i.map(v=>`${v.toFixed(1)}px`).join(" ")} round ${h.r.toFixed(1)}px)`:"","");let u=ce>0&&ce<1?ct.contentBlur*(1-ce):0;R(A,"--glass-soft",ms(u,1),"");return}if(!l)return R(A,"--glass-ride-y",`${w.ride.toFixed(2)}px`,"0.00px");let D=Ye(0,pe.labelOut,w.t);c&&D>0!="glassMorphing"in c.dataset&&(D>0?c.dataset.glassMorphing="":delete c.dataset.glassMorphing),R(c,"--glass-label",(1-D).toFixed(3),"1.000"),R(c,"--glass-label-blur",`${(pe.labelBlur*D).toFixed(2)}px`,"0.00px");let q=w.morph,he=q?.list,V=(s,h)=>{if(!w.lit)return"";let f=Math.hypot(s-w.lit.x,h-w.lit.y)/Math.max(w.lit.r,1),i=w.lit.amount*Math.exp(-f*f);return i<.02?"":`brightness(${(1+i*Mo.lift).toFixed(3)}) drop-shadow(0 0 ${(Mo.bloom*Math.min(i,1)).toFixed(1)}px rgb(255 255 255 / ${(Mo.alpha*Math.min(i/2,1)).toFixed(3)}))`};if(R(c,"--glass-lit",V(0,0),""),R(A,"--glass-list-lit",q&&w.lit?.blob?V(q.cx-w.body.cx,q.cy-w.body.cy):"",""),!q||!he||!w.c||Math.abs(M.x-1)<.001&&Math.abs(H.x-1)<.001&&E.x>.999&&ie.x>.9995){for(let s of bs)R(A,s,"","");return}let ne=Fa(q,(he.L+he.W/2-(w.c.left+w.c.width/2))*q.zoomX,(he.T+he.H/2-(w.c.top+w.c.height/2))*q.zoomY,he.W/2*q.zoomX,he.H/2*q.zoomY),tt=q.zoomX*ne,Ee=q.zoomY*ne,ke=he.L+he.W/2,ge=he.T+he.H/2,Ve=q.cx+(ke-(w.c.left+w.c.width/2))*tt,ft=q.cy+(ge-(w.c.top+w.c.height/2))*Ee,kt=[he.H/2+(q.cy-q.hy-ft)/Ee,he.W/2-(q.cx+q.hx-Ve)/tt,he.H/2-(q.cy+q.hy-ft)/Ee,he.W/2+(q.cx-q.hx-Ve)/tt],n=pe.contentBlur*(1-Ye(0,1,_(E.x)));R(A,"--glass-ride-x",`${(Ve-ke).toFixed(2)}px`,""),R(A,"--glass-ride-y",`${(ft-ge).toFixed(2)}px`,""),R(A,"--glass-zoom",`${tt.toFixed(4)} ${Ee.toFixed(4)}`,""),R(A,"--glass-clip",`inset(${kt.map(s=>`${s.toFixed(1)}px`).join(" ")} round ${(q.r/tt).toFixed(1)}px / ${(q.r/Ee).toFixed(1)}px)`,""),R(A,"--glass-soft",ms(n,2),"")},Zt=(w,R,A,D,q=0)=>{let he=R.a.height*R.sc/ls;return{width:w.W,height:w.H,unit:he,cx:R.body.cx-w.L,cy:R.body.cy-w.T,hx:R.body.hx,hy:R.body.hy,radius:999,bodyX:0,blob:R.blob,bevel:ls*.42,shadow:.12*Q(.55,1,R.t),shadowSoftness:34*Q(.6,1,R.t),shadowOffset:22*Q(.5,1,R.t),strength:1-q,tune:{bendCurve:Q(1.6,xt.bendCurve,q),bendDepth:Q(1,xt.bendDepth,q),saturation:Q(1,xt.saturation,q),frostEdge:xt.frostEdge,fresnel:1-q},color:q>0?rn(ut,Y,q):ut,border:q>0?J?[0,0,0]:[1,1,1]:void 0,borderAlpha:q>0?q*(J?ln.alpha:ln.darkAlpha):void 0,borderWidth:q>0?ln.width:void 0,surface:ot,edgeClear:.2,cursorLight:q<.5,glow:R.lit&&(R.blob&&!R.parted&&R.lit.blob?{...R.lit,halo:{around:"blob",amount:R.out*R.lit.spill}}:R.lit),refraction:{paint:V=>{let ne=Yn(ot),tt=ne!==A.fill;A.fill=ne,V.fillStyle=ne,V.fillRect(0,0,w.W,w.H);let Ee=V.canvas,ke=`${Ee.width}:${Ee.height}:${w.L}:${w.T}:${Math.round(scrollX)}:${Math.round(scrollY)}`,ge=performance.now();A.ctx||(A.ctx=A.canvas.getContext("2d"));let Ve={left:w.L,top:w.T,right:w.L+w.W,bottom:w.T+w.H},ft=A.rigid&&A.size===`${Ee.width}:${Ee.height}`&&Math.abs(w.L-A.left+scrollX-A.sx)<.05&&Math.abs(w.T-A.top+scrollY-A.sy)<.05&&!A.pinned.some(h=>{let f=h.getBoundingClientRect();return f.width>0&&f.height>0&&f.right>Ve.left&&f.left<Ve.right&&f.bottom>Ve.top&&f.top<Ve.bottom}),kt=ge-A.at>120,n=ft&&A.scrolled;A.scrolled=!1;let s=!!A.ctx&&(A.stale||ke!==A.key&&!ft||!Xe&&kt&&!n);if(clearTimeout(A.timer),A.timer=0,n&&kt&&!s&&!Xe&&va(h=>A.timer=h,()=>{A.stale=!0,S&&(S.repaint=!0),L&&(L.repaint=!0),B?.wake()}),A.ctx&&s){A.stale=!1,A.key=ke,A.at=ge,A.size=`${Ee.width}:${Ee.height}`,A.left=w.L,A.top=w.T,A.sx=scrollX,A.sy=scrollY,(A.canvas.width!==Ee.width||A.canvas.height!==Ee.height)&&(A.canvas.width=Ee.width,A.canvas.height=Ee.height),A.ctx.setTransform(1,0,0,1,0,0),A.ctx.clearRect(0,0,Ee.width,Ee.height),A.ctx.setTransform(V.getTransform());let h={pinned:[],touched:!1,loose:!1};Pn(A.ctx,document.body,{origin:{left:w.L,top:w.T},region:Ve,skip:f=>f===c||f===r||f.hasAttribute("data-glass-skip"),onStale:()=>{A.stale=!0,D()},found:h}),A.pinned=h.pinned,A.rigid=!h.loose&&!h.touched}return V.save(),V.setTransform(1,0,0,1,0,0),V.drawImage(A.canvas,0,0),V.restore(),s||tt},refract:44,magnify:0,dispersion:Q(.12,0,q),blurCenter:.35,blurEdge:2.2,frost:Q(O,fe,q),blur:xt.blur*q,blurMix:xt.frostMix},screenX:R.body.cx,screenY:R.body.cy}},mn=(w,R)=>({height:R,paint:(A,D)=>{Sn(A,document.body,{left:w.L,top:w.T,width:w.W,height:w.H},D,{skip:q=>q===c||q===r||q.hasAttribute("data-glass-skip"),onStale:Se})}}),en=(w,R)=>w.grow&&w.blob?{cx:w.grow.cx-R.L,cy:w.grow.cy-R.T,hx:w.grow.hx,hy:w.grow.hy,radius:w.grow.r,blob:void 0,glow:w.lit&&{...w.lit,x:w.lit.x-w.blob.x,y:w.lit.y-w.blob.y,halo:void 0},screenX:w.grow.cx,screenY:w.grow.cy}:null,cn=()=>{if(!c||!B)return;let w=B.resolveColor(Tn(c.parentElement));ot=[w[0],w[1],w[2]];let R=.2126*w[0]+.7152*w[1]+.0722*w[2]>.5;if(ut=R?[1,1,1]:[0,0,0],O=cs,fe=R?xt.tint:xt.darkTint,Y=R?[1,1,1]:xt.dark,"glassFill"in c.dataset){let D="glassReady"in c.dataset;D&&delete c.dataset.glassReady;let q=B.resolveColor(getComputedStyle(c).backgroundColor);D&&(c.dataset.glassReady=""),q[3]>.02&&(ut=[q[0],q[1],q[2]],O=1,fe=ya,Y=ut,R=.2126*ut[0]+.7152*ut[1]+.0722*ut[2]>.5)}J=R;let A=R?"light":"dark";if(c.dataset.glassTone!==A&&(c.dataset.glassTone=A),r){r.dataset.glassTone!==A&&(r.dataset.glassTone=A),ve=parseFloat(getComputedStyle(r).borderTopLeftRadius)||24;let D=`${c.offsetWidth}px`;e&&r.style.width!==D&&(r.style.width=D)}},ao=w=>{let R=w?.parentElement,A=w?.getContext("2d");if(B=bn(),!w||!R||!A||!B)return()=>{};let D=B;c=R,R.dataset.glassAnchor="",m&&(R.dataset.glassTempo=m);let q=ps(),he=[q],V=(u,v)=>{let b=Be()?1:0,W=!!et();if(v)return M.x=H.x=E.x=ie.x=b,M.v=H.v=E.v=ie.v=I.x=I.v=z.x=z.v=0,je=!1,Ie(b,u,!0),Ne=[],ze=null,b||ye(),Xe=!1;if(b&&M.x===0&&!pt){!Ce&&!C&&a.x<.08&&Rt(void 0,void 0,1,!1,!0);for(let ee of[...he,un])ee&&(ee.stale=!0);Ne=[],Mt=0}if(p){if(pt=!!b,b&&!W)return Xe=!0;let ee=b?{omega:2*Math.PI/Math.max(d()?Dn.menu.open:ct.open,.05),zeta:1-_(ct.openBounce,0,.95)}:{omega:2*Math.PI/Math.max(d()?Dn.menu.close:ct.close,.05),zeta:1-_(ct.closeBounce,0,.95)};return Xe=Ae(M,b,ee,u),Ie(b,u,!1),!b&&M.x<=.012&&Math.abs(M.v)<=.15?(M.x=M.v=0,me||(me=!0,Ie(0,u,!0),ye(),Se()),Xe=!1):me=!1,Xe}if(d()){let ee=l?Dn.morph:Dn.stretch;u*=b?ee.open:ee.close}if(b)P=0,je=!1;else if(l&&ze===null&&M.x>.004&&P<pe.closeDelay)return P+=u,Xe=!0;let k=l&&pe.closeSoft>.5;if(!b&&ze===null&&Ne.length>1&&M.x>.004&&!k){let ee=(r?.querySelectorAll(yo).length??0)*_e.itemsGap+_e.itemsFade,re=Ne.length-1,be=Re=>l?Math.abs(Re.open-1)<.012&&Math.abs(Re.cross-1)<.012&&Re.calm>.95&&Math.abs(Re.rc)<.01&&Re.drop>.995:Re.open>=.995&&Re.bridge<=.02&&Re.reveal>=ee;for(;re>0&&be(Ne[re]);)re--;ze=Ne[Math.min(re+1,Ne.length-1)].t}if(b&&ze!==null){let ee=ze;Ne=Ne.filter(re=>re.t<=ee),Mt=ee,ze=null,M.v=H.v=E.v=I.v=z.v=0,pt=M.x>.02}if(ze!==null){if(ze-=u*(l?pe.closePace:_e.closeSpeed/Math.max(_e.openSpeed,.1)),ze<=0)return ze=null,Ne=[],M.x=M.v=H.x=H.v=E.x=E.v=ie.x=ie.v=I.x=I.v=z.x=z.v=0,pt=$e=Gt=!1,Ie(0,u,!0),Ot(),ye(),Se(),Xe=je;let ee=Ne.length-2;for(;ee>0&&Ne[ee].t>ze;)ee--;let re=Ne[ee],be=Ne[ee+1],Re=_((ze-re.t)/Math.max(be.t-re.t,1e-4));return M.x=Q(re.open,be.open,Re),I.x=Q(re.bridge,be.bridge,Re),z.x=Q(re.rc,be.rc,Re),H.x=Q(re.cross,be.cross,Re),E.x=Q(re.calm,be.calm,Re),ie.x=Q(re.drop,be.drop,Re),ie.v=0,M.v=H.v=E.v=I.v=z.v=0,$e=re.snapped,Gt=it,Ie(0,u,!1,Q(re.reveal,be.reveal,Re)),Xe=!0}if(l){let ee={omega:k?pe.closeSpeed:pe.openSpeed*1.5,zeta:1},re=Math.max(pe.weight,.1);b&&!pt&&(pt=!0,M.x>.02?U=Math.max(pe.openDelay,pe.dropDelay):(U=0,z.v+=pe.kick/re)),b||(pt=!1);let be=b===1&&U<pe.openDelay;b&&(U+=u);let Re=be||Ae(M,b,b?{omega:pe.openSpeed,zeta:pe.openDamping}:ee,u),bt=be||Ae(H,b,b?{omega:pe.crossSpeed,zeta:pe.crossDamping}:ee,u),xe=be||Ae(E,b,b?{omega:pe.calmSpeed,zeta:1}:ee,u),st=b===1&&U>=pe.dropDelay,Ct=b===1&&!st||Ae(ie,st?1:b,b?{omega:pe.dropSpeed,zeta:Math.min(pe.dropDamping,1)}:ee,u),mt=Ae(z,0,b||je?{omega:pe.swingSpeed/Math.sqrt(re),zeta:Math.min(pe.swingDamping,.999)}:ee,u);return mt&&Math.abs(z.x)<.006&&Math.abs(z.v)<.02&&(z.x=z.v=0,mt=!1),Ie(b,u,!1),!b&&Math.max(M.x,H.x,E.x)<.004?((M.x||H.x||E.x)&&(Ot(),mt=je),M.x=M.v=H.x=H.v=E.x=E.v=ie.x=ie.v=0,mt||(z.x=z.v=0,je=!1),(je||!me)&&(ye(),Se()),me=!je,Xe=je):(me=!1,Xe=Re||bt||xe||mt||Ct,b&&Xe&&Ne.length<1500&&(Mt+=u,Ne.push({t:Mt,open:M.x,bridge:0,rc:z.x,reveal:Le,snapped:!1,cross:H.x,calm:E.x,drop:ie.x})),Xe)}let ae=Math.max(_e.weight,.1),K=_e.kick/ae,X=Ae(M,b,b?{omega:_e.openSpeed,zeta:_e.openDamping}:{omega:_e.closeSpeed,zeta:.7},u),Te=W&&(b?M.x<_e.detachAt:!0),De=Ae(I,Te?1:0,Te||!b?Ta:$e?La:{omega:_e.snapSpeed,zeta:1},u);b&&!pt&&M.x>.02&&(pt=!0,z.v+=K*.5),b||(pt=$e=!1),Gt&&!it&&b&&!$e&&($e=!0,z.v+=K),!Gt&&it&&!b&&(z.v+=K*.5),Gt=it;let We=Ae(z,0,{omega:_e.recoilSpeed/Math.sqrt(ae),zeta:Math.min(_e.recoilDamping,.999)},u);We&&Math.abs(z.x)<.006&&Math.abs(z.v)<.02&&(z.x=z.v=0,We=!1);let gt=Ie(b,u,!1);return!b&&M.x<.004&&ye(),Xe=X||De||We||gt,b&&Xe&&Ne.length<1500&&(Mt+=u,Ne.push({t:Mt,open:M.x,bridge:I.x,rc:z.x,reveal:Le,snapped:$e,cross:0,calm:0,drop:0})),Xe},ne={canvas:w,ctx:A,dirty:!0,visible:!1,choices:p,pull:!0,grow:1,step:(u,v)=>{let b=Be(),W=v||b!==N&&Pe;N=b;let k=V(u,W);return Yt(u,W)||k},lens:u=>{u&&cn();let v=Qt();if(!v||(kn(v),v.onPanel||v.grow&&v.parted&&Lt))return null;let{a:b}=v,W=l?Math.ceil(Math.abs(pe.throw)*pe.kick/(Math.sqrt(Math.max(pe.weight,.1))*Math.max(pe.swingSpeed,1))):0,k=Math.ceil(Math.max(0,v.stretch.x-1)*b.width*.5),ae=Math.ceil(Math.max(0,v.stretch.y-1)*b.height*.5),K={L:Math.floor(b.left-Qn-k),T:Math.floor(b.top-Qn-W-ae),W:Math.ceil(b.width+2*(Qn+k))+1,H:Math.ceil(b.height*1.8+2*(Qn+ae)+W)+1},X=v.sc*v.stretch.x,Te=v.sc*v.stretch.y;ht(w,"transform-origin",`${b.left+b.width/2-K.L}px ${b.top+b.height/2-K.T}px`),ht(w,"scale",X===1&&Te===1?"":X===Te?(1/X).toFixed(6):`${(1/X).toFixed(6)} ${(1/Te).toFixed(6)}`);let De=Ma;return ht(w,"clip-path",v.c&&Lt&&!v.parted?`inset(${v.seam.top-K.T-De}px ${K.L+K.W-v.seam.right-De}px ${K.T+K.H-v.seam.bottom-De}px ${v.seam.left-K.L-De}px)`:""),{...Zt(K,v,q,Se,v.grow?v.card:0),reflection:mn(K,b.height),blob:v.parted?void 0:v.blob,...en(v,K),left:K.L-b.left-v.edge.hostLeft,top:K.T-b.top-v.edge.hostTop}},drawn:()=>{Fe||(Fe=!0,R.dataset.glassReady="")},lost:()=>{Fe=!1,delete R.dataset.glassReady,ne.grow=1,delete R.dataset.glassMorphing,r&&(r.dataset.glassOff=""),ye()}};S=ne;let tt=()=>R.matches(":disabled, [aria-disabled='true']"),Ee=u=>{tt()||u.button>0||an.has(u)||(Ce=!0,Rt(u.clientX,u.clientY),Se())},ke=()=>{Ce=!1,Se()},ge=null,Ve=u=>{if(an.has(u)||u.button!==0||u.pointerType==="touch"||!(u.target instanceof Element))return;let v=u.target.closest("[aria-haspopup]");!v||!R.contains(v)||v.matches(":disabled, [data-disabled], [aria-disabled='true']")||v.getAttribute("aria-expanded")==="true"||Be()||(u.stopPropagation(),ge={id:u.pointerId,control:v},Ee(u))},ft=u=>{let v=ge;if(!v||u.pointerId!==v.id||(ge=null,Ce=!1,Se(),u.type!=="pointerup"||!(u.target instanceof Node)||!v.control.contains(u.target)))return;let b=new PointerEvent("pointerdown",{bubbles:!0,cancelable:!0,composed:!0,view:window,pointerId:u.pointerId,pointerType:u.pointerType,isPrimary:u.isPrimary,button:0,buttons:1,pressure:.5,width:u.width,height:u.height,clientX:u.clientX,clientY:u.clientY,screenX:u.screenX,screenY:u.screenY,ctrlKey:u.ctrlKey,shiftKey:u.shiftKey,altKey:u.altKey,metaKey:u.metaKey});an.add(b),v.control.dispatchEvent(b),Se()},kt=u=>{u.pointerType!=="mouse"||tt()||(Ze=!0,Se())},n=()=>{Ce=Ze=!1,Se()},s=()=>{Pe=!0},h=()=>{Pe=!1};addEventListener("keydown",s,{capture:!0}),addEventListener("pointerdown",h,{capture:!0}),R.addEventListener("pointerdown",Ve,{capture:!0}),addEventListener("pointerup",ft,{capture:!0}),addEventListener("pointercancel",ft,{capture:!0}),R.addEventListener("pointerdown",Ee),R.addEventListener("pointerup",ke),R.addEventListener("pointercancel",ke),R.addEventListener("pointerenter",kt),R.addEventListener("pointerleave",n);let f=new IntersectionObserver(([u])=>{ne.visible=u.isIntersecting,Se()});f.observe(R);let i=new ResizeObserver(Se);i.observe(R);let g=u=>{if(!(u.target instanceof Element))for(let v of[...he,un])v&&(v.scrolled=!0);S&&(S.repaint=!0),L&&(L.repaint=!0),D.wake()};return addEventListener("scroll",g,{passive:!0,capture:!0}),D.add(ne),()=>{removeEventListener("keydown",s,{capture:!0}),removeEventListener("pointerdown",h,{capture:!0}),R.removeEventListener("pointerdown",Ve,{capture:!0}),removeEventListener("pointerup",ft,{capture:!0}),removeEventListener("pointercancel",ft,{capture:!0}),R.removeEventListener("pointerdown",Ee),R.removeEventListener("pointerup",ke),R.removeEventListener("pointercancel",ke),R.removeEventListener("pointerenter",kt),R.removeEventListener("pointerleave",n);for(let u of["--glass-sway-y","--glass-sway-sx","--glass-sway-sy","--glass-label","--glass-label-blur","--glass-lit"])R.style.removeProperty(u);delete R.dataset.glassAnchor,delete R.dataset.glassMorphing,de(""),Ce=Ze=!1,D.remove(ne),A.clearRect(0,0,w.width,w.height),f.disconnect(),i.disconnect(),removeEventListener("scroll",g,{capture:!0});for(let u of he)clearTimeout(u.timer);delete R.dataset.glassReady,delete R.dataset.glassTone,S=null,c=null}},un=null;return{setTrigger:ao,setPanel:(w,R,A)=>{let D=w?.parentElement,q=w?.getContext("2d");if(!w||!D||!q)return()=>{};let he=bn();if(!he)return D.dataset.glassOff="",()=>{};B=he,r=D,x=R;let V=un=ps(),ne={canvas:w,ctx:q,dirty:!0,visible:D.hasAttribute("data-open"),choices:p,step:()=>Xe,lens:n=>{n&&cn();let s=Qt();if(!s?.c||s.t<.004&&!Be())return Lt=!1,null;let{a:h,c:f}=s,i=Math.floor(Math.min(h.left,f.left)-vo),g=l?T*pe.drop:0,u=Math.floor(Math.min(h.top,f.top)-vo-Math.max(g,0)),v={L:i,T:u,W:Math.ceil(Math.max(h.right,f.right)+vo-i),H:Math.ceil(Math.max(h.bottom,f.bottom)+Ea+Math.max(-g,0)-u)},b=s.seam.left-i,W=s.seam.top-u;if(ht(w,"clip-path",s.parted||s.morph?"":`path(evenodd,"M0 0H${v.W}V${v.H}H0Z M${b} ${W}H${s.seam.right-i}V${s.seam.bottom-u}H${b}Z")`),A&&s.blob){let K=s.body.cx+s.blob.x,X=s.body.cy+s.blob.y;ht(A,"inset",`${(X-s.blob.hy-f.top-s.edge.top).toFixed(1)}px ${(f.right-K-s.blob.hx-s.edge.left).toFixed(1)}px ${(f.bottom-X-s.blob.hy-s.edge.top).toFixed(1)}px ${(K-s.blob.hx-f.left-s.edge.left).toFixed(1)}px`),ht(A,"border-radius",`${s.blob.r.toFixed(1)}px`),ht(A,"opacity",s.out.toFixed(3))}let k=s.parted&&s.blob&&!s.grow?{cx:s.body.cx+s.blob.x-v.L,cy:s.body.cy+s.blob.y-v.T,hx:s.blob.hx,hy:s.blob.hy,radius:s.blob.r,blob:void 0,glow:s.lit&&s.lit.blob?{...s.lit,x:s.lit.x-s.blob.x,y:s.lit.y-s.blob.y,halo:{around:"body",amount:s.out*s.lit.spill}}:void 0,screenX:s.body.cx+s.blob.x,screenY:s.body.cy+s.blob.y}:{},ae=!s.parted&&!s.morph&&S?S:void 0;return s.grow?{...Zt(v,s,V,Se,s.card),...en(s,v),reflection:s.parted?void 0:mn(v,h.height),lightOf:ae,left:i-f.left-s.edge.left,top:u-f.top-s.edge.top}:{...Zt(v,s,V,Se,s.parted?1:s.morph?s.card:0),...k,lightOf:ae,left:i-f.left-s.edge.left,top:u-f.top-s.edge.top}},drawn:()=>{Lt||(Lt=!0,S&&(S.dirty=!0))},lost:()=>{D.dataset.glassOff=""}};L=ne;let tt=n=>!!n&&!n.matches("[data-disabled], [aria-disabled='true']"),Ee=n=>{n.button>0||!(n.target instanceof Element)||!tt(n.target.closest(us))||(Rt(n.clientX,n.clientY,1,!0),Se())},ke=n=>{if(n.key!=="Enter"&&n.key!==" ")return;let s=document.activeElement?.closest(us)??D.querySelector(`${yo}[data-highlighted]`);if(!tt(s)||!D.contains(s))return;let h=s.getBoundingClientRect();Rt(h.left+h.width/2,h.top+h.height/2,1,!0),Se()};D.addEventListener("pointerdown",Ee),D.addEventListener("keydown",ke);let ge=/--glass-(?:items|out|gap|fade|ride-x|ride-y|zoom|clip|soft)\s*:[^;]*;?\s*/g,Ve=new MutationObserver(n=>{let s=(D.getAttribute("style")??"").replace(ge,"");if(n.every(h=>h.attributeName==="style")){n.some(h=>(h.oldValue??"").replace(ge,"")!==s)&&(S&&(S.repaint=!0),ne.repaint=!0,he.wake());return}Be()&&(ne.visible=!0),Se()});Ve.observe(D,{attributes:!0,attributeOldValue:!0,attributeFilter:["data-open","data-closed","data-ending-style","data-side","style"]});let ft=new ResizeObserver(Se);ft.observe(D);let kt=new IntersectionObserver(([n])=>{ne.visible=n.isIntersecting,Se()});return kt.observe(D),he.add(ne),Se(),()=>{he.remove(ne),D.removeEventListener("pointerdown",Ee),D.removeEventListener("keydown",ke),q.clearRect(0,0,w.width,w.height),Ve.disconnect(),ft.disconnect(),kt.disconnect(),delete D.dataset.glassTone,L=null,clearTimeout(V.timer),un=null,Lt=!1,r=null,x=null,Se()}},setTempo:w=>{m=w,c&&(w?c.dataset.glassTempo=w:delete c.dataset.glassTempo)},refresh:Se}}var to=null;function ws(){if(to)return;let e=document.getElementById("qm-toggle"),t=document.getElementById("qm-panel");if(!e||!t)return;let o=eo(!1,"stretch","top");o.setTempo("quick"),e.setAttribute("data-glass-host",""),t.setAttribute("data-glass-popup",""),t.setAttribute("data-glass-skip","");let m=document.createElement("canvas");m.setAttribute("aria-hidden","true"),m.className="lg-qm-canvas",m.style.cssText="position:absolute;z-index:-1;max-width:none;pointer-events:none;width:0;height:0;",e.prepend(m);let d=document.createElement("canvas");d.setAttribute("aria-hidden","true"),d.className="lg-qm-canvas",d.style.cssText="position:absolute;z-index:-1;max-width:none;pointer-events:none;width:0;height:0;";let l=document.createElement("span");l.setAttribute("aria-hidden","true"),l.setAttribute("data-glass-hold","");let p=document.createElement("span");p.setAttribute("aria-hidden","true"),p.setAttribute("data-glass-card-shadow","");let T=document.createElement("div");T.className="lg-qm-list",T.setAttribute("data-glass-list","");let B=[...t.childNodes];for(let z of B)T.appendChild(z);T.querySelectorAll(".qm-item").forEach((z,H)=>{z.setAttribute("data-glass-item",""),z.style.setProperty("--glass-i",String(H))}),t.append(d,l,p,T);let c=o.setTrigger(m),r=null,x=0,S=()=>{clearTimeout(x),x=0,r?.(),r=null,delete t.dataset.endingStyle},L=()=>{t.classList.contains("open")?(clearTimeout(x),x=0,delete t.dataset.endingStyle,t.dataset.side="bottom",r||(r=o.setPanel(d,l,p)),t.dataset.open=""):"open"in t.dataset&&(delete t.dataset.open,t.dataset.endingStyle="",l.addEventListener("animationend",S,{once:!0}),x=window.setTimeout(S,340))},M=new MutationObserver(L);M.observe(t,{attributes:!0,attributeFilter:["class"]});let I=new MutationObserver(()=>o.refresh());I.observe(document.body,{attributes:!0,attributeFilter:["class"]}),L(),to=()=>{for(clearTimeout(x),M.disconnect(),I.disconnect(),r?.(),r=null,c(),m.remove(),d.remove(),l.remove(),p.remove();T.firstChild;)t.appendChild(T.firstChild);T.remove(),delete t.dataset.open,delete t.dataset.endingStyle,delete t.dataset.side,t.removeAttribute("data-glass-popup"),t.removeAttribute("data-glass-skip"),delete e.dataset.glassReady,delete e.dataset.glassTone,e.removeAttribute("data-glass-host"),to=null}}function vs(){to?.()}var Hn=new Map,So=new WeakMap,ys=!1,Rn=null,Nn=null;function no(){if(ys)return;ys=!0;let e=document.createElement("style");e.id="liquid-glass-popup-styles",e.textContent=gs+`
`+xs,document.head.appendChild(e)}function Ms(){let e=window;return window.matchMedia("(prefers-reduced-motion: reduce)").matches||typeof e.sfReduceMotion=="function"&&e.sfReduceMotion()||document.body.classList.contains("power-save-mode")}function Da(e,t){let o=So.get(e);if(!o){o=new Set,So.set(e,o);for(let m of["value","selectedIndex"]){let d=Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,m);if(!(!d||!d.get||!d.set))try{Object.defineProperty(e,m,{configurable:!0,get(){return d.get.call(this)},set(l){d.set.call(this,l),So.get(e)?.forEach(p=>p())}})}catch{}}}return o.add(t),()=>{o?.delete(t)}}function To(e){if(Hn.has(e)||e.multiple||e.size>1||e.dataset.noLiquidSelect==="true")return;no();let t=eo(!0,"stretch","top");t.setTempo("quick");let o=document.createElement("div");o.className="lg-select-wrap",e.classList.contains("rm-status-filter")&&o.classList.add("lg-select-compact"),e.classList.contains("imp-map-select")&&o.classList.add("lg-select-compact");let m=document.createElement("button");m.type="button",m.className="lg-select-trigger",m.setAttribute("data-glass-host",""),m.setAttribute("aria-haspopup","listbox"),m.setAttribute("aria-expanded","false"),e.getAttribute("aria-label")&&m.setAttribute("aria-label",e.getAttribute("aria-label"));let d=document.createElement("canvas");d.setAttribute("aria-hidden","true"),d.style.cssText="position:absolute;z-index:-1;max-width:none;pointer-events:none;width:0;height:0;";let l=document.createElement("span");l.className="lg-select-value";let p=document.createElementNS("http://www.w3.org/2000/svg","svg");p.setAttribute("aria-hidden","true"),p.setAttribute("viewBox","0 0 24 24"),p.setAttribute("fill","none"),p.setAttribute("stroke","currentColor"),p.setAttribute("stroke-width","2"),p.setAttribute("stroke-linecap","round"),p.setAttribute("stroke-linejoin","round"),p.setAttribute("class","lg-select-chevron"),p.innerHTML='<path d="m6 9 6 6 6-6" />',m.append(d,l,p),o.appendChild(m),e.classList.add("lg-select-native"),e.setAttribute("tabindex","-1"),e.setAttribute("aria-hidden","true"),e.insertAdjacentElement("afterend",o);let T=t.setTrigger(d),B=()=>{let a=e.options[e.selectedIndex];l.textContent=a&&a.textContent?.trim()||"",m.disabled=e.disabled};B();let c=null,r=null,x=!1,S=0,L=-1,M=()=>{if(!c)return;let a=m.getBoundingClientRect(),y=12,F=260,C=window.innerHeight-a.bottom-y-12,$=a.top-y-12,te=C<Math.min(F,160)&&$>C,se=te?"top":"bottom";c.dataset.side=se,c.style.width=`${Math.max(a.width,140)}px`,c.style.left=`${Math.max(8,Math.min(a.left,window.innerWidth-Math.max(a.width,140)-8))}px`;let de=c.querySelector('[role="listbox"]'),G=Math.max(120,Math.min(F,te?$:C));de&&(de.style.maxHeight=`${G}px`),te?(c.style.top="",c.style.bottom=`${window.innerHeight-a.top+y}px`):(c.style.bottom="",c.style.top=`${a.bottom+y}px`)},I=()=>{clearTimeout(S),S=0,r?.(),r=null,c?.remove(),c=null,Rn===z&&(Rn=null)},z=(a=!1)=>{if(!x&&!c||S&&!a||(x=!1,m.setAttribute("aria-expanded","false"),removeEventListener("pointerdown",H,!0),removeEventListener("keydown",P,!0),removeEventListener("resize",M),removeEventListener("scroll",E,!0),!c))return;if(c.style.pointerEvents="none",a||Ms()||c.hasAttribute("data-glass-off")){I();return}delete c.dataset.open,c.dataset.endingStyle="";let y=c.querySelector("[data-glass-hold]");y&&y.addEventListener("animationend",I,{once:!0}),S=window.setTimeout(I,320)},H=a=>{let y=a.target;y&&(m.contains(y)||c?.contains(y)||z())},E=a=>{c&&a.target instanceof Node&&c.contains(a.target)||M()},U=a=>{if(!c)return;let y=[...c.querySelectorAll('[role="option"]')];y.length&&(L=Math.max(0,Math.min(y.length-1,a)),y.forEach((F,C)=>{C===L?(F.dataset.highlighted="",F.scrollIntoView({block:"nearest"})):delete F.dataset.highlighted}))},ie=a=>{let y=e.options[a];if(!y||y.disabled)return;let F=e.selectedIndex!==a;e.selectedIndex=a,B(),F&&e.dispatchEvent(new Event("change",{bubbles:!0})),z(),m.focus()},P=a=>{if(!x||!c)return;let y=[...c.querySelectorAll('[role="option"]')];a.key==="Escape"?(a.preventDefault(),z(),m.focus()):a.key==="ArrowDown"?(a.preventDefault(),U(L+1)):a.key==="ArrowUp"?(a.preventDefault(),U(L-1)):a.key==="Home"?(a.preventDefault(),U(0)):a.key==="End"?(a.preventDefault(),U(y.length-1)):(a.key==="Enter"||a.key===" ")&&(a.preventDefault(),L>=0&&ie(L))},me=()=>{if(e.disabled||!e.options.length)return;Rn&&Rn!==z&&Rn(),c&&I(),x=!0,Rn=z,m.setAttribute("aria-expanded","true");let a=document.createElement("div");a.className="lg-select-popup",a.setAttribute("data-glass-popup",""),a.setAttribute("data-glass-skip",""),Ms()&&a.setAttribute("data-glass-off","");let y=document.createElement("canvas");y.setAttribute("aria-hidden","true"),y.style.cssText="position:absolute;z-index:-1;max-width:none;pointer-events:none;width:0;height:0;";let F=document.createElement("span");F.setAttribute("aria-hidden","true"),F.setAttribute("data-glass-hold","");let C=document.createElement("span");C.setAttribute("aria-hidden","true"),C.setAttribute("data-glass-card-shadow","");let $=document.createElement("div");$.className="lg-select-list",$.setAttribute("role","listbox"),Array.from(e.options).forEach((te,se)=>{let de=document.createElement("div");de.className="lg-select-item",de.setAttribute("role","option"),de.style.setProperty("--glass-i",String(se)),de.textContent=te.textContent?.trim()||"",te.disabled&&(de.dataset.disabled="",de.setAttribute("aria-disabled","true")),se===e.selectedIndex&&(de.dataset.selected="",de.setAttribute("aria-selected","true")),de.addEventListener("pointerenter",()=>U(se)),de.addEventListener("click",G=>{G.preventDefault(),G.stopPropagation(),ie(se)}),$.appendChild(de)}),a.append(y,F,C,$),c=a,document.body.appendChild(a),M(),a.hasAttribute("data-glass-off")||(r=t.setPanel(y,F,C)),a.dataset.open="",L=Math.max(0,e.selectedIndex),U(L),addEventListener("pointerdown",H,!0),addEventListener("keydown",P,!0),addEventListener("resize",M),addEventListener("scroll",E,!0)};m.addEventListener("click",a=>{a.preventDefault(),a.stopPropagation(),x?z():me()}),m.addEventListener("keydown",a=>{(a.key==="ArrowDown"||a.key==="ArrowUp"||a.key==="Enter"||a.key===" ")&&(x||(a.preventDefault(),me()))});let Z=Da(e,B);e.addEventListener("change",B);let oe=new MutationObserver(()=>B());oe.observe(e,{childList:!0,subtree:!0,attributes:!0,characterData:!0});let ue=()=>{Hn.delete(e),z(!0),T(),Z(),e.removeEventListener("change",B),oe.disconnect(),we.disconnect(),o.remove(),e.classList.remove("lg-select-native"),e.removeAttribute("tabindex"),e.removeAttribute("aria-hidden")},we=new MutationObserver(()=>{document.body.contains(e)||ue()});e.parentElement&&we.observe(e.parentElement,{childList:!0}),Hn.set(e,ue)}function Es(){no(),document.querySelectorAll("select").forEach(To),Nn||(Nn=new MutationObserver(e=>{for(let t of e)for(let o of t.addedNodes)o instanceof Element&&(o instanceof HTMLSelectElement?To(o):o.querySelectorAll("select").forEach(To))}),Nn.observe(document.body,{childList:!0,subtree:!0}))}function Ss(){Nn?.disconnect(),Nn=null;for(let[,e]of[...Hn])e();Hn.clear()}function Ts(e,t,o,m,d,l){let p=Math.max(0,Math.min(l,m/2,d/2));e.beginPath(),e.roundRect(t,o,Math.max(m,0),Math.max(d,0),p)}function Ls(e,t){let{x:o,y:m,length:d,height:l,fillEnd:p}=t;Ts(e,o,m-l/2,d,l,l/2),e.fillStyle=t.track,e.fill();let T=Math.max(o+l,p);p<=o||(t.fillOpacity??1)<=0||(e.save(),e.globalAlpha=t.fillOpacity??1,Ts(e,o,m-l/2,T-o,l,l/2),e.fillStyle=t.accent,e.fill(),e.restore())}function Rs(e,t){return{...e,refraction:e.refraction*t,restRefraction:e.restRefraction*t,bevelWidth:e.bevelWidth*t,shadowSoftness:e.shadowSoftness*t,shadowOffset:e.shadowOffset*t}}function oo(e,t,o,m,d){let l=e.x-t;if(m>.9995){let T=e.v+o*l,B=Math.exp(-o*d);e.x=t+(l+T*d)*B,e.v=(e.v-o*T*d)*B}else{let T=o*Math.sqrt(1-m*m),B=(e.v+m*o*l)/T,c=Math.exp(-m*o*d),r=Math.cos(T*d),x=Math.sin(T*d),S=(l*r+B*x)*c;e.x=t+S,e.v=c*T*(B*r-l*x)-m*o*S}let p=Math.abs(e.x-t)<5e-4*Math.max(1,Math.abs(t))&&Math.abs(e.v)<.005;return p&&(e.x=t,e.v=0),!p}var Lo={omega:16,zeta:.6};var qt=(e,t,o)=>e+(t-e)*o,so=e=>Math.max(0,Math.min(1,e)),Ro={refraction:37,restRefraction:6,bevelWidth:62,cornerRadius:126,magnification:0,dispersion:.12,blurCenter:.35,blurEdge:2.2,frostBlur:4,rimIntensity:.55,topReflection:.3,innerShading:.1,causticStrength:.08,shadowOpacity:.12,shadowSoftness:34,shadowOffset:22};function ks(e,t,o,m,d=Ro){let l=Math.max(-.12,Math.min(1.15,e)),p=so(e),T=qt(t.w/2,o.w/2,l),B=qt(t.h/2,o.h/2,l),c=m*(1-p),r=1-c;return{hx:T,hy:B,radius:Math.min(qt(t.h/2,d.cornerRadius,p),Math.min(T,B)-1),bevel:Math.max(qt(t.h*.42,d.bevelWidth,p),2),refract:qt(d.restRefraction,d.refraction,p)*qt(.06,1,r),mag:d.magnification*p,disp:d.dispersion*r,blurCenter:qt(d.blurCenter,d.frostBlur,c),blurEdge:qt(d.blurEdge,d.frostBlur,c),frost:c,rim:d.rimIntensity*qt(.04,1,r),caustic:d.causticStrength*r,inner:d.innerShading*r,topRefl:d.topReflection*r,shadowOpacity:d.shadowOpacity*qt(.55,1,p)*r,shadowSoftness:d.shadowSoftness*qt(.6,1,p),shadowOffset:d.shadowOffset*qt(.5,1,p)}}var Cs={light:{surface:"#dedfe2",track:"#c6c5c9",accent:"#3291FF",accentDeep:"#02458f",frostCenter:"#f9fafc",frostEdge:"#e2e4e9",text:"#1d1d1f",textMuted:"#6e6e75",well:"rgba(0, 0, 0, 0.055)"},dark:{surface:"#17181c",track:"#34353b",accent:"#3291FF",accentDeep:"#02458f",frostCenter:"#2a2c31",frostEdge:"#1c1d21",text:"#f5f5f7",textMuted:"#8d8d95",well:"rgba(255, 255, 255, 0.06)"}};function Bs(e){let t=e.replace("#",""),o=parseInt(t.length===3?t.replace(/./g,"$&$&"):t.slice(0,6),16);return[(o>>16&255)/255,(o>>8&255)/255,(o&255)/255]}var Ga=2.27;function Oa(){return{size:[1,1],unit:1,devicePx:1,blurShift:0,center:[0,0],half:[1,1],radius:1,bevel:1,refract:0,mag:0,disp:0,blurC:.35,blurE:2.2,frost:0,rim:.55,caustic:.08,inner:.1,topRefl:.3,shOp:.12,shSoft:34,shOff:22,stretch:[1,1],shift:[0,0],frostCenter:[.98,.98,.99],frostEdge:[.89,.89,.91],surface:[.87,.87,.89],lensOn:1,lightDir:[0,-1],lightMix:0,light:[0,0,1,0],fgHide:0}}var Ha=new Float32Array([-1,1,0,1,-1,-1,0,0,1,1,1,1,-1,-1,0,0,1,-1,1,0,1,1,1,1]),Na=`#version 300 es
in vec2 aPos;
in vec2 aUv;
out vec2 vUv;
void main() {
  vUv = aUv;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`,Ia=`#version 300 es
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
`,As=["uSize","uUnit","uCenter","uStretch","uHalf","uRadius","uBevel","uRefract","uShift","uMag","uDisp","uBlurC","uBlurE","uBlurShift","uSurface","uTopRefl","uFrostCenter","uFrostEdge","uFrost","uInner","uLightDir","uLightMix","uDevicePx","uRim","uCaustic","uLight","uLensOn","uFgHide","uShSoft","uShOff","uShOp"];function Ps(){let e=document.createElement("canvas");return e.width=2,e.height=2,e}function Fs(e){let t=e.closest("[data-theme]")?.getAttribute("data-theme");return t?t==="dark"?"dark":"light":document.body.classList.contains("light-mode")?"light":"dark"}function ko(e,t){let[o,m,d]=Bs(t);e[0]=o,e[1]=m,e[2]=d}async function za(){let e=document.createElement("canvas"),t=e.getContext("webgl2",{alpha:!0,premultipliedAlpha:!0,antialias:!1,depth:!1,stencil:!1});if(!t)throw new Error("WebGL2 is not available");let o=t,m=0,d=0,l,p=new Float32Array(0),T=!1;function B(){let a=(se,de)=>{let G=o.createShader(se);return o.shaderSource(G,de),o.compileShader(G),G},y=a(o.VERTEX_SHADER,Na),F=a(o.FRAGMENT_SHADER,Ia),C=o.createProgram();if(o.attachShader(C,y),o.attachShader(C,F),o.bindAttribLocation(C,0,"aPos"),o.bindAttribLocation(C,1,"aUv"),o.linkProgram(C),!o.getProgramParameter(C,o.LINK_STATUS)){if(o.isContextLost())return!1;for(let se of[y,F])o.getShaderParameter(se,o.COMPILE_STATUS)||console.warn("[liquid-glass] control shader failed to compile",o.getShaderInfoLog(se));throw new Error("The glass shader did not link")}o.useProgram(C),o.bindBuffer(o.ARRAY_BUFFER,o.createBuffer()),o.bufferData(o.ARRAY_BUFFER,Ha,o.STATIC_DRAW),o.enableVertexAttribArray(0),o.vertexAttribPointer(0,2,o.FLOAT,!1,16,0),o.enableVertexAttribArray(1),o.vertexAttribPointer(1,2,o.FLOAT,!1,16,8);let $=o.getUniformBlockIndex(C,"Lens");o.uniformBlockBinding(C,$,0);let te=o.getActiveUniforms(C,o.getUniformIndices(C,[...As]),o.UNIFORM_OFFSET);return l=Object.fromEntries(As.map((se,de)=>[se,te[de]/4])),p=new Float32Array(o.getActiveUniformBlockParameter(C,$,o.UNIFORM_BLOCK_DATA_SIZE)/4),o.bindBufferBase(o.UNIFORM_BUFFER,0,o.createBuffer()),o.bufferData(o.UNIFORM_BUFFER,p.byteLength,o.DYNAMIC_DRAW),o.uniform1i(o.getUniformLocation(C,"uBack"),0),o.uniform1i(o.getUniformLocation(C,"uFront"),1),o.disable(o.BLEND),o.disable(o.DEPTH_TEST),o.pixelStorei(o.UNPACK_FLIP_Y_WEBGL,!0),o.pixelStorei(o.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!0),o.pixelStorei(o.UNPACK_COLORSPACE_CONVERSION_WEBGL,o.NONE),!0}T=B();function c(a,y,F,C){return o.activeTexture(o.TEXTURE0+y),a?o.bindTexture(o.TEXTURE_2D,a):(a=o.createTexture(),o.bindTexture(o.TEXTURE_2D,a),o.texParameteri(o.TEXTURE_2D,o.TEXTURE_WRAP_S,o.CLAMP_TO_EDGE),o.texParameteri(o.TEXTURE_2D,o.TEXTURE_WRAP_T,o.CLAMP_TO_EDGE),o.texParameteri(o.TEXTURE_2D,o.TEXTURE_MAG_FILTER,o.LINEAR),o.texParameteri(o.TEXTURE_2D,o.TEXTURE_MIN_FILTER,C?o.LINEAR_MIPMAP_LINEAR:o.LINEAR)),o.texImage2D(o.TEXTURE_2D,0,o.RGBA8,o.RGBA,o.UNSIGNED_BYTE,F),C&&o.generateMipmap(o.TEXTURE_2D),a}let r=new Set,x=window.matchMedia("(prefers-reduced-motion: reduce)"),S=0,L=()=>{S||(S=requestAnimationFrame(we))};e.addEventListener("webglcontextlost",a=>{a.preventDefault(),T=!1}),e.addEventListener("webglcontextrestored",()=>{for(let a of r)a.bgTex=a.fgTex=null,a.dirty=!0;m=e.width,d=e.height,T=B(),L()});let M=new IntersectionObserver(a=>{for(let y of a)for(let F of r)F.canvas===y.target&&(F.visible=y.isIntersecting,F.visible&&(F.dirty=!0));L()}),I=()=>{r.forEach(a=>a.dirty=!0),L()};new MutationObserver(I).observe(document.documentElement,{attributes:!0,attributeFilter:["data-theme"],subtree:!0}),new MutationObserver(I).observe(document.documentElement,{attributes:!0,attributeFilter:["class"]});function z(a,y){let F=Math.min(window.devicePixelRatio||1,2),C=Math.max(2,Math.round(y.width*F)),$=Math.max(2,Math.round(y.height*F));if(!(C===a.devW&&$===a.devH&&F===a.dpr)){a.devW=C,a.devH=$,a.dpr=F,a.canvas.width=C,a.canvas.height=$;for(let te of[a.bgCanvas,a.fgCanvas])te.width=C,te.height=$}}let H={x:0,y:0,active:!1,moved:!1,mix:0};window.addEventListener("pointermove",a=>{H.x=a.clientX,H.y=a.clientY,H.active=!0,H.moved=!0,L()},{passive:!0}),window.addEventListener("scroll",()=>{H.moved=!0,L()},{passive:!0,capture:!0}),document.documentElement.addEventListener("pointerleave",()=>{H.active=!1,H.moved=!0,L()});for(let a of["pointerdown","pointerup","pointercancel","pointerout"])window.addEventListener(a,L,{passive:!0,capture:!0});let E={x:0,y:0,over:null,id:-1};window.addEventListener("pointermove",a=>{!Ge.on||a.pointerId!==E.id||(E.x=a.clientX,E.y=a.clientY,E.over=a.target)},{passive:!0,capture:!0}),window.addEventListener("pointerdown",a=>{!Ge.on||a.button!==0||an.has(a)||(E.x=a.clientX,E.y=a.clientY,E.over=a.target,E.id=a.pointerId)},{passive:!0,capture:!0});let U=a=>{if(a.pointerId===E.id){E.id=-1;for(let y of r)y.light.press=!1}};window.addEventListener("pointerup",U,{passive:!0,capture:!0}),window.addEventListener("pointercancel",U,{passive:!0,capture:!0});let ie=a=>{if(a.key!==" "&&a.key!=="Enter")return;let y=a.type==="keydown";if(y&&(!Ge.on||a.repeat))return;let F=document.activeElement;for(let C of r){let $=C.canvas.parentElement,te=y&&!!F&&!!$&&($.contains(F)||F.contains($));te&&!C.light.key&&!C.light.press&&(C.light.x=C.light.y=0),C.light.key=te}L()};window.addEventListener("keydown",ie,!0),window.addEventListener("keyup",ie,!0),window.addEventListener("focusout",()=>{for(let a of r)a.light.key=!1;L()},!0);function P(a,y,F,C){let $=a.light,te=a.u.light;if(!Ge.on&&$.glow.x===0&&te[3]===0)return{changed:!1,moving:!1};if(Ge.on&&a.lensHx>0&&E.id!==-1&&!$.press){let Pe=a.canvas.getBoundingClientRect(),N=Pe.left+a.lensX*y.unit,vt=Pe.top+a.lensY*y.unit,At=a.canvas.parentElement;Math.abs(E.x-N)<=a.lensHx*y.unit&&Math.abs(E.y-vt)<=a.lensHy*y.unit&&At&&E.over instanceof Node&&At.contains(E.over)&&!At.matches(':disabled, [data-disabled], [aria-disabled="true"]')&&($.press=!0,$.x=E.x-N,$.y=E.y-vt)}let se=$.press||$.key,de=Ge.on&&se?Ge.press:0,G=!1;C?($.glow.x=de,$.glow.v=0):G=Ae($.glow,de,se?{omega:2*Math.PI/Math.max(Ge.rise,.01),zeta:Math.min(1,Math.max(.05,1-Ge.riseBounce))}:{omega:2*Math.PI/Math.max(Ge.fade,.01),zeta:1},F);let le=Math.min(1,Math.max(0,$.glow.x)),nt=Fs(a.canvas)==="dark"?Ge.strengthDark:Ge.strength,wt=Math.min(Math.max(Ge.sizeMin,Ge.sizeMax),Math.max(Ge.sizeMin,Ge.size*2*Math.max(a.lensHx,a.lensHy)*y.unit)),Ze=le>0?[$.x/y.unit,$.y/y.unit,wt/y.unit,le*Math.min(1,Math.max(0,nt))]:[0,0,1,0],Ce=Ze[0]!==te[0]||Ze[1]!==te[1]||Ze[2]!==te[2]||Ze[3]!==te[3];if(Ce)for(let Pe=0;Pe<4;Pe++)te[Pe]=Ze[Pe];return{changed:Ce,moving:G}}function me(a,y){let F=a.canvas.getBoundingClientRect(),C=H.x-(F.left+a.lensX*y.unit),$=H.y-(F.top+a.lensY*y.unit),se=Math.hypot(C,$)>.5?Math.round(Math.atan2($,C)*(360/Math.PI)):a.aim,de=y.cursorLight?H.mix:0,G=de===a.u.lightMix&&(de===0||se===a.aim);return se!==a.aim&&(a.aim=se,a.u.lightDir[0]=Math.cos(se*Math.PI/360),a.u.lightDir[1]=Math.sin(se*Math.PI/360)),a.u.lightMix=de,!G}function Z(a){if(!T||!a.bgTex||!a.fgTex)return;(m<a.devW||d<a.devH)&&(m=e.width=Math.max(m,a.devW),d=e.height=Math.max(d,a.devH)),o.viewport(0,d-a.devH,a.devW,a.devH),o.activeTexture(o.TEXTURE0),o.bindTexture(o.TEXTURE_2D,a.bgTex),o.activeTexture(o.TEXTURE1),o.bindTexture(o.TEXTURE_2D,a.fgTex);let y=a.u;p.set(y.size,l.uSize),p[l.uUnit]=y.unit,p[l.uDevicePx]=y.devicePx,p[l.uBlurShift]=y.blurShift,p.set(y.center,l.uCenter),p.set(y.half,l.uHalf),p[l.uRadius]=y.radius,p[l.uBevel]=y.bevel,p[l.uRefract]=y.refract,p[l.uMag]=y.mag,p[l.uDisp]=y.disp,p[l.uBlurC]=y.blurC,p[l.uBlurE]=y.blurE,p[l.uFrost]=y.frost,p[l.uRim]=y.rim,p[l.uCaustic]=y.caustic,p[l.uInner]=y.inner,p[l.uTopRefl]=y.topRefl,p[l.uShOp]=y.shOp,p[l.uShSoft]=y.shSoft,p[l.uShOff]=y.shOff,p.set(y.stretch,l.uStretch),p.set(y.shift,l.uShift),p.set(y.frostCenter,l.uFrostCenter),p.set(y.frostEdge,l.uFrostEdge),p.set(y.surface,l.uSurface),p[l.uLensOn]=y.lensOn,p.set(y.lightDir,l.uLightDir),p[l.uLightMix]=y.lightMix,p.set(y.light,l.uLight),p[l.uFgHide]=y.fgHide,o.bufferSubData(o.UNIFORM_BUFFER,0,p),o.drawArrays(o.TRIANGLES,0,6),a.ctx.clearRect(0,0,a.devW,a.devH),a.ctx.drawImage(e,0,0,a.devW,a.devH,0,0,a.devW,a.devH)}function oe(a,y){let F=performance.now(),C=a.spec();z(a,C);let $=Fs(a.canvas),te=Cs[$],se=a.bgCanvas.getContext("2d"),de=a.fgCanvas.getContext("2d");for(let nt of[se,de])nt.setTransform(1,0,0,1,0,0),nt.clearRect(0,0,a.devW,a.devH),nt.setTransform(a.dpr,0,0,a.dpr,0,0);let G=C.draw(se,de,te,$);T&&(a.bgTex=c(a.bgTex,0,a.bgCanvas,!0),a.fgTex=c(a.fgTex,1,a.fgCanvas,!1));let le=a.u;le.size[0]=a.devW,le.size[1]=a.devH,le.unit=C.unit*a.dpr,le.devicePx=1/(C.unit*a.dpr),le.blurShift=Math.log2(Math.max(C.unit*a.dpr/Ga,.001)),le.center[0]=G.x,le.center[1]=G.y,le.half[0]=Math.max(G.hx,.5),le.half[1]=Math.max(G.hy,.5),le.radius=Math.max(0,Math.min(G.radius,Math.min(G.hx,G.hy)-.5)),le.bevel=Math.max(G.bevel,1),le.refract=G.refract,le.mag=G.mag,le.disp=G.disp,le.blurC=G.blurCenter,le.blurE=G.blurEdge,le.frost=G.frost,le.rim=G.rim,le.caustic=G.caustic,le.inner=G.inner,le.topRefl=G.topRefl,le.shOp=G.shadowOpacity,le.shSoft=G.shadowSoftness,le.shOff=G.shadowOffset,le.stretch[0]=G.stretchX,le.stretch[1]=G.stretchY,le.shift[0]=G.shiftX,le.shift[1]=0,ko(le.frostCenter,G.frostCenter??te.frostCenter),ko(le.frostEdge,G.frostEdge??te.frostEdge),(y||!a.surface)&&(a.surface=getComputedStyle(a.canvas).getPropertyValue("--glass-surface").trim()||te.surface),ko(le.surface,a.surface.startsWith("#")?a.surface:te.surface),le.lensOn=G.visible===!1?0:1,le.fgHide=C.fgUnderLens??0,a.lensX=G.x,a.lensY=G.y,a.lensHx=G.visible===!1?0:G.hx*G.stretchX,a.lensHy=G.visible===!1?0:G.hy*G.stretchY,me(a,C),Z(a),a.renders++,a.renderMs+=performance.now()-F}let ue=0;function we(a){S=0;let y=ue?Math.min((a-ue)/1e3,1/30):1/60;ue=a;let F=H.active?1:0,C=H.mix;H.mix=x.matches?F:H.mix+(F-H.mix)*Math.min(1,y*6),Math.abs(H.mix-F)<.002&&(H.mix=F);let $=H.moved||H.mix!==C;H.moved=!1;let te=H.mix!==F;for(let se of r){let de=se.spec(),G=de.step?.(y,x.matches)??!1;if(G&&(te=!0),!se.visible)continue;let le=P(se,de,y,x.matches);if(le.moving&&(te=!0),G||se.dirty||de.alwaysRender){let nt=se.dirty;se.dirty=!1,oe(se,nt),de.alwaysRender&&(te=!0)}else if($&&se.devW>0){let nt=se.spec();(nt.cursorLight&&me(se,nt)||le.changed)&&Z(se)}else le.changed&&se.devW>0&&Z(se)}te?S=requestAnimationFrame(we):ue=0}return L(),{async createView(a,y){let F={canvas:a,ctx:a.getContext("2d",{willReadFrequently:!1}),spec:y,bgCanvas:Ps(),fgCanvas:Ps(),bgTex:null,fgTex:null,u:Oa(),devW:0,devH:0,dpr:0,dirty:!0,visible:!0,surface:"",lensX:0,lensY:0,aim:9999,lensHx:0,lensHy:0,light:{glow:{x:0,v:0},x:0,y:0,press:!1,key:!1},renders:0,renderMs:0};return r.add(F),M.observe(a),z(F,y()),L(),{invalidate:()=>{F.dirty=!0,L()},stats:()=>({renders:F.renders,ms:F.renderMs}),dispose:()=>{r.delete(F),M.unobserve(a),o.deleteTexture(F.bgTex),o.deleteTexture(F.fgTex)}}}}}var Co=null;function Ds(){return Co??(Co=za()),Co}var Vt={w:137,h:60},wn={w:81,h:51},Gs=(Vt.h-wn.h)/2,_t={x:60,top:50,bottom:130},Ua=28,Bo=1.55,Wa=26,_a=.3,Ao={speed:.11,window:80},In=new Map,Po=new WeakMap;function Xa(){let e=window;return window.matchMedia("(prefers-reduced-motion: reduce)").matches||typeof e.sfReduceMotion=="function"&&e.sfReduceMotion()||document.body.classList.contains("power-save-mode")}function $a(e,t){let o=Po.get(e);if(!o){o=new Set,Po.set(e,o);let m=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,"checked");if(m&&m.get&&m.set)try{Object.defineProperty(e,"checked",{configurable:!0,get(){return m.get.call(this)},set(d){let l=m.get.call(this);m.set.call(this,d),l!==!!d&&Po.get(e)?.forEach(p=>p())}})}catch{}}return o.add(t),()=>{o?.delete(t)}}function qa(e){if(In.has(e))return;let t=e.querySelector('input[type="checkbox"]');if(!t)return;let o=Ua/Vt.h,m=Vt.w*o,d=Vt.h*o,l=Vt.w-wn.w-Gs*2,p=e.style.width,T=e.style.height;e.classList.add("lg-switch"),e.style.width=`${m.toFixed(2)}px`,e.style.height=`${d.toFixed(2)}px`;let B=document.createElement("canvas");B.setAttribute("aria-hidden","true"),B.className="lg-switch-canvas",B.style.left=`${(-_t.x*o).toFixed(2)}px`,B.style.top=`${(-_t.top*o).toFixed(2)}px`,B.style.width=`${((Vt.w+_t.x*2)*o).toFixed(2)}px`,B.style.height=`${((Vt.h+_t.top+_t.bottom)*o).toFixed(2)}px`,e.appendChild(B);let c={pos:{x:t.checked?1:0,v:0},press:{x:0,v:0},pressed:!1,dragPos:null},r=null,x=!1,S=null,L=!1,M=()=>S?.invalidate(),I=()=>{e.classList.toggle("is-checked",t.checked),M()},z=$a(t,I);t.addEventListener("change",I),I(),Ds().then(Z=>L?null:Z.createView(B,()=>({width:(Vt.w+_t.x*2)*o,height:(Vt.h+_t.top+_t.bottom)*o,unit:o,cursorLight:!0,step(oe,ue){let we=c.dragPos??(t.checked?1:0);if(ue||Xa())return c.pos={x:we,v:0},c.press={x:c.pressed?1:0,v:0},!1;let a=c.dragPos===null&&Math.abs(c.pos.x-we)>.08,y=c.dragPos!==null?oo(c.pos,we,40,1,oe):oo(c.pos,we,15,1-_a,oe),F=oo(c.press,c.pressed||a?1:0,Lo.omega,Lo.zeta,oe);return y||F},draw(oe,ue,we){Ls(oe,{x:_t.x*o,y:(_t.top+Vt.h/2)*o,length:m,height:d,fillEnd:(_t.x+Vt.w)*o,track:we.track,accent:we.accent,fillOpacity:so(c.pos.x)});let a=wn.h*Bo/120,y={...Rs(Ro,a),refraction:Wa,cornerRadius:999};return{...ks(c.press.x,wn,{w:wn.w*Bo,h:wn.h*Bo},1,y),x:_t.x+Gs+wn.w/2+c.pos.x*l,y:_t.top+Vt.h/2,stretchX:1,stretchY:1,shiftX:0,frostCenter:"#ffffff",frostEdge:"#e9ebef"}}}))).then(Z=>{if(Z){if(L){Z.dispose();return}S=Z,e.classList.add("lg-switch-ready"),S.invalidate()}}).catch(()=>{});let H=Z=>Z.clientX-e.getBoundingClientRect().left,E=Z=>{if(!(t.disabled||Z.button!==0||r)){try{e.setPointerCapture(Z.pointerId)}catch{}c.pressed=!0,r={id:Z.pointerId,startX:H(Z),startPos:t.checked?1:0,moved:!1,trail:[{x:H(Z),t:Z.timeStamp}]},M()}},U=Z=>{if(!r||Z.pointerId!==r.id)return;let oe=H(Z);for(r.trail.push({x:oe,t:Z.timeStamp});r.trail.length>2&&Z.timeStamp-r.trail[0].t>Ao.window;)r.trail.shift();let ue=oe-r.startX;!r.moved&&Math.abs(ue)<3||(r.moved=!0,c.dragPos=so(r.startPos+ue/(l*o)),M())},ie=Z=>{if(!r||Z.pointerId!==r.id)return;let oe=r;r=null,c.pressed=!1;try{e.releasePointerCapture(Z.pointerId)}catch{}if(Z.type==="pointercancel"){c.dragPos=null,M();return}let ue=oe.trail[0],we=Z.timeStamp-ue.t,a=we>0&&we<=Ao.window*2?(H(Z)-ue.x)/we:0,y=t.checked,F=oe.moved?Math.abs(a)>=Ao.speed?a>0:(c.dragPos??0)>.5:!y;c.dragPos=null,x=!0;let C=$=>{$.preventDefault(),$.stopPropagation()};e.addEventListener("click",C,{capture:!0,once:!0}),setTimeout(()=>{x=!1,e.removeEventListener("click",C,{capture:!0})},50),F!==y&&(t.checked=F,t.dispatchEvent(new Event("change",{bubbles:!0}))),M()},P=Z=>{x&&(Z.preventDefault(),Z.stopPropagation())};e.addEventListener("pointerdown",E),e.addEventListener("pointermove",U),e.addEventListener("pointerup",ie),e.addEventListener("pointercancel",ie),e.addEventListener("click",P,!0);let me=()=>{L=!0,In.delete(e),S?.dispose(),S=null,B.remove(),z(),t.removeEventListener("change",I),e.removeEventListener("pointerdown",E),e.removeEventListener("pointermove",U),e.removeEventListener("pointerup",ie),e.removeEventListener("pointercancel",ie),e.removeEventListener("click",P,!0),e.classList.remove("lg-switch","lg-switch-ready","is-checked"),e.style.width=p,e.style.height=T};In.set(e,me)}function Os(){document.querySelectorAll("label.switch").forEach(qa)}function Hs(){for(let[,e]of[...In])e();In.clear()}var zn=!1;function Is(){return document.body.classList.contains("apple-glass-mode")&&!document.body.classList.contains("power-save-mode")}function zs(){zn||Is()&&(zn=!0,no(),Os(),Es(),ws(),as(),window.dispatchEvent(new CustomEvent("apple-glass:change",{detail:{enabled:!0}})))}function Us(){zn&&(zn=!1,rs(),vs(),Ss(),Hs(),window.dispatchEvent(new CustomEvent("apple-glass:change",{detail:{enabled:!1}})))}function Fo(){Is()?zs():Us()}var Va=window;Va.LiquidGlassApp={enable:zs,disable:Us,sync:Fo,isEnabled:()=>zn};var Ns=()=>{new MutationObserver(()=>Fo()).observe(document.body,{attributes:!0,attributeFilter:["class"]}),Fo()};document.readyState==="loading"?document.addEventListener("DOMContentLoaded",Ns,{once:!0}):Ns();})();
