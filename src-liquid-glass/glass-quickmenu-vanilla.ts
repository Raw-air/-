// Liquid Glass Dropdown Menu (`opening: 'stretch'`) enhancer for Quick Menu (#qm-toggle -> #qm-panel).
// When Apple Glass Mode is ON, #qm-toggle becomes a WebGL2 glass button and #qm-panel stretches
// out of it on a gooey liquid glass neck with staggered item entrance, then retracts on close.
// MIT — https://github.com/bilalgursen/liquid-glass

import { createMorph } from './glass-popup-core'

let cleanup: (() => void) | null = null

export function enableGlassQuickMenu() {
  if (cleanup) return
  const toggle = document.getElementById('qm-toggle')
  const panel = document.getElementById('qm-panel-gooey-off') /* 停用：改由 liquid-motion.js 做合成器動畫 */
  if (!toggle || !panel) return

  const morph = createMorph(false, 'stretch', 'top')
  morph.setTempo('quick')

  toggle.setAttribute('data-glass-host', '')
  panel.setAttribute('data-glass-popup', '')
  panel.setAttribute('data-glass-skip', '')

  const triggerCanvas = document.createElement('canvas')
  triggerCanvas.setAttribute('aria-hidden', 'true')
  triggerCanvas.className = 'lg-qm-canvas'
  triggerCanvas.style.cssText = 'position:absolute;z-index:-1;max-width:none;pointer-events:none;width:0;height:0;'
  toggle.prepend(triggerCanvas)

  const panelCanvas = document.createElement('canvas')
  panelCanvas.setAttribute('aria-hidden', 'true')
  panelCanvas.className = 'lg-qm-canvas'
  panelCanvas.style.cssText = 'position:absolute;z-index:-1;max-width:none;pointer-events:none;width:0;height:0;'

  const holdEl = document.createElement('span')
  holdEl.setAttribute('aria-hidden', 'true')
  holdEl.setAttribute('data-glass-hold', '')

  const shadowEl = document.createElement('span')
  shadowEl.setAttribute('aria-hidden', 'true')
  shadowEl.setAttribute('data-glass-card-shadow', '')

  const list = document.createElement('div')
  list.className = 'lg-qm-list'
  list.setAttribute('data-glass-list', '')
  const originalChildren = [...panel.childNodes]
  for (const child of originalChildren) list.appendChild(child)
  list.querySelectorAll<HTMLElement>('.qm-item').forEach((item, i) => {
    item.setAttribute('data-glass-item', '')
    item.style.setProperty('--glass-i', String(i))
  })
  panel.append(panelCanvas, holdEl, shadowEl, list)

  let offTrigger: (() => void) | null = null
  let offPanel: (() => void) | null = null
  let closeTimer = 0

  const toggleIo = new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting) {
      if (!offTrigger) offTrigger = morph.setTrigger(triggerCanvas)
    } else if (offTrigger && !panel.classList.contains('open')) {
      offTrigger()
      offTrigger = null
    }
  })
  toggleIo.observe(toggle)

  const unmountPanel = () => {
    clearTimeout(closeTimer)
    closeTimer = 0
    offPanel?.()
    offPanel = null
    delete panel.dataset.endingStyle
  }

  const syncOpenState = () => {
    const open = panel.classList.contains('open')
    if (open) {
      clearTimeout(closeTimer)
      closeTimer = 0
      delete panel.dataset.endingStyle
      panel.dataset.side = 'bottom'
      if (!offTrigger) offTrigger = morph.setTrigger(triggerCanvas)
      if (!offPanel) {
        offPanel = morph.setPanel(panelCanvas, holdEl, shadowEl)
      }
      panel.dataset.open = ''
    } else if ('open' in panel.dataset) {
      delete panel.dataset.open
      panel.dataset.endingStyle = ''
      holdEl.addEventListener('animationend', unmountPanel, { once: true })
      closeTimer = window.setTimeout(unmountPanel, 340)
    }
  }

  const mo = new MutationObserver(syncOpenState)
  mo.observe(panel, { attributes: true, attributeFilter: ['class'] })
  const themeMo = new MutationObserver(() => morph.refresh())
  themeMo.observe(document.body, { attributes: true, attributeFilter: ['class'] })
  syncOpenState()

  cleanup = () => {
    clearTimeout(closeTimer)
    mo.disconnect()
    themeMo.disconnect()
    toggleIo.disconnect()
    offPanel?.()
    offPanel = null
    offTrigger?.()
    offTrigger = null
    triggerCanvas.remove()
    panelCanvas.remove()
    holdEl.remove()
    shadowEl.remove()
    while (list.firstChild) panel.appendChild(list.firstChild)
    list.remove()
    delete panel.dataset.open
    delete panel.dataset.endingStyle
    delete panel.dataset.side
    panel.removeAttribute('data-glass-popup')
    panel.removeAttribute('data-glass-skip')
    delete toggle.dataset.glassReady
    delete toggle.dataset.glassTone
    toggle.removeAttribute('data-glass-host')
    cleanup = null
  }
}

export function disableGlassQuickMenu() {
  cleanup?.()
}
