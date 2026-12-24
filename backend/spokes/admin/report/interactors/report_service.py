import asyncio
from datetime import date, datetime, timedelta, timezone

import httpx

from spokes.admin.report.domain.report_model import (
    DailyReport,
    DailyWeather,
    StockReport,
    WeatherReport,
)
from spokes.workspace.teamroom.interactors.workspace_service import WorkspaceService

KST = timezone(timedelta(hours=9))
SUNDAY, MONDAY = 6, 0

# 다음 금융: 한국거래소 정규장 종가 (네이버 일별 시세는 시간외 거래가 섞여 종가가 다르다)
STOCK_URL = "https://finance.daum.net/api/quote/A005930/days"
STOCK_REFERER = "https://finance.daum.net/quotes/A005930"
WEATHER_URL = "https://api.open-meteo.com/v1/forecast"
SEOUL = {"latitude": 37.5665, "longitude": 126.978}

# 세계기상기구(WMO) 날씨 코드
WEATHER_DESCRIPTIONS = {
    0: "맑음",
    1: "대체로 맑음",
    2: "구름 조금",
    3: "흐림",
    **dict.fromkeys((45, 48), "안개"),
    **dict.fromkeys((51, 53, 55), "이슬비"),
    **dict.fromkeys((56, 57, 66, 67), "어는 비"),
    **dict.fromkeys((61, 63, 65), "비"),
    **dict.fromkeys((71, 73, 75, 77), "눈"),
    **dict.fromkeys((80, 81, 82), "소나기"),
    **dict.fromkeys((85, 86), "소낙눈"),
    **dict.fromkeys((95, 96, 99), "천둥번개"),
}


class ReportService:
    def __init__(self):
        self.workspace_service = WorkspaceService()

    async def get_report(self, authorization: str | None) -> DailyReport:
        await self.workspace_service.require_admin(authorization)
        today = self._today()
        stock, weather = await asyncio.gather(
            self._stock_report(today), self._weather_report(today)
        )
        return DailyReport(report_date=today, stock=stock, weather=weather)

    @staticmethod
    def _today() -> date:
        return datetime.now(KST).date()

    async def _get_json(
        self, url: str, params: dict, headers: dict | None = None
    ) -> dict:
        async with httpx.AsyncClient(timeout=10.0) as client:
            response = await client.get(url, params=params, headers=headers)
        response.raise_for_status()
        return response.json()

    async def _stock_report(self, today: date) -> StockReport:
        """전일 삼성전자 주가. 일·월요일은 전날 장이 열리지 않아 보고하지 않는다."""
        if today.weekday() in (SUNDAY, MONDAY):
            return StockReport(
                status="no_report",
                message="일요일과 월요일은 주식 보고를 쉽니다.",
            )
        yesterday = today - timedelta(days=1)
        try:
            payload = await self._get_json(
                STOCK_URL,
                params={"symbolCode": "A005930", "page": 1, "perPage": 5},
                headers={"User-Agent": "Mozilla/5.0", "Referer": STOCK_REFERER},
            )
            row = next(
                (
                    item
                    for item in payload["data"]
                    if str(item["date"]).startswith(yesterday.isoformat())
                ),
                None,
            )
            if row is None:
                return StockReport(
                    status="no_report",
                    message=(
                        f"{yesterday.month}월 {yesterday.day}일은 거래 기록이 없습니다. "
                        "휴장일일 수 있습니다."
                    ),
                )
            return StockReport(
                status="reported",
                trade_date=yesterday,
                close_price=int(row["tradePrice"]),
                change_price=int(row["changePrice"]),
                change_rate=round(row["changeRate"] * 100, 2),
                open_price=int(row["openingPrice"]),
                high_price=int(row["highPrice"]),
                low_price=int(row["lowPrice"]),
                volume=int(row["accTradeVolume"]),
            )
        except (httpx.HTTPError, ValueError, KeyError, TypeError):
            return StockReport(
                status="unavailable", message="확인 불가: 주가 자료를 받지 못했습니다."
            )

    async def _weather_report(self, today: date) -> WeatherReport:
        """서울의 전일 날씨와 오늘 예보."""
        try:
            payload = await self._get_json(
                WEATHER_URL,
                params={
                    **SEOUL,
                    "daily": "weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum",
                    "timezone": "Asia/Seoul",
                    "start_date": (today - timedelta(days=1)).isoformat(),
                    "end_date": today.isoformat(),
                },
            )
            daily = payload["daily"]
            yesterday_weather, today_weather = (
                DailyWeather(
                    date=daily["time"][index],
                    description=WEATHER_DESCRIPTIONS.get(
                        daily["weather_code"][index], "확인 불가"
                    ),
                    max_temperature=daily["temperature_2m_max"][index],
                    min_temperature=daily["temperature_2m_min"][index],
                    precipitation=daily["precipitation_sum"][index],
                )
                for index in range(2)
            )
        except (httpx.HTTPError, ValueError, KeyError, IndexError, TypeError):
            return WeatherReport(
                status="unavailable", message="확인 불가: 날씨 자료를 받지 못했습니다."
            )
        return WeatherReport(
            status="reported", yesterday=yesterday_weather, today=today_weather
        )
