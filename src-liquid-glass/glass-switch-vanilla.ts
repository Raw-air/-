// Vanilla DOM adapter for Liquid Glass UI Switch (https://liquidglass.onemorethink.dev/docs/switch).
// Opt-in via Apple Glass Mode: mounts WebGL2 switches when enabled, cleanly restores lightweight CSS sliders when disabled.
// MIT — https://github.com/bilalgursen/liquid-glass

import { drawTrack, scaleOptics } from './switch/draw'
import { PRESS, pressedLens, saturate, sliderOptics, stepSpring, type Spring } from './switch/physics'
import { getGlassRuntime, type GlassViewHandle } from './switch/runtime'

const TRACK = { w: 137, h: 60 }
const KNOB = { w: 81, h: 51 }
const PAD = (TRACK.h - KNOB.h) / 2
const MARGIN = { x: 60, top: 50, bottom: 130 }
const HEIGHT_PX = 28
const LENS_SCALE = 1.55
const REFRACTION = 26
const KNOB_BOUNCE = 0.3
const FLICK = { speed: 0.11, window: 80 }

const activeSwitches = new Map<HTMLElement, () => void>()
const hookedInputs = new WeakMap<HTMLInputElement, Set<() => void>>()

function isReducedMotion() {
  const w = window as unknown as { sfReduceMotion?: () => boolean }
  return (
    window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
    (typeof w.sfReduceMotion === 'function' && w.sfReduceMotion()) ||
    document.body.classList.contains('power-save-mode')
  )
}

function subscribeChecked(input: HTMLInputElement, cb: () => void): () => void {
  let set = hookedInputs.get(input)
  if (!set) {
    set = new Set()
    hookedInputs.set(input, set)
    const proto = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'checked')
    if (proto && proto.get && proto.set) {
      try {
        Object.defineProperty(input, 'checked', {
          configurable: true,
          get() {
            return proto.get!.call(this)
          },
          set(val: boolean) {
            const prev = proto.get!.call(this)
            proto.set!.call(this, val)
            if (prev !== Boolean(val)) {
              hookedInputs.get(input)?.forEach((fn) => fn())
            }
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

export function upgradeSwitch(label: HTMLElement) {
  if (activeSwitches.has(label)) return
  const input = label.querySelector<HTMLInputElement>('input[type="checkbox"]')
  if (!input) return

  const unit = HEIGHT_PX / TRACK.h
  const w = TRACK.w * unit
  const h = TRACK.h * unit
  const travel = TRACK.w - KNOB.w - PAD * 2

  const prevWidth = label.style.width
  const prevHeight = label.style.height
  label.classList.add('lg-switch')
  label.style.width = `${w.toFixed(2)}px`
  label.style.height = `${h.toFixed(2)}px`

  const canvas = document.createElement('canvas')
  canvas.setAttribute('aria-hidden', 'true')
  canvas.className = 'lg-switch-canvas'
  canvas.style.left = `${(-MARGIN.x * unit).toFixed(2)}px`
  canvas.style.top = `${(-MARGIN.top * unit).toFixed(2)}px`
  canvas.style.width = `${((TRACK.w + MARGIN.x * 2) * unit).toFixed(2)}px`
  canvas.style.height = `${((TRACK.h + MARGIN.top + MARGIN.bottom) * unit).toFixed(2)}px`
  label.appendChild(canvas)

  const sim = {
    pos: { x: input.checked ? 1 : 0, v: 0 } as Spring,
    press: { x: 0, v: 0 } as Spring,
    pressed: false,
    dragPos: null as number | null,
  }

  let drag: { id: number; startX: number; startPos: number; moved: boolean; trail: { x: number; t: number }[] } | null = null
  let suppressClick = false
  let handle: GlassViewHandle | null = null
  let disposed = false
  let mounting = false

  const wake = () => handle?.invalidate()

  const syncVisualState = () => {
    label.classList.toggle('is-checked', input.checked)
    wake()
  }

  const unsubChecked = subscribeChecked(input, syncVisualState)
  input.addEventListener('change', syncVisualState)
  syncVisualState()

  const mountView = () => {
    if (handle || mounting || disposed) return
    mounting = true
    getGlassRuntime()
      .then((runtime) => {
        if (disposed) return null
        return runtime.createView(canvas, () => ({
          width: (TRACK.w + MARGIN.x * 2) * unit,
          height: (TRACK.h + MARGIN.top + MARGIN.bottom) * unit,
          unit,
          cursorLight: false,
          step(dt, reduced) {
            const target = sim.dragPos ?? (input.checked ? 1 : 0)
            if (reduced || isReducedMotion()) {
              sim.pos = { x: target, v: 0 }
              sim.press = { x: sim.pressed ? 1 : 0, v: 0 }
              return false
            }
            const travelling = sim.dragPos === null && Math.abs(sim.pos.x - target) > 0.08
            const a =
              sim.dragPos !== null
                ? stepSpring(sim.pos, target, 40, 1, dt)
                : stepSpring(sim.pos, target, 15, 1 - KNOB_BOUNCE, dt)
            const b = stepSpring(sim.press, sim.pressed || travelling ? 1 : 0, PRESS.omega, PRESS.zeta, dt)
            return a || b
          },
          draw(bg, _fg, tokens) {
            drawTrack(bg, {
              x: MARGIN.x * unit,
              y: (MARGIN.top + TRACK.h / 2) * unit,
              length: w,
              height: h,
              fillEnd: (MARGIN.x + TRACK.w) * unit,
              track: tokens.track,
              accent: tokens.accent,
              fillOpacity: saturate(sim.pos.x),
            })
            const k = (KNOB.h * LENS_SCALE) / 120
            const o = { ...scaleOptics(sliderOptics, k), refraction: REFRACTION, cornerRadius: 999 }
            const lens = pressedLens(sim.press.x, KNOB, { w: KNOB.w * LENS_SCALE, h: KNOB.h * LENS_SCALE }, 1, o)
            return {
              ...lens,
              x: MARGIN.x + PAD + KNOB.w / 2 + sim.pos.x * travel,
              y: MARGIN.top + TRACK.h / 2,
              stretchX: 1,
              stretchY: 1,
              shiftX: 0,
              frostCenter: '#ffffff',
              frostEdge: '#e9ebef',
            }
          },
        }))
      })
      .then((view) => {
        mounting = false
        if (!view) return
        if (disposed) {
          view.dispose()
          return
        }
        handle = view
        label.classList.add('lg-switch-ready')
        handle.invalidate()
      })
      .catch(() => {
        mounting = false
      })
  }

  const unmountView = () => {
    if (!handle) return
    handle.dispose()
    handle = null
    label.classList.remove('lg-switch-ready')
  }

  // Lazy-mount WebGL2 switch ONLY while Settings page / switch is actually on screen!
  const io = new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting) mountView()
    else unmountView()
  })
  io.observe(label)

  const localX = (e: PointerEvent) => e.clientX - label.getBoundingClientRect().left

  const onDown = (e: PointerEvent) => {
    if (input.disabled || e.button !== 0 || drag) return
    try {
      label.setPointerCapture(e.pointerId)
    } catch {
      // ignore
    }
    sim.pressed = true
    drag = {
      id: e.pointerId,
      startX: localX(e),
      startPos: input.checked ? 1 : 0,
      moved: false,
      trail: [{ x: localX(e), t: e.timeStamp }],
    }
    wake()
  }

  const onMove = (e: PointerEvent) => {
    if (!drag || e.pointerId !== drag.id) return
    const lx = localX(e)
    drag.trail.push({ x: lx, t: e.timeStamp })
    while (drag.trail.length > 2 && e.timeStamp - drag.trail[0].t > FLICK.window) drag.trail.shift()
    const dx = lx - drag.startX
    if (!drag.moved && Math.abs(dx) < 3) return
    drag.moved = true
    sim.dragPos = saturate(drag.startPos + dx / (travel * unit))
    wake()
  }

  const finishPointer = (e: PointerEvent) => {
    if (!drag || e.pointerId !== drag.id) return
    const d = drag
    drag = null
    sim.pressed = false
    try {
      label.releasePointerCapture(e.pointerId)
    } catch {
      // ignore
    }
    if (e.type === 'pointercancel') {
      sim.dragPos = null
      wake()
      return
    }
    const first = d.trail[0]
    const span = e.timeStamp - first.t
    const speed = span > 0 && span <= FLICK.window * 2 ? (localX(e) - first.x) / span : 0
    const prev = input.checked
    const next = !d.moved ? !prev : Math.abs(speed) >= FLICK.speed ? speed > 0 : (sim.dragPos ?? 0) > 0.5
    sim.dragPos = null
    suppressClick = true
    // Keep a one-shot suppressor even if toggling this switch immediately calls destroy()
    // (e.g. turning OFF Apple Glass Mode or turning ON Power Save Mode).
    const eatNextClick = (ev: MouseEvent) => {
      ev.preventDefault()
      ev.stopPropagation()
    }
    label.addEventListener('click', eatNextClick, { capture: true, once: true })
    setTimeout(() => {
      suppressClick = false
      label.removeEventListener('click', eatNextClick, { capture: true })
    }, 50)
    if (next !== prev) {
      input.checked = next
      input.dispatchEvent(new Event('change', { bubbles: true }))
    }
    wake()
  }

  const onClick = (e: MouseEvent) => {
    if (suppressClick) {
      e.preventDefault()
      e.stopPropagation()
    }
  }

  label.addEventListener('pointerdown', onDown)
  label.addEventListener('pointermove', onMove)
  label.addEventListener('pointerup', finishPointer)
  label.addEventListener('pointercancel', finishPointer)
  label.addEventListener('click', onClick, true)

  const destroy = () => {
    disposed = true
    activeSwitches.delete(label)
    io.disconnect()
    handle?.dispose()
    handle = null
    canvas.remove()
    unsubChecked()
    input.removeEventListener('change', syncVisualState)
    label.removeEventListener('pointerdown', onDown)
    label.removeEventListener('pointermove', onMove)
    label.removeEventListener('pointerup', finishPointer)
    label.removeEventListener('pointercancel', finishPointer)
    label.removeEventListener('click', onClick, true)
    label.classList.remove('lg-switch', 'lg-switch-ready', 'is-checked')
    label.style.width = prevWidth
    label.style.height = prevHeight
  }

  activeSwitches.set(label, destroy)
}

export function enableLiquidSwitches() {
  document.querySelectorAll<HTMLElement>('label.switch').forEach(upgradeSwitch)
}

export function disableLiquidSwitches() {
  for (const [, destroy] of [...activeSwitches]) destroy()
  activeSwitches.clear()
}
