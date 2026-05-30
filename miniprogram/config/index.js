// 小程序线上接口域名。请确保已在微信公众平台配置 request 合法域名。
const API_BASE_URL = "https://auto-repair-ai-video-generator.vercel.app";
const REQUEST_TIMEOUT = 60000;
const IS_LOCAL_DEV_API = API_BASE_URL.includes("127.0.0.1") || API_BASE_URL.includes("localhost");

module.exports = {
  API_BASE_URL,
  IS_LOCAL_DEV_API,
  REQUEST_TIMEOUT
};
