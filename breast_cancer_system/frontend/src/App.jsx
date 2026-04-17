import React, { useState } from 'react';
import { 
  Activity, Stethoscope, BarChart2, MessageSquareText, 
  Database, ShieldCheck, ChevronRight, User, FileText
} from 'lucide-react';
import DiagnosisTab from './components/DiagnosisTab';
import OverviewTab from './components/OverviewTab';
import DataAssetTab from './components/DataAssetTab';
import ShapTab from './components/ShapTab';
import AITab from './components/AITab';

export default function App() {
  const [activeTab, setActiveTab] = useState('overview');
  const [globalPatientContext, setGlobalPatientContext] = useState(null);

  const navItems = [
    { id: 'overview', label: '系统总览', icon: Activity },
    { id: 'data_asset', label: '数据资产', icon: Database },
    { id: 'diagnosis', label: '临床诊断', icon: Stethoscope },
    { id: 'shap', label: '可解释性', icon: BarChart2 },
    { id: 'ai', label: 'AI 解读', icon: MessageSquareText },
  ];

  const handleExportEMR = () => {
    if (!globalPatientContext || !globalPatientContext.patient) {
      alert("无可导出的患者数据，请先完成诊断！");
      return;
    }

    const { patient, prediction, confidence, shap_data } = globalPatientContext;
    const isMal = prediction !== 1;
    const confStr = (confidence * 100).toFixed(1);
    
    // 提取高危特征
    let riskStr = "未见明显高危特征";
    if (shap_data && shap_data.shap_values) {
      const topRisks = shap_data.shap_values
        .filter(d => d.impact > 0)
        .sort((a, b) => b.impact - a.impact)
        .slice(0, 3);
      if (topRisks.length > 0) {
        riskStr = topRisks.map((r, i) => `   ${i + 1}. ${r.feature} (致病贡献度: +${r.impact.toFixed(3)})`).join("\n");
      }
    }

    // 构建极其专业的医疗报告文本模板
    const reportText = `
==================================================
【BSOFS-NBC 智能病理分析系统 - 电子病历 (EMR)】
==================================================
生成时间：${new Date().toLocaleString()}
报告编号：EMR-${Date.now().toString().slice(-8)}
--------------------------------------------------
【患者基本信息】
患者姓名：${patient.name}
患者编号：${patient.id}
患者年龄：${patient.age} 岁
临床病史：${patient.record}
--------------------------------------------------
【AI 算法集成诊断结论】
预测倾向：${isMal ? "高危恶性 (Malignant)" : "倾向良性 (Benign)"}
系统置信度：${confStr}%
--------------------------------------------------
【SHAP 个性化病理溯源 (Top 高危特征)】
${riskStr}
--------------------------------------------------
【系统临床建议】
${isMal ? "系统检测到高度恶性增生特征，强烈建议尽快安排粗针穿刺活检 (CNB) 以明确病理分型，并结合免疫组化结果制定后续方案。" : "结节形态趋于稳定，未见明显恶性特征。建议保持常规随访，3-6个月后复查影像学。"}

==================================================
* 免责声明：本报告由 DeepSeek-Med 人工智能辅助生成，仅供临床医生决策参考，不作为最终诊断依据。*
    `.trim();

    // 利用 Blob 对象在浏览器端生成文件并触发下载
    const blob = new Blob([reportText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `病理分析报告_${patient.name}_${patient.id}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const renderContent = () => {
    switch (activeTab) {
      case 'overview': return <OverviewTab />;
      case 'data_asset': return <DataAssetTab />;
      case 'diagnosis': return <DiagnosisTab setGlobalPatientContext={setGlobalPatientContext} />;
      case 'shap': return <ShapTab globalPatientContext={globalPatientContext} />;
      case 'ai': return <AITab globalPatientContext={globalPatientContext} />;
      default: return null;
    }
  };

  return (
    <div className="flex h-screen bg-[#F2F2F7] font-sans text-gray-900 overflow-hidden">
      
      {/* ================= 左侧侧边栏 (SideBar) ================= */}
      <div className="w-[280px] bg-white border-r border-gray-100 flex flex-col p-6 shrink-0 relative z-50">
        
        <div className="flex items-center gap-3 mb-10 px-2">
          <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center shadow-lg shadow-blue-100">
            <ShieldCheck className="text-white w-6 h-6" />
          </div>
          <div>
            <h1 className="text-[18px] font-black tracking-tighter text-gray-800 leading-none">BSOFS-NBC</h1>
            <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest mt-1">Medical Intelligence</p>
          </div>
        </div>

        <ul className="space-y-2 flex-1">
          {navItems.map((item) => (
            <li key={item.id}>
              <button
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center justify-between px-4 py-3.5 rounded-2xl transition-all duration-300 group ${
                  activeTab === item.id 
                  ? 'bg-blue-600 text-white shadow-xl shadow-blue-100 translate-x-1' 
                  : 'text-gray-400 hover:bg-gray-50 hover:text-gray-600'
                }`}
              >
                <div className="flex items-center gap-3">
                  <item.icon size={20} className={activeTab === item.id ? 'text-white' : 'group-hover:text-blue-500'} />
                  <span className="text-[14px] font-bold">{item.label}</span>
                </div>
                {activeTab === item.id && <ChevronRight size={14} className="opacity-50" />}
              </button>
            </li>
          ))}
        </ul>

        {/* ================= 全局真实患者看板 & 导出操作区 ================= */}
        <div className="mt-auto pt-6 border-t border-gray-100">
          {globalPatientContext?.patient ? (
            <div className="bg-blue-50/50 rounded-[2rem] p-5 border border-blue-100/50 animate-in fade-in slide-in-from-bottom-4">
              <div className="flex items-center mb-4">
                <div className="w-10 h-10 bg-blue-600 text-white rounded-[1rem] flex items-center justify-center font-black text-[16px] mr-3 shadow-md">
                  {globalPatientContext.patient.name.charAt(0)}
                </div>
                <div>
                  <p className="text-[13px] font-bold text-gray-800 tracking-tight">{globalPatientContext.patient.name}</p>
                  <p className="text-[11px] text-gray-500 font-medium mt-0.5">ID: {globalPatientContext.patient.id}</p>
                </div>
              </div>
              
              <div className="bg-white p-3 rounded-2xl border border-blue-50 mb-4 shadow-sm">
                <div className="flex justify-between items-center">
                  <span className="text-[11px] font-bold text-gray-400">当前诊断结论</span>
                  {globalPatientContext.prediction !== undefined ? (
                    <span className={`text-[12px] font-black ${globalPatientContext.prediction !== 1 ? 'text-red-500' : 'text-green-500'}`}>
                      {globalPatientContext.prediction !== 1 ? '高危恶性' : '倾向良性'}
                    </span>
                  ) : (
                    <span className="text-[12px] font-bold text-amber-500 animate-pulse">系统评估中...</span>
                  )}
                </div>
              </div>

              {/* 🌟 绑定了真实事件的导出按钮 */}
              <button 
                onClick={handleExportEMR}
                className="w-full py-3 bg-white text-blue-600 flex items-center justify-center text-[12px] font-bold rounded-xl border border-blue-100 hover:bg-blue-600 hover:text-white transition-all shadow-sm active:scale-95"
              >
                <FileText className="w-3.5 h-3.5 mr-1.5" /> 导出 EMR 病理报告
              </button>
            </div>
          ) : (
            <div className="bg-gray-50 rounded-[2rem] p-6 border border-gray-100 flex flex-col items-center justify-center text-center opacity-80">
              <User className="w-8 h-8 text-gray-300 mb-3" />
              <p className="text-[12px] font-bold text-gray-500">未载入活动病例</p>
              <p className="text-[10px] text-gray-400 mt-1 font-medium">系统当前处于空闲状态</p>
            </div>
          )}
        </div>

      </div>

      <main className="flex-1 h-screen overflow-hidden relative">
        <div className="absolute top-[-10%] right-[-10%] w-[40%] h-[40%] bg-blue-500/5 rounded-full blur-[120px] pointer-events-none"></div>
        <div className="absolute bottom-[-10%] left-[-10%] w-[30%] h-[30%] bg-indigo-500/5 rounded-full blur-[100px] pointer-events-none"></div>
        <div className="h-full relative z-10 p-6">
          {renderContent()}
        </div>
      </main>
    </div>
  );
}