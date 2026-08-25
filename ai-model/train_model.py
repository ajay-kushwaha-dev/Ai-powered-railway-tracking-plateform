import pandas as pd

from sklearn.ensemble import RandomForestRegressor
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score


# Load dataset
df = pd.read_csv("clean_train_dataset.csv")

# Convert time
df["recordedAt"] = pd.to_datetime(df["recordedAt"])

# Sort each train by time
df = df.sort_values(
    ["trainNumber", "recordedAt"]
).reset_index(drop=True)


# Previous delay changes
df["delayChange"] = (
    df["delayMinutes"] - df["previousDelay"]
)

# Previous delay change for the same train
df["previousDelayChange"] = (
    df.groupby("trainNumber")["delayChange"]
      .shift(1)
)

# Rolling average of recent delays
df["rollingDelay"] = (
    df.groupby("trainNumber")["delayMinutes"]
      .transform(
          lambda x: x.rolling(3, min_periods=1).mean()
      )
)

# Time features
df["hour"] = df["recordedAt"].dt.hour

# Remove rows with missing values
df = df.dropna(
    subset=[
        "previousDelay",
        "futureDelay",
        "previousDelayChange"
    ]
).reset_index(drop=True)

# -----------------------------
# FEATURES
# -----------------------------

features = [
    "trainNumber",
    "delayMinutes",
    "previousDelay",
    "delayChange",
    "previousDelayChange",
    "rollingDelay",
    "hour"
]

X = df[features]
y = df["futureDelay"]


# Convert train number to numeric
X = X.copy()

X["trainNumber"] = X["trainNumber"].astype(int)

# -----------------------------
# CHRONOLOGICAL SPLIT
# -----------------------------

split_index = int(len(df) * 0.8)

X_train = X.iloc[:split_index]
X_test = X.iloc[split_index:]

y_train = y.iloc[:split_index]
y_test = y.iloc[split_index:]


# -----------------------------
# BASELINE
# -----------------------------

baseline_predictions = X_test["delayMinutes"]

baseline_mae = mean_absolute_error(
    y_test,
    baseline_predictions
)

baseline_rmse = mean_squared_error(
    y_test, 
    baseline_predictions
) ** 0.5

# -----------------------------
# RANDOM FOREST
# -----------------------------

model = RandomForestRegressor(
    n_estimators=300,
    max_depth=8,
    min_samples_leaf=2,
    random_state=42
)

model.fit(
    X_train,
    y_train
)

predictions = model.predict(X_test)

# -----------------------------
# MODEL RESULTS
# -----------------------------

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


print("\n===== BASELINE RESULTS =====")

print("Baseline MAE:", round(baseline_mae, 2))

print("Baseline RMSE:", round(baseline_rmse, 2))

print("\n===== AI MODEL RESULTS =====")

print("Training records:", len(X_train)) 

print("Testing records:", len(X_test)) 

print("AI MAE:", round(mae, 2)) 

print("AI RMSE:", round(rmse, 2))

print("AI R2 Score:", round(r2, 2)) 


print("\n===== SAMPLE PREDICTIONS =====")

results = pd.DataFrame({
    "Current Delay": X_test["delayMinutes"].values,
    "Actual Future Delay": y_test.values,
    "AI Prediction": predictions.round(2)
})

print(results.head(10)) 