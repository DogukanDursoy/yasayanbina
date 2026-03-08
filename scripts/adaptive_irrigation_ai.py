# HERCORE Agriculture – Gelişmiş Su Miktarı ve Öneri Tahmini + FastAPI Servisi

import pandas as pd
import numpy as np
from sklearn.ensemble import RandomForestRegressor
import joblib
import os
from fastapi import FastAPI
from pydantic import BaseModel
from typing import Literal
import uvicorn
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Geliştirme sürecinde tüm kaynaklara izin verir
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Veritabanı dosyası
data_file = "veri_kayit.csv"

# Eğer dosya yoksa başlangıç verisini oluştur
if not os.path.exists(data_file):
    df = pd.DataFrame({
        "hava_sicakligi": [25, 30, 20, 28, 22],
        "toprak_tipi": [1, 2, 1, 2, 0],
        "rüzgar_hizi": [5, 12, 3, 10, 6],
        "nem_orani": [45, 30, 60, 35, 55],
        "gun_saati": [0, 1, 2, 1, 0],
        "arazi_alan_m2": [500, 1000, 750, 1200, 600],
        "bitki_sayisi": [50, 120, 80, 150, 65],
        "sulama_sekli": [0, 1, 0, 1, 0],
        "su_miktari": [15, 20, 10, 18, 12]
    })
    df.to_csv(data_file, index=False)
else:
    print("Veri dosyası mevcut, eğitim için kullanılacak.")
    df = pd.read_csv(data_file)

# Modeli eğit
features = [
    "hava_sicakligi", "toprak_tipi", "rüzgar_hizi", "nem_orani",
    "gun_saati", "arazi_alan_m2", "bitki_sayisi", "sulama_sekli"
]
X = df[features]
y = df["su_miktari"]
model = RandomForestRegressor(n_estimators=100)
model.fit(X, y)
joblib.dump(model, "su_ai_model.pkl")

# Girdi şeması
class SulamaGirdisi(BaseModel):
    hava_sicakligi: float
    toprak_tipi: Literal[0, 1, 2]  # 0: Kumlu, 1: Killi, 2: Tın
    rüzgar_hizi: float
    nem_orani: float
    gun_saati: Literal[0, 1, 2]  # 0: Sabah, 1: Öğle, 2: Akşam
    arazi_alan_m2: float
    bitki_sayisi: int
    sulama_sekli: Literal[0, 1]  # 0: Damıtma, 1: Fıskiye
class GeriBildirim(BaseModel):
    hava_sicakligi: float
    toprak_tipi: Literal[0, 1, 2]  # 0: Kumlu, 1: Killi, 2: Tın
    rüzgar_hizi: float
    nem_orani: float
    gun_saati: Literal[0, 1, 2]  # 0: Sabah, 1: Öğle, 2: Akşam
    arazi_alan_m2: float
    bitki_sayisi: int
    sulama_sekli: Literal[0, 1]  # 0: Damıtma, 1: Fıskiye
    su_miktari: float

# Açıklayıcı yorum fonksiyonu 
def yorum_uret(girdi, su):
    yorumlar = []
    if girdi.hava_sicakligi > 30:
        yorumlar.append("Yüksek sıcaklık nedeniyle buharlaşma artabilir.")
    if girdi.rüzgar_hizi > 10:
        yorumlar.append("Rüzgâr hızı yüksek, bu da nem kaybını hızlandırır.")
    if girdi.nem_orani < 35:
        yorumlar.append("Toprak nemi düşük, bitki strese girebilir.")
    if girdi.toprak_tipi == 0:
        yorumlar.append("Kumlu toprak suyu hızlı geçirir, daha fazla sulama gerekebilir.")
    elif girdi.toprak_tipi == 1:
        yorumlar.append("Killi toprak suyu iyi tutar, dikkatli sulama yapılmalı.")
    elif girdi.toprak_tipi == 2:
        yorumlar.append("Tınlı toprak dengelidir, önerilen miktar yeterli olacaktır.")
    yorumlar.append(f"Önerilen su miktarı: {round(su, 2)} litre.")
    return " ".join(yorumlar)

# Tahmin endpoint'i: Su miktarı öner + açıklama
@app.post("/su-onerisi")
def su_onerisi(girdi: SulamaGirdisi):
    model = joblib.load("su_ai_model.pkl")
    X_new = pd.DataFrame([girdi.dict()])
    miktar = model.predict(X_new)[0]
    yorum = yorum_uret(girdi, miktar)
    return {
        "onerilen_su_miktari_litre": round(float(miktar), 2),
        "yorum": yorum
    }




# Geri bildirim endpoint'i (kullanıcının verdiği miktarı veri setine ekler)
@app.post("/geri-bildirim")
def geri_bildirim(girdi: GeriBildirim):
    yeni_df = pd.DataFrame([{**girdi.dict(), "su_miktari": girdi.su_miktari}])
    mevcut_df = pd.read_csv(data_file)
    guncel_df = pd.concat([mevcut_df, yeni_df], ignore_index=True)
    guncel_df.to_csv(data_file, index=False)

    # Modeli yeniden eğit
    X = guncel_df[features]
    y = guncel_df["su_miktari"]
    model = RandomForestRegressor(n_estimators=100)
    model.fit(X, y)
    joblib.dump(model, "su_ai_model.pkl")
    return {"durum": "Model güncellendi"}

# API'yi çalıştırmak için: uvicorn script_adi:app --reload
