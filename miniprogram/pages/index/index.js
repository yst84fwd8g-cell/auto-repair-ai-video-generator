const { API_BASE_URL, IS_LOCAL_DEV_API, generateScript, isApiConfigured } = require("../../utils/api");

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
    apiBaseUrl: API_BASE_URL,
    isLocalDevApi: IS_LOCAL_DEV_API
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
      this.data.carModel.trim() && this.data.symptom.trim()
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
      .then((script) => {
        this.setData({
          script,
          error: ""
        });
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
