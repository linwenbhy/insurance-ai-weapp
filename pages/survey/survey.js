const app = getApp()

Page({
  data: {
    isLoading: false
  },

  submitForm(e) {
    const formData = e.detail.value;
    
    // 表单校验
    if (!formData.concerns || formData.concerns.length === 0) {
      wx.showToast({
        title: '请选择买保险的诉求',
        icon: 'none'
      });
      return;
    }

    if (!formData.health || formData.health.length === 0) {
      wx.showToast({
        title: '请选择您的健康状况',
        icon: 'none'
      });
      return;
    }

    if (!formData.occupation) {
      wx.showToast({
        title: '请输入您的职业',
        icon: 'none'
      });
      return;
    }

    if (!formData.lifeStage) {
      wx.showToast({
        title: '请选择人生阶段',
        icon: 'none'
      });
      return;
    }

    if (!formData.age || !formData.income) {
      wx.showToast({
        title: '请填写年龄和收入',
        icon: 'none'
      });
      return;
    }

    this.setData({ isLoading: true });
    wx.showLoading({
      title: '智能定制中',
      mask: true
    });

    // 真实调用云函数，连接 DeepSeek API，默认允许重试1次
    this.callAiAdvisor(formData, 1);
  },

  callAiAdvisor(formData, retryCount) {
    wx.cloud.callFunction({
      name: 'getAdvice',
      data: formData,
      success: res => {
        if (res.result && res.result.success) {
          this.setData({ isLoading: false });
          wx.hideLoading();
          
          app.globalData.surveyData = formData;
          app.globalData.recommendationResult = res.result.data;
          wx.navigateTo({
            url: '/pages/result/result'
          });
        } else {
          // 如果大模型中断了流，且还有重试次数
          if (retryCount > 0 && res.result && res.result.error && res.result.error.includes('aborted')) {
            console.warn('[AI] 生成流中断，正在发起重试...');
            wx.showLoading({ title: 'AI中断重试中', mask: true });
            this.callAiAdvisor(formData, retryCount - 1);
            return;
          }
          
          this.setData({ isLoading: false });
          wx.hideLoading();
          wx.showToast({
            title: 'AI分析失败: ' + (res.result ? res.result.error : '未知错误'),
            icon: 'none',
            duration: 3000
          });
        }
      },
      fail: err => {
        // 如果是云函数超时报错，且还有重试次数
        if (retryCount > 0) {
          console.warn('[云函数] 调用失败或超时，正在发起重试...', err);
          wx.showLoading({ title: '网络超时重试', mask: true });
          this.callAiAdvisor(formData, retryCount - 1);
          return;
        }
        
        this.setData({ isLoading: false });
        wx.hideLoading();
        console.error('[云函数] [getAdvice] 调用失败', err);
        wx.showToast({
          title: '网络或服务异常，请重试',
          icon: 'none'
        });
      }
    });
  }
})