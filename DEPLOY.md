# Vercel 部署指南

本项目是 Next.js 15 + TypeScript + Tailwind CSS 项目，包含：

- App Router 页面：首页文案生成器
- API Route：`app/api/generate/route.ts`
- DeepSeek API 调用
- PWA 文件：`public/manifest.webmanifest`、`public/sw.js`
- 风格知识库：`knowledge/权哥风格/`、`styles/influencer.json`、`styles/repair-case-library.json`
- 微信小程序前端：`miniprogram/`

## 1. 部署前检查

### DeepSeek API Key

本地开发使用 `.env.local`：

```env
DEEPSEEK_API_KEY=你的 DeepSeek API Key
AUTH_SECRET=一段足够长的随机字符串
```

注意：

- `.env.local` 只用于本地开发，不要提交到 GitHub。
- Vercel 上必须单独配置环境变量，否则 `/api/generate` 会返回友好错误提示。
- 环境变量名称必须是：

```txt
DEEPSEEK_API_KEY
AUTH_SECRET
```

### API Route

接口文件：

```txt
app/api/generate/route.ts
```

线上请求地址会变成：

```txt
POST https://你的-vercel-域名.vercel.app/api/generate
```

请求体：

```json
{
  "carModel": "宝马3系",
  "symptom": "冷车启动抖动",
  "faultCode": "P0301",
  "style": "汽修老板"
}
```

返回：

```json
{
  "script": "生成出来的视频口播文案"
}
```

### knowledge 目录

接口会读取：

```txt
knowledge/权哥风格/*.txt
styles/influencer.json
styles/repair-case-library.json
```

`next.config.ts` 已配置：

```ts
outputFileTracingIncludes: {
  "/api/generate": ["./knowledge/**/*", "./styles/**/*"],
}
```

这样可以确保 Vercel Serverless Function 打包时带上风格库文件。

### PWA

PWA 相关文件：

```txt
public/manifest.webmanifest
public/sw.js
public/icons/icon.svg
app/pwa-register.tsx
```

部署到 Vercel 后，手机浏览器访问 HTTPS 域名即可支持添加到桌面。

### 微信小程序域名

Vercel 部署完成后，把小程序配置里的本地域名改成线上域名：

```js
// miniprogram/config/index.js
const API_BASE_URL = "https://你的-vercel-域名.vercel.app";
```

然后在微信公众平台配置：

```txt
开发管理 -> 开发设置 -> 服务器域名 -> request 合法域名
```

填写同一个 HTTPS 域名。

## 2. 注册 Vercel

1. 打开 [Vercel](https://vercel.com/)
2. 使用 GitHub 账号登录
3. 首次登录时授权 Vercel 访问你的 GitHub 仓库

## 3. 上传项目到 GitHub

如果项目还没有上传 GitHub：

1. 在 GitHub 新建一个仓库
2. 在本地项目目录提交代码
3. 推送到 GitHub 仓库

推荐提交内容包括：

```txt
app/
public/
knowledge/
styles/
miniprogram/
package.json
next.config.ts
tsconfig.json
tailwind.config.ts
postcss.config.mjs
eslint.config.mjs
```

不要提交：

```txt
.env.local
.next/
node_modules/
```

## 4. 在 Vercel 导入 GitHub 项目

1. 进入 Vercel Dashboard
2. 点击 `Add New...`
3. 选择 `Project`
4. 选择当前 GitHub 仓库
5. Framework Preset 选择 `Next.js`
6. Root Directory 保持项目根目录

通常不用手动改构建命令，Vercel 会自动识别：

```txt
Build Command: npm run build
Output Directory: .next
Install Command: npm install
```

## 5. 配置环境变量

在 Vercel 项目导入页面或项目设置中配置：

```txt
Name: DEEPSEEK_API_KEY
Value: 你的 DeepSeek API Key
Environment: Production / Preview / Development
```

再配置登录 Cookie 签名密钥：

```txt
Name: AUTH_SECRET
Value: 任意一段足够长的随机字符串
Environment: Production / Preview / Development
```

建议 Production、Preview 都配置，方便预览环境也能测试。

## 5.1 登录、额度和统计说明

当前项目已包含手机号登录、每日免费 20 次额度和后台统计：

```txt
/api/auth/request-code
/api/auth/login
/api/auth/me
/api/auth/logout
/api/admin/stats
/admin
```

当前验证码是本地模拟验证码，不会真正发送短信。上线后如果需要真实手机号短信登录，需要接入短信服务商，例如阿里云短信、腾讯云短信或容联云。

当前额度统计在本地会写入：

```txt
.data/usage.json
```

Vercel Serverless 环境会临时写入 `/tmp/auto-repair-usage.json`。这可以跑通功能，但不适合作为长期生产数据库。正式商用建议接入 Vercel KV、Upstash Redis、Supabase、Neon 或其他数据库，用来永久保存用户和生成次数。

## 6. 开始部署

点击 `Deploy`。

部署成功后，Vercel 会生成一个域名，例如：

```txt
https://auto-repair-ai-video-generator.vercel.app
```

浏览器访问这个域名即可使用网页版本。

## 7. 验证线上接口

部署完成后，打开网页测试生成文案。

也可以用命令测试：

```bash
curl -X POST https://你的-vercel-域名.vercel.app/api/generate \
  -H "Content-Type: application/json" \
  -d '{"carModel":"宝马3系","symptom":"冷车启动抖动","faultCode":"P0301","style":"汽修老板"}'
```

如果返回：

```json
{
  "script": "..."
}
```

说明 API 部署成功。

## 8. 常见部署失败原因

### 没有配置 DEEPSEEK_API_KEY

现象：

```txt
DeepSeek API Key 还没有配置
```

解决：

在 Vercel Project Settings -> Environment Variables 中添加 `DEEPSEEK_API_KEY`，然后 Redeploy。

### knowledge 目录没有提交到 GitHub

现象：

生成文案风格变弱，参考文案没有生效。

解决：

确认 `knowledge/权哥风格/*.txt` 已提交到 GitHub。

### API 超时

DeepSeek 偶尔响应较慢，Vercel 免费版 Serverless Function 有执行时间限制。

解决建议：

- 减少 Prompt 长度
- 减少每次读取的参考文案数量
- 升级 Vercel 计划
- 后续可改成流式返回或任务队列

### 微信小程序不能请求 Vercel 域名

现象：

小程序里请求失败，但网页能打开。

解决：

在微信公众平台把 Vercel HTTPS 域名加入 `request 合法域名`。

### PWA 没有立即更新

现象：

手机桌面 App 打开还是旧页面。

解决：

关闭页面重新打开，或清理浏览器站点缓存。Service Worker 更新有缓存周期，这是正常现象。

## 9. 部署后要改的小程序配置

部署成功后修改：

```txt
miniprogram/config/index.js
```

把：

```js
const API_BASE_URL = "http://192.168.1.4:3010";
```

改成：

```js
const API_BASE_URL = "https://你的-vercel-域名.vercel.app";
```

然后重新在微信开发者工具中编译、预览。
