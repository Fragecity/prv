import { element } from './content.js'

const buttonOptions = new WeakMap()

// A single accent generates the hover and expanded tones in the theme.
const colorProperties = {
  accent: '--button-accent',
  text: '--button-text',
  background: '--button-background',
  border: '--button-border',
  expandedBackground: '--button-expanded-background',
  expandedBorder: '--button-expanded-border'
}

export function defaultButtonColors({ depth = 0 } = {}) {
  return { accent: depth === 0 ? '#526984' : '#756682' }
}

function applyColors(button, colors) {
  for (const [key, value] of Object.entries(colors)) {
    if (!Object.hasOwn(colorProperties, key)) throw new TypeError('未知按钮配色项：' + key)
    if (typeof value !== 'string' || !CSS.supports('color', value)) {
      throw new TypeError('无效的按钮颜色 ' + key + '：' + value)
    }
    button.style.setProperty(colorProperties[key], value)
  }
}

export function configureButtonColors(root, palette) {
  if (!palette) return
  for (const button of root.querySelectorAll('.prv-expandable')) {
    const options = buttonOptions.get(button)
    if (!options) continue
    const colors = typeof palette === 'function' ? palette({ ...options.context }) : palette
    applyColors(button, { ...colors, ...options.colors })
  }
}

export function expandableButton(label, options = {}, legacyDetail) {
  const button = element('button', 'prv-expandable')
  const named = typeof options === 'string'
  const { detail, children = {}, colors = {} } = named ? { detail: legacyDetail } : options
  const context = { id: undefined, label, depth: 0, hasChildren: Object.keys(children).length > 0 }
  buttonOptions.set(button, { children, named, colors, context })
  applyColors(button, { ...defaultButtonColors(context), ...colors })
  button.type = 'button'
  if (named) button.dataset.expandState = options
  if (context.hasChildren) button.classList.add('prv-expandable-parent')
  button.dataset.preventSwipe = ''
  button.setAttribute('aria-expanded', 'false')
  button.append(element('span', 'prv-expandable-label', label))
  if (detail) button.append(element('span', 'prv-expandable-detail', detail))
  button.addEventListener('keydown', event => {
    // Let the browser activate the button without Reveal consuming Space or Enter.
    if (event.key === ' ' || event.key === 'Enter') event.stopPropagation()
  })
  return button
}

function checkFrame(frame, state, id) {
  if (!frame || ![frame.x, frame.y, frame.width, frame.height].every(Number.isFinite)
      || frame.width <= 0 || frame.height <= 0) {
    throw new TypeError(state + ' 中的 ' + id + ' 需要有效的 x、y 和正数 width、height')
  }
}

function position(slot, { x, y, width, height }) {
  Object.assign(slot.style, {
    left: x + 'px', top: y + 'px', width: width + 'px', height: height + 'px'
  })
}

function mountItem(parent, component, id, depth = 0) {
  const options = buttonOptions.get(component)
  if (options) {
    Object.assign(options.context, { id, depth })
    if (depth) applyColors(component, { ...defaultButtonColors(options.context), ...options.colors })
  }
  const slot = element('div', 'prv-state-item')
  slot.append(component)
  parent.append(slot)
  return slot
}

function namedLayout({ initialState, components, states }) {
  if (!Object.hasOwn(states, initialState)) throw new Error('找不到初始状态：' + initialState)
  const entries = Object.entries(components)
  for (const [state, frames] of Object.entries(states)) {
    for (const id of Object.keys(frames)) {
      if (!Object.hasOwn(components, id)) throw new Error(state + ' 中有未知组件：' + id)
    }
    for (const [id] of entries) {
      checkFrame(frames[id], state, id)
    }
  }

  const layout = element('div', 'prv-state-layout')
  const items = entries.map(([id, component]) => {
    if (buttonOptions.get(component)?.named === false) throw new Error(id + ' 需要命名状态目标')
    const slot = mountItem(layout, component, id)
    const target = component.dataset?.expandState
    if (target !== undefined) {
      if (!Object.hasOwn(states, target) || target === initialState) {
        throw new Error(id + ' 的展开目标必须是初始状态以外的已定义状态：' + target)
      }
      component.addEventListener('click', () => {
        setState(layout.dataset.state === target ? initialState : target)
      })
    }
    return { id, slot, component, target }
  })

  function setState(state) {
    layout.dataset.state = state
    for (const { id, slot, component, target } of items) {
      position(slot, states[state][id])
      if (target !== undefined) component.setAttribute('aria-expanded', String(target === state))
    }
  }

  setState(initialState)
  return layout
}

function tupleKey(value) {
  return Array.isArray(value) ? '(' + value.map(tupleKey).join(',') + ')' : String(value)
}

/** Toggle one branch of the tuple, keeping its siblings as they are. */
function toggleAt(tuple, [index, ...rest], openValue) {
  const next = tuple.slice()
  if (rest.length) next[index] = toggleAt(tuple[index], rest, openValue)
  else next[index] = tuple[index] === 0 ? openValue : 0
  return next
}

export function stateLayout({ initialState, components, states }) {
  if (typeof initialState === 'string') return namedLayout({ initialState, components, states })

  const layout = element('div', 'prv-state-layout')
  const ids = new Set()
  const byTuple = typeof states === 'function' ? null : new Map(
    Object.entries(states).map(([key, frames]) => [key.replace(/\s/g, ''), frames])
  )
  let current

  function mountGroup(parent, components, parentPath) {
    const items = []
    const collapsed = []
    for (const [id, component] of Object.entries(components)) {
      if (ids.has(id)) throw new Error('组件名称重复：' + id)
      ids.add(id)
      const slot = mountItem(parent, component, id, parentPath.length)
      const options = buttonOptions.get(component)
      const item = { id, component, slot }
      items.push(item)
      if (!options) continue
      if (options.named) throw new Error(id + ' 在元组布局中应使用按钮选项对象')
      item.index = collapsed.length
      collapsed.push(0)
      const path = [...parentPath, item.index]
      item.children = mountGroup(slot, options.children, path)
      const openValue = item.children.collapsed.length ? item.children.collapsed : 1
      component.addEventListener('click', () => render(toggleAt(current, path, openValue)))
    }
    return { items, collapsed }
  }

  const root = mountGroup(layout, components, [])

  function render(tuple) {
    const key = tupleKey(tuple)
    const frames = byTuple ? byTuple.get(key) : states(tuple)
    if (!frames) throw new Error('缺少页面布局：' + key)
    for (const id of Object.keys(frames)) {
      if (!ids.has(id)) throw new Error(key + ' 中有未知组件：' + id)
    }

    // Validate the whole visible tree before changing focusable elements or geometry.
    const updates = []
    function collect(group, values) {
      if (!Array.isArray(values) || values.length !== group.collapsed.length) {
        throw new Error('元组与按钮数量不匹配：' + key)
      }
      for (const item of group.items) {
        checkFrame(frames[item.id], key, item.id)
        const value = values[item.index]
        updates.push({ item, value })
        if (!item.children || value === 0) continue
        if (item.children.collapsed.length) collect(item.children, value)
        else if (value === 1) collect(item.children, [])
        else throw new Error(item.id + ' 的状态必须为 0 或 1')
      }
    }
    collect(root, tuple)
    for (const { item, value } of updates) {
      position(item.slot, frames[item.id])
      if (item.children) {
        item.component.setAttribute('aria-expanded', String(value !== 0))
        for (const child of item.children.items) child.slot.hidden = value === 0
      }
    }
    current = tuple
    layout.dataset.state = key
  }

  render(initialState ?? root.collapsed)
  return layout
}
