// Vanilla DOM port of GlassLayer (Buttons + Dialog Panes) from Liquid Glass UI.
// Uses verbatim engine.ts and dom-snapshot.ts constants: hover/press swell, gel pull,
// cursor rim light, press flash, and frosted radial-bend dialog panes.
// MIT — https://github.com/bilalgursen/liquid-glass

import { drawAround, drawDom } from './dom-snapshot'
import {
  DESIGN_HEIGHT,
  PULL,
  SPRINGS,
  clamp,
  cohesionSoftness,
  getGlassEngine,
  lerp,
  mixRgb,
  rgbCss,
  stepSpring,
  surfaceColorOf,
  type GlassView,
  type Rgb,
  type Spring,
} from './engine'

export type GlassMaterial = 'clear' | 'tinted'

export type GlassHostOptions = {
  material?: GlassMaterial
  tint?: number
  darkTint?: number
  blur?: number
  swell?: boolean
  pull?: boolean
  /** Dialog / Card frosted pane mode (GlassDialog PANE constants) */
  pane?: boolean
}

const PRESS_SCALE = 1.08
const HOVER_SCALE = 1.04
const HOVER_GROW = 0.08
const MAX_GROW_PX = 6

const mountedMap = new Map<HTMLElement, () => void>()
const themeRefreshers = new Set<() => void>()
let sharedThemeObserver: MutationObserver | null = null

function subscribeThemeRefresh(fn: () => void): () => void {
  themeRefreshers.add(fn)
  if (!sharedThemeObserver) {
    sharedThemeObserver = new MutationObserver(() => {
      themeRefreshers.forEach((cb) => cb())
    })
    sharedThemeObserver.observe(document.body, { attributes: true, attributeFilter: ['class'] })
  }
  return () => {
    themeRefreshers.delete(fn)
    if (themeRefreshers.size === 0 && sharedThemeObserver) {
      sharedThemeObserver.disconnect()
      sharedThemeObserver = null
    }
  }
}

function isReducedMotion() {
  const w = window as unknown as { sfReduceMotion?: () => boolean }
  return (
    window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
    (typeof w.sfReduceMotion === 'function' && w.sfReduceMotion()) ||
    document.body.classList.contains('power-save-mode')
  )
}

export function mountGlassHost(host: HTMLElement, opts: GlassHostOptions = {}): () => void {
  if (mountedMap.has(host)) return mountedMap.get(host)!
  const engine = getGlassEngine()
  if (!engine) return () => {}

  const material: GlassMaterial = opts.material ?? 'clear'
  const clear = material === 'clear'
  const pane = opts.pane === true
  const swell = pane ? false : (opts.swell ?? true)
  const pullEnabled = pane ? false : (opts.pull ?? true)
  const tint = opts.tint ?? (pane ? 0.6 : clear ? 0.14 : 0)
  const darkTint = opts.darkTint ?? (pane ? 0.6 : 0.1)
  const blur = opts.blur ?? (pane ? 10.25 : 0)

  host.setAttribute('data-glass-host', '')

  const canvas = document.createElement('canvas')
  canvas.setAttribute('aria-hidden', 'true')
  canvas.className = 'lg-host-canvas'
  canvas.style.cssText = 'position:absolute;z-index:-1;max-width:none;pointer-events:none;width:0;height:0;'
  host.prepend(canvas)

  const ctx = canvas.getContext('2d')
  if (!ctx) {
    canvas.remove()
    return () => {}
  }

  let w = 0
  let h = 0
  let corner: number | null = null
  let color: [Rgb, Rgb] = [
    [1, 1, 1],
    [1, 1, 1],
  ]
  let border: [Rgb, Rgb] | null = null
  let borderAlpha = 1
  let surface: Rgb = [0.1, 0.1, 0.12]
  let darkGlass = false
  let colorT = 1
  let sampled = false
  let ready = false
  let unpaintable = false

  const press: Spring = { x: 0, v: 0 }
  const scale: Spring = { x: 1, v: 0 }
  const growX: Spring = { x: 0, v: 0 }
  const growY: Spring = { x: 0, v: 0 }

  let hovered = false
  let pressed = false
  let unstretched = ''
  let unstretchedAt = ''

  const maxScale = () => {
    const m = Math.max(w, h)
    return m > 0 ? 1 + MAX_GROW_PX / m : PRESS_SCALE
  }

  const pageCanvas = document.createElement('canvas')
  let pageCtx: CanvasRenderingContext2D | null = null
  let pageKey = ''
  let pageAt = 0
  let pageStale = true
  let pageFill = ''

  const view: GlassView = {
    canvas,
    ctx,
    host: pullEnabled || swell ? host : undefined,
    dirty: true,
    visible: false,
    pull: pullEnabled && !isReducedMotion(),
    choices: pane,
    step: (dt, still) => {
      if (still || isReducedMotion()) {
        press.x = pressed ? 1 : 0
        press.v = 0
        scale.x = 1
        scale.v = 0
        growX.x = growX.v = 0
        growY.x = growY.v = 0
        view.grow = 1
        colorT = 1
        return false
      }
      const ms = maxScale()
      const targetScale = !swell ? 1 : pressed ? Math.min(PRESS_SCALE, ms) : hovered ? Math.min(HOVER_SCALE, ms) : 1
      const a = stepSpring(press, pressed ? 1 : 0, SPRINGS.press, dt)
      const b = stepSpring(scale, targetScale, SPRINGS.press, dt)
      const c = stepSpring(growX, swell && hovered && !pressed ? 1 : 0, SPRINGS.hoverX, dt)
      const d = stepSpring(growY, swell && hovered && !pressed ? 1 : 0, SPRINGS.hoverY, dt)
      view.grow = scale.x
      const fading = 1 - colorT > 0.004
      colorT = fading ? colorT + (1 - colorT) * Math.min(1, dt * 14) : 1
      return a || b || c || d || fading
    },
    lens: (refresh) => {
      if (refresh) {
        w = host.offsetWidth
        h = host.offsetHeight
        const st = getComputedStyle(host)
        const rStr = st.borderTopLeftRadius
        const px = rStr.endsWith('%') ? (Math.min(w, h) * parseFloat(rStr)) / 100 : parseFloat(rStr) || 0
        corner = px >= Math.min(w, h) / 2 - 0.5 ? null : px

        const s = engine.resolveColor(surfaceColorOf(host.parentElement))
        surface = [s[0], s[1], s[2]]
        const isLightPage = document.body.classList.contains('light-mode')

        if (clear) {
          const isDarkBg = !isLightPage
          if (pane) {
            const tc: Rgb = isDarkBg ? [0.06, 0.06, 0.08] : [1, 1, 1]
            const tone = isDarkBg ? 'dark' : 'light'
            if (host.dataset.glassTone !== tone) host.dataset.glassTone = tone
            darkGlass = isDarkBg
            color = [tc, tc]
            border = isDarkBg
              ? [
                  [1, 1, 1],
                  [1, 1, 1],
                ]
              : [
                  [0, 0, 0],
                  [0, 0, 0],
                ]
            borderAlpha = isDarkBg ? 0.55 : 0.08
          } else {
            // Clear buttons in dark mode use a cool translucent ice-white glass tint so they NEVER turn dead black
            const custom = st.getPropertyValue('--glass-tint').trim()
            const t = custom ? engine.resolveColor(custom) : null
            const tc: Rgb = t ? [t[0], t[1], t[2]] : isDarkBg ? [0.92, 0.94, 1.0] : [1, 1, 1]
            const tone = isDarkBg ? 'dark' : 'light'
            if (host.dataset.glassTone !== tone) host.dataset.glassTone = tone
            darkGlass = isDarkBg
            color = [tc, tc]
            border = isDarkBg
              ? [
                  [1, 1, 1],
                  [1, 1, 1],
                ]
              : [
                  [0, 0, 0],
                  [0, 0, 0],
                ]
            borderAlpha = isDarkBg ? 0.24 : 0.09
          }
          colorT = 1
          sampled = true
          unpaintable = false
        } else {
          const had = 'glassReady' in host.dataset
          const prevTrans = host.style.transition
          host.style.transition = 'none'
          if (had) delete host.dataset.glassReady
          const cur = getComputedStyle(host)
          const fill = engine.resolveColor(cur.backgroundColor)
          const bw = cur.borderTopStyle === 'solid' ? parseFloat(cur.borderTopWidth) || 0 : 0
          const bc = engine.resolveColor(cur.borderTopColor)
          // Support gradient buttons by falling back to vibrant accent color if backgroundImage is a gradient
          let baseRgb: Rgb = [fill[0], fill[1], fill[2]]
          let baseAlpha = fill[3]
          if (cur.backgroundImage !== 'none' && baseAlpha < 0.1) {
            // Extract first rgb/rgba/hex color from linear-gradient if present
            const m = cur.backgroundImage.match(/rgba?\([^)]+\)|#[0-9a-f]{3,8}/i)
            if (m) {
              const g = engine.resolveColor(m[0])
              baseRgb = [g[0], g[1], g[2]]
              baseAlpha = Math.max(g[3], 0.92)
            }
          }
          if (had) {
            host.dataset.glassReady = ''
            void getComputedStyle(host).backgroundColor
          }
          host.style.transition = prevTrans

          const next = mixRgb(surface, baseRgb, baseAlpha)
          const nextBorder: Rgb | null = bw > 0 && bc[3] > 0.02 ? mixRgb(next, [bc[0], bc[1], bc[2]], bc[3]) : null
          unpaintable = baseAlpha < 0.04 && !nextBorder
          const now = sampled ? mixRgb(color[0], color[1], colorT) : next
          const nowBorder = sampled && border ? mixRgb(border[0], border[1], colorT) : (nextBorder ?? next)
          color = [now, next]
          border = nextBorder ? [nowBorder, nextBorder] : null
          colorT = 1
          sampled = true
        }
      }

      if (w < 2 || h < 2 || unpaintable) {
        if (ready) {
          ready = false
          delete host.dataset.glassReady
        }
        return null
      }

      const p = clamp(press.x, -0.12, 1.15)
      const s = Math.max(0.5, scale.x)
      const k = lerp(1, Math.min(PRESS_SCALE, maxScale()), p) / s
      const grow = (h * HOVER_GROW) / s
      const hy = (h / 2) * k + grow * growY.x
      const reach = (w / 2) * k + grow * growX.x
      const px = view.pulled?.sx ?? 1
      const py = view.pulled?.sy ?? 1
      const most = px === 1 && py === 1 ? 0 : Math.max(w, h) <= PULL.smallUntil ? PULL.smallStretchMax : PULL.stretchMax
      const melt = swell ? Math.ceil(cohesionSoftness(h) / 4) + 3 : 0
      const padX = Math.max(8, Math.ceil(reach * (1 + most) - w / 2 + 2), melt)
      const padTop = Math.max(10, Math.ceil(hy * (1 + most) - h / 2 + 2), melt)
      const padBottom = pane ? padTop : Math.max(padTop, Math.round(h * 0.85 + 4))

      const origin = `${padX + w / 2}px ${padTop + h / 2}px`
      const undo = px === 1 && py === 1 ? '' : `${(1 / px).toFixed(6)} ${(1 / py).toFixed(6)}`
      if (undo !== unstretched || (undo && origin !== unstretchedAt)) {
        canvas.style.transformOrigin = unstretchedAt = origin
        canvas.style.scale = unstretched = undo
      }

      const rect = host.getBoundingClientRect()
      const pc = clamp(press.x)
      const unit = h / DESIGN_HEIGHT
      const bevel = lerp(DESIGN_HEIGHT * 0.42, 62, pc)
      const radius = corner === null ? 999 : corner * (hy / (h / 2))
      const useTint = clear ? (darkGlass ? darkTint : tint) : 0

      const paintPage = (back: CanvasRenderingContext2D) => {
        const bw = back.canvas.width
        const bh = back.canvas.height
        const key = `${Math.round(rect.left)},${Math.round(rect.top)},${w},${h},${bw},${bh},${document.body.className}`
        const now = performance.now()
        if (pageStale || key !== pageKey || now - pageAt > 450) {
          pageCanvas.width = bw
          pageCanvas.height = bh
          pageCtx = pageCanvas.getContext('2d')
          if (pageCtx) {
            pageCtx.setTransform(1, 0, 0, 1, 0, 0)
            pageCtx.clearRect(0, 0, bw, bh)
            const dprX = bw / (w + 2 * padX)
            const dprY = bh / (h + padTop + padBottom)
            pageCtx.scale(dprX, dprY)
            pageFill = rgbCss(surface)
            pageCtx.fillStyle = pageFill
            pageCtx.fillRect(0, 0, w + 2 * padX, h + padTop + padBottom)
            const boxL = rect.left - padX
            const boxT = rect.top - padTop
            const boxW = w + 2 * padX
            const boxH = h + padTop + padBottom
            drawDom(pageCtx, document.body, {
              origin: { left: boxL, top: boxT },
              region: { left: boxL, top: boxT, right: boxL + boxW, bottom: boxT + boxH },
              skip: (el) => el === host || host.contains(el) || el.hasAttribute('data-glass-skip'),
              onStale: () => {
                pageStale = true
                view.dirty = true
                engine.wake()
              },
            })
          }
          pageKey = key
          pageAt = now
          pageStale = false
        }
        back.save()
        back.setTransform(1, 0, 0, 1, 0, 0)
        back.drawImage(pageCanvas, 0, 0)
        back.restore()
      }

      return {
        left: -padX,
        top: -padTop,
        width: w + 2 * padX,
        height: h + padTop + padBottom,
        unit,
        cx: padX + w / 2,
        cy: padTop + h / 2,
        hx: reach * px,
        hy: hy * py,
        radius,
        bodyX: 0,
        bevel,
        shadow: pane ? 0 : 0.12 * lerp(0.55, 1, pc),
        shadowSoftness: 34 * lerp(0.6, 1, pc),
        shadowOffset: 22 * lerp(0.5, 1, pc),
        strength: pane ? 1e-4 : 1,
        tune: clear && darkGlass && !pane ? { rim: 1.35, fresnel: 1.35, reflection: 1.25, inner: 1.15 } : undefined,
        color: mixRgb(color[0], color[1], colorT),
        border: border ? mixRgb(border[0], border[1], colorT) : undefined,
        borderAlpha: clear ? borderAlpha : undefined,
        borderWidth: pane ? 0.3 : undefined,
        surface,
        edgeClear: clear ? 0 : 0.25,
        refraction: clear
          ? {
              paint: (back) => paintPage(back),
              refract: pane ? 1 : 22,
              magnify: pane ? 0 : 0.04,
              dispersion: pane ? 0 : 0.12,
              blurCenter: blur,
              blurEdge: pane ? blur * 1.15 : blur + 1.4,
              frost: useTint,
              frostMix: pane ? 0.89 : 1,
              saturation: pane ? 1.5 : 1.25,
              bendMode: pane ? 'radial' : undefined,
              bendDepth: pane ? 0.7 : undefined,
              bendCurve: pane ? 12 : undefined,
            }
          : undefined,
        reflection:
          !pane && clear
            ? {
                height: h,
                paint: (around, reachPx) => {
                  drawAround(
                    around,
                    document.body,
                    {
                      left: rect.left - padX,
                      top: rect.top - padTop,
                      width: w + 2 * padX,
                      height: h + padTop + padBottom,
                    },
                    reachPx,
                    {
                      skip: (el) => el === host || host.contains(el) || el.hasAttribute('data-glass-skip'),
                    },
                  )
                },
              }
            : undefined,
        cursorLight: !pane,
        pointerLight: !pane,
        screenX: rect.left + w / 2,
        screenY: rect.top + h / 2,
      }
    },
    drawn: () => {
      if (ready) return
      ready = true
      host.dataset.glassReady = ''
    },
    lost: () => {
      ready = false
      delete host.dataset.glassReady
    },
  }

  const onEnter = () => {
    if (host.matches(':disabled, [aria-disabled="true"]')) return
    hovered = true
    engine.wake()
  }
  const onLeave = () => {
    hovered = false
    pressed = false
    engine.wake()
  }
  const onDown = (e: PointerEvent) => {
    if (e.button !== 0 || host.matches(':disabled, [aria-disabled="true"]')) return
    pressed = true
    if (!pane) engine.light(view)
    engine.wake()
  }
  const onUp = () => {
    if (!pressed) return
    pressed = false
    engine.wake()
  }

  if (!pane) {
    host.addEventListener('pointerenter', onEnter)
    host.addEventListener('pointerleave', onLeave)
    host.addEventListener('pointerdown', onDown)
    addEventListener('pointerup', onUp)
    addEventListener('pointercancel', onUp)
  }

  const io = new IntersectionObserver(([entry]) => {
    view.visible = entry.isIntersecting
    if (view.visible) {
      pageStale = true
      view.dirty = true
      engine.wake()
    }
  })
  io.observe(host)

  const ro = new ResizeObserver(() => {
    pageStale = true
    view.dirty = true
    engine.wake()
  })
  ro.observe(host)

  const unsubTheme = subscribeThemeRefresh(() => {
    pageStale = true
    view.dirty = true
    if (view.visible) engine.wake()
  })

  engine.add(view)

  const destroy = () => {
    mountedMap.delete(host)
    engine.remove(view)
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    canvas.remove()
    io.disconnect()
    ro.disconnect()
    unsubTheme()
    if (!pane) {
      host.removeEventListener('pointerenter', onEnter)
      host.removeEventListener('pointerleave', onLeave)
      host.removeEventListener('pointerdown', onDown)
      removeEventListener('pointerup', onUp)
      removeEventListener('pointercancel', onUp)
    }
    delete host.dataset.glassReady
    delete host.dataset.glassTone
    host.style.transform = ''
  }

  mountedMap.set(host, destroy)
  return destroy
}

const TINTED_BUTTONS = [
  '.submit-btn',
  '.modal-btn.confirm',
  '.action-btn.primary',
  '.action-btn.warning',
  '.action-btn.danger',
  '.fab-empty-bed',
  '.review-approve-btn',
  '.repair-done-btn',
  '#sw-update-now',
]

const CLEAR_BUTTONS = [
  '.changelog-btn',
  '.home-date',
  '.back-btn',
  '.modal-btn.cancel',
  '.action-btn:not(.primary):not(.warning):not(.danger)',
  '.rc-confirm-action',
  '.rc-date-clickable',
  '.sf-save-action-btn',
  '.feedback-pill',
  '.empty-bed-action',
  '.la-btn',
  '.review-reject-btn',
  '.duty-banner',
]

let modalObserver: MutationObserver | null = null
let domObserver: MutationObserver | null = null
const activeDialogCleanups = new Map<HTMLElement, () => void>()

function syncModalDialogs() {
  document.querySelectorAll<HTMLElement>('.modal-overlay').forEach((overlay) => {
    const card = overlay.querySelector<HTMLElement>('.modal-card')
    if (!card) return
    const isVisible = overlay.classList.contains('visible') || overlay.classList.contains('show')
    if (isVisible) {
      if (!activeDialogCleanups.has(card)) {
        // Mark buttons inside dialog as press-light picks (GlassDialogClose contract)
        card.querySelectorAll<HTMLElement>('.modal-btn, .action-btn').forEach((b) => {
          b.setAttribute('data-glass-pick', '')
        })
        const off = mountGlassHost(card, { material: 'clear', pane: true })
        activeDialogCleanups.set(card, off)
      }
    } else if (activeDialogCleanups.has(card)) {
      activeDialogCleanups.get(card)!()
      activeDialogCleanups.delete(card)
    }
  })
}

export function scanAndMountButtons(root: ParentNode = document) {
  for (const sel of TINTED_BUTTONS) {
    root.querySelectorAll<HTMLElement>(sel).forEach((el) => {
      if (!mountedMap.has(el) && !el.closest('.modal-card') && !el.hasAttribute('data-glass-skip')) {
        mountGlassHost(el, { material: 'tinted', swell: true, pull: true })
      }
    })
  }
  for (const sel of CLEAR_BUTTONS) {
    root.querySelectorAll<HTMLElement>(sel).forEach((el) => {
      if (!mountedMap.has(el) && !el.closest('.modal-card') && !el.hasAttribute('data-glass-skip')) {
        mountGlassHost(el, { material: 'clear', swell: true, pull: true, tint: 0.14, darkTint: 0.1 })
      }
    })
  }
}

export function enableGlassHosts() {
  scanAndMountButtons(document)
  syncModalDialogs()

  if (!modalObserver) {
    modalObserver = new MutationObserver(() => syncModalDialogs())
    document.querySelectorAll('.modal-overlay').forEach((ov) => {
      modalObserver!.observe(ov, { attributes: true, attributeFilter: ['class'] })
    })
  }

  if (!domObserver) {
    domObserver = new MutationObserver((records) => {
      for (const r of records) {
        for (const node of r.addedNodes) {
          if (node instanceof Element) scanAndMountButtons(node)
        }
      }
    })
    domObserver.observe(document.body, { childList: true, subtree: true })
  }
}

export function disableGlassHosts() {
  modalObserver?.disconnect()
  modalObserver = null
  domObserver?.disconnect()
  domObserver = null
  for (const [, off] of [...activeDialogCleanups]) off()
  activeDialogCleanups.clear()
  for (const [, off] of [...mountedMap]) off()
  mountedMap.clear()
}
