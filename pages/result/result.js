const app = getApp()

Page({
  data: {
    result: null,
    avatarSrc: '/images/male.svg'
  },

  onLoad() {
    const result = app.globalData.recommendationResult;
    const surveyData = app.globalData.surveyData;
    
    if (result) {
      let avatar = '/images/male.svg';
      if (surveyData) {
        if (surveyData.lifeStage === '在校学生' && surveyData.age < 18) {
          avatar = '/images/child.svg';
        } else if (surveyData.gender === '女') {
          avatar = '/images/female.svg';
        }
      }

      this.setData({ 
        result: result,
        avatarSrc: avatar
      });
    } else {
      wx.showToast({
        title: '数据异常，请重试',
        icon: 'none'
      });
      setTimeout(() => {
        wx.navigateBack();
      }, 1500);
    }
  },

  goBack() {
    wx.navigateBack();
  }
})