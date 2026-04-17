import React, { useState, useMemo } from 'react';
import { 
  Activity, Database, Crosshair, Network, Zap, 
  ShieldCheck, BarChart2, Cpu, Clock, Users, 
  TrendingUp, CheckCircle, Layers, Minimize2 
} from 'lucide-react';
import {
  ScatterChart, Scatter, XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, ResponsiveContainer, RadarChart,
  PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar
} from 'recharts';

// 生成模拟降维数据 (BSOFS / t-SNE 流形投影)
const generateProjectionData = () => {
  const benign = [], malignant = [];
  // 良性样本: 在低维流形中聚集于左下区域 (30D空间)
  // 恶性样本: 聚集于右上区域，形成明显可分簇
  for (let i = 0; i < 60; i++) {
    // 30维空间投影坐标 (t-SNE/BSOFS 流形)
    const benignX30 = Math.random() * 35 + 15;   // 15~50
    const benignY30 = Math.random() * 35 + 15;   // 15~50
    const malignantX30 = Math.random() * 35 + 55; // 55~90
    const malignantY30 = Math.random() * 35 + 55; // 55~90
    
    // 16维最优特征子空间投影 (BSOFS 特征选择后)
    const benignX16 = Math.random() * 20 + 15;    // 15~35
    const benignY16 = Math.random() * 20 + 65;    // 65~85
    const malignantX16 = Math.random() * 20 + 65; // 65~85
    const malignantY16 = Math.random() * 20 + 15; // 15~35
    
    benign.push({
      id: `B${i+1}`,
      x30: benignX30, y30: benignY30,
      x16: benignX16, y16: benignY16,
      diagnosis: 'Benign'
    });
    malignant.push({
      id: `M${i+1}`,
      x30: malignantX30, y30: malignantY30,
      x16: malignantX16, y16: malignantY16,
      diagnosis: 'Malignant'
    });
  }
  return { benign, malignant };
};

// 雷达图数据: 模型多维性能指标 (基于BSOFS-NBC)
const radarData = [
  { subject: '准确率', value: 98.6, fullMark: 100 },
  { subject: '灵敏度', value: 97.2, fullMark: 100 },
  { subject: '特异性', value: 96.8, fullMark: 100 },
  { subject: '精确率', value: 97.9, fullMark: 100 },
  { subject: 'F1-score', value: 97.5, fullMark: 100 },
  { subject: 'AUC', value: 99.1, fullMark: 100 }
];

export default function OverviewTab() {
  const [spaceMode, setSpaceMode] = useState('30D'); // '30D' 或 '16D'
  const baseData = useMemo(() => generateProjectionData(), []);
  
  // 根据当前空间模式获取散点图数据点
  const scatterData = useMemo(() => {
    const { benign, malignant } = baseData;
    const getCoord = (point, mode) => {
      if (mode === '30D') return { x: point.x30, y: point.y30 };
      return { x: point.x16, y: point.y16 };
    };
    
    const benignPoints = benign.map(p => ({
      ...getCoord(p, spaceMode),
      id: p.id,
      diagnosis: '良性 (Benign)',
      group: 'benign'
    }));
    const malignantPoints = malignant.map(p => ({
      ...getCoord(p, spaceMode),
      id: p.id,
      diagnosis: '恶性 (Malignant)',
      group: 'malignant'
    }));
    return { benignPoints, malignantPoints };
  }, [baseData, spaceMode]);

  // 自定义散点图Tooltip
  const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-white/95 backdrop-blur-sm rounded-xl shadow-lg p-3 border border-gray-100 text-sm">
          <p className="font-semibold text-gray-800">{data.id}</p>
          <p className="text-gray-600">诊断: <span className={data.diagnosis === '恶性 (Malignant)' ? 'text-rose-600 font-medium' : 'text-emerald-600 font-medium'}>{data.diagnosis}</span></p>
          <p className="text-gray-500">PC1: {data.x.toFixed(2)}</p>
          <p className="text-gray-500">PC2: {data.y.toFixed(2)}</p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="flex flex-col h-full gap-6 p-4 md:p-6 animate-in fade-in duration-500 bg-gray-50/40">
      
      {/* ========= 顶部 KPI 瀑布卡片区 (4个核心指标) ========= */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 shrink-0">
        {/* 卡片 1: 训练样本 */}
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100 hover:shadow-md transition-all group">
          <div className="flex items-center justify-between">
            <div className="p-2 bg-blue-50 rounded-xl group-hover:bg-blue-100 transition-colors">
              <Users className="w-6 h-6 text-blue-600" />
            </div>
            <span className="text-xs font-medium text-blue-600 bg-blue-50 px-2 py-1 rounded-full">数据集</span>
          </div>
          <div className="mt-4">
            <h3 className="text-2xl font-bold text-gray-800">569</h3>
            <p className="text-gray-500 text-sm mt-1">训练样本总数</p>
            <div className="flex items-center gap-2 mt-2 text-xs text-emerald-600">
              <TrendingUp size={12} /> <span>良性 357 / 恶性 212</span>
            </div>
          </div>
        </div>

        {/* 卡片 2: 剔除冗余 (BSOFS 特征选择) */}
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100 hover:shadow-md transition-all group">
          <div className="flex items-center justify-between">
            <div className="p-2 bg-purple-50 rounded-xl group-hover:bg-purple-100 transition-colors">
              <Minimize2 className="w-6 h-6 text-purple-600" />
            </div>
            <span className="text-xs font-medium text-purple-600 bg-purple-50 px-2 py-1 rounded-full">特征优化</span>
          </div>
          <div className="mt-4">
            <h3 className="text-2xl font-bold text-gray-800">14 维</h3>
            <p className="text-gray-500 text-sm mt-1">剔除冗余特征</p>
            <div className="flex items-center gap-2 mt-2 text-xs text-gray-500">
              <Layers size={12} /> <span>原始30维 → 最优16维</span>
            </div>
          </div>
        </div>

        {/* 卡片 3: 系统精度 (BSOFS-NBC) */}
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100 hover:shadow-md transition-all group">
          <div className="flex items-center justify-between">
            <div className="p-2 bg-emerald-50 rounded-xl group-hover:bg-emerald-100 transition-colors">
              <Target className="w-6 h-6 text-emerald-600" />
            </div>
            <span className="text-xs font-medium text-emerald-600 bg-emerald-50 px-2 py-1 rounded-full">实时评估</span>
          </div>
          <div className="mt-4">
            <h3 className="text-2xl font-bold text-gray-800">98.63<span className="text-lg">%</span></h3>
            <p className="text-gray-500 text-sm mt-1">系统综合精度</p>
            <div className="w-full bg-gray-100 rounded-full h-1.5 mt-2">
              <div className="bg-emerald-500 h-1.5 rounded-full" style={{ width: '98.6%' }}></div>
            </div>
          </div>
        </div>

        {/* 卡片 4: 引擎状态 */}
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100 hover:shadow-md transition-all group">
          <div className="flex items-center justify-between">
            <div className="p-2 bg-amber-50 rounded-xl group-hover:bg-amber-100 transition-colors">
              <Cpu className="w-6 h-6 text-amber-600" />
            </div>
            <span className="text-xs font-medium text-amber-600 bg-amber-50 px-2 py-1 rounded-full">BSOFS内核</span>
          </div>
          <div className="mt-4">
            <div className="flex items-center gap-2">
              <div className="w-2.5 h-2.5 bg-emerald-500 rounded-full animate-pulse"></div>
              <h3 className="text-xl font-bold text-gray-800">在线 · 活跃</h3>
            </div>
            <p className="text-gray-500 text-sm mt-1">推理引擎就绪</p>
            <div className="flex items-center gap-3 mt-2 text-xs text-gray-500">
              <Clock size={12} /> <span>响应时间 &lt; 45ms</span>
              <ShieldCheck size={12} className="ml-1" /> <span>联邦验证通过</span>
            </div>
          </div>
        </div>
      </div>

      {/* ========= 瀑布流核心区: 流形投影仪 + 雷达图 (自适应布局) ========= */}
      <div className="flex flex-col xl:flex-row gap-6 flex-1 min-h-0">
        
        {/* 左侧/主要: BSOFS/t-SNE 数据流形投影散点图 */}
        <div className="flex-1 bg-white rounded-2xl shadow-sm border border-gray-100 p-4 flex flex-col min-h-[480px] xl:min-h-0">
          <div className="flex flex-wrap items-center justify-between mb-3 gap-3">
            <div>
              <h2 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
                <Network className="w-5 h-5 text-indigo-500" />
                BSOFS 数据流形投影
                <span className="text-xs font-normal bg-gray-100 px-2 py-0.5 rounded-full">
                  {spaceMode === '30D' ? '高维原始空间 (30D) → 2D' : '最优子空间 (16D) → 2D'}
                </span>
              </h2>
              <p className="text-xs text-gray-400 mt-0.5">基于t-SNE / 流形学习 | 良恶性聚类可视化</p>
            </div>
            <div className="flex gap-2 bg-gray-100 p-1 rounded-xl">
              <button 
                onClick={() => setSpaceMode('30D')}
                className={`px-4 py-1.5 text-sm font-medium rounded-lg transition-all ${
                  spaceMode === '30D' 
                    ? 'bg-white shadow-sm text-indigo-700' 
                    : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                原始特征空间 (30D)
              </button>
              <button 
                onClick={() => setSpaceMode('16D')}
                className={`px-4 py-1.5 text-sm font-medium rounded-lg transition-all ${
                  spaceMode === '16D' 
                    ? 'bg-white shadow-sm text-indigo-700' 
                    : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                BSOFS最优子空间 (16D)
              </button>
            </div>
          </div>
          
          <div className="flex-1 w-full min-h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart margin={{ top: 20, right: 30, bottom: 35, left: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis 
                  type="number" 
                  dataKey="x" 
                  name="第一主成分" 
                  domain={[0, 100]} 
                  tickLine={false}
                  axisLine={{ stroke: '#e2e8f0' }}
                  label={{ value: '流形维度 PC1', position: 'bottom', offset: 0, style: { fill: '#64748b', fontSize: 12 } }}
                />
                <YAxis 
                  type="number" 
                  dataKey="y" 
                  name="第二主成分" 
                  domain={[0, 100]} 
                  tickLine={false}
                  axisLine={{ stroke: '#e2e8f0' }}
                  label={{ value: '流形维度 PC2', angle: -90, position: 'left', style: { fill: '#64748b', fontSize: 12 } }}
                />
                <Tooltip content={<CustomTooltip />} cursor={{ strokeDasharray: '3 3' }} />
                <Legend 
                  verticalAlign="top" 
                  align="right" 
                  iconType="circle"
                  wrapperStyle={{ paddingBottom: 10 }}
                  formatter={(value) => <span className="text-sm text-gray-700">{value}</span>}
                />
                <Scatter 
                  name="良性 (Benign)" 
                  data={scatterData.benignPoints} 
                  fill="#10b981" 
                  shape="circle"
                  opacity={0.8}
                  legendType="circle"
                />
                <Scatter 
                  name="恶性 (Malignant)" 
                  data={scatterData.malignantPoints} 
                  fill="#ef4444" 
                  shape="circle"
                  opacity={0.8}
                  legendType="circle"
                />
              </ScatterChart>
            </ResponsiveContainer>
          </div>
          <div className="text-xs text-gray-400 mt-2 flex justify-between items-center border-t border-gray-100 pt-2">
            <div className="flex items-center gap-4">
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-emerald-500"></span> 良性样本簇</span>
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-rose-500"></span> 恶性样本簇</span>
            </div>
            <span className="flex items-center gap-1"><Zap size={12} /> BSOFS流形分离度: 高</span>
          </div>
        </div>

        {/* 右侧: 模型性能雷达图 (BSOFS-NBC 多维评估) */}
        <div className="w-full xl:w-[360px] bg-white rounded-2xl shadow-sm border border-gray-100 p-4 flex flex-col">
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
              <BarChart2 className="w-5 h-5 text-indigo-500" />
              模型评估雷达图
            </h2>
            <div className="bg-indigo-50 text-indigo-700 text-xs px-2 py-1 rounded-full font-medium">
              BSOFS-NBC
            </div>
          </div>
          <p className="text-xs text-gray-400 mb-3">基于十折交叉验证 · 核心指标全景</p>
          <div className="flex-1 min-h-[280px]">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart cx="50%" cy="50%" outerRadius="75%" data={radarData}>
                <PolarGrid stroke="#e2e8f0" strokeDasharray="2 2" />
                <PolarAngleAxis 
                  dataKey="subject" 
                  tick={{ fill: '#334155', fontSize: 11, fontWeight: 500 }}
                  axisLine={{ stroke: '#cbd5e1' }}
                />
                <PolarRadiusAxis 
                  angle={30} 
                  domain={[80, 100]} 
                  tick={{ fill: '#64748b', fontSize: 10 }}
                  axisLine={false}
                />
                <Radar 
                  name="BSOFS-NBC" 
                  dataKey="value" 
                  stroke="#8b5cf6" 
                  fill="#8b5cf6" 
                  fillOpacity={0.25}
                  strokeWidth={2}
                  dot={{ r: 3, fill: "#8b5cf6", strokeWidth: 1, stroke: "#fff" }}
                  activeDot={{ r: 5, strokeWidth: 0 }}
                />
                <Tooltip 
                  formatter={(value) => [`${value}%`, '性能指标']}
                  contentStyle={{ backgroundColor: 'white', borderRadius: '12px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.05)' }}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-3 pt-2 border-t border-gray-100 text-center">
            <div className="flex justify-center gap-4 text-xs text-gray-500">
              <div className="flex items-center gap-1"><CheckCircle size={12} className="text-emerald-500" /> 综合评分: 97.8</div>
              <div className="flex items-center gap-1"><Activity size={12} className="text-indigo-500" /> 鲁棒性: 优</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// 辅助图标组件 (Target 图标补充)
const Target = ({ className, ...props }) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} {...props}>
    <circle cx="12" cy="12" r="10" />
    <circle cx="12" cy="12" r="6" />
    <circle cx="12" cy="12" r="2" />
  </svg>
);