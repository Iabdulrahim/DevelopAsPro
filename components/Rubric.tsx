import { RUBRIC } from "@/lib/course";
import { TrophyIcon } from "./icons";

export function Rubric() {
  const total = RUBRIC.reduce((s, r) => s + r.points, 0);
  return (
    <section className="overflow-hidden rounded-card border border-line bg-white shadow-card">
      <div className="bg-gradient-navy flex items-center gap-2 px-4 py-3 text-white sm:px-5">
        <TrophyIcon className="size-5 text-orange" />
        <h2 className="text-lg font-bold">Final Competition Rubric</h2>
      </div>
      <table className="w-full text-left text-[0.95rem]">
        <caption className="sr-only">How judges score the final project</caption>
        <thead className="sr-only">
          <tr>
            <th scope="col">Criterion</th>
            <th scope="col">Points</th>
          </tr>
        </thead>
        <tbody>
          {RUBRIC.map((r) => (
            <tr key={r.criterion} className="border-b border-line">
              <th scope="row" className="px-4 py-3 font-medium sm:px-5">
                {r.criterion}
              </th>
              <td className="px-4 py-3 text-right font-bold whitespace-nowrap sm:px-5">{r.points} points</td>
            </tr>
          ))}
          <tr className="bg-orange-soft">
            <th scope="row" className="px-4 py-3 font-bold sm:px-5">
              Total
            </th>
            <td className="px-4 py-3 text-right text-lg font-black whitespace-nowrap sm:px-5">{total} points</td>
          </tr>
        </tbody>
      </table>
    </section>
  );
}
