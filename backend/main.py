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
from launcher.login.service.login_service import supabase_config
from seoul.controller.district_controller import router as seoul_router
from seoul.controller.seoul_controller import router as seoul_state_router
from titanic.controller.titanic_controller import router as titanic_router

ENV_PATH = Path(__file__).with_name(".env")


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
app.include_router(seoul_router)
app.include_router(seoul_state_router)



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
    supabase_url, supabase_key = supabase_config()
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
