import httpx
import pandas as pd

GEOCODE_URL = "https://maps.googleapis.com/maps/api/geocode/json"

# 서울 31개 경찰서
STATION_NAMES = [
    "서울중부경찰서", "서울종로경찰서", "서울남대문경찰서", "서울서대문경찰서", "서울혜화경찰서",
    "서울용산경찰서", "서울성북경찰서", "서울동대문경찰서", "서울마포경찰서", "서울영등포경찰서",
    "서울성동경찰서", "서울동작경찰서", "서울광진경찰서", "서울서부경찰서", "서울강북경찰서",
    "서울금천경찰서", "서울중랑경찰서", "서울강남경찰서", "서울관악경찰서", "서울강서경찰서",
    "서울강동경찰서", "서울종암경찰서", "서울구로경찰서", "서울서초경찰서", "서울양천경찰서",
    "서울송파경찰서", "서울노원경찰서", "서울방배경찰서", "서울은평경찰서", "서울도봉경찰서",
    "서울수서경찰서",
]

# 이름으로 찾으면 근처 버스 정류장이 나오는 경찰서는 도로명 주소로 찾는다
STATION_ADDRESSES = {
    "서울강북경찰서": "서울 강북구 오패산로 406",
    "서울노원경찰서": "서울 노원구 노원로 283",
}


class gmapservice:
    def __init__(self, api_key: str):
        self.api_key = api_key

    def extract_police_ststion(self) -> pd.DataFrame:
        """구 이름순 경찰서 위치 (district, station_name, latitude, longitude, address)"""
        stations = []
        with httpx.Client(timeout=10.0) as client:
            for station_name in STATION_NAMES:
                address = STATION_ADDRESSES.get(station_name, station_name)
                response = client.get(
                    GEOCODE_URL,
                    params={"address": address, "language": "ko", "key": self.api_key},
                )
                payload = response.json()
                if payload["status"] != "OK":
                    raise RuntimeError(f"{station_name} 위치 조회 실패: {payload['status']}")

                result = payload["results"][0]
                # 주소 글자를 자르지 않고 구글이 구(sublocality_level_1)로 표시한 값만 쓴다
                district = next(
                    (
                        component["long_name"]
                        for component in result["address_components"]
                        if "sublocality_level_1" in component["types"]
                    ),
                    None,
                )
                if district is None:
                    raise RuntimeError(f"{station_name}의 자치구를 찾을 수 없습니다.")

                location = result["geometry"]["location"]
                stations.append(
                    {
                        "district": district,
                        "station_name": station_name,
                        "latitude": location["lat"],
                        "longitude": location["lng"],
                        "address": result["formatted_address"].removeprefix("대한민국 서울특별시 "),
                    }
                )
        return pd.DataFrame(stations).sort_values(
            ["district", "station_name"], ignore_index=True
        )
