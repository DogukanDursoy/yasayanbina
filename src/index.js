require("dotenv").config();
const express = require("express");

const mongoose = require("mongoose");

const cors = require("cors");
const mlModel = require("./model");

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 5000;

const MONGO_URI = process.env.MONGO_URI || "mongodb://localhost:27017/mydatabase";

app.get("/", (req, res) => {
    res.send("Hello, World!");
});


app.post("/predict", (req, res) => {
    const {
        hava_sicakligi,
        toprak_tipi,
        ruzgar_hizi,
        nem_orani,
        gun_saati,
        arazi_alan_m2,
        bitki_sayisi,
        sulama_sekli
    } = req.body;

    if (hava_sicakligi == undefined || toprak_tipi == undefined || ruzgar_hizi == undefined || nem_orani == undefined || gun_saati == undefined || arazi_alan_m2 == undefined || bitki_sayisi == undefined || sulama_sekli == undefined) {
        return res.status(400).json({ hata: "Tüm alanlar zorunludur." });
    }

    mlModel.predict(req, res);
});

app.post("/feedback", (req, res) => {
    mlModel.processFeedback(req, res);
});

const matchRoutes = require('./routes/matchRoutes');
app.use('/match', matchRoutes);

const ecoActivityRoutes = require('./routes/ecoActivityRoutes');
app.use('/eco-activities', ecoActivityRoutes);

const achievementRoutes = require('./routes/achievementRoutes');
app.use('/achievements', achievementRoutes);


const userRoutes = require('./routes/userRoutes');
app.use('/users', userRoutes);

mongoose.connect(MONGO_URI)
    .then(() => {
        console.log("MongoDB connected successfully");

        app.listen(PORT, () => {
            console.log(`Server is running on port ${PORT}`);
        });
    })
    .catch((error) => {
        console.error("MongoDB connection error:", error);
    });