import { bullets, lead } from '@local/prv'

export default {
  title: '用同一张原图比较两种格式',
  content: () => [
    lead('分别导出 JPEG 和 WebP，记录文件大小。'),
    bullets('两次导出保留相同的像素尺寸。', '在原始尺寸下检查文字边缘和照片纹理。')
  ],
  notes: '介绍原图来源，以及两次导出所用的编码参数。'
}
