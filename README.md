# prv

一个可以本地安装的 Reveal.js + Vite 演示稿框架。主题取自 Typst 的 `@local/pre:0.1.0`，采用 16:9 画幅和双 Logo 封面。配色沿用论文的白底墨色正文、蓝紫结构色和橙粉对照色。根入口 `main.js` 配置封面，`content/` 下的章节和页面生成目录、章节分隔页、页码和进度条。

## 创建演示稿

想直接复制使用，可将整个 [template/](./template/) 文件夹放到自己的工作区。里面有可运行的两页样例、设计约定和编码助手协作说明。安装、预览和离线导出步骤见[模板使用说明](./template/README.md)。

也可以用脚手架从仓库中的 A800 案例创建项目。需要 Node.js 20.19+（20.x）或 22.12+。在本仓库根目录运行：

```sh
npm run create -- ../my-talk
cd ../my-talk
npm install
npm run dev
```

编辑新项目的 `content/secA/page1/main.js` 即可预览第一页正文。方向键翻页，Esc 进入总览。在开发预览里按 S 打开演讲者视图。

放映时右键打开工具菜单。选择「激光笔」后，移动鼠标即可用红点指示内容。点击「画笔」或「画笔颜色」中的色块后，按住左键拖动即可涂写。换色从下一笔生效。选择「橡皮」后，点击或按住左键滑过笔迹即可按笔划擦去。按 Ctrl+Z（Mac 上也可按 ⌘Z）撤销当前页的上一笔涂写或擦除，可连续撤销。笔迹随页保留到本次播放结束，右键选择「清除本页笔迹」可清空当前页。按 Esc 或选择「普通指针」可退出标注模式。

拖动页脚进度条时，滑块上方会显示目标页的缩略图和标题，右侧页码同步更新，松手即可跳转，最左端对应封面。点击页码打开跳页菜单时，当前章节自动展开。点击章节标题可展开或收起该章，点击子页标题可跳到正文页。封面和目录始终列在菜单顶部（启用目录时）。章节分隔页显示章节标题和可点击的本章目录。

## 按目录编写演示稿

```text
main.js
assets/
  sustech.svg
  shanghai-ai-lab.webp
content/
  secA/
    section.js
    page1/main.js
  secB/
    section.js
    page1/
      main.js

```

每个章节占用 `content/` 下的一个目录，按目录名自然排序，例如 `sec2` 在 `sec10` 前面。章节标题默认取目录名，可在该章的 `section.js` 中写 `export default { title: '实验结果' }` 自定义显示名称。

新增一页只需创建 `content/secA/page2/main.js`，默认导出页面对象：

```js
import { bullets } from '@local/prv'

export default {
  title: '测量指标',
  content: () => bullets('记录首个 token 的延迟', '比较不同批大小下的吞吐量')
}
```

页面目录以 `page` 加数字开头，可带描述，例如 `page2-results`。每章独立排序，允许跳号，`page2-results` 会排在 `page10` 前面。页面入口也可以写成 `main.ts`，章节配置同样支持 `section.ts`。在页面入口中用相对路径导入同目录的数据、图片或组件。示例各页从 `content/case.js` 导入共用的图表和展开布局。

## 导出一份可以双击播放的 HTML

在演示项目目录运行 `npm run build`，打开 `dist/index.html`。可以给它改名，或把这一个文件发给另一台电脑，用浏览器离线播放。Reveal.js、主题、内容和通过 `import` 引入的本地图片都会打进文件。需要离线显示的素材请用本地导入，直接写入正文的远程图片 URL 或 `public/` 路径仍需原资源。

仓库里的示例同样支持这个命令。在仓库根目录构建，得到根目录下的 `dist/index.html`。`example/index.html` 是供 Vite 加载 JS 模块的源码入口，开发时通过 `npm run dev` 打开的地址查看实时效果。

新项目通过相对路径依赖本仓库，首次安装时会复制框架及其依赖。移动或分享源码时，需要让 `package.json` 中的 `file:` 路径指向可用的框架副本。也可在本仓库执行 `npm pack`，将生成的压缩包随项目分发，再通过 `npm install ./local-prv-0.1.0.tgz` 安装。

只想看示例时，可直接在本仓库执行 `npm ci` 和 `npm run dev`，示例内容位于 `example/content/`。这份演示以《计算芯片架构模拟》第 25–27 页的 A800 单专家实验为例，点击正文中的展开按钮可以查看模型假设、计时方法和融合条件。

## 在已有 Vite 项目中导入

在使用方项目中执行 `npm install --install-links ../prv`，按实际位置调整路径。全页演示可在 HTML 中放置 `<main id="presentation" data-prv-fullscreen></main>`，然后在入口模块中写：

```js
import { bullets, createPresentation } from '@local/prv'

const deck = await createPresentation('#presentation', {
  title: '每周研究进展',
  subtitle: '实验设计与初步观察',
  author: '报告人',
  sections: [{
    title: '实验设计',
    slides: [{
      title: '本次比较的变量',
      content: () => bullets('固定模型与数据集', '改变批大小，记录吞吐量'),
      notes: '说明设备型号和测量窗口。'
    }]
  }]
})
```

`createPresentation(target, config, revealOptions?)` 接受选择器或 DOM 元素。样式随包自动加载。`theme: 'case-study'` 启用示例的案例版式，配色、字号和展开状态均由模板管理。返回的 Promise 解析为 Reveal 实例，可以调用 `deck.next()`、`deck.slide(2)` 或 `deck.destroy()`。第三个参数传入 Reveal 配置，例如 `{ transition: 'none' }`。

要给已有项目启用同样的离线导出，运行 `npm install -D vite-plugin-singlefile@2.3.4`，参照 `example/vite.config.js` 在 Vite 配置的 `plugins` 中加入 `viteSingleFile()`。新脚手架已包含这项配置。

## 更换封面 Logo

新建演示项目时，脚手架会把两张示例 Logo 复制到项目自己的 `assets/` 目录。可以直接替换同名图片，也可以添加自己的文件，并在根入口 `main.js` 中更新导入路径和替代文本。例如：

```js
import university from './assets/university.svg'
import lab from './assets/lab.png'

createPresentation('#presentation', {
  title: '课题组汇报',
  logoLeft: { src: university, alt: '学校标志', height: 66 },
  logoRight: { src: lab, alt: '课题组标志', height: 54 },
  sections: collectSections(entries)
})
```

左右两侧均可单独设置 `width`、`height`，单位为 1280 × 720 演示画布上的像素。只设一个尺寸时按原图比例缩放，设置两个尺寸时图片等比适应指定区域。

## 编写内容

| 配置项 | 用法 |
| --- | --- |
| `title`、`sections` | 演示标题和章节数组。每章包含 `title` 与 `slides`，每页包含 `title`、正文函数 `content` 和可选备注 `notes`。 |
| `kicker`、`subtitle` | 封面标题上方的短标签、副标题。均可省略。 |
| `author`、`advisor`、`institution`、`date` | 封面署名和单位等信息，按需填写。 |
| `logoLeft`、`logoRight` | 分别设置封面左右 Logo，传入 `{ src, alt, width?, height? }`。省略或设为 `null` 即可隐藏该侧。 |
| `overview` | 默认显示“目录”。传字符串修改标题，传 `false` 跳过。目录条目和章节内的小目录均可点击。 |
| `progressBar` | 传 `false` 隐藏目录、章节分隔页和正文的页脚进度条。封面不计入页码。 |

创建演示稿时，框架会调用每页的 `content()`。它可以返回纯文本、一个 DOM 节点，或按显示顺序排列的数组。例如，先写导语，再把两张卡片并排放置：

```js
import { card, columns, lead } from '@local/prv'

export default {
  title: '显存开销',
  content: () => [
    lead('先分别估算两类开销。'),
    columns(card('权重', '取决于参数量和精度。'), card('KV 缓存', '随上下文长度增长。'))
  ]
}
```

列表用 `bullets(...条目)`，表格用 `table(表头数组, 二维行数组)`。表格第三个参数可传 `{ rowHeaders: true }` 将第一列设为行标题。自定义内容也可以直接返回 DOM 节点，例如给节点添加 Reveal 的 `fragment` 类。已有页面可以继续使用 `html` 字段，同时提供两者时优先使用 `content()`。

### 可展开按钮与页面状态

在 `stateLayout` 的 `components` 中按顺序声明按钮和其他正文组件。每个可展开按钮占一个状态位，默认是 `0`（收起），展开后是 `1`。点击、Enter 或空格只切换当前按钮。普通正文组件可以跟随移动，元组只记录按钮。

带子按钮的组件用 `children` 声明内部组件。展开父按钮时，它的状态位从 `0` 变成子按钮的元组。例如，`(0,0,(0,1))` 表示第三个按钮已展开，里面的第二个按钮也已展开。此时点击第一个按钮会得到 `(1,0,(0,1))`。收起第三个按钮得到 `(1,0,0)`，再次展开它得到 `(1,0,(0,0))`。

在 `states` 中按元组填写每个可见组件的 `{ x, y, width, height }`。最外层坐标相对正文可用区，子组件坐标相对直属父组件左上角，尺寸单位都是演示画布像素。同一布局内的组件名称须唯一。下面这个按钮有两个布局，说明文字随它一起移动。

```js
import { expandableButton, lead, stateLayout } from '@local/prv'

export default {
  title: '推理显存',
  content: () => stateLayout({
    components: {
      cache: expandableButton('KV 缓存', { detail: '每层都会保存历史 token 的键和值。' }),
      note: lead('权重由所有请求共享。')
    },
    states: {
      '(0)': {
        cache: { x: 0, y: 0, width: 260, height: 80 },
        note:  { x: 300, y: 16, width: 600, height: 60 }
      },
      '(1)': {
        cache: { x: 0, y: 0, width: 700, height: 220 },
        note:  { x: 0, y: 250, width: 800, height: 60 }
      }
    }
  })
}
```

组合较多时，`states` 也可以是函数，接收嵌套数组（如 `[0, 0, [0, 1]]`）并返回当前布局。这样可以复用坐标、只计算随状态变化的尺寸。需要从展开状态开始时可传入同样格式的 `initialState`。翻页再返回会保留当前组合。完整的多按钮示例见 [A800 等效硬件模型页面](example/content/secA/page2/main.js)。

已有演示稿仍可使用字符串形式的 `initialState` 和 `expandableButton(标签, 目标状态名, 说明文字)` 来切换整页的命名状态。

### 调整按钮配色

默认按钮使用白底、灰边和墨色文字。顶层按钮用蓝灰作强调色，子按钮用灰紫。悬停和展开时，模板从强调色生成浅底和边框，键盘焦点使用同一强调色的轮廓。

整份演示统一换色时，在 `createPresentation` 配置中加 `buttonColors: { accent: '#64748b' }` 即可。要按内容分配颜色，可以改用函数。函数收到组件的 `id`（布局中的键名）、`label`、`depth`（顶层为 0）和 `hasChildren`。返回的字段覆盖模板默认值，返回空对象或 `undefined` 会沿用默认配色。

```js
// 写在 main.js 的 createPresentation 配置中
buttonColors: ({ id }) => {
  if (id === 'compute') return { accent: '#526984' }
  if (id === 'memory') return { accent: '#7755a3' }
}
```

单个按钮可通过 `colors` 覆盖整份演示中的同名字段。两个入口都接受 `accent`（强调色）、`text`（标题及说明文字）、`background`、`border`（收起底色和边框）、`expandedBackground`、`expandedBorder`（展开底色和边框）。颜色可写十六进制、RGB 或命名色。

```js
expandableButton('计时误差', {
  detail: '以模型预测耗时为分母计算偏差。',
  colors: { accent: '#96345f', expandedBackground: '#fff3f8' }
})
```

### 图片与图注

带图注的图片可通过 Vite 静态导入，随演示稿一起打包：

```js
import { figure } from '@local/prv'
import resultImage from './figures/result.png'

export default {
  title: '实验结果',
  content: () => figure(resultImage, {
    alt: '各批大小下的吞吐量',
    caption: '相同设备上的测量结果'
  })
}
```

