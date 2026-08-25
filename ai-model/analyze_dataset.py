import pandas as pd

df = pd.read_csv("train_dataset.csv")

print("\n===== DATASET INFO =====")
print("Total records:", len(df))
print("Total columns:", len(df.columns))

print("\n===== COLUMNS =====")
print(df.columns.tolist())

print("\n===== MISSING VALUES =====")
print(df.isnull().sum())

print("\n===== TRAIN COUNT =====")
print(df["trainNumber"].value_counts())

print("\n===== DELAY STATISTICS =====")
print(df["delayMinutes"].describe())

print("\n===== SPEED STATISTICS =====")
print(df["speedKmph"].describe())

print("\n===== SAMPLE DATA =====")
print(df.head(10))