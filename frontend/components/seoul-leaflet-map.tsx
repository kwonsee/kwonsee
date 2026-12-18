// 서울 구별 Leaflet 지도 (backend/seoul/data/derived data/seoul_map.html 을 옮긴 것). 경찰서 위치는 비공개 자료라 넣지 않는다.
// leaflet 이 불러오는 순간 window 를 읽으므로 seoul-map.tsx 에서 ssr: false 로 불러온다.
"use client";

import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useMemo } from "react";
import { MapContainer, Marker, Polygon, TileLayer } from "react-leaflet";

type Boundary = [number, number][];

type SeoulLeafletMapProps = {
  districts: { district: string; boundary: Boundary }[];
  // 구 이름 → 선택한 지표의 5분위(1~5)
  levels: Record<string, number>;
  levelColors: string[];
  showNames: boolean;
  selectedName: string | null;
  // 마우스를 올린 구 / 클릭한 구
  onHover: (district: string) => void;
  onPin: (district: string) => void;
};

const BOUNDS: L.LatLngBoundsExpression = [
  [37.42, 126.76],
  [37.705, 127.19],
];

// 구 이름을 놓을 무게중심 (경도, 위도)
function centerOf(points: Boundary): [number, number] {
  let area = 0;
  let x = 0;
  let y = 0;
  points.forEach(([x0, y0], index) => {
    const [x1, y1] = points[(index + 1) % points.length];
    const cross = x0 * y1 - x1 * y0;
    area += cross;
    x += (x0 + x1) * cross;
    y += (y0 + y1) * cross;
  });
  return [x / (3 * area), y / (3 * area)];
}

export default function SeoulLeafletMap({
  districts,
  levels,
  levelColors,
  showNames,
  selectedName,
  onHover,
  onPin,
}: SeoulLeafletMapProps) {
  // 백엔드 경계는 [경도, 위도], Leaflet 은 [위도, 경도] 순서다.
  const shapes = useMemo(
    () =>
      districts.map((item) => {
        const [longitude, latitude] = centerOf(item.boundary);
        return {
          district: item.district,
          positions: item.boundary.map(([lng, lat]) => [lat, lng] as [number, number]),
          center: [latitude, longitude] as [number, number],
          icon: L.divIcon({
            html: item.district,
            iconSize: [80, 16],
            iconAnchor: [40, 8],
            className:
              "pointer-events-none whitespace-nowrap text-center text-[13px] font-bold text-[#111] [text-shadow:2px_0_#fff,-2px_0_#fff,0_2px_#fff,0_-2px_#fff,1.5px_1.5px_#fff,-1.5px_1.5px_#fff,1.5px_-1.5px_#fff,-1.5px_-1.5px_#fff]",
          }),
        };
      }),
    [districts],
  );

  return (
    <MapContainer
      bounds={BOUNDS}
      zoomSnap={0.25}
      // 지도는 고정한다: 끌기·확대·축소를 모두 끈다.
      dragging={false}
      zoomControl={false}
      scrollWheelZoom={false}
      doubleClickZoom={false}
      touchZoom={false}
      boxZoom={false}
      keyboard={false}
      className="h-[26rem] w-full sm:h-[32rem]"
      style={{ background: "#e6e6e6", fontFamily: '"Malgun Gothic", sans-serif' }}
    >
      <TileLayer
        url="https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}"
        attribution="Tiles &copy; Esri &mdash; Esri, DeLorme, NAVTEQ"
        maxZoom={16}
      />
      {shapes.map((shape) => {
        const selected = shape.district === selectedName;
        return (
          <Polygon
            key={shape.district}
            positions={shape.positions}
            pathOptions={{
              color: selected ? "#222" : "#fff",
              weight: selected ? 3 : 1.5,
              fillColor: levelColors[(levels[shape.district] ?? 1) - 1],
              fillOpacity: 0.85,
            }}
            eventHandlers={{
              mouseover: () => onHover(shape.district),
              click: () => onPin(shape.district),
            }}
          />
        );
      })}
      {showNames &&
        shapes.map((shape) => (
          <Marker key={shape.district} position={shape.center} icon={shape.icon} interactive={false} keyboard={false} />
        ))}
    </MapContainer>
  );
}
