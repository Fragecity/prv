import { expandableButton, stateLayout } from '@local/prv'
import { casePage, node, plate } from '../../case.js'

export default {
  title: '40.5 μs 的预测从哪里来？',
  content() {
    const formula = plate('LLMCompass  /  三次投影的合计耗时')
    const result = node('div', 'estimate')
    result.append(node('span', '', '校准带宽下的模型预测'), node('strong', '', '40.5 μs'))
    formula.append(result, node('p', 'formula', '70.8 MB ÷ 1749 GB/s ≈ 40.5 μs'),
      node('p', 'plate-note', '带宽下界可作数量级校验。三组 BF16 权重共约 70.8 MB，每组从显存读取一次。'))
    const model = expandableButton('等效硬件模型', {
      children: {
        compute: expandableButton('计算资源', { detail: '108 个 SM 工作在 1.41 GHz，每个 SM 含四个等效矩阵单元。' }),
        memory: expandableButton('存储层次', { detail: '片内 SRAM → 40 MiB L2 → 80 GB HBM，校准最外层的读写带宽。' })
      }
    })
    const panel = stateLayout({
      components: {
        model,
        mapping: expandableButton('分块如何计时？', { detail: 'Mapper 搜索分块与调度，模拟器估计各块的读写和计算耗时，再汇总三次投影。' })
      },
      initialState: [[0, 1], 0],
      states([hardware, mapping]) {
        const [compute, memory] = hardware || [0, 0]
        const computeH = compute ? 110 : 52
        const memoryH = memory ? 110 : 52
        const modelH = hardware ? 78 + computeH + memoryH : 60
        return {
          model: { x: 0, y: 0, width: 416, height: modelH },
          compute: { x: 12, y: 54, width: 392, height: computeH },
          memory: { x: 12, y: 62 + computeH, width: 392, height: memoryH },
          mapping: { x: 0, y: modelH + 12, width: 416, height: mapping ? 118 : 60 }
        }
      }
    })
    return casePage({
      intro: '用 A100 FP16 等效模型描述计算资源，再将 HBM 带宽设为 A800 的拷贝校准值。',
      visual: formula, panel, source: '《计算芯片架构模拟》 · 第 25–27 页'
    })
  }
}
