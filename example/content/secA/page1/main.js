import { casePage, details, node, plate } from '../../case.js'

export default {
  title: '一个 token 经过哪三次投影？',
  content() {
    const graph = plate('DeepSeek-V4.1-Flash  /  单个专家的计算路径')
    const path = node('div', 'expert-path')
    const branches = node('div', 'expert-branches')
    for (const projection of ['gate', 'up']) {
      const branch = node('div', 'expert-op')
      branch.append(node('strong', '', projection), node('span', '', '5120 → 2304'))
      branches.append(branch)
    }
    path.append(node('p', 'tensor', '输入 X  ·  1 × 5120'), branches,
      node('p', 'expert-merge', '激活、截断、逐元素相乘，再乘路由权重'),
      node('p', 'expert-op', 'down　2304 → 5120'), node('p', 'tensor', '输出 Y  ·  1 × 5120'))
    graph.append(path)
    return casePage({
      intro: '固定 M = 1，即这个专家只收到一个 token。三次矩阵投影都退化为矩阵–向量乘法（GEMV）。',
      visual: graph,
      panel: details([
        ['shape', '为什么选 M = 1？', '每组权重只服务一个 token。这个形状能单独检验小规模解码时的延迟预测。'],
        ['dense', '仿真覆盖哪部分？', 'LLMCompass 累加 gate、up、down 的耗时。A800 对照实验用 BF16 权重执行这三次投影。'],
        ['scope', '完整专家还要做什么？', '量化、类型转换和逐元素运算都有开销。跨卡路由通信也在本次单卡对照范围之外。']
      ], [0, 1, 0]),
      source: '《计算芯片架构模拟》 · 第 26 页'
    })
  }
}
