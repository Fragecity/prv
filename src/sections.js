const directoryOrder = new Intl.Collator('en', { numeric: true })

function sortedEntries(map) {
  return [...map].sort(([a], [b]) => directoryOrder.compare(a, b) || a.localeCompare(b, 'en'))
}

/** Group the section and page entry points returned by the content directory glob. */
export function collectSections(modules) {
  const sections = new Map()
  for (const [path, entry] of Object.entries(modules)) {
    const parts = path.split('/')
    const isPage = /^main\.(js|ts)$/.test(parts.at(-1))
    const folder = parts.at(isPage ? -3 : -2)
    if (!sections.has(folder)) sections.set(folder, { pages: new Map() })
    const section = sections.get(folder)

    if (!entry?.title) throw new TypeError(path + ' 需要默认导出包含 title 的对象')
    if (isPage) {
      const page = parts.at(-2)
      if (section.pages.has(page)) throw new Error(path + ' 与同目录的页面入口重复')
      section.pages.set(page, entry)
    } else {
      if (section.title) throw new Error(path + ' 与同目录的章节配置重复')
      section.title = entry.title
    }
  }

  return sortedEntries(sections).map(([folder, section]) => ({
    title: section.title ?? folder,
    slides: sortedEntries(section.pages).map(([, page]) => page)
  }))
}
