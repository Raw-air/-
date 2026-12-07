// Vanilla DOM adapter for Liquid Glass UI Select (https://liquidglass.onemorethink.dev/docs/select).
// Opt-in via Apple Glass Mode: upgrades every <select> into a WebGL2 gooey liquid glass dropdown
// when enabled, and cleanly restores native <select> elements when disabled.
// MIT — https://github.com/bilalgursen/liquid-glass

import { GLASS_BASE_CSS, POPUP_CSS, createMorph } from './glass-popup-core'

const activeSelects = new Map<HTMLSelectElement, () => void>()
const hookedSelectProps = new WeakMap<HTMLSelectElement, Set<() => void>>()
let stylesInjected = false
let activeClose: (() => void) | null = null
let bodyObserver: MutationObserver | null = null

export function injectGlassBaseStyles() {
  if (stylesInjected) return
  stylesInjected = true
  const style = document.createElement('style')
  style.id = 'liquid-glass-popup-styles'
  style.textContent = GLASS_BASE_CSS + '\n' + POPUP_CSS
  document.head.appendChild(style)
}

function isPowerSaveOrReduced() {
  const w = window as unknown as { sfReduceMotion?: () => boolean }
  return (
    window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
    (typeof w.sfReduceMotion === 'function' && w.sfReduceMotion()) ||
    document.body.classList.contains('power-save-mode')
  )
}

function subscribeSelectProp(select: HTMLSelectElement, cb: () => void): () => void {
  let set = hookedSelectProps.get(select)
  if (!set) {
    set = new Set()
    hookedSelectProps.set(select, set)
    for (const prop of ['value', 'selectedIndex'] as const) {
      const desc = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, prop)
      if (!desc || !desc.get || !desc.set) continue
      try {
        Object.defineProperty(select, prop, {
          configurable: true,
          get() {
            return desc.get!.call(this)
          },
          set(val: unknown) {
            desc.set!.call(this, val)
            hookedSelectProps.get(select)?.forEach((fn) => fn())
          },
        })
      } catch {
        // ignore
      }
    }
  }
  set.add(cb)
  return () => {
    set?.delete(cb)
  }
}

export function upgradeSelect(select: HTMLSelectElement) {
  if (activeSelects.has(select)) return
  if (select.multiple || select.size > 1) return
  if (select.dataset.noLiquidSelect === 'true') return
  injectGlassBaseStyles()

  const morph = createMorph(true, 'stretch', 'top')
  morph.setTempo('quick')

  const wrap = document.createElement('div')
  wrap.className = 'lg-select-wrap'
  if (select.classList.contains('rm-status-filter')) wrap.classList.add('lg-select-compact')
  if (select.classList.contains('imp-map-select')) wrap.classList.add('lg-select-compact')

  const trigger = document.createElement('button')
  trigger.type = 'button'
  trigger.className = 'lg-select-trigger'
  trigger.setAttribute('data-glass-host', '')
  trigger.setAttribute('aria-haspopup', 'listbox')
  trigger.setAttribute('aria-expanded', 'false')
  if (select.getAttribute('aria-label')) {
    trigger.setAttribute('aria-label', select.getAttribute('aria-label')!)
  }

  const triggerCanvas = document.createElement('canvas')
  triggerCanvas.setAttribute('aria-hidden', 'true')
  triggerCanvas.style.cssText = 'position:absolute;z-index:-1;max-width:none;pointer-events:none;width:0;height:0;'

  const valueSpan = document.createElement('span')
  valueSpan.className = 'lg-select-value'

  const chevron = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  chevron.setAttribute('aria-hidden', 'true')
  chevron.setAttribute('viewBox', '0 0 24 24')
  chevron.setAttribute('fill', 'none')
  chevron.setAttribute('stroke', 'currentColor')
  chevron.setAttribute('stroke-width', '2')
  chevron.setAttribute('stroke-linecap', 'round')
  chevron.setAttribute('stroke-linejoin', 'round')
  chevron.setAttribute('class', 'lg-select-chevron')
  chevron.innerHTML = '<path d="m6 9 6 6 6-6" />'

  trigger.append(triggerCanvas, valueSpan, chevron)
  wrap.appendChild(trigger)

  select.classList.add('lg-select-native')
  select.setAttribute('tabindex', '-1')
  select.setAttribute('aria-hidden', 'true')
  select.insertAdjacentElement('afterend', wrap)

  let cleanupTrigger: (() => void) | null = null
  const triggerIo = new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting) {
      if (!cleanupTrigger) cleanupTrigger = morph.setTrigger(triggerCanvas)
    } else if (cleanupTrigger && !isOpen) {
      cleanupTrigger()
      cleanupTrigger = null
    }
  })
  triggerIo.observe(trigger)

  const syncLabel = () => {
    const opt = select.options[select.selectedIndex]
    valueSpan.textContent = opt ? opt.textContent?.trim() || '' : ''
    trigger.disabled = select.disabled
  }
  syncLabel()

  let popupEl: HTMLDivElement | null = null
  let cleanupPanel: (() => void) | null = null
  let isOpen = false
  let closingTimer = 0
  let highlightedIdx = -1

  const positionPopup = () => {
    if (!popupEl) return
    const rect = trigger.getBoundingClientRect()
    const gap = 12
    const maxH = 260
    const spaceBelow = window.innerHeight - rect.bottom - gap - 12
    const spaceAbove = rect.top - gap - 12
    const openAbove = spaceBelow < Math.min(maxH, 160) && spaceAbove > spaceBelow
    const side = openAbove ? 'top' : 'bottom'

    popupEl.dataset.side = side
    popupEl.style.width = `${Math.max(rect.width, 140)}px`
    popupEl.style.left = `${Math.max(8, Math.min(rect.left, window.innerWidth - Math.max(rect.width, 140) - 8))}px`

    const listEl = popupEl.querySelector<HTMLElement>('[role="listbox"]')
    const availH = Math.max(120, Math.min(maxH, openAbove ? spaceAbove : spaceBelow))
    if (listEl) listEl.style.maxHeight = `${availH}px`

    if (openAbove) {
      popupEl.style.top = ''
      popupEl.style.bottom = `${window.innerHeight - rect.top + gap}px`
    } else {
      popupEl.style.bottom = ''
      popupEl.style.top = `${rect.bottom + gap}px`
    }
  }

  const finishUnmount = () => {
    clearTimeout(closingTimer)
    closingTimer = 0
    cleanupPanel?.()
    cleanupPanel = null
    popupEl?.remove()
    popupEl = null
    if (activeClose === closePopup) activeClose = null
  }

  const closePopup = (immediate = false) => {
    if (!isOpen && !popupEl) return
    if (closingTimer && !immediate) return
    isOpen = false
    trigger.setAttribute('aria-expanded', 'false')
    removeEventListener('pointerdown', onOutsidePointer, true)
    removeEventListener('keydown', onGlobalKey, true)
    removeEventListener('resize', positionPopup)
    removeEventListener('scroll', onScroll, true)

    if (!popupEl) return
    popupEl.style.pointerEvents = 'none'
    if (immediate || isPowerSaveOrReduced() || popupEl.hasAttribute('data-glass-off')) {
      finishUnmount()
      return
    }
    delete popupEl.dataset.open
    popupEl.dataset.endingStyle = ''
    const hold = popupEl.querySelector<HTMLElement>('[data-glass-hold]')
    if (hold) {
      hold.addEventListener('animationend', finishUnmount, { once: true })
    }
    closingTimer = window.setTimeout(finishUnmount, 320)
  }

  const onOutsidePointer = (e: PointerEvent) => {
    const t = e.target as Node | null
    if (!t) return
    if (trigger.contains(t) || popupEl?.contains(t)) return
    closePopup()
  }

  const onScroll = (e: Event) => {
    if (popupEl && e.target instanceof Node && popupEl.contains(e.target)) return
    positionPopup()
  }

  const updateHighlight = (idx: number) => {
    if (!popupEl) return
    const items = [...popupEl.querySelectorAll<HTMLElement>('[role="option"]')]
    if (!items.length) return
    highlightedIdx = Math.max(0, Math.min(items.length - 1, idx))
    items.forEach((el, i) => {
      if (i === highlightedIdx) {
        el.dataset.highlighted = ''
        el.scrollIntoView({ block: 'nearest' })
      } else {
        delete el.dataset.highlighted
      }
    })
  }

  const selectIndex = (idx: number) => {
    const opt = select.options[idx]
    if (!opt || opt.disabled) return
    const changed = select.selectedIndex !== idx
    select.selectedIndex = idx
    syncLabel()
    if (changed) {
      select.dispatchEvent(new Event('change', { bubbles: true }))
    }
    closePopup()
    trigger.focus()
  }

  const onGlobalKey = (e: KeyboardEvent) => {
    if (!isOpen || !popupEl) return
    const items = [...popupEl.querySelectorAll<HTMLElement>('[role="option"]')]
    if (e.key === 'Escape') {
      e.preventDefault()
      closePopup()
      trigger.focus()
    } else if (e.key === 'ArrowDown') {
      e.preventDefault()
      updateHighlight(highlightedIdx + 1)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      updateHighlight(highlightedIdx - 1)
    } else if (e.key === 'Home') {
      e.preventDefault()
      updateHighlight(0)
    } else if (e.key === 'End') {
      e.preventDefault()
      updateHighlight(items.length - 1)
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      if (highlightedIdx >= 0) selectIndex(highlightedIdx)
    }
  }

  const openPopup = () => {
    if (select.disabled || !select.options.length) return
    if (activeClose && activeClose !== closePopup) activeClose()
    if (popupEl) finishUnmount()
    if (!cleanupTrigger) cleanupTrigger = morph.setTrigger(triggerCanvas)

    isOpen = true
    activeClose = closePopup
    trigger.setAttribute('aria-expanded', 'true')

    const popup = document.createElement('div')
    popup.className = 'lg-select-popup'
    popup.setAttribute('data-glass-popup', '')
    popup.setAttribute('data-glass-skip', '')
    if (isPowerSaveOrReduced()) popup.setAttribute('data-glass-off', '')

    const panelCanvas = document.createElement('canvas')
    panelCanvas.setAttribute('aria-hidden', 'true')
    panelCanvas.style.cssText = 'position:absolute;z-index:-1;max-width:none;pointer-events:none;width:0;height:0;'

    const holdEl = document.createElement('span')
    holdEl.setAttribute('aria-hidden', 'true')
    holdEl.setAttribute('data-glass-hold', '')

    const shadowEl = document.createElement('span')
    shadowEl.setAttribute('aria-hidden', 'true')
    shadowEl.setAttribute('data-glass-card-shadow', '')

    const list = document.createElement('div')
    list.className = 'lg-select-list'
    list.setAttribute('role', 'listbox')

    Array.from(select.options).forEach((opt, i) => {
      const item = document.createElement('div')
      item.className = 'lg-select-item'
      item.setAttribute('role', 'option')
      item.style.setProperty('--glass-i', String(i))
      item.textContent = opt.textContent?.trim() || ''
      if (opt.disabled) {
        item.dataset.disabled = ''
        item.setAttribute('aria-disabled', 'true')
      }
      if (i === select.selectedIndex) {
        item.dataset.selected = ''
        item.setAttribute('aria-selected', 'true')
      }
      item.addEventListener('pointerenter', () => updateHighlight(i))
      item.addEventListener('click', (ev) => {
        ev.preventDefault()
        ev.stopPropagation()
        selectIndex(i)
      })
      list.appendChild(item)
    })

    popup.append(panelCanvas, holdEl, shadowEl, list)
    popupEl = popup
    document.body.appendChild(popup)
    positionPopup()

    if (!popup.hasAttribute('data-glass-off')) {
      cleanupPanel = morph.setPanel(panelCanvas, holdEl, shadowEl)
    }

    popup.dataset.open = ''
    highlightedIdx = Math.max(0, select.selectedIndex)
    updateHighlight(highlightedIdx)

    addEventListener('pointerdown', onOutsidePointer, true)
    addEventListener('keydown', onGlobalKey, true)
    addEventListener('resize', positionPopup)
    addEventListener('scroll', onScroll, true)
  }

  trigger.addEventListener('click', (e) => {
    e.preventDefault()
    e.stopPropagation()
    if (isOpen) closePopup()
    else openPopup()
  })

  trigger.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Enter' || e.key === ' ') {
      if (!isOpen) {
        e.preventDefault()
        openPopup()
      }
    }
  })

  const unsubProps = subscribeSelectProp(select, syncLabel)
  select.addEventListener('change', syncLabel)

  const optObserver = new MutationObserver(() => syncLabel())
  optObserver.observe(select, { childList: true, subtree: true, attributes: true, characterData: true })

  const destroy = () => {
    activeSelects.delete(select)
    closePopup(true)
    triggerIo.disconnect()
    cleanupTrigger?.()
    cleanupTrigger = null
    unsubProps()
    select.removeEventListener('change', syncLabel)
    optObserver.disconnect()
    detachObserver.disconnect()
    wrap.remove()
    select.classList.remove('lg-select-native')
    select.removeAttribute('tabindex')
    select.removeAttribute('aria-hidden')
  }

  const detachObserver = new MutationObserver(() => {
    if (!document.body.contains(select)) destroy()
  })
  if (select.parentElement) {
    detachObserver.observe(select.parentElement, { childList: true })
  }

  activeSelects.set(select, destroy)
}

export function enableLiquidSelects() {
  injectGlassBaseStyles()
  document.querySelectorAll<HTMLSelectElement>('select').forEach(upgradeSelect)
  if (!bodyObserver) {
    bodyObserver = new MutationObserver((records) => {
      for (const r of records) {
        for (const node of r.addedNodes) {
          if (!(node instanceof Element)) continue
          if (node instanceof HTMLSelectElement) upgradeSelect(node)
          else node.querySelectorAll<HTMLSelectElement>('select').forEach(upgradeSelect)
        }
      }
    })
    bodyObserver.observe(document.body, { childList: true, subtree: true })
  }
}

export function disableLiquidSelects() {
  bodyObserver?.disconnect()
  bodyObserver = null
  for (const [, destroy] of [...activeSelects]) destroy()
  activeSelects.clear()
}
