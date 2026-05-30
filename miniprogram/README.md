# AI汽修短视频生成器小程序

这是微信小程序原生版本，前端目录为 `miniprogram/`，后端继续使用当前 Next.js 项目的 `/api/generate`。

## 导入方式

1. 打开微信开发者工具
2. 选择“导入项目”
3. 项目目录选择本目录：`miniprogram/`
4. AppID 可以先使用测试号，正式发布时换成你的小程序 AppID

## 配置接口域名

真机预览或上线发布时，微信小程序不能直接请求 `localhost`。请先把 Next.js 项目部署到线上，然后修改：

```js
// config/index.js
const API_BASE_URL = "https://你的线上域名";
```

当前为了开发者工具和同一 Wi-Fi 手机真机调试，已经临时配置为：

```js
const API_BASE_URL = "http://192.168.1.4:3010";
```

例如：

```js
const API_BASE_URL = "https://ai-auto.example.com";
```

小程序会请求：

```txt
POST https://你的线上域名/api/generate
```

## 微信后台配置

正式真机使用前，需要在微信公众平台配置：

- 开发管理
- 开发设置
- 服务器域名
- request 合法域名：填写你的 HTTPS 线上域名

## 页面功能

- 车型输入
- 故障现象输入
- 故障码输入
- 风格选择
- 生成文案
- 结果展示
- 复制文案
- 清空内容

生成内容会复用当前 Next.js 后端的“权哥风格”和维修故障案例知识库。
