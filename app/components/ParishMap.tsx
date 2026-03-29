"use client";

import { useEffect } from "react";
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  useMap,
} from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import type { Parish } from "@/lib/parishes";

function makeIcon(isSelected: boolean) {
  const color = isSelected ? "#E8C97A" : "#C9A84C";
  const glow = isSelected
    ? "drop-shadow(0 0 6px rgba(232,201,122,0.8))"
    : "drop-shadow(0 2px 4px rgba(0,0,0,0.6))";
  return L.divIcon({
    className: "",
    html: `<svg width="22" height="32" viewBox="0 0 22 32" fill="none" xmlns="http://www.w3.org/2000/svg" style="filter:${glow};display:block">
      <path d="M11 0C4.925 0 0 4.925 0 11C0 19.25 11 32 11 32C11 32 22 19.25 22 11C22 4.925 17.075 0 11 0Z" fill="${color}"/>
      <rect x="9.5" y="4" width="3" height="14" rx="0.5" fill="#080D1A"/>
      <rect x="5" y="8" width="12" height="3" rx="0.5" fill="#080D1A"/>
    </svg>`,
    iconSize: [22, 32],
    iconAnchor: [11, 32],
    popupAnchor: [0, -34],
  });
}

function FlyTo({ parish }: { parish: Parish | null }) {
  const map = useMap();
  useEffect(() => {
    if (parish?.lat && parish?.lng) {
      map.flyTo([parish.lat, parish.lng], 15, { duration: 0.8 });
    }
  }, [parish, map]);
  return null;
}

interface Props {
  parishes: Parish[];
  selected: Parish | null;
  onSelect: (p: Parish) => void;
}

export default function ParishMap({ parishes, selected, onSelect }: Props) {
  const withCoords = parishes.filter((p) => p.lat && p.lng);

  return (
    <MapContainer
      center={[37.34, -121.89]}
      zoom={11}
      style={{ height: "100%", width: "100%" }}
      zoomControl={true}
    >
      <TileLayer
        url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
        maxZoom={19}
      />
      <FlyTo parish={selected} />
      {withCoords.map((p) => (
        <Marker
          key={p.name}
          position={[p.lat!, p.lng!]}
          icon={makeIcon(selected?.name === p.name)}
          eventHandlers={{ click: () => onSelect(p) }}
        >
          <Popup className="parish-popup">
            <div
              style={{
                background: "#0D1428",
                border: "1px solid rgba(201,168,76,0.35)",
                padding: "12px 14px",
                minWidth: 200,
                fontFamily: "var(--font-garamond, Georgia, serif)",
                color: "#F0E6C8",
              }}
            >
              <div
                style={{
                  fontFamily: "var(--font-cinzel, serif)",
                  color: "#C9A84C",
                  fontSize: 13,
                  fontWeight: 600,
                  marginBottom: 4,
                  lineHeight: 1.3,
                }}
              >
                {p.name}
              </div>
              {p.city && (
                <div style={{ fontSize: 12, color: "#A89878", marginBottom: 8 }}>
                  {p.city}
                </div>
              )}
              {p.mass_times.slice(0, 4).map((mt, i) => (
                <div
                  key={i}
                  style={{ fontSize: 12, color: "#D4C4A0", lineHeight: 1.6 }}
                >
                  <span style={{ color: "#C9A84C", marginRight: 4 }}>✦</span>
                  {mt.day} · {mt.time}
                  {mt.language && mt.language !== "English" && (
                    <span style={{ color: "#C0392B", marginLeft: 4 }}>
                      ({mt.language})
                    </span>
                  )}
                </div>
              ))}
              {p.mass_times.length > 4 && (
                <div style={{ fontSize: 11, color: "#5C4E35", marginTop: 4 }}>
                  +{p.mass_times.length - 4} more
                </div>
              )}
              {p.mass_times.length === 0 && (
                <div style={{ fontSize: 12, color: "#5C4E35", fontStyle: "italic" }}>
                  Schedule unavailable
                </div>
              )}
            </div>
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  );
}
