# 夜櫻浅草 · 帝都花月城

一个用 Three.js 做的可交互 3D 日本夜景街景：浮世绘版画 + 半调网点印刷的视觉风格，
樱花满开的浅草街道、复古电车、提灯小巷、月见石桥、凌云烟火塔。

**在线预览：** https://zjqcode.github.io/night-sakura-city/

![夜櫻浅草 · 帝都花月城](docs/preview.png)

## 场景与机位

页面内置 6 个地标机位，底部按钮或数字键 `1`–`6` 切换：

| 键 | 机位 | 内容 |
| --- | --- | --- |
| `1` | 浅草电车 | 街道正中的复古电车与纵深 |
| `2` | 提灯夜宴 | 侧巷的红灯笼与屋台 |
| `3` | 月见石桥 | 湖面、石桥与倒影 |
| `4` | 凌云烟火 | 高塔与烟花 |
| `5` | 帝都全景 | 俯瞰整座城市 |
| `6` | 桥轮俯瞰 | 顶部俯视视角 |

## 交互

- **左键拖拽** — 环顾
- **滚轮** — 缩放
- **点击** 高塔 / 夜空 / 电车 / 灯笼 / 明月 — 触发交互
- **`Space`** — 樱吹雪
- **`F`** — 放花火
- **`B`** — 电车铃
- **`H`** — 纯画模式（隐藏全部界面）
- **`7`** — 电车跟拍视角
- 右上角可展开「版画调色」面板：网点密度、描边、纸纹、花瓣密度、车速、音乐音量、天色

## 技术要点

| 位置 | 作用 |
| --- | --- |
| `src/shaders/printPostProcess.js` | 半调网点后处理：屏幕空间 45° 网点 + 调色板量化 + 纸纹 + 暗角 |
| `src/shaders/roadShader.js` | 湿路面反光 |
| `src/shaders/skyAndMoonShaders.js` | 夜空与月亮 |
| `src/shaders/waterShader.js` | 湖面倒影 |
| `src/shaders/cityRoofShader.js` | 远景屋顶群 |
| `src/textures/*` | 全部纹理程序化生成，无外部图片 |
| `src/scene/*` | 街道、建筑、电车、树与灯、行人、烟火、湖与桥、塔与广场 |
| `src/audio/nightAudio.js` | WebAudio 合成的环境音与旋律，无音频文件 |

依赖只有 `three`，没有模型、没有贴图文件、没有后端。

## 本地运行

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # 输出到 dist/
```

## 部署

GitHub Pages 直接托管 `gh-pages` 分支（内容为 `dist/` 的构建产物）。
`vite.config.js` 里 `base: './'` 保证在子路径下资源路径正确。

```bash
npm run build
# 将 dist/ 推送到 gh-pages 分支
```

## 许可

代码可自由使用。视觉风格参考日本浮世绘与昭和时期印刷美术。
