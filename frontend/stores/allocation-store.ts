// CCTV 배분 결과 상태: 시뮬레이션 설정의 전송으로 백엔드(POST /seoul/allocation)가 돌려준 결과만 담는다.
// 시뮬레이션 설정의 표와 자치구 지도(신규 배분 지표)가 함께 읽는다. 새로고침하면 비워진다.
import { create } from "zustand";

// 백엔드 계약 (backend/seoul/model/allocation_result.py 의 AllocationResult·DistrictAllocation)
export type StrategyName = "equal" | "proportional" | "weighted" | "greedy" | "integer_programming";
export type DistrictAllocation = {
  district: string;
  cctv_count: number;
  allocated_count: number;
  allocated_level: number;
  crime_arrest_rate: number;
  expected_arrest_rate: number;
};
export type AllocationResult = {
  year: number;
  total_cctv: number;
  minimum_per_district: number;
  maximum_per_district: number;
  strategy: StrategyName;
  seoul_arrest_rate: number;
  expected_seoul_arrest_rate: number;
  allocations: DistrictAllocation[];
};

type AllocationState = {
  result: AllocationResult | null;
  setResult: (result: AllocationResult | null) => void;
};

export const useAllocationStore = create<AllocationState>()((set) => ({
  result: null,
  setResult: (result) => set({ result }),
}));
