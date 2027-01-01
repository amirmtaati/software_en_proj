<div dir="rtl" lang="fa">

# رابط کاربری مطب

برای اجرای کامل در ویندوز، [راهنمای نصب و اجرا](../docs/windows-fa.md) را بخوانید. برای اجرای رابط به‌تنهایی، ابتدا مطمئن شوید که [سرور محلی](http://127.0.0.1:8000/api/branding/) پاسخ می‌دهد. سپس از داخل پوشهٔ `frontend` در PowerShell اجرا کنید.

</div>

```powershell
npm.cmd install --no-package-lock --no-audit --no-fund
npm.cmd run dev -- --host 127.0.0.1 --port 5173 --strictPort
```

<div dir="rtl" lang="fa">

[صفحهٔ ورود](http://127.0.0.1:5173/login) را باز کنید. [کلاینت](src/api/client.ts) به‌صورت پیش‌فرض به `http://127.0.0.1:8000/api` متصل می‌شود. در ساخت Docker، مقدار `VITE_API_URL` برابر `/api` است.

برای بررسی کد، فرمان `npm.cmd run lint` و برای بررسی TypeScript و ساخت خروجی در پوشهٔ `dist` فرمان `npm.cmd run build` را اجرا کنید. نسخه‌های قفل‌شده در `bun.lock` برای ساخت با Bun استفاده می‌شوند. npm ممکن است نسخه‌های سازگار دیگری نصب کند.

</div>
