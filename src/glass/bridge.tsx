// Hands the Liquid Glass components (./liquid-glass, copied verbatim) to Nabro's own markup.
// Nabro is plain JS: it makes its elements itself, and each piece of glass is a small React root
// that portals into one of them. The rest of Nabro sees only `window.NBG`.
import { Component, useState, type ReactNode } from 'react'
import { createPortal, flushSync } from 'react-dom'
import { createRoot, type Root } from 'react-dom/client'

import { getGlassEngine } from './liquid-glass/engine'
import { GlassLayer, type GlassLayerProps } from './liquid-glass/glass-layer'
import { GlassLens } from './liquid-glass/glass-lens'
import { GlassPopupAnchor, GlassPopupSurface, surfaceCard, useGlassPopup, type GlassPopup } from './liquid-glass/glass-popup'
import { GlassSelect } from './liquid-glass/glass-select'
import { Checkbox } from './liquid-glass/controls/Checkbox'
import { RangeSlider } from './liquid-glass/controls/RangeSlider'

type Mount = { root: Root; canvases: HTMLCanvasElement[]; watch: MutationObserver; popup?: GlassPopup }
const mounts = new Map<Element, Mount>()

/** One broken piece of glass must not take its button with it. */
class Safe extends Component<{ children: ReactNode }, { bad: boolean }> {
  state = { bad: false }
  static getDerivedStateFromError() { return { bad: true } }
  render() { return this.state.bad ? null : this.props.children }
}

/** Nabro empties its panels with `textContent = ''`; the canvas goes back before the next paint. */
function put(host: HTMLElement, node: ReactNode) {
  const had = new Set(host.children)
  const root = createRoot(document.createElement('div'))
  flushSync(() => root.render(createPortal(<Safe>{node}</Safe>, host)))
  const canvases = [...host.children].filter((c): c is HTMLCanvasElement => c instanceof HTMLCanvasElement && !had.has(c))
  const watch = new MutationObserver(() => canvases.forEach((c) => c.parentNode === host || host.append(c)))
  watch.observe(host, { childList: true })
  const m: Mount = { root, canvases, watch }
  mounts.set(host, m)
  return m
}
function drop(host: Element) {
  const m = mounts.get(host)
  if (!m) return
  mounts.delete(host)
  m.watch.disconnect()
  // (React takes its nodes out itself, so they have to be where it left them.)
  m.canvases.forEach((c) => c.parentNode === host || host.append(c))
  m.root.unmount()
  host.removeAttribute('data-glass-host')
  host.removeAttribute('data-glass-ready')
}

/** What a dialog, a card or a menu that opens out of nothing is made of. */
const card = () => surfaceCard({ color: '#171717', tint: 0.6 } as Parameters<typeof surfaceCard>[0])

/** A pane of Nabro holds small text and fields over the toolbar and anything the artboard shows: only its rim is glass, or icons behind it show through the text. */
const DENSE = { tint: 0.97, blur: 20 }

/** Glass shades its rim in proportion to its height, which on a tall pane is a wide grey band. Shaded for a control's height, a pane has the thin rim of the menus. */
const THIN = 40

type Kind = 'button' | 'panel' | 'tinted' | 'card'
const looks: Record<Kind, GlassLayerProps> = {
  button: { surface: 'hybrid' },
  panel: { surface: 'hybrid', swell: false },
  tinted: { material: 'tinted', optics: { fresnel: 0, inner: 0, bevel: 0.5, rim: 0.35, reflection: 0.5 } },
  card: { swell: false, restHeight: THIN },
}
function layer(host: HTMLElement, kind: Kind, more: GlassLayerProps = {}) {
  if (mounts.has(host)) return
  host.setAttribute('data-glass-host', '')
  const pane = kind === 'card' ? card() : {}
  if ('optics' in pane) pane.optics = { ...pane.optics, fresnel: 0, inner: 0, reflection: 0 }
  put(host, <GlassLayer {...looks[kind]} {...pane} {...(kind === 'card' && !host.classList.contains('mn') ? DENSE : {})} {...more} />)
}

function Anchor({ got, up }: { got: (p: GlassPopup) => void; up: boolean }) {
  const popup = useGlassPopup({ from: up ? 'bottom' : 'top' })
  got(popup)
  return <GlassPopupAnchor popup={popup} />
}
/** A control whose menu swells out of its own glass. */
function anchor(host: HTMLElement, filled: boolean, up = false) {
  if (mounts.has(host)) return
  if (filled) host.setAttribute('data-glass-fill', '')
  host.setAttribute('data-glass-host', '')
  let popup: GlassPopup | undefined
  put(host, <Anchor up={up} got={(p) => (popup = p)} />).popup = popup
}

/** The menu's glass. True when it comes out of the control, false when it stands on its own. */
function menuOpen(from: Element, menu: HTMLElement, up: boolean) {
  shutting.get(menu)?.()
  const host = from.closest('[data-glass-anchor]')
  const popup = host && mounts.get(host)?.popup
  menu.dataset.side = up ? 'top' : 'bottom'
  if (popup) {
    menu.setAttribute('data-glass-popup', '')
    menu.setAttribute('data-open', '')
    put(menu, <GlassPopupSurface popup={popup} />)
    return true
  }
  menu.classList.add('alone')
  layer(menu, 'card')
  return false
}
const shutting = new WeakMap<Element, () => void>()
/** `then` keeps the element in the page and is called once its glass is gone. */
function menuShut(menu: HTMLElement, then?: () => void) {
  menu.setAttribute('data-ending-style', '')
  menu.removeAttribute('data-open')
  let gone = false
  const end = () => {
    if (gone) return
    gone = true
    shutting.delete(menu)
    drop(menu)
    menu.removeAttribute('data-ending-style')
    if (then) then()
    else menu.remove()
  }
  shutting.set(menu, end)
  requestAnimationFrame(() => requestAnimationFrame(() => {
    const all = menu.getAnimations({ subtree: true }).map((a) => a.finished.catch(() => 0))
    Promise.all(all).then(end)
  }))
  setTimeout(end, 900)
}

function Track({ value, up, got }: { value: string | null; up?: boolean; got: (set: (v: string | null) => void) => void }) {
  const [v, set] = useState(value)
  got(set)
  return <GlassLens value={v} surface="hybrid" orientation={up ? 'vertical' : 'horizontal'} />
}
/** The lens over a row of buttons that carry `aria-pressed`: it slides to the pressed one, and can be dragged. */
function lens(row: HTMLElement, own: boolean) {
  if (mounts.has(row)) return
  row.setAttribute('role', 'radiogroup')
  const options = () => [...row.querySelectorAll<HTMLElement>('button[aria-pressed]')]
  const mark = () => {
    let on: string | null = null
    for (const b of options()) {
      const is = b.getAttribute('aria-pressed') === 'true'
      if (b.getAttribute('role') !== 'radio') b.setAttribute('role', 'radio')
      if (b.getAttribute('aria-checked') !== String(is)) b.setAttribute('aria-checked', String(is))
      const hl = b.querySelector(':scope > [data-glass-highlight]')
      if (is) on = b.id || b.dataset.tool || b.dataset.v || b.textContent || ''
      if (is && !hl) {
        const s = document.createElement('span')
        s.setAttribute('data-glass-highlight', '')
        s.setAttribute('aria-hidden', 'true')
        b.append(s)
      } else if (!is) hl?.remove()
    }
    return on
  }
  let set = (_: string | null) => {}
  const first = mark()
  row.setAttribute('data-glass-host', '')
  put(row, <>{own && <GlassLayer surface="hybrid" swell={false} optics={{ pointerLight: false }} />}<Track value={first} got={(s) => (set = s)} /></>)
  new MutationObserver(() => set(mark())).observe(row, { subtree: true, childList: true, attributes: true, attributeFilter: ['aria-pressed'] })
}

/** The native control stays in the page, hidden, as the source of truth; the glass one stands beside it. */
function beside(input: HTMLElement, node: ReactNode, className: string) {
  const box = document.createElement('span')
  box.className = className
  input.after(box)
  input.classList.add('gn')
  input.tabIndex = -1
  input.setAttribute('aria-hidden', 'true')
  const root = createRoot(box)
  // (Inside a <label> a click on a list's row would go on to the native control and open its own list.)
  box.addEventListener('click', (e) => e.preventDefault())
  flushSync(() => root.render(<Safe>{node}</Safe>))
  // On a pane that already is glass the trigger is filled: two sheets of glass over each other show the page twice.
  box.querySelector('[data-glass-host]')?.setAttribute('data-glass-fill', '')
}
/** Calls `fn` when the page's own code writes `prop`, which fires no event. */
function written(input: HTMLElement, prop: string, fn: () => void) {
  const own = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(input), prop)!
  Object.defineProperty(input, prop, { configurable: true, get() { return own.get!.call(this) }, set(v) { own.set!.call(this, v); fn() } })
}
const fire = (input: HTMLElement, ...types: string[]) => types.forEach((t) => input.dispatchEvent(new Event(t, { bubbles: true })))
const nameOf = (input: HTMLElement) => input.getAttribute('aria-label') || input.title || input.closest('label')?.firstChild?.textContent?.trim() || ''

function SelectOf({ input }: { input: HTMLSelectElement }) {
  const [, again] = useState(0)
  const [ready] = useState(() => { const f = () => again((n) => n + 1); written(input, 'value', f); input.addEventListener('change', f); new MutationObserver(f).observe(input, { attributes: true, childList: true, subtree: true }); return true })
  void ready
  // (An empty value is a choice of its own here, and the list needs a name for it.)
  return <GlassSelect label={<span className="sr-only">{nameOf(input)}</span>} disabled={input.disabled} value={input.value || '-'} options={[...input.options].map((o) => ({ value: o.value || '-', label: o.text }))} onValueChange={(v) => { input.value = !v || v === '-' ? '' : v; fire(input, 'input', 'change') }} />
}
function CheckOf({ input }: { input: HTMLInputElement }) {
  const [on, set] = useState(input.checked)
  const [ready] = useState(() => { const f = () => set(input.checked); written(input, 'checked', f); input.addEventListener('change', f); return true })
  void ready
  return <Checkbox checked={on} label="" size="sm" color="#0a84ff" onChange={(v) => { if (v === input.checked) return; input.checked = v; fire(input, 'input', 'change') }} />
}
function RangeOf({ input }: { input: HTMLInputElement }) {
  const [, again] = useState(0)
  const [ready] = useState(() => { const f = () => again((n) => n + 1); written(input, 'value', f); written(input, 'max', f); input.addEventListener('input', f); return true })
  void ready
  return <RangeSlider label={nameOf(input)} showValue={false} size="sm" color="#0a84ff" min={+input.min || 0} max={+input.max || 100} step={+input.step || 1} value={+input.value} onChange={(v) => { if (v === +input.value) return; input.value = String(v); fire(input, 'input', 'change') }} />
}
const done = new WeakSet<Element>()
function control(input: HTMLElement) {
  // (The glass controls hold a native input of their own.)
  if (done.has(input) || input.closest('.gsel, .gchk, .grng')) return
  done.add(input)
  if (input instanceof HTMLSelectElement) beside(input, <SelectOf input={input} />, 'gsel')
  else if (input instanceof HTMLInputElement && input.type === 'checkbox') beside(input, <CheckOf input={input} />, 'gchk')
  else if (input instanceof HTMLInputElement && input.type === 'range') beside(input, <RangeOf input={input} />, 'grng')
}

/** Without a graphics card the browser draws WebGL on the processor, a fifth of a second a frame: there Nabro keeps its plain CSS look. `localStorage.glass = '1'` asks for the glass anyway. */
function slow() {
  try {
    if (localStorage.glass === '1') return false
    const gl = document.createElement('canvas').getContext('webgl2'), info = gl?.getExtension('WEBGL_debug_renderer_info')
    const name = gl && info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : ''
    gl?.getExtension('WEBGL_lose_context')?.loseContext()
    return /swiftshader|llvmpipe|software|basic render/i.test(name)
  } catch { return false }
}
const on = !matchMedia('(prefers-reduced-transparency: reduce)').matches && !slow() && !!getGlassEngine()
;(window as unknown as { NBG: unknown }).NBG = { on, layer, anchor, lens, control, menuOpen, menuShut, drop, has: (e: Element) => mounts.has(e), hosts: () => mounts.keys() }
