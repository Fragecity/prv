import { element } from './content.js'

// The drag stays on its starting slide until the native range commits on release.
export function seekBar({ index, titles, label, jump, preview }) {
  const input = element('input', 'prv-seek')
  input.type = 'range'
  input.min = '0'
  input.max = String(titles.length - 1)
  input.value = String(index)
  input.dataset.preventSwipe = ''
  input.setAttribute('aria-label', label)

  function update() {
    const target = input.valueAsNumber
    input.style.setProperty('--prv-progress', (100 * target / (titles.length - 1)) + '%')
    input.setAttribute('aria-valuetext', titles[target])
    preview?.(target)
  }
  function reset() {
    input.value = String(index)
    update()
  }
  update()
  input.addEventListener('input', update)
  input.addEventListener('pointercancel', reset)
  input.addEventListener('change', () => {
    const target = input.valueAsNumber
    reset()
    if (target !== index) jump(target)
  })
  return input
}

/** Open one chapter-grouped page menu above the active slide's footer. */
export function attachPageMenu(deck, groups, titles, overview) {
  const root = deck.getRevealElement()
  const menu = element('nav', 'prv-page-menu')
  menu.setAttribute('aria-label', '跳转到页面')
  menu.dataset.preventSwipe = ''
  const options = []
  const disclosures = new Map()
  let opener

  function addPage(parent, index) {
    const button = element('button', '', titles[index])
    button.type = 'button'
    button.addEventListener('click', () => {
      close()
      deck.slide(index)
      deck.getCurrentSlide()?.querySelector('.prv-page-number')?.focus({ preventScroll: true })
    })
    parent.append(button)
    options[index] = button
  }
  addPage(menu, 0)
  if (overview) addPage(menu, 1)
  for (const group of groups) {
    const section = element('div', 'prv-menu-section')
    const chapter = element('button', 'prv-menu-chapter', titles[group.index])
    chapter.type = 'button'
    chapter.disabled = group.slides.length === 0
    options[group.index] = chapter
    section.append(chapter)
    if (group.slides.length) {
      const pages = element('div', 'prv-menu-pages')
      for (const page of group.slides) addPage(pages, page.index)
      function setExpanded(expanded) {
        pages.hidden = !expanded
        chapter.setAttribute('aria-expanded', String(expanded))
      }
      chapter.addEventListener('click', () => setExpanded(pages.hidden))
      disclosures.set(section, setExpanded)
      section.append(pages)
    }
    menu.append(section)
  }

  function close() {
    if (!opener) return
    opener.setAttribute('aria-expanded', 'false')
    opener = null
    menu.remove()
  }
  root.addEventListener('click', event => {
    const trigger = event.target.closest('.prv-page-number')
    if (!trigger) return
    if (trigger === opener) return close()
    close()
    opener = trigger
    opener.setAttribute('aria-expanded', 'true')
    const current = options[deck.getIndices().h]
    for (const [section, setExpanded] of disclosures) setExpanded(section.contains(current))
    menu.querySelector('[aria-current]')?.removeAttribute('aria-current')
    current.setAttribute('aria-current', 'page')
    opener.after(menu)
    if (!current.disabled) current.focus({ preventScroll: true })
    menu.scrollTop = current.offsetTop - menu.clientHeight / 2
  })
  root.addEventListener('pointerdown', event => {
    if (opener && !opener.contains(event.target) && !menu.contains(event.target)) close()
  })
  root.addEventListener('focusout', event => {
    if (opener && !menu.contains(event.relatedTarget) && event.relatedTarget !== opener) close()
  })
  root.addEventListener('keydown', event => {
    if (!opener || (event.target !== opener && !menu.contains(event.target))) return
    event.stopPropagation()
    if (event.key === 'Escape') {
      event.preventDefault()
      opener.focus({ preventScroll: true })
      close()
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      const visible = [...menu.querySelectorAll('button:enabled')].filter(button => !button.closest('[hidden]'))
      const index = visible.indexOf(event.target)
      visible[index + (event.key === 'ArrowDown' ? 1 : -1)]?.focus()
    }
  })
  deck.on('slidechanged', close)
  deck.on('overviewshown', close)
}
