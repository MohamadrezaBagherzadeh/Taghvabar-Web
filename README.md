# TaghvabarTransport (Next.js App Router)

سامانه یکپارچه صدور و مدیریت بارنامه موسسه حمل و نقل **تقوابار ایرانیان** مبتنی بر **Next.js (App Router)**، **TypeScript** و **Tailwind CSS v4**.

## ساختار پوشه‌بندی پروژه

```text
├── public/assets/
│   ├── fonts/                 # فونت‌های مصرفی Vazirmatn (5 وزن کاربردی)
│   └── icons/                 # تصاویر و آیکون‌های مصرفی (مهر، واترمارک، فاوایکون)
├── data/                      # مسیر پیش‌فرض فایل دیتابیس SQLite (taghvabar.db)
└── src/
    ├── app/                   # صفحات App Router، استایل سراسری و API Route
    ├── components/
    │   ├── auth/              # دیالوگ ورود و راه‌اندازی مدیر اولیه
    │   ├── layout/            # پوسته اصلی برنامه، منوی دسکتاپ و نوار موبایل
    │   ├── ui/                # اجزای عمومی (آیکون‌ها، پلاک خودرو، مودال تایید، Toast)
    │   └── features/          # ماژول‌های عملیاتی به‌تفکیک بخش
    │       ├── waybills/      # صدور، آرشیو و پیش‌نمایش/چاپ A5 افقی بارنامه
    │       ├── senders/       # مدیریت فرستندگان
    │       ├── receivers/     # مدیریت گیرندگان
    │       ├── drivers/       # مدیریت رانندگان و ناوگان
    │       └── users/         # مدیریت کاربران و سطوح دسترسی
    ├── lib/
    │   ├── api/               # کلاینت ارتباط با API
    │   ├── server/            # لایه احراز هویت و ذخیره‌سازی سرور
    │   └── utils/             # توابع کمکی تاریخ شمسی، اعداد و پلاک
    └── types/                 # تایپ‌ها و ثابت‌های مشترک برنامه
```

## راه‌اندازی محلی

```bash
npm install
npm run dev
```

برنامه روی آدرس `http://localhost:3000` اجرا می‌شود.

## ساخت نسخه نهایی (Production)

```bash
npm run build
npm run start
```

## متغیرهای محیطی (`.env`)

می‌توانید فایل `.env` را بر اساس `.env.example` تنظیم کنید:

- `SQLITE_DB_PATH` (مسیر فایل دیتابیس SQLite روی دیسک؛ مقدار پیش‌فرض: `./data/taghvabar.db`)
- `ADMIN_USERNAME` (نام کاربری مدیر پیش‌فرض در صورت استفاده از تنظیم محیطی)
- `ADMIN_PASSWORD` (رمز عبور مدیر در محیط عملیاتی)
- `AUTH_SECRET` (کلید امضای نشست؛ در صورت نبود، کلید امن تصادفی در جدول تنظیمات دیتابیس ذخیره می‌شود)

## اجرا روی Docker با مسیر دیتابیس روی هارد

فایل‌های `Dockerfile` (مبتنی بر `node:22-bookworm-slim` — دبیان سبک و هم‌خانواده با اوبونتو با پایداری کامل برای `better-sqlite3`)، `.dockerignore` و `docker-compose.yml` در ریشه پروژه آماده است.

### روش سریع (Docker Compose)

```bash
mkdir -p ./data
sudo chown -R 1000:1000 ./data   # روی سرور لینوکس/اوبونتو
docker compose up -d --build
```

### روش مستقیم (Docker CLI)

```bash
docker build -t taghvabar-transport:1.3.6 .

mkdir -p /path/on/host/taghvabar-data
sudo chown -R 1000:1000 /path/on/host/taghvabar-data

docker run -d \
  --name taghvabar-transport \
  --restart unless-stopped \
  -p 3000:3000 \
  -v /path/on/host/taghvabar-data:/app/data \
  -e SQLITE_DB_PATH=/app/data/taghvabar.db \
  taghvabar-transport:1.3.6
```
