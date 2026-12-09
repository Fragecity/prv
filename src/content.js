export function element(tag, className, text) {
  const node = document.createElement(tag)
  if (className) node.className = className
  if (text != null) node.textContent = text
  return node
}

export function lead(text) {
  return element('p', 'prv-lead', text)
}

export function card(title, text) {
  const node = element('div', 'prv-card')
  node.append(element('h3', '', title), element('p', '', text))
  return node
}

export function columns(...items) {
  const node = element('div', 'prv-columns')
  node.append(...items)
  return node
}

export function bullets(...items) {
  const list = element('ul')
  for (const text of items) list.append(element('li', '', text))
  return list
}

export function table(headers, rows, { rowHeaders = false } = {}) {
  const node = element('table')
  const header = node.createTHead().insertRow()
  for (const text of headers) {
    const cell = element('th', '', text)
    cell.scope = 'col'
    header.append(cell)
  }
  const body = node.createTBody()
  for (const values of rows) {
    const row = body.insertRow()
    values.forEach((text, index) => {
      if (rowHeaders && index === 0) {
        const cell = element('th', '', text)
        cell.scope = 'row'
        row.append(cell)
      } else {
        row.insertCell().textContent = text
      }
    })
  }
  return node
}

export function figure(src, { alt, caption } = {}) {
  const node = element('figure')
  const image = element('img')
  image.src = src
  image.alt = alt ?? ''
  node.append(image)
  if (caption) node.append(element('figcaption', '', caption))
  return node
}

export function comparisonBars(rows, max) {
  if (!Number.isFinite(max) || max <= 0) throw new RangeError('图表上限需要是正数')
  const chart = element('div', 'prv-timing-bars')
  for (const [role, label, value] of rows) {
    if (!Number.isFinite(value) || value < 0 || value > max) {
      throw new RangeError('图表数值需要在 0 和上限之间')
    }
    const row = element('div', 'prv-timing-row ' + role)
    const track = element('div', 'prv-timing-track')
    const bar = element('div', 'prv-timing-bar')
    bar.style.width = (value / max * 100) + '%'
    track.append(bar)
    row.append(element('span', '', label), element('strong', '', value), track)
    chart.append(row)
  }
  return chart
}
