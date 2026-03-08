import pandas as pd
import numpy as np

# Sentinel for reproducibility
np.random.seed(42)

# Number of samples
n = 50

# Generate features
hava_sicakligi = np.random.randint(15, 43, n)
toprak_tipi    = np.random.choice([0, 1, 2], n)
ruzgar_hizi    = np.round(np.random.uniform(0.5, 15, n), 1)
nem_orani      = np.random.randint(10, 86, n)

# Yeni: günün saati (0–23)
saat = np.random.randint(0, 24, n)

# Zaman kategorisi: 0=Sabah(5–11), 1=Öğle(12–17), 2=Gece/ErkenSabah(0–4,18–23)
gun_saati = np.where((saat >= 5) & (saat <= 11), 0,
             np.where((saat >= 12) & (saat <= 17), 1, 2))

arazi_alan_m2 = np.random.randint(100, 3001, n)
bitki_sayisi  = np.random.randint(10, 601, n)
sulama_sekli  = np.random.choice([0, 1], n)

# Buharlaşma çarpanı: Öğle vakti daha fazla
evap_factor = np.where(gun_saati == 1, 1.3,
               np.where(gun_saati == 0, 1.0, 0.8))

# su_miktari hesabı (litre)
su_miktari = (
    bitki_sayisi * 0.08 +
    arazi_alan_m2 * 0.01 +
    (hava_sicakligi - nem_orani * 0.05) * evap_factor +
    ruzgar_hizi * 0.5 +
    sulama_sekli * 3 +
    np.where(toprak_tipi == 0, 4, 0) -
    np.where(nem_orani > 60, 5, 0)
)
su_miktari = np.round(su_miktari, 1)

# DataFrame oluştur
df = pd.DataFrame({
    "saat": saat,
    "gun_saati": gun_saati,
    "hava_sicakligi": hava_sicakligi,
    "toprak_tipi": toprak_tipi,
    "rüzgar_hizi": ruzgar_hizi,
    "nem_orani": nem_orani,
    "arazi_alan_m2": arazi_alan_m2,
    "bitki_sayisi": bitki_sayisi,
    "sulama_sekli": sulama_sekli,
    "su_miktari": su_miktari
})

# Dilersen CSV’ye kaydet:
df.to_csv("sulama_data_with_hour.csv", index=False)

# Önizleme
print(df.head(10))
