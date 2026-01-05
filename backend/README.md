## SafeTravel Django Backend

### 1. Kurulum
```
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
```

### 2. Ortam Değişkenleri
`env.example` dosyasını `.env` isimli yeni bir dosyaya kopyalayın ve MySQL bilgilerinizi doldurun:
```
DB_NAME=safetravel
DB_USER=root
DB_PASSWORD=your-password
DB_HOST=127.0.0.1
DB_PORT=3306
```

### 3. Migrasyonlar
```
python manage.py makemigrations
python manage.py migrate
```

### 4. Geliştirme Sunucusu
```
python manage.py runserver 0.0.0.0:8000
```

- API endpointleri `http://localhost:8000/api/reports/` altında hizmet verir.
- Admin paneli `http://localhost:8000/admin/` adresindedir (`createsuperuser` komutu ile kullanıcı oluşturun).

