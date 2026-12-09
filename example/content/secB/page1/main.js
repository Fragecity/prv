import { comparisonBars } from '@local/prv'
import { casePage, details, node, plate } from '../../case.js'

export default {
  title: '带宽校准后，实测还差多少？',
  content() {
    const chart = plate('三次稠密投影的总耗时  /  μs')
    const bars = comparisonBars([
      ['prediction', 'LLMCompass 预测', 40.5],
      ['measurement', 'Triton 实测', 55.1],
      ['measurement', 'cuBLAS 实测', 65.8]
    ], 70)
    const note = node('p', 'plate-note', '同一输入形状、同一张 A800，两个实现的耗时分别比模型预测长 ')
    note.append(node('strong', 'timing-gap', '36%'), ' 和 ', node('strong', 'timing-gap', '63%'), '。')
    chart.append(bars, note)
    return casePage({
      intro: '拷贝带宽实测为 1739.9 GB/s，与模型输入仅差 0.52%。同样的带宽仍不足以解释 GEMV 的实际耗时。',
      visual: chart,
      panel: details([
        ['timing', '55.1 和 65.8 μs 怎么测？', '用 CUDA Graph 批量计时。每个随机种子先取中位数，再对三个种子的结果求均值。'],
        ['cache', '怎样控制缓存复用？', '轮换八套权重，总量超过 L2 容量。一次专家执行期间允许各阶段复用缓存。'],
        ['delta', '36% 和 63% 怎么算？', '以预测耗时为分母，计算（实测 − 预测）÷ 预测。两个百分比均按原始数据取整。']
      ], [1, 0, 0]),
      source: '《计算芯片架构模拟》 · 第 27 页，直接预测对照'
    })
  }
}
