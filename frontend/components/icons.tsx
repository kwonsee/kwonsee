// 사이트 전용 아이콘: 타이타닉(배), 사주(수정구슬)

export function TitanicIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      stroke="currentColor"
      strokeWidth="4.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M29 13V6h6v7" />
      <path d="M19 19v-6h26v6" />
      <path d="M14 27v-8h36v8" />
      <path d="M14 48 8 29l24-8 24 8-6 19" />
      <line x1="32" y1="21" x2="32" y2="47" />
      <circle cx="16" cy="32.5" r="1.6" fill="currentColor" stroke="none" />
      <circle cx="20.5" cy="31" r="1.6" fill="currentColor" stroke="none" />
      <circle cx="25" cy="29.5" r="1.6" fill="currentColor" stroke="none" />
      <circle cx="39" cy="29.5" r="1.6" fill="currentColor" stroke="none" />
      <circle cx="43.5" cy="31" r="1.6" fill="currentColor" stroke="none" />
      <circle cx="48" cy="32.5" r="1.6" fill="currentColor" stroke="none" />
      <path d="M4 47q7 5 14 0t14 0 14 0 14 0" />
      <path d="M4 56q7 5 14 0t14 0 14 0 14 0" />
    </svg>
  );
}

// 사주 아이콘(수정구슬): 구슬 테두리 안에 초승달과 별 두 개, 아래에 받침. TitanicIcon과 같은 64 격자·선 굵기
export function SajuIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      stroke="currentColor"
      strokeWidth="4.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <circle cx="32" cy="27" r="21" />
      <g fill="currentColor" stroke="none">
        <path d="M23.06 20.45A10 10 0 1 0 35.56 32.95A9 9 0 0 1 23.06 20.45Z" />
        <path d="M43 19Q43 25 49 25Q43 25 43 31Q43 25 37 25Q43 25 43 19Z" />
        <path d="M37 10.5Q37 14 40.5 14Q37 14 37 17.5Q37 14 33.5 14Q37 14 37 10.5Z" />
        <path d="M22 52H42L50 60H14Z" />
      </g>
    </svg>
  );
}
