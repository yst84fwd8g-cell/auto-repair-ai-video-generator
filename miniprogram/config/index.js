// 当前已配置成本机局域网地址，方便微信开发者工具和同一 Wi-Fi 下的手机真机调试。
// 上线发布时请改成 HTTPS 线上域名，例如：https://ai-auto.example.com
const API_BASE_URL = "http://192.168.1.4:3010";
const REQUEST_TIMEOUT = 60000;
const IS_LOCAL_DEV_API = API_BASE_URL.includes("127.0.0.1") || API_BASE_URL.includes("localhost");

module.exports = {
  API_BASE_URL,
  IS_LOCAL_DEV_API,
  REQUEST_TIMEOUT
};
