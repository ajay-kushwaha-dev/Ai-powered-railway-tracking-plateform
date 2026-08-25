import requests
import pandas as pd

API_URL = "http://localhost:8080/api/railway/dataset"

response = requests.get(API_URL)

if response.status_code != 200:
    print("API Error:", response.status_code)
    exit()

data = response.json()

df= pd.DataFrame(data)

columns = [
            "trainNumber",
                "trainName",
                    "currentStation",
                        "nextStation",
                            "delayMinutes",
                                "speedKmph",
                                    "status",
                                        "recordedAt"
                                        ]

df = df[[column for column in columns if column in df.columns]]

df.to_csv("train_dataset.csv", index=False)

print("Dataset created successfully!")
print("Total records:", len(df))
print(df.head())