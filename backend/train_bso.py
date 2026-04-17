"""
文件名：backend/train_bso.py
功能：基于 BSOFS 的乳腺癌模型训练流水线，导出高可用模型资产
依赖：scikit-learn, imbalanced-learn, shap, numpy, joblib
"""

import os
import json
import warnings
import numpy as np
import pandas as pd
import joblib
from sklearn.datasets import load_breast_cancer
from sklearn.model_selection import train_test_split, cross_val_score
from sklearn.preprocessing import StandardScaler
from sklearn.linear_model import LogisticRegression
from sklearn.ensemble import RandomForestClassifier
from sklearn.svm import SVC
from imblearn.over_sampling import SMOTE
import shap

warnings.filterwarnings("ignore")
np.random.seed(42) # 锁定随机种子，保证每次运行结果绝对一致

# 定义绝对路径，防止路径迷失
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
OUTPUT_DIR = os.path.join(BASE_DIR, "models")
os.makedirs(OUTPUT_DIR, exist_ok=True)

class SafeJSONEncoder(json.JSONEncoder):
    """解决 NumPy 数据类型无法被原生 JSON 序列化的问题"""
    def default(self, obj):
        if isinstance(obj, np.integer): return int(obj)
        if isinstance(obj, np.floating): return float(obj)
        if isinstance(obj, np.ndarray): return obj.tolist()
        return super().default(obj)

def save_asset(obj, filename, is_json=False):
    """统一资产导出接口"""
    path = os.path.join(OUTPUT_DIR, filename)
    if is_json:
        with open(path, "w", encoding="utf-8") as f:
            json.dump(obj, f, ensure_ascii=False, indent=2, cls=SafeJSONEncoder)
    else:
        joblib.dump(obj, path)
    print(f"  [+] 成功导出: {filename}")

def bso_feature_selection(X, y, n_features, n_pop=20, max_iter=30):
    """
    轻量级头脑风暴优化 (BSO) 特征选择
    导师论文核心：通过聚类和变异跳出局部最优，寻找最具判别力的特征子集
    """
    print("\n🚀 启动 BSO 头脑风暴优化...")
    
    def fitness(mask):
        idx = np.where(mask == 1)[0]
        if len(idx) == 0: return 0.0
        clf = SVC(kernel='rbf', random_state=42)
        score = cross_val_score(clf, X[:, idx], y, cv=5, scoring='accuracy', n_jobs=-1).mean()
        # 惩罚项：在准确率相近时，特征越少越好 (Occam's Razor)
        return score - 0.01 * (len(idx) / n_features)

    # 初始化种群 (二进制掩码)
    pop = np.random.randint(0, 2, (n_pop, n_features))
    fits = np.array([fitness(p) for p in pop])
    gbest = pop[np.argmax(fits)].copy()
    
    for t in range(max_iter):
        for i in range(n_pop):
            # 变异与交叉：向全局最优学习，并伴随随机突变
            if np.random.rand() < 0.2:
                flip = np.random.randint(0, n_features)
                pop[i, flip] = 1 - pop[i, flip]
            else:
                pop[i] = np.where(np.random.rand(n_features) < 0.5, pop[i], gbest)
            
            # 保证至少选一个特征
            if np.sum(pop[i]) == 0: pop[i, np.random.randint(0, n_features)] = 1
                
            new_fit = fitness(pop[i])
            if new_fit > fits[i]:
                fits[i] = new_fit
                if new_fit > np.max(fits):
                    gbest = pop[i].copy()
                    
        if (t + 1) % 10 == 0:
            print(f"  迭代 {t+1}/{max_iter} | 最佳适应度: {np.max(fits):.4f} | 保留特征数: {np.sum(gbest)}")
            
    return np.where(gbest == 1)[0]

def main():
    print("="*50)
    print("步骤 1: 数据加载与 SMOTE 平衡")
    print("="*50)
    data = load_breast_cancer()
    
    # 导师强推：处理医疗数据轻微不平衡
    smote = SMOTE(random_state=42)
    X_res, y_res = smote.fit_resample(data.data, data.target)
    
    scaler = StandardScaler()
    X_scaled = scaler.fit_transform(X_res)
    save_asset(scaler, "scaler.pkl")
    
    print("\n" + "="*50)
    print("步骤 2: BSO 特征选择")
    print("="*50)
    selected_idx = bso_feature_selection(X_scaled, y_res, data.data.shape[1])
    selected_features = [data.feature_names[i] for i in selected_idx]
    
    save_asset({
        "all_features": data.feature_names.tolist(),
        "selected_features": selected_features,
        "selected_indices": selected_idx.tolist()
    }, "feature_names.json", is_json=True)
    
    X_sel = X_scaled[:, selected_idx]
    
    print("\n" + "="*50)
    print("步骤 3: 多模型集成训练")
    print("="*50)
    X_train, X_test, y_train, y_test = train_test_split(X_sel, y_res, test_size=0.2, random_state=42)
    
    models = {
        "logistic": LogisticRegression(random_state=42),
        "random_forest": RandomForestClassifier(n_estimators=100, random_state=42),
        "svm": SVC(kernel='rbf', probability=True, random_state=42)
    }
    
    for name, clf in models.items():
        clf.fit(X_train, y_train)
        acc = clf.score(X_test, y_test)
        print(f"  [-] {name} 准确率: {acc:.4f}")
        save_asset(clf, f"{name}.pkl")
        
    print("\n" + "="*50)
    print("步骤 4: SHAP 解释器构建")
    print("="*50)
    # 仅预计算 RF 的 SHAP (最稳定，且避免 SVM 序列化报错)
    explainer = shap.TreeExplainer(models["random_forest"])
    save_asset(explainer, "shap_rf.pkl")
    
    # 提取基准值用于前端 SVG 渲染
    base_val = explainer.expected_value
    base_val = base_val[1] if isinstance(base_val, (list, np.ndarray)) else base_val
    save_asset({"rf": float(base_val)}, "shap_baseline.json", is_json=True)

    print("\n🎉 BSO 训练流水线完美收官！所有文件已在 backend/models 待命。")

if __name__ == "__main__":
    main()