# 타이타닉 알고리즘 테스트: 전처리 → 스코어링 → 후처리(예측)까지만 확인한다. (submit 제외)
# backend 폴더에서 실행: python -m pytest spokes/titanic/test_titanic.py -s
# XGBoost 전략 때문에 requirements-local.txt 설치가 필요하다.
from spokes.workspace.titanic.use_cases.interactors.titanic_interactor import (
    TitanicService,
)


class TestTitanic:

    def test_titanic(self):
        service = TitanicService()

        # 1) 전처리
        service.preprocess()
        assert len(service.train) == len(service.label) == 891
        assert len(service.test) == len(service.test_ids) == 418

        # 2) 스코어링: 모든 알고리즘의 5-fold 교차검증 정확도
        scores = service.learning()
        for name, score in sorted(scores.items(), key=lambda x: x[1], reverse=True):
            print(f"[TITANIC] {name}: {score:.4f}")
        assert set(scores) == {strategy.name for strategy in service.strategies}

        # 전원 사망으로 예측했을 때의 정확도보다는 모두 높아야 한다.
        baseline = (service.label == 0).mean()
        assert all(baseline < score <= 1 for score in scores.values())

        # 3) 후처리: 점수가 가장 높은 알고리즘으로 test 데이터를 예측
        best = max(service.strategies, key=lambda strategy: scores[strategy.name])
        predictions = service.postprocessing(best)
        print(f"[TITANIC] 선택: {best.name}, 예측 생존자: {sum(predictions)}명")
        assert service.strategy is best
        assert service.predictions == predictions
        assert len(predictions) == len(service.test_ids)
        assert set(predictions) == {0, 1}
