from dotenv import load_dotenv
from pathlib import Path

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

import os
import uuid
import random
import logging
import bcrypt
import jwt
import httpx
from datetime import datetime, timezone, timedelta
from typing import List, Optional, Literal

from fastapi import FastAPI, APIRouter, HTTPException, Request, Response, Depends, Query
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, Field, EmailStr, ConfigDict

from emergentintegrations.llm.chat import LlmChat, UserMessage

# ------------------------- CONFIG -------------------------
JWT_ALGORITHM = "HS256"
JWT_SECRET = os.environ["JWT_SECRET"]
TRIAL_HOURS = int(os.environ.get("TRIAL_HOURS", "24"))
SUBSCRIPTION_PRICE_INR = int(os.environ.get("SUBSCRIPTION_PRICE_INR", "29"))
EMERGENT_LLM_KEY = os.environ.get("EMERGENT_LLM_KEY", "")

TWILIO_ACCOUNT_SID = os.environ.get("TWILIO_ACCOUNT_SID", "")
TWILIO_AUTH_TOKEN = os.environ.get("TWILIO_AUTH_TOKEN", "")
TWILIO_WHATSAPP_FROM = os.environ.get("TWILIO_WHATSAPP_FROM", "")
TWILIO_SMS_FROM = os.environ.get("TWILIO_SMS_FROM", "")
TWILIO_CONFIGURED = bool(TWILIO_ACCOUNT_SID and TWILIO_AUTH_TOKEN)

mongo_url = os.environ["MONGO_URL"]
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ["DB_NAME"]]

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

app = FastAPI(title="JobLane API")
api = APIRouter(prefix="/api")


# ------------------------- HELPERS -------------------------
def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")


def verify_password(plain: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(plain.encode("utf-8"), hashed.encode("utf-8"))
    except Exception:
        return False


def create_access_token(user_id: str, email: str) -> str:
    payload = {
        "sub": user_id,
        "email": email,
        "exp": datetime.now(timezone.utc) + timedelta(days=7),
        "type": "access",
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)


def now_utc() -> datetime:
    return datetime.now(timezone.utc)


def iso(dt: datetime) -> str:
    return dt.isoformat()


def strip_id(doc: dict) -> dict:
    if doc and "_id" in doc:
        doc.pop("_id", None)
    return doc


async def get_current_user(request: Request) -> dict:
    token = request.cookies.get("access_token")
    if not token:
        auth = request.headers.get("Authorization", "")
        if auth.startswith("Bearer "):
            token = auth[7:]
    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")
    user = await db.users.find_one({"user_id": payload["sub"]}, {"_id": 0, "password_hash": 0})
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    return user


def compute_access(user: dict) -> dict:
    """Return trial/subscription status info."""
    created = user.get("created_at")
    if isinstance(created, str):
        created = datetime.fromisoformat(created)
    if created and created.tzinfo is None:
        created = created.replace(tzinfo=timezone.utc)
    trial_bonus_days = int(user.get("trial_bonus_days", 0) or 0)
    trial_ends = (created + timedelta(hours=TRIAL_HOURS) + timedelta(days=trial_bonus_days)) if created else now_utc()

    sub_active = False
    sub_ends = None
    sub = user.get("subscription") or {}
    if sub.get("status") == "active":
        se = sub.get("current_period_end")
        if isinstance(se, str):
            se = datetime.fromisoformat(se)
        if se and se.tzinfo is None:
            se = se.replace(tzinfo=timezone.utc)
        if se and se > now_utc():
            sub_active = True
            sub_ends = se

    trial_active = now_utc() < trial_ends and not sub_active
    has_access = trial_active or sub_active
    ms_left = int((trial_ends - now_utc()).total_seconds() * 1000) if trial_active else 0

    return {
        "trial_ends_at": iso(trial_ends),
        "trial_active": trial_active,
        "trial_ms_remaining": max(0, ms_left),
        "trial_bonus_days": trial_bonus_days,
        "promo_code_used": user.get("promo_code_used"),
        "subscription_active": sub_active,
        "subscription_ends_at": iso(sub_ends) if sub_ends else None,
        "has_premium_access": has_access,
        "is_admin": user.get("role") == "admin",
    }


async def require_premium(user: dict = Depends(get_current_user)) -> dict:
    access = compute_access(user)
    if not access["has_premium_access"]:
        raise HTTPException(status_code=402, detail="Trial expired. Please subscribe to continue.")
    return user


async def require_admin(user: dict = Depends(get_current_user)) -> dict:
    if user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    return user


async def require_poster(user: dict = Depends(get_current_user)) -> dict:
    """Admins and scouts can post opportunities."""
    if user.get("role") not in ("admin", "scout"):
        raise HTTPException(status_code=403, detail="Only Scouts or Admins can post opportunities")
    return user


# ------------------------- OTP / TWILIO -------------------------
def gen_otp() -> str:
    return f"{random.randint(0, 999999):06d}"


def normalize_phone(phone: str) -> str:
    p = phone.strip().replace(" ", "").replace("-", "")
    if not p.startswith("+"):
        if p.startswith("0"):
            p = p[1:]
        if len(p) == 10:
            p = "+91" + p
        else:
            p = "+" + p
    return p


async def twilio_send_sms(to: str, body: str) -> bool:
    if not TWILIO_CONFIGURED or not TWILIO_SMS_FROM:
        return False
    url = f"https://api.twilio.com/2010-04-01/Accounts/{TWILIO_ACCOUNT_SID}/Messages.json"
    async with httpx.AsyncClient(timeout=15) as http:
        r = await http.post(
            url,
            data={"To": to, "From": TWILIO_SMS_FROM, "Body": body},
            auth=(TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN),
        )
    ok = r.status_code in (200, 201)
    if not ok:
        logger.warning(f"Twilio SMS failed: {r.status_code} {r.text[:200]}")
    return ok


async def twilio_send_whatsapp(to: str, body: str) -> bool:
    if not TWILIO_CONFIGURED or not TWILIO_WHATSAPP_FROM:
        return False
    url = f"https://api.twilio.com/2010-04-01/Accounts/{TWILIO_ACCOUNT_SID}/Messages.json"
    async with httpx.AsyncClient(timeout=15) as http:
        r = await http.post(
            url,
            data={"To": f"whatsapp:{to}", "From": f"whatsapp:{TWILIO_WHATSAPP_FROM}", "Body": body},
            auth=(TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN),
        )
    ok = r.status_code in (200, 201)
    if not ok:
        logger.warning(f"Twilio WhatsApp failed: {r.status_code} {r.text[:200]}")
    return ok


def set_auth_cookie(response: Response, token: str):
    response.set_cookie(
        key="access_token",
        value=token,
        httponly=True,
        secure=True,
        samesite="none",
        max_age=7 * 24 * 60 * 60,
        path="/",
    )


def clear_auth_cookie(response: Response):
    response.delete_cookie("access_token", path="/")


# ------------------------- MODELS -------------------------
Role = Literal["aspirant", "scout", "admin"]


class RegisterIn(BaseModel):
    email: EmailStr
    password: str = Field(min_length=6, max_length=200)
    name: str = Field(min_length=1, max_length=100)
    role: Role = "aspirant"


class LoginIn(BaseModel):
    email: EmailStr
    password: str


class OtpSendIn(BaseModel):
    phone: str = Field(min_length=6, max_length=20)
    channel: Literal["whatsapp", "sms"] = "whatsapp"


class OtpVerifyIn(BaseModel):
    phone: str = Field(min_length=6, max_length=20)
    otp: str = Field(min_length=4, max_length=8)
    name: Optional[str] = None
    role: Role = "aspirant"


class EducationEntry(BaseModel):
    degree: str
    institute: str
    year: Optional[str] = None
    grade: Optional[str] = None


class ExperienceEntry(BaseModel):
    company: str
    role: str
    from_: Optional[str] = Field(default=None, alias="from")
    to: Optional[str] = None
    description: Optional[str] = None

    model_config = ConfigDict(populate_by_name=True)


class AspirantProfileIn(BaseModel):
    # Basic
    dob: Optional[str] = None
    gender: Optional[str] = None
    city: Optional[str] = None
    phone: Optional[str] = None
    bio: Optional[str] = None
    picture: Optional[str] = None
    # Career
    current_company: Optional[str] = None
    current_designation: Optional[str] = None
    total_experience_years: Optional[float] = None
    notice_period_days: Optional[int] = None
    current_salary_lpa: Optional[float] = None
    expected_salary_lpa: Optional[float] = None
    # Preferences
    preferred_locations: List[str] = []
    preferred_roles: List[str] = []
    open_to_relocate: Optional[bool] = None
    # Skills / links
    skills: List[str] = []
    languages: List[str] = []
    resume_url: Optional[str] = None
    linkedin: Optional[str] = None
    github: Optional[str] = None
    portfolio: Optional[str] = None
    # Education / experience arrays
    education: List[EducationEntry] = []
    experience: List[ExperienceEntry] = []


class ScoutProfileIn(BaseModel):
    phone: Optional[str] = None
    picture: Optional[str] = None
    bio: Optional[str] = None
    designation: Optional[str] = None  # e.g. "HR Manager"
    company_name: Optional[str] = None
    company_website: Optional[str] = None
    company_logo: Optional[str] = None
    company_size: Optional[str] = None  # "11-50", "51-200"
    industry: Optional[str] = None
    company_about: Optional[str] = None
    company_city: Optional[str] = None
    linkedin: Optional[str] = None
    hiring_for: List[str] = []


class PostIn(BaseModel):
    type: Literal["discussion", "news", "job"] = "discussion"
    title: str = Field(min_length=3, max_length=200)
    body: str = Field(min_length=1, max_length=5000)
    tags: List[str] = []
    link: Optional[str] = None  # For news/job posts


class CommentIn(BaseModel):
    body: str = Field(min_length=1, max_length=1000)


class OpportunityIn(BaseModel):
    title: str
    company: str
    type: Literal["walk-in", "off-campus", "internship", "job-fair", "hiring-event"]
    location: str
    city: str
    role: str
    experience: str = "Fresher"
    salary: Optional[str] = None
    description: str
    requirements: List[str] = []
    perks: List[str] = []
    apply_link: Optional[str] = None
    company_logo: Optional[str] = None
    map_url: Optional[str] = None
    event_date: Optional[str] = None
    tags: List[str] = []


class OpportunityOut(OpportunityIn):
    opportunity_id: str
    created_at: datetime


class MockPayIn(BaseModel):
    payment_ref: Optional[str] = "MOCK_PAY_REF"


class PromoCodeIn(BaseModel):
    code: str = Field(min_length=2, max_length=32)
    owner_name: str = Field(min_length=1, max_length=100)
    extend_days: int = Field(ge=0, le=365, default=3)
    notes: Optional[str] = None
    active: bool = True


class ApplyPromoIn(BaseModel):
    code: str = Field(min_length=2, max_length=32)


# ------------------------- AUTH ROUTES -------------------------
@api.post("/auth/register")
async def register(payload: RegisterIn, response: Response):
    email = payload.email.lower().strip()
    if await db.users.find_one({"email": email}):
        raise HTTPException(status_code=400, detail="Email already registered")

    user_id = f"user_{uuid.uuid4().hex[:12]}"
    doc = {
        "user_id": user_id,
        "email": email,
        "name": payload.name.strip(),
        "password_hash": hash_password(payload.password),
        "role": payload.role,
        "picture": None,
        "phone": None,
        "phone_verified": False,
        "profile": {},
        "created_at": iso(now_utc()),
        "auth_provider": "email",
        "subscription": {"status": "none"},
    }
    await db.users.insert_one(doc)
    token = create_access_token(user_id, email)
    set_auth_cookie(response, token)
    user = await db.users.find_one({"user_id": user_id}, {"_id": 0, "password_hash": 0})
    return {"user": user, "access": compute_access(user), "access_token": token}


@api.post("/auth/login")
async def login(payload: LoginIn, response: Response):
    email = payload.email.lower().strip()
    user = await db.users.find_one({"email": email})
    if not user or not verify_password(payload.password, user.get("password_hash", "")):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    token = create_access_token(user["user_id"], email)
    set_auth_cookie(response, token)
    user = strip_id(user)
    user.pop("password_hash", None)
    return {"user": user, "access": compute_access(user), "access_token": token}


@api.post("/auth/logout")
async def logout(response: Response):
    clear_auth_cookie(response)
    return {"success": True}


@api.get("/auth/me")
async def me(user: dict = Depends(get_current_user)):
    return {"user": user, "access": compute_access(user)}


# Emergent Google Auth callback
class GoogleSessionIn(BaseModel):
    session_id: str


@api.post("/auth/google/session")
async def google_session(payload: GoogleSessionIn, response: Response):
    # REMINDER: DO NOT HARDCODE THE URL, OR ADD ANY FALLBACKS OR REDIRECT URLS, THIS BREAKS THE AUTH
    async with httpx.AsyncClient(timeout=15) as http_client:
        r = await http_client.get(
            "https://demobackend.emergentagent.com/auth/v1/env/oauth/session-data",
            headers={"X-Session-ID": payload.session_id},
        )
    if r.status_code != 200:
        raise HTTPException(status_code=401, detail="Invalid session")
    data = r.json()
    email = (data.get("email") or "").lower().strip()
    if not email:
        raise HTTPException(status_code=400, detail="Email not provided by Google")

    existing = await db.users.find_one({"email": email})
    if existing:
        user_id = existing["user_id"]
        await db.users.update_one(
            {"user_id": user_id},
            {"$set": {"name": data.get("name") or existing.get("name"), "picture": data.get("picture")}},
        )
    else:
        user_id = f"user_{uuid.uuid4().hex[:12]}"
        await db.users.insert_one({
            "user_id": user_id,
            "email": email,
            "name": data.get("name") or email.split("@")[0],
            "picture": data.get("picture"),
            "role": "aspirant",
            "phone": None,
            "phone_verified": False,
            "profile": {},
            "created_at": iso(now_utc()),
            "auth_provider": "google",
            "subscription": {"status": "none"},
        })

    token = create_access_token(user_id, email)
    set_auth_cookie(response, token)
    user = await db.users.find_one({"user_id": user_id}, {"_id": 0, "password_hash": 0})
    return {"user": user, "access": compute_access(user), "access_token": token}


# ------------------------- OPPORTUNITIES -------------------------
@api.get("/opportunities")
async def list_opportunities(
    user: dict = Depends(require_premium),
    type: Optional[str] = None,
    city: Optional[str] = None,
    q: Optional[str] = None,
    limit: int = 100,
):
    query = {}
    if type:
        query["type"] = type
    if city:
        query["city"] = {"$regex": city, "$options": "i"}
    if q:
        query["$or"] = [
            {"title": {"$regex": q, "$options": "i"}},
            {"company": {"$regex": q, "$options": "i"}},
            {"role": {"$regex": q, "$options": "i"}},
            {"description": {"$regex": q, "$options": "i"}},
        ]
    docs = await db.opportunities.find(query, {"_id": 0}).sort("created_at", -1).to_list(length=limit)
    return docs


@api.get("/opportunities/{opportunity_id}")
async def get_opportunity(opportunity_id: str, user: dict = Depends(require_premium)):
    doc = await db.opportunities.find_one({"opportunity_id": opportunity_id}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail="Opportunity not found")
    return doc


@api.post("/opportunities")
async def create_opportunity(payload: OpportunityIn, user: dict = Depends(require_poster)):
    doc = payload.model_dump()
    doc["opportunity_id"] = f"opp_{uuid.uuid4().hex[:10]}"
    doc["created_at"] = iso(now_utc())
    doc["posted_by"] = user["user_id"]
    doc["posted_by_name"] = user.get("name")
    await db.opportunities.insert_one(doc.copy())
    doc.pop("_id", None)
    return doc


@api.delete("/opportunities/{opportunity_id}")
async def delete_opportunity(opportunity_id: str, user: dict = Depends(get_current_user)):
    query = {"opportunity_id": opportunity_id}
    doc = await db.opportunities.find_one(query, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail="Opportunity not found")
    if user.get("role") != "admin" and doc.get("posted_by") != user["user_id"]:
        raise HTTPException(status_code=403, detail="Not allowed")
    await db.opportunities.delete_one(query)
    return {"success": True}


# ------------------------- BOOKMARKS -------------------------
@api.get("/bookmarks")
async def list_bookmarks(user: dict = Depends(require_premium)):
    bookmarks = await db.bookmarks.find({"user_id": user["user_id"]}, {"_id": 0}).to_list(1000)
    opp_ids = [b["opportunity_id"] for b in bookmarks]
    opps = await db.opportunities.find({"opportunity_id": {"$in": opp_ids}}, {"_id": 0}).to_list(1000)
    return opps


@api.post("/bookmarks/{opportunity_id}")
async def add_bookmark(opportunity_id: str, user: dict = Depends(require_premium)):
    opp = await db.opportunities.find_one({"opportunity_id": opportunity_id}, {"_id": 0})
    if not opp:
        raise HTTPException(status_code=404, detail="Opportunity not found")
    await db.bookmarks.update_one(
        {"user_id": user["user_id"], "opportunity_id": opportunity_id},
        {"$set": {"user_id": user["user_id"], "opportunity_id": opportunity_id, "created_at": iso(now_utc())}},
        upsert=True,
    )
    return {"success": True}


@api.delete("/bookmarks/{opportunity_id}")
async def remove_bookmark(opportunity_id: str, user: dict = Depends(require_premium)):
    await db.bookmarks.delete_one({"user_id": user["user_id"], "opportunity_id": opportunity_id})
    return {"success": True}


# ------------------------- SUBSCRIPTION (MOCK RAZORPAY) -------------------------
@api.get("/subscription/plan")
async def get_plan():
    return {
        "price_inr": SUBSCRIPTION_PRICE_INR,
        "billing_cycle": "monthly",
        "currency": "INR",
        "provider": "razorpay",
        "mock_mode": True,
        "features": [
            "Unlimited access to verified walk-in drives across India",
            "Off-campus drives & internships",
            "Hiring events and job fairs",
            "Real-time push & email notifications",
            "Official WhatsApp Business notifications",
            "Personalized job recommendations",
            "Google Maps navigation to venues",
            "Advanced search and filters",
            "Company insights & interview tips",
            "Unlimited bookmarks",
            "Personalized dashboard",
            "Priority customer support",
        ],
    }


@api.post("/subscription/create-order")
async def create_order(user: dict = Depends(get_current_user)):
    # MOCKED Razorpay order creation
    order_id = f"order_mock_{uuid.uuid4().hex[:14]}"
    await db.mock_orders.insert_one({
        "order_id": order_id,
        "user_id": user["user_id"],
        "amount": SUBSCRIPTION_PRICE_INR * 100,  # paise
        "currency": "INR",
        "status": "created",
        "created_at": iso(now_utc()),
    })
    return {
        "order_id": order_id,
        "amount": SUBSCRIPTION_PRICE_INR * 100,
        "currency": "INR",
        "key_id": "rzp_test_MOCK",
        "mock_mode": True,
    }


@api.post("/subscription/verify")
async def verify_payment(payload: MockPayIn, user: dict = Depends(get_current_user)):
    # MOCKED - always succeed
    start = now_utc()
    end = start + timedelta(days=30)
    await db.users.update_one(
        {"user_id": user["user_id"]},
        {"$set": {"subscription": {
            "status": "active",
            "provider": "razorpay_mock",
            "current_period_start": iso(start),
            "current_period_end": iso(end),
            "payment_ref": payload.payment_ref,
        }}},
    )
    updated = await db.users.find_one({"user_id": user["user_id"]}, {"_id": 0, "password_hash": 0})
    return {"success": True, "user": updated, "access": compute_access(updated)}


@api.post("/subscription/cancel")
async def cancel_subscription(user: dict = Depends(get_current_user)):
    await db.users.update_one(
        {"user_id": user["user_id"]},
        {"$set": {"subscription.status": "cancelled"}},
    )
    return {"success": True}


# ------------------------- AI RECOMMENDATIONS -------------------------
def make_llm(session_id: str, system_message: str) -> LlmChat:
    return LlmChat(
        api_key=EMERGENT_LLM_KEY,
        session_id=session_id,
        system_message=system_message,
    ).with_model("anthropic", "claude-sonnet-4-5-20250929")


@api.get("/ai/recommendations")
async def ai_recommendations(user: dict = Depends(require_premium)):
    opps = await db.opportunities.find({}, {"_id": 0}).sort("created_at", -1).to_list(20)
    if not opps:
        return {"recommendations": [], "insight": "No opportunities available yet. Check back soon!"}

    prompt = (
        f"User: {user.get('name')} ({user.get('email')}).\n"
        f"Below are recent job/internship opportunities in India:\n\n"
        + "\n".join([f"- [{o['type']}] {o['title']} at {o['company']} ({o['city']})" for o in opps[:15]])
        + "\n\nWrite ONE crisp motivational insight (max 30 words) for this Indian job-seeker "
          "highlighting which 2-3 roles best match a fresher looking for growth. No markdown, plain text."
    )
    try:
        chat = make_llm(f"rec_{user['user_id']}", "You are a career advisor for Indian job seekers. Be concise and specific.")
        resp = await chat.send_message(UserMessage(text=prompt))
        insight = str(resp).strip()
    except Exception as e:
        logger.error(f"AI recommendation failed: {e}")
        insight = "Explore fresher-friendly walk-in drives near you today for the quickest path to your first offer."

    top = opps[:6]
    return {"recommendations": top, "insight": insight}


# ------------------------- PROMO CODES -------------------------
@api.get("/promo/{code}")
async def get_promo(code: str):
    """Public lookup — validate a promo code (no auth needed)."""
    code_up = code.strip().upper()
    doc = await db.promo_codes.find_one({"code": code_up, "active": True}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail="Invalid or inactive promo code")
    return {"code": doc["code"], "owner_name": doc["owner_name"], "extend_days": doc["extend_days"]}


@api.post("/subscription/apply-promo")
async def apply_promo(payload: ApplyPromoIn, user: dict = Depends(get_current_user)):
    code_up = payload.code.strip().upper()
    promo = await db.promo_codes.find_one({"code": code_up}, {"_id": 0})
    if not promo or not promo.get("active", True):
        raise HTTPException(status_code=404, detail="Invalid or inactive promo code")

    # One-time use per user
    already = await db.promo_redemptions.find_one({"user_id": user["user_id"]}, {"_id": 0})
    if already:
        raise HTTPException(status_code=400, detail="You've already redeemed a promo code")

    extend_days = int(promo.get("extend_days", 0) or 0)
    await db.users.update_one(
        {"user_id": user["user_id"]},
        {"$set": {"promo_code_used": code_up, "trial_bonus_days": (user.get("trial_bonus_days", 0) or 0) + extend_days}},
    )
    await db.promo_redemptions.insert_one({
        "code": code_up,
        "owner_name": promo["owner_name"],
        "user_id": user["user_id"],
        "user_email": user["email"],
        "user_name": user.get("name"),
        "extended_by_days": extend_days,
        "redeemed_at": iso(now_utc()),
    })
    updated = await db.users.find_one({"user_id": user["user_id"]}, {"_id": 0, "password_hash": 0})
    return {"success": True, "extended_by_days": extend_days, "user": updated, "access": compute_access(updated)}


# ------------------------- ADMIN: PROMO -------------------------
@api.get("/admin/promo-codes")
async def admin_list_promos(user: dict = Depends(require_admin)):
    codes = await db.promo_codes.find({}, {"_id": 0}).sort("created_at", -1).to_list(1000)
    # Attach redemption counts
    for c in codes:
        c["redemptions"] = await db.promo_redemptions.count_documents({"code": c["code"]})
        c["active_subs"] = await db.users.count_documents({
            "promo_code_used": c["code"],
            "subscription.status": "active",
        })
    return codes


@api.post("/admin/promo-codes")
async def admin_create_promo(payload: PromoCodeIn, user: dict = Depends(require_admin)):
    code_up = payload.code.strip().upper()
    if await db.promo_codes.find_one({"code": code_up}):
        raise HTTPException(status_code=400, detail="Promo code already exists")
    doc = {
        "code": code_up,
        "owner_name": payload.owner_name.strip(),
        "extend_days": payload.extend_days,
        "notes": payload.notes,
        "active": payload.active,
        "created_at": iso(now_utc()),
    }
    await db.promo_codes.insert_one(doc.copy())
    doc.pop("_id", None)
    return doc


@api.delete("/admin/promo-codes/{code}")
async def admin_delete_promo(code: str, user: dict = Depends(require_admin)):
    code_up = code.strip().upper()
    r = await db.promo_codes.delete_one({"code": code_up})
    if r.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Promo code not found")
    return {"success": True}


@api.patch("/admin/promo-codes/{code}")
async def admin_toggle_promo(code: str, user: dict = Depends(require_admin)):
    code_up = code.strip().upper()
    doc = await db.promo_codes.find_one({"code": code_up})
    if not doc:
        raise HTTPException(status_code=404, detail="Promo code not found")
    new_active = not doc.get("active", True)
    await db.promo_codes.update_one({"code": code_up}, {"$set": {"active": new_active}})
    return {"success": True, "active": new_active}


@api.get("/admin/promo-report")
async def admin_promo_report(user: dict = Depends(require_admin), code: Optional[str] = None):
    """Detailed redemption list — optionally filtered by promo code."""
    query = {}
    if code:
        query["code"] = code.strip().upper()
    reds = await db.promo_redemptions.find(query, {"_id": 0}).sort("redeemed_at", -1).to_list(1000)
    # Enrich with subscription status
    for r in reds:
        u = await db.users.find_one({"user_id": r["user_id"]}, {"_id": 0, "subscription": 1})
        r["subscription_status"] = (u or {}).get("subscription", {}).get("status", "none")
    return reds


# ------------------------- ADMIN STATS -------------------------
@api.get("/admin/stats")
async def admin_stats(user: dict = Depends(require_admin)):
    users = await db.users.count_documents({})
    opps = await db.opportunities.count_documents({})
    active_subs = await db.users.count_documents({"subscription.status": "active"})
    return {"users": users, "opportunities": opps, "active_subscriptions": active_subs}


# ------------------------- OTP LOGIN -------------------------
@api.post("/auth/otp/send")
async def otp_send(payload: OtpSendIn):
    phone = normalize_phone(payload.phone)
    otp = gen_otp()
    expires = now_utc() + timedelta(minutes=10)
    await db.otps.update_one(
        {"phone": phone},
        {"$set": {"phone": phone, "otp": otp, "expires_at": iso(expires), "attempts": 0, "channel": payload.channel}},
        upsert=True,
    )
    resp = {"success": True, "phone": phone, "channel": payload.channel}
    delivered = False
    body = f"Your JobLane verification code is {otp}. Valid for 10 minutes."
    if payload.channel == "whatsapp":
        delivered = await twilio_send_whatsapp(phone, body)
    else:
        delivered = await twilio_send_sms(phone, body)
    if not delivered:
        # MOCK mode — return the OTP so dev can test
        resp["dev_otp"] = otp
        resp["mock_mode"] = True
        logger.info(f"[MOCK OTP] phone={phone} otp={otp}")
    return resp


@api.post("/auth/otp/verify")
async def otp_verify(payload: OtpVerifyIn, response: Response):
    phone = normalize_phone(payload.phone)
    rec = await db.otps.find_one({"phone": phone}, {"_id": 0})
    if not rec:
        raise HTTPException(status_code=400, detail="No OTP requested for this phone")
    if rec.get("attempts", 0) >= 5:
        raise HTTPException(status_code=429, detail="Too many attempts. Request a new OTP.")
    expires = datetime.fromisoformat(rec["expires_at"])
    if expires.tzinfo is None:
        expires = expires.replace(tzinfo=timezone.utc)
    if now_utc() > expires:
        raise HTTPException(status_code=400, detail="OTP expired")
    if payload.otp.strip() != rec["otp"]:
        await db.otps.update_one({"phone": phone}, {"$inc": {"attempts": 1}})
        raise HTTPException(status_code=400, detail="Incorrect OTP")

    # Success - create or fetch user
    existing = await db.users.find_one({"phone": phone})
    if existing:
        user_id = existing["user_id"]
        await db.users.update_one({"user_id": user_id}, {"$set": {"phone_verified": True}})
        email = existing["email"]
    else:
        user_id = f"user_{uuid.uuid4().hex[:12]}"
        email = f"{phone.replace('+','')}@phone.joblane.in"
        await db.users.insert_one({
            "user_id": user_id,
            "email": email,
            "name": (payload.name or f"User {phone[-4:]}").strip(),
            "phone": phone,
            "phone_verified": True,
            "role": payload.role,
            "picture": None,
            "profile": {},
            "created_at": iso(now_utc()),
            "auth_provider": "phone",
            "subscription": {"status": "none"},
        })

    await db.otps.delete_one({"phone": phone})
    token = create_access_token(user_id, email)
    set_auth_cookie(response, token)
    user = await db.users.find_one({"user_id": user_id}, {"_id": 0, "password_hash": 0})
    return {"user": user, "access": compute_access(user), "access_token": token}


# ------------------------- PROFILE -------------------------
@api.get("/profile")
async def get_profile(user: dict = Depends(get_current_user)):
    return {"user": user, "access": compute_access(user)}


@api.patch("/profile/aspirant")
async def update_aspirant(payload: AspirantProfileIn, user: dict = Depends(get_current_user)):
    if user.get("role") not in ("aspirant", "admin"):
        raise HTTPException(status_code=403, detail="Only Aspirants can update this profile")
    updates = {k: v for k, v in payload.model_dump(exclude_unset=True, by_alias=True).items() if v is not None}
    # Top-level phone can be updated too
    root_updates = {}
    if updates.get("phone"):
        root_updates["phone"] = updates.pop("phone")
    if updates.get("picture"):
        root_updates["picture"] = updates.pop("picture")
    set_doc = {}
    for k, v in updates.items():
        set_doc[f"profile.{k}"] = v
    set_doc.update(root_updates)
    if set_doc:
        await db.users.update_one({"user_id": user["user_id"]}, {"$set": set_doc})
    updated = await db.users.find_one({"user_id": user["user_id"]}, {"_id": 0, "password_hash": 0})
    return {"user": updated}


@api.patch("/profile/scout")
async def update_scout(payload: ScoutProfileIn, user: dict = Depends(get_current_user)):
    if user.get("role") not in ("scout", "admin"):
        raise HTTPException(status_code=403, detail="Only Scouts can update this profile")
    updates = {k: v for k, v in payload.model_dump(exclude_unset=True).items() if v is not None}
    root_updates = {}
    if updates.get("phone"):
        root_updates["phone"] = updates.pop("phone")
    if updates.get("picture"):
        root_updates["picture"] = updates.pop("picture")
    set_doc = {}
    for k, v in updates.items():
        set_doc[f"profile.{k}"] = v
    set_doc.update(root_updates)
    if set_doc:
        await db.users.update_one({"user_id": user["user_id"]}, {"$set": set_doc})
    updated = await db.users.find_one({"user_id": user["user_id"]}, {"_id": 0, "password_hash": 0})
    return {"user": updated}


# ------------------------- SCOUT PUBLIC PROFILE -------------------------
@api.get("/scouts/{user_id}")
async def scout_public(user_id: str):
    doc = await db.users.find_one({"user_id": user_id, "role": "scout"}, {"_id": 0, "password_hash": 0, "subscription": 0})
    if not doc:
        raise HTTPException(status_code=404, detail="Scout not found")
    opps = await db.opportunities.find({"posted_by": user_id}, {"_id": 0}).sort("created_at", -1).to_list(50)
    posts = await db.posts.find({"author_id": user_id}, {"_id": 0}).sort("created_at", -1).to_list(50)
    return {"scout": doc, "opportunities": opps, "posts": posts}


@api.get("/scouts")
async def scouts_list():
    docs = await db.users.find({"role": "scout"}, {"_id": 0, "password_hash": 0, "subscription": 0, "email": 0}).limit(100).to_list(100)
    return docs


# ------------------------- POSTS (COMMUNITY) -------------------------
@api.get("/posts")
async def list_posts(
    user: dict = Depends(get_current_user),
    type: Optional[str] = None,
    tag: Optional[str] = None,
    author_id: Optional[str] = None,
    limit: int = 50,
):
    query = {}
    if type:
        query["type"] = type
    if tag:
        query["tags"] = tag
    if author_id:
        query["author_id"] = author_id
    docs = await db.posts.find(query, {"_id": 0}).sort("created_at", -1).to_list(length=limit)
    for d in docs:
        d["likes_count"] = len(d.get("likes", []))
        d["liked_by_me"] = user["user_id"] in d.get("likes", [])
        d.pop("likes", None)
    return docs


@api.post("/posts")
async def create_post(payload: PostIn, user: dict = Depends(get_current_user)):
    post_id = f"post_{uuid.uuid4().hex[:10]}"
    doc = {
        "post_id": post_id,
        "author_id": user["user_id"],
        "author_name": user.get("name"),
        "author_role": user.get("role"),
        "author_picture": user.get("picture"),
        "type": payload.type,
        "title": payload.title.strip(),
        "body": payload.body.strip(),
        "tags": [t.strip() for t in payload.tags if t.strip()][:8],
        "link": payload.link,
        "likes": [],
        "comments_count": 0,
        "created_at": iso(now_utc()),
    }
    await db.posts.insert_one(doc.copy())
    doc.pop("_id", None)
    doc["likes_count"] = 0
    doc["liked_by_me"] = False
    return doc


@api.get("/posts/{post_id}")
async def get_post(post_id: str, user: dict = Depends(get_current_user)):
    doc = await db.posts.find_one({"post_id": post_id}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail="Post not found")
    doc["likes_count"] = len(doc.get("likes", []))
    doc["liked_by_me"] = user["user_id"] in doc.get("likes", [])
    doc.pop("likes", None)
    return doc


@api.delete("/posts/{post_id}")
async def delete_post(post_id: str, user: dict = Depends(get_current_user)):
    doc = await db.posts.find_one({"post_id": post_id}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail="Post not found")
    if user.get("role") != "admin" and doc.get("author_id") != user["user_id"]:
        raise HTTPException(status_code=403, detail="Not allowed")
    await db.posts.delete_one({"post_id": post_id})
    await db.comments.delete_many({"post_id": post_id})
    return {"success": True}


@api.post("/posts/{post_id}/like")
async def like_post(post_id: str, user: dict = Depends(get_current_user)):
    doc = await db.posts.find_one({"post_id": post_id}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail="Post not found")
    likes = set(doc.get("likes", []))
    uid = user["user_id"]
    if uid in likes:
        likes.discard(uid)
        liked = False
    else:
        likes.add(uid)
        liked = True
    await db.posts.update_one({"post_id": post_id}, {"$set": {"likes": list(likes)}})
    return {"liked": liked, "likes_count": len(likes)}


@api.get("/posts/{post_id}/comments")
async def list_comments(post_id: str, user: dict = Depends(get_current_user)):
    docs = await db.comments.find({"post_id": post_id}, {"_id": 0}).sort("created_at", 1).to_list(500)
    return docs


@api.post("/posts/{post_id}/comments")
async def add_comment(post_id: str, payload: CommentIn, user: dict = Depends(get_current_user)):
    post = await db.posts.find_one({"post_id": post_id}, {"_id": 0})
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")
    comment_id = f"cmt_{uuid.uuid4().hex[:10]}"
    doc = {
        "comment_id": comment_id,
        "post_id": post_id,
        "author_id": user["user_id"],
        "author_name": user.get("name"),
        "author_role": user.get("role"),
        "author_picture": user.get("picture"),
        "body": payload.body.strip(),
        "created_at": iso(now_utc()),
    }
    await db.comments.insert_one(doc.copy())
    await db.posts.update_one({"post_id": post_id}, {"$inc": {"comments_count": 1}})
    doc.pop("_id", None)
    return doc


# ------------------------- HEALTH -------------------------
@api.get("/")
async def root():
    return {"service": "JobLane API", "status": "ok"}


# ------------------------- MOUNT + STARTUP -------------------------
app.include_router(api)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get("CORS_ORIGINS", "*").split(","),
    allow_methods=["*"],
    allow_headers=["*"],
)


SEED_OPPS = []


@app.on_event("startup")
async def startup():
    # Indexes
    await db.users.create_index("email", unique=True)
    await db.users.create_index("user_id", unique=True)
    await db.opportunities.create_index("opportunity_id", unique=True)
    await db.opportunities.create_index("type")
    await db.opportunities.create_index("city")
    await db.bookmarks.create_index([("user_id", 1), ("opportunity_id", 1)], unique=True)
    await db.promo_codes.create_index("code", unique=True)
    await db.promo_redemptions.create_index("user_id", unique=True)
    await db.promo_redemptions.create_index("code")
    await db.posts.create_index("post_id", unique=True)
    await db.posts.create_index("author_id")
    await db.posts.create_index("type")
    await db.posts.create_index([("created_at", -1)])
    await db.comments.create_index("post_id")
    await db.comments.create_index("comment_id", unique=True)
    await db.otps.create_index("phone", unique=True)
    await db.users.create_index("phone")

    # Seed admin
    admin_email = os.environ.get("ADMIN_EMAIL", "admin@joblane.in").lower()
    admin_password = os.environ.get("ADMIN_PASSWORD", "admin123")
    existing = await db.users.find_one({"email": admin_email})
    if not existing:
        await db.users.insert_one({
            "user_id": f"user_{uuid.uuid4().hex[:12]}",
            "email": admin_email,
            "name": "JobLane Admin",
            "password_hash": hash_password(admin_password),
            "role": "admin",
            "picture": None,
            "created_at": iso(now_utc() - timedelta(days=365)),  # Admin created 1 yr ago - trial won't apply
            "auth_provider": "email",
            "subscription": {
                "status": "active",
                "provider": "internal",
                "current_period_start": iso(now_utc() - timedelta(days=1)),
                "current_period_end": iso(now_utc() + timedelta(days=3650)),
            },
        })
        logger.info(f"Seeded admin: {admin_email}")
    elif not verify_password(admin_password, existing.get("password_hash", "")):
        await db.users.update_one({"email": admin_email}, {"$set": {"password_hash": hash_password(admin_password)}})
        logger.info(f"Updated admin password: {admin_email}")

    # Seed opportunities
    count = await db.opportunities.count_documents({})
    if count == 0:
        for o in SEED_OPPS:
            o = o.copy()
            o["opportunity_id"] = f"opp_{uuid.uuid4().hex[:10]}"
            o["created_at"] = iso(now_utc())
            await db.opportunities.insert_one(o)
        logger.info(f"Seeded {len(SEED_OPPS)} opportunities")

    # Seed promo codes (for demo)
    if await db.promo_codes.count_documents({}) == 0:
        seed_promos = [
            {"code": "SALES01", "owner_name": "Rahul (Sales Team 1)", "extend_days": 3, "notes": "North India campaign", "active": True, "created_at": iso(now_utc())},
            {"code": "SALES02", "owner_name": "Priya (Sales Team 2)", "extend_days": 5, "notes": "South India campaign", "active": True, "created_at": iso(now_utc())},
            {"code": "CAMPUS10", "owner_name": "Campus Ambassador", "extend_days": 7, "notes": "College campus outreach", "active": True, "created_at": iso(now_utc())},
        ]
        await db.promo_codes.insert_many(seed_promos)
        logger.info(f"Seeded {len(seed_promos)} promo codes")


@app.on_event("shutdown")
async def shutdown():
    client.close()
