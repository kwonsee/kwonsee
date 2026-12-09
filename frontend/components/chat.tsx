// 챗 대화창: 질문을 백엔드(/chat)로 보내고 답변을 보여준다.
"use client";

import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiUrl } from "@/lib/api";
import { cn } from "@/lib/utils";

type Message = { role: string; text: string };

type ChatResponse = { answer: string };

export function Chat() {
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [sending, setSending] = useState(false);

  const conversation = useRef<HTMLElement>(null);

  useEffect(() => {
    const panel = conversation.current;
    if (panel) panel.scrollTop = panel.scrollHeight;
  }, [messages, sending]);

  async function sendQuestion(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = question.trim();
    if (!text || sending) return;

    setMessages((previous) => [...previous, { role: "나", text }]);
    setQuestion("");
    setSending(true);

    try {
      const response = await fetch(apiUrl("/chat"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: text }),
      });
      if (!response.ok) throw new Error("요청 실패");

      const { answer }: ChatResponse = await response.json();
      setMessages((previous) => [...previous, { role: "kwonsee", text: answer }]);
    } catch {
      setMessages((previous) => [
        ...previous,
        { role: "오류", text: "백엔드에 연결할 수 없습니다." },
      ]);
    } finally {
      setSending(false);
    }
  }

  return (
    <>
      <section
        ref={conversation}
        role="log"
        aria-label="대화 기록"
        className="min-h-0 flex-1 overflow-y-auto [overflow-wrap:anywhere]"
      >
        {messages.map((message, index) => {
          const isMine = message.role === "나";
          return (
            <article
              key={index}
              aria-label={isMine ? "내 질문" : message.role}
              className={cn(
                "whitespace-pre-wrap leading-relaxed",
                isMine
                  ? "mb-3 ml-auto mt-6 w-fit max-w-[80%] rounded-xl bg-muted px-3 py-2"
                  : "mb-6",
              )}
            >
              {!isMine && <strong>{message.role}</strong>}
              <div>{message.text}</div>
            </article>
          );
        })}
        {sending && <p className="text-muted-foreground">kwonsee가 답변을 준비하고 있습니다.</p>}
      </section>
      <form onSubmit={sendQuestion} className="flex items-center gap-2 py-2">
        <Label htmlFor="question" className="shrink-0">
          질문
        </Label>
        <Input
          id="question"
          placeholder="지구는 몇 번째 행성이야?"
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          required
          className="min-w-0 flex-1"
        />
        <Button disabled={sending} type="submit">
          {sending ? "응답 대기 중" : "보내기"}
        </Button>
      </form>
    </>
  );
}
