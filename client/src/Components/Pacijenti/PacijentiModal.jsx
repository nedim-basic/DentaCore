
import { useState } from "react";
import { X } from "lucide-react";

const initialForm = {
    Ime: "",
    Prezime: "",
    DatumRodjenja: "",
    Spol: "M",
    Telefon: "",
    Email: "",
    Adresa: "",
    Grad: "Zenica",
    Napomena: "",
};

export default function PacijentModal({
    patient,
    onClose,
    onSave,
}) {
    const [form, setForm] = useState(
        patient
            ? {
                ...initialForm,
                ...patient,
                DatumRodjenja: new Date(patient.DatumRodjenja)
                    .toISOString().slice(0, 10),
                Spol: patient.Spol.trim(),
                Email: patient.Email || "",
                Adresa: patient.Adresa || "",
                Napomena: patient.Napomena || "",
            }
            : initialForm
    );

    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    const handleChange = (e) => {
        setForm({
            ...form,
            [e.target.name]: e.target.value,
        });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        try {
            setSaving(true);
            setError("");
            await onSave(form);
        } catch (err) {
            setError(err.message);
        } finally {
            setSaving(false);
        }
    };

    const inputClass = "w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white";

    const fields = [
        { name: "Ime", label: "Ime", required: true, maxLength: 60 },
        { name: "Prezime", label: "Prezime", required: true, maxLength: 60 },
        { name: "DatumRodjenja", label: "Datum rođenja", type: "date", required: true },
        { name: "Spol", label: "Spol", type: "select", required: true },
        { name: "Telefon", label: "Telefon", required: true, maxLength: 30 },
        { name: "Email", label: "E-mail", type: "email", maxLength: 120 },
        { name: "Grad", label: "Grad", maxLength: 80 },
        { name: "Adresa", label: "Adresa", maxLength: 160 },
    ];

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
            <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900">

                <div className="sticky top-0 flex items-center justify-between border-b border-slate-200 bg-white px-6 py-5 dark:border-slate-700 dark:bg-slate-900">
                    <div>
                        <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                            {patient ? "Uredi pacijenta" : "Novi pacijent"}
                        </h2>
                        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                            Unesi podatke o pacijentu.
                        </p>
                    </div>

                    <button
                        onClick={onClose}
                        className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-white"
                    >
                        <X size={20} />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="space-y-5 p-6">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        {fields.map((field) => (
                            <label key={field.name} className="space-y-2">
                                <span className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                                    {field.label} {field.required && "*"}
                                </span>

                                {field.type === "select" ? (
                                    <select
                                        name={field.name}
                                        value={form[field.name]}
                                        onChange={handleChange}
                                        required={field.required}
                                        className={inputClass}
                                    >
                                        <option value="M">Muški</option>
                                        <option value="Ž">Ženski</option>
                                    </select>
                                ) : (
                                    <input
                                        type={field.type || "text"}
                                        name={field.name}
                                        value={form[field.name]}
                                        onChange={handleChange}
                                        required={field.required}
                                        maxLength={field.maxLength}
                                        max={field.type === "date"
                                            ? new Date().toISOString().slice(0, 10)
                                            : undefined}
                                        className={inputClass}
                                    />
                                )}
                            </label>
                        ))}

                        <label className="space-y-2 sm:col-span-2">
                            <span className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                                Napomena
                            </span>
                            <textarea
                                name="Napomena"
                                value={form.Napomena}
                                onChange={handleChange}
                                rows={3}
                                maxLength={500}
                                className={`${inputClass} resize-y`}
                            />
                        </label>
                    </div>

                    {error && (
                        <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">
                            {error}
                        </p>
                    )}

                    <div className="flex justify-end gap-3 border-t border-slate-100 pt-5 dark:border-slate-700">
                        <button
                            type="button"
                            onClick={onClose}
                            className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                        >
                            Odustani
                        </button>

                        <button
                            type="submit"
                            disabled={saving}
                            className="rounded-lg bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-700 disabled:opacity-50"
                        >
                            {saving
                                ? "Spremanje..."
                                : patient
                                    ? "Sačuvaj izmjene"
                                    : "Dodaj pacijenta"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
