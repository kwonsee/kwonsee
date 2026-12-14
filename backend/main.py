# 메인 파이썬
import mimetypes
import os
import re
import smtplib
from datetime import datetime
from email.message import EmailMessage
from pathlib import Path

import httpx
from dotenv import load_dotenv
from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from launcher.feature.controller.feature_controller import router as feature_router
from launcher.login.controller.login_controller import router as login_router
from titanic.controller.titanic_controller import router as titanic_router

ENV_PATH = Path(__file__).with_name(".env")


def _supabase_config() -> tuple[str, str]:
    load_dotenv(ENV_PATH, override=True)
    url = (os.getenv("SUPABASE_URL") or os.getenv("SUPABASE_URl") or "").strip().rstrip("/")
    key = (
        os.getenv("SUPABASE_KEY")
        or os.getenv("SUPABASE_PUBLISHABLE_KEY")
        or os.getenv("SUPABASE_ANON_KEY")
        or ""
    ).strip()
    return url, key

app = FastAPI()
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "https://www.kwonsee.com",
        "https://kwonsee.com",
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)
app.include_router(titanic_router)
app.include_router(feature_router)
app.include_router(login_router)

CAPITALS = {
    "한국": "서울",
    "대한민국": "서울",
    "미국": "워싱턴 D.C.",
    "일본": "도쿄",
    "중국": "베이징",
    "영국": "런던",
}

CITY_TO_COUNTRY = {
    "서울": ("서울은", "대한민국"),
    "워싱턴": ("워싱턴 D.C.는", "미국"),
    "워싱턴 D.C.": ("워싱턴 D.C.는", "미국"),
    "워싱턴DC": ("워싱턴 D.C.는", "미국"),
    "도쿄": ("도쿄는", "일본"),
    "베이징": ("베이징은", "중국"),
    "런던": ("런던은", "영국"),
}

PLANETS = {
    "수성": "1번째",
    "금성": "2번째",
    "지구": "3번째",
    "화성": "4번째",
    "목성": "5번째",
    "토성": "6번째",
    "천왕성": "7번째",
    "해왕성": "8번째",
}

CURRENCIES = {
    "한국": "원",
    "대한민국": "원",
    "미국": "달러",
    "일본": "엔",
    "중국": "위안",
    "영국": "파운드",
}

_QUESTION_TAIL = (
    r"(?:\s*(?:가|는|은|이))?\s*"
    r"(?:(?:어디|뭐|무엇)(?:야|예요|에요|이예요|인가요|입니까|죠|지요|인지)|"
    r"뭔가요|뭔가)?"
    r"\s*(?:알려\s*(?:줘|주세요))?"
    r"\s*[?!.]*"
)

# 수도 질문
CAPITAL_QUESTION = re.compile(
    r"(대한민국|한국|미국|일본|중국|영국|서울|워싱턴(?:\s*D\.?C\.?)?|도쿄|베이징|런던)"
    r"(?:\s*의)?\s*수도"
    + _QUESTION_TAIL
)

# 행성 질문
PLANET_QUESTION = re.compile(
    r"(수성|금성|지구|화성|목성|토성|천왕성|해왕성)"
    r"\s*(?:은|는)?\s*"
    r"몇\s*번째\s*행성"
    r"(?:이야|이에요|예요|인가요|입니까|이죠|이어요|인지)?"
    r"\s*(?:알려\s*(?:줘|주세요))?"
    r"\s*[?!.]*"
)

# 화폐단위 질문
CURRENCY_QUESTION = re.compile(
    r"(대한민국|한국|미국|일본|중국|영국)(?:\s*의)?\s*"
    r"화폐\s*단위"
    + _QUESTION_TAIL
)

class Question(BaseModel):
    question: str


class LoginRequest(BaseModel):
    email: str
    password: str


def _supabase_error_message(payload: dict) -> str:
    message = str(
        payload.get("error_description")
        or payload.get("msg")
        or payload.get("message")
        or payload.get("error")
        or ""
    ).lower()
    if "invalid login credentials" in message:
        return "이메일 또는 비밀번호가 올바르지 않습니다."
    if "email not confirmed" in message:
        return "이메일 인증이 완료되지 않아 로그인할 수 없습니다."
    if "banned" in message:
        return "차단된 계정으로 로그인할 수 없습니다."
    return "로그인에 실패했습니다. 아이디와 비밀번호를 확인해 주세요."


@app.post("/login")
async def login(data: LoginRequest):
    email = data.email.strip()
    if not email or not data.password:
        raise HTTPException(status_code=400, detail="이메일과 비밀번호를 입력해 주세요.")


    # 프론트에서 넘어온 이메일과 진입시간을 작성하는 로그
    entered_at = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    print(f"[LOGIN] email={email}, entered_at={entered_at}")
    supabase_url, supabase_key = _supabase_config()
    if not supabase_url or not supabase_key:
        raise HTTPException(status_code=500, detail="Supabase 설정이 누락되었습니다.")

    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            response = await client.post(
                f"{supabase_url}/auth/v1/token",
                params={"grant_type": "password"},
                headers={
                    "apikey": supabase_key,
                    "Content-Type": "application/json",
                },
                json={"email": email, "password": data.password},
            )
    except httpx.HTTPError as exc:
        raise HTTPException(
            status_code=502,
            detail="Supabase 인증 서버에 연결할 수 없습니다.",
        ) from exc

    try:
        payload = response.json()
    except ValueError:
        payload = {}

    if (
        response.status_code != 200
        or not isinstance(payload, dict)
        or not payload.get("access_token")
        or not isinstance(payload.get("user"), dict)
    ):
        raise HTTPException(
            status_code=401,
            detail=_supabase_error_message(payload if isinstance(payload, dict) else {}),
        )

    user = payload["user"]
    return {
        "ok": True,
        "access_token": payload["access_token"],
        "user": {
            "id": user.get("id"),
            "email": user.get("email"),
        },
    }


@app.post("/chat")
def chat(data: Question):
    question = data.question.strip()

    # 1. 수도 질문
    match = CAPITAL_QUESTION.fullmatch(question)
    if match:
        target = re.sub(r"\s+", " ", match.group(1)).strip()
        if target in CAPITALS:
            return {"answer": f"{CAPITALS[target]}입니다."}
        normalized = re.sub(r"[\s.]+", "", target)
        city_info = CITY_TO_COUNTRY.get(target) or CITY_TO_COUNTRY.get(normalized)
        if city_info:
            city_subject, country = city_info
            return {"answer": f"{city_subject} {country}의 수도입니다."}

    # 2. 행성 질문
    match = PLANET_QUESTION.fullmatch(question)
    if match:
        planet = match.group(1)
        return {"answer": f"{PLANETS[planet]} 행성입니다."}

    # 3. 화폐단위 질문
    match = CURRENCY_QUESTION.fullmatch(question)
    if match:
        country = match.group(1)
        return {"answer": f"{CURRENCIES[country]}입니다."}

    return {"answer": "해당 정보가 없습니다."}


ALLOWED_MAIL_EXTENSIONS = {
    ".png",
    ".jpg",
    ".jpeg",
    ".gif",
    ".webp",
    ".pdf",
    ".txt",
    ".doc",
    ".docx",
    ".hwp",
}
MAX_MAIL_ATTACHMENTS = 3
MAX_MAIL_FILE_BYTES = 10 * 1024 * 1024
EMAIL_PATTERN = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


def _smtp_config() -> tuple[str, int, str, str, str]:
    load_dotenv(ENV_PATH, override=True)
    host = (os.getenv("SMTP_HOST") or "smtp.gmail.com").strip()
    port = int((os.getenv("SMTP_PORT") or "465").strip())
    user = (os.getenv("SMTP_USER") or "").strip()
    password = (os.getenv("SMTP_PASSWORD") or os.getenv("SMTP_PASS") or "").strip()
    mail_to = (os.getenv("MAIL_TO") or "kwonsee.ai@gmail.com").strip()
    return host, port, user, password, mail_to


@app.post("/mail")
async def send_mail(
    reply_to: str = Form(...),
    message: str = Form(...),
    attachments: list[UploadFile] = File(default=[]),
):
    sender_email = reply_to.strip()
    body_text = message.strip()

    if not EMAIL_PATTERN.fullmatch(sender_email):
        raise HTTPException(status_code=400, detail="올바른 회신받을 이메일 주소를 입력해 주세요.")
    if not body_text:
        raise HTTPException(status_code=400, detail="전달할 내용을 입력해 주세요.")
    if len(attachments) > MAX_MAIL_ATTACHMENTS:
        raise HTTPException(status_code=400, detail="첨부파일은 최대 3개까지 첨부할 수 있습니다.")

    smtp_host, smtp_port, smtp_user, smtp_password, mail_to = _smtp_config()
    if not smtp_user or not smtp_password:
        raise HTTPException(
            status_code=503,
            detail="서버 메일 발송 설정(SMTP_USER, SMTP_PASSWORD)이 필요합니다. 위 메일 주소를 복사해 직접 발송해 주세요.",
        )

    email_msg = EmailMessage()
    email_msg["Subject"] = f"[kwonsee 문의] {sender_email}"
    email_msg["From"] = smtp_user
    email_msg["To"] = mail_to
    email_msg["Reply-To"] = sender_email
    email_msg.set_content(f"회신받을 이메일: {sender_email}\n\n{body_text}")

    for upload in attachments:
        filename = Path(upload.filename or "attachment").name
        ext = Path(filename).suffix.lower()
        if ext not in ALLOWED_MAIL_EXTENSIONS:
            raise HTTPException(
                status_code=400,
                detail=f"허용되지 않는 파일 형식입니다: {filename}",
            )
        content = await upload.read()
        if len(content) > MAX_MAIL_FILE_BYTES:
            raise HTTPException(
                status_code=400,
                detail=f"파일 크기는 10MB 이하여야 합니다: {filename}",
            )
        mime_type, _ = mimetypes.guess_type(filename)
        maintype, subtype = (
            mime_type.split("/", 1) if mime_type and "/" in mime_type else ("application", "octet-stream")
        )
        email_msg.add_attachment(content, maintype=maintype, subtype=subtype, filename=filename)

    try:
        if smtp_port == 465:
            with smtplib.SMTP_SSL(smtp_host, smtp_port, timeout=10) as server:
                server.login(smtp_user, smtp_password)
                server.send_message(email_msg)
        else:
            with smtplib.SMTP(smtp_host, smtp_port, timeout=10) as server:
                server.starttls()
                server.login(smtp_user, smtp_password)
                server.send_message(email_msg)
    except Exception as exc:
        raise HTTPException(
            status_code=502,
            detail="메일 서버 전송 중 오류가 발생했습니다. 위 메일 주소를 복사해 발송해 주세요.",
        ) from exc

    return {"ok": True, "detail": "메일이 성공적으로 전송되었습니다."}
