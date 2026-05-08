const cloud = require('wx-server-sdk')
const axios = require('axios')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const DEEPSEEK_API_KEY = 'sk-25b0e8b56ef641dab2e992dd7576c770';

exports.main = async (event, context) => {
  const { health, ins1, ins2 } = event;

  const systemPrompt = `
你是一个拥有15年经验的独立、客观的保险经纪人，精通市面上各种保险产品及核保规则。
用户希望对比以下两款保险产品：
保险A：${ins1}
保险B：${ins2}

用户的身体状况/既往病史描述为：${health || '无特殊情况，认为健康'}

【对比分析要求】：
首先，判断这两款产品是“同类险种”（如两个都是百万医疗险，或两个都是重疾险）还是“不同类险种”（如一个是重疾险，一个是医疗险）。
1. 如果是【同类险种】：
   - 请使用严谨的业界通用维度进行逐条对比，如：投保规则(年龄/职业)、基础保障(重疾/中症/轻症)、特色保障(外购药/质子重离子)、免赔额、性价比等。
2. 如果是【不同类险种】：
   - 不需要强行对比免赔额之类的具体数字，而是重点对比它们“解决的痛点/诉求”、“赔付方式的区别（报销型 vs 给付型）”、“适用人群”。
3. 【健康核保干预】：必须根据用户填写的身体健康状况，分析这两款产品（或这类险种）对该病史的“智能核保宽松度”。例如：如果有甲状腺结节，某某保险通常除外，某某可能会正常承保等。如果用户没写或者写健康，则提示常规的如实告知要求。针对儿童易发意外、老年人三高等老年病，如果用户提到相关情况，也要特别指出。

请尽量精简你的对比文字，突出重点即可，总输出尽量控制在500字以内，避免由于生成时间过长导致系统超时。
请严格按照以下 JSON 格式输出你的回复（不要有任何 Markdown 代码块包裹，只返回纯 JSON 字符串）：
{
  "summary": "一句话总结这两款保险属于同险种还是不同险种，它们各自最大的特点是什么",
  "isSameType": true或者false,
  "ins1Name": "提取并规范化的保险A名称",
  "ins2Name": "提取并规范化的保险B名称",
  "details": [
    {
      "dimension": "对比维度（如：保障范围/解决诉求/免赔额 等）",
      "ins1Desc": "保险A的具体说明/表现",
      "ins2Desc": "保险B的具体说明/表现"
    }
  ],
  "conclusion": "总结买哪个更合适，或者这两者是否应该搭配购买",
  "healthAdvice": "针对用户填写的身体情况，在这两款保险投保时可能遇到的核保问题（如除外、加费、拒保等），给出专业建议"
}
`;

  try {
    const response = await axios.post('https://api.deepseek.com/chat/completions', {
      model: 'deepseek-chat',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: `请帮我对比 ${ins1} 和 ${ins2}，并给出针对我健康状况的建议。` }
      ],
      response_format: { type: "json_object" },
      temperature: 0.7
    }, {
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${DEEPSEEK_API_KEY}`
      },
      timeout: 60000
    });

    let aiContent = response.data.choices[0].message.content;
    aiContent = aiContent.replace(/```json\s*/g, '').replace(/```\s*$/g, '').trim();

    const resultJson = JSON.parse(aiContent);

    return {
      success: true,
      data: resultJson
    };

  } catch (error) {
    console.error('DeepSeek API 调用失败:', error);
    return {
      success: false,
      error: error.message || 'AI 思考中遇到了点问题'
    };
  }
}