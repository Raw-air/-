const _navOriginalIcons=new Map(Array.from(document.querySelectorAll('.nav-item'),item=>[item.dataset.page,item.querySelector('.nav-icon').innerHTML]));

function setupNav(){
  const nav=document.querySelector('.bottom-nav');
  if(!nav)return;
  nav.classList.add('liquid-nav');
  nav.setAttribute('role','tablist');
  nav.setAttribute('aria-label','主要導覽');
  nav.setAttribute('data-glass-host','');

  const items=Array.from(nav.querySelectorAll('.nav-item'));
  for(const item of items){
    item.setAttribute('role','tab');
    const iconEl=item.querySelector('.nav-icon');
    if(iconEl&&_navOriginalIcons.has(item.dataset.page)){
      iconEl.innerHTML=_navOriginalIcons.get(item.dataset.page);
    }
  }

  // 靜止時的選中圓角膠囊 (GlassLens 契約：掛在目前選中的 tab 裡)
  const highlight=document.createElement('span');
  highlight.className='glass-tab-highlight';
  highlight.setAttribute('aria-hidden','true');
  highlight.setAttribute('data-glass-highlight','');

  const reduced=()=>(
    (window.sfReduceMotion?window.sfReduceMotion():matchMedia('(prefers-reduced-motion: reduce)').matches)
    || document.body.classList.contains('power-save-mode')
  );
  const appleGlassOn=()=>document.body.classList.contains('apple-glass-mode')&&!document.body.classList.contains('power-save-mode');

  let activeIndex=-1;
  let retryTimer=0;
  let retryCount=0;
  let lensHandle=null;

  // 輕量模式（未開蘋果質感模式）下的拖曳支援：純追蹤位置 + 換頁，完全不啟動 WebGL2
  let liteDrag=null;
  let suppressClick=false;

  const pageIndex=()=>{
    const page=typeof navTabFor==='function'?navTabFor(currentPage):'home';
    return Math.max(0,items.findIndex(item=>item.dataset.page===page));
  };

  function setCssLensXFor(i){
    const el=items[i];
    if(!el)return;
    const a=nav.getBoundingClientRect();
    const b=el.getBoundingClientRect();
    if(b.width>=2)nav.style.setProperty('--lens-x',(b.left-a.left).toFixed(1)+'px');
  }

  function mark(i){
    for(const [k,item] of items.entries()){
      const selected=k===i;
      item.classList.toggle('active',selected);
      item.setAttribute('aria-selected',selected?'true':'false');
      if(selected){
        item.setAttribute('aria-current','page');
        if(highlight.parentElement!==item)item.prepend(highlight);
      }else{
        item.removeAttribute('aria-current');
      }
    }
  }

  function syncLensEngine(){
    const want=appleGlassOn()&&window.LiquidGlassLens&&typeof window.LiquidGlassLens.mount==='function';
    if(want&&!lensHandle){
      lensHandle=window.LiquidGlassLens.mount(nav,{
        isReducedMotion:reduced,
        onHoverChange:()=>{if(typeof haptic==='function')haptic('light');}
      });
      lensHandle.sync(false);
    }else if(!want&&lensHandle){
      lensHandle.destroy();
      lensHandle=null;
      setCssLensXFor(activeIndex);
    }
  }

  function update(slide){
    const w=nav.clientWidth;
    if(w<120){
      clearTimeout(retryTimer);
      const hidden=document.documentElement.classList.contains('tablet-mode')||getComputedStyle(nav).display==='none';
      if(hidden||retryCount>=20){retryCount=0;return;}
      retryCount++;
      retryTimer=setTimeout(()=>update(false),120);
      return;
    }
    retryCount=0;
    const next=pageIndex();
    const changed=activeIndex!==-1&&activeIndex!==next;
    activeIndex=next;
    mark(next);
    if(lensHandle){
      lensHandle.sync(slide!==false&&changed);
    }else{
      setCssLensXFor(next);
    }
  }

  // 先把初始選中狀態放好，僅在開啟「蘋果質感模式」時才掛載 WebGL2 GlassLens
  activeIndex=pageIndex();
  mark(activeIndex);
  syncLensEngine();

  // 輕量模式下的左右拖曳切換（開啟蘋果質感時由 WebGL2 GlassLens 接手）
  const slotAtClientX=cx=>{
    const a=nav.getBoundingClientRect();
    const rel=cx-a.left;
    let best=0,dist=Infinity;
    for(let i=0;i<items.length;i++){
      const r=items[i].getBoundingClientRect();
      const d=Math.abs((r.left-a.left+r.width/2)-rel);
      if(d<dist){dist=d;best=i;}
    }
    return best;
  };
  nav.addEventListener('pointerdown',e=>{
    if(lensHandle||e.button!==0||liteDrag)return;
    const pressed=e.target.closest('.nav-item');
    if(!pressed)return;
    liteDrag={id:e.pointerId,startX:e.clientX,moved:false,hover:activeIndex};
  });
  document.addEventListener('pointermove',e=>{
    if(!liteDrag||e.pointerId!==liteDrag.id)return;
    if(!liteDrag.moved&&Math.abs(e.clientX-liteDrag.startX)<4)return;
    liteDrag.moved=true;
    const a=nav.getBoundingClientRect();
    const first=items[0].getBoundingClientRect(),last=items[items.length-1].getBoundingClientRect();
    const minX=first.left-a.left,maxX=last.left-a.left;
    const x=Math.max(minX,Math.min(maxX,e.clientX-a.left-first.width/2));
    nav.style.setProperty('--lens-x',x.toFixed(1)+'px');
    const h=slotAtClientX(e.clientX);
    if(h!==liteDrag.hover){liteDrag.hover=h;if(typeof haptic==='function')haptic('light');mark(h);}
  });
  const endLiteDrag=(e,cancelled)=>{
    if(!liteDrag||e.pointerId!==liteDrag.id)return;
    const d=liteDrag;liteDrag=null;
    if(!d.moved)return;
    suppressClick=true;setTimeout(()=>suppressClick=false,0);
    const target=cancelled?activeIndex:slotAtClientX(e.clientX);
    if(target!==activeIndex)navigateTo(items[target].dataset.page);
    update(false);
  };
  document.addEventListener('pointerup',e=>endLiteDrag(e,false));
  document.addEventListener('pointercancel',e=>endLiteDrag(e,true));
  nav.addEventListener('click',e=>{if(suppressClick){e.preventDefault();e.stopImmediatePropagation();}},true);

  items.forEach(item=>{
    item.addEventListener('click',()=>{
      navigateTo(item.dataset.page);
      update(true);
    });
  });

  nav.addEventListener('keydown',e=>{
    if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
    e.preventDefault();
    let i=items.indexOf(document.activeElement);
    if(i<0)i=activeIndex;
    i=e.key==='Home'?0:e.key==='End'?items.length-1:(i+(e.key==='ArrowRight'?1:items.length-1))%items.length;
    items[i].focus();
    items[i].click();
  });

  // 深淺主題、自適應背景色、省電模式或蘋果質感模式變動時同步狀態
  const onClassChange=()=>{
    syncLensEngine();
    if(lensHandle)lensHandle.refreshTheme();
  };
  const mo=new MutationObserver(onClassChange);
  mo.observe(document.body,{attributes:true,attributeFilter:['class']});
  mo.observe(nav,{attributes:true,attributeFilter:['class']});
  window.addEventListener('apple-glass:change',onClassChange);

  window.addEventListener('app:navigate',()=>update(true));
  window.addEventListener('resize',()=>update(false));
  window.addEventListener('load',()=>update(false));
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)update(false);});
  new ResizeObserver(()=>update(false)).observe(nav);
  update(false);
  requestAnimationFrame(()=>update(false));
}
