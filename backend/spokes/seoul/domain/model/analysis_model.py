from typing import Literal

from pydantic import BaseModel

# 화면 탭: 범죄 상관관계 / 유형별 히트맵
ChartGroup = Literal["crime_correlation", "type_heatmap"]


class SeoulChart(BaseModel):
    """분석 그래프 하나 (GET /seoul/charts). 그림은 image_path 로 받는다."""
    chart_id: str
    group: ChartGroup
    label: str           # 화면 버튼 이름
    description: str     # 그래프 설명 (계산한 수치 포함)
    image_path: str      # 그림 주소 (GET /seoul/charts/{chart_id}.png)
    width: int           # 그림 너비(px)
    height: int          # 그림 높이(px)
