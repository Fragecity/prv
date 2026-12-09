import { collectSections, createPresentation } from '@local/prv'
import university from './assets/sustech.svg'
import lab from './assets/shanghai-ai-lab.webp'

const entries = import.meta.glob('./content/*/{section,page[0-9]*/main}.{js,ts}', {
  eager: true,
  import: 'default'
})

createPresentation('#presentation', {
  theme: 'case-study',
  title: 'A800 单专家推理',
  subtitle: '从三次投影的耗时预测，到单卡实测验证',
  author: 'Bian Kaiming',
  advisor: 'Fu Rong',
  logoLeft: { src: university, alt: '南方科技大学', height: 66 },
  logoRight: { src: lab, alt: '上海人工智能实验室', height: 54 },
  sections: collectSections(entries)
})
