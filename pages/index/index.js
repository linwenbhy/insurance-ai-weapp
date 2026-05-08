Page({
  goToSurvey() {
    console.log('点击了跳转定制');
    wx.navigateTo({
      url: '/pages/survey/survey'
    });
  },
  
  goToCompare() {
    console.log('点击了对比功能');
    wx.navigateTo({
      url: '/pages/compare/compare'
    });
  }
})