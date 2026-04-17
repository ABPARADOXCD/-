import React, { useMemo } from 'react';
import { 
  Database, Fingerprint, PieChart as PieChartIcon, Activity, 
  BarChart3, GitBranch, Users, TrendingUp, Info, ShieldCheck,
  Sparkles, Target, Layers, Filter
} from 'lucide-react';
import {
  ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip,
  ResponsiveContainer, ZAxis, AreaChart, Area, PieChart, Pie, Cell, Legend
} from 'recharts';

// --- 模拟数据生成 (已提供，维持原样) ---
const generateSmoteSimulation = () => {
  const benign = [], originalMal = [], syntheticMal = [];
  for(let i=0; i<80; i++) benign.push({ x: Math.random()*40+10, y: Math.random()*40+10 });
  for(let i=0; i<15; i++) originalMal.push({ x: Math.random()*40+50, y: Math.random()*40+50 });
  for(let i=0; i<45; i++) syntheticMal.push({ x: Math.random()*40+50, y: Math.random()*40+50 });
  return { benign, originalMal, syntheticMal };
};

const distributionDataRaw = [
  { value: '0.00', 良性密度: 10, 恶性密度: 0 },
  { value: '0.04', 良性密度: 85, 恶性密度: 2 },
  { value: '0.08', 良性密度: 40, 恶性密度: 15 },
  { value: '0.12', 良性密度: 10, 恶性密度: 65 },
  { value: '0.16', 良性密度: 2,  恶性密度: 95 },
  { value: '0.20', 良性密度: 0,  恶性密度: 70 },
  { value: '0.24', 良性密度: 0,  恶性密度: 30 },
];

// 转换KDE数据为数值x轴
const distributionData = distributionDataRaw.map(item => ({
  x: parseFloat(item.value),
  良性密度: item.良性密度,
  恶性密度: item.恶性密度,
}));

const ageData = [
  { name: '青年组', value: 11.3 },
  { name: '中年组', value: 41.4 },
  { name: '老年组', value: 22.6 },
];
const COLORS = ['#60a5fa', '#34d399', '#f472b6'];

export default function DataAssetTab() {
  const smoteData = useMemo(() => generateSmoteSimulation(), []);

  // 自定义散点图提示框
  const CustomScatterTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-white/95 backdrop-blur-sm rounded-lg shadow-md p-2 text-xs border border-gray-200">
          <p className="font-medium text-gray-800">坐标: ({data.x.toFixed(1)}, {data.y.toFixed(1)})</p>
          <p className="text-gray-600">{data.seriesName}</p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="flex h-full gap-6 p-4 bg-gray-50/50 overflow-hidden">
      
      {/* ========= 左侧：深色渐变数据字典卡片 ========= */}
      <div className="w-[30%] h-full shrink-0">
        <div className="h-full bg-gradient-to-br from-slate-800 via-slate-900 to-gray-900 rounded-2xl shadow-xl p-6 flex flex-col text-white backdrop-blur-sm border border-white/10">
          {/* 头部图标与标题 */}
          <div className="flex items-center gap-3 mb-6">
            <div className="p-2 bg-white/10 rounded-xl backdrop-blur-sm">
              <Database className="w-6 h-6 text-blue-300" />
            </div>
            <div>
              <h2 className="text-xl font-bold tracking-tight">WDBC 数据资产</h2>
              <p className="text-xs text-blue-200/70">威斯康星乳腺癌诊断基座队列</p>
            </div>
          </div>

          {/* 关键指标网格 */}
          <div className="grid grid-cols-2 gap-4 mb-6">
            <div className="bg-white/5 rounded-xl p-3 border border-white/10">
              <p className="text-xs text-gray-300 flex items-center gap-1"><Users size={12} /> 样本总量</p>
              <p className="text-2xl font-bold">569</p>
              <p className="text-[10px] text-green-300">良性 357 | 恶性 212</p>
            </div>
            <div className="bg-white/5 rounded-xl p-3 border border-white/10">
              <p className="text-xs text-gray-300 flex items-center gap-1"><Layers size={12} /> 特征维度</p>
              <p className="text-2xl font-bold">30</p>
              <p className="text-[10px] text-blue-300">实数型 / 高基数</p>
            </div>
            <div className="bg-white/5 rounded-xl p-3 border border-white/10">
              <p className="text-xs text-gray-300 flex items-center gap-1"><Filter size={12} /> 标准化</p>
              <p className="text-xl font-bold">Z-Score</p>
              <p className="text-[10px] text-purple-300">零均值单位方差</p>
            </div>
            <div className="bg-white/5 rounded-xl p-3 border border-white/10">
              <p className="text-xs text-gray-300 flex items-center gap-1"><GitBranch size={12} /> 不平衡率</p>
              <p className="text-xl font-bold">1 : 1.68</p>
              <p className="text-[10px] text-amber-300">SMOTE 增强处理</p>
            </div>
          </div>

          {/* 详细描述分割线 */}
          <div className="h-px bg-white/20 my-2" />

          {/* 数据字典详细条目 */}
          <div className="flex-1 space-y-4 mt-2">
            <div className="flex items-start gap-3">
              <Fingerprint className="w-4 h-4 text-indigo-300 mt-0.5" />
              <div>
                <p className="text-sm font-medium">特征构成</p>
                <p className="text-xs text-gray-300">10个细胞核实值特征（半径、纹理、周长等）的均值、标准差和最差值</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Activity className="w-4 h-4 text-emerald-300 mt-0.5" />
              <div>
                <p className="text-sm font-medium">诊断标签</p>
                <p className="text-xs text-gray-300">良性 (B) / 恶性 (M) | 病理学金标准</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <ShieldCheck className="w-4 h-4 text-amber-300 mt-0.5" />
              <div>
                <p className="text-sm font-medium">数据质量</p>
                <p className="text-xs text-gray-300">无缺失值 · 已做离群点检测 · 可重复性验证</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Sparkles className="w-4 h-4 text-rose-300 mt-0.5" />
              <div>
                <p className="text-sm font-medium">预处理流程</p>
                <p className="text-xs text-gray-300">Z-Score归一化 → SMOTE过采样 → 特征选择 (BSOFS)</p>
              </div>
            </div>
          </div>

          {/* 底部水印装饰 */}
          <div className="mt-6 pt-4 text-[10px] text-white/30 text-center border-t border-white/10">
            威斯康星大学临床数据集 · 版本 v2.1
          </div>
        </div>
      </div>

      {/* ========= 右侧：可滚动图表区 ========= */}
      <div className="w-[70%] h-full overflow-y-auto pr-2 pb-8 flex flex-col gap-8 scrollbar-thin scrollbar-thumb-gray-300">
        
        {/* 图表 1: SMOTE 原理重现散点图 */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 transition-all hover:shadow-md">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
                <GitBranch className="w-5 h-5 text-indigo-500" />
                SMOTE 过采样原理重现
              </h3>
              <p className="text-xs text-gray-400">合成少数类过采样技术 | 人工生成恶性样本点</p>
            </div>
            <div className="bg-indigo-50 px-3 py-1 rounded-full text-xs text-indigo-700 font-medium">类平衡增强</div>
          </div>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart margin={{ top: 20, right: 20, bottom: 20, left: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis 
                  type="number" 
                  dataKey="x" 
                  name="特征 PC1" 
                  domain={[0, 100]} 
                  tickLine={false}
                  axisLine={{ stroke: '#cbd5e1' }}
                  label={{ value: '第一主成分', position: 'bottom', offset: 0, style: { fill: '#64748b', fontSize: 12 } }}
                />
                <YAxis 
                  type="number" 
                  dataKey="y" 
                  name="特征 PC2" 
                  domain={[0, 100]} 
                  tickLine={false}
                  axisLine={{ stroke: '#cbd5e1' }}
                  label={{ value: '第二主成分', angle: -90, position: 'left', style: { fill: '#64748b', fontSize: 12 } }}
                />
                <RechartsTooltip content={<CustomScatterTooltip />} cursor={{ strokeDasharray: '3 3' }} />
                <Legend verticalAlign="top" align="right" iconType="circle" wrapperStyle={{ paddingBottom: 10 }} />
                <Scatter 
                  name="良性样本 (Benign)" 
                  data={smoteData.benign} 
                  fill="#10b981" 
                  shape="circle"
                  opacity={0.7}
                  legendType="circle"
                />
                <Scatter 
                  name="原始恶性样本 (Malignant Original)" 
                  data={smoteData.originalMal} 
                  fill="#ef4444" 
                  shape="circle"
                  opacity={0.9}
                  legendType="circle"
                />
                <Scatter 
                  name="SMOTE合成恶性样本 (Synthetic)" 
                  data={smoteData.syntheticMal} 
                  fill="#f59e0b" 
                  shape="diamond"
                  opacity={0.8}
                  legendType="diamond"
                />
              </ScatterChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 图表 2: 核心指标 KDE 分布 (面积图) */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 transition-all hover:shadow-md">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
                <Activity className="w-5 h-5 text-emerald-500" />
                核密度估计 (KDE) — 特征分布重叠
              </h3>
              <p className="text-xs text-gray-400">基于细胞核面积均值的密度曲线 | 良恶性区分度可视化</p>
            </div>
            <div className="flex gap-2 text-xs">
              <span className="flex items-center gap-1"><span className="w-3 h-3 bg-emerald-400 rounded-sm"></span> 良性</span>
              <span className="flex items-center gap-1"><span className="w-3 h-3 bg-rose-400 rounded-sm"></span> 恶性</span>
            </div>
          </div>
          <div className="h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={distributionData} margin={{ top: 10, right: 30, left: 0, bottom: 25 }}>
                <defs>
                  <linearGradient id="colorBenign" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.4}/>
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0.05}/>
                  </linearGradient>
                  <linearGradient id="colorMalignant" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#ef4444" stopOpacity={0.4}/>
                    <stop offset="95%" stopColor="#ef4444" stopOpacity={0.05}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis 
                  dataKey="x" 
                  type="number" 
                  domain={[0, 0.28]} 
                  tickFormatter={(value) => value.toFixed(2)}
                  label={{ value: '标准化特征值 (均值半径)', position: 'bottom', offset: 0, style: { fill: '#64748b', fontSize: 12 } }}
                  tickLine={false}
                />
                <YAxis 
                  label={{ value: '密度估计', angle: -90, position: 'left', style: { fill: '#64748b', fontSize: 12 } }}
                  tickLine={false}
                />
                <RechartsTooltip 
                  formatter={(value, name) => [`${value}%`, name === '良性密度' ? '良性密度' : '恶性密度']}
                  labelFormatter={(label) => `特征值: ${label}`}
                  contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.05)' }}
                />
                <Area type="monotone" dataKey="良性密度" stroke="#10b981" strokeWidth={2} fillOpacity={1} fill="url(#colorBenign)" name="良性密度" />
                <Area type="monotone" dataKey="恶性密度" stroke="#ef4444" strokeWidth={2} fillOpacity={1} fill="url(#colorMalignant)" name="恶性密度" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-3 text-xs text-gray-500 bg-gray-50 p-2 rounded-lg">
            💡 重叠区域面积小 → 特征区分能力强 | 右侧恶性密度峰值显著偏移
          </div>
        </div>

        {/* 图表 3: 年龄分层画像 (饼图) */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 transition-all hover:shadow-md">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
                <PieChartIcon className="w-5 h-5 text-rose-500" />
                年龄分层画像
              </h3>
              <p className="text-xs text-gray-400">威斯康星临床队列年龄分布 | 乳腺癌高危人群占比</p>
            </div>
            <div className="bg-rose-50 px-3 py-1 rounded-full text-xs text-rose-600 font-medium">流行病学分析</div>
          </div>
          <div className="flex flex-col md:flex-row items-center justify-center gap-4">
            <div className="h-[260px] w-full md:w-2/3">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={ageData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={90}
                    paddingAngle={3}
                    dataKey="value"
                    label={({ name, value }) => `${name} ${(value * 1).toFixed(0)}%`}
                    labelLine={{ stroke: '#9ca3af', strokeWidth: 1 }}
                  >
                    {ageData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} stroke="white" strokeWidth={2} />
                    ))}
                  </Pie>
                  <RechartsTooltip formatter={(value) => [`${value} %`, '占比']} />
                  <Legend verticalAlign="bottom" align="center" iconType="circle" />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="flex flex-col gap-2 text-sm text-gray-700 bg-gray-50 p-4 rounded-xl w-full md:w-1/3">
              <div className="flex items-center justify-between border-b border-gray-200 pb-1">
                <span className="flex items-center gap-2"><span className="w-3 h-3 rounded-full bg-blue-400"></span>(＜40岁)</span>
                <span className="font-semibold">15例 (11.3%)</span>
              </div>
              <div className="flex items-center justify-between border-b border-gray-200 pb-1">
                <span className="flex items-center gap-2"><span className="w-3 h-3 rounded-full bg-emerald-400"></span>(40-60岁)</span>
                <span className="font-semibold">55例 (41.4%)</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2"><span className="w-3 h-3 rounded-full bg-pink-400"></span> (60岁以上)</span>
                <span className="font-semibold">30例 (22.6%)</span>
              </div>
              <div className="mt-3 pt-2 text-xs text-gray-500 border-t border-gray-200">
                ⚕️ 高危人群：40岁以上占比超过64%
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}