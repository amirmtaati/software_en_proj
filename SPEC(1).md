# SPEC.md — Dental Clinic Management System (Student Project)

## 1. Project Overview

A simple, single-user web application for managing a small dental clinic.  
Built as a university Software Engineering course project.

**Core constraints (non-negotiable):**
- Only **one doctor** exists in the system (the logged-in user).
- Single role only: **Admin** (the doctor).
- No multi-user, no receptionist, no patient portal, no roles hierarchy.
- Interface and all text must be in **Farsi (Persian)** and fully **RTL**.
- Limited scope suitable for a student project (no over-engineering).

## 2. Tech Stack

| Layer       | Technology                          |
|-------------|-------------------------------------|
| Frontend    | React.js (Vite) + TypeScript        |
| UI          | shadcn/ui + Tailwind CSS            |
| Backend     | Django (Python) + Django REST Framework |
| Database    | SQLite                              |
| Auth        | Simple session / JWT (single user)  |
| Language    | Farsi + RTL support                 |

## 3. Functional Requirements (Limited Scope)

### 3.1 Authentication
- Single login page.
- Hard-coded or seeded credentials for the only doctor (username + password).
- After login → redirect to dashboard.
- Logout button.

### 3.2 Dashboard
- Simple overview cards (in Farsi):
  - تعداد بیماران امروز
  - تعداد نوبت‌های امروز
  - تعداد نوبت‌های فردا
  - درآمد امروز (optional simple total)
- List of today’s appointments (quick view).

### 3.3 Patients (بیماران)
- List of patients (search by name or phone).
- Add new patient.
- Edit patient.
- View patient details (basic info + history of visits).
- Soft delete or just mark as inactive (keep it simple).

**Patient fields (minimum):**
- نام و نام خانوادگی
- شماره تماس
- تاریخ تولد (optional)
- جنسیت
- آدرس (optional)
- توضیحات / سابقه پزشکی مختصر
- تاریخ ثبت

### 3.4 Appointments (نوبت‌ها)
- Calendar or list view of appointments (simple list + filter by date is enough).
- Create new appointment:
  - Select patient
  - Date & time
  - Type of service (simple dropdown: معاینه، جرم‌گیری، ترمیم، عصب‌کشی، جراحی، سایر)
  - Notes
  - Status: scheduled / completed / cancelled
- Edit / cancel appointment.
- Mark as completed.

### 3.5 Treatments / Visits (سوابق درمان)
- When an appointment is completed, doctor can add treatment notes.
- Simple treatment record linked to patient + appointment:
  - شرح درمان
  - هزینه
  - تاریخ
- View treatment history per patient.

### 3.6 Simple Reports (optional but recommended)
- Number of patients this month
- Number of completed appointments this month
- Total income this month (sum of treatment costs)

## 4. Non-Functional Requirements

- Fully **RTL** layout.
- All UI text, labels, buttons, error messages, validation messages in **Farsi**.
- Clean, modern UI using shadcn/ui components.
- Responsive enough for desktop (mobile is bonus, not required).
- Simple and readable code (this is a student project).
- SQLite file-based database (no PostgreSQL/MySQL needed).

## 5. Out of Scope (Do NOT implement)

- Multiple doctors or staff accounts
- Role-based access control
- Patient self-service portal
- Online booking
- SMS / email notifications
- Inventory / pharmacy
- Advanced analytics or charts
- Payment gateway
- File uploads (X-rays, documents)
- Multi-language support
- Complex calendar with drag & drop

## 6. Data Models (Suggested)

### User (only one)
- username, password, full_name

### Patient
- first_name, last_name, phone, gender, birth_date, address, notes, created_at

### Appointment
- patient (FK)
- date, time
- service_type
- status (scheduled / completed / cancelled)
- notes
- created_at

### Treatment
- patient (FK)
- appointment (FK, optional)
- description
- cost
- date

## 7. UI / UX Guidelines

- Use shadcn/ui components (Button, Input, Table, Dialog, Select, Card, Badge, etc.).
- Persian font (Vazirmatn or similar recommended).
- Consistent RTL direction on `<html dir="rtl">`.
- Clean dashboard with cards.
- Tables for lists with search + pagination (simple).
- Forms inside Dialogs or dedicated pages.
- Loading states and simple error handling.

## 8. Success Criteria

The project is considered complete when:
1. Doctor can log in.
2. Can manage patients (CRUD).
3. Can create and manage appointments.
4. Can record treatments and see history.
5. Dashboard shows basic today’s stats.
6. Entire application is in Farsi and RTL.
7. Code is clean and runnable with `npm run dev` + `python manage.py runserver`.

---

**This is a student project.** Keep features minimal, code readable, and avoid unnecessary complexity.