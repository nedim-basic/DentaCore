
import { useState, useEffect, useRef } from "react";
import profilApi from "../services/profilApi";
import {
    UserCircle,
    Mail,
    Phone,
    MapPin,
    ShieldCheck,
    LockKeyhole,
    Save,
    Camera,
    Eye,
    EyeOff,
    
    BadgeCheck,
} from "lucide-react";

function Profil() {
    const [profile, setProfile] = useState({
    ime: "",
    prezime: "",
    email: "",
    telefon: "",
    adresa: "",
    korisnickoIme: "",
    uloga: "",
    datumKreiranja: null,
    aktivan: false,
});

const [isLoading, setIsLoading] = useState(true);
const [isSaving, setIsSaving] = useState(false);
const [isChangingPassword, setIsChangingPassword] = useState(false);
const [password, setPassword] = useState({
        current: "",
        new: "",
        confirm: "",
    });

    const [showPassword, setShowPassword] = useState(false);
    const [message, setMessage] = useState("");
    const photoInputRef = useRef(null);
    const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
    
useEffect(() => {
    const loadProfil = async () => {
        try {
            setIsLoading(true);

            const result = await profilApi.get();

            setProfile((previous) => ({
                ...previous,
                ...result.data,
            }));
        } catch (error) {
            setMessage(error.message);
        } finally {
            setIsLoading(false);
        }
    };

    loadProfil();
}, []);

    const handleProfileChange = (e) => {
        setProfile({
            ...profile,
            [e.target.name]: e.target.value,
        });
    };

    const handlePasswordChange = (e) => {
        setPassword({
            ...password,
            [e.target.name]: e.target.value,
        });
    };

    const handleProfileSave = async (e) => {
    e.preventDefault();

    try {
        setIsSaving(true);
        setMessage("");

        const result = await profilApi.update({
            ime: profile.ime,
            prezime: profile.prezime,
            email: profile.email,
            telefon: profile.telefon,
            adresa: profile.adresa,
        });

        setProfile((previous) => ({
            ...previous,
            ...result.data,
        }));

        setMessage("Podaci profila su uspješno sačuvani.");
    } catch (error) {
        setMessage(error.message);
    } finally {
        setIsSaving(false);
    }
};


const handlePhotoUpload = async (e) => {
    const file = e.target.files?.[0];

    if (!file) return;

    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

    if (!allowedTypes.includes(file.type)) {
        setMessage("Dozvoljeni formati su JPG, PNG i WEBP.");
        e.target.value = "";
        return;
    }

    if (file.size > 5 * 1024 * 1024) {
        setMessage("Fotografija ne smije biti veća od 5 MB.");
        e.target.value = "";
        return;
    }

    try {
        setIsUploadingPhoto(true);
        setMessage("");

        const result = await profilApi.uploadPhoto(file);

        setProfile((previous) => ({
            ...previous,
            ...result.data,
        }));

        window.dispatchEvent(new Event("profile-updated"));

        setMessage("Profilna fotografija je uspješno promijenjena.");
    } catch (error) {
        setMessage(error.message);
    } finally {
        setIsUploadingPhoto(false);
        e.target.value = "";
    }
};

const handlePhotoRemove = async () => {
    try {
        setIsUploadingPhoto(true);
        setMessage("");

        const result = await profilApi.removePhoto();

        setProfile((previous) => ({
            ...previous,
            ...result.data,
        }));

        window.dispatchEvent(new Event("profile-updated"));

        setMessage("Profilna fotografija je uklonjena.");
    } catch (error) {
        setMessage(error.message);
    } finally {
        setIsUploadingPhoto(false);
    }
};

const getInitials = () => {
    const first = profile.ime?.charAt(0) || "";
    const last = profile.prezime?.charAt(0) || "";

    return `${first}${last}`.toUpperCase() || "U";
};

const photoUrl = profile.profilnaSlika
    ? `http://localhost:5000${profile.profilnaSlika}`
    : null;

const handlePasswordSave = async (e) => {
    e.preventDefault();

    if (!password.current || !password.new || !password.confirm) {
        setMessage("Popunite sva polja za promjenu lozinke.");
        return;
    }

    if (password.new.length < 8) {
        setMessage("Nova lozinka mora imati najmanje 8 karaktera.");
        return;
    }

    if (password.new !== password.confirm) {
        setMessage("Nova lozinka i potvrda se ne podudaraju.");
        return;
    }

    if (password.current === password.new) {
        setMessage("Nova lozinka mora biti drugačija od trenutne.");
        return;
    }

    try {
        setIsChangingPassword(true);
        setMessage("");

        const result = await profilApi.changePassword({
            currentPassword: password.current,
            newPassword: password.new,
            confirmPassword: password.confirm,
        });

        setMessage(
            result.message || "Lozinka je uspješno promijenjena."
        );

        setPassword({
            current: "",
            new: "",
            confirm: "",
        });

        setShowPassword(false);

    } catch (error) {
        setMessage(error.message || "Greška pri promjeni lozinke.");
    } finally {
        setIsChangingPassword(false);
    }
};


    const inputClass =
        "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10 dark:border-slate-700 dark:bg-slate-900 dark:text-white";

    const labelClass =
        "mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300";

    return (
        
        <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8 bg-slate-50 dark:bg-slate-950">

            {/* Page heading */}
            <div>
                <p className="text-sm font-medium text-teal-600">
                    KORISNIČKI NALOG
                </p>
                <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                    Moj profil
                </h1>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                    Pregledajte i upravljajte svojim ličnim podacima i sigurnošću naloga.
                </p>
            </div>

            {/* Feedback message */}
            {message && (
                <div className="rounded-xl border border-teal-200 bg-teal-50 px-4 py-3 text-sm text-teal-800 dark:border-teal-900 dark:bg-teal-950/40 dark:text-teal-300">
                    {message}
                </div>
            )}

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">

                {/* Profile summary */}
                <div className="space-y-6">
                    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-950">

                        <div className="h-28 bg-gradient-to-r from-teal-600 to-cyan-500" />

                        <div className="px-6 pb-6">
                            
                        <div className="-mt-12 flex items-end justify-between">
                            <div className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-2xl border-4 border-white bg-teal-100 text-2xl font-bold text-teal-700 shadow-sm dark:border-slate-950 dark:bg-teal-900 dark:text-teal-300">
                                {photoUrl ? (
                                    <img
                                        src={photoUrl}
                                        alt="Profilna fotografija"
                                        className="h-full w-full object-cover"
                                    />
                                ) : (
                                    getInitials()
                                )}
                            </div>
                            
                            <div className="mb-1 flex gap-2">
                                <input
                                    ref={photoInputRef}
                                    type="file"
                                    accept="image/jpeg,image/png,image/webp"
                                    onChange={handlePhotoUpload}
                                    className="hidden"
                                />

                                <button
                                    type="button"
                                    disabled={isUploadingPhoto}
                                    onClick={() => photoInputRef.current?.click()}
                                    className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-900"
                                >
                                    <Camera size={15} />
                                    {isUploadingPhoto ? "Učitavanje..." : "Promijeni"}
                                </button>
                            
                                {profile.profilnaSlika && (
                                    <button
                                        type="button"
                                        disabled={isUploadingPhoto}
                                        onClick={handlePhotoRemove}
                                        className="rounded-lg border border-red-200 px-3 py-2 text-xs font-medium text-red-600 transition hover:bg-red-50 disabled:opacity-50 dark:border-red-900 dark:hover:bg-red-950/30"
                                    >
                                        Ukloni
                                    </button>
                                )}
                            </div>
                        </div>


                            <div className="mt-4">
                                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                                    {profile.ime} {profile.prezime}
                                </h2>
                                <p className="mt-1 text-sm text-slate-500">
                                    {profile.email}
                                </p>

                                <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-teal-50 px-3 py-1.5 text-xs font-semibold text-teal-700 dark:bg-teal-950/50 dark:text-teal-400">
                                    <BadgeCheck size={15} />
                                    {profile.uloga}
                                </div>
                            </div>

                            <div className="mt-6 space-y-4 border-t border-slate-100 pt-5 dark:border-slate-800">
                                <div className="flex items-center gap-3 text-sm text-slate-600 dark:text-slate-400">
                                    <UserCircle size={17} className="text-slate-400" />
                                    <span>@{profile.korisnickoIme}</span>
                                </div>

                                <div className="flex items-center gap-3 text-sm text-slate-600 dark:text-slate-400">
                                    <Phone size={17} className="text-slate-400" />
                                    <span>{profile.telefon}</span>
                                </div>

                                <div className="flex items-center gap-3 text-sm text-slate-600 dark:text-slate-400">
                                    <MapPin size={17} className="text-slate-400" />
                                    <span>{profile.adresa}</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Account information */}
                    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-950">
                        <div className="flex items-center gap-3">
                            <div className="rounded-xl bg-blue-50 p-2.5 text-blue-600 dark:bg-blue-950/50 dark:text-blue-400">
                                <ShieldCheck size={20} />
                            </div>
                            <div>
                                <h3 className="font-semibold text-slate-900 dark:text-white">
                                    Status naloga
                                </h3>
                                <p className="text-xs text-slate-500">
                                    Informacije o pristupu
                                </p>
                            </div>
                        </div>

                        <div className="mt-5 flex items-center justify-between">
                            <span className="text-sm text-slate-500">
                                Status
                            </span>
                            <span className="flex items-center gap-2 text-sm font-semibold text-emerald-600">
                                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                                Aktivan
                            </span>
                        </div>

                        <div className="mt-4 flex items-center justify-between">
                            <span className="text-sm text-slate-500">
                                Uloga
                            </span>
                            <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
                                {profile.uloga}
                            </span>
                        </div>

                        <div className="mt-4 flex items-center justify-between">
                            <span className="text-sm text-slate-500">
                                Korisničko ime
                            </span>
                            <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
                                {profile.korisnickoIme}
                            </span>
                        </div>
                    </div>
                </div>

                {/* Main content */}
                <div className="space-y-6 lg:col-span-2">

                    {/* Personal information */}
                    <form
                        onSubmit={handleProfileSave}
                        className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-950"
                    >
                        <div className="mb-6 flex items-center gap-3">
                            <div className="rounded-xl bg-teal-50 p-2.5 text-teal-600 dark:bg-teal-950/50 dark:text-teal-400">
                                <UserCircle size={21} />
                            </div>
                            <div>
                                <h2 className="font-semibold text-slate-900 dark:text-white">
                                    Lični podaci
                                </h2>
                                <p className="text-xs text-slate-500">
                                    Uredite osnovne informacije o sebi.
                                </p>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                            <div>
                                <label className={labelClass}>Ime</label>
                                <input
                                    name="ime"
                                    value={profile.ime}
                                    onChange={handleProfileChange}
                                    className={inputClass}
                                    required
                                />
                            </div>

                            <div>
                                <label className={labelClass}>Prezime</label>
                                <input
                                    name="prezime"
                                    value={profile.prezime}
                                    onChange={handleProfileChange}
                                    className={inputClass}
                                    required
                                />
                            </div>

                            <div>
                                <label className={labelClass}>E-mail adresa</label>
                                <div className="relative">
                                    <Mail size={17} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                                    <input
                                        type="email"
                                        name="email"
                                        value={profile.email}
                                        onChange={handleProfileChange}
                                        className={`${inputClass} pl-11`}
                                        required
                                    />
                                </div>
                            </div>

                            <div>
                                <label className={labelClass}>Telefon</label>
                                <div className="relative">
                                    <Phone size={17} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                                    <input
                                        name="telefon"
                                        value={profile.telefon}
                                        onChange={handleProfileChange}
                                        className={`${inputClass} pl-11`}
                                    />
                                </div>
                            </div>

                            <div className="sm:col-span-2">
                                <label className={labelClass}>Adresa</label>
                                <div className="relative">
                                    <MapPin size={17} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                                    <input
                                        name="adresa"
                                        value={profile.adresa}
                                        onChange={handleProfileChange}
                                        className={`${inputClass} pl-11`}
                                    />
                                </div>
                            </div>
                        </div>

                        <div className="mt-6 flex justify-end border-t border-slate-100 pt-5 dark:border-slate-800">
                            <button
                                type="submit"
                                disabled={isSaving || isLoading}
                                className="flex items-center gap-2 rounded-xl bg-teal-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                <Save size={17} />
                                {isSaving ? "Čuvanje..." : "Sačuvaj promjene"}
                            </button>
                        </div>
                    </form>

                    {/* Password section */}
                    <form
                        onSubmit={handlePasswordSave}
                        className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-950"
                    >
                        <div className="mb-6 flex items-center gap-3">
                            <div className="rounded-xl bg-orange-50 p-2.5 text-orange-600 dark:bg-orange-950/50 dark:text-orange-400">
                                <LockKeyhole size={21} />
                            </div>
                            <div>
                                <h2 className="font-semibold text-slate-900 dark:text-white">
                                    Sigurnost naloga
                                </h2>
                                <p className="text-xs text-slate-500">
                                    Promijenite svoju lozinku.
                                </p>
                            </div>
                        </div>

                        <div className="space-y-5">
                            {[
                                { label: "Trenutna lozinka", name: "current" },
                                { label: "Nova lozinka", name: "new" },
                                { label: "Potvrdite novu lozinku", name: "confirm" },
                            ].map((field) => (
                                <div key={field.name}>
                                    <label className={labelClass}>
                                        {field.label}
                                    </label>

                                    <div className="relative">
                                        <input
                                            type={showPassword ? "text" : "password"}
                                            name={field.name}
                                            value={password[field.name]}
                                            onChange={handlePasswordChange}
                                            className={`${inputClass} pr-12`}
                                            placeholder="Unesite lozinku"
                                        />

                                        <button
                                            type="button"
                                            onClick={() => setShowPassword(!showPassword)}
                                            className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                                            aria-label="Prikaži ili sakrij lozinku"
                                        >
                                            {showPassword ? (
                                                <EyeOff size={18} />
                                            ) : (
                                                <Eye size={18} />
                                            )}
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>

                        <div className="mt-4 rounded-xl bg-slate-50 p-4 dark:bg-slate-900">
                            <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
                                Sigurnosna preporuka
                            </p>
                            <p className="mt-1 text-xs leading-relaxed text-slate-500">
                                Koristite najmanje 8 karaktera i kombinujte velika i mala slova, brojeve i posebne znakove.
                            </p>
                        </div>

                        <div className="mt-6 flex justify-end border-t border-slate-100 pt-5 dark:border-slate-800">
                            <button
                                type="submit"
                                disabled={isChangingPassword}
                                className="flex items-center gap-2 rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-900"
                            >
                                <LockKeyhole size={17} />
                                                    
                                {isChangingPassword
                                    ? "Promjena u toku..."
                                    : "Promijeni lozinku"}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
        
    );
}

export default Profil;
