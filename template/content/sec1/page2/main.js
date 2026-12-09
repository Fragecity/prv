import { lead, table } from '@local/prv'

export default {
  title: '两张示例图片的文件大小均减少了三成',
  content: () => [
    lead('以下为演示用数据。'),
    table(
      ['素材', 'JPEG（KB）', 'WebP（KB）'],
      [['校园照片', '400', '280'], ['活动海报', '200', '140']],
      { rowHeaders: true }
    )
  ],
  notes: '替换为自己的测量结果后，同步更新本页标题。'
}
