import { NextRequest, NextResponse } from 'next/server';
import { Solar, Lunar } from 'lunar-javascript';

const ELEMENT_MAP = {
  '甲': 'wood', '乙': 'wood', '丙': 'fire', '丁': 'fire', '戊': 'earth', '己': 'earth',
  '庚': 'metal', '辛': 'metal', '壬': 'water', '癸': 'water',
  '子': 'water', '丑': 'earth', '寅': 'wood', '卯': 'wood', '辰': 'earth', '巳': 'fire',
  '午': 'fire', '未': 'earth', '申': 'metal', '酉': 'metal', '戌': 'earth', '亥': 'water'
};

const ELEMENT_LABEL = { wood: '木', fire: '火', earth: '土', metal: '金', water: '水' };

const COLOR_MAP = {
  wood: ['綠', '深綠', '橄欖綠'],
  fire: ['紅', '粉紅', '紫', '酒紅'],
  earth: ['米白', '杏色', '卡其', '啡'],
  metal: ['白', '灰', '銀', '香檳金'],
  water: ['黑', '深藍', '海軍藍']
};

const MATERIAL_MAP = {
  wood: ['棉', '麻', '自然纖維'],
  fire: ['絲', '亮面布料', '細緻光澤材質'],
  earth: ['麂皮', '厚棉', '羊毛'],
  metal: ['不鏽鋼', '霧面金屬', '銀色金屬'],
  water: ['皮革', '光滑布料', '柔順垂感材質']
};

const MODE_LABEL = {
  balanced: '基礎平衡', wealth: '財運', relationship: '感情', mood: '情緒', health: '健康'
};

const MODE_BIAS = {
  balanced: [],
  wealth: ['earth', 'metal'],
  relationship: ['fire', 'wood'],
  mood: ['earth', 'water'],
  health: ['wood', 'earth']
};

const DAYMASTER_PROFILE = {
  wood: '木日主通常較重視生長、理念與伸展感，穿搭適合有線條感與自然感的配色。',
  fire: '火日主通常較著重表達、能量與存在感，穿搭適合有溫度和焦點的色系。',
  earth: '土日主通常偏向穩定、承托與安全感，穿搭適合厚實、溫和、落地的方向。',
  metal: '金日主通常偏向俐落、秩序與界線感，穿搭適合乾淨、克制、精準的視覺。',
  water: '水日主通常偏向流動、應變與思考，穿搭適合有層次、深淺過渡與質感的組合。'
};

const LUCK_HINTS = {
  wealth: {
    wood: '財運模式下，不宜只追求冷感深色，可加入能承托結果的土與金。',
    fire: '財運模式下，火的曝光感可用，但仍需土來承接與落袋。',
    earth: '財運模式下，土能幫助穩定、承托、守財與轉化結果。',
    metal: '財運模式下，金有利結構、效率與成果呈現，但過量會顯得太硬。',
    water: '財運模式下，水不宜過量，否則容易只有流動而欠缺承接。'
  },
  relationship: {
    wood: '感情模式下，木可提升柔和、生機與互動感。',
    fire: '感情模式下，火有助吸引力、暖度與被注意感。',
    earth: '感情模式下，土能帶來穩定與可依賴的氛圍。',
    metal: '感情模式下，金宜少量，不宜太冷峻。',
    water: '感情模式下，水可增柔和，但不宜太陰沉。'
  },
  mood: {
    wood: '情緒模式下，木有助舒展，但太多會令心神散。',
    fire: '情緒模式下，火宜點綴，不宜太刺激。',
    earth: '情緒模式下，土通常最有助穩定與落地。',
    metal: '情緒模式下，金過多時容易增加壓迫與緊繃感。',
    water: '情緒模式下，水可柔化，但過量時會加重沉感。'
  },
  health: {
    wood: '健康模式下，木常代表恢復、生長與循環。',
    fire: '健康模式下，火宜適量，不宜過燥。',
    earth: '健康模式下，土有助建立穩定節奏與承托。',
    metal: '健康模式下，金可提升規律，但不宜過硬。',
    water: '健康模式下，水可保留流動感，但應避免過寒。'
  },
  balanced: {
    wood: '平衡模式下，木主要用來補足生發與彈性。',
    fire: '平衡模式下，火主要用來補足溫度與表現力。',
    earth: '平衡模式下，土主要用來補足穩定與承托。',
    metal: '平衡模式下，金主要用來補足結構與俐落。',
    water: '平衡模式下，水主要用來補足流動與思考。'
  }
};

const SHICHEN_LIST = [
  { key: '子', startHour: 23 },
  { key: '丑', startHour: 1 },
  { key: '寅', startHour: 3 },
  { key: '卯', startHour: 5 },
  { key: '辰', startHour: 7 },
  { key: '巳', startHour: 9 },
  { key: '午', startHour: 11 },
  { key: '未', startHour: 13 },
  { key: '申', startHour: 15 },
  { key: '酉', startHour: 17 },
  { key: '戌', startHour: 19 },
  { key: '亥', startHour: 21 }
];

function pad(v) {
  return String(v).padStart(2, '0');
}

function toCountResult(pillars) {
  const counts = { wood: 0, fire: 0, earth: 0, metal: 0, water: 0 };
  pillars.join('').split('').forEach(char => {
    const element = ELEMENT_MAP[char];
    if (element) counts[element] += 1;
  });
  return counts;
}

function getDayMaster(dayPillar) {
  const stem = dayPillar.charAt(0);
  return { stem, element: ELEMENT_MAP[stem], label: `${stem}${ELEMENT_LABEL[ELEMENT_MAP[stem]]}` };
}

function elementState(value) {
  if (value === 0) return { label: '極缺', className: 'state-low' };
  if (value === 1) return { label: '偏少', className: 'state-low' };
  if (value === 2) return { label: '平衡', className: 'state-ok' };
  if (value === 3) return { label: '偏多', className: 'state-high' };
  return { label: '過多', className: 'state-high' };
}

function chooseSupports(counts, dayMasterElement, mode) {
  const avoid = Object.entries(counts)
    .filter(([, value]) => value >= 3 || (value === dayMasterElement && value >= 2))
    .map(([key]) => key);

  const ranking = Object.entries(counts)
    .sort((a, b) => {
      if (a[1] !== b[1]) return a[1] - b[1];
      const aBias = MODE_BIAS[mode].includes(a[0]) ? -1 : 0;
      const bBias = MODE_BIAS[mode].includes(b[0]) ? -1 : 0;
      if (aBias !== bBias) return aBias - bBias;
      return a[0].localeCompare(b[0]);
    })
    .map(([key]) => key);

  let primary = ranking[0];
  let secondary = ranking.find(v => v !== primary) || ranking[1];
  if (counts[dayMasterElement] < 2 && !MODE_BIAS[mode].length) {
    primary = dayMasterElement;
    secondary = ranking.find(v => v !== primary) || secondary;
  }
  if (MODE_BIAS[mode].length) {
    const biasPrimary = MODE_BIAS[mode].find(v => counts[v] <= 2 && v !== dayMasterElement);
    if (biasPrimary) {
      secondary = primary;
      primary = biasPrimary;
    }
  }
  if (primary === secondary) secondary = ranking.find(v => v !== primary) || secondary;
  return { primary, secondary, avoid: [...new Set(avoid)] };
}

function getShichenByHourMinute(hour, minute) {
  const total = hour * 60 + minute;
  if (total >= 23 * 60 || total < 1 * 60) return { key: '子', label: '子時' };
  if (total < 3 * 60) return { key: '丑', label: '丑時' };
  if (total < 5 * 60) return { key: '寅', label: '寅時' };
  if (total < 7 * 60) return { key: '卯', label: '卯時' };
  if (total < 9 * 60) return { key: '辰', label: '辰時' };
  if (total < 11 * 60) return { key: '巳', label: '巳時' };
  if (total < 13 * 60) return { key: '午', label: '午時' };
  if (total < 15 * 60) return { key: '未', label: '未時' };
  if (total < 17 * 60) return { key: '申', label: '申時' };
  if (total < 19 * 60) return { key: '酉', label: '酉時' };
  if (total < 21 * 60) return { key: '戌', label: '戌時' };
  return { key: '亥', label: '亥時' };
}

function makeOutfit(strategy) {
  const { primary, secondary, avoid } = strategy;
  return {
    top: {
      title: '上衣',
      items: [
        `主色：${COLOR_MAP[primary].slice(0, 3).join(' / ')}`,
        `材質：${MATERIAL_MAP[primary].slice(0, 2).join(' / ')}`,
        `方向：讓上身成為主補五行焦點`
      ]
    },
    bottom: {
      title: '下身',
      items: [
        `副色：${COLOR_MAP[secondary].slice(0, 3).join(' / ')}`,
        `材質：${MATERIAL_MAP[secondary].slice(0, 2).join(' / ')}`,
        `方向：用副補五行平衡整體視覺`
      ]
    },
    shoes: {
      title: '鞋',
      items: [
        `穩定色：${COLOR_MAP[primary].slice(0, 2).join(' / ')}`,
        `材質：${MATERIAL_MAP[primary][0]}`,
        `方向：鞋可重複主補五行，增加落地感`
      ]
    },
    accessories: {
      title: '配飾',
      items: avoid.includes('metal')
        ? [`建議：${COLOR_MAP[secondary].slice(0, 2).join(' / ')}`, `材質：${MATERIAL_MAP[secondary][0]}`, '方向：避免再強化金元素']
        : ['建議：銀 / 灰 / 霧面金屬', '材質：不鏽鋼 / 低反光金屬', '方向：保持俐落但不要過度搶眼']
    }
  };
}

function generateTextBlocks(dayMaster, counts, strategy, mode, pillars, timeNote, calendarType) {
  const lows = Object.entries(counts).filter(([, v]) => v <= 1).map(([k]) => ELEMENT_LABEL[k]);
  const highs = Object.entries(counts).filter(([, v]) => v >= 3).map(([k]) => ELEMENT_LABEL[k]);
  const lowText = lows.length ? lows.join('、') : '沒有明顯偏少的五行';
  const highText = highs.length ? highs.join('、') : '沒有明顯偏多的五行';
  const modeText = MODE_LABEL[mode];
  const primaryText = ELEMENT_LABEL[strategy.primary];
  const secondaryText = ELEMENT_LABEL[strategy.secondary];
  const avoidText = strategy.avoid.length ? strategy.avoid.map(v => ELEMENT_LABEL[v]).join('、') : '沒有明顯需要大幅避開的五行';

  return [
    {
      title: '基本八字輪廓',
      text: `你的四柱為 ${pillars.join(' / ')}，日主是「${dayMaster.label}」。${DAYMASTER_PROFILE[dayMaster.element]} 這代表系統會先把「${dayMaster.label}」當作人格核心，再用其餘七字的五行分布判斷整體偏向。`
    },
    {
      title: '五行結構解讀',
      text: `就表面八字而言，目前偏少的是 ${lowText}；偏多的是 ${highText}。因此系統在不過度複雜化的前提下，優先把「${primaryText}」視為主補方向，再用「${secondaryText}」作副補。需要控制的方向為 ${avoidText}。`
    },
    {
      title: `「${modeText}」模式下的穿搭邏輯`,
      text: `${LUCK_HINTS[mode][strategy.primary]} 因此建議上衣與鞋優先使用 ${primaryText} 系顏色與材質，下身再用 ${secondaryText} 去拉回平衡。這樣做的好處，是視覺焦點與身體承托方向一致，不會只剩下顏色堆砌。`
    },
    {
      title: '實際造型建議',
      text: `你可以把今天的穿搭理解為：上身做主題、下身做平衡、鞋做落地、配飾做收尾。${timeNote}；輸入採用${calendarType === 'solar' ? '新曆' : '農曆'}解讀，系統同時已產生另一曆法對照，方便你核對。`
    }
  ];
}

export async function POST(request) {
  try {
    const body = await request.json();
    const { calendarType, year, month, day, hour = 0, minute = 0, timeMode, shichen, timezone, mode } = body;

    let inputHour = hour;
    let inputMinute = minute;
    let timeNote = '';

    if (timeMode === 'shichen') {
      const selected = SHICHEN_LIST.find(x => x.key === shichen) || SHICHEN_LIST[8];
      inputHour = selected.startHour + 1;
      if (selected.key === '子') inputHour = 0;
      inputMinute = 0;
      timeNote = `只知${selected.key}時，以中位時間 ${pad(inputHour)}:00 計算`;
    } else {
      timeNote = `精確時間 ${pad(inputHour)}:${pad(inputMinute)}`;
    }

    let solar;
    if (calendarType === 'solar') {
      solar = Solar.fromYmdHms(year, month, day, inputHour, inputMinute, 0);
    } else {
      const lunar = Lunar.fromYmdHms(year, month, day, inputHour, inputMinute, 0);
      solar = lunar.getSolar();
    }

    const lunar = solar.getLunar();
    const eightChar = lunar.getEightChar();
    const pillars = [eightChar.getYear(), eightChar.getMonth(), eightChar.getDay(), eightChar.getTime()];
    const counts = toCountResult(pillars);
    const dayMaster = getDayMaster(pillars[2]);
    const strategy = chooseSupports(counts, dayMaster.element, mode);
    const outfit = makeOutfit(strategy);

    const shichenInfo = getShichenByHourMinute(inputHour, inputMinute);
    const counterpartText = calendarType === 'solar'
      ? `農曆 ${lunar.getYear()}年${lunar.getMonth()}月${lunar.getDay()}日 ${pad(inputHour)}${shichenInfo.label} ${pad(inputMinute)}分`
      : `新曆 ${solar.getYear()}-${pad(solar.getMonth())}-${pad(solar.getDay())} ${pad(inputHour)}:${pad(inputMinute)}（${shichenInfo.label}）`;

    const primarySummary = calendarType === 'solar'
      ? `新曆 ${year}-${pad(month)}-${pad(day)} ${pad(inputHour)}:${pad(inputMinute)}`
      : `農曆 ${year}年${month}月${day}日 ${pad(inputHour)}:${pad(inputMinute)}`;

    const textBlocks = generateTextBlocks(dayMaster, counts, strategy, mode, pillars, timeNote, calendarType);

    const output = {
      input: {
        calendar_type: calendarType,
        year,
        month,
        day,
        time_mode: timeMode,
        exact_time: timeMode === 'exact' ? `${pad(inputHour)}:${pad(inputMinute)}` : null,
        shichen_only: timeMode === 'shichen' ? shichen : null,
        timezone,
        mode
      },
      counterpart: counterpartText,
      pillars: { year: pillars[0], month: pillars[1], day: pillars[2], hour: pillars[3] },
      day_master: dayMaster.label,
      five_elements_surface: counts,
      analysis: {
        primary_support: strategy.primary,
        secondary_support: strategy.secondary,
        avoid: strategy.avoid,
        mode
      },
      outfit,
      text_blocks: textBlocks,
      metrics: Object.entries(counts).map(([key, value]) => ({
        element: ELEMENT_LABEL[key],
        count: value,
        ...elementState(value)
      })),
      summary: `${primarySummary} ｜ 日主 ${dayMaster.label} ｜ ${timeNote}`,
      notes: [
        '年柱採立春分界，月柱採節氣切換。',
        '五行統計只計天干地支表面 8 字，不計藏干、真太陽時與強弱權重。',
        '若只知時辰，系統以該時辰中位時間作排盤，目標是穩定取得時柱。'
      ]
    };

    return NextResponse.json(output);
  } catch (error) {
    return NextResponse.json({ error: error.message || '計算失敗' }, { status: 500 });
  }
}