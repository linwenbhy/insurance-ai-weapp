App({
  onLaunch() {
    console.log('AI保险规划师启动');
    // 初始化云开发环境
    if (!wx.cloud) {
      console.error('请使用 2.2.3 或以上的基础库以使用云能力')
    } else {
      wx.cloud.init({
        env: 'cloud1-1gfkzh26adca986c',
        traceUser: true,
      })
    }
  },
  globalData: {
    userInfo: null,
    recommendationResult: null // 用于在页面间传递AI分析结果
  }
})