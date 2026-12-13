
import { useState } from "react";
import { X, LoaderCircle, Save } from "lucide-react";

const MAX_CIJENA = 99999999.99;

const initialForm = {
    Naziv: "",
    Opis: "",
    TrajanjeMinuta: "30",
    Cijena: "",
};

const getFormForService = (service) =>
    service
        ? {
              Naziv: service.Naziv ?? "",
              Opis: service.Opis ?? "",
              TrajanjeMinuta: String(service.TrajanjeMinuta ?? ""),
              Cijena: String(service.Cijena ?? "").replace(",", "."),
          }
        : initialForm;

const formatPriceInput = (value) => {
    let formatted = value.replace(",", ".").replace(/[^\d.]/g, "");

    const parts = formatted.split(".");

    if (parts.length > 2) {
        formatted = `${parts[0]}.${parts.slice(1).join("")}`;
    }

    const [integerPart = "", decimalPart] = formatted.split(".");

    const normalizedInteger = integerPart.slice(0, 8);

    if (decimalPart !== undefined) {
        return `${normalizedInteger}.${decimalPart.slice(0, 2)}`;
    }

    return normalizedInteger;
};

const validateForm = (form) => {
    const errors = {};

    const naziv = form.Naziv.trim();
    const opis = form.Opis.trim();
    const trajanje = Number(form.TrajanjeMinuta);
    const cijena = Number(form.Cijena);

    if (!naziv) {
        errors.Naziv = "Naziv usluge je obavezan.";
    } else if (naziv.length > 120) {
        errors.Naziv = "Naziv može imati najviše 120 znakova.";
    }

    if (opis.length > 300) {
        errors.Opis = "Opis može imati najviše 300 znakova.";
    }

    if (
        !form.TrajanjeMinuta ||
        !Number.isInteger(trajanje) ||
        trajanje < 1 ||
        trajanje > 32767
    ) {
        errors.TrajanjeMinuta =
            "Trajanje mora biti cijeli broj između 1 i 32767 minuta.";
    }

    if (
        !form.Cijena ||
        !/^\d{1,8}(\.\d{1,2})?$/.test(form.Cijena) ||
        !Number.isFinite(cijena) ||
        cijena < 0 ||
        cijena > MAX_CIJENA
    ) {
        errors.Cijena =
            "Unesite cijenu od 0 do 99.999.999,99 KM, s najviše dvije decimale.";
    }

    return errors;
};

const UslugeModal = ({ service, onClose, onSave }) => {
    const [form, setForm] = useState(() => getFormForService(service));
    const [errors, setErrors] = useState({});
    const [serverError, setServerError] = useState("");
    const [saving, setSaving] = useState(false);
    const [previousService, setPreviousService] = useState(service);

    const isEditing = Boolean(service);

    if (service !== previousService) {
        setPreviousService(service);
        setForm(getFormForService(service));
        setErrors({});
        setServerError("");
    }

    const updateField = (field, value) => {
        setForm((previous) => ({
            ...previous,
            [field]: value,
        }));

        setErrors((previous) => ({
            ...previous,
            [field]: "",
        }));

        setServerError("");
    };

    const handleSubmit = async (event) => {
        event.preventDefault();

        if (saving) return;

        const validationErrors = validateForm(form);

        setErrors(validationErrors);
        setServerError("");

        if (Object.keys(validationErrors).length > 0) {
            return;
        }

        const payload = {
            Naziv: form.Naziv.trim(),
            Opis: form.Opis.trim(),
            TrajanjeMinuta: Number(form.TrajanjeMinuta),
            Cijena: Number(form.Cijena),
        };

        try {
            setSaving(true);
            await onSave(payload);
        } catch (error) {
            setServerError(
                error.message || "Došlo je do greške prilikom spremanja usluge."
            );
        } finally {
            setSaving(false);
        }
    };

    const inputClass = (field) =>
        `w-full rounded-lg border bg-white px-3 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:ring-2 dark:bg-slate-900 dark:text-white ${
            errors[field]
                ? "border-red-400 focus:border-red-500 focus:ring-red-500/20 dark:border-red-700"
                : "border-slate-200 focus:border-teal-500 focus:ring-teal-500/20 dark:border-slate-700"
        }`;

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
            onMouseDown={(event) => {
                if (event.target === event.currentTarget && !saving) {
                    onClose();
                }
            }}
        >
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="usluga-modal-title"
                className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900"
            >
                <div className="flex items-center justify-between border-b border-slate-200 px-6 py-5 dark:border-slate-700">
                    <div>
                        <h2
                            id="usluga-modal-title"
                            className="text-xl font-bold text-slate-900 dark:text-white"
                        >
                            {isEditing ? "Uredi uslugu" : "Nova usluga"}
                        </h2>
                        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                            Unesite podatke o stomatološkoj usluzi.
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        disabled={saving}
                        aria-label="Zatvori modal"
                        className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:cursor-not-allowed disabled:opacity-50 dark:hover:bg-slate-800 dark:hover:text-white"
                    >
                        <X size={20} />
                    </button>
                </div>

                <form onSubmit={handleSubmit} noValidate>
                    <div className="space-y-5 p-6">
                        {serverError && (
                            <div
                                role="alert"
                                className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300"
                            >
                                {serverError}
                            </div>
                        )}

                        <div>
                            <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
                                Naziv usluge *
                            </label>

                            <input
                                type="text"
                                value={form.Naziv}
                                maxLength={120}
                                autoFocus
                                disabled={saving}
                                placeholder="Npr. Kompozitni ispun"
                                onChange={(e) =>
                                    updateField("Naziv", e.target.value)
                                }
                                className={inputClass("Naziv")}
                            />

                            <div className="mt-1 flex justify-between">
                                {errors.Naziv ? (
                                    <p className="text-xs text-red-600 dark:text-red-400">
                                        {errors.Naziv}
                                    </p>
                                ) : (
                                    <span />
                                )}
                                <span className="text-xs text-slate-400">
                                    {form.Naziv.length}/120
                                </span>
                            </div>
                        </div>

                        <div>
                            <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
                                Opis
                            </label>

                            <textarea
                                value={form.Opis}
                                maxLength={300}
                                rows={3}
                                disabled={saving}
                                placeholder="Kratak opis usluge..."
                                onChange={(e) =>
                                    updateField("Opis", e.target.value)
                                }
                                className={`${inputClass("Opis")} resize-none`}
                            />

                            <div className="mt-1 flex justify-between">
                                {errors.Opis ? (
                                    <p className="text-xs text-red-600 dark:text-red-400">
                                        {errors.Opis}
                                    </p>
                                ) : (
                                    <span />
                                )}
                                <span className="text-xs text-slate-400">
                                    {form.Opis.length}/300
                                </span>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <div>
                                <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
                                    Trajanje (minute) *
                                </label>

                                <input
                                    type="text"
                                    inputMode="numeric"
                                    value={form.TrajanjeMinuta}
                                    maxLength={5}
                                    disabled={saving}
                                    placeholder="30"
                                    onChange={(e) =>
                                        updateField(
                                            "TrajanjeMinuta",
                                            e.target.value.replace(/\D/g, "").slice(0, 5)
                                        )
                                    }
                                    className={inputClass("TrajanjeMinuta")}
                                />

                                {errors.TrajanjeMinuta && (
                                    <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                                        {errors.TrajanjeMinuta}
                                    </p>
                                )}
                            </div>

                            <div>
                                <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
                                    Cijena (KM) *
                                </label>

                                <input
                                    type="text"
                                    inputMode="decimal"
                                    value={form.Cijena}
                                    disabled={saving}
                                    placeholder="80.00"
                                    onChange={(e) =>
                                        updateField(
                                            "Cijena",
                                            formatPriceInput(e.target.value)
                                        )
                                    }
                                    className={inputClass("Cijena")}
                                />

                                {errors.Cijena && (
                                    <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                                        {errors.Cijena}
                                    </p>
                                )}
                            </div>
                        </div>

                        <p className="text-xs text-slate-500 dark:text-slate-400">
                            * Obavezna polja. Cijenu možete unijeti s decimalnom
                            tačkom ili zarezom.
                        </p>
                    </div>

                    <div className="flex flex-col-reverse gap-3 border-t border-slate-200 px-6 py-4 sm:flex-row sm:justify-end dark:border-slate-700">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={saving}
                            className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                        >
                            Odustani
                        </button>

                        <button
                            type="submit"
                            disabled={saving}
                            className="inline-flex items-center justify-center gap-2 rounded-lg bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            {saving ? (
                                <>
                                    <LoaderCircle size={17} className="animate-spin" />
                                    Spremanje...
                                </>
                            ) : (
                                <>
                                    <Save size={17} />
                                    {isEditing ? "Spremi izmjene" : "Dodaj uslugu"}
                                </>
                            )}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default UslugeModal;
