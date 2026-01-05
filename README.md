# 🛡️ Güvenli Seyahat Platformu (SafeTravel)

Modern, güvenli ve kullanıcı dostu bir seyahat güvenlik platformu. Türkiye'de seyahat eden kullanıcıların güvenlik durumlarını paylaşmasına, harita üzerinde olayları görüntülemesine ve AI destekli seyahat asistanından yardım almasına olanak tanır.

<div align="center">

![SafeTravel](https://img.shields.io/badge/SafeTravel-Platform-blue)
![React](https://img.shields.io/badge/React-19.2.0-61DAFB?logo=react)
![Django](https://img.shields.io/badge/Django-5.2.8-092E20?logo=django)
![TypeScript](https://img.shields.io/badge/TypeScript-5.8.2-3178C6?logo=typescript)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-4.1.18-38B2AC?logo=tailwind-css)

</div>

## 📋 İçindekiler

- [Özellikler](#-özellikler)
- [Teknoloji Stack](#-teknoloji-stack)
- [Kurulum](#-kurulum)
- [Kullanım](#-kullanım)
- [API Dokümantasyonu](#-api-dokümantasyonu)
- [Proje Yapısı](#-proje-yapısı)
- [Renk Paleti](#-renk-paleti)
- [Katkıda Bulunma](#-katkıda-bulunma)
- [Lisans](#-lisans)

## ✨ Özellikler

### 🗺️ Harita Tabanlı Olay Yönetimi
- **İnteraktif Harita**: Leaflet.js ile güçlendirilmiş harita görünümü
- **Gerçek Zamanlı Konum**: Kullanıcının mevcut konumunu otomatik algılama
- **Olay İşaretleme**: Harita üzerinde tıklayarak olay bildirimi
- **Kategori Bazlı Filtreleme**: Güvenlik, Tavsiye ve Diğer kategorileri

### 🤖 AI Destekli Seyahat Asistanı
- **Gemini AI Entegrasyonu**: Google Gemini API ile akıllı asistan
- **Doğal Dil İşleme**: Metin analizi ve otomatik şiddet seviyesi belirleme
- **Konum Bazlı Öneriler**: Kullanıcı konumuna göre özelleştirilmiş yanıtlar
- **Grounding Links**: Kaynak bağlantıları ile güvenilir bilgi

### 📱 Modern Kullanıcı Arayüzü
- **Responsive Tasarım**: Mobil ve masaüstü uyumlu
- **Kurumsal Renk Paleti**: Profesyonel ve göz yormayan tasarım
- **Gerçek Zamanlı Güncellemeler**: Canlı veri akışı
- **Kullanıcı Dostu**: Sezgisel ve kolay kullanım

### 🚨 Acil Durum Desteği
- **Hızlı Erişim Butonları**: Polis (155), Sağlık (112), İtfaiye (110)
- **Tek Tıkla Arama**: Acil durum numaralarına doğrudan erişim

## 🛠️ Teknoloji Stack

### Frontend
- **React 19.2.0** - Modern UI framework
- **TypeScript 5.8.2** - Tip güvenliği
- **Vite 6.2.0** - Hızlı build tool
- **Tailwind CSS 4.1.18** - Utility-first CSS framework
- **Leaflet.js** - İnteraktif harita kütüphanesi
- **Lucide React** - Modern icon seti
- **Google Gemini AI** - AI asistan entegrasyonu

### Backend
- **Django 5.2.8** - Python web framework
- **Django REST Framework 3.16.1** - RESTful API
- **MySQL** - Veritabanı (SQLite fallback)
- **django-cors-headers 4.9.0** - CORS yönetimi
- **python-dotenv 1.0.1** - Ortam değişkenleri yönetimi

## 🚀 Kurulum

### Ön Gereksinimler

- **Node.js** (v20.18.0 veya üzeri)
- **Python** (3.10 veya üzeri)
- **MySQL** (opsiyonel, SQLite varsayılan olarak kullanılır)
- **npm** veya **yarn**

### 1. Projeyi Klonlayın

```bash
git clone <repository-url>
cd SafeTravel
```

### 2. Frontend Kurulumu

```bash
# Bağımlılıkları yükleyin
npm install

# Ortam değişkenlerini ayarlayın
cp env.example .env

# .env dosyasını düzenleyin ve Gemini API anahtarınızı ekleyin
# VITE_GEMINI_API_KEY=your-api-key-here
# VITE_API_BASE_URL=http://localhost:8000/api
```

### 3. Backend Kurulumu

```bash
# Virtual environment oluşturun
cd backend
python -m venv venv

# Virtual environment'ı aktifleştirin
# Windows:
venv\Scripts\activate
# Linux/Mac:
source venv/bin/activate

# Bağımlılıkları yükleyin
pip install -r requirements.txt

# Ortam değişkenlerini ayarlayın (opsiyonel - MySQL için)
# .env dosyası oluşturun ve veritabanı bilgilerinizi ekleyin
# DB_NAME=safetravel
# DB_USER=root
# DB_PASSWORD=your-password
# DB_HOST=127.0.0.1
# DB_PORT=3306
```

### 4. Veritabanı Migrasyonları

```bash
# Backend dizininde
python manage.py migrate
```

### 5. Sunucuları Başlatın

**Terminal 1 - Backend:**
```bash
cd backend
python manage.py runserver
```

**Terminal 2 - Frontend:**
```bash
npm run dev
```

## 📖 Kullanım

### Uygulamaya Erişim

- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:8000/api
- **Admin Panel**: http://localhost:8000/admin

### Temel İşlemler

1. **Konum İzni**: Tarayıcıdan konum izni verin
2. **Olay Bildirimi**: 
   - Haritada bir noktaya tıklayın veya "Mevcut konumumu kullan" butonuna basın
   - Olay detaylarını yazın
   - Kategori seçin
   - AI otomatik olarak şiddet seviyesini belirler
3. **AI Asistanı**: Sol alttaki "Destek Asistanı" butonuna tıklayarak sorularınızı sorun
4. **Acil Durum**: Üst menüdeki acil durum butonlarına tıklayarak doğrudan arama yapın

## 🔌 API Dokümantasyonu

### Endpoints

#### Raporları Listele
```
GET /api/reports/
```

**Yanıt:**
```json
[
  {
    "id": 1,
    "title": "Güvenli bölge",
    "description": "Bu bölge güvenli",
    "category": "TAVSIYE",
    "severity": "SAFE",
    "latitude": "41.008200",
    "longitude": "28.978400",
    "author_name": "Anonim Gezgin",
    "status": "PUBLISHED",
    "created_at": "2024-01-01T12:00:00Z"
  }
]
```

#### Yeni Rapor Oluştur
```
POST /api/reports/
```

**İstek Gövdesi:**
```json
{
  "title": "Olay başlığı",
  "description": "Olay açıklaması",
  "category": "GUVENLIK",
  "severity": "MEDIUM",
  "latitude": 41.008200,
  "longitude": 28.978400,
  "author_name": "Kullanıcı Adı"
}
```

**Yanıt:** Oluşturulan rapor nesnesi

### Kategoriler
- `TAVSIYE` - Tavsiye
- `GUVENLIK` - Güvenlik
- `DIGER` - Diğer

### Şiddet Seviyeleri
- `SAFE` - Güvenli
- `LOW` - Düşük
- `MEDIUM` - Orta
- `HIGH` - Yüksek

## 📁 Proje Yapısı

```
SafeTravel/
├── backend/                 # Django backend
│   ├── backend/            # Django proje ayarları
│   │   ├── settings.py     # Ana ayar dosyası
│   │   └── urls.py        # URL yapılandırması
│   ├── reports/            # Reports uygulaması
│   │   ├── models.py       # Veritabanı modelleri
│   │   ├── views.py        # API view'ları
│   │   ├── serializers.py  # DRF serializers
│   │   └── urls.py         # API URL'leri
│   ├── manage.py           # Django yönetim scripti
│   └── requirements.txt    # Python bağımlılıkları
├── components/              # React componentleri
│   ├── AddReportModal.tsx  # Olay bildirim modalı
│   └── MapView.tsx         # Harita görünümü
├── services/                # Servis katmanı
│   ├── api.ts              # Backend API client
│   └── geminiService.ts    # Gemini AI servisi
├── types.ts                # TypeScript tip tanımları
├── constants.ts            # Sabitler
├── App.tsx                 # Ana uygulama componenti
├── index.tsx               # Giriş noktası
├── vite.config.ts          # Vite yapılandırması
├── tailwind.config.js      # Tailwind CSS yapılandırması
├── package.json            # Node.js bağımlılıkları
└── README.md               # Bu dosya
```

## 🎨 Renk Paleti

Platform, kurumsal ve profesyonel bir görünüm için özel bir renk paleti kullanır:

- **Primary**: `#2563EB` - Ana renk, butonlar, vurgular
- **Primary Soft**: `#EFF6FF` - Kart arka planları, bilgi kutuları
- **Accent**: `#22C55E` - Aktif konum, başarı durumları
- **Background**: `#F8FAFC` - Ana arka plan
- **Card**: `#FFFFFF` - Kart arka planları
- **Text Title**: `#0F172A` - Başlık metinleri
- **Text Body**: `#334155` - Gövde metinleri
- **Border**: `#E2E8F0` - Kenarlık rengi

## 🔧 Geliştirme

### Build

```bash
# Production build
npm run build

# Preview production build
npm run preview
```

### Veritabanı Yönetimi

```bash
# Yeni migration oluştur
python manage.py makemigrations

# Migration'ları uygula
python manage.py migrate

# Admin kullanıcısı oluştur
python manage.py createsuperuser
```

## 🐛 Bilinen Sorunlar

- MySQL bağlantısı için `mysqlclient` paketi Windows'ta ek kurulum gerektirebilir
- Konum izni reddedildiğinde varsayılan konum (İstanbul) kullanılır

## 📝 Lisans

Bu proje özel bir projedir. Tüm hakları saklıdır.

## 👥 Katkıda Bulunma

1. Fork edin
2. Feature branch oluşturun (`git checkout -b feature/AmazingFeature`)
3. Commit edin (`git commit -m 'Add some AmazingFeature'`)
4. Push edin (`git push origin feature/AmazingFeature`)
5. Pull Request açın

## 📞 İletişim

Sorularınız veya önerileriniz için issue açabilirsiniz.

---

<div align="center">

**Güvenli Seyahatler! 🛡️✈️**

Made with ❤️ using React, Django, and AI

</div>
