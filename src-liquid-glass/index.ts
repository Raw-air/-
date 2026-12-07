// Unified opt-in Apple Liquid Glass Mode controller for Biyuan Dorm System.
// Default OFF so older phones run with zero WebGL2 overhead.
// When enabled via Settings -> 「蘋果質感模式」, activates:
//   - GlassTabs / GlassLens (bottom navigation)
//   - Switch (all settings toggles)
//   - GlassSelect (all dropdown selects with gooey neck stretch)
//   - GlassMenu (quick-menu grow morph from toggle button)
//   - GlassButton & GlassDialog (clear/tinted WebGL2 buttons + frosted dialog panes)
// MIT — https://github.com/bilalgursen/liquid-glass

import './glass-lens-vanilla'
import { disableGlassHosts, enableGlassHosts } from './glass-layer-vanilla'
import { disableGlassQuickMenu, enableGlassQuickMenu } from './glass-quickmenu-vanilla'
import { disableLiquidSelects, enableLiquidSelects, injectGlassBaseStyles } from './glass-select-vanilla'
import { disableLiquidSwitches, enableLiquidSwitches } from './glass-switch-vanilla'

let enabled = false

function isAppleGlassAllowed() {
  return document.body.classList.contains('apple-glass-mode') && !document.body.classList.contains('power-save-mode')
}

function enable() {
  if (enabled) return
  if (!isAppleGlassAllowed()) return
  enabled = true
  injectGlassBaseStyles()
  enableLiquidSwitches()
  enableLiquidSelects()
  enableGlassQuickMenu()
  enableGlassHosts()
  window.dispatchEvent(new CustomEvent('apple-glass:change', { detail: { enabled: true } }))
}

function disable() {
  if (!enabled) return
  enabled = false
  disableGlassHosts()
  disableGlassQuickMenu()
  disableLiquidSelects()
  disableLiquidSwitches()
  window.dispatchEvent(new CustomEvent('apple-glass:change', { detail: { enabled: false } }))
}

function sync() {
  if (isAppleGlassAllowed()) enable()
  else disable()
}

const w = window as unknown as {
  LiquidGlassApp?: {
    enable: typeof enable
    disable: typeof disable
    sync: typeof sync
    isEnabled: () => boolean
  }
}

w.LiquidGlassApp = {
  enable,
  disable,
  sync,
  isEnabled: () => enabled,
}

const boot = () => {
  // Watch body class for apple-glass-mode & power-save-mode toggles
  const mo = new MutationObserver(() => sync())
  mo.observe(document.body, { attributes: true, attributeFilter: ['class'] })
  sync()
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot, { once: true })
} else {
  boot()
}
