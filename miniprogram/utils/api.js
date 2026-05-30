const { API_BASE_URL, IS_LOCAL_DEV_API, REQUEST_TIMEOUT } = require("../config/index");

const COOKIE_KEY = "auto_repair_cookie";

function isApiConfigured() {
  return Boolean(API_BASE_URL && !API_BASE_URL.includes("你的线上域名"));
}

function requestCode(phone) {
  return request({
    url: "/api/auth/request-code",
    method: "POST",
    data: { phone }
  });
}

function login(phone, code) {
  return request({
    url: "/api/auth/login",
    method: "POST",
    data: { phone, code },
    saveCookie: true
  });
}

function logout() {
  return request({
    url: "/api/auth/logout",
    method: "POST",
    saveCookie: true
  }).finally(() => {
    wx.removeStorageSync(COOKIE_KEY);
  });
}

function getMe() {
  return request({
    url: "/api/auth/me",
    method: "GET"
  });
}

function generateScript(payload) {
  return request({
    url: "/api/generate",
    method: "POST",
    data: payload
  });
}

function request(options) {
  return new Promise((resolve, reject) => {
    if (!isApiConfigured()) {
      reject(new Error("请先在 miniprogram/config/index.js 中配置线上 API 域名。"));
      return;
    }

    const cookie = wx.getStorageSync(COOKIE_KEY);
    const header = {
      "Content-Type": "application/json"
    };

    if (cookie) {
      header.Cookie = cookie;
    }

    wx.request({
      url: `${API_BASE_URL}${options.url}`,
      method: options.method,
      timeout: REQUEST_TIMEOUT,
      header,
      data: options.data || {},
      success: (response) => {
        const setCookie = response.header && (response.header["Set-Cookie"] || response.header["set-cookie"]);
        const data = response.data || {};

        if (setCookie) {
          wx.setStorageSync(COOKIE_KEY, normalizeSetCookie(setCookie));
        }

        if (response.statusCode >= 200 && response.statusCode < 300) {
          resolve(data);
          return;
        }

        reject(new Error(data.error || "请求失败，请稍后重试。"));
      },
      fail: () => {
        reject(new Error("请求失败，请检查网络或线上接口域名配置。"));
      }
    });
  });
}

function normalizeSetCookie(setCookie) {
  const cookies = Array.isArray(setCookie) ? setCookie : String(setCookie).split(/,(?=[^;,]+=)/);

  return cookies
    .map((item) => String(item).split(";")[0])
    .filter(Boolean)
    .join("; ");
}

module.exports = {
  API_BASE_URL,
  IS_LOCAL_DEV_API,
  generateScript,
  getMe,
  isApiConfigured,
  login,
  logout,
  requestCode
};
