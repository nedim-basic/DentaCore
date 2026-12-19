import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  AlertCircle,
  Check,
  ClipboardPlus,
  LoaderCircle,
  Plus,
  Save,
  ShieldAlert,
  Trash2,
  X,
} from "lucide-react";
import medicinskiKartoniApi from "../../services/medicinskiKartoniApi";

const TOOTH_STATUSES = [
  "Zdrav",
  "Karijes",
  "Ispun",
  "Kruna",
  "Nedostaje",
  "Izvađen",
  "Implantat",
  "Endodontski tretman",
];
const UPPER_TEETH = ["18", "17", "16", "15", "14", "13", "12", "11", "21", "22", "23", "24", "25", "26", "27", "28"];
const LOWER_TEETH = ["48", "47", "46", "45", "44", "43", "42", "41", "31", "32", "33", "34", "35", "36", "37", "38"];
const TODAY = () => {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
};
const emptyProfile = {
  KrvnaGrupa: "",
  Alergije: "",
  HronicneBolesti: "",
  Terapija: "",
  Napomena: "",
};
const statusClass = {
  Zdrav: "border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300",
  Karijes: "border-red-300 bg-red-50 text-red-700 dark:border-red-800 dark:bg-red-950/40 dark:text-red-300",
  Ispun: "border-blue-300 bg-blue-50 text-blue-700 dark:border-blue-800 dark:bg-blue-950/40 dark:text-blue-300",
  Kruna: "border-violet-300 bg-violet-50 text-violet-700 dark:border-violet-800 dark:bg-violet-950/40 dark:text-violet-300",
  Nedostaje: "border-slate-300 bg-slate-100 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300",
  "Izvađen": "border-slate-300 bg-slate-100 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300",
  Implantat: "border-amber-300 bg-amber-50 text-amber-700 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300",
  "Endodontski tretman": "border-orange-300 bg-orange-50 text-orange-700 dark:border-orange-800 dark:bg-orange-950/40 dark:text-orange-300",
};

function MedicinskiKartonModal({ patient, canEdit, onClose }) {
  const [record, setRecord] = useState(null);
  const [profile, setProfile] = useState(emptyProfile);
  const [anamnesis, setAnamnesis] = useState({ Vrsta: "Opća anamneza", Naslov: "", Opis: "" });
  const [diagnosis, setDiagnosis] = useState({ DijagnozaID: "", ZubOznaka: "", Napomena: "" });
  const [selectedTooth, setSelectedTooth] = useState("11");
  const [toothForm, setToothForm] = useState({ Status: "Zdrav", Napomena: "", DatumPregleda: TODAY() });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadRecord = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await medicinskiKartoniApi.getByPatient(patient.PacijentID);
      setRecord(response.data);
      setProfile({
        KrvnaGrupa: response.data.karton?.KrvnaGrupa || "",
        Alergije: response.data.karton?.Alergije || "",
        HronicneBolesti: response.data.karton?.HronicneBolesti || "",
        Terapija: response.data.karton?.Terapija || "",
        Napomena: response.data.karton?.Napomena || "",
      });
      setDiagnosis((old) => ({
        ...old,
        DijagnozaID: String(response.data.dijagnozeOpcije?.[0]?.DijagnozaID || ""),
      }));
    } catch (err) {
      setError(err.message || "Nije moguće učitati medicinski karton.");
    } finally {
      setLoading(false);
    }
  }, [patient.PacijentID]);

  useEffect(() => {
    const timeout = setTimeout(loadRecord, 0);
    return () => clearTimeout(timeout);
  }, [loadRecord]);

  const currentTooth = useMemo(
    () => record?.zubi?.find((tooth) => tooth.OznakaZuba === selectedTooth),
    [record, selectedTooth],
  );
  const inputClass = "w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-white";

  const runAction = async (action, successMessage) => {
    setSaving(true);
    setError("");
    setNotice("");
    try {
      await action();
      await loadRecord();
      setNotice(successMessage);
    } catch (err) {
      setError(err.message || "Promjenu nije moguće sačuvati.");
    } finally {
      setSaving(false);
    }
  };

  const saveProfile = (event) => {
    event.preventDefault();
    const data = Object.fromEntries(
      Object.entries(profile).map(([field, value]) => [field, value.trim() || null]),
    );
    runAction(
      () => medicinskiKartoniApi.updateProfile(patient.PacijentID, data),
      "Podaci kartona su sačuvani.",
    );
  };

  const submitAnamnesis = (event) => {
    event.preventDefault();
    runAction(async () => {
      await medicinskiKartoniApi.addAnamnesis(patient.PacijentID, anamnesis);
      setAnamnesis({ Vrsta: "Opća anamneza", Naslov: "", Opis: "" });
    }, "Anamneza je evidentirana.");
  };

  const submitDiagnosis = (event) => {
    event.preventDefault();
    runAction(async () => {
      await medicinskiKartoniApi.addDiagnosis(patient.PacijentID, {
        ...diagnosis,
        DijagnozaID: Number(diagnosis.DijagnozaID),
        ZubOznaka: diagnosis.ZubOznaka || null,
      });
      setDiagnosis((old) => ({ ...old, ZubOznaka: "", Napomena: "" }));
    }, "Dijagnoza je evidentirana.");
  };

  const saveTooth = () => runAction(
    () => medicinskiKartoniApi.saveTooth(patient.PacijentID, selectedTooth, toothForm),
    `Status zuba ${selectedTooth} je sačuvan.`,
  );

  const deactivate = (kind, entry) => {
    if (!window.confirm("Deaktivirati odabrani zapis?")) return;
    const action = kind === "anamneza"
      ? medicinskiKartoniApi.deactivateAnamnesis(patient.PacijentID, entry.AnamnezaID)
      : medicinskiKartoniApi.deactivateDiagnosis(patient.PacijentID, entry.EvidencijaID);
    runAction(() => action, "Zapis je deaktiviran.");
  };

  const selectTooth = (toothCode) => {
    setSelectedTooth(toothCode);
    const existing = record?.zubi?.find((tooth) => tooth.OznakaZuba === toothCode);
    setToothForm({
      Status: existing?.Status || "Zdrav",
      Napomena: existing?.Napomena || "",
      DatumPregleda: existing?.DatumPregleda?.slice(0, 10) || TODAY(),
    });
  };

  const renderToothRow = (teeth) => (
    <div className="grid min-w-[640px] gap-1" style={{ gridTemplateColumns: "repeat(16, minmax(0, 1fr))" }}>
      {teeth.map((toothCode) => {
        const tooth = record?.zubi?.find((item) => item.OznakaZuba === toothCode);
        const toothClass = tooth
          ? statusClass[tooth.Status] || statusClass.Zdrav
          : "border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300";
        return (
          <button
            type="button"
            key={toothCode}
            aria-label={`Zub ${toothCode}: ${tooth?.Status || "nije evidentiran"}`}
            onClick={() => selectTooth(toothCode)}
            className={`rounded-lg border px-1 py-2 text-xs font-semibold transition hover:ring-2 hover:ring-teal-500 ${toothClass} ${selectedTooth === toothCode ? "ring-2 ring-teal-600" : ""}`}
          >
            {toothCode}
          </button>
        );
      })}
    </div>
  );

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/60 p-3 sm:p-6" onMouseDown={(event) => event.target === event.currentTarget && !saving && onClose()}>
      <section role="dialog" aria-modal="true" aria-labelledby="medical-chart-title" className="flex max-h-[94vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl bg-slate-50 shadow-2xl dark:bg-slate-950">
        <header className="flex items-start justify-between border-b border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-teal-50 p-3 text-teal-700 dark:bg-teal-950 dark:text-teal-300"><Activity size={21} /></div>
            <div>
              <h2 id="medical-chart-title" className="text-xl font-bold">Medicinski karton</h2>
              <p className="text-sm text-slate-500">{patient.Ime} {patient.Prezime} · ID {patient.PacijentID}</p>
            </div>
          </div>
          <button type="button" aria-label="Zatvori karton" onClick={onClose} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"><X size={20} /></button>
        </header>

        <div className="overflow-y-auto p-4 sm:p-6">
          {error && <div role="alert" className="mb-4 flex gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300"><AlertCircle size={17} />{error}</div>}
          {notice && <div role="status" className="mb-4 flex gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-300"><Check size={17} />{notice}</div>}
          {loading ? <div className="flex justify-center py-16"><LoaderCircle className="animate-spin text-teal-600" /></div> : (
            <div className="grid gap-5 xl:grid-cols-2">
              <form onSubmit={saveProfile} className="space-y-4 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-center gap-2"><ShieldAlert className="text-amber-600" size={18} /><h3 className="font-semibold">Zdravstveni podaci</h3></div>
                <label className="block text-sm font-medium">Krvna grupa
                  <select disabled={!canEdit} value={profile.KrvnaGrupa || ""} onChange={(event) => setProfile((old) => ({ ...old, KrvnaGrupa: event.target.value }))} className={`${inputClass} mt-1.5`}>
                    <option value="">Nije unesena</option>{["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"].map((item) => <option key={item}>{item}</option>)}
                  </select>
                </label>
                {[
                  ["Alergije", "Alergije", 500],
                  ["HronicneBolesti", "Hronične bolesti", 500],
                  ["Terapija", "Trenutna terapija", 500],
                  ["Napomena", "Napomena", 4000],
                ].map(([field, label, maxLength]) => (
                  <label key={field} className="block text-sm font-medium">{label}
                    <textarea disabled={!canEdit} maxLength={maxLength} rows={field === "Napomena" ? 3 : 2} value={profile[field] || ""} onChange={(event) => setProfile((old) => ({ ...old, [field]: event.target.value }))} className={`${inputClass} mt-1.5 resize-y`} />
                  </label>
                ))}
                {canEdit && <button disabled={saving} className="rounded-lg bg-teal-600 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-700 disabled:opacity-60"><Save size={16} className="mr-2 inline" />Sačuvaj podatke</button>}
              </form>

              <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-center gap-2"><ClipboardPlus className="text-teal-600" size={18} /><h3 className="font-semibold">Anamneza</h3></div>
                {canEdit && <form onSubmit={submitAnamnesis} className="grid gap-2 sm:grid-cols-2">
                  <select required value={anamnesis.Vrsta} onChange={(event) => setAnamnesis((old) => ({ ...old, Vrsta: event.target.value }))} className={inputClass}>
                    {["Opća anamneza", "Alergija", "Bolest", "Terapija", "Napomena"].map((type) => <option key={type}>{type}</option>)}
                  </select>
                  <input required maxLength={160} placeholder="Naslov" value={anamnesis.Naslov} onChange={(event) => setAnamnesis((old) => ({ ...old, Naslov: event.target.value }))} className={inputClass} />
                  <textarea maxLength={1000} rows={2} placeholder="Opis" value={anamnesis.Opis} onChange={(event) => setAnamnesis((old) => ({ ...old, Opis: event.target.value }))} className={`${inputClass} sm:col-span-2`} />
                  <button disabled={saving} className="justify-self-start rounded-lg bg-teal-600 px-3 py-2 text-sm font-semibold text-white disabled:opacity-60"><Plus size={16} className="mr-1 inline" />Dodaj zapis</button>
                </form>}
                <div className="max-h-52 space-y-2 overflow-y-auto">
                  {record?.anamneze?.length ? record.anamneze.map((entry) => (
                    <article key={entry.AnamnezaID} className={`rounded-lg border p-3 ${entry.Aktivna ? "border-slate-200 dark:border-slate-700" : "border-slate-100 opacity-60 dark:border-slate-800"}`}>
                      <div className="flex justify-between gap-2"><div><p className="text-xs font-semibold uppercase text-teal-700 dark:text-teal-300">{entry.Vrsta}</p><h4 className="font-medium">{entry.Naslov}</h4></div>{canEdit && entry.Aktivna && <button type="button" title="Deaktiviraj zapis" onClick={() => deactivate("anamneza", entry)} className="text-slate-400 hover:text-red-600"><Trash2 size={16} /></button>}</div>
                      {entry.Opis && <p className="mt-1 whitespace-pre-wrap text-sm text-slate-600 dark:text-slate-300">{entry.Opis}</p>}
                    </article>
                  )) : <p className="text-sm text-slate-500">Nema evidentiranih zapisa.</p>}
                </div>
              </section>

              <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-center gap-2"><Activity className="text-violet-600" size={18} /><h3 className="font-semibold">Dijagnoze</h3></div>
                {canEdit && <form onSubmit={submitDiagnosis} className="space-y-2">
                  <select required value={diagnosis.DijagnozaID} onChange={(event) => setDiagnosis((old) => ({ ...old, DijagnozaID: event.target.value }))} className={inputClass}>
                    <option value="">Odaberite dijagnozu</option>{record?.dijagnozeOpcije?.map((item) => <option key={item.DijagnozaID} value={item.DijagnozaID}>{item.Sifra} — {item.Naziv}</option>)}
                  </select>
                  <div className="grid gap-2 sm:grid-cols-[130px_1fr]">
                    <input maxLength={2} pattern="(1[1-8]|2[1-8]|3[1-8]|4[1-8])" placeholder="Oznaka zuba" value={diagnosis.ZubOznaka} onChange={(event) => setDiagnosis((old) => ({ ...old, ZubOznaka: event.target.value }))} className={inputClass} />
                    <input maxLength={500} placeholder="Napomena" value={diagnosis.Napomena} onChange={(event) => setDiagnosis((old) => ({ ...old, Napomena: event.target.value }))} className={inputClass} />
                  </div>
                  <button disabled={saving || !record?.dijagnozeOpcije?.length} className="rounded-lg bg-teal-600 px-3 py-2 text-sm font-semibold text-white disabled:opacity-60"><Plus size={16} className="mr-1 inline" />Dodaj dijagnozu</button>
                  {!record?.dijagnozeOpcije?.length && <p className="text-xs text-amber-700">U bazi nema šifarnika dijagnoza.</p>}
                </form>}
                <div className="max-h-52 space-y-2 overflow-y-auto">
                  {record?.dijagnoze?.length ? record.dijagnoze.map((entry) => (
                    <article key={entry.EvidencijaID} className={`rounded-lg border p-3 ${entry.Aktivna ? "border-slate-200 dark:border-slate-700" : "border-slate-100 opacity-60 dark:border-slate-800"}`}>
                      <div className="flex justify-between gap-2"><div><p className="font-medium">{entry.Dijagnoze?.Naziv || "Dijagnoza"}</p><p className="text-xs text-slate-500">{entry.Dijagnoze?.Sifra}{entry.ZubOznaka ? ` · Zub ${entry.ZubOznaka}` : ""}</p></div>{canEdit && entry.Aktivna && <button type="button" title="Deaktiviraj zapis" onClick={() => deactivate("dijagnoza", entry)} className="text-slate-400 hover:text-red-600"><Trash2 size={16} /></button>}</div>
                      {entry.Napomena && <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{entry.Napomena}</p>}
                    </article>
                  )) : <p className="text-sm text-slate-500">Nema evidentiranih dijagnoza.</p>}
                </div>
              </section>

              <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 xl:col-span-2">
                <div className="flex items-center gap-2"><Activity className="text-teal-600" size={18} /><h3 className="font-semibold">Stomatološki status zuba</h3></div>
                <div className="space-y-2 overflow-x-auto">{renderToothRow(UPPER_TEETH)}{renderToothRow(LOWER_TEETH)}</div>
                <div className="flex flex-wrap gap-2">
                  {TOOTH_STATUSES.map((status) => <span key={status} className={`rounded-full border px-2.5 py-1 text-xs ${statusClass[status]}`}>{status}</span>)}
                </div>
                <div className="grid gap-3 border-t border-slate-100 pt-4 dark:border-slate-800 sm:grid-cols-[100px_150px_150px_1fr_auto] sm:items-end">
                  <div><p className="text-xs text-slate-500">Odabrani zub</p><p className="mt-1 font-semibold">{selectedTooth}{currentTooth ? ` · ${currentTooth.Status}` : " · nije evidentiran"}</p></div>
                  <label className="text-sm font-medium">Datum pregleda<input disabled={!canEdit} required type="date" value={toothForm.DatumPregleda} onChange={(event) => setToothForm((old) => ({ ...old, DatumPregleda: event.target.value }))} className={`${inputClass} mt-1`} /></label>
                  <label className="text-sm font-medium">Status<select disabled={!canEdit} value={toothForm.Status} onChange={(event) => setToothForm((old) => ({ ...old, Status: event.target.value }))} className={`${inputClass} mt-1`} >{TOOTH_STATUSES.map((status) => <option key={status}>{status}</option>)}</select></label>
                  <label className="text-sm font-medium">Napomena<input disabled={!canEdit} maxLength={300} value={toothForm.Napomena} onChange={(event) => setToothForm((old) => ({ ...old, Napomena: event.target.value }))} className={`${inputClass} mt-1`} /></label>
                  {canEdit && <button type="button" disabled={saving} onClick={saveTooth} className="rounded-lg bg-teal-600 px-3 py-2.5 text-sm font-semibold text-white disabled:opacity-60"><Save size={16} className="mr-1 inline" />Sačuvaj</button>}
                </div>
                {currentTooth?.Historija?.length > 0 && <details className="text-sm">
                  <summary className="cursor-pointer font-medium text-slate-600 dark:text-slate-300">Historija promjena zuba {selectedTooth}</summary>
                  <ul className="mt-2 space-y-1 text-xs text-slate-500">{currentTooth.Historija.map((item) => <li key={item.HistorijaID}>{new Date(item.DatumIzmjene).toLocaleString("bs-BA")}: {item.StariStatus || "—"} → {item.NoviStatus} ({item.Akcija})</li>)}</ul>
                </details>}
              </section>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

export default MedicinskiKartonModal;
