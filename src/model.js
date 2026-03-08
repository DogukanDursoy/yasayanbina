const User = require('./models/User');
const IrrigationFeedback = require('./models/IrrigationFeedback');

async function addIrrigationPoints(userId, waterSaved) {
    if (!userId) return;
    
    // 10 litre su tasarrufu = 1 ecopuan
    const POINTS_PER_10L_SAVED = 1;
    const pointsToAdd = Math.floor(waterSaved / 10) * POINTS_PER_10L_SAVED;
    
    if (pointsToAdd > 0) {
        await User.findByIdAndUpdate(
            userId,
            { $inc: { ecopuan: pointsToAdd } }
        );
    }
    
    return pointsToAdd;
}

function calculateWaterSavings(input, recommendedAmount) {
    // Önerilen miktarın %35 fazlasını alıp tasarruf edilen su miktarını hesapla 
    const standardAmount = recommendedAmount * 1.35;
    return Math.max(0, standardAmount - recommendedAmount);
}

// Kullanıcının geçmiş geri bildirimlerine göre ayarlama faktörü hesapla
async function getUserAdjustmentFactor(userId, params) {
    if (!userId) return 0;
    
    try {
        // Kullanıcının en son 5 feedbackini al
        const recentFeedbacks = await IrrigationFeedback.find({ userId })
            .sort({ createdAt: -1 })
            .limit(5);
        
        if (recentFeedbacks.length === 0) return 0;
        
        // Tüm ayarlama faktörlerinin ortalamasını hesapla
        const avgAdjustment = recentFeedbacks.reduce((sum, feedback) => 
            sum + feedback.adjustmentFactor, 0) / recentFeedbacks.length;
        
        return avgAdjustment;
    } catch (error) {
        console.error('Ayarlama faktörü hesaplama hatası:', error);
        return 0;
    }
}

async function predict(req, res) {
    const {
        hava_sicakligi,
        toprak_tipi,
        ruzgar_hizi,
        nem_orani,
        gun_saati,
        arazi_alan_m2,
        bitki_sayisi,
        sulama_sekli,
        userId
    } = req.body;

    const evap_factor = gun_saati == 1 ? 1.3 : 
                        (gun_saati == 0 ? 1.0 : 0.8);

    // Temel su miktarı hesaplama
    let miktar = (
        bitki_sayisi * 0.08 +
        arazi_alan_m2 * 0.01 +
        (hava_sicakligi - nem_orani * 0.05) * evap_factor +
        ruzgar_hizi * 0.5 +
        sulama_sekli * 3 +
        (toprak_tipi == 0 ? 4 : 0) -
        (nem_orani > 60 ? 5 : 0)
    );

    // Kullanıcıya özel ayarlama faktörünü uygula
    if (userId) {
        const adjustmentFactor = await getUserAdjustmentFactor(userId, req.body);
        miktar = miktar * (1 + adjustmentFactor);
    }

    // Negatif değeri engelle
    miktar = Math.max(0, miktar);
    
    // Sonuçları yuvarlama - daha okunaklı olması için
    miktar = Math.round(miktar * 10) / 10;

    const yorum = yorumUret(req.body, miktar);
    const waterSaved = calculateWaterSavings(req.body, miktar);

    let pointsAdded = 0;
    if (userId) {
        pointsAdded = await addIrrigationPoints(userId, waterSaved);
    }

    res.json({ 
        onerilen_su_miktari_litre: miktar, 
        yorum,
        tasarruf_edilen_su: waterSaved,
        kazanilan_ecopuan: pointsAdded,
        feedbackEnabled: !!userId // Sadece giriş yapmış kullanıcılar feedback verebilir
    });
};

function yorumUret(girdi, su) {
    const yorumlar = [];
    if (girdi.hava_sicakligi > 30) yorumlar.push("Yüksek sıcaklık nedeniyle buharlaşma artabilir.");
    if (girdi.ruzgar_hizi > 10) yorumlar.push("Rüzgâr hızı yüksek, bu da nem kaybını hızlandırır.");
    if (girdi.nem_orani < 35) yorumlar.push("Toprak nemi düşük, bitki strese girebilir.");
    if (girdi.toprak_tipi === 0) yorumlar.push("Kumlu toprak suyu hızlı geçirir, daha fazla sulama gerekebilir.");
    else if (girdi.toprak_tipi === 1) yorumlar.push("Killi toprak suyu iyi tutar, dikkatli sulama yapılmalı.");
    else yorumlar.push("Tınlı toprak dengelidir, önerilen miktar yeterli olacaktır.");
    yorumlar.push(`Önerilen su miktarı: ${su.toFixed(1)} litre.`);
    return yorumlar.join(' ');
}

// Kullanıcı geri bildirimi işleme fonksiyonu
async function processFeedback(req, res) {
    try {
        const { userId, params, recommendedAmount, feedback } = req.body;
        
        if (!userId || !feedback || !params) {
            return res.status(400).json({ error: 'Eksik bilgi' });
        }
        
        // Feedback tipine göre ayarlama faktörü hesapla
        let adjustmentFactor = 0;
        if (feedback === 'too_much') {
            adjustmentFactor = -0.1; // %10 azalt
        } else if (feedback === 'too_little') {
            adjustmentFactor = 0.1; // %10 artır
        }
        
        // Feedback'i kaydet
        const newFeedback = new IrrigationFeedback({
            userId,
            params,
            recommendedAmount,
            feedback,
            adjustmentFactor
        });
        
        await newFeedback.save();
        
        // Feedback için ek ecopuan ver
        await User.findByIdAndUpdate(
            userId,
            { $inc: { ecopuan: 2 } } // Her feedback için 2 puan
        );
        
        res.json({ 
            message: 'Geri bildiriminiz kaydedildi. Teşekkürler!',
            adjustmentFactor,
            ecopuanAdded: 2
        });
    } catch (error) {
        console.error('Feedback hatası:', error);
        res.status(500).json({ error: 'Geri bildirim kaydedilirken bir hata oluştu' });
    }
}

module.exports = {
    predict,
    processFeedback
};