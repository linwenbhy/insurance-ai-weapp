Page({
  data: {
    isLoading: false,
    result: null,
    ins1Value: '',
    ins2Value: '',
    activeInput: 'ins1', // 记录当前选择的输入框
    quickTags: [
      "平安福(平安)", 
      "如意双享(友邦)", 
      "好医保(支付宝)", 
      "尊享e生(众安)", 
      "蓝医保(太平洋)", 
      "达尔文重疾险", 
      "百万医疗险", 
      "意外险"
    ] // 默认兜底数据
  },

  onLoad() {
    this.fetchTagsFromCloud();
  },

  fetchTagsFromCloud() {
    // 尝试从云数据库拉取动态标签
    if (!wx.cloud) return;
    const db = wx.cloud.database();
    
    // 假设在云数据库建了一个名为 insurance_tags 的集合
    db.collection('insurance_tags').get().then(res => {
      if (res.data && res.data.length > 0) {
        // 支持两种数据结构解析：
        // 1. 集合里有多条记录，每条记录有一个 name 字段
        // 2. 集合里只有一条记录，包含一个 tags 数组字段
        let tags = [];
        if (res.data[0].tags && Array.isArray(res.data[0].tags)) {
          tags = res.data[0].tags;
        } else {
          tags = res.data.map(item => item.name).filter(Boolean);
        }
        
        if (tags.length > 0) {
          this.setData({ quickTags: tags });
        }
      }
    }).catch(err => {
      console.log('获取云端标签失败或未建集合，将使用本地兜底数据', err);
    });
  },

  onIns1Input(e) {
    this.setData({ ins1Value: e.detail.value });
  },

  onIns2Input(e) {
    this.setData({ ins2Value: e.detail.value });
  },

  onIns1Focus() {
    this.setData({ activeInput: 'ins1' });
  },

  onIns2Focus() {
    this.setData({ activeInput: 'ins2' });
  },

  fillIns(e) {
    const name = e.currentTarget.dataset.name;
    
    if (this.data.activeInput === 'ins1') {
      this.setData({ ins1Value: name });
      // 填完第一个后，如果第二个为空，自动把目标切到第二个
      if (!this.data.ins2Value) {
        this.setData({ activeInput: 'ins2' });
      }
    } else {
      this.setData({ ins2Value: name });
      // 填完第二个后，如果第一个为空，自动把目标切回第一个
      if (!this.data.ins1Value) {
        this.setData({ activeInput: 'ins1' });
      }
    }
  },

  submitCompare(e) {
    const formData = e.detail.value;

    if (!formData.ins1 || !formData.ins2) {
      wx.showToast({
        title: '请输入需要对比的两款保险',
        icon: 'none'
      });
      return;
    }

    this.setData({ isLoading: true, result: null });
    wx.showLoading({
      title: '深度对比中',
      mask: true
    });

    this.callCompare(formData, 1);
  },

  callCompare(formData, retryCount) {
    wx.cloud.callFunction({
      name: 'compareInsurance',
      data: formData,
      success: res => {
        if (res.result && res.result.success) {
          this.setData({ isLoading: false, result: res.result.data });
          wx.hideLoading();
          
          // 滚动到结果区域
          wx.pageScrollTo({
            scrollTop: 400,
            duration: 300
          });
        } else {
          // 如果流中断且有重试次数
          if (retryCount > 0 && res.result && res.result.error && res.result.error.includes('aborted')) {
            console.warn('[AI] 生成流中断，正在发起重试...');
            wx.showLoading({ title: 'AI中断重试中', mask: true });
            this.callCompare(formData, retryCount - 1);
            return;
          }

          this.setData({ isLoading: false });
          wx.hideLoading();
          wx.showToast({
            title: '对比失败: ' + (res.result ? res.result.error : '未知错误'),
            icon: 'none',
            duration: 3000
          });
        }
      },
      fail: err => {
        if (retryCount > 0) {
          console.warn('[云函数] 调用失败或超时，正在发起重试...', err);
          wx.showLoading({ title: '网络超时重试', mask: true });
          this.callCompare(formData, retryCount - 1);
          return;
        }

        this.setData({ isLoading: false });
        wx.hideLoading();
        console.error('[云函数] [compareInsurance] 调用失败', err);
        wx.showToast({
          title: '网络或服务异常，请重试',
          icon: 'none'
        });
      }
    });
  }
})