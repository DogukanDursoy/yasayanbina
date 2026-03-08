const mongoose = require('mongoose');
const User = require('../models/User');
const bcrypt = require('bcryptjs');
require('dotenv').config();

const MONGO_URI = process.env.MONGO_URI || "mongodb://localhost:27017/yasayanbina";

// Kullanılabilecek ilgi alanları listesi (activityMap.js'deki kategorilere göre)
const availableInterests = [
  'bahçecilik',
  'sürdürülebilirlik',
  'tarım',
  'teknoloji',
  'doğa yürüyüşü',
  'yemek yapma',
  'geri dönüşüm',
  'yenilenebilir enerji',
  'organik tarım',
  'su koruma',
  'permakültür',
  'iklim eylemi',
  'biyoçeşitlilik',
  'sürdürülebilir yapı',
  'sıfır atık'
];

// Rastgele ilgi alanları seç (2-5 arası)
function getRandomInterests() {
  const interestCount = Math.floor(Math.random() * 4) + 2; // 2-5 arası
  const shuffled = [...availableInterests].sort(() => 0.5 - Math.random());
  return shuffled.slice(0, interestCount);
}

// Örnek kullanıcılar
const users = [
  {
    name: 'Hera',
    surname: 'Takımı',
    email: 'hera@hera.com',
    password: '123',
    ecopuan: 120,
    interests: ['bahçecilik', 'sürdürülebilirlik', 'tarım']
  },
  {
    name: 'Ayşe',
    surname: 'Demir',
    email: 'ayse@example.com',
    password: 'Password123',
    ecopuan: 85,
    interests: ['sürdürülebilirlik', 'doğa yürüyüşü', 'yemek yapma']
  },
  {
    name: 'Mehmet',
    surname: 'Kaya',
    email: 'mehmet@example.com',
    password: 'Password123',
    ecopuan: 150,
    interests: ['teknoloji', 'tarım', 'yenilenebilir enerji']
  },
  {
    name: 'Zeynep',
    surname: 'Şahin',
    email: 'zeynep@example.com',
    password: 'Password123',
    ecopuan: 200,
    interests: ['yemek yapma', 'bahçecilik', 'sıfır atık']
  },
  {
    name: 'Mustafa',
    surname: 'Öztürk',
    email: 'mustafa@example.com',
    password: 'Password123',
    ecopuan: 75,
    interests: ['doğa yürüyüşü', 'iklim eylemi', 'sürdürülebilirlik']
  },
  {
    name: 'Elif',
    surname: 'Yıldız',
    email: 'elif@example.com',
    password: 'Password123',
    ecopuan: 110,
    interests: ['permakültür', 'organik tarım', 'bahçecilik']
  },
  {
    name: 'Can',
    surname: 'Aksoy',
    email: 'can@example.com',
    password: 'Password123',
    ecopuan: 90,
    interests: ['teknoloji', 'yenilenebilir enerji', 'sürdürülebilir yapı']
  },
  {
    name: 'Selin',
    surname: 'Koç',
    email: 'selin@example.com',
    password: 'Password123',
    ecopuan: 180,
    interests: ['biyoçeşitlilik', 'sürdürülebilirlik', 'su koruma']
  },
  {
    name: 'Burak',
    surname: 'Aydın',
    email: 'burak@example.com',
    password: 'Password123',
    ecopuan: 135,
    interests: ['tarım', 'permakültür', 'organik tarım']
  },
  {
    name: 'Deniz',
    surname: 'Çelik',
    email: 'deniz@example.com',
    password: 'Password123',
    ecopuan: 95,
    interests: ['sıfır atık', 'yemek yapma', 'geri dönüşüm']
  }
];

// Rastgele 10 kullanıcı daha ekle
for (let i = 0; i < 10; i++) {
  const randomName = `User${i + 1}`;
  users.push({
    name: randomName,
    surname: `Surname${i + 1}`,
    email: `${randomName.toLowerCase()}@example.com`,
    password: 'Password123',
    ecopuan: Math.floor(Math.random() * 200) + 50,
    interests: getRandomInterests()
  });
}

// Veritabanına kullanıcıları ekle
async function seedUsers() {
  try {
    // Veritabanı bağlantısı
    await mongoose.connect(MONGO_URI);
    console.log('MongoDB bağlantısı başarılı.');

    // Mevcut tüm kullanıcıları temizle
    await User.deleteMany({});
    console.log('Eski kullanıcılar silindi.');

    // Şifreleri hash'le ve kullanıcıları ekle
    const hashedUsers = await Promise.all(
      users.map(async (user) => {
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(user.password, salt);
        return { ...user, password: hashedPassword };
      })
    );

    // Kullanıcıları veritabanına ekle
    const createdUsers = await User.insertMany(hashedUsers);
    console.log(`${createdUsers.length} kullanıcı başarıyla eklendi.`);

    // Eşleşme istatistikleri
    console.log('\nKullanıcı Eşleşme Potansiyeli İstatistikleri:');
    for (let i = 0; i < createdUsers.length; i++) {
      for (let j = i + 1; j < createdUsers.length; j++) {
        const user1 = createdUsers[i];
        const user2 = createdUsers[j];
        
        // Ortak ilgi alanlarını bul
        const sharedInterests = user1.interests.filter(interest => 
          user2.interests.includes(interest)
        );
        
        if (sharedInterests.length > 0) {
          console.log(`${user1.name} ve ${user2.name}: ${sharedInterests.length} ortak ilgi alanı (${sharedInterests.join(', ')})`);
        }
      }
    }

    mongoose.connection.close();
    console.log('Veritabanı bağlantısı kapatıldı.');
  } catch (error) {
    console.error('Hata:', error);
    mongoose.connection.close();
  }
}

// Seed işlemini başlat
seedUsers();