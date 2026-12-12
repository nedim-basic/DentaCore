import { useEffect, useState } from "react";
import {
  X,
  UserPlus,
  CalendarDays,
  Clock,
  User,
  Search,
  LoaderCircle,
} from "lucide-react";

import terminiApi from "../../services/terminiApi";
import pacijentiApi from "../../services/pacijentiApi";

const danas = () => {
  const date = new Date();

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${day}/${month}/${year}`;
};
const formatDateInput = (value) => {
  const digits = value.replace(/\D/g, "").slice(0, 8);

  if (digits.length <= 2) return digits;

  if (digits.length <= 4) {
    return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  }

  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
};

const toBackendDate = (value) => {
  const [day, month, year] = value.split("/");
  return `${year}-${month}-${day}`;
};
const isValidDate = (value) => {
  const match = value.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);

  if (!match) return false;

  const [, day, month, year] = match;

  const date = new Date(Number(year), Number(month) - 1, Number(day));

  return (
    date.getFullYear() === Number(year) &&
    date.getMonth() === Number(month) - 1 &&
    date.getDate() === Number(day)
  );
};
const izracunajKraj = (pocetak, trajanje) => {
  if (!pocetak || !trajanje) return "";

  const [hours, minutes] = pocetak.split(":").map(Number);
  const ukupnoMinuta = hours * 60 + minutes + Number(trajanje);

  const krajSati = String(Math.floor(ukupnoMinuta / 60) % 24).padStart(2, "0");
  const krajMinute = String(ukupnoMinuta % 60).padStart(2, "0");

  return `${krajSati}:${krajMinute}`;
};
const formatTimeInput = (value) => {
  const digits = value.replace(/\D/g, "").slice(0, 4);

  if (digits.length <= 2) return digits;

  return `${digits.slice(0, 2)}:${digits.slice(2)}`;
};

const isValidTime = (value) => {
  return /^([01]\d|2[0-3]):([0-5]\d)$/.test(value);
};

const formatPhoneInput = (value) => {
  const digits = value.replace(/\D/g, "").slice(0, 9);

  if (digits.length <= 3) return digits;
  if (digits.length <= 6) {
    return `${digits.slice(0, 3)}-${digits.slice(3)}`;
  }

  return `${digits.slice(0, 3)}-${digits.slice(3, 6)}-${digits.slice(6)}`;
};
export default function TerminModal({ onClose, onSuccess }) {
  const [zaposlenici, setZaposlenici] = useState([]);
  const [usluge, setUsluge] = useState([]);
  const [pacijenti, setPacijenti] = useState([]);

  const [loadingOptions, setLoadingOptions] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadingPatients, setLoadingPatients] = useState(false);

  const [error, setError] = useState("");
  const [patientSearch, setPatientSearch] = useState("");
  const [showPatientModal, setShowPatientModal] = useState(false);

  const [form, setForm] = useState({
    PacijentID: "",
    ZaposlenikID: "",
    UslugaID: "",
    Datum: danas(),
    PocetakVrijeme: "09:00",
    KrajVrijeme: "",
    RazlogPosjete: "",
    Napomena: "",
  });

  const [patientForm, setPatientForm] = useState({
    Ime: "",
    Prezime: "",
    DatumRodjenja: "",
    Spol: "M",
    Telefon: "",
    Email: "",
    Adresa: "",
    Grad: "Zenica",
    Napomena: "",
  });

  const [savingPatient, setSavingPatient] = useState(false);
  const [patientError, setPatientError] = useState("");

  // Učitavanje zaposlenika i usluga
  useEffect(() => {
    const loadOptions = async () => {
      try {
        setLoadingOptions(true);

        const response = await terminiApi.getFormOptions();

        setZaposlenici(response.data?.zaposlenici || []);
        setUsluge(response.data?.usluge || []);
      } catch (err) {
        setError(err.message || "Greška pri učitavanju podataka.");
      } finally {
        setLoadingOptions(false);
      }
    };

    loadOptions();
  }, []);

  // Učitavanje pacijenata i pretraga
  useEffect(() => {
    const timeout = setTimeout(async () => {
      try {
        setLoadingPatients(true);

        const response = await pacijentiApi.getAll({
          limit: 100,
          ...(patientSearch.trim() ? { search: patientSearch.trim() } : {}),
        });

        setPacijenti(response.data || []);
      } catch (err) {
        setError(err.message || "Greška pri učitavanju pacijenata.");
      } finally {
        setLoadingPatients(false);
      }
    }, 300);

    return () => clearTimeout(timeout);
  }, [patientSearch]);

  const selectedService = usluge.find(
    (usluga) => String(usluga.UslugaID) === String(form.UslugaID),
  );

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((prev) => {
      if (name === "UslugaID") {
        const service = usluge.find(
          (usluga) => String(usluga.UslugaID) === String(value),
        );

        return {
          ...prev,
          [name]: value,
          KrajVrijeme:
            service && prev.PocetakVrijeme
              ? izracunajKraj(prev.PocetakVrijeme, service.TrajanjeMinuta)
              : "",
        };
      }

      if (name === "PocetakVrijeme") {
        return {
          ...prev,
          [name]: value,
          KrajVrijeme:
            selectedService && value
              ? izracunajKraj(value, selectedService.TrajanjeMinuta)
              : prev.KrajVrijeme,
        };
      }

      return {
        ...prev,
        [name]: value,
      };
    });
  };

  const handlePatientChange = (e) => {
    const { name, value } = e.target;

    setPatientForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleCreatePatient = async (e) => {
    e.preventDefault();
    setPatientError("");
    if (!isValidDate(patientForm.DatumRodjenja)) {
      setPatientError("Unesi ispravan datum rođenja u formatu DD/MM/YYYY.");
      return;
    }
    if (!/^0\d{2}-\d{3}-\d{3}$/.test(patientForm.Telefon)) {
      setError("Telefon mora biti u formatu 061-123-456.");
      return;
    }
    try {
      setSavingPatient(true);

      const response = await pacijentiApi.create({
        ...patientForm,
        DatumRodjenja: toBackendDate(patientForm.DatumRodjenja),
      });
      const noviPacijent = response.data;

      if (!noviPacijent?.PacijentID) {
        throw new Error("Pacijent je sačuvan, ali nije vraćen njegov ID.");
      }

      setPacijenti((prev) => [noviPacijent, ...prev]);

      setForm((prev) => ({
        ...prev,
        PacijentID: String(noviPacijent.PacijentID),
      }));

      setPatientSearch(`${noviPacijent.Ime} ${noviPacijent.Prezime}`);

      setPatientForm({
        Ime: "",
        Prezime: "",
        DatumRodjenja: "",
        Spol: "M",
        Telefon: "",
        Email: "",
        Adresa: "",
        Grad: "Zenica",
        Napomena: "",
      });

      setShowPatientModal(false);
    } catch (err) {
      setPatientError(err.message || "Greška pri kreiranju pacijenta.");
    } finally {
      setSavingPatient(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!form.PacijentID || !form.ZaposlenikID || !form.UslugaID) {
      setError("Odaberi pacijenta, zaposlenika i uslugu.");
      return;
    }

    if (!form.Datum || !form.PocetakVrijeme || !form.KrajVrijeme) {
      setError("Popuni datum i vrijeme termina.");
      return;
    }
    if (!isValidDate(form.Datum)) {
      setError("Unesi ispravan datum u formatu DD/MM/YYYY.");
      return;
    }

    if (!isValidTime(form.PocetakVrijeme) || !isValidTime(form.KrajVrijeme)) {
      setError("Vrijeme mora biti u formatu HH:mm (npr. 14:30).");
      return;
    }
    const datumISO = toBackendDate(form.Datum);

    const pocetak = new Date(`${datumISO}T${form.PocetakVrijeme}:00`);
    const kraj = new Date(`${datumISO}T${form.KrajVrijeme}:00`);
    if (kraj <= pocetak) {
      setError("Vrijeme završetka mora biti nakon vremena početka.");
      return;
    }

    try {
      setSaving(true);

      await terminiApi.create({
        PacijentID: Number(form.PacijentID),
        ZaposlenikID: Number(form.ZaposlenikID),
        UslugaID: Number(form.UslugaID),
        Pocetak: pocetak.toISOString(),
        Kraj: kraj.toISOString(),
        Status: "Zakazan",
        RazlogPosjete: form.RazlogPosjete.trim(),
        Napomena: form.Napomena.trim(),
      });

      onSuccess();
      onClose();
    } catch (err) {
      setError(err.message || "Greška pri kreiranju termina.");
    } finally {
      setSaving(false);
    }
  };

  const selectedPatient = pacijenti.find(
    (pacijent) => String(pacijent.PacijentID) === String(form.PacijentID),
  );

  if (loadingOptions) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
        <div className="flex items-center gap-3 rounded-2xl bg-white p-6 dark:bg-slate-800">
          <LoaderCircle className="animate-spin text-teal-600" />
          <span className="text-sm text-slate-600 dark:text-slate-300">
            Učitavanje podataka...
          </span>
        </div>
      </div>
    );
  }

  return (
    <>
      {/* Glavni modal */}
      <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4">
        <div className="my-auto w-full max-w-2xl rounded-2xl bg-white shadow-xl dark:bg-slate-800">
          <div className="flex items-center justify-between border-b border-slate-200 px-6 py-5 dark:border-slate-700">
            <div>
              <h2 className="text-xl font-bold text-slate-800 dark:text-white">
                Novi termin
              </h2>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Unesi podatke za zakazivanje termina.
              </p>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-700 dark:hover:text-white"
            >
              <X size={20} />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5 p-6">
            {error && (
              <div className="rounded-xl bg-red-50 p-3 text-sm text-red-700 dark:bg-red-900/20 dark:text-red-300">
                {error}
              </div>
            )}

            {/* Pacijent */}
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-200">
                Pacijent *
              </label>

              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Search
                    size={17}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    type="text"
                    value={
                      selectedPatient
                        ? `${selectedPatient.Ime} ${selectedPatient.Prezime}`
                        : patientSearch
                    }
                    onChange={(e) => {
                      setForm((prev) => ({ ...prev, PacijentID: "" }));
                      setPatientSearch(e.target.value);
                    }}
                    placeholder="Pretraži pacijente..."
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-teal-500 dark:border-slate-600 dark:bg-slate-900 dark:text-white"
                  />

                  {patientSearch && !selectedPatient && (
                    <div className="absolute z-20 mt-1 max-h-48 w-full overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-lg dark:border-slate-600 dark:bg-slate-900">
                      {loadingPatients ? (
                        <p className="p-3 text-sm text-slate-500">
                          Pretraživanje...
                        </p>
                      ) : pacijenti.length === 0 ? (
                        <p className="p-3 text-sm text-slate-500">
                          Nema pronađenih pacijenata.
                        </p>
                      ) : (
                        pacijenti.map((pacijent) => (
                          <button
                            type="button"
                            key={pacijent.PacijentID}
                            onClick={() => {
                              setForm((prev) => ({
                                ...prev,
                                PacijentID: String(pacijent.PacijentID),
                              }));
                              setPatientSearch("");
                            }}
                            className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm hover:bg-teal-50 dark:hover:bg-slate-800"
                          >
                            <User size={16} className="text-teal-600" />
                            <span className="text-slate-700 dark:text-slate-200">
                              {pacijent.Ime} {pacijent.Prezime}
                            </span>
                          </button>
                        ))
                      )}
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setPatientError("");
                    setShowPatientModal(true);
                  }}
                  className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-teal-200 px-3 py-2 text-sm font-medium text-teal-700 hover:bg-teal-50 dark:border-teal-800 dark:text-teal-300 dark:hover:bg-teal-900/20"
                >
                  <UserPlus size={17} />
                  Novi
                </button>
              </div>
            </div>

            {/* Zaposlenik i usluga */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-200">
                  Ljekar *
                </label>
                <select
                  name="ZaposlenikID"
                  value={form.ZaposlenikID}
                  onChange={handleChange}
                  required
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none focus:border-teal-500 dark:border-slate-600 dark:bg-slate-900 dark:text-white"
                >
                  <option value="">Odaberi ljekara</option>
                  {zaposlenici.map((zaposlenik) => (
                    <option
                      key={zaposlenik.ZaposlenikID}
                      value={zaposlenik.ZaposlenikID}
                    >
                      {zaposlenik.Ime} {zaposlenik.Prezime}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-200">
                  Usluga *
                </label>
                <select
                  name="UslugaID"
                  value={form.UslugaID}
                  onChange={handleChange}
                  required
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none focus:border-teal-500 dark:border-slate-600 dark:bg-slate-900 dark:text-white"
                >
                  <option value="">Odaberi uslugu</option>
                  {usluge.map((usluga) => (
                    <option key={usluga.UslugaID} value={usluga.UslugaID}>
                      {usluga.Naziv} ({usluga.TrajanjeMinuta} min)
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Datum i vrijeme */}
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-200">
                Datum i vrijeme *
              </label>

              <div className="grid gap-3 sm:grid-cols-3">
                <div className="relative">
                  <CalendarDays
                    size={16}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    type="text"
                    name="Datum"
                    value={form.Datum}
                    onChange={(e) =>
                      handleChange({
                        target: {
                          name: "Datum",
                          value: formatDateInput(e.target.value),
                        },
                      })
                    }
                    placeholder="DD/MM/YYYY"
                    maxLength={10}
                    inputMode="numeric"
                    required
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-2 text-sm outline-none focus:border-teal-500 dark:border-slate-600 dark:bg-slate-900 dark:text-white"
                  />
                </div>

                <div className="relative">
                  <Clock
                    size={16}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    type="text"
                    name="PocetakVrijeme"
                    value={form.PocetakVrijeme}
                    onChange={(e) => {
                      const value = formatTimeInput(e.target.value);

                      handleChange({
                        target: {
                          name: "PocetakVrijeme",
                          value,
                        },
                      });
                    }}
                    placeholder="HH:mm"
                    maxLength={5}
                    required
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-2 text-sm outline-none focus:border-teal-500 dark:border-slate-600 dark:bg-slate-900 dark:text-white"
                  />
                </div>

                <div className="relative">
                  <Clock
                    size={16}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    type="text"
                    name="KrajVrijeme"
                    value={form.KrajVrijeme}
                    onChange={(e) => {
                      const value = formatTimeInput(e.target.value);

                      handleChange({
                        target: {
                          name: "KrajVrijeme",
                          value,
                        },
                      });
                    }}
                    placeholder="HH:mm"
                    maxLength={5}
                    required
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-2 text-sm outline-none focus:border-teal-500 dark:border-slate-600 dark:bg-slate-900 dark:text-white"
                  />
                </div>
              </div>

              {selectedService && (
                <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                  Trajanje usluge: {selectedService.TrajanjeMinuta} minuta.
                  Vrijeme završetka je automatski izračunato, ali ga možeš ručno
                  promijeniti.
                </p>
              )}
            </div>

            {/* Razlog i napomena */}
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-200">
                Razlog posjete
              </label>
              <input
                type="text"
                name="RazlogPosjete"
                value={form.RazlogPosjete}
                onChange={handleChange}
                maxLength={300}
                placeholder="Npr. Redovna kontrola..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none focus:border-teal-500 dark:border-slate-600 dark:bg-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-200">
                Napomena
              </label>
              <textarea
                name="Napomena"
                value={form.Napomena}
                onChange={handleChange}
                maxLength={500}
                rows={3}
                placeholder="Dodatne informacije..."
                className="w-full resize-none rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none focus:border-teal-500 dark:border-slate-600 dark:bg-slate-900 dark:text-white"
              />
            </div>

            <div className="flex justify-end gap-3 border-t border-slate-200 pt-5 dark:border-slate-700">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-700"
              >
                Odustani
              </button>

              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-teal-700 disabled:opacity-60"
              >
                {saving && <LoaderCircle size={16} className="animate-spin" />}
                {saving ? "Spremanje..." : "Sačuvaj termin"}
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Modal za brzo dodavanje pacijenta */}
      {showPatientModal && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto bg-black/60 p-4">
          <div className="my-auto w-full max-w-lg rounded-2xl bg-white shadow-xl dark:bg-slate-800">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-700">
              <div>
                <h3 className="font-bold text-slate-800 dark:text-white">
                  Novi pacijent
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Brzi unos podataka pacijenta.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowPatientModal(false)}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700"
              >
                <X size={19} />
              </button>
            </div>

            <form onSubmit={handleCreatePatient} className="space-y-4 p-5">
              {patientError && (
                <div className="rounded-xl bg-red-50 p-3 text-sm text-red-700 dark:bg-red-900/20 dark:text-red-300">
                  {patientError}
                </div>
              )}

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200">
                    Ime *
                  </label>
                  <input
                    name="Ime"
                    value={patientForm.Ime}
                    onChange={handlePatientChange}
                    required
                    maxLength={60}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none focus:border-teal-500 dark:border-slate-600 dark:bg-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200">
                    Prezime *
                  </label>
                  <input
                    name="Prezime"
                    value={patientForm.Prezime}
                    onChange={handlePatientChange}
                    required
                    maxLength={60}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none focus:border-teal-500 dark:border-slate-600 dark:bg-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200">
                    Datum rođenja *
                  </label>
                  <input
                    type="text"
                    name="DatumRodjenja"
                    value={patientForm.DatumRodjenja}
                    onChange={(e) => {
                      setPatientForm((prev) => ({
                        ...prev,
                        DatumRodjenja: formatDateInput(e.target.value),
                      }));
                    }}
                    placeholder="DD/MM/YYYY"
                    maxLength={10}
                    required
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none focus:border-teal-500 dark:border-slate-600 dark:bg-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200">
                    Spol *
                  </label>
                  <select
                    name="Spol"
                    value={patientForm.Spol}
                    onChange={handlePatientChange}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none focus:border-teal-500 dark:border-slate-600 dark:bg-slate-900 dark:text-white"
                  >
                    <option value="M">Muški</option>
                    <option value="Ž">Ženski</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200">
                    Telefon *
                  </label>
                  <input
                    type="tel"
                    name="Telefon"
                    value={patientForm.Telefon}
                    onChange={(e) =>
                      setPatientForm((prev) => ({
                        ...prev,
                        Telefon: formatPhoneInput(e.target.value),
                      }))
                    }
                    placeholder="061-123-456"
                    maxLength={11}
                    inputMode="numeric"
                    required
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none focus:border-teal-500 dark:border-slate-600 dark:bg-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200">
                    Email
                  </label>
                  <input
                    type="email"
                    name="Email"
                    value={patientForm.Email}
                    onChange={handlePatientChange}
                    maxLength={120}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none focus:border-teal-500 dark:border-slate-600 dark:bg-slate-900 dark:text-white"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200">
                    Adresa
                  </label>
                  <input
                    name="Adresa"
                    value={patientForm.Adresa}
                    onChange={handlePatientChange}
                    maxLength={160}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none focus:border-teal-500 dark:border-slate-600 dark:bg-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 border-t border-slate-200 pt-4 dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => setShowPatientModal(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-600 dark:text-slate-300"
                >
                  Odustani
                </button>

                <button
                  type="submit"
                  disabled={savingPatient}
                  className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-teal-700 disabled:opacity-60"
                >
                  {savingPatient && (
                    <LoaderCircle size={16} className="animate-spin" />
                  )}
                  {savingPatient ? "Spremanje..." : "Sačuvaj pacijenta"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
