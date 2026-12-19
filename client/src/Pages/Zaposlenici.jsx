import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CalendarDays,
  Clock3,
  Edit3,
  LoaderCircle,
  Plus,
  Search,
  Trash2,
  UserRoundCog,
  Users,
  X,
} from "lucide-react";
import { useLocation } from "react-router-dom";
import useAuth from "../Context/useAuth";
import zaposleniciApi from "../services/zaposleniciApi";

const danas = () => {
  const date = new Date();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
};
const EMPTY_EMPLOYEE = {
  Ime: "",
  Prezime: "",
  Pozicija: "",
  Telefon: "",
  Email: "",
  Adresa: "",
  DatumZaposlenja: danas(),
};
const EMPTY_SHIFT = {
  ZaposlenikID: "",
  Datum: danas(),
  Pocetak: "08:00",
  Kraj: "16:00",
  Napomena: "",
};

function Zaposlenici() {
  const { user } = useAuth();
  const location = useLocation();
  const permissions = useMemo(() => user?.dopustenja || [], [user?.dopustenja]);
  const has = (permission) => permissions.includes(permission);
  const [tab, setTab] = useState(location.pathname === "/smjene" ? "smjene" : "zaposlenici");
  const [employees, setEmployees] = useState([]);
  const [shiftEmployees, setShiftEmployees] = useState([]);
  const [shifts, setShifts] = useState([]);
  const [search, setSearch] = useState("");
  const [activeFilter, setActiveFilter] = useState("true");
  const [shiftDate, setShiftDate] = useState(danas());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [employeeModal, setEmployeeModal] = useState(null);
  const [shiftModal, setShiftModal] = useState(null);

  const loadEmployees = useCallback(async () => {
    if (!permissions.includes("zaposlenici.view")) return;
    const result = await zaposleniciApi.getAll({
      page: 1,
      limit: 100,
      search,
      aktivni: activeFilter,
    });
    setEmployees(result.data || []);
  }, [search, activeFilter, permissions]);

  const loadShifts = useCallback(async () => {
    if (!permissions.includes("smjene.view")) return;
    const [result, options] = await Promise.all([
      zaposleniciApi.getShifts({ od: shiftDate, do: shiftDate }),
      zaposleniciApi.getActiveOptions(),
    ]);
    setShifts(result.data || []);
    setShiftEmployees(options.data || []);
  }, [shiftDate, permissions]);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      await Promise.all([
        permissions.includes("zaposlenici.view") ? loadEmployees() : Promise.resolve(),
        permissions.includes("smjene.view") ? loadShifts() : Promise.resolve(),
      ]);
    } catch (err) {
      setError(err.message || "Greška pri učitavanju podataka.");
    } finally {
      setLoading(false);
    }
  }, [loadEmployees, loadShifts, permissions]);

  useEffect(() => {
    const timer = setTimeout(load, 250);
    return () => clearTimeout(timer);
  }, [load]);

  const saveEmployee = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      if (employeeModal.id) {
        await zaposleniciApi.update(employeeModal.id, employeeModal.form);
      } else {
        await zaposleniciApi.create(employeeModal.form);
      }
      setEmployeeModal(null);
      await load();
    } catch (err) {
      setError(err.message || "Zaposlenika nije moguće sačuvati.");
    } finally {
      setSaving(false);
    }
  };

  const saveShift = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      const { id, form } = shiftModal;
      if (id) await zaposleniciApi.updateShift(id, form);
      else await zaposleniciApi.createShift(form);
      setShiftModal(null);
      await load();
    } catch (err) {
      setError(err.message || "Smjenu nije moguće sačuvati.");
    } finally {
      setSaving(false);
    }
  };

  const deactivate = async (employee) => {
    if (!window.confirm(`Deaktivirati zaposlenika ${employee.Ime} ${employee.Prezime}?`)) return;
    setError("");
    try {
      await zaposleniciApi.deactivate(employee.ZaposlenikID);
      await load();
    } catch (err) {
      setError(err.message || "Zaposlenika nije moguće deaktivirati.");
    }
  };

  const reactivate = async (employee) => {
    setError("");
    try {
      await zaposleniciApi.reactivate(employee.ZaposlenikID);
      await load();
    } catch (err) {
      setError(err.message || "Zaposlenika nije moguće aktivirati.");
    }
  };

  const deleteShift = async (shift) => {
    if (!window.confirm("Obrisati odabranu smjenu?")) return;
    setError("");
    try {
      await zaposleniciApi.deleteShift(shift.SmjenaID);
      await loadShifts();
    } catch (err) {
      setError(err.message || "Smjenu nije moguće obrisati.");
    }
  };

  const openEmployee = (employee = null) => setEmployeeModal({
    id: employee?.ZaposlenikID,
    form: employee ? {
      Ime: employee.Ime,
      Prezime: employee.Prezime,
      Pozicija: employee.Pozicija,
      Telefon: employee.Telefon || "",
      Email: employee.Email || "",
      Adresa: employee.Adresa || "",
      DatumZaposlenja: employee.DatumZaposlenja?.slice(0, 10) || danas(),
    } : { ...EMPTY_EMPLOYEE },
  });

  const openShift = (shift = null) => setShiftModal({
    id: shift?.SmjenaID,
    form: shift ? {
      ZaposlenikID: String(shift.ZaposlenikID),
      Datum: shift.Datum.slice(0, 10),
      Pocetak: new Date(shift.Pocetak).toISOString().slice(11, 16),
      Kraj: new Date(shift.Kraj).toISOString().slice(11, 16),
      Napomena: shift.Napomena || "",
    } : { ...EMPTY_SHIFT },
  });

  const inputClass = "w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-white";
  const canEditStaff = has("zaposlenici.update");

  return (
    <div className="min-h-screen space-y-6 bg-slate-50 p-5 text-slate-900 dark:bg-slate-950 dark:text-white sm:p-6">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Zaposlenici</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Upravljanje timom i rasporedom smjena.
          </p>
        </div>
        <div className="flex gap-2">
          {has("zaposlenici.view") && (
            <button onClick={() => setTab("zaposlenici")} className={`rounded-lg px-4 py-2 text-sm font-semibold ${tab === "zaposlenici" ? "bg-teal-600 text-white" : "bg-white text-slate-600 dark:bg-slate-900 dark:text-slate-300"}`}>
              <Users className="mr-2 inline" size={16} /> Zaposlenici
            </button>
          )}
          {has("smjene.view") && (
            <button onClick={() => setTab("smjene")} className={`rounded-lg px-4 py-2 text-sm font-semibold ${tab === "smjene" ? "bg-teal-600 text-white" : "bg-white text-slate-600 dark:bg-slate-900 dark:text-slate-300"}`}>
              <CalendarDays className="mr-2 inline" size={16} /> Smjene
            </button>
          )}
        </div>
      </header>

      {error && <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">{error}</div>}

      {tab === "zaposlenici" && has("zaposlenici.view") ? (
        <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 sm:p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-1 flex-col gap-3 sm:flex-row">
              <div className="relative sm:max-w-sm sm:flex-1">
                <Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input aria-label="Pretraži zaposlenike" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Pretraži zaposlenike..." className={`${inputClass} pl-10`} />
              </div>
              <select aria-label="Status zaposlenika" value={activeFilter} onChange={(e) => setActiveFilter(e.target.value)} className={inputClass + " sm:w-44"}>
                <option value="true">Aktivni</option><option value="false">Neaktivni</option><option value="all">Svi</option>
              </select>
            </div>
            {has("zaposlenici.create") && <button onClick={() => openEmployee()} className="rounded-lg bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-700"><Plus size={17} className="mr-2 inline" /> Novi zaposlenik</button>}
          </div>
          {loading ? <div className="flex justify-center py-12"><LoaderCircle className="animate-spin text-teal-600" /></div> : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-left text-sm">
                <thead className="border-b border-slate-200 text-xs uppercase text-slate-500 dark:border-slate-700"><tr><th className="px-3 py-3">Zaposlenik</th><th className="px-3 py-3">Pozicija</th><th className="px-3 py-3">Kontakt</th><th className="px-3 py-3">Datum zaposlenja</th><th className="px-3 py-3">Status</th><th className="px-3 py-3">Akcije</th></tr></thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {employees.map((employee) => <tr key={employee.ZaposlenikID}>
                    <td className="px-3 py-3 font-medium">{employee.Ime} {employee.Prezime}</td>
                    <td className="px-3 py-3">{employee.Pozicija}</td>
                    <td className="px-3 py-3 text-slate-500">{employee.Email || employee.Telefon || "—"}</td>
                    <td className="px-3 py-3">{new Date(employee.DatumZaposlenja).toLocaleDateString("bs-BA")}</td>
                    <td className="px-3 py-3"><span className={`rounded-full px-2.5 py-1 text-xs font-medium ${employee.Aktivan ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300" : "bg-slate-100 text-slate-600 dark:bg-slate-800"}`}>{employee.Aktivan ? "Aktivan" : "Neaktivan"}</span></td>
                    <td className="px-3 py-3"><div className="flex gap-2">
                      {canEditStaff && <button aria-label={`Uredi ${employee.Ime}`} onClick={() => openEmployee(employee)} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-teal-700 dark:hover:bg-slate-800"><Edit3 size={16} /></button>}
                      {has("zaposlenici.deactivate") && employee.Aktivan && <button aria-label={`Deaktiviraj ${employee.Ime}`} onClick={() => deactivate(employee)} className="rounded-lg p-2 text-slate-500 hover:bg-red-50 hover:text-red-700 dark:hover:bg-red-950/30"><X size={16} /></button>}
                      {canEditStaff && !employee.Aktivan && <button onClick={() => reactivate(employee)} className="rounded-lg px-2 py-1 text-xs font-medium text-teal-700 hover:bg-teal-50 dark:text-teal-300 dark:hover:bg-teal-950/30">Aktiviraj</button>}
                    </div></td>
                  </tr>)}
                  {employees.length === 0 && <tr><td colSpan="6" className="py-10 text-center text-slate-500">Nema zaposlenika za odabrane kriterije.</td></tr>}
                </tbody>
              </table>
            </div>
          )}
        </section>
      ) : tab === "smjene" && has("smjene.view") ? (
        <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 sm:p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <label className="flex items-center gap-3 text-sm font-medium">Datum rasporeda<input type="date" value={shiftDate} onChange={(e) => setShiftDate(e.target.value)} className={inputClass + " w-auto"} /></label>
            {has("smjene.create") && <button onClick={() => openShift()} className="rounded-lg bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-700"><Plus size={17} className="mr-2 inline" /> Nova smjena</button>}
          </div>
          {loading ? <div className="flex justify-center py-12"><LoaderCircle className="animate-spin text-teal-600" /></div> : shifts.length ? <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {shifts.map((shift) => <article key={shift.SmjenaID} className="rounded-xl border border-slate-200 p-4 dark:border-slate-700">
              <div className="flex items-start justify-between gap-3"><div><h2 className="font-semibold">{shift.Zaposlenici?.Ime} {shift.Zaposlenici?.Prezime}</h2><p className="text-sm text-slate-500">{shift.Zaposlenici?.Pozicija}</p></div><div className="flex gap-1">
                {has("smjene.update") && <button aria-label="Uredi smjenu" onClick={() => openShift(shift)} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"><Edit3 size={16} /></button>}
                {has("smjene.delete") && <button aria-label="Obriši smjenu" onClick={() => deleteShift(shift)} className="rounded-lg p-2 text-slate-500 hover:bg-red-50 hover:text-red-700 dark:hover:bg-red-950/30"><Trash2 size={16} /></button>}
              </div></div>
              <p className="mt-4 flex items-center gap-2 text-sm text-teal-700 dark:text-teal-300"><Clock3 size={16} />{new Date(shift.Pocetak).toLocaleTimeString("bs-BA", { hour: "2-digit", minute: "2-digit", timeZone: "UTC" })} – {new Date(shift.Kraj).toLocaleTimeString("bs-BA", { hour: "2-digit", minute: "2-digit", timeZone: "UTC" })}</p>
              {shift.Napomena && <p className="mt-2 text-sm text-slate-500">{shift.Napomena}</p>}
            </article>)}
          </div> : <div className="py-12 text-center text-sm text-slate-500"><UserRoundCog className="mx-auto mb-3" size={28} />Za odabrani datum nema planiranih smjena.</div>}
        </section>
      ) : <p className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">Nemate dopuštenje za pregled ovog modula.</p>}

      {employeeModal && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4" onMouseDown={(e) => e.target === e.currentTarget && !saving && setEmployeeModal(null)}>
        <form onSubmit={saveEmployee} className="max-h-[90vh] w-full max-w-xl space-y-4 overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl dark:bg-slate-900">
          <div className="flex items-center justify-between"><h2 className="text-lg font-bold">{employeeModal.id ? "Uredi zaposlenika" : "Novi zaposlenik"}</h2><button type="button" onClick={() => setEmployeeModal(null)} aria-label="Zatvori" className="rounded-lg p-2 hover:bg-slate-100 dark:hover:bg-slate-800"><X size={18} /></button></div>
          <div className="grid gap-3 sm:grid-cols-2">
            {[
              ["Ime", "Ime", true], ["Prezime", "Prezime", true], ["Pozicija", "Pozicija", true],
              ["Telefon", "Telefon", false], ["Email", "E-mail", false], ["Adresa", "Adresa", false],
              ["DatumZaposlenja", "Datum zaposlenja", true, "date"],
            ].map(([key, label, required, type = "text"]) => <label key={key} className="text-sm font-medium">{label}<input required={required} type={type} maxLength={key === "Pozicija" ? 80 : undefined} value={employeeModal.form[key]} onChange={(e) => setEmployeeModal((old) => ({ ...old, form: { ...old.form, [key]: e.target.value } }))} className={`${inputClass} mt-1.5`} /></label>)}
          </div>
          <div className="flex justify-end gap-2"><button type="button" onClick={() => setEmployeeModal(null)} className="rounded-lg px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800">Odustani</button><button disabled={saving} className="rounded-lg bg-teal-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">{saving ? "Čuvanje..." : "Sačuvaj"}</button></div>
        </form>
      </div>}

      {shiftModal && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4" onMouseDown={(e) => e.target === e.currentTarget && !saving && setShiftModal(null)}>
        <form onSubmit={saveShift} className="w-full max-w-lg space-y-4 rounded-2xl bg-white p-6 shadow-2xl dark:bg-slate-900">
          <div className="flex items-center justify-between"><h2 className="text-lg font-bold">{shiftModal.id ? "Uredi smjenu" : "Nova smjena"}</h2><button type="button" onClick={() => setShiftModal(null)} aria-label="Zatvori" className="rounded-lg p-2 hover:bg-slate-100 dark:hover:bg-slate-800"><X size={18} /></button></div>
          <label className="block text-sm font-medium">Zaposlenik<select required value={shiftModal.form.ZaposlenikID} onChange={(e) => setShiftModal((old) => ({ ...old, form: { ...old.form, ZaposlenikID: e.target.value } }))} className={`${inputClass} mt-1.5`}><option value="">Odaberite zaposlenika</option>{shiftEmployees.map((item) => <option key={item.ZaposlenikID} value={item.ZaposlenikID}>{item.Ime} {item.Prezime} — {item.Pozicija}</option>)}</select></label>
          <div className="grid gap-3 sm:grid-cols-3">
            {[["Datum", "Datum", "date"], ["Pocetak", "Početak", "time"], ["Kraj", "Kraj", "time"]].map(([key, label, type]) => <label key={key} className="text-sm font-medium">{label}<input required type={type} value={shiftModal.form[key]} onChange={(e) => setShiftModal((old) => ({ ...old, form: { ...old.form, [key]: e.target.value } }))} className={`${inputClass} mt-1.5`} /></label>)}
          </div>
          <label className="block text-sm font-medium">Napomena<input maxLength={250} value={shiftModal.form.Napomena} onChange={(e) => setShiftModal((old) => ({ ...old, form: { ...old.form, Napomena: e.target.value } }))} className={`${inputClass} mt-1.5`} /></label>
          <div className="flex justify-end gap-2"><button type="button" onClick={() => setShiftModal(null)} className="rounded-lg px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800">Odustani</button><button disabled={saving} className="rounded-lg bg-teal-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">{saving ? "Čuvanje..." : "Sačuvaj smjenu"}</button></div>
        </form>
      </div>}
    </div>
  );
}

export default Zaposlenici;
