import React, { useState, useEffect } from "react";
import { 
  Brain, Activity, ArrowUpCircle, ArrowDownCircle, Fingerprint, 
  AlertTriangle, Zap, SlidersHorizontal, TrendingUp, TrendingDown,
  Droplets, Waves, Target, Info, Minus, Plus
} from "lucide-react";
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, 
  ResponsiveContainer, Cell, ReferenceLine, LabelList 
} from "recharts";

// 特征名称映射（用于显示）
const featureNameMap = {
  'radius_mean': '半径均值',
  'texture_mean': '纹理均值',
  'perimeter_mean': '周长均值',
  'area_mean': '面积均值',
  'smoothness_mean': '平滑度均值',
  'compactness_mean': '紧密度均值',
  'concavity_mean': '凹度均值',
  'concave points_mean': '凹点均值',
};

export default function ShapTab({ globalPatientContext }) {
  // --- 状态管理（完全保留用户逻辑）---
  const [localShap, setLocalShap] = useState([]);
  const [simValues, setSimValues] = useState({});
  const [simProb, setSimProb] = useState(50);

  // 1. 监听全局上下文，初始化真实 SHAP 数据
  useEffect(() => {
    if (globalPatientContext?.shap_data?.shap_values) {
      const sorted = [...globalPatientContext.shap_data.shap_values].sort(
        (a, b) => Math.abs(b.impact) - Math.abs(a.impact)
      );
      setLocalShap(
        sorted.map(item => ({ 
          name: featureNameMap[item.feature] || item.feature, 
          value: parseFloat(item.impact.toFixed(3)),
          rawFeature: item.feature
        }))
      );

      // 提取 Top 3 生成推演滑块初始值
      const top3 = sorted.slice(0, 3);
      const initVals = {};
      top3.forEach(f => { initVals[f.feature] = 50; }); 
      setSimValues(initVals);
    } else {
      setLocalShap([]);
      setSimValues({});
    }
  }, [globalPatientContext]);

  // 2. 反事实推演模拟器：监听滑块变化，重新计算恶性概率水位
// 2. 反事实推演模拟器：结合 SHAP 真实权重进行计算
  useEffect(() => {
  const features = Object.keys(simValues);
  if (features.length > 0) {
    let totalWeight = 0;
    let weightedSum = 0;
    
    features.forEach(feat => {
      // 从 localShap 数组中找到对应特征的 SHAP 贡献值作为权重
      const shapNode = localShap.find(x => x.rawFeature === feat);
      const weight = shapNode ? Math.abs(shapNode.value) : 1; 
      
      totalWeight += weight;
      weightedSum += (simValues[feat] * weight);
    });
    
    const calculatedProb = totalWeight > 0 ? (weightedSum / totalWeight) : 50;
    setSimProb(calculatedProb); 
  } else {
    setSimProb(50);
  }
}, [simValues, localShap]);

  // 滑块变化处理
  const handleSliderChange = (feature, value) => {
    setSimValues(prev => ({ ...prev, [feature]: parseFloat(value) }));
  };

  // 自定义SHAP工具提示
  const CustomShapTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-white/95 backdrop-blur-sm rounded-xl shadow-lg p-2 text-xs border border-gray-200">
          <p className="font-medium text-gray-800">{data.name}</p>
          <p className={`font-mono ${data.value > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
            SHAP值: {data.value > 0 ? '+' : ''}{data.value}
          </p>
          <p className="text-gray-500">{data.value > 0 ? '正向贡献（恶性风险↑）' : '负向贡献（恶性风险↓）'}</p>
        </div>
      );
    }
    return null;
  };

  // 获取Top 3特征的原始键名列表
  const topFeatures = Object.keys(simValues);

  // 波浪水位球组件（纯CSS动画）
  const WaterLevelBall = ({ probability }) => {
    const waterHeight = probability; // 0-100
    return (
      <div className="relative w-56 h-56 rounded-full shadow-2xl overflow-hidden cursor-pointer transition-all duration-300 hover:scale-105">
        {/* 背景圆环 */}
        <div className="absolute inset-0 rounded-full border-4 border-white/30 shadow-inner"></div>
        {/* 水位容器（从底部上升） */}
        <div 
          className="absolute bottom-0 left-0 w-full transition-all duration-500 ease-out"
          style={{ height: `${waterHeight}%` }}
        >
          {/* 波浪层1 */}
          <div className="absolute inset-0 bg-gradient-to-t from-sky-500 to-cyan-400 opacity-80 wave-animation"></div>
          {/* 波浪层2（错位动画） */}
          <div className="absolute inset-0 bg-gradient-to-t from-blue-500 to-sky-400 opacity-60 wave-animation-reverse"></div>
          {/* 高光层 */}
          <div className="absolute top-0 left-0 w-full h-8 bg-white/30 rounded-t-full blur-sm"></div>
        </div>
        {/* 中心数值显示 */}
        <div className="absolute inset-0 flex flex-col items-center justify-center z-10">
          <span className="text-4xl font-bold text-white drop-shadow-lg">{Math.round(probability)}%</span>
          <span className="text-xs text-white/80 mt-1">恶性概率</span>
        </div>
        {/* 光泽效果 */}
        <div className="absolute top-2 left-2 w-16 h-16 bg-white/30 rounded-full blur-xl"></div>
      </div>
    );
  };

  return (
    <div className="flex flex-col h-full gap-8 p-4 bg-gray-50/50 overflow-y-auto">
      
      {/* 头部标题区 */}
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-indigo-50 rounded-xl">
            <Brain className="w-6 h-6 text-indigo-600" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-gray-800">SHAP 循证分析与动态干预推演</h2>
            <p className="text-sm text-gray-500">局部决策溯源 · 反事实 What-If 沙盘</p>
          </div>
        </div>
      </div>

      {/* 模块一：SHAP 瀑布图（水平条形图） */}
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 transition-all">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-indigo-500" />
            <h3 className="text-lg font-semibold text-gray-800">局部决策溯源 · SHAP边际贡献</h3>
            <span className="text-xs bg-gray-100 px-2 py-0.5 rounded-full">红正绿负</span>
          </div>
          {localShap.length > 0 && (
            <div className="text-xs text-gray-400">影响程度绝对值排序</div>
          )}
        </div>
        <div className="h-[360px] w-full">
          {localShap.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                layout="vertical"
                data={localShap}
                margin={{ top: 20, right: 30, left: 80, bottom: 20 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" horizontal={false} />
                <XAxis 
                  type="number" 
                  domain={['auto', 'auto']} 
                  tickLine={false}
                  axisLine={{ stroke: '#e2e8f0' }}
                  label={{ value: 'SHAP 值（贡献度）', position: 'bottom', offset: 0, style: { fill: '#64748b', fontSize: 12 } }}
                />
                <YAxis 
                  type="category" 
                  dataKey="name" 
                  tickLine={false}
                  axisLine={false}
                  width={100}
                  tick={{ fill: '#334155', fontSize: 12, fontWeight: 500 }}
                />
                <RechartsTooltip content={<CustomShapTooltip />} cursor={{ fill: '#f8fafc' }} />
                <ReferenceLine x={0} stroke="#94a3b8" strokeDasharray="3 3" />
                <Bar dataKey="value" fill="#8884d8" barSize={28} radius={[0, 4, 4, 0]}>
                  {localShap.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.value > 0 ? '#ef4444' : '#10b981'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex flex-col items-center justify-center h-full text-gray-400 bg-gray-50 rounded-xl">
              <AlertTriangle className="w-12 h-12 mb-2 opacity-50" />
              <p className="text-sm">暂无SHAP数据</p>
              <p className="text-xs">请先在「临床诊断模块」提交诊断以生成可解释性分析</p>
            </div>
          )}
        </div>
        {localShap.length > 0 && (
          <div className="mt-3 text-xs text-gray-400 flex justify-between border-t border-gray-100 pt-3">
            <span>🔴 正向贡献（增加恶性风险）</span>
            <span>🟢 负向贡献（降低恶性风险）</span>
            <span>📊 绝对值越大影响越显著</span>
          </div>
        )}
      </div>

      {/* 模块二：What-If 推演沙盘 */}
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
        <div className="flex items-center gap-2 mb-6">
          <SlidersHorizontal className="w-5 h-5 text-purple-500" />
          <h3 className="text-lg font-semibold text-gray-800">What-If 反事实推演 · 动态干预沙盘</h3>
          <span className="text-xs bg-purple-50 text-purple-600 px-2 py-0.5 rounded-full ml-auto">Top 3 高危特征</span>
        </div>
        
        <div className="flex flex-col lg:flex-row gap-8">
          {/* 左侧滑块区 */}
          <div className="flex-1 space-y-6">
            {topFeatures.length > 0 ? (
              topFeatures.map((feat) => {
                const displayName = featureNameMap[feat] || feat;
                return (
                  <div key={feat} className="bg-gray-50 rounded-xl p-4">
                    <div className="flex justify-between items-center mb-2">
                      <label className="text-sm font-medium text-gray-700 flex items-center gap-1">
                        <Fingerprint size={14} className="text-purple-500" />
                        {displayName}
                      </label>
                      <span className="text-sm font-mono font-bold text-purple-600 bg-white px-2 py-0.5 rounded-lg shadow-sm">
                        {simValues[feat]}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="100"
                      step="1"
                      value={simValues[feat]}
                      onChange={(e) => handleSliderChange(feat, e.target.value)}
                      className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-purple-500"
                    />
                    <div className="flex justify-between text-xs text-gray-400 mt-1">
                      <span>低风险◀</span>
                      <span>▶高风险</span>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="flex flex-col items-center justify-center h-48 text-gray-400 bg-gray-50 rounded-xl">
                <Info size={32} className="mb-2 opacity-50" />
                <p className="text-sm">暂无推演特征</p>
                <p className="text-xs">请先完成临床诊断以生成SHAP数据</p>
              </div>
            )}
            {topFeatures.length > 0 && (
              <div className="text-xs text-gray-400 bg-indigo-50 p-3 rounded-lg flex items-start gap-2">
                <Zap size={14} className="text-indigo-500 shrink-0 mt-0.5" />
                <span>调整滑块可实时观察右侧恶性概率变化，模拟干预特定临床指标对诊断结果的影响。</span>
              </div>
            )}
          </div>

          {/* 右侧波浪水位球区 */}
          <div className="flex-1 flex flex-col items-center justify-center">
            <WaterLevelBall probability={simProb} />
            <div className="mt-6 text-center">
              <p className="text-sm text-gray-500 flex items-center justify-center gap-1">
                <Droplets size={14} className="text-cyan-500" />
                当前模拟恶性概率
              </p>
              <p className="text-xs text-gray-400 mt-1">
                {simProb < 30 ? '低风险区间' : simProb > 70 ? '高风险预警' : '中风险关注'}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* 全局样式（波浪动画） */}
      <style jsx>{`
        .wave-animation {
          animation: wave 3s ease-in-out infinite alternate;
          transform-origin: center bottom;
        }
        .wave-animation-reverse {
          animation: wave-reverse 3.5s ease-in-out infinite alternate;
          transform-origin: center bottom;
        }
        @keyframes wave {
          0% { transform: translateY(0px) scaleX(1); }
          100% { transform: translateY(-8px) scaleX(1.02); }
        }
        @keyframes wave-reverse {
          0% { transform: translateY(-4px) scaleX(1.02); }
          100% { transform: translateY(4px) scaleX(0.98); }
        }
      `}</style>
    </div>
  );
}