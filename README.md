# سیستم مدیریت مطب دندانپزشکی

این پروژه یک نرم‌افزار مدیریت مطب دندانپزشکی است که برای درس مهندسی نرم‌افزار طراحی شده است.

## ویژگی‌ها
- مدیریت بیماران (CRUD)
- مدیریت نوبت‌ها
- ثبت سوابق درمان
- داشبورد آماری
- رابط کاربری فارسی و راست‌چین (RTL)

## تکنولوژی‌ها
- **Backend**: Django + Django REST Framework
- **Frontend**: React + Vite + TypeScript + Tailwind CSS + shadcn/ui

## نحوه اجرا

### ۱. Backend
```bash
cd backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
python manage.py migrate
python manage.py seed
python manage.py runserver
```

### ۲. Frontend
```bash
cd frontend
pnpm install
pnpm run dev
```

### اطلاعات ورود پیش‌فرض
- **نام کاربری**: `doctor`
- **رمز عبور**: `doctor123`
