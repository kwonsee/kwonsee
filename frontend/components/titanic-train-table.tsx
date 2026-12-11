// 타이타닉 학습 데이터 테이블: 헤더는 train.csv 열을 한글로 표시하고, 바디는 백엔드(GET /titanic/train) 응답으로 채운다.

"use client";

import { useEffect, useState } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { apiGet } from "@/lib/api";

// 백엔드 페이로드 형식 (backend/titanic/model/titanic_model.py 의 TrainPassenger)
type TrainPassenger = {
  passenger_id: number;
  survived: number;
  pclass: number;
  name: string;
  sex: string;
  age: number | null;
  sib_sp: number;
  parch: number;
  ticket: string;
  fare: number | null;
  cabin: string | null;
  embarked: string | null;
};

// train.csv 열 순서: PassengerId, Survived, Pclass, Name, Sex, Age, SibSp, Parch, Ticket, Fare, Cabin, Embarked
const TRAIN_COLUMNS: { key: keyof TrainPassenger; label: string }[] = [
  { key: "passenger_id", label: "승객 번호" },
  { key: "survived", label: "생존 여부" },
  { key: "pclass", label: "객실 등급" },
  { key: "name", label: "이름" },
  { key: "sex", label: "성별" },
  { key: "age", label: "나이" },
  { key: "sib_sp", label: "형제·배우자 수" },
  { key: "parch", label: "부모·자녀 수" },
  { key: "ticket", label: "티켓 번호" },
  { key: "fare", label: "요금" },
  { key: "cabin", label: "객실 번호" },
  { key: "embarked", label: "승선 항구" },
];

export function TitanicTrainTable() {
  const [passengers, setPassengers] = useState<TrainPassenger[]>([]);
  const [loadError, setLoadError] = useState(false);
  const [notReady, setNotReady] = useState(false);

  useEffect(() => {
    let ignore = false;
    async function loadPassengers() {
      try {
        const response = await apiGet("/titanic/train");
        if (!response.ok) throw new Error("요청 실패");
        const payload: TrainPassenger[] | null = await response.json();
        // 백엔드가 아직 데이터를 주지 않으면(null) 바디를 비워 두고 준비 중으로 안내한다.
        if (payload === null) {
          if (!ignore) setNotReady(true);
          return;
        }
        if (!Array.isArray(payload)) throw new Error("목록 아님");
        if (!ignore) setPassengers(payload);
      } catch {
        if (!ignore) setLoadError(true);
      }
    }
    loadPassengers();
    return () => {
      ignore = true;
    };
  }, []);

  return (
    <>
      <Table>
        <TableHeader>
          <TableRow>
            {TRAIN_COLUMNS.map((column) => (
              <TableHead key={column.key}>{column.label}</TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {passengers.map((passenger) => (
            <TableRow key={passenger.passenger_id}>
              {TRAIN_COLUMNS.map((column) => (
                <TableCell key={column.key}>{passenger[column.key] ?? "-"}</TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {loadError && (
        <p role="alert" className="mt-2 text-sm text-red-500">
          백엔드에 연결할 수 없어 학습 데이터를 불러오지 못했습니다.
        </p>
      )}
      {notReady && (
        <p role="status" className="mt-2 text-sm text-foreground/70">
          학습 데이터가 아직 준비되지 않았습니다.
        </p>
      )}
    </>
  );
}
