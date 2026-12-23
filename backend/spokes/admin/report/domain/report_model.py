from datetime import date
from typing import Literal

from pydantic import BaseModel


class ReportModel:
    def __init__(self):
        pass


# reported: 보고함, no_report: 보고하지 않는 날이거나 거래가 없던 날, unavailable: 자료를 받지 못함
ReportStatus = Literal["reported", "no_report", "unavailable"]


class StockReport(BaseModel):
    status: ReportStatus
    # status 가 reported 가 아닐 때의 이유
    message: str | None = None
    trade_date: date | None = None
    close_price: int | None = None
    change_price: int | None = None
    # 전 거래일 종가 대비 등락률(%)
    change_rate: float | None = None
    open_price: int | None = None
    high_price: int | None = None
    low_price: int | None = None
    volume: int | None = None


class DailyWeather(BaseModel):
    date: date
    description: str
    max_temperature: float
    min_temperature: float
    precipitation: float


class WeatherReport(BaseModel):
    status: ReportStatus
    message: str | None = None
    yesterday: DailyWeather | None = None
    today: DailyWeather | None = None


class DailyReport(BaseModel):
    report_date: date
    stock: StockReport
    weather: WeatherReport
