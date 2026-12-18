# 주요 결정

## 메일 발송과 메일 목록

- 문의 메일은 백엔드 `POST /send-email`에서 Resend SDK로 보낸다. 보내는 주소는 `MAIL_FROM`(기본 `kwonsee <sky@kwonsee.com>`), 받는 주소는 `MAIL_TO`(기본 `sky@kwonsee.com`)이다. `sky@kwonsee.com`은 Cloudflare Email Routing으로 관리자 Gmail에 전달된다.
- 보낸 메일은 Supabase `mails` 테이블에 기록한다. 테이블은 RLS를 켜고 정책을 두지 않아, 백엔드의 `SUPABASE_SECRET_KEY`로만 읽고 쓴다.
- 기록할 저장소 설정이 없으면 메일을 보내기 전에 503으로 실패한다. 보낸 메일이 목록에서 빠지는 일을 막기 위해서다.
- 메일 목록(`GET /mail/list`)에는 방문자 이메일과 문의 내용이 있으므로, 로그인 토큰을 Supabase에서 확인하고 `ADMIN_EMAILS`에 있는 관리자만 볼 수 있게 한다.
