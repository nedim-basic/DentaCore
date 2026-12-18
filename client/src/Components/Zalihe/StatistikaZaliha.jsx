
const StatistikaZaliha = ({ statistike }) => {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {statistike.map((statistika) => {
        const Ikona = statistika.ikona;

        return (
          <div
            key={statistika.naziv}
            className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-800"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
                  {statistika.naziv}
                </p>
                <p className="mt-2 text-3xl font-bold text-slate-900 dark:text-white">
                  {statistika.vrijednost}
                </p>
              </div>

              <div
                className={`flex h-12 w-12 items-center justify-center rounded-xl ${statistika.pozadina}`}
              >
                <Ikona size={23} className={statistika.boja} />
              </div>
            </div>

            <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
              {statistika.opis}
            </p>
          </div>
        );
      })}
    </div>
  );
};

export default StatistikaZaliha;
