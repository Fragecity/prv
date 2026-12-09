import { element } from './content.js'

const svgNamespace = 'http://www.w3.org/2000/svg'
const inkColors = [
  ['红色', '#ce3439'], ['蓝色', '#2465bf'], ['绿色', '#16804a'],
  ['黑色', '#172127'], ['白色', '#ffffff']
]

export function attachAnnotationTools(deck) {
  const root = deck.getRevealElement()
  const menu = element('div', 'prv-tool-menu')
  menu.setAttribute('role', 'group')
  menu.setAttribute('aria-label', '放映工具')
  menu.dataset.preventSwipe = ''
  const laser = element('div', 'prv-laser')
  laser.setAttribute('aria-hidden', 'true')
  const layers = new Map()
  const listeners = new AbortController()
  const { signal } = listeners
  let tool = 'pointer'
  let inkColor = inkColors[0][1]
  let stroke

  function finishStroke() {
    if (!stroke) return
    const { layer, pointerId } = stroke
    stroke = null
    if (layer.hasPointerCapture(pointerId)) layer.releasePointerCapture(pointerId)
  }

  function syncTool() {
    menu.remove()
    laser.remove()
    finishStroke()
    root.dataset.prvTool = tool
    const slide = deck.getCurrentSlide()
    if (tool !== 'pen' || !slide || layers.has(slide)) return
    const { width, height } = deck.getComputedSlideSize()
    const layer = document.createElementNS(svgNamespace, 'svg')
    layer.classList.add('prv-ink-layer')
    layer.setAttribute('viewBox', '0 0 ' + width + ' ' + height)
    layer.setAttribute('preserveAspectRatio', 'none')
    layer.setAttribute('aria-hidden', 'true')
    layer.setAttribute('data-prevent-swipe', '')
    slide.append(layer)
    layers.set(slide, layer)
  }

  function selectTool(value) {
    tool = value
    syncTool()
    root.focus({ preventScroll: true })
  }
  for (const [value, label] of [['pointer', '普通指针'], ['laser', '激光笔'], ['pen', '画笔']]) {
    const button = element('button', '', label)
    button.type = 'button'
    button.dataset.tool = value
    button.addEventListener('click', () => selectTool(value))
    menu.append(button)
  }
  const palette = element('fieldset', 'prv-ink-palette')
  palette.append(element('legend', '', '画笔颜色'))
  for (const [label, color] of inkColors) {
    const swatch = element('button', 'prv-ink-swatch')
    swatch.type = 'button'
    swatch.title = label
    swatch.setAttribute('aria-label', label)
    swatch.dataset.color = color
    swatch.style.setProperty('--ink-color', color)
    swatch.addEventListener('click', () => {
      inkColor = color
      selectTool('pen')
    })
    palette.append(swatch)
  }
  menu.append(palette)
  const clear = element('button', 'prv-clear-ink', '清除本页笔迹')
  clear.type = 'button'
  clear.addEventListener('click', () => {
    layers.get(deck.getCurrentSlide())?.replaceChildren()
    menu.remove()
    root.focus({ preventScroll: true })
  })
  menu.append(clear)
  root.addEventListener('contextmenu', event => {
    if (deck.isOverview() || deck.isPaused() || deck.isPrintView()) return
    event.preventDefault()
    finishStroke()
    laser.remove()
    for (const button of menu.querySelectorAll('[data-tool]')) {
      button.setAttribute('aria-pressed', String(button.dataset.tool === tool))
    }
    for (const swatch of palette.querySelectorAll('button')) {
      swatch.setAttribute('aria-pressed', String(swatch.dataset.color === inkColor))
    }
    clear.disabled = !layers.get(deck.getCurrentSlide())?.childElementCount
    root.append(menu)
    const rect = root.getBoundingClientRect()
    menu.style.left = Math.max(0, Math.min(event.clientX - rect.left, root.clientWidth - menu.offsetWidth)) + 'px'
    menu.style.top = Math.max(0, Math.min(event.clientY - rect.top, root.clientHeight - menu.offsetHeight)) + 'px'
    menu.querySelector('[aria-pressed="true"]').focus({ preventScroll: true })
  }, { signal })

  function appendPoint(event) {
    const { layer, line } = stroke
    const bounds = layer.getBoundingClientRect()
    const point = layer.createSVGPoint()
    point.x = (event.clientX - bounds.left) * layer.viewBox.baseVal.width / bounds.width
    point.y = (event.clientY - bounds.top) * layer.viewBox.baseVal.height / bounds.height
    line.points.appendItem(point)
  }
  root.addEventListener('pointerdown', event => {
    if (menu.isConnected) {
      if (!menu.contains(event.target)) menu.remove()
      return
    }
    const layer = layers.get(deck.getCurrentSlide())
    if (tool !== 'pen' || event.target !== layer || !event.isPrimary || event.button !== 0) return
    event.preventDefault()
    root.focus({ preventScroll: true })
    const line = document.createElementNS(svgNamespace, 'polyline')
    line.setAttribute('stroke', inkColor)
    layer.append(line)
    stroke = { layer, line, pointerId: event.pointerId }
    layer.setPointerCapture(event.pointerId)
    appendPoint(event)
  }, { signal })
  root.addEventListener('pointermove', event => {
    if (stroke?.pointerId === event.pointerId) {
      appendPoint(event)
    } else if (tool === 'laser' && !menu.isConnected) {
      if (!deck.getCurrentSlide()?.contains(event.target) || event.target.closest('.prv-footer')) {
        laser.remove()
        return
      }
      const bounds = root.getBoundingClientRect()
      laser.style.left = (event.clientX - bounds.left) + 'px'
      laser.style.top = (event.clientY - bounds.top) + 'px'
      if (!laser.isConnected) root.append(laser)
    }
  }, { signal })
  root.addEventListener('pointerup', event => {
    if (event.pointerType !== 'mouse') laser.remove()
    if (stroke?.pointerId !== event.pointerId) return
    appendPoint(event)
    finishStroke()
  }, { signal })
  for (const type of ['pointercancel', 'lostpointercapture']) {
    root.addEventListener(type, event => {
      if (event.pointerId === stroke?.pointerId) finishStroke()
    }, { signal })
  }
  root.addEventListener('pointerleave', () => laser.remove(), { signal })
  menu.addEventListener('focusout', event => {
    if (event.relatedTarget && !menu.contains(event.relatedTarget)) menu.remove()
  })
  root.addEventListener('keydown', event => {
    if (event.key.toLowerCase() === 'z' && (event.ctrlKey || event.metaKey) && !event.shiftKey && !event.altKey
        && !event.target.isContentEditable && !event.target.closest('input, textarea, select')
        && !deck.isOverview() && !deck.isPaused()) {
      const layer = layers.get(deck.getCurrentSlide())
      if (!layer?.lastElementChild) return
      event.preventDefault()
      event.stopPropagation()
      if (!event.repeat) {
        finishStroke()
        layer.lastElementChild.remove()
        clear.disabled = !layer.childElementCount
      }
      return
    }
    if (event.key === 'Escape' && (tool !== 'pointer' || menu.isConnected)) {
      event.preventDefault()
      event.stopPropagation()
      if (!menu.isConnected) tool = 'pointer'
      syncTool()
      root.focus({ preventScroll: true })
    } else if (menu.contains(event.target)) {
      event.stopPropagation()
      if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
        event.preventDefault()
        const items = [...menu.querySelectorAll('button:enabled')]
        items[(items.indexOf(event.target) + (event.key === 'ArrowUp' ? -1 : 1) + items.length) % items.length].focus()
      }
    }
  }, { capture: true, signal })
  root.addEventListener('slidechanged', syncTool, { signal })
  for (const type of ['overviewshown', 'paused']) {
    root.addEventListener(type, () => {
      tool = 'pointer'
      syncTool()
    }, { signal })
  }
  deck.registerPlugin({
    id: 'prv-annotations',
    destroy() {
      listeners.abort()
      finishStroke()
      menu.remove()
      laser.remove()
      for (const layer of layers.values()) layer.remove()
      layers.clear()
      delete root.dataset.prvTool
    }
  })
}
