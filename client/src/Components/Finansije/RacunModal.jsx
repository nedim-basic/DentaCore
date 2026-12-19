import { useState, useMemo } from "react";
import { X, Plus, Trash2, LoaderCircle, CalendarDays } from "lucide-react";
import {
  formatDateInput,
  getTodayDisplayDate,
  isValidDate,
  toBackendDate,
} from "../../Utils/dateUtils";

const emptyItem = () => ({
  UslugaID: "",
  Opis: "",
  Kolicina: "1",
  JedinicnaCijena: "0",
});

const RacunModal = ({
  open,
  onClose,
  onSave,
  saving,
  pacijenti = [],
  usluge = [],
}) => {
  const [pacijentId, setPacijentId] = useState("");
  const [datumIzdavanja, setDatumIzdavanja] = useState(() =>
    getTodayDisplayDate(),
  );
  const [rokPlacanja, setRokPlacanja] = useState("");
  const [napomena, setNapomena] = useState("");
  const [stavke, setStavke] = useState([emptyItem()]);
  const [recordInitialPayment, setRecordInitialPayment] = useState(false);
  const [paymentAmount, setPaymentAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("Gotovina");
  const [paymentRef, setPaymentRef] = useState("");
  const [formError, setFormError] = useState("");

  const totalAmount = useMemo(() => {
    const cents = stavke.reduce((sum, item) => {
      const qty = Number(item.Kolicina);
      const price = Number(item.JedinicnaCijena);
      if (!Number.isFinite(qty) || !Number.isFinite(price)) return sum;
      return sum + Math.round(qty * Math.round(price * 100));
    }, 0);
    return (cents / 100).toFixed(2);
  }, [stavke]);

  if (!open) return null;

  const handleUslugaChange = (index, uslugaId) => {
    const selected = usluge.find(
      (u) => String(u.UslugaID) === String(uslugaId),
    );
    setStavke((prev) =>
      prev.map((item, idx) => {
        if (idx !== index) return item;
        if (!selected) {
          return { ...item, UslugaID: "" };
        }
        return {
          ...item,
          UslugaID: String(selected.UslugaID),
          Opis: selected.Naziv,
          JedinicnaCijena: String(Number(selected.Cijena).toFixed(2)),
        };
      }),
    );
  };

  const updateItem = (index, field, value) => {
    setStavke((prev) =>
      prev.map((item, idx) =>
        idx === index ? { ...item, [field]: value } : item,
      ),
    );
  };

  const addItemRow = () => {
    setStavke((prev) => [...prev, emptyItem()]);
  };

  const removeItemRow = (index) => {
    if (stavke.length <= 1) return;
    setStavke((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError("");

    if (!pacijentId) {
      setFormError("Odaberite pacijenta.");
      return;
    }

    if (!isValidDate(datumIzdavanja)) {
      setFormError("Datum izdavanja mora biti u formatu dd/mm/yyyy.");
      return;
    }

    if (rokPlacanja && !isValidDate(rokPlacanja)) {
      setFormError("Rok plaćanja mora biti u formatu dd/mm/yyyy.");
      return;
    }

    const backendDatumIzdavanja = toBackendDate(datumIzdavanja);
    const backendRokPlacanja = rokPlacanja ? toBackendDate(rokPlacanja) : null;

    if (backendRokPlacanja && backendRokPlacanja < backendDatumIzdavanja) {
      setFormError("Rok plaćanja ne može biti prije datuma izdavanja.");
      return;
    }

    const cleanedItems = stavke.map((item) => ({
      UslugaID: item.UslugaID ? Number(item.UslugaID) : null,
      Opis: item.Opis.trim(),
      Kolicina: Number(item.Kolicina),
      JedinicnaCijena: Number(item.JedinicnaCijena),
    }));

    for (const item of cleanedItems) {
      if (!item.Opis) {
        setFormError("Svaka stavka mora imati opis.");
        return;
      }
      if (!Number.isFinite(item.Kolicina) || item.Kolicina <= 0) {
        setFormError("Količina na svakoj stavci mora biti veća od 0.");
        return;
      }
      if (!Number.isFinite(item.JedinicnaCijena) || item.JedinicnaCijena < 0) {
        setFormError("Jedinična cijena ne može biti negativna.");
        return;
      }
    }

    const payload = {
      PacijentID: Number(pacijentId),
      DatumIzdavanja: backendDatumIzdavanja,
      RokPlacanja: backendRokPlacanja,
      Napomena: napomena.trim() || null,
      Stavke: cleanedItems,
    };

    if (recordInitialPayment) {
      const amt = Number(paymentAmount);
      if (!Number.isFinite(amt) || amt <= 0) {
        setFormError("Iznos početnog plaćanja mora biti pozitivan broj.");
        return;
      }
      if (amt > Number(totalAmount)) {
        setFormError("Početno plaćanje ne može biti veće od ukupnog iznosa.");
        return;
      }
      payload.PocetnoPlacanje = {
        Iznos: amt,
        NacinPlacanja: paymentMethod,
        Referenca: paymentRef.trim() || null,
      };
    }

    try {
      await onSave(payload);
    } catch (err) {
      setFormError(err.message);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-2xl dark:border-slate-700 dark:bg-slate-900 dark:text-white">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <div>
            <h2 className="text-lg font-bold">Novi račun</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Kreirajte račun i po potrebi odmah evidentirajte uplatu.
            </p>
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

        <form onSubmit={handleSubmit} className="space-y-5 p-6">
          {formError && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-800 dark:bg-red-950/50 dark:text-red-300">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-400">
                Pacijent *
              </label>
              <select
                value={pacijentId}
                onChange={(e) => setPacijentId(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                required
              >
                <option value="">Odaberite pacijenta</option>
                {pacijenti.map((p) => (
                  <option key={p.PacijentID} value={p.PacijentID}>
                    {p.Prezime} {p.Ime}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-400">
                Datum izdavanja *
              </label>
              <div className="relative">
                <CalendarDays
                  size={16}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="text"
                  value={datumIzdavanja}
                  maxLength={10}
                  placeholder="dd/mm/yyyy"
                  onChange={(e) =>
                    setDatumIzdavanja(formatDateInput(e.target.value))
                  }
                  className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  required
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-400">
                Rok plaćanja
              </label>
              <div className="relative">
                <CalendarDays
                  size={16}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="text"
                  value={rokPlacanja}
                  maxLength={10}
                  placeholder="dd/mm/yyyy"
                  onChange={(e) =>
                    setRokPlacanja(formatDateInput(e.target.value))
                  }
                  className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">Stavke računa</h3>
              <button
                type="button"
                onClick={addItemRow}
                className="inline-flex items-center gap-1.5 rounded-lg border border-teal-200 bg-teal-50 px-3 py-1.5 text-xs font-semibold text-teal-700 hover:bg-teal-100 dark:border-teal-800 dark:bg-teal-950 dark:text-teal-300"
              >
                <Plus className="h-3.5 w-3.5" />
                Dodaj stavku
              </button>
            </div>

            <div className="space-y-2.5">
              {stavke.map((item, idx) => (
                <div
                  key={idx}
                  className="grid grid-cols-1 gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-800/60 sm:grid-cols-12"
                >
                  <div className="sm:col-span-4">
                    <label className="mb-1 block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      Usluga (opcionalno)
                    </label>
                    <select
                      value={item.UslugaID}
                      onChange={(e) => handleUslugaChange(idx, e.target.value)}
                      className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm outline-none focus:border-teal-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    >
                      <option value="">Prilagođena stavka</option>
                      {usluge.map((u) => (
                        <option key={u.UslugaID} value={u.UslugaID}>
                          {u.Naziv} ({Number(u.Cijena).toFixed(2)} KM)
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="sm:col-span-4">
                    <label className="mb-1 block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      Opis *
                    </label>
                    <input
                      type="text"
                      value={item.Opis}
                      onChange={(e) => updateItem(idx, "Opis", e.target.value)}
                      maxLength={180}
                      placeholder="Opis usluge ili materijala"
                      className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm outline-none focus:border-teal-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                      required
                    />
                  </div>

                  <div className="sm:col-span-1">
                    <label className="mb-1 block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      Kol.
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0.01"
                      value={item.Kolicina}
                      onChange={(e) =>
                        updateItem(idx, "Kolicina", e.target.value)
                      }
                      className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-sm outline-none focus:border-teal-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                      required
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      Cijena (KM)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={item.JedinicnaCijena}
                      onChange={(e) =>
                        updateItem(idx, "JedinicnaCijena", e.target.value)
                      }
                      className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm outline-none focus:border-teal-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                      required
                    />
                  </div>

                  <div className="flex items-end justify-end sm:col-span-1">
                    <button
                      type="button"
                      onClick={() => removeItemRow(idx)}
                      disabled={stavke.length <= 1}
                      className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600 disabled:opacity-40 dark:hover:bg-red-950"
                      title="Ukloni stavku"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800/60">
            <label className="flex cursor-pointer items-center gap-2.5 text-sm font-medium">
              <input
                type="checkbox"
                checked={recordInitialPayment}
                onChange={(e) => {
                  const checked = e.target.checked;
                  setRecordInitialPayment(checked);
                  if (checked && !paymentAmount) {
                    setPaymentAmount(totalAmount);
                  }
                }}
                className="h-4 w-4 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
              />
              Evidentiraj plaćanje odmah pri izdavanju računa
            </label>

            {recordInitialPayment && (
              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                    Iznos (KM) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    max={totalAmount}
                    value={paymentAmount}
                    onChange={(e) => setPaymentAmount(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm outline-none focus:border-teal-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                    Način plaćanja
                  </label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm outline-none focus:border-teal-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  >
                    <option value="Gotovina">Gotovina</option>
                    <option value="Kartica">Kartica</option>
                    <option value="Bankovni transfer">Bankovni transfer</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                    Referenca (POS / transakcija)
                  </label>
                  <input
                    type="text"
                    maxLength={80}
                    value={paymentRef}
                    onChange={(e) => setPaymentRef(e.target.value)}
                    placeholder="npr. POS-1024"
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm outline-none focus:border-teal-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                </div>
              </div>
            )}
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-400">
              Napomena
            </label>
            <input
              type="text"
              maxLength={300}
              value={napomena}
              onChange={(e) => setNapomena(e.target.value)}
              placeholder="Opcionalna napomena uz račun"
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <div className="flex items-center justify-between border-t border-slate-200 pt-4 dark:border-slate-800">
            <div>
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Ukupan iznos:
              </span>
              <span className="ml-2 text-xl font-bold">{totalAmount} KM</span>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onClose}
                disabled={saving}
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Odustani
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-lg bg-teal-600 px-5 py-2 text-sm font-semibold text-white transition hover:bg-teal-700 disabled:opacity-60"
              >
                {saving && <LoaderCircle className="h-4 w-4 animate-spin" />}
                Kreiraj račun
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

export default RacunModal;
