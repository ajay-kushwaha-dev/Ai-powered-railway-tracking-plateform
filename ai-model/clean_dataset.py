import pandas as pd

INPUT_FILE = "train_dataset.csv"
OUTPUT_FILE = "clean_train_dataset.csv"

df = pd.read_csv(INPUT_FILE)

# Remove accidental spaces from column names
df.columns = df.columns.str.strip()

# Remove duplicate records
df = df.drop_duplicates()

# Convert recordedAt to datetime
df["recordedAt"] = pd.to_datetime(df["recordedAt"])

# Sort records by train and time
df = df.sort_values(
    ["trainNumber", "recordedAt"]
    ).reset_index(drop=True)

# Speed is currently unavailable from the API,
# so don't use it for ML training.
df = df.drop(columns=["speedKmph"])

# Create previous delay for each train
df["previousDelay"] = (
    df.groupby("trainNumber")["delayMinutes"]
      .shift(1)
)

# Create future delay — this will be our prediction target
df["futureDelay"] = (
    df.groupby("trainNumber")["delayMinutes"]
      .shift(-1)
 )

# Remove rows where future delay is unavailable
df = df.dropna(subset=["previousDelay", "futureDelay"])

# Convert to integer
df["previousDelay"] = df["previousDelay"].astype(int)
df["futureDelay"] = df["futureDelay"].astype(int)

df.to_csv(OUTPUT_FILE, index=False)

print("===== CLEAN DATASET =====")
print("Records:", len(df))
print("Columns:", df.columns.tolist())

print("\n===== SAMPLE =====")
print(df.head(10))

print("\nDataset saved as:", OUTPUT_FILE)