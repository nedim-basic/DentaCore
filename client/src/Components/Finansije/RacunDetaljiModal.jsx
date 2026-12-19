import { useState } from "react";
import { X, CreditCard, LoaderCircle, Ban } from "lucide-react";

const STATUS_BADGE = {
  Neplacen:
    "bg-red-50 text-red-700 border-red-200 dark:bg-red-950/60 dark:text-red-300 dark:border-red-800",
  "Djelimicno placen":
    "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800",
  Plaćen:
    "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800",
  Ponisten:
    "bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700",
};

const formatDate = (value) => {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("bs-BA");
};

const formatDateTime = (value) => {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("bs-BA", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const RacunDetaljiModal = ({
  open,
  racun,
  loading,
  saving,
  canUpdate,
  canCancel,
  onClose,
  onAddPlacanje,
  onCancelRacun,
}) => {
  const [iznos, setIznos] = useState(() =>
    racun && racun.PreostaliIznos > 0
      ? Number(racun.PreostaliIznos).toFixed(2)
      : "",
  );
  const [nacinPlacanja, setNacinPlacanja] = useState("Gotovina");
  const [referenca, setReferenca] = useState("");
  const [error, setError] = useState("");

  if (!open) return null;

  const canRecordPayment =
    canUpdate &&
    racun &&
    racun.Status !== "Plaćen" &&
    racun.Status !== "Ponisten" &&
    racun.PreostaliIznos > 0;

  const canBeCancelled =
    canCancel &&
    racun &&
    racun.Status !== "Ponisten" &&
    (!racun.Placanja || racun.Placanja.length === 0);

  const handlePaymentSubmit = async (e) => {
    e.preventDefault();
    setError("");

    const num = Number(iznos);
    if (!Number.isFinite(num) || num <= 0) {
      setError("Unesite ispravan pozitivan iznos.");
      return;
    }

    if (num > Number(racun.PreostaliIznos)) {
      setError("Iznos ne može biti veći od preostalog duga.");
      return;
    }

    try {
      await onAddPlacanje(racun.RacunID, {
        Iznos: num,
        NacinPlacanja: nacinPlacanja,
        Referenca: referenca.trim() || null,
      });
    } catch (err) {
      setError(err.message);
    }
  };

  const handleCancel = async () => {
    setError("");
    try {
      await onCancelRacun(racun.RacunID);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-2xl dark:border-slate-700 dark:bg-slate-900 dark:text-white">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <h2 className="text-lg font-bold">
              {racun ? `Račun ${racun.BrojRacuna}` : "Detalji računa"}
            </h2>
            {racun && (
              <span
                className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                  STATUS_BADGE[racun.Status] ||
                  "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                }`}
              >
                {racun.Status}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-6 p-6">
          {loading || !racun ? (
            <div className="flex items-center justify-center py-12 text-slate-500 dark:text-slate-400">
              <LoaderCircle className="mr-2 h-5 w-5 animate-spin text-teal-600" />
              Učitavanje detalja računa...
            </div>
          ) : (
            <>
              {error && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-800 dark:bg-red-950/50 dark:text-red-300">
                  {error}
                </div>
              )}

              <div className="grid grid-cols-2 gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800/60 sm:grid-cols-4">
                <div>
                  <p className="text-[11px] font-semibold uppercase text-slate-500 dark:text-slate-400">
                    Pacijent
                  </p>
                  <p className="mt-0.5 text-sm font-semibold">
                    {racun.Pacijenti
                      ? `${racun.Pacijenti.Ime} ${racun.Pacijenti.Prezime}`
                      : "—"}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-semibold uppercase text-slate-500 dark:text-slate-400">
                    Datum izdavanja
                  </p>
                  <p className="mt-0.5 text-sm font-medium">
                    {formatDate(racun.DatumIzdavanja)}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-semibold uppercase text-slate-500 dark:text-slate-400">
                    Rok plaćanja
                  </p>
                  <p className="mt-0.5 text-sm font-medium">
                    {formatDate(racun.RokPlacanja)}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-semibold uppercase text-slate-500 dark:text-slate-400">
                    Preostalo za platiti
                  </p>
                  <p className="mt-0.5 text-sm font-bold">
                    {Number(racun.PreostaliIznos).toFixed(2)} KM
                  </p>
                </div>
              </div>

              {racun.Napomena && (
                <div className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm text-slate-600 dark:border-slate-700 dark:text-slate-300">
                  <span className="font-semibold text-slate-800 dark:text-white">
                    Napomena:{" "}
                  </span>
                  {racun.Napomena}
                </div>
              )}

              <div>
                <h3 className="mb-2 text-sm font-semibold">Stavke računa</h3>
                <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                      <tr>
                        <th className="px-4 py-2.5">Opis</th>
                        <th className="px-4 py-2.5 text-right">Količina</th>
                        <th className="px-4 py-2.5 text-right">Cijena</th>
                        <th className="px-4 py-2.5 text-right">Iznos</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {(racun.StavkeRacuna || []).map((s, idx) => {
                        const lineTotal =
                          s.Iznos !== undefined && s.Iznos !== null
                            ? Number(s.Iznos)
                            : Number(s.Kolicina) * Number(s.JedinicnaCijena);
                        return (
                          <tr key={s.StavkaID || idx}>
                            <td className="px-4 py-2.5 font-medium">{s.Opis}</td>
                            <td className="px-4 py-2.5 text-right text-slate-600 dark:text-slate-400">
                              {Number(s.Kolicina).toFixed(2)}
                            </td>
                            <td className="px-4 py-2.5 text-right text-slate-600 dark:text-slate-400">
                              {Number(s.JedinicnaCijena).toFixed(2)} KM
                            </td>
                            <td className="px-4 py-2.5 text-right font-semibold">
                              {lineTotal.toFixed(2)} KM
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                    <tfoot className="bg-slate-50 font-semibold dark:bg-slate-800">
                      <tr>
                        <td colSpan={3} className="px-4 py-2.5 text-right">
                          Ukupno:
                        </td>
                        <td className="px-4 py-2.5 text-right">
                          {Number(racun.UkupanIznos).toFixed(2)} KM
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>

              <div>
                <h3 className="mb-2 text-sm font-semibold">
                  Evidentirana plaćanja ({(racun.Placanja || []).length})
                </h3>
                {!racun.Placanja || racun.Placanja.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-slate-200 py-4 text-center text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
                    Nema evidentiranih plaćanja za ovaj račun.
                  </p>
                ) : (
                  <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                        <tr>
                          <th className="px-4 py-2.5">Datum</th>
                          <th className="px-4 py-2.5">Način</th>
                          <th className="px-4 py-2.5">Referenca</th>
                          <th className="px-4 py-2.5 text-right">Iznos</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {racun.Placanja.map((p) => (
                          <tr key={p.PlacanjeID}>
                            <td className="px-4 py-2.5 text-slate-600 dark:text-slate-400">
                              {formatDateTime(p.DatumPlacanja)}
                            </td>
                            <td className="px-4 py-2.5 font-medium">
                              {p.NacinPlacanja}
                            </td>
                            <td className="px-4 py-2.5 text-slate-500 dark:text-slate-400">
                              {p.Referenca || "—"}
                            </td>
                            <td className="px-4 py-2.5 text-right font-semibold text-emerald-600 dark:text-emerald-400">
                              {Number(p.Iznos).toFixed(2)} KM
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {canRecordPayment && (
                <form
                  onSubmit={handlePaymentSubmit}
                  className="space-y-3 rounded-xl border border-teal-200 bg-teal-50/50 p-4 dark:border-teal-800 dark:bg-teal-950/30"
                >
                  <div className="flex items-center justify-between">
                    <h4 className="flex items-center gap-2 text-sm font-semibold">
                      <CreditCard className="h-4 w-4 text-teal-600 dark:text-teal-400" />
                      Evidentiraj novo plaćanje
                    </h4>
                    <button
                      type="button"
                      onClick={() =>
                        setIznos(Number(racun.PreostaliIznos).toFixed(2))
                      }
                      className="text-xs font-semibold text-teal-700 hover:underline dark:text-teal-400"
                    >
                      Popuni preostali iznos (
                      {Number(racun.PreostaliIznos).toFixed(2)} KM)
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                    <div>
                      <input
                        type="number"
                        step="0.01"
                        min="0.01"
                        max={racun.PreostaliIznos}
                        value={iznos}
                        onChange={(e) => setIznos(e.target.value)}
                        placeholder="Iznos (KM)"
                        className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-teal-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                        required
                      />
                    </div>
                    <div>
                      <select
                        value={nacinPlacanja}
                        onChange={(e) => setNacinPlacanja(e.target.value)}
                        className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-teal-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                      >
                        <option value="Gotovina">Gotovina</option>
                        <option value="Kartica">Kartica</option>
                        <option value="Bankovni transfer">
                          Bankovni transfer
                        </option>
                      </select>
                    </div>
                    <div>
                      <input
                        type="text"
                        maxLength={80}
                        value={referenca}
                        onChange={(e) => setReferenca(e.target.value)}
                        placeholder="Referenca (opcionalno)"
                        className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-teal-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <button
                        type="submit"
                        disabled={saving}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-teal-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-teal-700 disabled:opacity-60"
                      >
                        {saving && (
                          <LoaderCircle className="h-4 w-4 animate-spin" />
                        )}
                        Evidentiraj
                      </button>
                    </div>
                  </div>
                </form>
              )}

              <div className="flex items-center justify-between border-t border-slate-200 pt-4 dark:border-slate-800">
                <div>
                  {canBeCancelled && (
                    <button
                      type="button"
                      onClick={handleCancel}
                      disabled={saving}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2 text-sm font-semibold text-red-700 hover:bg-red-100 disabled:opacity-60 dark:border-red-800 dark:bg-red-950/50 dark:text-red-300"
                    >
                      <Ban className="h-4 w-4" />
                      Poništi račun
                    </button>
                  )}
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  disabled={saving}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  Zatvori
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default RacunDetaljiModal;
