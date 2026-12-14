# AGENT.md — Implementation Guide for Dental Clinic Management System

You are an AI coding agent tasked with building a **limited-scope dental clinic management system** for a university Software Engineering course project.

Follow the requirements in `SPEC.md` strictly. Do **not** expand the scope.

---

## 1. Project Goals (Read Carefully)

- Single-user system (only one doctor / admin).
- Full **Farsi (Persian)** interface + **RTL**.
- React (Vite + TypeScript) + Django + SQLite + shadcn/ui.
- Keep everything simple and suitable for a student project.

---

## 2. Project Structure (Recommended)

```
dental-clinic/
├── backend/                 # Django project
│   ├── manage.py
│   ├── config/              # settings, urls, etc.
│   ├── clinic/              # main app
│   │   ├── models.py
│   │   ├── serializers.py
│   │   ├── views.py
│   │   ├── urls.py
│   │   └── admin.py
│   └── requirements.txt
├── frontend/                # React + Vite + TypeScript
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── lib/
│   │   ├── hooks/
│   │   └── App.tsx
│   ├── package.json
│   └── ...
└── README.md
```

---

## 3. Backend Instructions (Django)

### 3.1 Setup
- Use Django + Django REST Framework.
- SQLite as database.
- CORS enabled for local development.
- Simple authentication (Token or Session — prefer TokenAuthentication for SPA).

### 3.2 Models (keep minimal)

```python
# Patient
class Patient(models.Model):
    first_name = models.CharField(...)
    last_name = models.CharField(...)
    phone = models.CharField(...)
    gender = models.CharField(choices=[('male', 'مرد'), ('female', 'زن')])
    birth_date = models.DateField(null=True, blank=True)
    address = models.TextField(blank=True)
    notes = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    is_active = models.BooleanField(default=True)

# Appointment
class Appointment(models.Model):
    STATUS_CHOICES = [
        ('scheduled', 'برنامه‌ریزی شده'),
        ('completed', 'انجام شده'),
        ('cancelled', 'لغو شده'),
    ]
    SERVICE_CHOICES = [
        ('checkup', 'معاینه'),
        ('cleaning', 'جرم‌گیری'),
        ('filling', 'ترمیم'),
        ('root_canal', 'عصب‌کشی'),
        ('surgery', 'جراحی'),
        ('other', 'سایر'),
    ]
    patient = models.ForeignKey(Patient, on_delete=models.CASCADE, related_name='appointments')
    date = models.DateField()
    time = models.TimeField()
    service_type = models.CharField(choices=SERVICE_CHOICES)
    status = models.CharField(choices=STATUS_CHOICES, default='scheduled')
    notes = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

# Treatment
class Treatment(models.Model):
    patient = models.ForeignKey(Patient, on_delete=models.CASCADE, related_name='treatments')
    appointment = models.ForeignKey(Appointment, on_delete=models.SET_NULL, null=True, blank=True)
    description = models.TextField()
    cost = models.DecimalField(max_digits=10, decimal_places=0)  # Rials or Toman
    date = models.DateField()
    created_at = models.DateTimeField(auto_now_add=True)
```

### 3.3 API Endpoints (keep simple)

- `POST /api/auth/login/`
- `POST /api/auth/logout/`
- `GET  /api/patients/` + search query param
- `POST /api/patients/`
- `GET  /api/patients/{id}/`
- `PUT  /api/patients/{id}/`
- `DELETE /api/patients/{id}/` (soft delete preferred)
- `GET  /api/appointments/` (filter by date)
- `POST /api/appointments/`
- `PUT  /api/appointments/{id}/`
- `GET  /api/treatments/`
- `POST /api/treatments/`
- `GET  /api/dashboard/stats/`  → today’s patients, appointments, tomorrow’s count, today’s income

### 3.4 Seed Data
- Create one superuser / doctor account in a management command or fixture.
- Optionally seed 3–5 sample patients and a few appointments.

---

## 4. Frontend Instructions (React + shadcn)

### 4.1 Setup
- Vite + React + TypeScript
- Tailwind CSS
- shadcn/ui (install needed components: button, input, table, dialog, select, card, badge, form, label, textarea, calendar if needed, etc.)
- React Router
- Axios or fetch for API calls
- Persian date handling (use `date-fns-jalali` or similar if needed, or keep Gregorian for simplicity)

### 4.2 RTL & Farsi
- Set `<html lang="fa" dir="rtl">`
- Use a good Persian font (Vazirmatn recommended via Google Fonts or local)
- All labels, buttons, placeholders, validation messages, table headers, empty states → **Farsi**
- Numbers can stay Western or use Persian digits (optional)

### 4.3 Pages / Routes
- `/login` — Login page
- `/` or `/dashboard` — Dashboard
- `/patients` — Patients list + search
- `/patients/new` or modal for create
- `/patients/:id` — Patient detail + treatment history
- `/appointments` — Appointments list (filter by date)
- Create/Edit appointment via Dialog or separate page

### 4.4 Key UI Patterns
- Use shadcn `Table` for lists
- Use `Dialog` for create/edit forms
- Use `Card` for dashboard stats
- Simple loading skeletons or spinners
- Toast notifications for success/error (shadcn toast or sonner)

### 4.5 Auth
- Store token in localStorage or memory
- Protected routes
- Redirect to login if not authenticated

---

## 5. Implementation Order (Follow This)

1. Backend: models → migrations → serializers → views → urls
2. Create seed data / superuser
3. Test APIs with Postman or curl
4. Frontend: project setup + Tailwind + shadcn
5. Auth (login page + token handling)
6. Layout (sidebar or top nav + RTL)
7. Dashboard
8. Patients CRUD
9. Appointments CRUD
10. Treatments (add from patient detail or after completing appointment)
11. Polish Farsi texts and RTL
12. Write a clear README with run instructions

---

## 6. Coding Rules

- Keep code clean and readable (this is a student project).
- Prefer simple solutions over clever ones.
- Do not add features outside SPEC.md.
- Use TypeScript properly on the frontend.
- Handle basic validation both on frontend and backend.
- Use meaningful Persian labels everywhere.
- Commit in logical steps if using git.

---

## 7. README Requirements

The final README must include:
- Project description (in Farsi or bilingual)
- Tech stack
- How to run backend
- How to run frontend
- Default login credentials
- Screenshots (optional)

---

## 8. Final Checklist Before Finishing

- [ ] Only one user can log in
- [ ] All UI is Farsi + RTL
- [ ] Patients can be created, edited, listed, viewed
- [ ] Appointments can be created, listed, updated (status)
- [ ] Treatments can be recorded and viewed per patient
- [ ] Dashboard shows basic stats
- [ ] SQLite is used
- [ ] shadcn/ui is used
- [ ] Code is simple and suitable for university evaluation

---

**Important:**  
This is a **student project**. Prioritize clarity, correctness, and completeness of the limited scope over advanced features or perfect architecture.