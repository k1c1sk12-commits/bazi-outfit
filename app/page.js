'use client';

import { useState, useEffect } from 'react';

interface AnalyzeRequest {
  calendarType: 'solar' | 'lunar';
  year: number;
  month: number;
  day: number;
  hour?: number;
  minute?: number;
  timeMode: 'exact' | 'shichen';
  shichen?: string;
  timezone: string;
  mode: string;
}

interface AnalyzeResponse {
  input: any;
  counterpart: string;
  pillars: { year: string; month: string; day: string; hour: string };
  day_master: string;
  five_elements_surface: Record<string, number>;
  analysis: { primary_support: string; secondary_support: string; avoid: string[]; mode: string };
  outfit: any;
  text_blocks: { title: string; text: string }[];
  metrics: { element: string; count: number; label: string; className: string }[];
  summary: string;
  notes: string[];
}

const SHICHEN_LIST = [
  { key: '子', label: '子時' },
  { key: '丑', label: '丑時' },
  { key: '寅', label: '寅時' },
  { key: '卯', label: '卯時' },
  { key: '辰', label: '辰時' },
  { key: '巳', label: '巳時' },
  { key: '午', label: '午時' },
  { key: '未', label: '未時' },
  { key: '申', label: '申時' },
  { key: '酉', label: '酉時' },
  { key: '戌', label: '戌時' },
  { key: '亥', label: '亥時' }
];

const TIMEZONES = [
  'Asia/Hong_Kong',
  'Asia/Singapore',
  'Asia/Taipei',
  'Asia/Shanghai',
  'America/New_York',
  'Europe/London',
  'Australia/Sydney'
];

const MODES = [
  { value: 'balanced', label: '基礎平衡' },
  { value: 'wealth', label: '財運' },
  { value: 'relationship', label: '感情' },
  { value: 'mood', label: '情緒' },
  { value: 'health', label: '健康' }
];

const ELEMENT_MAP: Record<string, string> = {
  wood: '木', fire: '火', earth: '土', metal: '金', water: '水'
};

function initYears() {
  const years: number[] = [];
  for (let y = 1900; y <= 2100; y++) years.push(y);
  return years;
}

export default function Home() {
  const [state, setState] = useState({
    calendarType: 'solar' as 'solar' | 'lunar',
    timeMode: 'exact' as 'exact' | 'shichen',
    year: 1980,
    month: 1,
    day: 1,
    hour: 0,
    minute: 0,
    shichen: '子',
    timezone: 'Asia/Hong_Kong',
    mode: 'balanced'
  });

  const [result, setResult] = useState<AnalyzeResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [mirrorPrimary, setMirrorPrimary] = useState('目前輸入：—');
  const [mirrorSecondary, setMirrorSecondary] = useState('另一曆法：—');

  const years = initYears();
  const months = Array.from({ length: 12 }, (_, i) => i + 1);
  const days = Array.from({ length: 31 }, (_, i) => i + 1);
  const hours = Array.from({ length: 24 }, (_, i) => i);
  const minutes = Array.from({ length: 60 }, (_, i) => i);

  const pad = (v: number) => String(v).padStart(2, '0');

  const updateState = (key: string, value: any) => {
    setState(prev => {
      const newState = { ...prev, [key]: value };
      
      if (key === 'year' || key === 'month' || key === 'calendarType') {
        const maxDay = getDaysInMonth(
          key === 'year' ? value : newState.year,
          key === 'month' ? value : newState.month,
          newState.calendarType
        );
        if (newState.day > maxDay) newState.day = maxDay;
      }
      
      return newState;
    });
  };

  const getDaysInMonth = (year: number, month: number, calendarType: string) => {
    if (calendarType === 'solar') {
      return new Date(year, month, 0).getDate();
    }
    return 30;
  };

  const maxDays = getDaysInMonth(state.year, state.month, state.calendarType);

  const buildRequest = (): AnalyzeRequest => {
    const req: AnalyzeRequest = {
      calendarType: state.calendarType,
      year: state.year,
      month: state.month,
      day: state.day,
      timeMode: state.timeMode,
      timezone: state.timezone,
      mode: state.mode
    };

    if (state.timeMode === 'exact') {
      req.hour = state.hour;
      req.minute = state.minute;
    } else {
      req.shichen = state.shichen;
    }

    return req;
  };

  const analyze = async () => {
    setLoading(true);
    setError('');

    try {
      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(buildRequest())
      });

      if (!res.ok) throw new Error('請求失敗');
      
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      
      setResult(data);
      
      const primaryInput = state.calendarType === 'solar'
        ? `目前輸入：新曆 ${state.year}-${pad(state.month)}-${pad(state.day)} ${pad(state.hour)}:${pad(state.minute)}${state.timeMode === 'shichen' ? '（只知時辰模式）' : ''}`
        : `目前輸入：農曆 ${state.year}年${state.month}月${state.day}日 ${pad(state.hour)}:${pad(state.minute)}${state.timeMode === 'shichen' ? '（只知時辰模式）' : ''}`;
      
      setMirrorPrimary(primaryInput);
      setMirrorSecondary(`另一曆法：${data.counterpart}`);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    analyze();
  }, []);

  return (
    <div className="wrap">
      <section className="hero">
        <div className="card">
          <h1>八字 × 衣著增運系統</h1>
          <p className="subtitle">
            輸入你的出生年月日時，系統可根據你的增運要求建議最適合的衣著配色。
          </p>
        </div>
        <div className="card">
          <h2>系統規則摘要</h2>
          <div className="tag-row">
            <span className="pill">年柱：立春分界</span>
            <span className="pill">月柱：節氣切換</span>
            <span className="pill">五行：只計表面 8 字</span>
            <span className="pill">支援新曆 / 農曆內部切換</span>
            <span className="pill">支援精確時間 / 只知時辰</span>
          </div>
          <div className="notes" style="margin-top:14px;">
            新舊曆切換時，輸入欄位內容不會被改寫；系統只改變「如何解讀」該組年月日時，並同步顯示另一種曆法對照結果。
          </div>
        </div>
      </section>

      <section className="main-grid">
        <aside className="card">
          <h2>輸入資料</h2>
          <div className="form-grid">
            <div>
              <label>曆法解讀方式</label>
              <div className="toggle">
                <button
                  className={state.calendarType === 'solar' ? 'active' : ''}
                  onClick={() => updateState('calendarType', 'solar')}
                >
                  新曆
                </button>
                <button
                  className={state.calendarType === 'lunar' ? 'active' : ''}
                  onClick={() => updateState('calendarType', 'lunar')}
                >
                  農曆
                </button>
              </div>
            </div>

            <div className="inline-3">
              <div>
                <label>出生年</label>
                <select
                  value={state.year}
                  onChange={(e) => updateState('year', Number(e.target.value))}
                >
                  {years.map(y => (
                    <option key={y} value={y}>{y}</option>
                  ))}
                </select>
              </div>
              <div>
                <label>出生月</label>
                <select
                  value={state.month}
                  onChange={(e) => updateState('month', Number(e.target.value))}
                >
                  {months.map(m => (
                    <option key={m} value={m}>{pad(m)}</option>
                  ))}
                </select>
              </div>
              <div>
                <label>出生日</label>
                <select
                  value={state.day}
                  onChange={(e) => updateState('day', Number(e.target.value))}
                >
                  {days.slice(0, maxDays).map(d => (
                    <option key={d} value={d}>{pad(d)}</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label>出生時間模式</label>
              <div className="segmented">
                <button
                  className={state.timeMode === 'exact' ? 'active' : ''}
                  onClick={() => updateState('timeMode', 'exact')}
                >
                  精確時間
                </button>
                <button
                  className={state.timeMode === 'shichen' ? 'active' : ''}
                  onClick={() => updateState('timeMode', 'shichen')}
                >
                  只知時辰
                </button>
              </div>
            </div>

            {state.timeMode === 'exact' ? (
              <div className="inline-2">
                <div>
                  <label>小時</label>
                  <select
                    value={state.hour}
                    onChange={(e) => updateState('hour', Number(e.target.value))}
                  >
                    {hours.map(h => (
                      <option key={h} value={h}>{pad(h)}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label>分鐘</label>
                  <select
                    value={state.minute}
                    onChange={(e) => updateState('minute', Number(e.target.value))}
                  >
                    {minutes.map(m => (
                      <option key={m} value={m}>{pad(m)}</option>
                    ))}
                  </select>
                </div>
              </div>
            ) : (
              <div>
                <label>時辰</label>
                <select
                  value={state.shichen}
                  onChange={(e) => updateState('shichen', e.target.value)}
                >
                  {SHICHEN_LIST.map(s => (
                    <option key={s.key} value={s.key}>{s.label}</option>
                  ))}
                </select>
                <div className="notes" style="margin-top:10px;">
                  若只知道「申時、巳時」等時辰，系統會以該時辰的中位時間作排盤計算，用作穩定得到時柱與五行分布。
                </div>
              </div>
            )}

            <div>
              <label>出生地時區</label>
              <select
                value={state.timezone}
                onChange={(e) => updateState('timezone', e.target.value)}
              >
                {TIMEZONES.map(tz => (
                  <option key={tz} value={tz}>{tz}</option>
                ))}
              </select>
            </div>

            <div>
              <label>輸出模式</label>
              <select
                value={state.mode}
                onChange={(e) => updateState('mode', e.target.value)}
              >
                {MODES.map(m => (
                  <option key={m.value} value={m.value}>{m.label}</option>
                ))}
              </select>
            </div>

            <div className="mirror-box">
              <strong>對照顯示</strong>
              <div className="line">{mirrorPrimary}</div>
              <div className="line">{mirrorSecondary}</div>
            </div>

            <div className="btn-row">
              <button
                className="btn-primary"
                onClick={analyze}
                disabled={loading}
              >
                {loading ? '計算中...' : '計算結果'}
              </button>
            </div>
          </div>
        </aside>

        <main className="stack">
          {error && (
            <div className="card" style={{ borderColor: '#9C6B5A' }}>
              <h2 style={{ color: '#9C6B5A' }}>錯誤</h2>
              <p className="muted">{error}</p>
            </div>
          )}

          {result && (
            <>
              <section className="card">
                <div className="headline">
                  <div>
                    <h2>命盤結果</h2>
                    <p className="muted">{result.summary}</p>
                  </div>
                  <div className="pill-row">
                    <span className="pill">模式：{MODES.find(m => m.value === state.mode)?.label}</span>
                    <span className="pill">時間：{state.timeMode === 'exact' ? '精確時間' : '只知時辰'}</span>
                    <span className="pill">時區：{state.timezone}</span>
                  </div>
                </div>
                <div className="four-pillars">
                  {Object.entries(result.pillars).map(([key, value]) => (
                    <div key={key} className="pillar">
                      <div className="pillar-title">
                        {key === 'year' ? '年柱' : key === 'month' ? '月柱' : key === 'day' ? '日柱' : '時柱'}
                      </div>
                      <div className="pillar-value">{value}</div>
                    </div>
                  ))}
                </div>
                <div style={{ height: 16 }}></div>
                <div className="chips">
                  <span className="chip">日主：{result.day_master}</span>
                  <span className="chip">主補：{ELEMENT_MAP[result.analysis.primary_support]}</span>
                  <span className="chip">副補：{ELEMENT_MAP[result.analysis.secondary_support]}</span>
                  <span className="chip">
                    避免：{result.analysis.avoid.length ? result.analysis.avoid.map(v => ELEMENT_MAP[v]).join('、') : '無明顯避免'}
                  </span>
                </div>
              </section>

              <section className="card">
                <h2>八字文字解讀</h2>
                <div className="paragraphs">
                  {result.text_blocks.map((block, i) => (
                    <div key={i} className="paragraph-card">
                      <h4>{block.title}</h4>
                      <p className="muted">{block.text}</p>
                    </div>
                  ))}
                </div>
              </section>

              <section className="double-grid">
                <section className="card result-section">
                  <h2>五行分布</h2>
                  <div className="metrics">
                    {result.metrics.map((m, i) => (
                      <div key={i} className="metric">
                        <div className="key">{m.element}</div>
                        <div className="num">{m.count}</div>
                        <div className={`state ${m.className}`}>{m.label}</div>
                      </div>
                    ))}
                  </div>
                </section>

                <section className="card result-section">
                  <h2>衣著建議</h2>
                  <div className="outfit-grid">
                    {Object.values(result.outfit).map((section: any, i) => (
                      <div key={i} className="outfit-card">
                        <h4>{section.title}</h4>
                        <ul className="clean">
                          {section.items.map((item: string, j: number) => (
                            <li key={j}>{item}</li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </section>
              </section>
            </>
          )}
        </main>
      </section>
    </div>
  );
}