import pandas as pd
import joblib

from sklearn.ensemble import RandomForestRegressor
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score

# ==========================================
# LOAD DATASET
# ==========================================

df = pd.read_csv("clean_train_dataset.csv")

df["recordedAt"] = pd.to_datetime(df["recordedAt"])

# ==========================================
# SORT CHRONOLOGICALLY
# ==========================================

df = df.sort_values(["trainNumber", "recordedAt"]).reset_index(drop=True)

# ==========================================
# DELAY HISTORY
# ==========================================

# Previous 1 record
df["delay_lag1"] = df.groupby("trainNumber")["delayMinutes"].shift(1)

# Previous 2 records
df["delay_lag2"] = df.groupby("trainNumber")["delayMinutes"].shift(2)

# Previous 3 records
df["delay_lag3"] = df.groupby("trainNumber")["delayMinutes"].shift(3)

# ==========================================
# DELAY TREND
# ==========================================

df["delayChange"] = df["delayMinutes"] - df["delay_lag1"]

df["delayAcceleration"] = df["delayChange"] - (df["delay_lag1"] - df["delay_lag2"])


# ==========================================
# ROLLING FEATURES
# ==========================================

df["rollingDelay"] = df.groupby("trainNumber")["delayMinutes"].transform(
    lambda x: x.rolling(3).mean()
)


df["rollingStd"] = df.groupby("trainNumber")["delayMinutes"].transform(
    lambda x: x.rolling(3).std()
)

# ==========================================
# TIME FEATURES
# ==========================================

df["hour"] = df["recordedAt"].dt.hour

df["minute"] = df["recordedAt"].dt.minute


# ==========================================
# REMOVE MISSING VALUES
# ==========================================

df = df.dropna(
    subset=[
        "delay_lag1",
        "delay_lag2",
        "delay_lag3",
        "delayChange",
        "delayAcceleration",
        "rollingDelay",
        "rollingStd",
        "futureDelay15",
    ]
).reset_index(drop=True)

# ==========================================
# FEATURES
# ==========================================

features = [
    "trainNumber",
    "delayMinutes",
    "delay_lag1",
    "delay_lag2",
    "delay_lag3",
    "delayChange",
    "delayAcceleration",
    "rollingDelay",
    "rollingStd",
    "hour",
    "minute",
]


X = df[features].copy()

y = df["futureDelay15"]


# ==========================================
# TRAIN NUMBER
# ==========================================

X["trainNumber"] = X["trainNumber"].astype(int)


# ==========================================
# CHRONOLOGICAL SPLIT
# ==========================================

split_index = int(len(df) * 0.8)

X_train = X.iloc[:split_index]
X_test = X.iloc[split_index:]

y_train = y.iloc[:split_index]
y_test = y.iloc[split_index:]


# ==========================================
# BASELINE
# ==========================================

baseline_predictions = X_test["delayMinutes"]

baseline_mae = mean_absolute_error(y_test, baseline_predictions)

baseline_rmse = mean_squared_error(y_test, baseline_predictions) ** 0.5

# ==========================================
# RANDOM FOREST V3
# ==========================================

model = RandomForestRegressor(
    n_estimators=500,
    max_depth=10,
    min_samples_leaf=2,
    max_features="sqrt",
    random_state=42,
    n_jobs=-1,
)


# ==========================================
# TRAIN
# ==========================================

model.fit(X_train, y_train)

joblib.dump(model, "railway_delay_model.pkl")

print("AI model saved successfully.")


# ==========================================
# PREDICTION
# ==========================================

predictions = model.predict(X_test)


# ==========================================
# EVALUATION
# ==========================================

mae = mean_absolute_error(y_test, predictions)

rmse = mean_squared_error(y_test, predictions) ** 0.5

r2 = r2_score(y_test, predictions)

# ==========================================
# RESULTS
# ==========================================

print("\n===== RANDOM FOREST V3 =====")

print("Target: 15-minute future delay")

print("\n===== BASELINE =====")

print("Baseline MAE:", round(baseline_mae, 2))

print("Baseline RMSE:", round(baseline_rmse, 2))


print("\n===== AI MODEL =====")

print("Training records:", len(X_train))

print("Testing records:", len(X_test))

print("AI MAE:", round(mae, 2))

print("AI RMSE:", round(rmse, 2))

print("AI R2 Score:", round(r2, 2))

# ==========================================
# SAMPLE PREDICTIONS
# ==========================================

print("\n===== SAMPLE PREDICTIONS =====")

results = pd.DataFrame(
    {
        "Train": X_test["trainNumber"].values,
        "Current Delay": X_test["delayMinutes"].values,
        "Previous Delay": X_test["delay_lag1"].values,
        "Delay Change": X_test["delayChange"].values,
        "Actual Future Delay": y_test.values,
        "AI Prediction": predictions.round(2),
    }
)


print(results.head(10).to_string(index=False))
