import React, { useState, useEffect } from 'react';
import { 
  Stethoscope, Sparkles, CheckCircle2, AlertCircle, Loader2, 
  Users, FileDigit, Info, Plus, ChevronRight, Activity, 
  TrendingUp, TrendingDown, Zap, ClipboardList, Send, 
  FileText, Brain, ShieldCheck, Heart, ChevronLeft, X,
  BookOpen, FlaskConical
} from 'lucide-react';

// --- 患者队列初始数据 ---
const INITIAL_QUEUE = [
  { id: 'PT-20260412-01', name: '李雪梅', age: 45, type: '初诊', record: '乳腺结节伴钙化待查' },
  { id: 'PT-20260412-02', name: '张芳', age: 38, type: '复查', record: '右侧乳腺术后3个月' },
];

// 经典案例库（用于一键导入）
const CLASSIC_CASES = {
  benign: {
    name: '典型良性案例',
    features: {
      radius_mean: 12.3,
      texture_mean: 17.2,
      perimeter_mean: 78.9,
      area_mean: 456.7,
      smoothness_mean: 0.098,
      compactness_mean: 0.065,
      concavity_mean: 0.032,
      'concave points_mean': 0.025,
    },
  },
  malignant: {
    name: '典型恶性案例',
    features: {
      radius_mean: 20.5,
      texture_mean: 28.3,
      perimeter_mean: 132.4,
      area_mean: 1050.6,
      smoothness_mean: 0.145,
      compactness_mean: 0.220,
      concavity_mean: 0.280,
      'concave points_mean': 0.190,
    },
  },
};

// 兼容前后端不同命名规范的双向映射字典
const featureLabels = {
  radius_mean: '半径均值', 'mean radius': '半径均值',
  texture_mean: '纹理均值', 'mean texture': '纹理均值',
  perimeter_mean: '周长均值', 'mean perimeter': '周长均值',
  area_mean: '面积均值', 'mean area': '面积均值',
  smoothness_mean: '平滑度均值', 'mean smoothness': '平滑度均值',
  compactness_mean: '紧密度均值', 'mean compactness': '紧密度均值',
  concavity_mean: '凹度均值', 'mean concavity': '凹度均值',
  'concave points_mean': '凹点均值', 'mean concave points': '凹点均值'
};

const featureNameToBackendMap = {
  'radius_mean': 'mean radius',
  'texture_mean': 'mean texture',
  'perimeter_mean': 'mean perimeter',
  'area_mean': 'mean area',
  'smoothness_mean': 'mean smoothness',
  'compactness_mean': 'mean compactness',
  'concavity_mean': 'mean concavity',
  'concave points_mean': 'mean concave points'
};

// DeepSeek API 配置
const DEEPSEEK_API_KEY = 'sk-5e2eb67f215241a9ba5c26265c67a3f8';
const DEEPSEEK_API_URL = 'https://api.deepseek.com/v1/chat/completions';

// 调用 DeepSeek API 生成报告
const generateDeepSeekReport = async (patient, diagnosisResult) => {
  const isMalignant = diagnosisResult.prediction !== 1;
  const confidence = (diagnosisResult.confidence * 100).toFixed(1);
  const shapTop = diagnosisResult.shap_data?.shap_values?.slice(0, 3).map(s => s.feature).join(', ') || '无明显高危特征';

  const systemPrompt = `你是三甲医院乳腺外科资深AI临床助手，擅长根据影像组学特征生成结构化、有临床指导意义的报告。`;
  const userPrompt = `患者信息：${patient.name}，${patient.age}岁，${patient.record}。
诊断结果：倾向${isMalignant ? '恶性' : '良性'}，置信度${confidence}%。
主要影响特征（SHAP前3）：${shapTop}。
请生成一份简明扼要的临床评估报告，包括：
- 风险分级（低/中/高）
- 建议下一步检查（如活检、MRI、短期随访等）
- 对医生提问的友好提醒（不超过200字）`;

  try {
    const response = await fetch(DEEPSEEK_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${DEEPSEEK_API_KEY}`,
      },
      body: JSON.stringify({
        model: 'deepseek-chat',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        temperature: 0.3,
        max_tokens: 500,
      }),
    });
    if (!response.ok) throw new Error('API请求失败');
    const data = await response.json();
    return data.choices[0].message.content;
  } catch (error) {
    console.error('DeepSeek API 错误:', error);
    return `结合患者[${patient.name}]的多维指标，系统初步评估为${isMalignant ? '高危恶性' : '良性倾向'}。主要受影响的形态学特征已同步至 SHAP 溯源沙盘。建议${isMalignant ? '尽快安排穿刺活检' : '3-6个月定期复查'}。`;
  }
};

export default function DiagnosisTab({ setGlobalPatientContext }) {
  const [features] = useState([
    'radius_mean', 'texture_mean', 'perimeter_mean', 'area_mean', 
    'smoothness_mean', 'compactness_mean', 'concavity_mean', 'concave points_mean'
  ]);
  const [formData, setFormData] = useState({});
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState(null);
  const [result, setResult] = useState(null);
  const [aiReport, setAiReport] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [patientQueue, setPatientQueue] = useState(INITIAL_QUEUE);
  const [activePatient, setActivePatient] = useState(INITIAL_QUEUE[0]);
  const [showAddPatient, setShowAddPatient] = useState(false);
  const [newPatient, setNewPatient] = useState({ name: '', age: '', type: '初诊', record: '' });

  // 初始化表单空值
  useEffect(() => {
    const empty = {};
    features.forEach(f => empty[f] = "");
    setFormData(empty);
  }, [features]);

  // 切换患者
  const handleSwitchPatient = (p) => {
    setActivePatient(p);
    setGlobalPatientContext({ patient: p });
    setResult(null);
    setAiReport("");
    setApiError(null);
    const empty = {};
    features.forEach(f => empty[f] = "");
    setFormData(empty);
  };

  // 输入变化
  const handleInputChange = (feature, value) => {
    setFormData(prev => ({ ...prev, [feature]: value }));
  };

  // 导入经典案例
  const importClassicCase = (type) => {
    const caseData = CLASSIC_CASES[type];
    if (caseData) {
      setFormData({ ...caseData.features });
      setApiError(null);
    }
  };

  // 新增患者
  const addNewPatient = () => {
    if (!newPatient.name || !newPatient.age) return;
    const newId = `PT-${new Date().toISOString().slice(0,10).replace(/-/g,'')}-${String(patientQueue.length+1).padStart(2,'0')}`;
    const added = {
      id: newId,
      name: newPatient.name,
      age: parseInt(newPatient.age),
      type: newPatient.type,
      record: newPatient.record || '待补充',
    };
    setPatientQueue(prev => [...prev, added]);
    setShowAddPatient(false);
    setNewPatient({ name: '', age: '', type: '初诊', record: '' });
    handleSwitchPatient(added);
  };

  // 表单有效性（至少一个非空数字）
  const isFormValid = () => {
    return features.some(f => {
      const val = formData[f];
      return val !== "" && !isNaN(parseFloat(val)) && Math.abs(parseFloat(val)) > 0;
    });
  };

  // 核心诊断逻辑（真实对接 FastAPI）
  const handleDiagnose = async () => {
    setLoading(true);
    setResult(null);
    setAiReport("");
    setApiError(null);
    
    try {
      // 1. 将前端字段映射并转换为后端所需的模型格式
      const payloadFeatures = {};
      Object.keys(formData).forEach(k => {
        const backendKey = featureNameToBackendMap[k] || k;
        payloadFeatures[backendKey] = parseFloat(formData[k]) || 0.0;
      });

      // 2. 发起真实引擎推理请求
      const response = await fetch('http://127.0.0.1:8000/api/predict', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ features: payloadFeatures })
      });

      if (!response.ok) {
        throw new Error(`请求被拒绝 (HTTP 状态码: ${response.status})`);
      }

      const realResult = await response.json();

      // 3. 将推理结果保存并推送至全局总线
      setResult(realResult);
      setGlobalPatientContext({ ...realResult, patient: activePatient });
      
      // 4. 调用真实 DeepSeek API 生成报告
      setAiLoading(true);
      generateDeepSeekReport(activePatient, realResult).then(report => {
        setAiReport(report);
        setAiLoading(false);
      }).catch(() => {
        const isMalLocal = realResult.prediction !== 1;
        setAiReport(`结合患者[${activePatient.name}]的多维指标，系统初步评估为${isMalLocal ? '高危恶性' : '良性倾向'}。主要受影响的形态学特征已同步至 SHAP 溯源沙盘。`);
        setAiLoading(false);
      });

    } catch (err) {
      console.error("诊断引擎调用失败:", err);
      setApiError(`无法连接到 BSOFS 后端引擎。确保 uvicorn 服务已运行在 8000 端口。`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex h-full gap-6 p-4 bg-gray-50/50 overflow-hidden">
      
      {/* 左侧工作台 */}
      <div className="w-[50%] flex flex-col gap-6 overflow-y-auto pr-1">
        
        {/* 患者队列 + 新增按钮 */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
              <Users className="w-5 h-5 text-indigo-500" />
              候诊患者队列
              <span className="text-xs font-normal bg-gray-100 px-2 py-0.5 rounded-full">{patientQueue.length} 位待诊</span>
            </h2>
            <button 
              onClick={() => setShowAddPatient(!showAddPatient)}
              className="text-indigo-600 text-sm hover:bg-indigo-50 px-3 py-1 rounded-full transition-colors flex items-center gap-1"
            >
              <Plus size={16} /> 新增患者
            </button>
          </div>

          {/* 新增患者表单（内嵌） */}
          {showAddPatient && (
            <div className="mb-4 p-3 bg-indigo-50 rounded-xl border border-indigo-200">
              <div className="grid grid-cols-2 gap-2 text-sm">
                <input type="text" placeholder="姓名" value={newPatient.name} onChange={e=>setNewPatient({...newPatient,name:e.target.value})} className="px-2 py-1 rounded border outline-none focus:ring-1 focus:ring-indigo-300" />
                <input type="number" placeholder="年龄" value={newPatient.age} onChange={e=>setNewPatient({...newPatient,age:e.target.value})} className="px-2 py-1 rounded border outline-none focus:ring-1 focus:ring-indigo-300" />
                <select value={newPatient.type} onChange={e=>setNewPatient({...newPatient,type:e.target.value})} className="px-2 py-1 rounded border col-span-2 outline-none focus:ring-1 focus:ring-indigo-300">
                  <option>初诊</option><option>复查</option>
                </select>
                <input type="text" placeholder="主诉/记录" value={newPatient.record} onChange={e=>setNewPatient({...newPatient,record:e.target.value})} className="px-2 py-1 rounded border col-span-2 outline-none focus:ring-1 focus:ring-indigo-300" />
                <button onClick={addNewPatient} className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg py-1 col-span-2 font-medium transition-colors">确认添加</button>
              </div>
            </div>
          )}

          <div className="flex overflow-x-auto gap-4 pb-2 scrollbar-thin">
            {patientQueue.map((p) => (
              <div key={p.id} onClick={() => handleSwitchPatient(p)} className={`min-w-[220px] cursor-pointer rounded-xl p-3 transition-all ${activePatient.id === p.id ? 'bg-indigo-50 border-2 border-indigo-300 shadow-md' : 'bg-gray-50 border border-gray-200 hover:bg-gray-100'}`}>
                <div className="flex justify-between"><p className="font-bold text-gray-800">{p.name}</p><span className={`text-xs px-2 py-0.5 rounded-full font-medium ${p.type==='初诊'?'bg-blue-100 text-blue-700':'bg-emerald-100 text-emerald-700'}`}>{p.type}</span></div>
                <div className="text-xs text-gray-600 mt-1">年龄 {p.age}岁</div>
                <p className="text-xs text-gray-500 mt-1 truncate">{p.record}</p>
              </div>
            ))}
          </div>
        </div>

        {/* 临床指标录入表单 + 经典案例导入 */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 flex-1">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-800 flex items-center gap-2"><ClipboardList className="w-5 h-5 text-indigo-500" />临床指标录入</h2>
            <div className="flex gap-2">
              <button onClick={()=>importClassicCase('benign')} className="text-xs bg-green-50 hover:bg-green-100 text-green-700 px-2 py-1 rounded-full flex items-center gap-1 transition-colors"><FlaskConical size={12}/>良性指标模板</button>
              <button onClick={()=>importClassicCase('malignant')} className="text-xs bg-rose-50 hover:bg-rose-100 text-rose-700 px-2 py-1 rounded-full flex items-center gap-1 transition-colors"><FlaskConical size={12}/>高危指标模板</button>
            </div>
          </div>

          {apiError && (
            <div className="mb-4 bg-red-50 text-red-600 p-3 rounded-xl text-sm flex items-start gap-2 border border-red-100">
              <AlertCircle size={18} className="shrink-0 mt-0.5" />
              <span>{apiError}</span>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {features.map((feature) => (
              <div key={feature}>
                <label className="text-sm font-medium text-gray-700 mb-1 flex items-center gap-1"><FileDigit size={14}/>{featureLabels[feature]}</label>
                <input type="number" step="any" value={formData[feature] || ''} onChange={(e)=>handleInputChange(feature, e.target.value)} placeholder="0.0" className="w-full px-3 py-2 border rounded-xl focus:ring-2 focus:ring-indigo-300 outline-none text-sm font-mono" />
              </div>
            ))}
          </div>
          <button onClick={handleDiagnose} disabled={!isFormValid() || loading} className={`w-full mt-6 py-3 rounded-xl font-bold text-white flex items-center justify-center gap-2 transition-all ${isFormValid()&&!loading?'bg-indigo-600 hover:bg-indigo-700 shadow-md active:scale-[0.98]':'bg-gray-300 cursor-not-allowed'}`}>
            {loading ? <><Loader2 className="animate-spin"/>底层模型推理中...</> : <><Zap size={18}/>启动真实评估引擎</>}
          </button>
        </div>
      </div>

      {/* 右侧结果区 */}
      <div className="w-[50%] flex flex-col gap-6 overflow-y-auto pr-1">
        <div className={`rounded-2xl shadow-lg overflow-hidden transition-all duration-300 ${result===null?'bg-gray-100 border border-gray-200':result.prediction===1?'bg-emerald-50 border-l-8 border-emerald-500':'bg-rose-50 border-l-8 border-rose-500'}`}>
          <div className="p-6">
            {result===null ? (
              <div className="flex flex-col items-center py-8 text-gray-400"><ShieldCheck size={48} strokeWidth={1.5} className="mb-2 opacity-60"/><p className="font-medium text-sm">等待左侧诊断特征提交</p></div>
            ) : (
              <>
                <div className="flex justify-between">
                  <div className="flex items-center gap-3">
                    {result.prediction===1?<CheckCircle2 size={28} className="text-emerald-600"/>:<AlertCircle size={28} className="text-rose-600"/>}
                    <h3 className={`text-2xl font-black ${result.prediction===1?'text-emerald-800':'text-rose-800'}`}>
                      {result.prediction===1?'良性倾向':'恶性风险'}
                    </h3>
                  </div>
                  <div className="text-right">
                    <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">患者归档</p>
                    <p className="font-bold text-gray-800">{activePatient.name}</p>
                  </div>
                </div>
                
                <div className="mt-2 flex items-center gap-2">
                  <span className="text-sm font-bold text-gray-500">模型集成确信度：</span>
                  <span className="text-lg font-mono font-bold text-gray-800">{(result.confidence*100).toFixed(1)}%</span>
                </div>

                <div className="mt-5 pt-4 border-t border-black/5">
                  <p className="text-xs font-bold text-gray-500 uppercase tracking-wider flex items-center gap-1 mb-3"><Activity size={14}/> 核心致病归因特征 (SHAP)</p>
                  <div className="flex flex-wrap gap-2">
                    {result.shap_data?.shap_values?.slice(0,4).map((item,idx)=>(
                      <div key={idx} className={`text-xs px-2.5 py-1.5 rounded-lg border font-medium flex items-center gap-1.5 shadow-sm ${item.impact>0?'bg-rose-100/50 text-rose-700 border-rose-200':'bg-emerald-100/50 text-emerald-700 border-emerald-200'}`}>
                        <span className="font-bold">{featureLabels[item.feature]||item.feature}</span>
                        <div className="w-px h-3 bg-current opacity-30"></div>
                        {item.impact>0?<TrendingUp size={12}/>:<TrendingDown size={12}/>}
                        <span className="font-mono">{Math.abs(item.impact).toFixed(2)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>

        {/* DeepSeek 评估报告 */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 flex-1 flex flex-col p-5">
          <div className="flex items-center gap-2 mb-4">
            <Brain className="w-5 h-5 text-indigo-500"/>
            <h2 className="text-lg font-semibold text-gray-800">生成式 AI 临床报告</h2>
            {aiLoading && <Loader2 size={16} className="animate-spin text-indigo-500 ml-auto"/>}
          </div>
          <div className="flex-1 bg-gray-50/50 border border-gray-100 rounded-xl p-5 min-h-[200px] overflow-y-auto">
            {aiLoading ? (
              <div className="flex flex-col items-center justify-center h-full text-indigo-400">
                <Sparkles className="animate-pulse mb-3" size={28}/>
                <p className="text-sm font-medium">医学模型正在结合 SHAP 解析推导报告...</p>
              </div>
            ) : aiReport ? (
              <div className="whitespace-pre-wrap text-sm text-gray-700 leading-relaxed font-serif">
                {aiReport}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center h-full text-gray-300">
                <FileText size={40} className="mb-3 opacity-50" strokeWidth={1}/>
                <p className="text-sm font-medium">运行诊断评估后，将在此生成可读病历分析</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}