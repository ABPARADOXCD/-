import React, { useState, useEffect, useRef } from "react";
import { Bot, Send, Sparkles, User, Cpu } from "lucide-react";

const DEEPSEEK_API_KEY = 'sk-5e2eb67f215241a9ba5c26265c67a3f8';
const DEEPSEEK_API_URL = 'https://api.deepseek.com/v1/chat/completions';

// 调用 DeepSeek API 生成对话回复
const callDeepSeekAPI = async (messages, context) => {
  const systemPrompt = `你是乳腺肿瘤科AI临床助手，基于BSOFS-NBC模型和SHAP可解释性分析，回答医生关于乳腺癌诊断的问题。请专业、简洁、有临床参考价值。`;
  const apiMessages = [
    { role: 'system', content: systemPrompt },
    ...messages.map(m => ({ role: m.role === 'user' ? 'user' : 'assistant', content: m.content }))
  ];
  try {
    const res = await fetch(DEEPSEEK_API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${DEEPSEEK_API_KEY}` },
      body: JSON.stringify({ model: 'deepseek-chat', messages: apiMessages, temperature: 0.5, max_tokens: 600 }),
    });
    if (!res.ok) throw new Error();
    const data = await res.json();
    return data.choices[0].message.content;
  } catch (error) {
    console.error('API调用失败，使用本地模拟');
    // 降级逻辑
    const isMal = context?.prediction !== 1;
    if (query.includes("报告") || query.includes("总结")) {
      return `基于BSOFS-NBC模型，患者${isMal ? '恶性风险较高' : '倾向良性'}。建议：${isMal ? '穿刺活检' : '定期随访'}。`;
    }
    return `关于您的问题，建议结合临床指南。如需进一步分析，请提供更多病理信息。`;
  }
};

export default function AITab({ globalPatientContext }) {
  const [messages, setMessages] = useState([]);
  const [inputValue, setInputValue] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const chatContainerRef = useRef(null);

  // 初始化（完全保留原有逻辑，仅修改生成回复的方式）
  useEffect(() => {
    if (globalPatientContext?.patient?.name) {
      const p = globalPatientContext.patient;
      const isMal = globalPatientContext.prediction !== 1; 
      const conf = (globalPatientContext.confidence * 100).toFixed(1);
      let risks = "";
      if (globalPatientContext.shap_data?.shap_values) {
        risks = globalPatientContext.shap_data.shap_values.filter(d => d.impact > 0).slice(0, 3).map(d => d.feature).join("、");
      }
      const initialMessage = {
        id: Date.now(), role: "ai",
        content: `您好！我是 DeepSeek 医疗大模型助理。\n我已经接收到患者 **${p.name}** (${p.age}岁，${p.record}) 的诊断数据。\n\n**系统初步评估**：预测倾向为**${isMal ? "恶性" : "良性"}**（置信度 ${conf}%）。\n${risks ? `**主要风险驱动指标**：${risks}。` : "未见明显高危形态学特征。"}\n\n请问您需要我为您生成完整的病理分析报告，还是针对某个具体指标提供临床干预建议？`
      };
      setMessages([initialMessage]);
    } else {
      setMessages([{ id: Date.now(), role: "ai", content: "您好，我是系统内置的临床辅助 AI。请先在「临床诊断」模块中发起一次患者分析，我将读取上下文为您提供深度解读。" }]);
    }
  }, [globalPatientContext]);

  useEffect(() => {
    if (chatContainerRef.current) chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
  }, [messages, isTyping]);

  const handleSend = async (text = inputValue) => {
    if (!text.trim()) return;
    const userMsg = { id: Date.now(), role: "user", content: text };
    setMessages(prev => [...prev, userMsg]);
    setInputValue("");
    setIsTyping(true);

    // 调用真实 DeepSeek API
    const history = [...messages, userMsg];
    const reply = await callDeepSeekAPI(history, globalPatientContext);
    setIsTyping(false);
    setMessages(prev => [...prev, { id: Date.now() + 1, role: "ai", content: reply }]);
  };

  const quickPrompts = ["📝 生成结构化病理分析报告", "🔬 解释当前最高危特征的临床意义", "🩺 给出下一步影像学建议"];

  const formatMessageContent = (content) => {
    const parts = content.split(/(\*\*.*?\*\*)/g);
    return parts.map((part, idx) => {
      if (part.startsWith('**') && part.endsWith('**')) return <strong key={idx} className="font-semibold text-indigo-700">{part.slice(2, -2)}</strong>;
      return part;
    });
  };

  return (
    <div className="flex flex-col h-full gap-4 p-4 bg-gradient-to-br from-gray-50 to-gray-100/50 overflow-hidden">
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3"><div className="p-2 bg-indigo-50 rounded-xl"><Bot className="w-6 h-6 text-indigo-600"/></div><div><div className="flex items-center gap-2"><h2 className="text-lg font-bold">DeepSeek 临床语义解析中心</h2><div className="flex items-center gap-1 bg-emerald-50 px-2 py-0.5 rounded-full"><div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse"></div><span className="text-xs text-emerald-700">Online</span></div></div><p className="text-xs text-gray-400">基于BSOFS-NBC的生成式医学推理</p></div></div>
        <div className="bg-gray-50 px-3 py-1.5 rounded-xl flex items-center gap-2"><User size={14}/><span className="text-sm font-medium">当前患者：{globalPatientContext?.patient?.name || '未选择'}</span></div>
      </div>

      <div className="flex-1 overflow-y-auto space-y-4 pr-2" ref={chatContainerRef}>
        {messages.map((msg) => (
          <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[80%] flex gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
              <div className={`w-8 h-8 rounded-full flex items-center justify-center ${msg.role === 'user' ? 'bg-indigo-100' : 'bg-purple-100'}`}>
                {msg.role === 'user' ? <User size={16} className="text-indigo-600"/> : <Bot size={16} className="text-purple-600"/>}
              </div>
              <div className={`rounded-2xl px-4 py-3 shadow-sm ${msg.role === 'user' ? 'bg-indigo-600 text-white rounded-tr-sm' : 'bg-white text-gray-800 rounded-tl-sm border border-gray-100'}`}>
                <div className="text-sm whitespace-pre-wrap leading-relaxed">{formatMessageContent(msg.content)}</div>
              </div>
            </div>
          </div>
        ))}
        {isTyping && (
          <div className="flex justify-start"><div className="bg-white rounded-2xl rounded-tl-sm px-5 py-3 shadow-sm flex gap-1"><span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></span><span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{animationDelay:'0.15s'}}></span><span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{animationDelay:'0.3s'}}></span></div></div>
        )}
        <div className="h-2"></div>
      </div>

      <div className="bg-white rounded-2xl shadow-lg border border-gray-100 p-4 shrink-0">
        <div className="flex flex-wrap gap-2 mb-3">
          {quickPrompts.map((p,idx) => <button key={idx} onClick={()=>handleSend(p)} className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-full"><Sparkles size={12}/>{p}</button>)}
        </div>
        <div className="flex items-end gap-2">
          <textarea value={inputValue} onChange={e=>setInputValue(e.target.value)} onKeyDown={e=>e.key==='Enter'&&!e.shiftKey&&(e.preventDefault(),handleSend())} placeholder="输入临床问题... (Enter发送，Shift+Enter换行)" className="flex-1 px-4 py-2.5 border rounded-xl focus:ring-2 focus:ring-indigo-300 resize-none text-sm" rows={1} style={{minHeight:'44px'}}/>
          <button onClick={()=>handleSend()} disabled={!inputValue.trim()} className={`p-2.5 rounded-xl ${inputValue.trim()?'bg-indigo-600 hover:bg-indigo-700 text-white shadow-md':'bg-gray-100 text-gray-400 cursor-not-allowed'}`}><Send size={18}/></button>
        </div>
        <div className="text-xs text-gray-400 mt-2 flex justify-between"><span>⚕️ 医学AI助手，回答仅供参考</span><span className="flex items-center gap-1"><Cpu size={10}/>BSOFS-NBC引擎</span></div>
      </div>

      <style>{`
        @keyframes bounce {0%,60%,100%{transform:translateY(0)}30%{transform:translateY(-6px)}}
        .animate-bounce{animation:bounce 1.2s infinite ease-in-out}
      `}</style>
    </div>
  );
}