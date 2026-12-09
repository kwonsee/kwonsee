// 메일 보내기 창 열림 상태: 리모콘의 메일 버튼과 MailDialog가 함께 쓴다.
import { create } from "zustand";

type MailState = {
  open: boolean;
  setOpen: (open: boolean) => void;
};

export const useMailStore = create<MailState>()((set) => ({
  open: false,
  setOpen: (open) => set({ open }),
}));
