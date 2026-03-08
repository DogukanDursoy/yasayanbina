# tahmin.py

import sys
import pandas as pd
import joblib

# Girdi değerlerini argv'den al
args = sys.argv[1:]
if len(args) != 8:
    print("HATA: 8 girdi bekleniyor.")
    sys.exit(1)

try:
    X_new = pd.DataFrame([{
        "hava_sicakligi": float(args[0]),
        "toprak_tipi": int(args[1]),
        "rüzgar_hizi": float(args[2]),
        "nem_orani": float(args[3]),
        "gun_saati": int(args[4]),
        "arazi_alan_m2": float(args[5]),
        "bitki_sayisi": int(args[6]),
        "sulama_sekli": int(args[7])
    }])

    model = joblib.load("su_ai_model.pkl")
    prediction = model.predict(X_new)[0]
    print(round(float(prediction), 2))  # stdout'a sadece sonucu yaz

except Exception as e:
    print(f"HATA: {e}")
    sys.exit(1)
