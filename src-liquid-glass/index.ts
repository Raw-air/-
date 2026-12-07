// Unified Liquid Glass UI bundle for Biyuan Dorm System:
// - Tabs / GlassLens (navigation bar)
// - Switch (settings toggles)
// - Select / GlassPopup (all dropdown selects)
// MIT — https://github.com/bilalgursen/liquid-glass

import './glass-lens-vanilla'
import { initLiquidSwitches, upgradeSwitch } from './glass-switch-vanilla'
import { initLiquidSelects, upgradeSelect } from './glass-select-vanilla'

const w = window as unknown as {
  LiquidGlassSwitch?: { init: typeof initLiquidSwitches; upgrade: typeof upgradeSwitch }
  LiquidGlassSelect?: { init: typeof initLiquidSelects; upgrade: typeof upgradeSelect }
}

w.LiquidGlassSwitch = { init: initLiquidSwitches, upgrade: upgradeSwitch }
w.LiquidGlassSelect = { init: initLiquidSelects, upgrade: upgradeSelect }

const boot = () => {
  initLiquidSwitches()
  initLiquidSelects()
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot, { once: true })
} else {
  boot()
}
