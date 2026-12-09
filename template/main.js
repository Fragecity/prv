import { collectSections, createPresentation } from '@local/prv'

const entries = import.meta.glob('./content/*/{section,page[0-9]*/main}.{js,ts}', {
  eager: true,
  import: 'default'
})

const title = '图片压缩实验'
document.title = title
createPresentation('#presentation', {
  title,
  subtitle: '同一组图片改用 WebP 后，文件能缩小多少？',
  author: '报告人姓名',
  sections: collectSections(entries)
})
