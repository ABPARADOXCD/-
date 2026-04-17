/*
 * 文件名：frontend/src/api/request.js
 * 功能：前端统一网络通信层，拦截并封装所有对 FastAPI 的请求
 * 依赖：无 (使用浏览器原生 fetch)
 */

const BASE_URL = '/api';

async function post(endpoint, data) {
  try {
    const response = await fetch(`${BASE_URL}${endpoint}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    if (!response.ok) throw new Error(`请求失败: ${response.status}`);
    return await response.json();
  } catch (error) {
    console.error(`[POST 异常] ${endpoint}:`, error);
    throw error;
  }
}

async function get(endpoint) {
  try {
    const response = await fetch(`${BASE_URL}${endpoint}`);
    if (!response.ok) throw new Error(`请求失败: ${response.status}`);
    return await response.json();
  } catch (error) {
    console.error(`[GET 异常] ${endpoint}:`, error);
    throw error;
  }
}

// 暴露给 React 组件调用的核心 API
export const api = {
  // 获取系统状态与 BSO 选出的 16 维特征字典
  getOverview: () => get('/overview'),
  
  // 发起三模型集成诊断与 SHAP 归因
  predictAndExplain: (features) => post('/predict', { features }),
  
  // 呼叫 DeepSeek 生成医疗报告
  chatWithAI: (messages, patientContext) => post('/ai/chat', { messages, patient_context: patientContext })
};