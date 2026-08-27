import pandas as pd

# ==========================================
# LOAD RAW DATASET
# ==========================================

df = pd.read_csv("train_dataset.csv")

df.columns = df.columns.str.strip()

df["recordedAt"] = pd.to_datetime(df["recordedAt"])

# ==========================================
# SORT DATA
# ==========================================

df = df.sort_values(["trainNumber", "recordedAt"]).reset_index(drop=True)

# ==========================================
# PREVIOUS DELAY
# ==========================================

df["previousDelay"] = df.groupby("trainNumber")["delayMinutes"].shift(1)

# ==========================================
# CREATE FUTURE DATA
# ==========================================

future = df[["trainNumber", "recordedAt", "delayMinutes"]].copy()


future = future.rename(
    columns={"recordedAt": "futureTime", "delayMinutes": "futureDelay15"}
)

# ==========================================
# TARGET TIME
# ==========================================

df["targetTime"] = df["recordedAt"] + pd.Timedelta(minutes=15)

# ==========================================
# FIND RECORD CLOSE TO 15 MINUTES
# ==========================================

df = pd.merge_asof(
    df.sort_values(["targetTime", "trainNumber"]),
    future.sort_values(["futureTime", "trainNumber"]),
    left_on="targetTime",
    right_on="futureTime",
    by="trainNumber",
    direction="forward",
    tolerance=pd.Timedelta(minutes=3),
)

# ==========================================
# REMOVE TEMPORARY COLUMNS
# ==========================================

df = df.drop(columns=["targetTime", "futureTime"])

# ==========================================
# REMOVE INVALID TARGETS
# ==========================================

df = df.dropna(subset=["previousDelay", "futureDelay15"]).reset_index(drop=True)

# ==========================================
# REMOVE SPEED
# ==========================================

if "speedKmph" in df.columns:
    df = df.drop(columns=["speedKmph"])

# ==========================================
# SAVE CLEAN DATASET
# ==========================================

df.to_csv("clean_train_dataset.csv", index=False)

# ==========================================
# RESULTS
# ==========================================

print("\n===== CORRECTED 15-MINUTE DATASET =====")

print("Records:", len(df))

print("\nColumns:")
print(list(df.columns))


print("\n===== SAMPLE DATA =====")

print(
    df[["trainNumber", "recordedAt", "delayMinutes", "previousDelay", "futureDelay15"]]
    .head(10)
    .to_string(index=False)
)


print("\nDataset saved as: clean_train_dataset.csv")
