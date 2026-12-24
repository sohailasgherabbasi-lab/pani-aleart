import React from 'react';
import { CloudRain, Droplets, RefreshCw, Wind, AlertTriangle } from 'lucide-react';
import { NULLAH_GAUGES, RAIN_INTENSITY_DATA } from '../data/karachiData';
import type { WeatherState } from '../types';

interface WeatherModuleProps {
  heading: string;
  subtitle: string;
  weather: WeatherState;
  weatherLoading: boolean;
  onRefreshWeather: () => void;
  heavyRainAlert: boolean;
  isAdmin: boolean;
  onToggleRainAlert: () => void;
  alertUpdating: boolean;
}

export const WeatherModule: React.FC<WeatherModuleProps> = ({
  heading,
  subtitle,
  weather,
  weatherLoading,
  onRefreshWeather,
  heavyRainAlert,
  isAdmin,
  onToggleRainAlert,
  alertUpdating,
}) => {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">{heading}</h1>
          <p className="text-sm text-slate-600 mt-1">{subtitle}</p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {isAdmin && (
            <button
              onClick={onToggleRainAlert}
              disabled={alertUpdating}
              className={`px-3.5 py-2 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5 border ${
                heavyRainAlert
                  ? 'bg-red-700 text-white border-red-700 hover:bg-red-800'
                  : 'bg-white text-red-700 border-red-200 hover:bg-red-50'
              } disabled:opacity-60`}
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              {heavyRainAlert ? 'Clear Heavy Rain Warning' : 'Issue Heavy Rain Warning'}
            </button>
          )}
          <button
            onClick={onRefreshWeather}
            disabled={weatherLoading}
            className="px-3.5 py-2 text-xs font-medium bg-white border border-slate-200 text-slate-700 rounded-lg hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5 disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${weatherLoading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* Primary Weather Summary */}
      <section className="bg-[#0c2336] text-white rounded-xl p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="text-xs text-sky-200 flex items-center gap-2 flex-wrap">
              <span>Karachi, Sindh</span>
              <span aria-hidden="true">·</span>
              <span>{weather.condition}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono">
                {weather.source === 'live' ? `Open-Meteo ${weather.fetchedAt}` : 'Cached model'}
              </span>
            </div>
            <div className="flex items-baseline gap-5 flex-wrap">
              <span className="text-5xl font-semibold font-mono tabular-nums tracking-tight">
                {weather.tempC}°C
              </span>
              <div className="flex items-center gap-4 text-sm text-sky-100">
                <span className="flex items-center gap-1.5 font-mono tabular-nums">
                  <Droplets className="w-4 h-4 text-sky-300" />
                  {weather.humidity}%
                </span>
                <span className="flex items-center gap-1.5 font-mono tabular-nums">
                  <Wind className="w-4 h-4 text-sky-300" />
                  {weather.windKmh} km/h
                </span>
                <span className="flex items-center gap-1.5 font-mono tabular-nums">
                  <CloudRain className="w-4 h-4 text-sky-300" />
                  {weather.rainMm.toFixed(1)} mm
                </span>
              </div>
            </div>
            <p className="text-sm text-sky-100/90 max-w-xl">
              {heavyRainAlert
                ? 'Active heavy rain warning across low-lying corridors. Avoid underpasses and monitor nullah levels before traveling.'
                : 'Normal coastal watch. Keep rooftop drains and street storm grates clear ahead of monsoon spells.'}
            </p>
          </div>

          <div className="w-full lg:max-w-lg">
            <div className="text-xs text-sky-200 mb-2.5 font-medium">Next 6-hour rainfall outlook</div>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              {weather.hourly.map((slot) => (
                <div
                  key={slot.time}
                  className="bg-white/10 rounded-lg px-2.5 py-3 text-center border border-white/10"
                >
                  <div className="text-xs font-mono text-sky-100">{slot.time}</div>
                  <div className="mt-2 text-sm font-semibold font-mono tabular-nums text-white">
                    {slot.probability}%
                  </div>
                  <div className="mt-0.5 text-xs font-mono tabular-nums text-sky-200">
                    {slot.rainMm.toFixed(1)} mm
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Intensity and Nullah Capacity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        <section className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col">
          <div className="flex items-baseline justify-between gap-4 pb-3 border-b border-slate-100">
            <h2 className="text-base font-semibold text-slate-900">Area-wise rain intensity</h2>
            <span className="text-xs text-slate-500">Rolling 24h estimate</span>
          </div>
          <div className="divide-y divide-slate-100 mt-1 flex-1">
            {RAIN_INTENSITY_DATA.map((item) => {
              const colorClass =
                item.level === 'Heavy'
                  ? 'text-red-700'
                  : item.level === 'Moderate'
                  ? 'text-amber-700'
                  : 'text-sky-700';
              return (
                <div
                  key={item.area}
                  className="py-3 flex items-center justify-between gap-4 text-sm"
                >
                  <span className="font-medium text-slate-800">{item.area}</span>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="font-mono tabular-nums text-slate-600 text-xs">{item.mm}</span>
                    <span className={`text-xs font-semibold ${colorClass}`}>{item.level}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col">
          <div className="flex items-baseline justify-between gap-4 pb-3 border-b border-slate-100">
            <h2 className="text-base font-semibold text-slate-900">Nullah and drain capacity</h2>
            <span className="text-xs text-slate-500">Municipal watch levels</span>
          </div>
          <div className="space-y-4 mt-4 flex-1">
            {NULLAH_GAUGES.map((nullah) => {
              const barColor =
                nullah.state === 'Alert'
                  ? 'bg-red-600'
                  : nullah.state === 'Elevated'
                  ? 'bg-amber-600'
                  : 'bg-emerald-600';
              const textColor =
                nullah.state === 'Alert'
                  ? 'text-red-700'
                  : nullah.state === 'Elevated'
                  ? 'text-amber-700'
                  : 'text-emerald-700';
              return (
                <div key={nullah.name} className="space-y-1.5">
                  <div className="flex items-baseline justify-between gap-2 text-sm">
                    <span className="font-medium text-slate-900">{nullah.name}</span>
                    <span className={`font-mono tabular-nums text-xs font-semibold ${textColor}`}>
                      {nullah.capacityPct}% · {nullah.state}
                    </span>
                  </div>
                  <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${barColor}`}
                      style={{ width: `${nullah.capacityPct}%` }}
                    />
                  </div>
                  <p className="text-xs text-slate-500">{nullah.note}</p>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
};
