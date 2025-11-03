# دفتر المخلّص 📋

تطبيق عربي كامل لإدارة عمليات التخليص الجمركي في السودان، مصمم للعمل على الويب والموبايل.

## 🎯 المميزات الرئيسية

### إدارة العمليات
- ✅ إنشاء عمليات تخليص جمركي (وارد/صادر) عبر قنوات متعددة (ميناء - مطار - بري)
- ✅ تتبع حالة كل عملية (جديدة - قيد التنفيذ - مكتملة - غير مكتملة)
- ✅ حساب صافي الربح تلقائياً
- ✅ إضافة بنود تفصيلية لكل عملية
- ✅ إنشاء كود فريد لكل عملية (مثل: O-282690)

### إدارة العملاء
- ✅ حفظ بيانات العملاء الكاملة (الاسم، الهاتف، البريد، العنوان)
- ✅ عرض سجل عمليات كل عميل

### الفواتير والتواصل
- ✅ إنشاء فاتورة احترافية قابلة للطباعة/PDF
- ✅ شعار الشركة وترويسة وتذييل قابلة للتخصيص
- ✅ إرسال رسالة واتساب تلقائياً للعميل مع تفاصيل العملية
- ✅ قالب رسالة واتساب قابل للتخصيص

### لوحة التحكم والإحصاءات
- ✅ إحصاءات مباشرة (عدد العمليات في كل حالة)
- ✅ صافي الربح الشهري
- ✅ إجمالي الإيرادات الشهرية

### نظام الصلاحيات
- ✅ **Admin**: مدير النظام (تعديل الإعدادات، حذف البيانات)
- ✅ **Agent**: مخلّص عادي (إنشاء وتحديث العمليات فقط)
- ✅ عزل البيانات (كل مستخدم يرى بياناته فقط، ما عدا المدير)

## 🛠️ التقنيات المستخدمة

### Backend
- **FastAPI**: إطار عمل Python سريع وحديث
- **MongoDB**: قاعدة بيانات NoSQL
- **JWT**: نظام مصادقة آمن
- **bcrypt**: تشفير كلمات المرور

### Frontend
- **React 19**: مكتبة JavaScript لبناء واجهات المستخدم
- **Tailwind CSS**: إطار عمل CSS حديث
- **Shadcn UI**: مكونات UI جاهزة وأنيقة
- **Lucide React**: أيقونات احترافية
- **Axios**: مكتبة HTTP للتواصل مع Backend

### التصميم
- **خط Noto Kufi Arabic**: خط عربي واضح وجميل
- **اتجاه RTL**: دعم كامل للغة العربية
- **ألوان احترافية**: أزرق (#1e40af) + ذهبي (#f59e0b)

## 📦 التثبيت والإعداد

### المتطلبات
- Python 3.11+
- Node.js 16+
- MongoDB

### تثبيت Backend
```bash
cd /app/backend
pip install -r requirements.txt
```

### تثبيت Frontend
```bash
cd /app/frontend
yarn install
```

### تشغيل التطبيق
```bash
# Backend (Port 8001)
cd /app/backend
uvicorn server:app --host 0.0.0.0 --port 8001

# Frontend (Port 3000)
cd /app/frontend
yarn start
```

## 📁 هيكل المشروع

```
/app/
├── backend/
│   ├── server.py          # FastAPI application
│   ├── requirements.txt   # Python dependencies
│   └── .env              # Environment variables
├── frontend/
│   ├── src/
│   │   ├── App.js        # Main React component
│   │   ├── App.css       # Global styles
│   │   ├── pages/        # Application pages
│   │   │   ├── Login.js
│   │   │   ├── Register.js
│   │   │   ├── Dashboard.js
│   │   │   ├── Operations.js
│   │   │   ├── OperationDetails.js
│   │   │   ├── NewOperation.js
│   │   │   ├── Clients.js
│   │   │   ├── Settings.js
│   │   │   └── Invoice.js
│   │   └── components/
│   │       ├── Navbar.js
│   │       └── ui/       # Shadcn UI components
│   ├── package.json
│   └── .env
└── README_AR.md
```

## 🔐 نظام المصادقة

### التسجيل
- المستخدم الأول يصبح **admin** تلقائياً
- المستخدمون التاليون يكونون **agent** افتراضياً

### تسجيل الدخول
- يستخدم JWT tokens
- الجلسة صالحة لمدة 7 أيام

## 📊 البيانات والنماذج

### Users (المستخدمون)
- email, password (مشفرة), name, role, phone

### Clients (العملاء)
- name, phone, email, address

### Operations (العمليات)
- code, client_id, type, channel, status
- total_amount, cost, other_expenses, advance_payment
- notes, attachments, created_at, updated_at

### LineItems (البنود التفصيلية)
- operation_id, name, amount, cost

### Settings (الإعدادات)
- company_name, currency, logo_url
- invoice_header, invoice_footer
- whatsapp_template

## 🔗 API Endpoints

### Authentication
```
POST /api/auth/register  - إنشاء حساب جديد
POST /api/auth/login     - تسجيل الدخول
GET  /api/auth/me        - معلومات المستخدم الحالي
```

### Operations
```
GET    /api/operations              - قائمة العمليات
POST   /api/operations              - إنشاء عملية جديدة
GET    /api/operations/:id          - تفاصيل عملية
PUT    /api/operations/:id          - تحديث عملية
DELETE /api/operations/:id          - حذف عملية (admin فقط)
PUT    /api/operations/:id/status   - تحديث حالة العملية
```

### Line Items
```
GET    /api/operations/:id/items        - قائمة البنود
POST   /api/operations/:id/items        - إضافة بند
PUT    /api/operations/:id/items/:item_id - تحديث بند
DELETE /api/operations/:id/items/:item_id - حذف بند
```

### Clients
```
GET    /api/clients     - قائمة العملاء
POST   /api/clients     - إضافة عميل
GET    /api/clients/:id - تفاصيل عميل
PUT    /api/clients/:id - تحديث عميل
DELETE /api/clients/:id - حذف عميل (admin فقط)
```

### Dashboard & Reports
```
GET /api/dashboard/stats              - إحصاءات لوحة التحكم
GET /api/operations/:id/invoice       - بيانات الفاتورة
GET /api/operations/:id/whatsapp-link - رابط واتساب
```

### Settings
```
GET /api/settings      - الإعدادات
PUT /api/settings/:key - تحديث إعداد
```

## 📱 رسائل الواتساب

### قالب الرسالة الافتراضي
```
مرحباً {client_name}،

رقم العملية: {operation_code}
المبلغ الإجمالي: {total_amount} SDG
الدفعة المقدمة: {advance_payment} SDG
المتبقي: {remaining} SDG

شكراً لتعاملكم معنا.
```

### المتغيرات المتاحة
- `{client_name}` - اسم العميل
- `{operation_code}` - رقم العملية
- `{total_amount}` - المبلغ الإجمالي
- `{advance_payment}` - الدفعة المقدمة
- `{remaining}` - المتبقي

## 🎨 التصميم والألوان

### نظام الألوان
```css
--primary-blue: #1e40af;        /* أزرق داكن */
--primary-blue-light: #3b82f6;  /* أزرق فاتح */
--primary-gold: #f59e0b;        /* ذهبي */
--primary-gold-light: #fbbf24;  /* ذهبي فاتح */
```

### ألوان الحالات
- **جديدة**: أزرق (#dbeafe)
- **قيد التنفيذ**: أصفر (#fef3c7)
- **مكتملة**: أخضر (#dcfce7)
- **غير مكتملة**: أحمر (#fee2e2)

## 🚀 خطة التطوير المستقبلية

### المرحلة القادمة
- [ ] تكامل مع Google Sheets API
- [ ] تصدير التقارير إلى Excel/CSV
- [ ] إشعارات الموبايل
- [ ] رفع الملفات والمرفقات
- [ ] نظام البحث المتقدم
- [ ] تقارير مفصلة (شهرية، ربع سنوية، سنوية)

## 📞 الدعم والتواصل

للاستفسارات والدعم الفني، يرجى التواصل عبر:
- GitHub Issues
- البريد الإلكتروني: support@daftar-mokhales.sd

## 📄 الترخيص

هذا المشروع مرخص تحت رخصة MIT.

---

**صُنع بـ ❤️ في السودان**
