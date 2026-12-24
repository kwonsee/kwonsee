# 메인 파이썬
import base64
import os
import re
from datetime import datetime
from pathlib import Path

import httpx
import resend
from dotenv import load_dotenv
from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from starlette.concurrency import run_in_threadpool

from spokes.admin.game.adapter.game_controller import router as game_router
from spokes.admin.mail.adapter.inbound.api.v1.router.mail_router import (
    router as admin_mail_router,
)
from spokes.admin.report.adapter.report_controller import router as report_router
from spokes.launcher.feature.adapter.feature_controller import (
    router as feature_router,
)
from spokes.launcher.login.adapter.login_controller import router as login_router
from spokes.launcher.login.interactors.login_service import supabase_config
from spokes.launcher.mail.adapter.inbound.api.v1.router.mail_router import (
    router as mail_router,
)
from spokes.launcher.mail.use_cases.interactors.mail_interactor import MailService
from spokes.launcher.persona.adapter.persona_controller import (
    router as persona_router,
)
from spokes.workspace.seoul.adapter.inbound.api.v1.router.district_controller import (
    router as seoul_router,
)
from spokes.workspace.seoul.adapter.inbound.api.v1.router.seoul_controller import (
    router as seoul_state_router,
)
from spokes.workspace.teamroom.adapter.workspace_controller import (
    router as workspace_router,
)
from spokes.workspace.titanic.adapter.inbound.api.v1.router.titanic_router import (
    router as titanic_router,
)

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
    allow_headers=["Content-Type", "Authorization"],
)
app.include_router(titanic_router)
app.include_router(feature_router)
app.include_router(login_router)
app.include_router(mail_router)
app.include_router(admin_mail_router)
app.include_router(game_router)
app.include_router(report_router)
app.include_router(persona_router)
app.include_router(workspace_router)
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
        or not payload.get("refresh_token")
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
        "refresh_token": payload["refresh_token"],
        "expires_in": payload["expires_in"],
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


def _resend_config() -> tuple[str, str, str]:
    load_dotenv(ENV_PATH, override=True)
    api_key = (os.getenv("RESEND_API_KEY") or "").strip()
    mail_from = (os.getenv("MAIL_FROM") or "kwonsee <sky@kwonsee.com>").strip()
    mail_to = (os.getenv("MAIL_TO") or "sky@kwonsee.com").strip()
    return api_key, mail_from, mail_to


# 메일 보내기 창(리모콘)·메일 관리의 [메일 쓰기]가 이 주소로 보낸다. 발송은 Resend SDK 로 한다.
@app.post("/send-email")
async def send_email(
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

    resend_api_key, mail_from, mail_to = _resend_config()
    if not resend_api_key:
        raise HTTPException(
            status_code=503,
            detail="서버 메일 발송 설정(RESEND_API_KEY)이 필요합니다. 위 메일 주소를 복사해 직접 발송해 주세요.",
        )
    mail_service = MailService()
    mail_service.require_storage()

    mail_attachments: list[dict[str, str]] = []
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
        mail_attachments.append(
            {"filename": filename, "content": base64.b64encode(content).decode("ascii")}
        )

    params: resend.Emails.SendParams = {
        "from": mail_from,
        "to": [mail_to],
        "reply_to": sender_email,
        "subject": f"[kwonsee 문의] {sender_email}",
        "text": f"회신받을 이메일: {sender_email}\n\n{body_text}",
    }
    if mail_attachments:
        params["attachments"] = [
            {"filename": attachment["filename"], "content": attachment["content"]}
            for attachment in mail_attachments
        ]

    # .env 를 요청마다 다시 읽으므로 키도 요청마다 넣는다. SDK 는 동기라 스레드에서 실행한다.
    resend.api_key = resend_api_key
    try:
        sent = await run_in_threadpool(resend.Emails.send, params)
    except Exception as exc:
        raise HTTPException(
            status_code=502,
            detail="메일 서버 전송 중 오류가 발생했습니다. 위 메일 주소를 복사해 발송해 주세요.",
        ) from exc
    if not sent.get("id"):
        raise HTTPException(
            status_code=502,
            detail="메일 서버 전송 중 오류가 발생했습니다. 위 메일 주소를 복사해 발송해 주세요.",
        )

    await mail_service.save_mail(
        sender_email,
        body_text,
        [str(attachment["filename"]) for attachment in mail_attachments],
    )

    return {"ok": True, "detail": "메일이 성공적으로 전송되었습니다."}
