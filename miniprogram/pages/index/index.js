const {
  API_BASE_URL,
  IS_LOCAL_DEV_API,
  generateScript,
  getMe,
  isApiConfigured,
  login,
  logout,
  requestCode
} = require("../../utils/api");

Page({
  data: {
    carModel: "",
    symptom: "",
    faultCode: "",
    styles: ["专业讲解", "汽修老板", "强情绪", "避坑提醒"],
    styleIndex: 0,
    script: "",
    error: "",
    isLoading: false,
    canGenerate: false,
    user: null,
    quota: null,
    phone: "",
    code: "",
    devCode: "",
    loginError: "",
    isSendingCode: false,
    isLoggingIn: false,
    apiBaseUrl: API_BASE_URL,
    isLocalDevApi: IS_LOCAL_DEV_API
  },

  onLoad() {
    this.refreshSession();
  },

  refreshSession() {
    getMe()
      .then((data) => {
        this.setData(
          {
            user: data.user || null,
            quota: data.quota || null
          },
          () => this.updateCanGenerate()
        );
      })
      .catch(() => {});
  },

  onPhoneInput(event) {
    this.setData({
      phone: event.detail.value
    });
  },

  onCodeInput(event) {
    this.setData({
      code: event.detail.value
    });
  },

  requestCode() {
    this.setData({
      isSendingCode: true,
      loginError: "",
      devCode: ""
    });

    requestCode(this.data.phone.trim())
      .then((data) => {
        this.setData({
          code: data.devCode || "",
          devCode: data.devCode || ""
        });
      })
      .catch((error) => {
        this.setData({
          loginError: error.message || "验证码生成失败。"
        });
      })
      .finally(() => {
        this.setData({
          isSendingCode: false
        });
      });
  },

  login() {
    this.setData({
      isLoggingIn: true,
      loginError: ""
    });

    login(this.data.phone.trim(), this.data.code.trim())
      .then((data) => {
        this.setData(
          {
            user: data.user || null,
            quota: data.quota || null,
            phone: "",
            code: "",
            devCode: ""
          },
          () => this.updateCanGenerate()
        );
      })
      .catch((error) => {
        this.setData({
          loginError: error.message || "登录失败，请重新获取验证码。"
        });
      })
      .finally(() => {
        this.setData({
          isLoggingIn: false
        });
      });
  },

  logout() {
    logout().finally(() => {
      this.setData(
        {
          user: null,
          quota: null,
          script: "",
          error: ""
        },
        () => this.updateCanGenerate()
      );
    });
  },

  onCarModelInput(event) {
    this.setData(
      {
        carModel: event.detail.value
      },
      () => this.updateCanGenerate()
    );
  },

  onSymptomInput(event) {
    this.setData(
      {
        symptom: event.detail.value
      },
      () => this.updateCanGenerate()
    );
  },

  onFaultCodeInput(event) {
    this.setData({
      faultCode: event.detail.value
    });
  },

  onStyleChange(event) {
    this.setData({
      styleIndex: Number(event.detail.value)
    });
  },

  updateCanGenerate() {
    const canGenerate = Boolean(
      this.data.user &&
        this.data.carModel.trim() &&
        this.data.symptom.trim() &&
        (!this.data.quota || this.data.quota.remaining > 0)
    );

    this.setData({
      canGenerate
    });
  },

  generateScript() {
    if (!this.data.canGenerate || this.data.isLoading) {
      return;
    }

    if (!isApiConfigured()) {
      this.setData({
        error: "请先在 miniprogram/config/index.js 中配置 API 域名。开发者工具可用 127.0.0.1，真机需要 HTTPS 线上域名。"
      });
      return;
    }

    this.setData({
      isLoading: true,
      script: "",
      error: ""
    });

    generateScript({
        carModel: this.data.carModel.trim(),
        symptom: this.data.symptom.trim(),
        faultCode: this.data.faultCode.trim(),
        style: this.data.styles[this.data.styleIndex]
      })
      .then((data) => {
        this.setData({
          script: data.script || "",
          error: "",
          quota: data.quota || this.data.quota
        });
        this.updateCanGenerate();
      })
      .catch((error) => {
        this.setData({
          error: error.message || "生成失败，请稍后重试。"
        });
      })
      .finally(() => {
        this.setData({
          isLoading: false
        });
      });
  },

  copyScript() {
    if (!this.data.script) {
      return;
    }

    wx.setClipboardData({
      data: this.data.script,
      success: () => {
        wx.showToast({
          title: "已复制",
          icon: "success"
        });
      }
    });
  },

  clearAll() {
    this.setData({
      carModel: "",
      symptom: "",
      faultCode: "",
      styleIndex: 0,
      script: "",
      error: "",
      isLoading: false,
      canGenerate: false
    });
  }
});
