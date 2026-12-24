import React, { useState } from 'react';
import { CONSERVATION_TIPS } from '../data/karachiData';

interface ConservationModuleProps {
  heading: string;
  subtitle: string;
}

export const ConservationModule: React.FC<ConservationModuleProps> = ({ heading, subtitle }) => {
  const [members, setMembers] = useState(5);
  const [showerMinutes, setShowerMinutes] = useState(8);
  const [laundryLoads, setLaundryLoads] = useState(4);
  const [tapMinutes, setTapMinutes] = useState(6);

  const litersPerDay = Math.round(
    members * showerMinutes * 9 + (laundryLoads * 60) / 7 + members * tapMinutes * 6 + members * 12
  );
  const gallonsPerDay = Math.round(litersPerDay / 3.785);
  const monthlyTankers = ((gallonsPerDay * 30) / 1000).toFixed(1);
  const perCapita = Math.round(litersPerDay / members);

  const rating =
    perCapita <= 115
      ? {
          label: 'Efficient',
          tone: 'text-emerald-700',
          tip: `At ${perCapita} L/person/day your household sits below the typical Karachi demand baseline. Collecting RO reject water can push this lower.`,
        }
      : perCapita <= 165
      ? {
          label: 'Moderate',
          tone: 'text-amber-700',
          tip: `At ${perCapita} L/person/day, cutting shower time by 2 minutes saves ${
            members * 18
          } L every day.`,
        }
      : {
          label: 'High usage',
          tone: 'text-red-700',
          tip: `At ${perCapita} L/person/day, inspect overhead tank float valves and flush cisterns for silent leaks.`,
        };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">{heading}</h1>
        <p className="text-sm text-slate-600 mt-1">{subtitle}</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-5">
          <div className="pb-3 border-b border-slate-100">
            <h2 className="text-base font-semibold text-slate-900">
              Household water usage calculator
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Adjust sliders to estimate daily demand and monthly tanker equivalents.
            </p>
          </div>

          <div className="space-y-4">
            <label className="block space-y-1.5">
              <div className="flex justify-between text-sm">
                <span className="text-slate-700">Family members</span>
                <span className="font-mono tabular-nums font-semibold text-slate-900">{members}</span>
              </div>
              <input
                type="range"
                min={1}
                max={15}
                value={members}
                onChange={(e) => setMembers(Number(e.target.value))}
                className="w-full accent-[#0369a1]"
              />
            </label>

            <label className="block space-y-1.5">
              <div className="flex justify-between text-sm">
                <span className="text-slate-700">Average shower duration (minutes)</span>
                <span className="font-mono tabular-nums font-semibold text-slate-900">
                  {showerMinutes} min
                </span>
              </div>
              <input
                type="range"
                min={2}
                max={25}
                value={showerMinutes}
                onChange={(e) => setShowerMinutes(Number(e.target.value))}
                className="w-full accent-[#0369a1]"
              />
            </label>

            <label className="block space-y-1.5">
              <div className="flex justify-between text-sm">
                <span className="text-slate-700">Laundry loads per week</span>
                <span className="font-mono tabular-nums font-semibold text-slate-900">
                  {laundryLoads} loads
                </span>
              </div>
              <input
                type="range"
                min={1}
                max={14}
                value={laundryLoads}
                onChange={(e) => setLaundryLoads(Number(e.target.value))}
                className="w-full accent-[#0369a1]"
              />
            </label>

            <label className="block space-y-1.5">
              <div className="flex justify-between text-sm">
                <span className="text-slate-700">Wuzu and dishwashing per person (min/day)</span>
                <span className="font-mono tabular-nums font-semibold text-slate-900">
                  {tapMinutes} min
                </span>
              </div>
              <input
                type="range"
                min={2}
                max={15}
                value={tapMinutes}
                onChange={(e) => setTapMinutes(Number(e.target.value))}
                className="w-full accent-[#0369a1]"
              />
            </label>
          </div>

          <div className="pt-4 border-t border-slate-100 space-y-2">
            <div className="flex items-baseline justify-between gap-4">
              <div>
                <div className="text-xs text-slate-500 font-medium">Estimated daily consumption</div>
                <div className="text-3xl font-semibold font-mono tabular-nums text-slate-900 mt-0.5">
                  {litersPerDay.toLocaleString()} L / day
                </div>
              </div>
              <span className={`text-sm font-semibold ${rating.tone}`}>{rating.label}</span>
            </div>
            <div className="text-xs font-mono tabular-nums text-slate-600">
              {gallonsPerDay.toLocaleString()} gallons / day · {monthlyTankers} tankers (1,000 gal) / month
            </div>
            <p className="text-xs text-slate-600 leading-relaxed pt-1">{rating.tip}</p>
          </div>
        </section>

        <section className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="pb-3 border-b border-slate-100">
            <h2 className="text-base font-semibold text-slate-900">
              Daily water-saving and leak prevention guide
            </h2>
          </div>
          <div className="divide-y divide-slate-100">
            {CONSERVATION_TIPS.map((tip, index) => (
              <div key={tip.title} className="py-4 space-y-1">
                <div className="flex items-baseline justify-between gap-3">
                  <h3 className="text-sm font-semibold text-slate-900">
                    {index + 1}. {tip.title}
                  </h3>
                  <span className="text-xs font-mono text-emerald-700 shrink-0">{tip.saving}</span>
                </div>
                <p className="text-sm text-slate-600 leading-relaxed">{tip.detail}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};
