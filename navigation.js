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

  let activeIndex=-1;
  let retryTimer=0;
  let retryCount=0;
  let lensHandle=null;

  const pageIndex=()=>{
    const page=typeof navTabFor==='function'?navTabFor(currentPage):'home';
    return Math.max(0,items.findIndex(item=>item.dataset.page===page));
  };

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
    }
  }

  // 先把初始選中狀態與 highlight 放好，再掛載 WebGL2 GlassLens
  activeIndex=pageIndex();
  mark(activeIndex);

  if(window.LiquidGlassLens&&typeof window.LiquidGlassLens.mount==='function'){
    lensHandle=window.LiquidGlassLens.mount(nav,{
      isReducedMotion:reduced,
      onHoverChange:()=>{if(typeof haptic==='function')haptic('light');}
    });
  }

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

  // 深淺主題、自適應背景色或省電模式變動時，通知鏡片重取底軌與選中色
  const refreshTheme=()=>{if(lensHandle)lensHandle.refreshTheme();};
  const mo=new MutationObserver(refreshTheme);
  mo.observe(document.body,{attributes:true,attributeFilter:['class']});
  mo.observe(nav,{attributes:true,attributeFilter:['class']});

  window.addEventListener('app:navigate',()=>update(true));
  window.addEventListener('resize',()=>update(false));
  window.addEventListener('load',()=>update(false));
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)update(false);});
  new ResizeObserver(()=>update(false)).observe(nav);
  update(false);
  requestAnimationFrame(()=>update(false));
}
