"use client";

import { RUBRIC } from "@/lib/course";
import { useI18n } from "./I18nProvider";
import { TrophyIcon } from "./icons";

export function Rubric() {
  const { m } = useI18n();
  const total = RUBRIC.reduce((s, r) => s + r.points, 0);
  return (
    <section className="overflow-hidden rounded-card border border-line bg-white shadow-card">
      <div className="bg-gradient-navy flex items-center gap-2 px-4 py-3 text-white sm:px-5">
        <TrophyIcon className="size-5 text-orange" />
        <h2 className="text-lg font-bold">{m.rubric.title}</h2>
      </div>
      <table className="w-full text-start text-[0.95rem]">
        <caption className="sr-only">{m.rubric.caption}</caption>
        <thead className="sr-only">
          <tr>
            <th scope="col">{m.rubric.criterion}</th>
            <th scope="col">{m.rubric.points}</th>
          </tr>
        </thead>
        <tbody>
          {RUBRIC.map((r) => (
            <tr key={r.id} className="border-b border-line">
              <th scope="row" className="px-4 py-3 text-start font-medium sm:px-5">
                {m.course.rubric[r.id]}
              </th>
              <td className="px-4 py-3 text-end font-bold whitespace-nowrap sm:px-5">{m.rubric.pointsValue(r.points)}</td>
            </tr>
          ))}
          <tr className="bg-orange-soft">
            <th scope="row" className="px-4 py-3 text-start font-bold sm:px-5">
              {m.rubric.total}
            </th>
            <td className="px-4 py-3 text-end text-lg font-black whitespace-nowrap sm:px-5">{m.rubric.pointsValue(total)}</td>
          </tr>
        </tbody>
      </table>
    </section>
  );
}
