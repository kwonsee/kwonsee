# 타이타닉 캐글 제출 파일 생성: 교차검증 점수가 가장 높은 알고리즘으로 예측해 submission.csv 를 만든다.
# 실행: VS Code 실행 버튼 또는 backend 폴더에서 python -m spokes.titanic.submit_titanic
# XGBoost 전략 때문에 requirements-local.txt 설치가 필요하다.
import sys
from pathlib import Path

# 파일을 직접 실행해도 titanic 패키지를 찾을 수 있도록 backend 폴더를 import 경로에 넣는다.
sys.path.insert(0, str(Path(__file__).resolve().parents[4]))

from spokes.workspace.titanic.use_cases.interactors.titanic_interactor import (
    TitanicService,
)

SUBMISSION_CSV = Path(__file__).resolve().parent / "submission.csv"


def main() -> None:
    service = TitanicService()
    service.preprocess()

    scores = service.learning()
    best = max(service.strategies, key=lambda strategy: scores[strategy.name])
    print(f"[TITANIC] 선택: {best.name} (교차검증 정확도 {scores[best.name]:.4f})")

    service.postprocessing(best)
    rows = service.submit(SUBMISSION_CSV)
    print(f"[TITANIC] 제출 파일 저장: {SUBMISSION_CSV} ({len(rows)}행)")


if __name__ == "__main__":
    main()
