import sys
import os
import joblib
import pandas as pd

# Script jis folder me hai, uska path nikal kar model load karein
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
MODEL_FILE = os.path.join(BASE_DIR, "railway_delay_model.pkl")

if not os.path.exists(MODEL_FILE):
    print(f"Error: Model file not found at {MODEL_FILE}")
    sys.exit(1)

model = joblib.load(MODEL_FILE)


def predict_delay(
            train_number,
                delay_minutes,
                    delay_lag1,
                        delay_lag2,
                            delay_lag3,
                                delay_change,
                                    delay_acceleration,
                                        rolling_delay,
                                            rolling_std,
                                                hour,
                                                    minute
                                                    ):
                                                        data = pd.DataFrame(
                                                                [
                                                                            {
                                                                                            "trainNumber": int(train_number),
                                                                                                            "delayMinutes": float(delay_minutes),
                                                                                                                            "delay_lag1": float(delay_lag1),
                                                                                                                                            "delay_lag2": float(delay_lag2),
                                                                                                                                                            "delay_lag3": float(delay_lag3),
                                                                                                                                                                            "delayChange": float(delay_change),
                                                                                                                                                                                            "delayAcceleration": float(delay_acceleration),
                                                                                                                                                                                                            "rollingDelay": float(rolling_delay),
                                                                                                                                                                                                                            "rollingStd": float(rolling_std),
                                                                                                                                                                                                                                            "hour": int(hour),
                                                                                                                                                                                                                                                            "minute": int(minute),
                                                                                                                                                                                                                                                                        }
                                                                                                                                                                                                                                                                                ]
                                                                                                                                                                                                                                                                                    )

                                                        prediction = model.predict(data)[0]
                                                        return round(float(prediction), 2)


if __name__ == "__main__":
                                                                                                                                                                                                                                                                                                if len(sys.argv) != 12:
                                                                                                                                                                                                                                                                                                    print(
                                                                                                                                                                                                                                                                                                                    "Usage: python3 predict.py "
                                                                                                                                                                                                                                                                                                                                "<trainNumber> <delayMinutes> <delay_lag1> <delay_lag2> <delay_lag3> "
                                                                                                                                                                                                                                                                                                                                            "<delayChange> <delayAcceleration> <rollingDelay> <rollingStd> <hour> <minute>"
                                                                                                                                                                                                                                                                                                                                                    )
                                                                                                                                                                                                                                                                                                    sys.exit(1)

    try:
        prediction = predict_delay(*sys.argv[1:])
        print(prediction)
    except Exception as e:
        print(f"Error: Prediction failed. Details: {e}")
        sys.exit(1)
                                                                                                                                                                                                                                                                                                                                                                        