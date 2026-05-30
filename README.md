# AI汽修短视频生成器

Next.js 15 + TypeScript + Tailwind CSS 实现的移动端优先首页。

## 运行

创建 `.env.local`：

```bash
DEEPSEEK_API_KEY=你的 DeepSeek API Key
```

```bash
npm install
npm run dev
```

浏览器打开 `http://localhost:3000`。

如果在 macOS 的受限 Node 运行时里遇到 Next.js SWC 原生包签名问题，可以使用 wasm 后备包：

```bash
NEXT_TEST_WASM_DIR=./node_modules/@next/swc-wasm-nodejs npm run build
```

## 页面能力

- 输入车型、故障现象、故障码
- 选择视频风格：专业讲解、汽修老板、强情绪、避坑提醒
- 点击生成文案后在结果区域显示短视频脚本
- 将对标口播 `.txt` 文件放入 `knowledge/权哥风格/`，生成时会自动选择最相关的 3 条作为风格参考
