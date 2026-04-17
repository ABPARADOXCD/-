"""
文件名：backend/main.py
功能：乳腺癌辅助诊断系统核心接口 (FastAPI)
依赖：fastapi, uvicorn, pydantic, joblib, numpy, shap, httpx
"""

import os
import json
import joblib
import numpy as np
from typing import Dict, Any, List
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import httpx

app = FastAPI(title="智能乳腺癌辅助诊断系统 API (BSOFS 架构)")

# 核心修复：允许跨域，且禁止凭证，防止浏览器严格模式拦截
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False, 
    allow_methods=["*"],
    allow_headers=["*"],
)

# ==========================================
# 1. 动态绝对路径与模型加载
# ==========================================
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
MODELS_DIR = os.path.join(BASE_DIR, "models")

def load_pkl(filename):
    return joblib.load(os.path.join(MODELS_DIR, filename))

def load_json(filename):
    with open(os.path.join(MODELS_DIR, filename), "r", encoding="utf-8") as f:
        return json.load(f)

print("="*50)
print("正在挂载 BSOFS 核心引擎...")
try:
    scaler = load_pkl("scaler.pkl")
    lr_model = load_pkl("logistic.pkl")
    rf_model = load_pkl("random_forest.pkl")
    svm_model = load_pkl("svm.pkl")
    explainer_rf = load_pkl("shap_rf.pkl")
    
    feature_config = load_json("feature_names.json")
    shap_baseline = load_json("shap_baseline.json")
    
    ALL_FEATURES = feature_config["all_features"]
    SELECTED_FEATURES = feature_config["selected_features"]
    SELECTED_INDICES = feature_config["selected_indices"]
    
    print(f"✅ 引擎挂载成功！当前激活特征空间：{len(SELECTED_FEATURES)} 维")
except Exception as e:
    print(f"❌ 引擎挂载失败: {e}")
print("="*50)


# ==========================================
# 2. 数据通信格式 (Pydantic)
# ==========================================
class PatientData(BaseModel):
    features: Dict[str, float]

class ChatRequest(BaseModel):
    messages: List[Dict[str, str]]
    patient_context: Dict[str, Any] = None


# ==========================================
# 3. 核心接口：数据处理与集成诊断
# ==========================================
def preprocess_features(raw_features: Dict[str, float]) -> np.ndarray:
    """特征自适应映射：补齐30维 -> 标准化 -> 切片提取核心特征"""
    raw_array = np.zeros((1, len(ALL_FEATURES)))
    for i, feat_name in enumerate(ALL_FEATURES):
        raw_array[0, i] = raw_features.get(feat_name, 0.0)
        
    scaled_array = scaler.transform(raw_array)
    return scaled_array[:, SELECTED_INDICES]

@app.post("/api/predict")
async def predict_and_explain(data: PatientData):
    try:
        X_sel = preprocess_features(data.features)
        
        # 三模型独立推理
        prob_lr = float(lr_model.predict_proba(X_sel)[0][1])
        prob_rf = float(rf_model.predict_proba(X_sel)[0][1])
        prob_svm = float(svm_model.predict_proba(X_sel)[0][1])
        
        preds = [
            int(lr_model.predict(X_sel)[0]),
            int(rf_model.predict(X_sel)[0]),
            int(svm_model.predict(X_sel)[0])
        ]
        
        # 软硬集成策略
        confidence = float(np.mean([prob_lr, prob_rf, prob_svm]))
        final_prediction = 1 if sum(preds) >= 2 else 0 
        
        # SHAP 归因解析
        shap_vals = explainer_rf.shap_values(X_sel)
        sv = shap_vals[1][0] if isinstance(shap_vals, list) else shap_vals[0]
        
        explanation = [{"feature": f, "impact": float(s)} for f, s in zip(SELECTED_FEATURES, sv)]
        explanation = sorted(explanation, key=lambda x: abs(x["impact"]), reverse=True)
        
        return {
            "prediction": final_prediction,
            "confidence": confidence,
            "shap_data": {
                "base_value": float(shap_baseline["rf"]),
                "shap_values": explanation
            }
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ==========================================
# 4. 核心接口：DeepSeek AI 医师
# ==========================================
@app.post("/api/ai/chat")
async def ai_chat(req: ChatRequest):
    DEEPSEEK_API_KEY = "sk-5e2eb67f215241a9ba5c26265c67a3f8"
    
    system_prompt = (
        "你是一位严谨的肿瘤学主治医师。请根据提供的患者特征、集成系统确信度以及SHAP特征归因，"
        "生成一份专业的临床解读报告。禁止使用机械的AI套话，必须结合数值进行循证分析。"
    )
    
    if req.patient_context:
        label = "良性" if req.patient_context.get('prediction') == 1 else "恶性"
        conf = req.patient_context.get('confidence', 0) * 100
        feats = req.patient_context.get('top_features', '')
        system_prompt += f"\n\n[患者诊断数据]：系统倾向为{label}，确信度{conf:.1f}%。核心异常指标：{feats}"
        
    messages = [{"role": "system", "content": system_prompt}] + req.messages
    
    try:
        async with httpx.AsyncClient() as client:
            resp = await client.post(
                "https://api.deepseek.com/v1/chat/completions",
                headers={"Authorization": f"Bearer {DEEPSEEK_API_KEY}"},
                json={"model": "deepseek-chat", "messages": messages, "temperature": 0.4},
                timeout=30.0
            )
            resp.raise_for_status()
            return {"reply": resp.json()["choices"][0]["message"]["content"]}
    except Exception as e:
        return {"reply": f"AI 连接异常: {str(e)}"}


# ==========================================
# 5. 辅助接口：系统总览
# ==========================================
@app.get("/api/overview")
async def get_overview():
    return {"selected_features": SELECTED_FEATURES}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="127.0.0.1", port=8000, reload=True)