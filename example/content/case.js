import { expandableButton, stateLayout } from '@local/prv'

export function node(tag, className, text) {
  const el = document.createElement(tag)
  el.className = className
  if (text !== undefined) el.textContent = text
  return el
}

// The slide canvas is fixed at 1280 × 720. Each disclosure gets its own row.
export function details(items, initialState) {
  const components = {}
  for (const [id, label, detail] of items) {
    components[id] = expandableButton(label, { detail })
  }
  return stateLayout({
    components, initialState,
    states(open) {
      let y = 0
      const frames = {}
      items.forEach(([id], i) => {
        const height = open[i] ? 124 : 60
        frames[id] = { x: 0, y, width: 416, height }
        y += height + 12
      })
      return frames
    }
  })
}

export function casePage({ intro, visual, panel, source }) {
  const article = node('article', 'case-page')
  const spread = node('div', 'case-spread')
  spread.append(visual, panel)
  article.append(node('p', 'case-intro', intro), spread, node('p', 'case-source', source))
  return article
}

export function plate(caption) {
  const figure = node('figure', 'case-plate')
  figure.append(node('figcaption', 'plate-title', caption))
  return figure
}
