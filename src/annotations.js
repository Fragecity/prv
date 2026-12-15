import { element } from './content.js'

const svgNamespace = 'http://www.w3.org/2000/svg'
const eraserRadius = 14
const inkColors = [
  ['红色', '#ce3439'], ['蓝色', '#2465bf'], ['绿色', '#16804a'],
  ['黑色', '#172127'], ['白色', '#ffffff']
]

function pointSegmentDistanceSq(p, a, b) {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const lengthSq = dx * dx + dy * dy
  if (lengthSq === 0) {
    const ex = p.x - a.x
    const ey = p.y - a.y
    return ex * ex + ey * ey
  }
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / lengthSq))
  const px = a.x + t * dx - p.x
  const py = a.y + t * dy - p.y
  return px * px + py * py
}

function cross(o, a, b) {
  return (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x)
}

function onSegment(p, a, b) {
  return p.x >= Math.min(a.x, b.x) && p.x <= Math.max(a.x, b.x)
    && p.y >= Math.min(a.y, b.y) && p.y <= Math.max(a.y, b.y)
}

function segmentsIntersect(a, b, c, d) {
  const d1 = cross(c, d, a)
  const d2 = cross(c, d, b)
  const d3 = cross(a, b, c)
  const d4 = cross(a, b, d)
  if (((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0))
      && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0))) {
    return true
  }
  return (d1 === 0 && onSegment(a, c, d))
    || (d2 === 0 && onSegment(b, c, d))
    || (d3 === 0 && onSegment(c, a, b))
    || (d4 === 0 && onSegment(d, a, b))
}

function segmentDistanceSq(a, b, c, d) {
  if (segmentsIntersect(a, b, c, d)) return 0
  return Math.min(
    pointSegmentDistanceSq(a, c, d),
    pointSegmentDistanceSq(b, c, d),
    pointSegmentDistanceSq(c, a, b),
    pointSegmentDistanceSq(d, a, b)
  )
}

function hitsStroke(line, a, b, radiusSq) {
  const { points } = line
  const count = points.numberOfItems
  if (count === 0) return false
  if (count === 1) return pointSegmentDistanceSq(points.getItem(0), a, b) <= radiusSq
  for (let i = 1; i < count; i++) {
    if (segmentDistanceSq(points.getItem(i - 1), points.getItem(i), a, b) <= radiusSq) {
      return true
    }
  }
  return false
}

export function attachAnnotationTools(deck) {
  const root = deck.getRevealElement()
  const menu = element('div', 'prv-tool-menu')
  menu.setAttribute('role', 'group')
  menu.setAttribute('aria-label', '放映工具')
  menu.dataset.preventSwipe = ''
  const laser = element('div', 'prv-laser')
  laser.setAttribute('aria-hidden', 'true')
  const eraser = element('div', 'prv-eraser')
  eraser.setAttribute('aria-hidden', 'true')
  const layers = new Map()
  const history = new Map()
  const listeners = new AbortController()
  const { signal } = listeners
  let tool = 'pointer'
  let inkColor = inkColors[0][1]
  let stroke
  let erasing

  function record(slide, entry) {
    let entries = history.get(slide)
    if (!entries) {
      entries = []
      history.set(slide, entries)
    }
    entries.push(entry)
  }

  function finishStroke() {
    if (stroke) {
      const { layer, pointerId } = stroke
      stroke = null
      if (layer.hasPointerCapture(pointerId)) layer.releasePointerCapture(pointerId)
    }
    if (erasing) {
      const { slide, layer, pointerId, removed } = erasing
      erasing = null
      eraser.classList.remove('is-active')
      if (layer.hasPointerCapture(pointerId)) layer.releasePointerCapture(pointerId)
      if (removed.length) record(slide, { type: 'remove', items: removed })
    }
  }

  function hideCursors() {
    laser.remove()
    eraser.remove()
  }

  function syncTool() {
    menu.remove()
    hideCursors()
    finishStroke()
    root.dataset.prvTool = tool
    const slide = deck.getCurrentSlide()
    if ((tool !== 'pen' && tool !== 'eraser') || !slide || layers.has(slide)) return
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
  for (const [value, label] of [['pointer', '普通指针'], ['laser', '激光笔'], ['pen', '画笔'], ['eraser', '橡皮']]) {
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
    const slide = deck.getCurrentSlide()
    const layer = layers.get(slide)
    if (layer?.childElementCount) {
      const items = [...layer.children].map(line => ({ line, next: line.nextElementSibling }))
      layer.replaceChildren()
      record(slide, { type: 'remove', items })
    }
    menu.remove()
    root.focus({ preventScroll: true })
  })
  menu.append(clear)
  root.addEventListener('contextmenu', event => {
    if (deck.isOverview() || deck.isPaused() || deck.isPrintView()) return
    event.preventDefault()
    finishStroke()
    hideCursors()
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

  function layerPoint(layer, event) {
    const bounds = layer.getBoundingClientRect()
    const point = layer.createSVGPoint()
    point.x = (event.clientX - bounds.left) * layer.viewBox.baseVal.width / bounds.width
    point.y = (event.clientY - bounds.top) * layer.viewBox.baseVal.height / bounds.height
    return point
  }

  function appendPoint(event) {
    const { layer, line } = stroke
    line.points.appendItem(layerPoint(layer, event))
  }

  function eraseAlong(a, b) {
    const { layer, removed } = erasing
    const radiusSq = eraserRadius * eraserRadius
    for (const line of [...layer.children]) {
      if (hitsStroke(line, a, b, radiusSq)) {
        removed.push({ line, next: line.nextElementSibling })
        line.remove()
      }
    }
  }

  function positionEraser(event) {
    if (!deck.getCurrentSlide()?.contains(event.target) || event.target.closest('.prv-footer')) {
      eraser.remove()
      return
    }
    const layer = layers.get(deck.getCurrentSlide())
    const scale = layer ? layer.getBoundingClientRect().width / layer.viewBox.baseVal.width : 1
    const diameter = Math.max(14, Math.round(eraserRadius * 2 * scale))
    const bounds = root.getBoundingClientRect()
    eraser.style.width = diameter + 'px'
    eraser.style.height = diameter + 'px'
    eraser.style.left = (event.clientX - bounds.left) + 'px'
    eraser.style.top = (event.clientY - bounds.top) + 'px'
    eraser.classList.toggle('is-active', Boolean(erasing))
    if (!eraser.isConnected) root.append(eraser)
  }

  root.addEventListener('pointerdown', event => {
    if (menu.isConnected) {
      if (!menu.contains(event.target)) menu.remove()
      return
    }
    const slide = deck.getCurrentSlide()
    const layer = layers.get(slide)
    if (event.target !== layer || !event.isPrimary || event.button !== 0) return
    if (tool === 'pen') {
      event.preventDefault()
      root.focus({ preventScroll: true })
      const line = document.createElementNS(svgNamespace, 'polyline')
      line.setAttribute('stroke', inkColor)
      layer.append(line)
      record(slide, { type: 'add', line })
      stroke = { layer, line, pointerId: event.pointerId }
      layer.setPointerCapture(event.pointerId)
      appendPoint(event)
    } else if (tool === 'eraser') {
      event.preventDefault()
      root.focus({ preventScroll: true })
      const point = layerPoint(layer, event)
      erasing = { slide, layer, pointerId: event.pointerId, last: point, removed: [] }
      layer.setPointerCapture(event.pointerId)
      positionEraser(event)
      eraseAlong(point, point)
    }
  }, { signal })
  root.addEventListener('pointermove', event => {
    if (stroke?.pointerId === event.pointerId) {
      appendPoint(event)
    } else if (erasing?.pointerId === event.pointerId) {
      const point = layerPoint(erasing.layer, event)
      eraseAlong(erasing.last, point)
      erasing.last = point
      positionEraser(event)
    } else if (tool === 'laser' && !menu.isConnected) {
      if (!deck.getCurrentSlide()?.contains(event.target) || event.target.closest('.prv-footer')) {
        laser.remove()
        return
      }
      const bounds = root.getBoundingClientRect()
      laser.style.left = (event.clientX - bounds.left) + 'px'
      laser.style.top = (event.clientY - bounds.top) + 'px'
      if (!laser.isConnected) root.append(laser)
    } else if (tool === 'eraser' && !menu.isConnected) {
      positionEraser(event)
    }
  }, { signal })
  root.addEventListener('pointerup', event => {
    if (event.pointerType !== 'mouse') hideCursors()
    if (stroke?.pointerId === event.pointerId) {
      appendPoint(event)
      finishStroke()
    } else if (erasing?.pointerId === event.pointerId) {
      const point = layerPoint(erasing.layer, event)
      eraseAlong(erasing.last, point)
      finishStroke()
    }
  }, { signal })
  for (const type of ['pointercancel', 'lostpointercapture']) {
    root.addEventListener(type, event => {
      if (event.pointerId === stroke?.pointerId || event.pointerId === erasing?.pointerId) {
        finishStroke()
      }
    }, { signal })
  }
  root.addEventListener('pointerleave', hideCursors, { signal })
  menu.addEventListener('focusout', event => {
    if (event.relatedTarget && !menu.contains(event.relatedTarget)) menu.remove()
  })
  root.addEventListener('keydown', event => {
    if (event.key.toLowerCase() === 'z' && (event.ctrlKey || event.metaKey) && !event.shiftKey && !event.altKey
        && !event.target.isContentEditable && !event.target.closest('input, textarea, select')
        && !deck.isOverview() && !deck.isPaused()) {
      const slide = deck.getCurrentSlide()
      const layer = layers.get(slide)
      const entries = history.get(slide)
      const hasPending = erasing?.slide === slide && erasing.removed.length > 0
      if (!layer || (!entries?.length && !hasPending)) return
      event.preventDefault()
      event.stopPropagation()
      if (!event.repeat) {
        finishStroke()
        const entry = history.get(slide)?.pop()
        if (!entry) return
        if (entry.type === 'add') {
          entry.line.remove()
        } else if (entry.type === 'remove') {
          for (let i = entry.items.length - 1; i >= 0; i--) {
            const { line, next } = entry.items[i]
            layer.insertBefore(line, next?.parentNode === layer ? next : null)
          }
        }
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
      hideCursors()
      for (const layer of layers.values()) layer.remove()
      layers.clear()
      history.clear()
      delete root.dataset.prvTool
    }
  })
}
