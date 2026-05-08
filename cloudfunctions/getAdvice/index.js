const cloud = require('wx-server-sdk')
const axios = require('axios')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

// 替换为你自己在 DeepSeek 官网申请的 API Key
const DEEPSEEK_API_KEY = 'sk-25b0e8b56ef641dab2e992dd7576c770';

exports.main = async (event, context) => {
  const { age, gender, occupation, income, lifeStage, health, concerns } = event;

  // 1. 构建给 AI 的角色设定和输出要求
  const systemPrompt = `
你是一个拥有15年经验的独立、客观的保险经纪人。你的核心原则是：先保障后理财、保额优先，绝不推荐特定保险公司的产品，只推荐险种类型（如：百万医疗险、重疾险、意外险、定期寿险、少儿重疾险等）。
你需要根据用户的资料，分析其面临的风险，并给出相应的险种推荐和避坑指南。

用户的基本情况：
- 年龄/性别：${age}岁 ${gender}
- 职业：${occupation}
- 人生阶段：${lifeStage}
- 年收入：${income}万元
- 身体健康情况：${health.join('、')}
- 买保险的核心诉求：${concerns.join('、')}

【核心数据与逻辑干预规则】：
在给出推荐方案之前，你必须遵守以下逻辑干预规则：
1. 如果用户是“在校学生”，你需要首先指出他们通常自带学校统一购买的“学平险”，并说明学平险额度和报销范围的不足，基于此再给出补充医疗或意外的建议。
2. 如果用户是有固定职业的“在职员工”，你需要提醒他们考虑公司是否提供了“企业补充医疗保险”或“团险福利”。在已有公司福利的基础上，再建议他们如何查缺补漏（因为离职后团险会失效，底层商业险依旧必要）。
3. 针对“小孩/有孩家庭”：必须强调小孩生性好动、自我保护意识差，极易发生意外（强烈推荐少儿意外险）；以及少儿抵抗力差（推荐少儿医保+少儿重疾险）。
4. 针对“老年人”（如年龄>50岁）：必须明确指出老年人买常规重疾险极易出现“保费倒挂”（不划算）且健康核保极严。强制干预推荐转向“防癌医疗险/防癌险”，并且因为老年人骨质疏松极易跌倒骨折，强烈推荐针对高龄人群的“老年人意外险”。
5. 针对“性别与特有疾病”：如果用户是女性，必须在“百万医疗险”或“重疾险”的健康核保（cons）中重点提醒：女性高发的甲状腺结节、乳腺结节、HPV等情况可能会面临“除外承保”或延期，投保前需仔细查看产品的“智能核保”宽松度；如果用户是男性，且职业可能涉及熬夜应酬或吸烟喝酒，提醒防范心脑血管和肝脏疾病的核保风险。
6. 针对“低收入人群”：如果用户的年收入非常少（例如小于或等于5万元），务必提示他们优先考虑或补充所在城市的“惠民保”（普惠型补充医疗保险），说明其保费极低且无健康告知，是非常好的基础托底大病保障。

请尽量精简你的文字，突出核心重点即可，总输出尽量控制在500字以内，避免由于生成时间过长导致系统超时。
请严格按照以下 JSON 格式输出你的回复（不要有任何 Markdown 代码块包裹，只返回纯 JSON 字符串）：
{
  "summary": "一句话总结用户的现状，请务必提及他们当前身份下可能已有的保障（如学平险/公司团险等），约50字以内",
  "planningIdea": "核心规划思路，解释为什么给该用户这样搭配，解决什么核心痛点",
  "recommendations": [
    {
      "type": "险种名称",
      "reason": "推荐理由，请务必结合干预规则（如职业自带保险分析、年龄/疾病特性分析）及用户的特定情况详细说明",
      "pros": ["优势1", "优势2"],
      "cons": ["防坑注意点1", "健康核保注意点2"]
    }
  ]
}
`;

  try {
    // 2. 发送请求给 DeepSeek
    const response = await axios.post('https://api.deepseek.com/chat/completions', {
      model: 'deepseek-chat', // 使用 DeepSeek 的 V4/V3 聊天模型
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: '请为我出具一份保险规划方案。' }
      ],
      response_format: { type: "json_object" }, // 强制要求返回 JSON
      temperature: 0.7
    }, {
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${DEEPSEEK_API_KEY}`
      },
      timeout: 60000 // 云函数超时时间设置
    });

    // 3. 解析大模型的返回结果
    let aiContent = response.data.choices[0].message.content;
    
    // 如果 AI 返回的数据被 markdown 格式的 ```json 标签包裹，需要清理掉
    aiContent = aiContent.replace(/```json\s*/g, '').replace(/```\s*$/g, '').trim();

    const resultJson = JSON.parse(aiContent);

    // 抹平大小写问题，确保前端能拿到正确的字段
    const normalizedJson = {
      summary: resultJson.summary || resultJson.Summary || "AI为您生成了以下方案：",
      planningIdea: resultJson.planningIdea || resultJson.PlanningIdea || "",
      recommendations: resultJson.recommendations || resultJson.Recommendations || []
    };

    return {
      success: true,
      data: normalizedJson
    };

  } catch (error) {
    console.error('DeepSeek API 调用失败:', error);
    return {
      success: false,
      error: error.message || 'AI 思考中遇到了点问题'
    };
  }
}