# Spotkeep · 放哪儿了

拍下抽屉或桌面，勾选要记住的东西。下次搜「削笔器」，就能在原来的照片上看到「蓝色转笔刀」的位置。

这是一个手机浏览器优先的开源找物工具。无需账号。应用在浏览器里处理照片，使用 IndexedDB 保存记录。公开演示使用代码绘制的示例图。

## 先试一次

1. 打开网页，点「体验示例」。保留蓝色转笔刀，取消橡皮擦，点保存。
2. 输入「削铅笔用的」，点搜索结果中的图片放大。搜索「橡皮擦」应无结果。
3. 点「＋」选择一张或多张照片。模型给出候选框，点缩略图查看位置，勾选要记住的物品。可改名、写别名或填写整张照片的位置。点「＋ 框选物品」后在图上拖动可以补录。
4. 打开「清单」可恢复未勾选项或移除整张照片。保存后才更新搜索。取消勾选只隐藏项目，**照片和候选仍可能留在本机和备份中**。
5. 从「清单」导出已保存的 JSON。备份包含明文图片和位置，请私下保存。导入时只添加新图片，完全相同的图片会跳过，不会合并批注。

## 当前边界

| 能力 | 现状 |
| --- | --- |
| 照片 | 批量读取浏览器能解码的图片，长边最多 1920 像素，保存 JPEG 副本。建议保留原片。 |
| 自动识别 | 浏览器按需加载 [MediaPipe Object Detector](https://ai.google.dev/edge/mediapipe/solutions/vision/object_detector/web_js) 和 EfficientDet-Lite0 INT8。只覆盖有限类别，跳过人物标签。候选默认不勾选。 |
| 搜索 | 支持中文别名、用途词、颜色和位置。搜索词典能理解「削笔器」，视觉模型并不能可靠识别它。 |
| 数据 | 同一浏览器、同一站点使用。清除站点数据、换域名、换设备或浏览器回收空间可能导致无法访问原记录。请定期备份。 |
| 尚未实现 | 视频抽帧、云端识别、向量搜索、跨设备自动同步、离线安装和实时追踪。 |

## 本地运行

需要 Node.js 22+、npm、curl、Python 3。使用本地 HTTP 服务打开网页。

```sh
git clone https://github.com/Muluk-m/spotkeep.git
cd spotkeep
npm ci
npm run setup
npm run dev
```

打开 [本地页面](http://127.0.0.1:4173)。首次 setup 会下载固定版本的模型，校验 SHA-256 后写入 public/vendor。模型失败时仍能手动框选。浏览器会从站点下载脚本、WASM 和模型，应用没有上传照片的接口。

运行搜索回归用例用 `node --test --test-concurrency=1 test/search.test.js`。

## 部署到 Cloudflare Pages

安装 Wrangler 4，在 wrangler.jsonc 中换一个自己的项目名。完成上面的依赖安装和 setup 后执行以下命令。首次创建项目时使用与配置一致的名称。

```sh
wrangler login
wrangler whoami
wrangler pages project create YOUR_PROJECT_NAME --production-branch main
npm run deploy
```

仅发布 public 目录。部署前检查该目录没有私人物品、备份、密钥和测试截图。Git 忽略规则不会阻止 Wrangler 上传目录文件。Direct Upload 不能在原项目就地切换为 Git 集成，详见 [Pages 文档](https://developers.cloudflare.com/pages/get-started/direct-upload/)。当前仓库没有自动部署。

## 工程说明

- [形态选择、系统设计和技术难点](docs/architecture.md)
- [识别验证方案与迭代顺序](docs/evaluation.md)
- 应用代码采用 [MIT](LICENSE)。第三方运行库和模型遵循各自许可，参见 [NOTICE](public/NOTICE.txt)。
