# Quote It

面向设计工作室的本地优先报价单工具。无需账号或数据库，报价、工作室资料与偏好保存在浏览器中，并支持 JSON 备份、短链分享、PNG 与 PDF 导出。

## 本地运行

项目不需要构建步骤。使用任意静态文件服务器即可：

```bash
python3 -m http.server 4173
```

然后访问 `http://127.0.0.1:4173`。

## 代码结构

```text
index.html                    页面结构与资源入口
assets/styles/app.css         编辑器与通用组件
assets/styles/document.css    A4 报价单与版式预设
assets/styles/responsive.css  移动端与窄屏适配
assets/js/config.js           分类、配色、主题与版式配置
assets/js/state.js            数据迁移、存储与自动保存
assets/js/ui.js               弹窗、侧栏与工作室资料库
assets/js/editor.js           报价编辑、金额计算与甘特图
assets/js/preview.js          预览、分页与 A4 自适配
assets/js/transfer.js         分享、导入导出与 PDF 生成
assets/js/app.js              初始化、事件绑定与生命周期
```

## 数据与兼容性

- 旧版 `qi-settings` 工作室信息会在首次打开时自动迁移为资料库中的第一套资料。
- 表单、条目、排序、文件夹、版式与工作室资料采用 450 ms 防抖自动保存。
- 分享数据包含工作室信息快照，但不包含签章图片，避免链接长度和隐私风险。
- 分享数据先在浏览器内压缩，短链优先使用 clck.ru，失败后使用 TinyURL、da.gd 与 is.gd，并在全部服务不可用时回退到原始链接。
- PDF 由浏览器直接生成并下载，不会打开系统打印窗口。

## A4 自适配

预览会先按单页测量实际内容高度。当内容只超出约一到两行时，页面会在不低于 90% 的比例内自动收紧为一页；超出更多时才进入分页，避免为少量内容产生孤立的第二页。
