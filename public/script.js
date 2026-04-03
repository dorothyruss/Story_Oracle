const hexagramMap = {
  "111111": "1",  "000000": "2",  "100010": "3",  "010001": "4",
  "111010": "5",  "010111": "6",  "010000": "7",  "000010": "8",
  "111011": "9",  "110111": "10", "111000": "11", "000111": "12",
  "101111": "13", "111101": "14", "001000": "15", "000100": "16",
  "100110": "17", "011001": "18", "110000": "19", "000011": "20",
  "100101": "21", "101001": "22", "000001": "23", "100000": "24",
  "100111": "25", "111001": "26", "100001": "27", "011110": "28",
  "010010": "29", "101101": "30", "001110": "31", "011100": "32",
  "001111": "33", "111100": "34", "000101": "35", "101000": "36",
  "101011": "37", "110101": "38", "001010": "39", "010100": "40",
  "110001": "41", "100011": "42", "111110": "43", "011111": "44",
  "000110": "45", "011000": "46", "010110": "47", "011010": "48",
  "101110": "49", "011101": "50", "100100": "51", "001001": "52",
  "001011": "53", "110100": "54", "101100": "55", "001101": "56",
  "011011": "57", "110110": "58", "010011": "59", "110010": "60",
  "110011": "61", "001100": "62", "101010": "63", "010101": "64"
};

const HEX_NAMES = {
  '1':'乾', '2':'坤', '3':'屯', '4':'蒙', '5':'需', '6':'讼',
  '7':'师', '8':'比', '9':'小畜', '10':'履', '11':'泰', '12':'否',
  '13':'同人', '14':'大有', '15':'谦', '16':'豫', '17':'师', '18':'蛊',
  '19':'临', '20':'观', '21':'噬嗑', '22':'贲', '23':'剥', '24':'复',
  '25':'无妄', '26':'大畜', '27':'颐', '28':'大过', '29':'坎', '30':'离',
  '31':'咸', '32':'恒', '33':'遁', '34':'大壮', '35':'晋', '36':'明夷',
  '37':'家人', '38':'睽', '39':'蹇', '40':'解', '41':'损', '42':'益',
  '43':'夬', '44':'姤', '45':'萃', '46':'升', '47':'困', '48':'井',
  '49':'革', '50':'鼎', '51':'震', '52':'艮', '53':'渐', '54':'归妹',
  '55':'丰', '56':'旅', '57':'巽', '58':'兑', '59':'涣', '60':'节',
  '61':'中孚', '62':'小过', '63':'既济', '64':'未济'
};

let currentStep = 1;
let tossResults = [];
let dongYao = [];
let yaoData = [];
let divinationData = {};
let userPlot = '';
let lastOracleText = '';

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function $(selector) {
  return document.querySelector(selector);
}

function $$(selector) {
  return document.querySelectorAll(selector);
}

// ============================================================
// 第一步：凝神聚气
// ============================================================
function handlePlotSubmit() {
  const textarea = $('#plot-textarea');
  if (!textarea || textarea.value.trim() === '') return;
  userPlot = textarea.value.trim();
  textarea.disabled = true;
  $('#plot-submit-btn').disabled = true;
  $('#step2-area').style.display = 'block';
  currentStep = 2;
}

// ============================================================
// 第二步：赛博起卦
// ============================================================
async function tossCoin() {
  const btn = $('#toss-btn');
  const coin = $('#coin');
  if (!coin || !btn || btn.disabled) return;

  btn.disabled = true;
  btn.style.opacity = '0.3';

  // 重置动画状态
  coin.classList.remove('flip');
  coin.classList.remove('flip-end');
  void coin.offsetWidth;
  coin.classList.add('flip');

  try {
    await new Promise((resolve) => {
      const onEnd = () => {
        coin.removeEventListener('animationend', onEnd);
        clearTimeout(fallback);
        resolve();
      };
      const fallback = setTimeout(() => {
        coin.removeEventListener('animationend', onEnd);
        resolve();
      }, 1500);
      coin.addEventListener('animationend', onEnd);
    });

    await sleep(300);

    // 金钱卦算法
    const faces = Array.from({ length: 3 }, () => Math.random() > 0.5);
    const sum = faces.reduce((acc, f) => acc + (f ? 3 : 2), 0);
    const faceLabels = faces.map(f => f ? '●' : '○').join(' ');

    let type, label, transformLabel, isYin, isYang, isDong;
    if (sum === 6) {
      type = 'yin'; isYin = true; isYang = false; isDong = true;
      label = '老阴'; transformLabel = '✖ 变阳';
    } else if (sum === 9) {
      type = 'yang'; isYin = false; isYang = true; isDong = true;
      label = '老阳'; transformLabel = '〇 变阴';
    } else if (sum === 8) {
      type = 'yin'; isYin = true; isYang = false; isDong = false;
      label = '少阴'; transformLabel = '少阴';
    } else {
      type = 'yang'; isYin = false; isYang = true; isDong = false;
      label = '少阳'; transformLabel = '少阳';
    }

    const yinDots = faces.filter(f => !f).length;
    const yangDots = faces.filter(Boolean).length;
    const yinDotsLabel = '○'.repeat(yinDots) + '●'.repeat(yangDots);
    const yaoIndex = tossResults.length;
    const positions = ['初爻','二爻','三爻','四爻','五爻','上爻'];
    const posLabel = positions[yaoIndex];

    tossResults.push({ sum, type, isYin, isYang, isDong, label, transformLabel, yinDots, faceLabels, yinDotsLabel, position: posLabel });
    if (isDong) dongYao.push(yaoIndex);

    // 动画结果显示
    const faceIcon = sum === 6 ? '☰' : sum === 9 ? '◎' : sum === 8 ? '☱' : '☰';
    $('#coin-result').textContent = `${faceIcon} ${yinDotsLabel} = ${sum}`;
    $('#yao-type').textContent = `${label}（${yinDots}字）${isDong ? transformLabel : ''}`;

    // 摇卦日志
    const logDiv = document.createElement('div');
    logDiv.className = 'toss-log-item' + (isDong ? ' dong' : '');
    logDiv.innerHTML = `<strong>${posLabel}</strong> ${yinDotsLabel} = ${sum} <span>${label}</span>${isDong ? ' <em>' + transformLabel + '</em>' : ''}`;
    $('#toss-log').appendChild(logDiv);

    // 六爻进度
    updateYaoProgress();

    btn.disabled = false;
    btn.style.opacity = '1';

    if (tossResults.length === 6) {
      processDivination();
    }

  } catch (e) {
    console.error('Toss error:', e);
    btn.disabled = false;
    btn.style.opacity = '1';
  }
}

function updateYaoProgress() {
  const slots = $$('.yao-slot');
  slots.forEach((slot, i) => {
    if (i < tossResults.length) {
      const r = tossResults[i];
      slot.classList.add('filled');
      slot.classList.add(r.isDong ? 'dong' : (r.isYin ? 'yin' : 'yang'));
      slot.innerHTML = r.isYin ? '— —' : '—';
      if (r.isDong) {
        slot.innerHTML += ` <span class="dong-mark">${r.type === 'yin' ? '✖' : '〇'}</span>`;
      }
    }
  });
}

function processDivination() {
  // 计算本卦和变卦爻线（与 hexagramMap 一致：阳爻=1，阴爻=0；初爻=字符串第 1 位，上爻=第 6 位）
  const benLines = tossResults.map(r => (r.isYin ? 0 : 1));
  const bianLines = tossResults.map((r) => {
    if (r.isDong) return r.isYin ? 1 : 0; // 老阴→阳(1)，老阳→阴(0)
    return r.isYin ? 0 : 1;
  });

  const benBinStr = benLines.map(v => String(v)).join('');
  const bianBinStr = bianLines.map(v => String(v)).join('');
  const benKey = hexagramMap[benBinStr];
  const bianKey = hexagramMap[bianBinStr];

  yaoData = dongYao.map(idx => {
    const r = tossResults[idx];
    return {
      index: idx,
      position: r.position,
      label: r.label,
      transformLabel: r.transformLabel,
      isDong: r.isDong,
      sum: r.sum
    };
  });

  divinationData = { tossResults, dongYao, yaoData, benKey, bianKey };

  $('#step2-area').style.display = 'none';
  $('#step3-area').style.display = 'block';
  currentStep = 3;

  // 渲染卦象
  renderHexagrams(benKey, bianKey);

  // AI 按钮入场
  $('#ai-oracle-btn').style.display = 'block';
  $('#ai-oracle-btn').classList.add('glow');
}

function renderHexagrams(benKey, bianKey) {
  const benName = HEX_NAMES[benKey] || '未知';
  const bianName = bianKey ? (HEX_NAMES[bianKey] || '未知') : '';

  // 显示卦名
  const benNameEl = $('#ben-hex-name');
  const bianNameEl = $('#bian-hex-name');
  if (benNameEl) benNameEl.textContent = `地卦 · ${benName}`;
  if (bianNameEl) bianNameEl.textContent = bianKey ? `变卦 · ${bianName}` : '静卦';

  // 大六爻符号 + 六爻逐条文字（与摇卦记录对齐）
  renderHexSymbol('ben-symbol', tossResults, false);
  renderYaoJudgementsList('ben-yao-judgements', tossResults, false);
  if (bianKey) {
    renderHexSymbol('bian-symbol', tossResults, true);
    renderYaoJudgementsList('bian-yao-judgements', tossResults, true);
  }

  // 显示动爻说明
  if (dongYao.length > 0) {
    const dongNames = dongYao.map(i => tossResults[i].position + ' ' + tossResults[i].transformLabel).join('、');
    const dongEl = $('#dong-yao-desc');
    if (dongEl) dongEl.textContent = `动爻：${dongNames}`;
  }
}

function renderHexSymbol(containerId, results, isBian) {
  const container = $(`#${containerId}`);
  if (!container) return;
  container.innerHTML = '';

  // 由上爻到初爻展示（与截图一致）
  for (let displayIdx = 5; displayIdx >= 0; displayIdx--) {
    const r = results[displayIdx];
    const actualYin = isBian
      ? (r.isDong ? !r.isYin : r.isYin)
      : r.isYin;

    const line = document.createElement('div');
    line.className = 'hex-symbol-line' + (actualYin ? ' yin' : ' yang');
    if (actualYin) {
      line.innerHTML = '<span class="hex-bar-part"></span><span class="hex-bar-part"></span>';
    } else {
      line.innerHTML = '<span class="hex-bar-full"></span>';
    }
    container.appendChild(line);
  }
}

function renderYaoJudgementsList(containerId, results, isBian) {
  const container = $(`#${containerId}`);
  if (!container) return;
  container.innerHTML = '';

  // 由上爻到初爻展示
  for (let displayIdx = 5; displayIdx >= 0; displayIdx--) {
    const r = results[displayIdx];
    const item = document.createElement('div');
    item.className = 'yao-judgement-item';

    let text = '';
    if (!isBian) {
      // 本卦：非动爻显示“少阴/少阳”，动爻显示“老阴 X 变阳 / 老阳 × 变阴”
      text = r.label;
      if (r.isDong) {
        const marker = r.type === 'yin' ? 'X' : '×';
        const transformTail = r.transformLabel.includes('变阳')
          ? '变阳'
          : (r.transformLabel.includes('变阴') ? '变阴' : r.transformLabel);
        item.classList.add('dong');
        item.innerHTML = `${text} <span class="dong-x">${marker}</span> ${transformTail}`;
      } else {
        item.textContent = text;
      }
    } else {
      // 变卦：动爻显示变换结果，其它仍显示少阴/少阳
      if (r.isDong) {
        const marker = r.type === 'yin' ? 'X' : '×';
        const transformTail = r.transformLabel.includes('变阳')
          ? '变阳'
          : (r.transformLabel.includes('变阴') ? '变阴' : '');
        item.classList.add('dong');
        item.innerHTML = `<span class="dong-x">${marker}</span>${transformTail ? ' ' + transformTail : ''}`;
      } else {
        item.textContent = r.label; // 少阴/少阳
      }
    }

    container.appendChild(item);
  }
}

// ============================================================
// 第三步：神谕降临
// ============================================================
async function submitDivination() {
  const btn = $('#ai-oracle-btn');
  if (btn) btn.disabled = true;

  $('#oracle-loading').style.display = 'block';
  $('#oracle-result').style.display = 'none';
  $('#oracle-section').style.display = 'block';

  try {
    const response = await fetch('/api/divine', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userPlot, divinationData })
    });

    const data = await response.json();

    $('#oracle-loading').style.display = 'none';
    $('#oracle-result').style.display = 'block';

    if (data.error) {
      $('#oracle-result').textContent = '神谕降临失败：' + data.error;
      return;
    }

    // 打字机效果
    typewriterEffect($('#oracle-result'), data.answer || '');
    lastOracleText = data.answer || '';

    // 显示导出按钮
    const exportBtn = $('#export-btn');
    if (exportBtn) exportBtn.style.display = 'block';

    // 后端卦名填充（作为后备/备用显示）
    if (data.benName && data.bianName) {
      applyBackendData(data);
    }

  } catch (err) {
    $('#oracle-loading').style.display = 'none';
    $('#oracle-result').textContent = '神谕降临失败：' + err.message;
  }

  if (btn) btn.disabled = false;
}

function applyBackendData(data) {
  if (data.benName) {
    const el = $('#ben-hex-name');
    if (el) el.textContent = '地卦 · ' + data.benName;
  }
  if (data.bianName) {
    const el = $('#bian-hex-name');
    if (el) el.textContent = '变卦 · ' + data.bianName;
  }
}

async function typewriterEffect(el, text) {
  el.textContent = '';
  let i = 0;
  function tick() {
    if (i < text.length) {
      el.textContent += text[i];
      i++;
      setTimeout(tick, 30);
    }
  }
  tick();
}

// ============================================================
// 导出神谕
// ============================================================
function exportOracle() {
  if (!lastOracleText) return;

  const benName = HEX_NAMES[divinationData.benKey] || '未知';
  const bianName = divinationData.bianKey ? (HEX_NAMES[divinationData.bianKey] || '未知') : '无（静卦）';
  const dongNames = dongYao.length > 0
    ? dongYao.map(i => tossResults[i].position + ' ' + tossResults[i].transformLabel).join('、')
    : '无';

  const now = new Date();
  const dateStr = `${now.getFullYear()}年${now.getMonth() + 1}月${now.getDate()}日 ${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;

  const header = `═══════════════════════════════════
  Story Oracle · 故事神谕占卜记录
  ${dateStr}
═══════════════════════════════════

【本卦】${benName}
【变卦】${bianName}
【动爻】${dongNames}

───────────────────────────────────
【用户剧情】
${userPlot}
───────────────────────────────────

【神谕正文】
${lastOracleText}
`;

  const blob = new Blob([header], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `StoryOracle_${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}_${String(now.getHours()).padStart(2, '0')}${String(now.getMinutes()).padStart(2, '0')}.txt`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function resetAll() {
  tossResults = [];
  dongYao = [];
  yaoData = [];
  divinationData = {};
  userPlot = '';
  lastOracleText = '';
  currentStep = 1;

  const ta = $('#plot-textarea');
  if (ta) { ta.disabled = false; ta.value = ''; }
  const subBtn = $('#plot-submit-btn');
  if (subBtn) subBtn.disabled = false;

  $$('.yao-slot').forEach(s => { s.className = 'yao-slot'; s.innerHTML = ''; });
  $('#toss-log').innerHTML = '';
  $('#coin-result').textContent = '等待掷币...';
  $('#yao-type').textContent = '';
  $('#step2-area').style.display = 'none';
  $('#step3-area').style.display = 'none';
  $('#oracle-section').style.display = 'none';
  $('#oracle-result').textContent = '';
  $('#ai-oracle-btn').style.display = 'none';
  $('#ai-oracle-btn').classList.remove('glow');
  const exportBtn = $('#export-btn');
  if (exportBtn) exportBtn.style.display = 'none';
  const benSymbol = $('#ben-symbol');
  if (benSymbol) benSymbol.innerHTML = '';
  const benJudgements = $('#ben-yao-judgements');
  if (benJudgements) benJudgements.innerHTML = '';
  const bianSymbol = $('#bian-symbol');
  if (bianSymbol) bianSymbol.innerHTML = '';
  const bianJudgements = $('#bian-yao-judgements');
  if (bianJudgements) bianJudgements.innerHTML = '';
  const dongEl = $('#dong-yao-desc');
  if (dongEl) dongEl.textContent = '';
}

// ============================================================
// 初始化
// ============================================================
document.addEventListener('DOMContentLoaded', () => {
  const ta = $('#plot-textarea');
  if (ta) {
    ta.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && e.ctrlKey) handlePlotSubmit();
    });
    ta.addEventListener('input', () => {
      const btn = $('#plot-submit-btn');
      if (btn) {
        btn.disabled = ta.value.trim() === '';
        btn.style.opacity = ta.value.trim() ? '1' : '0.3';
      }
    });
  }

  const subBtn = $('#plot-submit-btn');
  if (subBtn) {
    subBtn.disabled = true;
    subBtn.addEventListener('click', handlePlotSubmit);
  }

  const tossBtn = $('#toss-btn');
  if (tossBtn) tossBtn.addEventListener('click', tossCoin);

  const aiBtn = $('#ai-oracle-btn');
  if (aiBtn) {
    aiBtn.style.display = 'none';
    aiBtn.addEventListener('click', submitDivination);
  }

  const resetBtn = $('#reset-btn');
  if (resetBtn) resetBtn.addEventListener('click', resetAll);

  const exportBtn = $('#export-btn');
  if (exportBtn) exportBtn.addEventListener('click', exportOracle);

  // 初始化显示
  $('#step2-area').style.display = 'none';
  $('#step3-area').style.display = 'none';
  $('#oracle-section').style.display = 'none';
});
