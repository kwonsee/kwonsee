// 서울 CCTV 섹션: 목차에서 누른 번호(주소의 #section-번호)에 맞는 섹션만 보여 준다.
// 주소에 번호가 없으면 isDefault 섹션을 보여 준다.
"use client";

import { useEffect, useSyncExternalStore, type ReactNode } from "react";

function subscribeHash(onChange: () => void) {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
}

type CctvSectionProps = {
  id: number;
  isDefault?: boolean;
  children: ReactNode;
};

export function CctvSection({ id, isDefault = false, children }: CctvSectionProps) {
  const hash = useSyncExternalStore(
    subscribeHash,
    () => window.location.hash,
    () => "",
  );
  const selected = hash === `#section-${id}`;
  const open = selected || (hash === "" && isDefault);

  // 숨겨져 있던 섹션은 이동할 대상이 없었으므로, 펼친 뒤에 직접 스크롤한다.
  useEffect(() => {
    if (selected) document.getElementById(`section-${id}`)?.scrollIntoView();
  }, [selected, id]);

  if (!open) return null;

  return <>{children}</>;
}
