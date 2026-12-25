// app.js
App({
  onLaunch() {
    // 初始化云开发环境
    if (wx.cloud) {
      wx.cloud.init({
        // env 参数说明：
        // 1. 如果使用云开发，请替换为你的云开发环境ID
        // 2. 云开发环境ID可在微信开发者工具-云开发控制台-设置中查看
        // 3. 格式通常为：xxx-xxxxxx（如：prod-1g2h3j4k）
        env: 'cloud1-xxxxxxxxxx', // TODO: 替换为你的云开发环境ID
        traceUser: true
      });
    }

    // 初始化存储
    try {
      this.globalData.cardData = wx.getStorageSync('emergencyCard') || null;
    } catch {
      wx.showToast({ title: '本地卡片读取失败', icon: 'none' });
    }
    // 冷启动也会触发 onShow，扫码只在该入口处理一次。
  },

  onShow(options) {
    // 处理扫码进入的场景（冷启动和热启动都需要处理）
    this.handleScanScene(options);
  },

  // 处理扫码场景
  handleScanScene(options) {
    // scene=1011 扫描二维码
    // scene=1012 长按图片识别二维码
    // scene=1013 手机相册选取二维码
    // scene=1047 扫描小程序码
    // scene=1048 长按图片识别小程序码
    // scene=1049 手机相册选取小程序码
    const scanScenes = [1011, 1012, 1013, 1047, 1048, 1049];
    
    clearTimeout(this.scanTimer);
    if (!options || !scanScenes.includes(options.scene)) return;
    // 微信已按页面路径打开扫码页时，无需再压入同一页面。
    if ((options.path || '').replace(/^\//, '') === 'pages/scan/scan') return;
    const query = options.query || {};
    const key = query.d ? 'd' : 'data';
    const value = query[key];
    if (typeof value !== 'string' || !value) return;
    const payload = value.trim().startsWith('{') ? encodeURIComponent(value) : value;
    this.scanTimer = setTimeout(() => {
      wx.navigateTo({
        url: '/pages/scan/scan?' + key + '=' + payload,
        fail: () => wx.showToast({ title: '无法打开卡片，请重试', icon: 'none' })
      });
    }, 100);
  },

  onHide() {
    clearTimeout(this.scanTimer);
  },

  globalData: {
    cardData: null,
    // 小程序 AppID（发布时需要替换为真实的 AppID）
    appId: 'wx1234567890abcdef'
  },

  // 保存卡片数据
  saveCardData(data) {
    const snapshot = { ...data };
    wx.setStorageSync('emergencyCard', snapshot);
    this.globalData.cardData = snapshot;
  },

  // 获取卡片数据
  getCardData() {
    return this.globalData.cardData;
  },

  // 清除卡片数据
  clearCardData() {
    wx.removeStorageSync('emergencyCard');
    this.globalData.cardData = null;
  }
});
