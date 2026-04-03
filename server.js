require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const yijingData = require('./yijing_data.json');

// aiSystemPrompt 在部分数据文件中误写在 hexagrams 内，需兼容两处
const AI_SYSTEM_PROMPT =
  (typeof yijingData.aiSystemPrompt === 'string' && yijingData.aiSystemPrompt) ||
  (yijingData.hexagrams && typeof yijingData.hexagrams.aiSystemPrompt === 'string' && yijingData.hexagrams.aiSystemPrompt) ||
  '你是一位精通《易经》与小说创作的顾问，请根据用户剧情与卦象给出有深度的写作与情节建议。';

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.static(path.join(__dirname, 'public')));

app.post('/api/divine', async (req, res) => {
  try {
    const { userPlot, divinationData } = req.body;
    const { tossResults, dongYao, yaoData, benKey, bianKey } = divinationData || {};

    if (!userPlot || !divinationData) {
      return res.status(400).json({ error: '缺少必要参数' });
    }

    const benHexData  = yijingData.hexagrams[benKey];
    const bianHexData = bianKey ? yijingData.hexagrams[bianKey] : null;

    if (!benHexData) {
      return res.status(400).json({ error: `无法识别的本卦编号: ${benKey}` });
    }

    const dongYaoNames = (dongYao || []).map(idx => {
      const yao = benHexData.yaos ? benHexData.yaos[idx] : null;
      return yao ? yao.name : `第${idx + 1}爻`;
    });

    const dongYaoDetails = (dongYao || []).map(idx => {
      const yao = benHexData.yaos ? benHexData.yaos[idx] : null;
      return yao ? `${yao.name}（${yao.position}）` : `第${idx + 1}爻`;
    });

    const prompt = `【用户剧情】\n${userPlot}\n\n【占卜结果】\n本卦：${benHexData.name}（${benHexData.unicode} 第${benKey}卦）\n本卦描述：${benHexData.description || ''}\n本卦六爻：\n${tossResults ? tossResults.map((r, i) => `  ${r.position}（第${i + 1}爻）: ${r.label}`).join('\n') : ''}\n\n变卦：${bianHexData ? bianHexData.name + '（' + bianHexData.unicode + ' 第' + bianKey + '卦）' : '无（静卦）'}\n动爻：${dongYaoNames.join('、')}\n${dongYaoDetails.length > 0 ? '动爻详解：\n' + dongYaoDetails.join('\n') : ''}
${bianHexData ? '\n变卦描述：' + bianHexData.description : ''}\n\n请基于以上易经六爻预测结果，结合用户的具体小说剧情，提供专业的创作建议和情节走向指导。要求有深度、有文采、符合易经玄学氛围。`;

    let answer = '';

    if (process.env.AI_PROVIDER === 'deepseek') {
      const { default: fetch } = await import('node-fetch');
      const response = await fetch('https://api.deepseek.com/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${process.env.DEEPSEEK_API_KEY}`
        },
        body: JSON.stringify({
          model: process.env.DEEPSEEK_MODEL || 'deepseek-chat',
          messages: [
            { role: 'system', content: AI_SYSTEM_PROMPT },
            { role: 'user', content: prompt }
          ],
          temperature: 0.8,
          max_tokens: 2000
        })
      });

      if (!response.ok) {
        const errText = await response.text();
        console.error('DeepSeek API error:', errText);
        return res.status(500).json({ error: `AI 服务出错: ${response.status}` });
      }

      const data = await response.json();
      answer = data.choices?.[0]?.message?.content || '神谕未能降临，请稍后再试。';

    } else if (process.env.AI_PROVIDER === 'openai') {
      const { default: fetch } = await import('node-fetch');
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${process.env.OPENAI_API_KEY}`
        },
        body: JSON.stringify({
          model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
          messages: [
            { role: 'system', content: AI_SYSTEM_PROMPT },
            { role: 'user', content: prompt }
          ],
          temperature: 0.8,
          max_tokens: 2000
        })
      });

      if (!response.ok) {
        const errText = await response.text();
        console.error('OpenAI API error:', errText);
        return res.status(500).json({ error: `AI 服务出错: ${response.status}` });
      }

      const data = await response.json();
      answer = data.choices?.[0]?.message?.content || '神谕未能降临，请稍后再试。';

    } else {
      answer = `神谕降临（演示模式）：\n\n本卦 ${benHexData.name}${benHexData.unicode} 提示：${benHexData.description || '暂无描述'}\n${bianHexData ? '变卦 ' + bianHexData.name + bianHexData.unicode + ' 提示：' + bianHexData.description : ''}\n\n（请配置 AI_PROVIDER 以获取完整神谕）`;
    }

    console.log(`[起卦] 本卦=${benHexData.name}(${benKey}) 变卦=${bianHexData ? bianHexData.name + '(' + bianKey + ')' : '无'} 动爻=${dongYaoNames.join(',')}`);
    res.json({ answer });

  } catch (err) {
    console.error('Divination error:', err);
    res.status(500).json({ error: '服务器错误: ' + err.message });
  }
});

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', provider: process.env.AI_PROVIDER || 'none' });
});

app.listen(PORT, () => {
  console.log(`Story Oracle 服务已启动: http://localhost:${PORT}`);
  console.log(`AI Provider: ${process.env.AI_PROVIDER || '未配置'}`);
});
