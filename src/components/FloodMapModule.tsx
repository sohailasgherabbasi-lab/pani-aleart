import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { Phone } from 'lucide-react';
import {
  EMERGENCY_CONTACTS,
  getSafeRouteRecommendation,
  HYDRANTS,
  KARACHI_CENTER,
  RO_PLANTS,
  ROAD_ALERTS,
} from '../data/karachiData';
import type { ComplaintDoc } from '../types';

interface FloodMapModuleProps {
  heading: string;
  subtitle: string;
  complaints: ComplaintDoc[];
  onPickMapLocation: (coords: { lat: number; lng: number }) => void;
}

type MapFilter = 'all' | 'Blocked' | 'Waterlogged' | 'Safe' | 'RO' | 'Hydrants';

const MAP_FILTERS: { id: MapFilter; label: string }[] = [
  { id: 'all', label: 'All layers' },
  { id: 'Blocked', label: 'Blocked' },
  { id: 'Waterlogged', label: 'Waterlogged' },
  { id: 'Safe', label: 'Safe' },
  { id: 'RO', label: 'Free RO plants' },
  { id: 'Hydrants', label: 'Hydrants' },
];

function escapePopup(text: string): string {
  return text.replace(/[&<>"']/g, (char) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char] || char)
  );
}

export const FloodMapModule: React.FC<FloodMapModuleProps> = ({
  heading,
  subtitle,
  complaints,
  onPickMapLocation,
}) => {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  const [activeFilter, setActiveFilter] = useState<MapFilter>('all');
  const [selectedCoords, setSelectedCoords] = useState<{ lat: number; lng: number } | null>(null);

  const [routeFrom, setRouteFrom] = useState('North Karachi / Surjani');
  const [routeTo, setRouteTo] = useState('Saddar / II Chundrigar');
  const [routeAdvice, setRouteAdvice] = useState(() =>
    getSafeRouteRecommendation('North Karachi / Surjani', 'Saddar / II Chundrigar')
  );

  // Initialize Leaflet with CartoDB Voyager + Esri Street + Esri Satellite (no OSM 403 block)
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: KARACHI_CENTER,
      zoom: 11,
      zoomControl: true,
    });

    const cartoVoyager = L.tileLayer(
      'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png',
      {
        subdomains: 'abcd',
        maxZoom: 19,
        attribution: '&copy; OpenStreetMap &copy; CARTO',
      }
    );

    const esriStreet = L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',
      {
        maxZoom: 19,
        attribution: 'Tiles &copy; Esri',
      }
    );

    const esriSatellite = L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      {
        maxZoom: 19,
        attribution: 'Tiles &copy; Esri',
      }
    );

    cartoVoyager.addTo(map);
    L.control
      .layers(
        {
          'Street Map (Carto)': cartoVoyager,
          'Esri Road Map': esriStreet,
          'Satellite View': esriSatellite,
        },
        undefined,
        { position: 'topright' }
      )
      .addTo(map);

    // Automatic fallback if CartoDB tiles fail
    cartoVoyager.on('tileerror', () => {
      if (!map.hasLayer(esriStreet)) {
        map.removeLayer(cartoVoyager);
        esriStreet.addTo(map);
      }
    });

    const group = L.layerGroup().addTo(map);
    map.on('click', (event: L.LeafletMouseEvent) => {
      const coords = {
        lat: Number(event.latlng.lat.toFixed(4)),
        lng: Number(event.latlng.lng.toFixed(4)),
      };
      setSelectedCoords(coords);
    });

    mapRef.current = map;
    layerGroupRef.current = group;

    const timer = window.setTimeout(() => map.invalidateSize(), 120);
    return () => {
      window.clearTimeout(timer);
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  // Plot pins when filter or live Firestore complaints change
  useEffect(() => {
    const group = layerGroupRef.current;
    if (!group) return;
    group.clearLayers();

    // Road alerts
    ROAD_ALERTS.forEach((road) => {
      if (
        activeFilter !== 'all' &&
        activeFilter !== 'Blocked' &&
        activeFilter !== 'Waterlogged' &&
        activeFilter !== 'Safe'
      ) {
        return;
      }
      if (activeFilter !== 'all' && road.status !== activeFilter) return;

      const color =
        road.status === 'Blocked'
          ? '#b91c1c'
          : road.status === 'Waterlogged'
          ? '#b45309'
          : '#15803d';

      L.circleMarker([road.lat, road.lng], {
        radius: 9,
        color: '#ffffff',
        weight: 2,
        fillColor: color,
        fillOpacity: 0.92,
      })
        .bindPopup(
          `<div style="font-size:13px;line-height:1.4;"><strong>${escapePopup(
            road.name
          )}</strong><br/>Status: <strong>${escapePopup(road.status)}</strong><br/>${escapePopup(
            road.detail
          )}</div>`
        )
        .addTo(group);
    });

    // Live Firestore complaints
    if (activeFilter === 'all') {
      complaints.forEach((c) => {
        if (!Number.isFinite(c.lat) || !Number.isFinite(c.lng)) return;
        const fill =
          c.category === 'Flooded Street'
            ? '#dc2626'
            : c.category === 'Pipe Leakage'
            ? '#0369a1'
            : '#b45309';
        L.circleMarker([c.lat, c.lng], {
          radius: 7,
          color: '#ffffff',
          weight: 2,
          fillColor: fill,
          fillOpacity: 0.9,
        })
          .bindPopup(
            `<div style="font-size:13px;line-height:1.4;"><strong>${escapePopup(
              c.ticketId
            )} · ${escapePopup(c.category)}</strong><br/>${escapePopup(
              c.location
            )}<br/>Status: ${escapePopup(c.status)}</div>`
          )
          .addTo(group);
      });
    }

    // Free RO plants
    if (activeFilter === 'all' || activeFilter === 'RO') {
      RO_PLANTS.forEach((plant) => {
        L.circleMarker([plant.lat, plant.lng], {
          radius: 8,
          color: '#ffffff',
          weight: 2,
          fillColor: '#0f766e',
          fillOpacity: 0.95,
        })
          .bindPopup(
            `<div style="font-size:13px;line-height:1.4;"><strong>${escapePopup(
              plant.name
            )}</strong><br/>${escapePopup(plant.timing)}<br/>${escapePopup(plant.access)}</div>`
          )
          .addTo(group);
      });
    }

    // Official Hydrants
    if (activeFilter === 'all' || activeFilter === 'Hydrants') {
      HYDRANTS.forEach((hydrant) => {
        L.circleMarker([hydrant.lat, hydrant.lng], {
          radius: 8,
          color: '#ffffff',
          weight: 2,
          fillColor: '#1e3a8a',
          fillOpacity: 0.95,
        })
          .bindPopup(
            `<div style="font-size:13px;line-height:1.4;"><strong>${escapePopup(
              hydrant.name
            )}</strong><br/>Zone: ${escapePopup(hydrant.zone)}</div>`
          )
          .addTo(group);
      });
    }
  }, [activeFilter, complaints]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">{heading}</h1>
        <p className="text-sm text-slate-600 mt-1">{subtitle}</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        <section className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="text-base font-semibold text-slate-900">Live Karachi map</h2>
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto no-scrollbar">
              {MAP_FILTERS.map((flt) => (
                <button
                  key={flt.id}
                  onClick={() => setActiveFilter(flt.id)}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer ${
                    activeFilter === flt.id
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {flt.label}
                </button>
              ))}
            </div>
          </div>

          <div
            ref={mapContainerRef}
            className="w-full h-[420px] rounded-lg border border-slate-200 overflow-hidden"
            aria-label="Interactive Karachi Flood and Water Map"
          />

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-600">
            <div className="flex items-center gap-4 flex-wrap">
              <span className="text-red-700 font-medium">Red: Blocked / Flooded</span>
              <span className="text-amber-700 font-medium">Amber: Waterlogged</span>
              <span className="text-emerald-700 font-medium">Green: Safe / Clear</span>
              <span className="text-teal-700 font-medium">Teal: Free RO</span>
              <span className="text-[#0369a1] font-medium">Blue: Leaks / Hydrants</span>
            </div>
            {selectedCoords && (
              <button
                type="button"
                onClick={() => onPickMapLocation(selectedCoords)}
                className="px-3 py-1.5 text-xs font-medium bg-[#0369a1] text-white rounded-lg hover:bg-[#075985] whitespace-nowrap shrink-0 cursor-pointer"
              >
                Report at {selectedCoords.lat}, {selectedCoords.lng}
              </button>
            )}
          </div>
        </section>

        <div className="space-y-6">
          <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-3.5">
            <h2 className="text-base font-semibold text-slate-900">Safe route suggestion</h2>
            <div className="space-y-3">
              <div>
                <label htmlFor="route-from" className="block text-xs font-medium text-slate-700 mb-1">
                  Origin
                </label>
                <select
                  id="route-from"
                  value={routeFrom}
                  onChange={(e) => setRouteFrom(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white text-slate-900"
                >
                  <option>North Karachi / Surjani</option>
                  <option>Gulshan / University Rd</option>
                  <option>Korangi / Landhi</option>
                  <option>Clifton / Saddar</option>
                </select>
              </div>
              <div>
                <label htmlFor="route-to" className="block text-xs font-medium text-slate-700 mb-1">
                  Destination
                </label>
                <select
                  id="route-to"
                  value={routeTo}
                  onChange={(e) => setRouteTo(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white text-slate-900"
                >
                  <option>Saddar / II Chundrigar</option>
                  <option>Shahrah-e-Faisal / Airport</option>
                  <option>DHA / Clifton</option>
                  <option>Nazimabad / SITE</option>
                </select>
              </div>
              <button
                type="button"
                onClick={() => setRouteAdvice(getSafeRouteRecommendation(routeFrom, routeTo))}
                className="w-full px-4 py-2 text-sm font-medium bg-[#0369a1] text-white rounded-lg hover:bg-[#075985] cursor-pointer"
              >
                Find safe corridor
              </button>
              <p className="text-xs text-slate-700 leading-relaxed pt-2 border-t border-slate-100">
                {routeAdvice}
              </p>
            </div>
          </section>

          <section className="bg-white border border-slate-200 rounded-xl p-5">
            <h2 className="text-base font-semibold text-slate-900 pb-3 border-b border-slate-100">
              Major roads and underpasses
            </h2>
            <div className="divide-y divide-slate-100">
              {ROAD_ALERTS.map((road) => {
                const tone =
                  road.status === 'Blocked'
                    ? 'text-red-700'
                    : road.status === 'Waterlogged'
                    ? 'text-amber-700'
                    : 'text-emerald-700';
                return (
                  <div key={road.id} className="py-3">
                    <div className="flex items-baseline justify-between gap-2 text-sm">
                      <span className="font-medium text-slate-900">{road.name}</span>
                      <span className={`text-xs font-semibold shrink-0 ${tone}`}>{road.status}</span>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">{road.detail}</p>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </div>

      {/* Emergency Helplines */}
      <section className="bg-white border border-slate-200 rounded-xl p-5">
        <div className="pb-3 border-b border-slate-100 mb-3">
          <h2 className="text-base font-semibold text-slate-900">Karachi emergency helplines</h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {EMERGENCY_CONTACTS.map((contact) => (
            <a
              key={contact.phone}
              href={`tel:${contact.phone}`}
              className="flex items-start justify-between gap-3 py-2.5 border-b border-slate-100 sm:border-b-0 hover:text-[#0369a1]"
            >
              <div>
                <div className="text-sm font-semibold text-slate-900">{contact.name}</div>
                <div className="text-xs text-slate-500 mt-0.5">{contact.role}</div>
              </div>
              <span className="inline-flex items-center gap-1.5 font-mono tabular-nums text-sm font-semibold text-red-700 shrink-0">
                <Phone className="w-3.5 h-3.5" />
                {contact.phone}
              </span>
            </a>
          ))}
        </div>
      </section>
    </div>
  );
};
