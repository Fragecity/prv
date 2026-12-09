import { table } from '@local/prv'
import { casePage, details, node, plate } from '../../case.js'

export default {
  title: '减少 kernel 数量，专家就更快吗？',
  content() {
    const comparison = plate('完整专家与读取微基准  /  μs')
    comparison.append(table(['实现', '条件下界', 'A800 实测'], [
      ['压缩权重读取', '10.7', '15.3'],
      ['完整物化 · 20 阶段', '91.8', '145.0'],
      ['局部融合 · 8 kernel', '10.8', '175.4']
    ], { rowHeaders: true }), node('p', 'plate-note', '在这次实验里，局部融合原型比完整物化多用 30.4 μs。评估融合收益时，要比较相同工作量的实测耗时。'))
    return casePage({
      intro: '把量化和逐元素运算纳入计时后，实际内核的组织方式也会影响结果。',
      visual: comparison,
      panel: details([
        ['read', '只读取压缩权重', '10.7 μs 对应压缩权重与 scale 的读取下界。15.3 μs 的读取微基准还执行了归约。'],
        ['material', '逐阶段物化', '91.8 μs 按阶段间无缓存复用的流量估算。20 阶段实现还承担计算开销，并允许 L2 复用。'],
        ['fusion', '融合的理想条件', '10.8 μs 假设中间结果全留在片上。175.4 μs 来自八个 kernel 的局部融合原型，两者的执行条件不同。']
      ], [0, 0, 1]),
      source: '《计算芯片架构模拟》 · 第 27 页，条件下界与实际实现'
    })
  }
}
