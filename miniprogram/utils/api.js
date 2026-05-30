const { API_BASE_URL, IS_LOCAL_DEV_API, REQUEST_TIMEOUT } = require("../config/index");

function isApiConfigured() {
  return Boolean(API_BASE_URL && !API_BASE_URL.includes("你的线上域名"));
}

function generateScript(payload) {
  return new Promise((resolve, reject) => {
    if (!isApiConfigured()) {
      reject(new Error("请先在 miniprogram/config/index.js 中配置线上 API 域名。"));
      return;
    }

    wx.request({
      url: `${API_BASE_URL}/api/generate`,
      method: "POST",
      timeout: REQUEST_TIMEOUT,
      header: {
        "Content-Type": "application/json"
      },
      data: payload,
      success: (response) => {
        const data = response.data || {};

        if (response.statusCode >= 200 && response.statusCode < 300 && data.script) {
          resolve(data.script);
          return;
        }

        reject(new Error(data.error || "生成失败，请稍后重试。"));
      },
      fail: () => {
        reject(new Error("请求失败，请检查网络或线上接口域名配置。"));
      }
    });
  });
}

module.exports = {
  API_BASE_URL,
  IS_LOCAL_DEV_API,
  generateScript,
  isApiConfigured
};
