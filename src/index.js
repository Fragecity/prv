import Reveal from 'reveal.js'
import Notes from 'reveal.js/plugin/notes/notes.esm.js'
import 'reveal.js/dist/reveal.css'
import './theme.css'
import './case-study.css'
import { element } from './content.js'
import { attachPageMenu, seekBar } from './navigation.js'
import { attachSeekPreview } from './seek-preview.js'
import { attachAnnotationTools } from './annotations.js'
import { configureButtonColors } from './state-layout.js'

export { bullets, card, columns, comparisonBars, figure, lead, table } from './content.js'
export { collectSections } from './sections.js'
export { defaultButtonColors, expandableButton, stateLayout } from './state-layout.js'

const number = n => String(n).padStart(2, '0')

function cover(config) {
  const slide = element('section', 'prv-cover')
  const layout = element('div', 'prv-cover-layout')
  const logos = element('div', 'prv-logos')
  const { logoLeft, logoRight } = config
  for (const [side, logo] of [['left', logoLeft], ['right', logoRight]]) {
    if (!logo) continue
    const img = element('img', 'prv-logo-' + side)
    img.src = logo.src
    img.alt = logo.alt ?? ''
    for (const dimension of ['width', 'height']) {
      if (Number.isFinite(logo[dimension]) && logo[dimension] > 0) {
        img.style[dimension] = logo[dimension] + 'px'
      }
    }
    if (img.style.width && !img.style.height) img.style.height = 'auto'
    logos.append(img)
  }
  const body = element('div', 'prv-cover-copy')
  const heading = element('header', 'prv-cover-heading')
  if (config.kicker) body.append(element('p', 'prv-kicker', config.kicker))
  heading.append(element('h1', '', config.title))
  if (config.subtitle) heading.append(element('p', 'prv-subtitle', config.subtitle))
  body.append(heading)
  if (config.author || config.advisor) {
    const authors = element('div', 'prv-authors')
    if (config.author) authors.append(element('span', 'prv-author', config.author))
    if (config.advisor) authors.append(element('span', '', '导师：' + config.advisor))
    body.append(authors)
  }
  if (config.institution) body.append(element('p', 'prv-institution', config.institution))
  if (config.date) body.append(element('p', 'prv-date', config.date))
  layout.append(logos, body)
  slide.append(layout)
  return slide
}

function contentsList(items, { twoColumns, numbered }) {
  const list = element('ol', 'prv-contents')
  list.classList.toggle('prv-two-columns', twoColumns)
  items.forEach(({ title, index }, i) => {
    const item = element('li')
    const link = element('a')
    link.href = '#/' + index
    if (numbered) link.append(element('span', 'prv-ordinal', number(i + 1)))
    link.append(element('span', '', title))
    item.append(link)
    list.append(item)
  })
  return list
}

function pageFooter(index, titles, showProgress, jump) {
  const footer = element('footer', 'prv-footer')
  const pageNumber = element('button', 'prv-page-number')
  pageNumber.type = 'button'
  pageNumber.dataset.preventSwipe = ''
  pageNumber.setAttribute('aria-label', '第 ' + index + ' 页，打开跳页菜单')
  pageNumber.setAttribute('aria-expanded', 'false')
  pageNumber.addEventListener('keydown', event => {
    if (event.key === 'Enter' || event.key === ' ') event.stopPropagation()
  })
  function preview(target) {
    pageNumber.textContent = target === 0 ? '封面' : target + ' / ' + (titles.length - 1)
  }
  preview(index)
  if (showProgress) footer.append(seekBar({ index, titles, label: '页面进度', jump, preview }))
  footer.append(pageNumber)
  return footer
}

function contentSlide(title, body, footer) {
  const slide = element('section', 'prv-page')
  const layout = element('div', 'prv-page-layout')
  layout.append(element('h2', '', title), body, footer)
  slide.append(layout)
  return slide
}

function divider(group, footer) {
  const slide = element('section', 'prv-divider')
  const layout = element('div', 'prv-divider-layout')
  layout.append(element('h2', '', group.title),
    contentsList(group.slides, { twoColumns: group.slides.length > 4, numbered: false }))
  slide.append(layout, footer)
  return slide
}

/** Mount a full-page deck, then return the initialized Reveal instance. */
export async function createPresentation(target, config, revealOptions = {}) {
  const host = typeof target === 'string' ? document.querySelector(target) : target
  if (!host) throw new Error('找不到演示稿的挂载元素')
  if (!config?.title || !Array.isArray(config.sections)) {
    throw new TypeError('演示稿需要 title 和 sections 数组')
  }

  const overview = config.overview !== false && config.sections.length > 0
  let nextIndex = overview ? 2 : 1
  const groups = config.sections.map(group => {
    const index = nextIndex++
    const slides = group.slides.map(slide => ({ ...slide, index: nextIndex++ }))
    return { title: group.title, index, slides }
  })
  const overviewTitle = config.overview || '目录'
  const titles = ['封面', ...(overview ? ['1 · ' + overviewTitle] : [])]
  for (const group of groups) {
    for (const page of [group, ...group.slides]) titles.push(page.index + ' · ' + page.title)
  }
  const jump = index => deck.slide(index)
  const footerFor = index => pageFooter(index, titles, config.progressBar !== false, jump)
  const slides = element('div', 'slides')
  slides.append(cover(config))
  if (overview) {
    const body = element('div', 'prv-overview-body')
    body.append(contentsList(groups, { twoColumns: groups.length > 3, numbered: true }))
    slides.append(contentSlide(overviewTitle, body, footerFor(1)))
  }
  groups.forEach(group => {
    slides.append(divider(group, footerFor(group.index)))
    for (const page of group.slides) {
      const body = element('div', 'prv-body')
      if (page.content) {
        const content = page.content()
        body.append(...(Array.isArray(content) ? content : [content]))
      } else if (page.html != null) {
        body.innerHTML = page.html
      }
      const slide = contentSlide(page.title, body, footerFor(page.index))
      if (page.notes) slide.append(element('aside', 'notes', page.notes))
      slides.append(slide)
    }
  })

  const root = element('div', 'reveal prv')
  if (config.theme === 'case-study') root.classList.add('prv-case-study')
  root.tabIndex = -1
  root.append(slides)
  configureButtonColors(root, config.buttonColors)
  host.replaceChildren(root)
  document.title = config.title
  const deck = new Reveal(root, {
    width: 1280, height: 720, margin: 0, maxScale: 4,
    center: false, hash: true, controls: true, controlsTutorial: false,
    progress: false, transition: 'fade', backgroundTransition: 'none',
    scrollActivationWidth: null, plugins: [Notes], ...revealOptions
  })
  await deck.initialize()
  attachSeekPreview(deck)
  attachPageMenu(deck, groups, titles, overview)
  attachAnnotationTools(deck)
  return deck
}
