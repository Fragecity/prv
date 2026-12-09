import { element } from './content.js'

// A separate document keeps slide IDs, SVG references and Reveal's slide queries isolated.
function createThumbnail(root, width, height) {
  const popup = element('div', 'prv-seek-preview')
  popup.inert = true
  popup.setAttribute('aria-hidden', 'true')
  const frame = element('iframe')
  frame.title = '目标页缩略图'
  frame.setAttribute('sandbox', 'allow-same-origin')
  frame.style.width = width + 'px'
  frame.style.height = height + 'px'
  const caption = element('div', 'prv-seek-caption')
  popup.append(frame, caption)
  root.append(popup)

  const doc = frame.contentDocument
  const base = doc.createElement('base')
  base.href = document.baseURI
  doc.head.append(base)
  for (const sheet of document.querySelectorAll('style, link[rel~="stylesheet"]')) {
    doc.head.append(doc.importNode(sheet, true))
  }
  doc.documentElement.lang = document.documentElement.lang
  doc.body.style.cssText = 'height:100vh; margin:0; overflow:hidden'
  const surface = doc.importNode(root, false)
  const slides = doc.createElement('div')
  slides.className = 'slides'
  surface.append(slides)
  doc.body.append(surface)

  function show(slide, label) {
    const copy = doc.importNode(slide, true)
    copy.classList.remove('past', 'future')
    copy.classList.add('present')
    copy.hidden = false
    copy.style.display = 'block'
    copy.querySelectorAll('.notes, .prv-page-menu, script, iframe, object, embed').forEach(node => node.remove())
    for (const media of copy.querySelectorAll('audio, video')) {
      media.removeAttribute('autoplay')
      media.preload = 'none'
    }
    for (const img of copy.querySelectorAll('img[data-src]')) img.src = img.dataset.src
    const canvases = slide.querySelectorAll('canvas')
    copy.querySelectorAll('canvas').forEach((canvas, i) => {
      if (canvases[i].width && canvases[i].height) canvas.getContext('2d')?.drawImage(canvases[i], 0, 0)
    })
    slides.replaceChildren(copy)
    caption.textContent = label
  }

  function position(input) {
    const bounds = root.getBoundingClientRect()
    const bar = input.getBoundingClientRect()
    const fraction = input.valueAsNumber / Number(input.max)
    const thumb = bar.left - bounds.left + bar.width * fraction
    const size = Math.min(280, bounds.width * .6, bounds.height * .32 * width / height)
    const scale = size / width
    popup.style.width = size + 'px'
    frame.style.transform = 'scale(' + scale + ')'
    caption.style.marginTop = (height * scale) + 'px'
    popup.style.left = Math.max(4, Math.min(thumb - size / 2, bounds.width - size - 4)) + 'px'
    popup.style.top = Math.max(4, bar.top - bounds.top - popup.offsetHeight - 6) + 'px'
  }
  return { popup, show, position }
}

export function attachSeekPreview(deck) {
  const root = deck.getRevealElement()
  let drag

  function update() {
    if (!drag) return
    const { input, thumbnail } = drag
    const target = input.valueAsNumber
    if (target !== drag.target) {
      thumbnail.show(deck.getSlide(target), input.getAttribute('aria-valuetext'))
      drag.target = target
    }
    thumbnail.position(input)
  }
  function close() {
    if (!drag) return
    drag.listeners.abort()
    drag.thumbnail.popup.remove()
    drag = null
  }
  root.addEventListener('pointerdown', event => {
    const input = event.target
    if (!input.matches('.prv-seek') || event.button !== 0 || !event.isPrimary) return
    close()
    const { width, height } = deck.getComputedSlideSize()
    const listeners = new AbortController()
    const { signal } = listeners
    drag = { input, thumbnail: createThumbnail(root, width, height), listeners }
    input.addEventListener('input', update, { signal })
    for (const type of ['pointerup', 'pointercancel']) {
      window.addEventListener(type, end => {
        if (end.pointerId === event.pointerId) close()
      }, { capture: true, signal })
    }
    input.addEventListener('blur', close, { signal })
    window.addEventListener('blur', close, { signal })
    update()
  })
  deck.on('slidechanged', close)
  deck.on('overviewshown', close)
}
