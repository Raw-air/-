// Vanilla DOM adapter for Liquid Glass UI (https://liquidglass.onemorethink.dev)
// Uses verbatim engine.ts and dom-snapshot.ts without modifying shaders or physics.

import { drawAround, drawDom } from './dom-snapshot'
import {
  DESIGN_HEIGHT,
  PULL,
  SPRINGS,
  TEMPO_CSS,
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

export type GlassMountOptions = {
  material?: GlassMaterial
  tint?: number
  blur?: number
  swell?: boolean
  pull?: boolean
  darkTint?: number
}

const PRESS_SCALE = 1.08
const HOVER_SCALE = 1.04
const HOVER_GROW = 0.08
const MAX_GROW_PX = 6

const VANILLA_GLASS_CSS = `
${TEMPO_CSS}
:where([data-glass-host]){isolation:isolate}
[data-glass-host],[data-glass-anchor]{-webkit-tap-highlight-color:transparent}
[data-glass-host][data-glass-ready]{background:transparent!important;border-color:transparent!important;box-shadow:none!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important;animation:none!important;transition:opacity 0.2s,visibility 0.2s!important}
[data-glass-host][data-glass-ready]:active{transform:none!important}
.empty-bed-action[data-glass-host][data-glass-ready]::before,.bottom-nav.liquid-nav[data-glass-host][data-glass-ready]::before{display:none!important}
.liquid-lens[data-glass-host][data-glass-ready] .lens-blur{display:none!important}
`

let stylesInjected = false
function ensureStyles() {
  if (stylesInjected || typeof document === 'undefined') return
  stylesInjected = true
  const style = document.createElement('style')
  style.id = 'liquid-glass-vanilla-styles'
  style.textContent = VANILLA_GLASS_CSS
  document.head.appendChild(style)
}

const mounted = new Map<HTMLElement, () => void>()

export function mountGlassHost(host: HTMLElement, opts: GlassMountOptions = {}): () => void {
  if (mounted.has(host)) return mounted.get(host)!
  if (document.body.classList.contains('power-save-mode')) return () => {}

  ensureStyles()
  const engine = getGlassEngine()
  if (!engine) return () => {}

  let canvas = host.querySelector<HTMLCanvasElement>(':scope > canvas[data-glass-canvas]')
  if (!canvas) {
    canvas = document.createElement('canvas')
    canvas.setAttribute('aria-hidden', 'true')
    canvas.dataset.glassCanvas = ''
    canvas.style.cssText = 'position:absolute;z-index:-1;max-width:none;pointer-events:none;width:0;height:0;'
    host.insertBefore(canvas, host.firstChild)
  }

  const ctx = canvas.getContext('2d')
  if (!ctx) return () => {}

  const computedPos = getComputedStyle(host).position
  const addedRel = computedPos === 'static'
  if (addedRel) host.style.position = 'relative'
  host.dataset.glassHost = ''

  const material: GlassMaterial = opts.material ?? 'clear'
  const clear = material === 'clear'
  const swell = opts.swell ?? true
  const pullEnabled = opts.pull ?? true
  const tint = opts.tint ?? (clear ? 0.12 : 0)
  const darkTint = opts.darkTint ?? 0.08
  const blur = opts.blur ?? 0

  let w = 0
  let h = 0
  let corner: number | null = null
  let corners: [number, number, number, number] | null = null
  let surface: Rgb = [1, 1, 1]
  let color: [Rgb, Rgb] = [[1, 1, 1], [1, 1, 1]]
  let border: [Rgb, Rgb] | null = null
  let borderAlpha = 1
  let darkGlass = false
  let colorT = 1
  let unpaintable = false
  let sampled = false
  let pressed = false
  let hovered = false
  let ready = false

  const page = {
    canvas: document.createElement('canvas'),
    ctx: null as CanvasRenderingContext2D | null,
    key: '',
    at: 0,
    stale: true,
    fill: '',
    size: '',
    lx: 0,
    ly: 0,
    sx: 0,
    sy: 0,
    pinned: [] as Element[],
    painted: [] as Element[],
    pins: [] as { left: number; top: number; right: number; bottom: number }[],
    rigid: false,
    read: '',
    scrolled: false,
    near: undefined as Element[] | undefined,
  }

  const press: Spring = { x: 0, v: 0 }
  const growX: Spring = { x: 0, v: 0 }
  const growY: Spring = { x: 0, v: 0 }
  const scale: Spring = { x: 1, v: 0 }
  let unstretched = ''
  let unstretchedAt = ''
  const maxScale = () => 1 + MAX_GROW_PX / Math.max(Math.min(w, h) / 2, 1)

  const view: GlassView = {
    host,
    canvas,
    ctx,
    visible: false,
    dirty: true,
    repaint: true,
    swell,
    pull: swell && pullEnabled,
    grow: 1,
    step: (dt, reduced) => {
      if (!swell || reduced) {
        const down = swell && (pressed || view.held === true)
        const target = down ? Math.min(PRESS_SCALE, maxScale()) : 1
        press.x = down ? 1 : 0
        press.v = 0
        growX.x = growX.v = growY.x = growY.v = 0
        scale.x = target
        scale.v = 0
        view.grow = target
        if (colorT !== 1) view.dirty = true
        colorT = 1
        return false
      }
      const hov = hovered ? 1 : 0
      const down = pressed || view.held === true
      const target = down ? Math.min(PRESS_SCALE, maxScale()) : hov ? Math.min(HOVER_SCALE, maxScale()) : 1
      const a = stepSpring(press, down ? 1 : 0, SPRINGS.press, dt)
      const b = stepSpring(growX, hov, SPRINGS.hoverX, dt)
      const c = stepSpring(growY, hov, SPRINGS.hoverY, dt)
      const d = stepSpring(scale, target, SPRINGS.press, dt)
      view.grow = scale.x
      const fading = 1 - colorT > 0.004
      colorT = fading ? colorT + (1 - colorT) * Math.min(1, dt * 14) : 1
      return a || b || c || d || fading
    },
    lens: (refresh) => {
      if (document.documentElement.classList.contains('vt-active')) return null
      if (refresh) {
        w = host.offsetWidth
        h = host.offsetHeight
        const st = getComputedStyle(host)
        const pxOf = (rounding: string) => (rounding.endsWith('%') ? (Math.min(w, h) * parseFloat(rounding)) / 100 : parseFloat(rounding) || 0)
        const px = pxOf(st.borderTopLeftRadius)
        corner = px >= Math.min(w, h) / 2 - 0.5 ? null : px
        const four: [number, number, number, number] = [px, pxOf(st.borderTopRightRadius), pxOf(st.borderBottomRightRadius), pxOf(st.borderBottomLeftRadius)]
        corners = corner !== null && four.some((r) => Math.abs(r - px) > 0.01) ? four : null

        const s = engine.resolveColor(surfaceColorOf(host.parentElement))
        surface = [s[0], s[1], s[2]]
        if (clear) {
          const luminance = 0.2126 * surface[0] + 0.7152 * surface[1] + 0.0722 * surface[2]
          const custom = getComputedStyle(host).getPropertyValue('--glass-tint').trim()
          const t = custom ? engine.resolveColor(custom) : null
          const isDarkBg = luminance <= 0.5
          // Dark mode uses a cool translucent white/ice glass tint instead of black so buttons never look dead black.
          const tc: Rgb = t ? [t[0], t[1], t[2]] : isDarkBg ? [0.92, 0.94, 1.0] : [1, 1, 1]
          const tone = isDarkBg ? 'dark' : 'light'
          if (host.dataset.glassTone !== tone) host.dataset.glassTone = tone
          darkGlass = isDarkBg
          color = [tc, tc]
          border = darkGlass ? [[1, 1, 1], [1, 1, 1]] : [[0, 0, 0], [0, 0, 0]]
          borderAlpha = darkGlass ? 0.22 : 0.08
          colorT = 1
          sampled = true
          unpaintable = false
        } else {
          const had = 'glassReady' in host.dataset
          const transition = host.style.transition
          host.style.transition = 'none'
          if (had) delete host.dataset.glassReady
          const st2 = getComputedStyle(host)
          const fill = engine.resolveColor(st2.backgroundColor)
          const bw = st2.borderTopStyle === 'solid' ? parseFloat(st2.borderTopWidth) || 0 : 0
          const bc = engine.resolveColor(st2.borderTopColor)
          const cannot = st2.backgroundImage !== 'none' || (st2.borderTopStyle !== 'solid' && st2.borderTopStyle !== 'none')
          if (had) {
            host.dataset.glassReady = ''
            void getComputedStyle(host).backgroundColor
          }
          host.style.transition = transition
          const next = mixRgb(surface, [fill[0], fill[1], fill[2]], fill[3])
          const nextBorder: Rgb | null = bw > 0 && bc[3] > 0.02 ? mixRgb(next, [bc[0], bc[1], bc[2]], bc[3]) : null
          unpaintable = cannot || (fill[3] < 0.02 && !nextBorder)
          const now = sampled ? mixRgb(color[0], color[1], colorT) : next
          const nowBorder = sampled && border ? mixRgb(border[0], border[1], colorT) : (nextBorder ?? next)
          const changed = sampled && (now.some((v, i) => Math.abs(v - next[i]) > 0.004) || !!border !== !!nextBorder)
          color = [now, next]
          border = nextBorder ? [nowBorder, nextBorder] : null
          colorT = changed ? 0 : 1
          sampled = true
          if (changed) engine.wake()
        }
      }

      if (w < 2 || h < 2) return null
      if (unpaintable) {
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
      const sh = Math.max(1, h)
      const hy = (h / 2) * k + grow * growY.x
      const reach = (w / 2) * k + grow * growX.x
      const px = view.pulled?.sx ?? 1
      const py = view.pulled?.sy ?? 1
      const most = px === 1 && py === 1 ? 0 : Math.max(w, h) <= PULL.smallUntil ? PULL.smallStretchMax : PULL.stretchMax
      const melt = swell ? Math.ceil(cohesionSoftness(h) / 4) + 3 : 0
      const padX = Math.max(8, Math.ceil(reach * (1 + most) - w / 2 + 2), melt)
      const padTop = Math.max(10, Math.ceil(hy * (1 + most) - h / 2 + 2), melt)
      const softly = (swell ? 34 : 34 * 0.6) * 1.5
      const below = ((swell ? 22 : 22 * 0.5) * 1.6 + softly) / DESIGN_HEIGHT
      const padBottom = Math.round(sh * Math.max(0.8, below + 0.08) + 4)

      const origin = `${padX + w / 2}px ${padTop + h / 2}px`
      const undo = px === 1 && py === 1 ? '' : `${(1 / px).toFixed(6)} ${(1 / py).toFixed(6)}`
      if (undo !== unstretched || (undo && origin !== unstretchedAt)) {
        canvas!.style.transformOrigin = unstretchedAt = origin
        canvas!.style.scale = unstretched = undo
      }

      const rect = host.getBoundingClientRect()
      const pc = clamp(press.x)
      const unit = sh / DESIGN_HEIGHT
      const bevel = lerp(DESIGN_HEIGHT * 0.42, 62, pc)
      const radius = corner === null ? 999 : corner * (hy / (h / 2))
      const each = corners ? (corners.map((r) => r * (hy / (h / 2))) as [number, number, number, number]) : undefined

      return {
        left: -padX - host.clientLeft,
        top: -padTop - host.clientTop,
        width: w + 2 * padX,
        height: h + padTop + padBottom,
        unit,
        cx: padX + w / 2,
        cy: padTop + h / 2,
        hx: ((w / 2) * k + grow * growX.x) * px,
        hy: hy * py,
        radius,
        corners: each,
        bevel: corner === null ? bevel : Math.min(bevel, (radius / unit) * 1.2),
        band: corner === null ? undefined : bevel * 0.35,
        shadow: 0.12 * lerp(0.55, 1, pc),
        shadowSoftness: 34 * lerp(0.6, 1, pc),
        shadowOffset: 22 * lerp(0.5, 1, pc),
        strength: 1,
        tune: clear && darkGlass ? { rim: 1.35, fresnel: 1.35, reflection: 1.25, inner: 1.15 } : undefined,
        color: mixRgb(color[0], color[1], colorT),
        border: border ? mixRgb(border[0], border[1], colorT) : undefined,
        borderAlpha: clear ? borderAlpha : undefined,
        surface,
        edgeClear: 0.2,
        cursorLight: true,
        pointerLight: true,
        reflection: !clear ? undefined : {
          height: sh,
          paint: (around, reachPx) => {
            const r = host.getBoundingClientRect()
            const box = { left: r.left + (r.width - w) / 2 - padX, top: r.top + (r.height - h) / 2 - padTop, width: w + 2 * padX, height: h + padTop + padBottom }
            drawAround(around, document.body, box, reachPx, {
              skip: (el) => el === host || el.hasAttribute('data-glass-skip'),
              onStale: dirty,
            })
          },
        },
        refraction: !clear ? undefined : {
          paint: (back) => {
            back.translate(padX, padTop)
            const fill = rgbCss(surface)
            const recoloured = fill !== page.fill
            page.fill = fill
            back.fillStyle = fill
            back.fillRect(-padX, -padTop, w + 2 * padX, h + padTop + padBottom)
            const r = host.getBoundingClientRect()
            const lx = r.left + (r.width - w) / 2
            const ly = r.top + (r.height - h) / 2
            const target = back.canvas
            const key = `${target.width}:${target.height}:${Math.round(lx * 2)}:${Math.round(ly * 2)}:${Math.round(scrollX)}:${Math.round(scrollY)}`
            const now = performance.now()
            if (!page.ctx) page.ctx = page.canvas.getContext('2d')
            const region = { left: lx - padX, top: ly - padTop, right: lx + w + padX, bottom: ly + h + padBottom }
            const dx = lx - page.lx + scrollX - page.sx
            const dy = ly - page.ly + scrollY - page.sy
            const touching = page.pinned.filter((el) => {
              const b = el.getBoundingClientRect()
              return b.width > 0 && b.height > 0 && b.right > region.left && b.left < region.right && b.bottom > region.top && b.top < region.bottom
            })
            const still = scrollX === page.sx && scrollY === page.sy
              ? touching.every((el) => page.painted.includes(el))
              : page.rigid && !touching.length && !page.pins.some((b) => b.right > dx - padX && b.left < dx + w + padX && b.bottom > dy - padTop && b.top < dy + h + padBottom)
            const rides = still && page.size === `${target.width}:${target.height}` && Math.abs(dx) < 0.05 && Math.abs(dy) < 0.05
            const at = back.getTransform()
            const moved = key !== page.key
            const byScroll = page.scrolled
            page.scrolled = false
            if (page.near !== view.near) {
              page.near = view.near
              page.stale = true
            }
            const aged = now - page.at > 120
            const carried = rides && byScroll
            const again = !!page.ctx && (page.stale || recoloured || (moved && !rides) || (aged && !carried))
            if (page.ctx && again) {
              page.stale = false
              page.key = key
              page.at = now
              page.size = `${target.width}:${target.height}`
              page.lx = lx
              page.ly = ly
              page.sx = scrollX
              page.sy = scrollY
              if (page.canvas.width !== target.width || page.canvas.height !== target.height) {
                page.canvas.width = target.width
                page.canvas.height = target.height
              }
              const pc2 = page.ctx
              pc2.setTransform(1, 0, 0, 1, 0, 0)
              pc2.clearRect(0, 0, page.canvas.width, page.canvas.height)
              pc2.setTransform(at.a, at.b, at.c, at.d, at.e, at.f)
              const found = { pinned: [] as Element[], touched: false, loose: false }
              drawDom(pc2, document.body, {
                origin: { left: lx, top: ly },
                region,
                pinnedIn: region,
                skip: (el) => el === host || el.hasAttribute('data-glass-skip') || !!view.near?.includes(el),
                onStale: () => {
                  page.stale = true
                  view.dirty = true
                  engine.wake()
                },
                found,
              })
              page.pinned = found.pinned
              page.rigid = !found.loose
              page.painted = []
              page.pins = []
              for (const el of found.touched ? found.pinned : []) {
                const b = el.getBoundingClientRect()
                if (!(b.width > 0 && b.height > 0 && b.right > region.left && b.left < region.right && b.bottom > region.top && b.top < region.bottom)) continue
                page.painted.push(el)
                page.pins.push({ left: b.left - lx, top: b.top - ly, right: b.right - lx, bottom: b.bottom - ly })
              }
            }
            back.save()
            back.setTransform(1, 0, 0, 1, 0, 0)
            back.drawImage(page.canvas, 0, 0)
            back.restore()
            const read = `${target.width}:${target.height}`
            const shifted = read !== page.read
            page.read = read
            return again || recoloured || shifted
          },
          refract: lerp(44, 37, pc),
          magnify: 0,
          dispersion: 0.12,
          blurCenter: 0.35,
          blurEdge: 2.2,
          frost: clamp(darkGlass ? darkTint : tint),
          blur,
        },
        screenX: rect.left + rect.width / 2,
        screenY: rect.top + rect.height / 2,
        scale: rect.width / Math.max(w * px, 1e-3),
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
      view.grow = 1
    },
  }

  const isDisabled = () => host.matches(":disabled, [aria-disabled='true']")
  const dirty = () => {
    view.dirty = true
    engine.wake()
  }
  const onDown = () => {
    if (!swell || isDisabled()) return
    pressed = true
    engine.wake()
  }
  const onUp = () => {
    pressed = false
    engine.wake()
  }
  const onEnter = (e: PointerEvent) => {
    if (!swell || e.pointerType !== 'mouse' || isDisabled()) return
    hovered = true
    dirty()
  }
  const onLeave = () => {
    pressed = false
    hovered = false
    dirty()
  }

  host.addEventListener('pointerdown', onDown)
  host.addEventListener('pointerup', onUp)
  host.addEventListener('pointercancel', onUp)
  host.addEventListener('pointerenter', onEnter)
  host.addEventListener('pointerleave', onLeave)

  const io = new IntersectionObserver(([entry]) => {
    view.visible = entry.isIntersecting
    dirty()
  })
  io.observe(host)

  const ro = new ResizeObserver(dirty)
  ro.observe(host)

  const mo = new MutationObserver(dirty)
  mo.observe(host, {
    childList: true,
    attributes: true,
    attributeFilter: ['class', 'disabled', 'aria-pressed', 'aria-checked', 'aria-selected', 'aria-expanded', 'data-state'],
  })

  const onScroll = (e: Event) => {
    const box = e.target instanceof Element ? e.target : null
    if (!box) page.scrolled = true
    else if (box.contains(host)) page.stale = true
    else {
      const a = box.getBoundingClientRect()
      const b = canvas!.getBoundingClientRect()
      if (!(a.right > b.left && a.left < b.right && a.bottom > b.top && a.top < b.bottom)) return
    }
    view.repaint = true
    engine.wake()
  }
  if (clear) addEventListener('scroll', onScroll, { passive: true, capture: true })

  engine.add(view)

  const cleanup = () => {
    mounted.delete(host)
    engine.remove(view)
    ctx.clearRect(0, 0, canvas!.width, canvas!.height)
    canvas!.remove()
    io.disconnect()
    ro.disconnect()
    mo.disconnect()
    if (clear) removeEventListener('scroll', onScroll, { capture: true })
    host.removeEventListener('pointerdown', onDown)
    host.removeEventListener('pointerup', onUp)
    host.removeEventListener('pointercancel', onUp)
    host.removeEventListener('pointerenter', onEnter)
    host.removeEventListener('pointerleave', onLeave)
    delete host.dataset.glassReady
    delete host.dataset.glassTone
    delete host.dataset.glassHost
    if (addedRel) host.style.position = ''
    mounted.delete(host)
  }

  mounted.set(host, cleanup)
  return cleanup
}

const TINTED_SELECTORS = [
  '.submit-btn',
  '.fab-empty-bed',
  '.modal-btn.confirm',
  '.confirm-btn.primary-btn',
  '.confirm-btn.danger-btn',
  '.review-approve-btn',
  '.repair-done-btn',
  '#sw-update-now',
  '.action-btn.primary',
  '.action-btn.warning',
  '.action-btn.danger',
  'button[onclick*="duty-roster-upload"]',
]

const CLEAR_SELECTORS = [
  '.back-btn',
  '.changelog-btn',
  '.feedback-pill',
  '.empty-bed-action',
  '.la-btn',
  '.rc-confirm-action',
  '.rc-date-clickable',
  '.review-reject-btn',
  '.sf-save-action-btn',
  '.modal-btn.cancel',
  '.confirm-btn.cancel-btn',
  '.action-btn:not(.primary):not(.warning):not(.danger)',
  '.summary-detail-back',
  '.summary-detail-related',
  '.ll-back',
  '.ll-change-btn',
  '.ll-result-btn',
  '.pl-step',
  '.pl-today',
  '.rm-row-save',
  '.qm-toggle',
]

export function scanGlassHosts(root: ParentNode = document) {
  if (typeof document === 'undefined') return
  if (document.body.classList.contains('power-save-mode')) return

  for (const sel of TINTED_SELECTORS) {
    root.querySelectorAll<HTMLElement>(sel).forEach((el) => {
      if (!mounted.has(el) && !el.hasAttribute('data-glass-skip')) {
        mountGlassHost(el, { material: 'tinted' })
      }
    })
  }
  for (const sel of CLEAR_SELECTORS) {
    root.querySelectorAll<HTMLElement>(sel).forEach((el) => {
      if (!mounted.has(el) && !el.hasAttribute('data-glass-skip')) {
        mountGlassHost(el, { material: 'clear' })
      }
    })
  }
  root.querySelectorAll<HTMLElement>('.bottom-nav.liquid-nav').forEach((el) => {
    if (!mounted.has(el) && !el.hasAttribute('data-glass-skip')) {
      mountGlassHost(el, { material: 'clear', swell: false, pull: false, tint: 0.14, darkTint: 0.08, blur: 8 })
    }
  })
  root.querySelectorAll<HTMLElement>('.liquid-lens').forEach((el) => {
    if (!mounted.has(el) && !el.hasAttribute('data-glass-skip')) {
      mountGlassHost(el, { material: 'clear', swell: false, pull: false, tint: 0.04, darkTint: 0.05, blur: 0 })
    }
  })
}

export function unmountAllGlassHosts() {
  for (const cleanup of [...mounted.values()]) cleanup()
}

let initialized = false
export function initLiquidGlassButtons() {
  if (initialized || typeof document === 'undefined') return
  initialized = true

  let wasPowerSave = document.body.classList.contains('power-save-mode')
  const syncPowerSave = (force = false) => {
    const nowPowerSave = document.body.classList.contains('power-save-mode')
    if (!force && nowPowerSave === wasPowerSave) return
    wasPowerSave = nowPowerSave
    if (nowPowerSave) {
      unmountAllGlassHosts()
    } else {
      scanGlassHosts(document)
    }
  }

  syncPowerSave(true)

  let scanRaf = 0
  const scheduleScan = () => {
    if (scanRaf || document.body.classList.contains('power-save-mode')) return
    scanRaf = requestAnimationFrame(() => {
      scanRaf = 0
      scanGlassHosts(document)
    })
  }

  const domObserver = new MutationObserver((mutations) => {
    if (document.body.classList.contains('power-save-mode')) return
    for (const m of mutations) {
      if (m.type === 'childList' && m.addedNodes.length > 0) {
        for (const n of m.addedNodes) {
          if (n instanceof HTMLElement && !n.hasAttribute('data-glass-canvas')) {
            scheduleScan()
            return
          }
        }
      }
    }
  })
  domObserver.observe(document.body, { childList: true, subtree: true })

  const bodyObserver = new MutationObserver(() => {
    syncPowerSave(false)
  })
  bodyObserver.observe(document.body, { attributes: true, attributeFilter: ['class'] })
}

;(window as unknown as Record<string, unknown>).LiquidGlass = {
  mount: mountGlassHost,
  refresh: () => scanGlassHosts(document),
  unmountAll: unmountAllGlassHosts,
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initLiquidGlassButtons)
} else {
  initLiquidGlassButtons()
}
