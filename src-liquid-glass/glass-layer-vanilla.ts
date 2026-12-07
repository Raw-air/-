// High-performance vanilla DOM port of GlassButton (GlassLayer) from Liquid Glass UI.
// Performance-first architecture for mobile phones:
//   - Uses pure-GPU `tinted` WebGL2 glass (ZERO main-thread `drawDom` / `drawAround` walks!)
//   - Only mounts on key hero & primary CTA buttons (never 50+ list/card buttons)
//   - Lazy-activates via IntersectionObserver so off-screen/other-tab buttons cost 0 GPU
//   - Disables hover cursorLight on touchscreens (`pointer: coarse`) to stay 100% idle at rest
// MIT — https://github.com/bilalgursen/liquid-glass

import {
  DESIGN_HEIGHT,
  PULL,
  SPRINGS,
  clamp,
  cohesionSoftness,
  getGlassEngine,
  lerp,
  mixRgb,
  stepSpring,
  surfaceColorOf,
  type GlassView,
  type Rgb,
  type Spring,
} from './engine'

export type GlassHostOptions = {
  swell?: boolean
  pull?: boolean
}

const PRESS_SCALE = 1.07
const HOVER_SCALE = 1.035
const HOVER_GROW = 0.06
const MAX_GROW_PX = 5

const mountedMap = new Map<HTMLElement, () => void>()
const themeRefreshers = new Set<() => void>()
let sharedThemeObserver: MutationObserver | null = null

const isCoarsePointer = () => window.matchMedia('(pointer: coarse)').matches

function isReducedMotion() {
  const w = window as unknown as { sfReduceMotion?: () => boolean }
  return (
    window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
    (typeof w.sfReduceMotion === 'function' && w.sfReduceMotion()) ||
    document.body.classList.contains('power-save-mode')
  )
}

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

export function mountGlassHost(host: HTMLElement, opts: GlassHostOptions = {}): () => void {
  if (mountedMap.has(host)) return mountedMap.get(host)!
  const engine = getGlassEngine()
  if (!engine) return () => {}

  const swell = opts.swell ?? true
  const pullEnabled = opts.pull ?? true
  const coarse = isCoarsePointer()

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
    [0.2, 0.2, 0.24],
    [0.2, 0.2, 0.24],
  ]
  let border: [Rgb, Rgb] | null = null
  let surface: Rgb = [0.09, 0.09, 0.11]
  let ready = false
  let unpaintable = false
  let addedToEngine = false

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

  const view: GlassView = {
    canvas,
    ctx,
    host: pullEnabled || swell ? host : undefined,
    dirty: true,
    visible: false,
    pull: pullEnabled && !isReducedMotion(),
    step: (dt, still) => {
      if (still || isReducedMotion()) {
        press.x = pressed ? 1 : 0
        press.v = 0
        scale.x = 1
        scale.v = 0
        growX.x = growX.v = 0
        growY.x = growY.v = 0
        view.grow = 1
        return false
      }
      const ms = maxScale()
      const targetScale = !swell ? 1 : pressed ? Math.min(PRESS_SCALE, ms) : hovered ? Math.min(HOVER_SCALE, ms) : 1
      const a = stepSpring(press, pressed ? 1 : 0, SPRINGS.press, dt)
      const b = stepSpring(scale, targetScale, SPRINGS.press, dt)
      const c = stepSpring(growX, swell && hovered && !pressed ? 1 : 0, SPRINGS.hoverX, dt)
      const d = stepSpring(growY, swell && hovered && !pressed ? 1 : 0, SPRINGS.hoverY, dt)
      view.grow = scale.x
      return a || b || c || d
    },
    lens: (refresh) => {
      if (refresh) {
        w = host.offsetWidth
        h = host.offsetHeight
        if (w < 2 || h < 2) return null

        const st = getComputedStyle(host)
        const rStr = st.borderTopLeftRadius
        const px = rStr.endsWith('%') ? (Math.min(w, h) * parseFloat(rStr)) / 100 : parseFloat(rStr) || 0
        corner = px >= Math.min(w, h) / 2 - 0.5 ? null : px

        const s = engine.resolveColor(surfaceColorOf(host.parentElement))
        surface = [s[0], s[1], s[2]]
        const isLightPage = document.body.classList.contains('light-mode')

        const had = 'glassReady' in host.dataset
        const prevTrans = host.style.transition
        host.style.transition = 'none'
        if (had) delete host.dataset.glassReady
        const cur = getComputedStyle(host)
        const fill = engine.resolveColor(cur.backgroundColor)
        const bw = cur.borderTopStyle === 'solid' ? parseFloat(cur.borderTopWidth) || 0 : 0
        const bc = engine.resolveColor(cur.borderTopColor)

        let baseRgb: Rgb = [fill[0], fill[1], fill[2]]
        let baseAlpha = fill[3]
        if (cur.backgroundImage !== 'none' && baseAlpha < 0.1) {
          const m = cur.backgroundImage.match(/rgba?\([^)]+\)|#[0-9a-f]{3,8}/i)
          if (m) {
            const g = engine.resolveColor(m[0])
            baseRgb = [g[0], g[1], g[2]]
            baseAlpha = Math.max(g[3], 0.9)
          }
        }
        if (had) {
          host.dataset.glassReady = ''
          void getComputedStyle(host).backgroundColor
        }
        host.style.transition = prevTrans

        // If translucent/nearly transparent (e.g. frosted pills), lift slightly so dark mode buttons never look dead black
        if (baseAlpha < 0.28) {
          baseRgb = isLightPage ? [0.96, 0.97, 0.99] : [0.22, 0.23, 0.28]
          baseAlpha = isLightPage ? 0.85 : 0.72
        }

        const next = mixRgb(surface, baseRgb, baseAlpha)
        const lum = 0.2126 * next[0] + 0.7152 * next[1] + 0.0722 * next[2]
        const tone = lum > 0.52 ? 'light' : 'dark'
        if (host.dataset.glassTone !== tone) host.dataset.glassTone = tone

        const nextBorder: Rgb | null =
          bw > 0 && bc[3] > 0.02
            ? mixRgb(next, [bc[0], bc[1], bc[2]], bc[3])
            : isLightPage
              ? [0.82, 0.84, 0.9]
              : [0.36, 0.38, 0.46]
        unpaintable = false
        color = [next, next]
        border = [nextBorder, nextBorder]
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
      const melt = swell ? Math.ceil(cohesionSoftness(h) / 4) + 2 : 0
      const padX = Math.max(8, Math.ceil(reach * (1 + most) - w / 2 + 2), melt)
      const padTop = Math.max(10, Math.ceil(hy * (1 + most) - h / 2 + 2), melt)
      const padBottom = Math.max(padTop, Math.round(h * 0.75 + 4))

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
        shadow: 0.12 * lerp(0.55, 1, pc),
        shadowSoftness: 34 * lerp(0.6, 1, pc),
        shadowOffset: 22 * lerp(0.5, 1, pc),
        strength: 1,
        color: color[1],
        border: border ? border[1] : undefined,
        surface,
        edgeClear: 0.25,
        cursorLight: !coarse,
        pointerLight: true,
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
    if (coarse || host.matches(':disabled, [aria-disabled="true"]')) return
    hovered = true
    if (addedToEngine) engine.wake()
  }
  const onLeave = () => {
    hovered = false
    pressed = false
    if (addedToEngine) engine.wake()
  }
  const onDown = (e: PointerEvent) => {
    if (e.button !== 0 || host.matches(':disabled, [aria-disabled="true"]')) return
    pressed = true
    if (addedToEngine) {
      engine.light(view)
      engine.wake()
    }
  }
  const onUp = () => {
    if (!pressed) return
    pressed = false
    if (addedToEngine) engine.wake()
  }

  host.addEventListener('pointerenter', onEnter)
  host.addEventListener('pointerleave', onLeave)
  host.addEventListener('pointerdown', onDown)
  addEventListener('pointerup', onUp)
  addEventListener('pointercancel', onUp)

  // Lazy-register with WebGL2 engine ONLY while actually visible in the viewport!
  const io = new IntersectionObserver(([entry]) => {
    const vis = entry.isIntersecting
    view.visible = vis
    if (vis && !addedToEngine) {
      addedToEngine = true
      view.dirty = true
      engine.add(view)
    } else if (!vis && addedToEngine) {
      addedToEngine = false
      engine.remove(view)
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      ready = false
      delete host.dataset.glassReady
    }
  })
  io.observe(host)

  const ro = new ResizeObserver(() => {
    if (!addedToEngine) return
    view.dirty = true
    engine.wake()
  })
  ro.observe(host)

  const unsubTheme = subscribeThemeRefresh(() => {
    if (!addedToEngine) return
    view.dirty = true
    engine.wake()
  })

  const destroy = () => {
    mountedMap.delete(host)
    if (addedToEngine) {
      addedToEngine = false
      engine.remove(view)
    }
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    canvas.remove()
    io.disconnect()
    ro.disconnect()
    unsubTheme()
    host.removeEventListener('pointerenter', onEnter)
    host.removeEventListener('pointerleave', onLeave)
    host.removeEventListener('pointerdown', onDown)
    removeEventListener('pointerup', onUp)
    removeEventListener('pointercancel', onUp)
    delete host.dataset.glassReady
    delete host.dataset.glassTone
    host.removeAttribute('data-glass-host')
    host.style.transform = ''
  }

  mountedMap.set(host, destroy)
  return destroy
}

// Focused set of key hero & primary action buttons (not 50+ card/list items!)
const GLASS_BUTTON_SELECTORS = [
  '.changelog-btn',
  '.home-date',
  '.submit-btn',
  '.fab-empty-bed',
  '.rc-confirm-action',
  '.sf-save-action-btn',
  '#sw-update-now',
]

let domObserver: MutationObserver | null = null

export function scanAndMountButtons(root: ParentNode = document) {
  for (const sel of GLASS_BUTTON_SELECTORS) {
    root.querySelectorAll<HTMLElement>(sel).forEach((el) => {
      if (!mountedMap.has(el) && !el.closest('.modal-card') && !el.hasAttribute('data-glass-skip')) {
        mountGlassHost(el, { swell: true, pull: true })
      }
    })
  }
}

export function enableGlassHosts() {
  scanAndMountButtons(document)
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
  domObserver?.disconnect()
  domObserver = null
  for (const [, off] of [...mountedMap]) off()
  mountedMap.clear()
}
