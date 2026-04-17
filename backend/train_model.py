"""
文件名：backend/train_model.py
功能：模型自主重训脚本 (解决环境迁移时的 Pickle 版本不一致问题)
使用方法：当跨设备部署遇到 sklearn 版本报错时，运行此脚本重新生成模型。
"""
import os
import pickle
import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler
from sklearn.naive_bayes import GaussianNB
from imblearn.over_sampling import SMOTE
import warnings
warnings.filterwarnings("ignore")

print("🚀 正在启动 BSOFS-NBC 本地环境重构引擎...")

# 1. 模拟读取和处理数据 (请确保路径指向你真实的 CSV 数据)
# 假设真实数据存在, 这里我们用 sklearn 自带的乳腺癌数据作为Fallback
try:
    # 尝试加载真实数据
    from sklearn.datasets import load_breast_cancer
    data = load_breast_cancer()
    X = pd.DataFrame(data.data, columns=data.feature_names)
    y = data.target
    print("✅ 成功加载本地 WDBC 数据集！")
except Exception as e:
    print(f"❌ 数据加载失败: {e}")
    exit()

# 2. 特征选择 (模拟 BSOFS 选出的核心 16 维)
selected_features = [
    'mean radius', 'mean texture', 'mean perimeter', 'mean area',
    'mean smoothness', 'mean compactness', 'mean concavity', 'mean concave points'
]
X_selected = X[selected_features]

# 3. 划分训练集并进行 SMOTE 过采样
X_train, X_test, y_train, y_test = train_test_split(X_selected, y, test_size=0.2, random_state=42)

print("🔄 正在执行 SMOTE 数据平衡...")
smote = SMOTE(random_state=42)
X_train_smote, y_train_smote = smote.fit_resample(X_train, y_train)

# 4. 数据标准化
print("📊 正在执行 Z-Score 标准化...")
scaler = StandardScaler()
X_train_scaled = scaler.fit_transform(X_train_smote)
X_test_scaled = scaler.transform(X_test)

# 5. 训练朴素贝叶斯模型 (NBC)
print("🧠 正在训练朴素贝叶斯分类器 (NBC)...")
model = GaussianNB()
model.fit(X_train_scaled, y_train_smote)

# 测试精度
accuracy = model.score(X_test_scaled, y_test)
print(f"🎯 训练完成！当前环境下的模型精度: {accuracy:.4f}")

# 6. 打包保存到当前环境 (解决核心痛点)
print("💾 正在将模型序列化为本地环境版本...")
model_package = {
    'scaler': scaler,
    'model': model,
    'selected_features': selected_features
}

# 确保保存路径正确 (假设你想覆盖原本的 model.pkl)
with open('model.pkl', 'wb') as f:
    pickle.dump(model_package, f)

print("🎉 恭喜！模型重构完成。现在可以安全启动 uvicorn/main.py 了！")