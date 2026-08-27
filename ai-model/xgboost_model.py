import pandas as pd

from xgboost import XGBRegressor
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score

# Load dataset
df = pd.read_csv("clean_train_dataset.csv")

# Convert time
df["recordedAt"] = pd.to_datetime(df["recordedAt"])

# Sort chronologically
df = df.sort_values(
    ["trainNumber", "recordedAt"]
    ).reset_index(drop=True)

# Feature engineering
df["delayChange"] = (
    df["delayMinutes"] - df["previousDelay"]
    )

df["hour"] = df["recordedAt"].dt.hour

df["minute"] = df["recordedAt"].dt.minute

# Remove missing values
df = df.dropna(
    subset=[
        "previousDelay",
        "futureDelay"
    ]
).reset_index(drop=True)

# Features
features = [
    "trainNumber",
    "delayMinutes",
    "previousDelay",
    "delayChange",
    "hour",
    "minute"
]

X = df[features]
y = df["futureDelay"]

# Chronological split
split_index = int(len(df) * 0.8)

X_train = X.iloc[:split_index]
X_test = X.iloc[split_index:]

y_train = y.iloc[:split_index]
y_test = y.iloc[split_index:]

# XGBoost model
model = XGBRegressor(
    n_estimators=300,
    max_depth=4,
    learning_rate=0.05,
    subsample=0.8,
    colsample_bytree=0.8,
    objective="reg:squarederror",
    random_state=42
)

# Train
model.fit(
    X_train,
    y_train
)


# Predict
predictions = model.predict(
    X_test
)


# Evaluation
mae = mean_absolute_error(
    y_test,
    predictions
)

rmse = mean_squared_error(
    y_test,
    predictions
) ** 0.5

r2 = r2_score(
    y_test,
    predictions
)

# Baseline
baseline_predictions = X_test["delayMinutes"]

baseline_mae = mean_absolute_error(
    y_test,
    baseline_predictions
)

baseline_rmse = mean_squared_error(
    y_test,
    baseline_predictions
) ** 0.5

# Results
print("\n===== BASELINE =====")

print(
    "Baseline MAE:",
    round(baseline_mae, 2)
)

print("Baseline RMSE:", round(baseline_rmse, 2)) 

print("\n===== XGBOOST MODEL =====")


print("Training records:", len(X_train))

print("Testing records:", len(X_test))

print("XGBoost MAE:", round(mae, 2)) 

print("XGBoost RMSE:", round(rmse, 2))

print("XGBoost R2 Score:", round(r2, 2))

# Sample predictions
print("\n===== SAMPLE PREDICTIONS =====")

results = pd.DataFrame({
    "Current Delay": X_test["delayMinutes"].values,
    "Actual Future Delay": y_test.values,
    "XGBoost Prediction": predictions.round(2)
})

print(results.head(10))
