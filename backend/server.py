from fastapi import FastAPI, APIRouter, HTTPException, Depends, status, UploadFile, File
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi.staticfiles import StaticFiles
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone, timedelta
import bcrypt
import jwt
from bson import ObjectId
import shutil

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# JWT settings
JWT_SECRET = os.environ.get('JWT_SECRET', 'your-secret-key-change-in-production')
JWT_ALGORITHM = 'HS256'
JWT_EXPIRATION_HOURS = 24 * 7  # 7 days

security = HTTPBearer()

# Create the main app
app = FastAPI(title="دفتر المخلّص API")
api_router = APIRouter(prefix="/api")

# Mount uploads directory for static file serving
UPLOAD_DIR = Path("/app/backend/uploads")
UPLOAD_DIR.mkdir(exist_ok=True)
app.mount("/uploads", StaticFiles(directory=str(UPLOAD_DIR)), name="uploads")

SUPER_ADMIN_EMAIL = "mohammedalbahi23280614@gmail.com"

# Configure logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

# ==================== Models ====================

class UserBase(BaseModel):
    email: EmailStr
    name: str
    role: str = "user"  # user or admin
    phone: Optional[str] = None
    company_name: Optional[str] = None
    subscription_type: str = "free"  # free, basic, premium
    points: int = 0
    is_super_admin: bool = False

class UserCreate(UserBase):
    password: str

class UserResponse(UserBase):
    id: str
    created_at: datetime

class UserUpdate(BaseModel):
    name: Optional[str] = None
    phone: Optional[str] = None
    company_name: Optional[str] = None
    subscription_type: Optional[str] = None
    points: Optional[int] = None
    role: Optional[str] = None

class LoginRequest(BaseModel):
    email: EmailStr
    password: str

class LoginResponse(BaseModel):
    access_token: str
    user: UserResponse

class ClientBase(BaseModel):
    name: str
    trade_name: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[EmailStr] = None
    address: Optional[str] = None
    commercial_register: Optional[str] = None
    tax_number: Optional[str] = None
    client_type: str = "individual"  # individual or company

class ClientCreate(ClientBase):
    pass

class ClientResponse(ClientBase):
    id: str
    created_by: str
    created_at: datetime

class CategoryBase(BaseModel):
    name: str
    type: str = "main"  # main or sub
    parent_id: Optional[str] = None

class CategoryCreate(CategoryBase):
    pass

class CategoryResponse(CategoryBase):
    id: str
    created_at: datetime

class LineItemBase(BaseModel):
    name: str
    amount: float
    cost: float

class LineItemCreate(LineItemBase):
    pass

class LineItemResponse(LineItemBase):
    id: str
    operation_id: str

class PaymentBase(BaseModel):
    amount: float
    method: str = "نقدي"  # نقدي, تحويل, شيك
    date: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    note: Optional[str] = None

class PaymentCreate(PaymentBase):
    pass

class PaymentResponse(PaymentBase):
    id: str
    operation_id: str
    created_at: datetime

class OperationBase(BaseModel):
    client_id: str
    type: str  # وارد or صادر
    channel: str  # ميناء, مطار, بري
    status: str = "جديدة"  # جديدة, قيد التنفيذ, مكتملة, غير مكتملة
    total_amount: float = 0.0
    cost: float = 0.0
    other_expenses: float = 0.0
    advance_payment: float = 0.0
    notes: Optional[str] = None
    attachments: Optional[List[str]] = []

class OperationCreate(OperationBase):
    pass

class OperationResponse(OperationBase):
    id: str
    code: str
    net_profit: float
    created_by: str
    created_at: datetime
    updated_at: datetime

class OperationUpdate(BaseModel):
    client_id: Optional[str] = None
    type: Optional[str] = None
    channel: Optional[str] = None
    status: Optional[str] = None
    total_amount: Optional[float] = None
    cost: Optional[float] = None
    other_expenses: Optional[float] = None
    advance_payment: Optional[float] = None
    notes: Optional[str] = None
    attachments: Optional[List[str]] = None

class StatusUpdate(BaseModel):
    status: str

class SettingBase(BaseModel):
    key: str
    value: str

class SettingCreate(SettingBase):
    pass

class SettingResponse(SettingBase):
    id: str

class DashboardStats(BaseModel):
    total_operations: int
    new_operations: int
    in_progress_operations: int
    completed_operations: int
    incomplete_operations: int
    monthly_profit: float
    monthly_revenue: float

# ==================== Auth Helpers ====================

def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))

def create_access_token(user_id: str, email: str) -> str:
    payload = {
        'user_id': user_id,
        'email': email,
        'exp': datetime.now(timezone.utc) + timedelta(hours=JWT_EXPIRATION_HOURS)
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

def decode_access_token(token: str) -> Dict[str, Any]:
    try:
        return jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="انتهت صلاحية الجلسة")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="جلسة غير صالحة")

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    payload = decode_access_token(credentials.credentials)
    user = await db.users.find_one({"_id": ObjectId(payload['user_id'])})
    if not user:
        raise HTTPException(status_code=401, detail="المستخدم غير موجود")
    return user

async def get_current_admin(user: dict = Depends(get_current_user)):
    if user.get('role') != 'admin':
        raise HTTPException(status_code=403, detail="صلاحية المدير مطلوبة")
    return user

def generate_operation_code() -> str:
    import random
    return f"O-{random.randint(100000, 999999)}"

# ==================== Auth Routes ====================

@api_router.post("/auth/register", response_model=UserResponse)
async def register(user_data: UserCreate):
    # Check if user exists
    existing = await db.users.find_one({"email": user_data.email})
    if existing:
        raise HTTPException(status_code=400, detail="البريد الإلكتروني مسجل مسبقاً")
    
    # Check if this is the super admin
    is_super_admin = user_data.email == SUPER_ADMIN_EMAIL
    
    # First user or super admin becomes admin
    users_count = await db.users.count_documents({})
    role = "admin" if (users_count == 0 or is_super_admin) else "user"
    
    user_dict = {
        "email": user_data.email,
        "name": user_data.name,
        "password": hash_password(user_data.password),
        "role": role,
        "phone": user_data.phone,
        "company_name": user_data.company_name,
        "subscription_type": "free",
        "points": 0,
        "is_super_admin": is_super_admin,
        "created_at": datetime.now(timezone.utc)
    }
    
    result = await db.users.insert_one(user_dict)
    user_dict['id'] = str(result.inserted_id)
    
    return UserResponse(
        id=user_dict['id'],
        email=user_dict['email'],
        name=user_dict['name'],
        role=user_dict['role'],
        phone=user_dict['phone'],
        company_name=user_dict.get('company_name'),
        subscription_type=user_dict.get('subscription_type', 'free'),
        points=user_dict.get('points', 0),
        is_super_admin=user_dict['is_super_admin'],
        created_at=user_dict['created_at']
    )

@api_router.post("/auth/login", response_model=LoginResponse)
async def login(login_data: LoginRequest):
    user = await db.users.find_one({"email": login_data.email})
    if not user or not verify_password(login_data.password, user['password']):
        raise HTTPException(status_code=401, detail="البريد الإلكتروني أو كلمة المرور غير صحيحة")
    
    # Auto-upgrade super admin if email matches
    if login_data.email == SUPER_ADMIN_EMAIL:
        if not user.get('is_super_admin') or user.get('role') != 'admin':
            await db.users.update_one(
                {"_id": user['_id']},
                {"$set": {"role": "admin", "is_super_admin": True}}
            )
            user['role'] = 'admin'
            user['is_super_admin'] = True
    
    token = create_access_token(str(user['_id']), user['email'])
    
    return LoginResponse(
        access_token=token,
        user=UserResponse(
            id=str(user['_id']),
            email=user['email'],
            name=user['name'],
            role=user['role'],
            phone=user.get('phone'),
            company_name=user.get('company_name'),
            subscription_type=user.get('subscription_type', 'free'),
            points=user.get('points', 0),
            is_super_admin=user.get('is_super_admin', False),
            created_at=user['created_at']
        )
    )

@api_router.get("/auth/me", response_model=UserResponse)
async def get_me(user: dict = Depends(get_current_user)):
    return UserResponse(
        id=str(user['_id']),
        email=user['email'],
        name=user['name'],
        role=user['role'],
        phone=user.get('phone'),
        company_name=user.get('company_name'),
        subscription_type=user.get('subscription_type', 'free'),
        points=user.get('points', 0),
        is_super_admin=user.get('is_super_admin', False),
        created_at=user['created_at']
    )

# ==================== Settings Routes ====================

@api_router.get("/settings")
async def get_settings(user: dict = Depends(get_current_user)):
    settings = await db.settings.find({}, {"_id": 0}).to_list(1000)
    return {s['key']: s['value'] for s in settings}

@api_router.put("/settings/{key}")
async def update_setting(key: str, setting: SettingBase, user: dict = Depends(get_current_admin)):
    await db.settings.update_one(
        {"key": key},
        {"$set": {"key": key, "value": setting.value}},
        upsert=True
    )
    return {"message": "تم تحديث الإعدادات", "key": key, "value": setting.value}

# ==================== Clients Routes ====================

@api_router.get("/clients", response_model=List[ClientResponse])
async def get_clients(user: dict = Depends(get_current_user)):
    query = {} if user['role'] == 'admin' else {"created_by": str(user['_id'])}
    clients = await db.clients.find(query).to_list(1000)
    return [
        ClientResponse(
            id=str(c['_id']),
            name=c['name'],
            phone=c.get('phone'),
            email=c.get('email'),
            address=c.get('address'),
            created_by=c['created_by'],
            created_at=c['created_at']
        ) for c in clients
    ]

@api_router.post("/clients", response_model=ClientResponse)
async def create_client(client_data: ClientCreate, user: dict = Depends(get_current_user)):
    client_dict = client_data.model_dump()
    
    # Format phone number
    if client_dict.get('phone'):
        client_dict['phone'] = format_phone_number(client_dict['phone'])
    
    client_dict['created_by'] = str(user['_id'])
    client_dict['created_at'] = datetime.now(timezone.utc)
    
    result = await db.clients.insert_one(client_dict)
    client_dict['id'] = str(result.inserted_id)
    
    return ClientResponse(**client_dict)

@api_router.get("/clients/{client_id}", response_model=ClientResponse)
async def get_client(client_id: str, user: dict = Depends(get_current_user)):
    client = await db.clients.find_one({"_id": ObjectId(client_id)})
    if not client:
        raise HTTPException(status_code=404, detail="العميل غير موجود")
    
    return ClientResponse(
        id=str(client['_id']),
        name=client['name'],
        phone=client.get('phone'),
        email=client.get('email'),
        address=client.get('address'),
        created_by=client['created_by'],
        created_at=client['created_at']
    )

@api_router.put("/clients/{client_id}", response_model=ClientResponse)
async def update_client(client_id: str, client_data: ClientCreate, user: dict = Depends(get_current_user)):
    client = await db.clients.find_one({"_id": ObjectId(client_id)})
    if not client:
        raise HTTPException(status_code=404, detail="العميل غير موجود")
    
    if user['role'] != 'admin' and client['created_by'] != str(user['_id']):
        raise HTTPException(status_code=403, detail="ليس لديك صلاحية لتعديل هذا العميل")
    
    await db.clients.update_one(
        {"_id": ObjectId(client_id)},
        {"$set": client_data.model_dump()}
    )
    
    updated_client = await db.clients.find_one({"_id": ObjectId(client_id)})
    return ClientResponse(
        id=str(updated_client['_id']),
        name=updated_client['name'],
        phone=updated_client.get('phone'),
        email=updated_client.get('email'),
        address=updated_client.get('address'),
        created_by=updated_client['created_by'],
        created_at=updated_client['created_at']
    )

@api_router.delete("/clients/{client_id}")
async def delete_client(client_id: str, user: dict = Depends(get_current_admin)):
    result = await db.clients.delete_one({"_id": ObjectId(client_id)})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="العميل غير موجود")
    return {"message": "تم حذف العميل"}

# ==================== Categories Routes ====================

@api_router.get("/categories", response_model=List[CategoryResponse])
async def get_categories(user: dict = Depends(get_current_user)):
    categories = await db.categories.find({}).to_list(1000)
    return [
        CategoryResponse(
            id=str(c['_id']),
            name=c['name'],
            type=c['type'],
            parent_id=c.get('parent_id'),
            created_at=c['created_at']
        ) for c in categories
    ]

@api_router.post("/categories", response_model=CategoryResponse)
async def create_category(category_data: CategoryCreate, user: dict = Depends(get_current_admin)):
    category_dict = category_data.model_dump()
    category_dict['created_at'] = datetime.now(timezone.utc)
    
    result = await db.categories.insert_one(category_dict)
    category_dict['id'] = str(result.inserted_id)
    
    return CategoryResponse(**category_dict)

@api_router.delete("/categories/{category_id}")
async def delete_category(category_id: str, user: dict = Depends(get_current_admin)):
    result = await db.categories.delete_one({"_id": ObjectId(category_id)})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="الفئة غير موجودة")
    return {"message": "تم حذف الفئة"}

# ==================== Operations Routes ====================

@api_router.get("/operations", response_model=List[OperationResponse])
async def get_operations(user: dict = Depends(get_current_user)):
    query = {} if user['role'] == 'admin' else {"created_by": str(user['_id'])}
    operations = await db.operations.find(query).sort("created_at", -1).to_list(1000)
    
    return [
        OperationResponse(
            id=str(op['_id']),
            code=op['code'],
            client_id=op['client_id'],
            type=op['type'],
            channel=op['channel'],
            status=op['status'],
            total_amount=op['total_amount'],
            cost=op['cost'],
            other_expenses=op['other_expenses'],
            advance_payment=op['advance_payment'],
            notes=op.get('notes'),
            attachments=op.get('attachments', []),
            net_profit=op['total_amount'] - op['cost'] - op['other_expenses'],
            created_by=op['created_by'],
            created_at=op['created_at'],
            updated_at=op['updated_at']
        ) for op in operations
    ]

@api_router.post("/operations", response_model=OperationResponse)
async def create_operation(operation_data: OperationCreate, user: dict = Depends(get_current_user)):
    operation_dict = operation_data.model_dump()
    operation_dict['code'] = generate_operation_code()
    operation_dict['created_by'] = str(user['_id'])
    operation_dict['created_at'] = datetime.now(timezone.utc)
    operation_dict['updated_at'] = datetime.now(timezone.utc)
    
    result = await db.operations.insert_one(operation_dict)
    operation_dict['id'] = str(result.inserted_id)
    operation_dict['net_profit'] = operation_dict['total_amount'] - operation_dict['cost'] - operation_dict['other_expenses']
    
    return OperationResponse(**operation_dict)

@api_router.get("/operations/{operation_id}", response_model=OperationResponse)
async def get_operation(operation_id: str, user: dict = Depends(get_current_user)):
    operation = await db.operations.find_one({"_id": ObjectId(operation_id)})
    if not operation:
        raise HTTPException(status_code=404, detail="العملية غير موجودة")
    
    if user['role'] != 'admin' and operation['created_by'] != str(user['_id']):
        raise HTTPException(status_code=403, detail="ليس لديك صلاحية لعرض هذه العملية")
    
    return OperationResponse(
        id=str(operation['_id']),
        code=operation['code'],
        client_id=operation['client_id'],
        type=operation['type'],
        channel=operation['channel'],
        status=operation['status'],
        total_amount=operation['total_amount'],
        cost=operation['cost'],
        other_expenses=operation['other_expenses'],
        advance_payment=operation['advance_payment'],
        notes=operation.get('notes'),
        attachments=operation.get('attachments', []),
        net_profit=operation['total_amount'] - operation['cost'] - operation['other_expenses'],
        created_by=operation['created_by'],
        created_at=operation['created_at'],
        updated_at=operation['updated_at']
    )

@api_router.put("/operations/{operation_id}", response_model=OperationResponse)
async def update_operation(operation_id: str, operation_data: OperationUpdate, user: dict = Depends(get_current_user)):
    operation = await db.operations.find_one({"_id": ObjectId(operation_id)})
    if not operation:
        raise HTTPException(status_code=404, detail="العملية غير موجودة")
    
    if user['role'] != 'admin' and operation['created_by'] != str(user['_id']):
        raise HTTPException(status_code=403, detail="ليس لديك صلاحية لتعديل هذه العملية")
    
    update_dict = {k: v for k, v in operation_data.model_dump().items() if v is not None}
    update_dict['updated_at'] = datetime.now(timezone.utc)
    
    await db.operations.update_one(
        {"_id": ObjectId(operation_id)},
        {"$set": update_dict}
    )
    
    updated_operation = await db.operations.find_one({"_id": ObjectId(operation_id)})
    return OperationResponse(
        id=str(updated_operation['_id']),
        code=updated_operation['code'],
        client_id=updated_operation['client_id'],
        type=updated_operation['type'],
        channel=updated_operation['channel'],
        status=updated_operation['status'],
        total_amount=updated_operation['total_amount'],
        cost=updated_operation['cost'],
        other_expenses=updated_operation['other_expenses'],
        advance_payment=updated_operation['advance_payment'],
        notes=updated_operation.get('notes'),
        attachments=updated_operation.get('attachments', []),
        net_profit=updated_operation['total_amount'] - updated_operation['cost'] - updated_operation['other_expenses'],
        created_by=updated_operation['created_by'],
        created_at=updated_operation['created_at'],
        updated_at=updated_operation['updated_at']
    )

@api_router.put("/operations/{operation_id}/status")
async def update_operation_status(operation_id: str, status_data: StatusUpdate, user: dict = Depends(get_current_user)):
    operation = await db.operations.find_one({"_id": ObjectId(operation_id)})
    if not operation:
        raise HTTPException(status_code=404, detail="العملية غير موجودة")
    
    if user['role'] != 'admin' and operation['created_by'] != str(user['_id']):
        raise HTTPException(status_code=403, detail="ليس لديك صلاحية لتعديل هذه العملية")
    
    await db.operations.update_one(
        {"_id": ObjectId(operation_id)},
        {"$set": {"status": status_data.status, "updated_at": datetime.now(timezone.utc)}}
    )
    
    return {"message": "تم تحديث حالة العملية", "status": status_data.status}

@api_router.delete("/operations/{operation_id}")
async def delete_operation(operation_id: str, user: dict = Depends(get_current_admin)):
    result = await db.operations.delete_one({"_id": ObjectId(operation_id)})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="العملية غير موجودة")
    
    # Delete associated line items
    await db.line_items.delete_many({"operation_id": operation_id})
    
    return {"message": "تم حذف العملية"}

# ==================== Line Items Routes ====================

@api_router.get("/operations/{operation_id}/items", response_model=List[LineItemResponse])
async def get_line_items(operation_id: str, user: dict = Depends(get_current_user)):
    # Verify operation access
    operation = await db.operations.find_one({"_id": ObjectId(operation_id)})
    if not operation:
        raise HTTPException(status_code=404, detail="العملية غير موجودة")
    
    if user['role'] != 'admin' and operation['created_by'] != str(user['_id']):
        raise HTTPException(status_code=403, detail="ليس لديك صلاحية لعرض بنود هذه العملية")
    
    items = await db.line_items.find({"operation_id": operation_id}).to_list(1000)
    return [
        LineItemResponse(
            id=str(item['_id']),
            operation_id=item['operation_id'],
            name=item['name'],
            amount=item['amount'],
            cost=item['cost']
        ) for item in items
    ]

@api_router.post("/operations/{operation_id}/items", response_model=LineItemResponse)
async def create_line_item(operation_id: str, item_data: LineItemCreate, user: dict = Depends(get_current_user)):
    # Verify operation access
    operation = await db.operations.find_one({"_id": ObjectId(operation_id)})
    if not operation:
        raise HTTPException(status_code=404, detail="العملية غير موجودة")
    
    if user['role'] != 'admin' and operation['created_by'] != str(user['_id']):
        raise HTTPException(status_code=403, detail="ليس لديك صلاحية لإضافة بنود لهذه العملية")
    
    item_dict = item_data.model_dump()
    item_dict['operation_id'] = operation_id
    
    result = await db.line_items.insert_one(item_dict)
    item_dict['id'] = str(result.inserted_id)
    
    # Recalculate operation totals
    items = await db.line_items.find({"operation_id": operation_id}).to_list(1000)
    total_amount = sum(item['amount'] for item in items)
    total_cost = sum(item['cost'] for item in items)
    
    await db.operations.update_one(
        {"_id": ObjectId(operation_id)},
        {"$set": {"total_amount": total_amount, "cost": total_cost, "updated_at": datetime.now(timezone.utc)}}
    )
    
    return LineItemResponse(**item_dict)

@api_router.put("/operations/{operation_id}/items/{item_id}", response_model=LineItemResponse)
async def update_line_item(operation_id: str, item_id: str, item_data: LineItemCreate, user: dict = Depends(get_current_user)):
    # Verify operation access
    operation = await db.operations.find_one({"_id": ObjectId(operation_id)})
    if not operation:
        raise HTTPException(status_code=404, detail="العملية غير موجودة")
    
    if user['role'] != 'admin' and operation['created_by'] != str(user['_id']):
        raise HTTPException(status_code=403, detail="ليس لديك صلاحية لتعديل بنود هذه العملية")
    
    item = await db.line_items.find_one({"_id": ObjectId(item_id), "operation_id": operation_id})
    if not item:
        raise HTTPException(status_code=404, detail="البند غير موجود")
    
    await db.line_items.update_one(
        {"_id": ObjectId(item_id)},
        {"$set": item_data.model_dump()}
    )
    
    # Recalculate operation totals
    items = await db.line_items.find({"operation_id": operation_id}).to_list(1000)
    total_amount = sum(item['amount'] for item in items)
    total_cost = sum(item['cost'] for item in items)
    
    await db.operations.update_one(
        {"_id": ObjectId(operation_id)},
        {"$set": {"total_amount": total_amount, "cost": total_cost, "updated_at": datetime.now(timezone.utc)}}
    )
    
    updated_item = await db.line_items.find_one({"_id": ObjectId(item_id)})
    return LineItemResponse(
        id=str(updated_item['_id']),
        operation_id=updated_item['operation_id'],
        name=updated_item['name'],
        amount=updated_item['amount'],
        cost=updated_item['cost']
    )

@api_router.delete("/operations/{operation_id}/items/{item_id}")
async def delete_line_item(operation_id: str, item_id: str, user: dict = Depends(get_current_user)):
    # Verify operation access
    operation = await db.operations.find_one({"_id": ObjectId(operation_id)})
    if not operation:
        raise HTTPException(status_code=404, detail="العملية غير موجودة")
    
    if user['role'] != 'admin' and operation['created_by'] != str(user['_id']):
        raise HTTPException(status_code=403, detail="ليس لديك صلاحية لحذف بنود هذه العملية")
    
    result = await db.line_items.delete_one({"_id": ObjectId(item_id), "operation_id": operation_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="البند غير موجود")
    
    # Recalculate operation totals
    items = await db.line_items.find({"operation_id": operation_id}).to_list(1000)
    total_amount = sum(item['amount'] for item in items)
    total_cost = sum(item['cost'] for item in items)
    
    await db.operations.update_one(
        {"_id": ObjectId(operation_id)},
        {"$set": {"total_amount": total_amount, "cost": total_cost, "updated_at": datetime.now(timezone.utc)}}
    )
    
    return {"message": "تم حذف البند"}

# ==================== Dashboard Routes ====================

@api_router.get("/dashboard/stats", response_model=DashboardStats)
async def get_dashboard_stats(user: dict = Depends(get_current_user)):
    query = {} if user['role'] == 'admin' else {"created_by": str(user['_id'])}
    
    # Get operations
    operations = await db.operations.find(query).to_list(10000)
    
    # Calculate stats
    total_operations = len(operations)
    new_operations = sum(1 for op in operations if op['status'] == 'جديدة')
    in_progress_operations = sum(1 for op in operations if op['status'] == 'قيد التنفيذ')
    completed_operations = sum(1 for op in operations if op['status'] == 'مكتملة')
    incomplete_operations = sum(1 for op in operations if op['status'] == 'غير مكتملة')
    
    # Calculate monthly profit (current month)
    now = datetime.now(timezone.utc)
    month_start = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    monthly_operations = [
        op for op in operations 
        if op['created_at'].replace(tzinfo=timezone.utc) >= month_start
    ]
    
    monthly_revenue = sum(op['total_amount'] for op in monthly_operations)
    monthly_profit = sum(op['total_amount'] - op['cost'] - op['other_expenses'] for op in monthly_operations)
    
    return DashboardStats(
        total_operations=total_operations,
        new_operations=new_operations,
        in_progress_operations=in_progress_operations,
        completed_operations=completed_operations,
        incomplete_operations=incomplete_operations,
        monthly_profit=monthly_profit,
        monthly_revenue=monthly_revenue
    )

# ==================== Invoice & WhatsApp Routes ====================

@api_router.get("/operations/{operation_id}/invoice")
async def get_operation_invoice(operation_id: str, user: dict = Depends(get_current_user)):
    operation = await db.operations.find_one({"_id": ObjectId(operation_id)})
    if not operation:
        raise HTTPException(status_code=404, detail="العملية غير موجودة")
    
    if user['role'] != 'admin' and operation['created_by'] != str(user['_id']):
        raise HTTPException(status_code=403, detail="ليس لديك صلاحية لعرض فاتورة هذه العملية")
    
    # Get client
    client = await db.clients.find_one({"_id": ObjectId(operation['client_id'])})
    
    # Get line items
    line_items = await db.line_items.find({"operation_id": operation_id}).to_list(1000)
    
    # Get settings
    settings_list = await db.settings.find({}).to_list(1000)
    settings = {s['key']: s['value'] for s in settings_list}
    
    return {
        "operation": {
            "code": operation['code'],
            "type": operation['type'],
            "channel": operation['channel'],
            "status": operation['status'],
            "total_amount": operation['total_amount'],
            "advance_payment": operation['advance_payment'],
            "remaining": operation['total_amount'] - operation['advance_payment'],
            "created_at": operation['created_at'].isoformat()
        },
        "client": {
            "name": client['name'],
            "phone": client.get('phone'),
            "email": client.get('email'),
            "address": client.get('address')
        },
        "line_items": [
            {"name": item['name'], "amount": item['amount']} for item in line_items
        ],
        "settings": settings
    }

# ==================== Utility Functions ====================

def format_phone_number(phone: str) -> str:
    """Format phone number to E.164 format for Sudan."""
    if not phone:
        return phone
    
    # Remove spaces and special characters
    phone = phone.replace(' ', '').replace('-', '').replace('(', '').replace(')', '')
    
    # Handle Sudan numbers
    if phone.startswith('0'):
        # Remove leading 0 and add +249
        phone = '+249' + phone[1:]
    elif phone.startswith('249'):
        # Add + prefix
        phone = '+' + phone
    elif not phone.startswith('+'):
        # Assume it's a Sudan number without country code
        phone = '+249' + phone
    
    return phone

# ==================== Users Management Routes (Admin Only) ====================

@api_router.get("/users", response_model=List[UserResponse])
async def get_users(user: dict = Depends(get_current_admin)):
    users = await db.users.find({}).to_list(1000)
    return [
        UserResponse(
            id=str(u['_id']),
            email=u['email'],
            name=u['name'],
            role=u['role'],
            phone=u.get('phone'),
            company_name=u.get('company_name'),
            subscription_type=u.get('subscription_type', 'free'),
            points=u.get('points', 0),
            created_at=u['created_at']
        ) for u in users
    ]

@api_router.put("/users/{user_id}", response_model=UserResponse)
async def update_user(user_id: str, user_data: UserUpdate, admin: dict = Depends(get_current_admin)):
    # Prevent editing super admin
    target_user = await db.users.find_one({"_id": ObjectId(user_id)})
    if not target_user:
        raise HTTPException(status_code=404, detail="المستخدم غير موجود")
    
    if target_user.get('is_super_admin') and not admin.get('is_super_admin'):
        raise HTTPException(status_code=403, detail="لا يمكن تعديل صلاحيات المدير الرئيسي")
    
    update_dict = {k: v for k, v in user_data.model_dump().items() if v is not None}
    
    if not update_dict:
        raise HTTPException(status_code=400, detail="لا توجد بيانات للتحديث")
    
    # Prevent changing super admin status
    if 'role' in update_dict and target_user.get('is_super_admin'):
        del update_dict['role']
    
    await db.users.update_one(
        {"_id": ObjectId(user_id)},
        {"$set": update_dict}
    )
    
    updated_user = await db.users.find_one({"_id": ObjectId(user_id)})
    
    return UserResponse(
        id=str(updated_user['_id']),
        email=updated_user['email'],
        name=updated_user['name'],
        role=updated_user['role'],
        phone=updated_user.get('phone'),
        company_name=updated_user.get('company_name'),
        subscription_type=updated_user.get('subscription_type', 'free'),
        points=updated_user.get('points', 0),
        is_super_admin=updated_user.get('is_super_admin', False),
        created_at=updated_user['created_at']
    )

@api_router.delete("/users/{user_id}")
async def delete_user(user_id: str, admin: dict = Depends(get_current_admin)):
    # Prevent deleting super admin
    target_user = await db.users.find_one({"_id": ObjectId(user_id)})
    if not target_user:
        raise HTTPException(status_code=404, detail="المستخدم غير موجود")
    
    if target_user.get('is_super_admin'):
        raise HTTPException(status_code=403, detail="لا يمكن حذف المدير الرئيسي")
    
    result = await db.users.delete_one({"_id": ObjectId(user_id)})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="المستخدم غير موجود")
    
    return {"message": "تم حذف المستخدم"}

# ==================== Payments Routes ====================

@api_router.get("/operations/{operation_id}/payments", response_model=List[PaymentResponse])
async def get_payments(operation_id: str, user: dict = Depends(get_current_user)):
    # Verify operation access
    operation = await db.operations.find_one({"_id": ObjectId(operation_id)})
    if not operation:
        raise HTTPException(status_code=404, detail="العملية غير موجودة")
    
    if user['role'] != 'admin' and operation['created_by'] != str(user['_id']):
        raise HTTPException(status_code=403, detail="ليس لديك صلاحية لعرض دفعات هذه العملية")
    
    payments = await db.payments.find({"operation_id": operation_id}).sort("created_at", -1).to_list(1000)
    
    return [
        PaymentResponse(
            id=str(p['_id']),
            operation_id=p['operation_id'],
            amount=p['amount'],
            method=p['method'],
            date=p['date'],
            note=p.get('note'),
            created_at=p['created_at']
        ) for p in payments
    ]

@api_router.post("/operations/{operation_id}/payments", response_model=PaymentResponse)
async def add_payment(operation_id: str, payment_data: PaymentCreate, user: dict = Depends(get_current_user)):
    # Verify operation access
    operation = await db.operations.find_one({"_id": ObjectId(operation_id)})
    if not operation:
        raise HTTPException(status_code=404, detail="العملية غير موجودة")
    
    if user['role'] != 'admin' and operation['created_by'] != str(user['_id']):
        raise HTTPException(status_code=403, detail="ليس لديك صلاحية لإضافة دفعات لهذه العملية")
    
    payment_dict = payment_data.model_dump()
    payment_dict['operation_id'] = operation_id
    payment_dict['created_at'] = datetime.now(timezone.utc)
    
    result = await db.payments.insert_one(payment_dict)
    payment_dict['id'] = str(result.inserted_id)
    
    # Recalculate total payments
    payments = await db.payments.find({"operation_id": operation_id}).to_list(1000)
    total_paid = sum(p['amount'] for p in payments)
    
    # Update operation's advance_payment
    await db.operations.update_one(
        {"_id": ObjectId(operation_id)},
        {"$set": {"advance_payment": total_paid, "updated_at": datetime.now(timezone.utc)}}
    )
    
    return PaymentResponse(**payment_dict)

@api_router.delete("/operations/{operation_id}/payments/{payment_id}")
async def delete_payment(operation_id: str, payment_id: str, user: dict = Depends(get_current_user)):
    # Verify operation access
    operation = await db.operations.find_one({"_id": ObjectId(operation_id)})
    if not operation:
        raise HTTPException(status_code=404, detail="العملية غير موجودة")
    
    if user['role'] != 'admin' and operation['created_by'] != str(user['_id']):
        raise HTTPException(status_code=403, detail="ليس لديك صلاحية لحذف دفعات من هذه العملية")
    
    result = await db.payments.delete_one({"_id": ObjectId(payment_id), "operation_id": operation_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="الدفعة غير موجودة")
    
    # Recalculate total payments
    payments = await db.payments.find({"operation_id": operation_id}).to_list(1000)
    total_paid = sum(p['amount'] for p in payments)
    
    # Update operation's advance_payment
    await db.operations.update_one(
        {"_id": ObjectId(operation_id)},
        {"$set": {"advance_payment": total_paid, "updated_at": datetime.now(timezone.utc)}}
    )
    
    return {"message": "تم حذف الدفعة"}

# ==================== Reports Routes ====================

@api_router.get("/reports/monthly")
async def get_monthly_report(
    year: int = None,
    month: int = None,
    user: dict = Depends(get_current_user)
):
    """Get monthly report for operations."""
    if not year or not month:
        now = datetime.now(timezone.utc)
        year = now.year
        month = now.month
    
    # Calculate month start and end
    month_start = datetime(year, month, 1, tzinfo=timezone.utc)
    if month == 12:
        month_end = datetime(year + 1, 1, 1, tzinfo=timezone.utc)
    else:
        month_end = datetime(year, month + 1, 1, tzinfo=timezone.utc)
    
    query = {
        "created_at": {"$gte": month_start, "$lt": month_end}
    }
    
    if user['role'] != 'admin':
        query["created_by"] = str(user['_id'])
    
    operations = await db.operations.find(query).to_list(10000)
    
    # Calculate statistics
    total_operations = len(operations)
    total_revenue = sum(op['total_amount'] for op in operations)
    total_cost = sum(op['cost'] + op['other_expenses'] for op in operations)
    total_profit = total_revenue - total_cost
    
    completed = sum(1 for op in operations if op['status'] == 'مكتملة')
    in_progress = sum(1 for op in operations if op['status'] == 'قيد التنفيذ')
    
    return {
        "period": f"{year}-{month:02d}",
        "total_operations": total_operations,
        "total_revenue": total_revenue,
        "total_cost": total_cost,
        "total_profit": total_profit,
        "completed_operations": completed,
        "in_progress_operations": in_progress,
        "operations": [
            {
                "code": op['code'],
                "type": op['type'],
                "channel": op['channel'],
                "status": op['status'],
                "total_amount": op['total_amount'],
                "cost": op['cost'],
                "profit": op['total_amount'] - op['cost'] - op['other_expenses'],
                "created_at": op['created_at'].isoformat()
            } for op in operations
        ]
    }

@api_router.get("/operations/{operation_id}/whatsapp-link")
async def get_whatsapp_link(operation_id: str, user: dict = Depends(get_current_user)):
    operation = await db.operations.find_one({"_id": ObjectId(operation_id)})
    if not operation:
        raise HTTPException(status_code=404, detail="العملية غير موجودة")
    
    if user['role'] != 'admin' and operation['created_by'] != str(user['_id']):
        raise HTTPException(status_code=403, detail="ليس لديك صلاحية لإرسال رسالة واتساب لهذه العملية")
    
    # Get client
    client = await db.clients.find_one({"_id": ObjectId(operation['client_id'])})
    if not client or not client.get('phone'):
        raise HTTPException(status_code=400, detail="رقم هاتف العميل غير متوفر")
    
    # Get template from settings
    template_setting = await db.settings.find_one({"key": "whatsapp_template"})
    template = template_setting['value'] if template_setting else "مرحباً {client_name}،\n\nرقم العملية: {operation_code}\nالمبلغ الإجمالي: {total_amount} SDG\nالدفعة المقدمة: {advance_payment} SDG\nالمتبقي: {remaining} SDG\n\nشكراً لتعاملكم معنا."
    
    # Replace variables
    message = template.format(
        client_name=client['name'],
        operation_code=operation['code'],
        total_amount=operation['total_amount'],
        advance_payment=operation['advance_payment'],
        remaining=operation['total_amount'] - operation['advance_payment']
    )
    
    # Create WhatsApp link
    phone = client['phone'].replace('+', '').replace(' ', '')
    import urllib.parse
    encoded_message = urllib.parse.quote(message)
    whatsapp_link = f"https://wa.me/{phone}?text={encoded_message}"
    
    return {"whatsapp_link": whatsapp_link, "message": message, "phone": client['phone']}

# ==================== File Upload Routes ====================

@api_router.post("/upload")
async def upload_file(file: UploadFile = File(...), user: dict = Depends(get_current_user)):
    """Upload file and return URL."""
    try:
        # Generate unique filename
        file_ext = Path(file.filename).suffix
        unique_filename = f"{uuid.uuid4()}{file_ext}"
        file_path = UPLOAD_DIR / unique_filename
        
        # Save file
        with open(file_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
        
        # Return URL
        file_url = f"/uploads/{unique_filename}"
        return {"url": file_url, "filename": file.filename}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"فشل رفع الملف: {str(e)}")

@api_router.post("/operations/{operation_id}/upload-attachment")
async def upload_operation_attachment(
    operation_id: str,
    file: UploadFile = File(...),
    user: dict = Depends(get_current_user)
):
    """Upload attachment for operation."""
    # Verify operation access
    operation = await db.operations.find_one({"_id": ObjectId(operation_id)})
    if not operation:
        raise HTTPException(status_code=404, detail="العملية غير موجودة")
    
    if user['role'] != 'admin' and operation['created_by'] != str(user['_id']):
        raise HTTPException(status_code=403, detail="ليس لديك صلاحية لرفع مرفقات لهذه العملية")
    
    try:
        # Generate unique filename
        file_ext = Path(file.filename).suffix
        unique_filename = f"{uuid.uuid4()}{file_ext}"
        file_path = UPLOAD_DIR / unique_filename
        
        # Save file
        with open(file_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
        
        # Update operation attachments
        file_url = f"/uploads/{unique_filename}"
        await db.operations.update_one(
            {"_id": ObjectId(operation_id)},
            {"$push": {"attachments": file_url}}
        )
        
        return {"url": file_url, "filename": file.filename}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"فشل رفع المرفق: {str(e)}")

# Include router
app.include_router(api_router)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
