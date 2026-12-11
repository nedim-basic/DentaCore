
import { useState, useEffect } from "react";
import { NavLink } from "react-router-dom";
import useAuth from "../Context/useAuth";
import {
    Menu,
    X,
    LayoutDashboard,
    CalendarDays,
    Users,
    Stethoscope,
    Package,
    UserRoundCog,
    Wallet,
    ShieldCheck,
    UserCircle,
    Settings,
    ChevronRight,
    LogOut,
} from "lucide-react";


const navigation = [
    {
        title: "GLAVNO",
        items: [
            { name: "Dashboard", path: "/dashboard", icon: LayoutDashboard },
            { name: "Termini", path: "/termini", icon: CalendarDays },
            { name: "Pacijenti", path: "/pacijenti", icon: Users },
        ],
    },
    {
        title: "KLINIKA",
        items: [
            { name: "Usluge", path: "/usluge", icon: Stethoscope },
            { name: "Zalihe", path: "/zalihe", icon: Package },
            { name: "Zaposlenici", path: "/zaposlenici", icon: UserRoundCog },
        ],
    },
    {
        title: "ADMINISTRACIJA",
        items: [
            { name: "Finansije", path: "/finansije", icon: Wallet },
            { name: "Korisnici", path: "/korisnici", icon: ShieldCheck },
        ],
    },
];

function Navbar() {
    const [isOpen, setIsOpen] = useState(false);
    const { user, logout } = useAuth();
    const closeMenu = () => setIsOpen(false);
    const [profilePhoto, setProfilePhoto] = useState(null);

useEffect(() => {
    const loadProfilePhoto = async () => {
        try {
            const token = localStorage.getItem("token");

            const response = await fetch("/api/profil", {
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            });

            if (!response.ok) return;

            const result = await response.json();

            setProfilePhoto(result.data?.profilnaSlika ?? null);
        } catch (error) {
            console.error("Greška pri učitavanju profilne slike:", error);
        }
    };

    loadProfilePhoto();

    window.addEventListener("profile-updated", loadProfilePhoto);

    return () => {
        window.removeEventListener("profile-updated", loadProfilePhoto);
    };
}, []);
    const linkClass = ({ isActive }) =>
        `flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition-all
        ${
            isActive
                ? "bg-teal-600 text-white shadow-md shadow-teal-600/20"
                : "text-slate-600 hover:bg-slate-100 hover:text-teal-700 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-teal-400"
        }`;

    return (
        <>
            {/* Top navigation */}
            <header className="sticky top-0 z-40 flex h-16 w-full shrink-0 items-center justify-between border-b border-slate-200 bg-white px-4 dark:border-slate-800 dark:bg-slate-950 sm:px-6">
                <div className="flex items-center gap-3">
                    <button
                        onClick={() => setIsOpen(true)}
                        className="rounded-xl p-2 text-slate-600 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                        aria-label="Otvori meni"
                    >
                        <Menu size={23} />
                    </button>

                    <div className="flex items-center gap-2">
                        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-600 text-white">
                            <Stethoscope size={21} />
                        </div>

                        <div>
                            <h1 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">
                                Denta<span className="text-teal-600">Core</span>
                            </h1>
                            <p className="hidden text-[10px] font-medium uppercase tracking-widest text-slate-400 sm:block">
                                Clinic management
                            </p>
                        </div>
                    </div>
                </div>

                <NavLink
                    to="/profil"
                    className="flex items-center gap-3 rounded-xl p-2 transition hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                    <div className="hidden text-right sm:block">
                        <p className="text-sm font-semibold text-slate-800 dark:text-white">
                        {user?.ime} {user?.prezime}
                    </p>
                        
                    <p className="text-xs text-slate-500">
                        {user?.uloga}
                    </p>
                        <p className="text-xs text-slate-500">Moj profil</p>
                    </div>
                    <div className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-full bg-teal-100 text-sm font-bold text-teal-700">
  {profilePhoto ? (
    <img
      src={`http://localhost:5000${profilePhoto}`}
      alt="Profilna fotografija"
      className="h-full w-full object-cover"
    />
  ) : (
    `${user?.ime?.charAt(0) || ""}${user?.prezime?.charAt(0) || ""}`.toUpperCase() || "U"
  )}
</div>
                </NavLink>
            </header>

            {/* Overlay */}
            <div
                onClick={closeMenu}
                className={`fixed inset-0 z-40 bg-slate-950/50 transition-opacity duration-300 ${
                    isOpen
                        ? "visible opacity-100"
                        : "invisible opacity-0"
                }`}
            />

            {/* Side drawer */}
            <aside
                className={`fixed bottom-0 left-0 top-0 z-50 flex w-72 flex-col border-r border-slate-200 bg-white shadow-2xl transition-transform duration-300 dark:border-slate-800 dark:bg-slate-950 ${
                    isOpen ? "translate-x-0" : "-translate-x-full"
                }`}
            >
                {/* Sidebar header */}
                <div className="flex h-16 items-center justify-between border-b border-slate-200 px-5 dark:border-slate-800">
                    <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-600 text-white">
                            <Stethoscope size={21} />
                        </div>
                        <span className="text-lg font-bold text-slate-900 dark:text-white">
                            Denta<span className="text-teal-600">Core</span>
                        </span>
                    </div>

                    <button
                        onClick={closeMenu}
                        className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                        aria-label="Zatvori meni"
                    >
                        <X size={20} />
                    </button>
                </div>

                {/* Navigation */}
                <nav className="flex-1 space-y-7 overflow-y-auto px-4 py-6">
                    {navigation.map((section) => (
                        <div key={section.title}>
                            <p className="mb-3 px-3 text-[10px] font-bold tracking-[0.15em] text-slate-400">
                                {section.title}
                            </p>

                            <div className="space-y-1">
                                {section.items.map((item) => {
                                    const Icon = item.icon;

                                    return (
                                        <NavLink
                                            key={item.path}
                                            to={item.path}
                                            onClick={closeMenu}
                                            className={linkClass}
                                        >
                                            <Icon size={19} />
                                            <span>{item.name}</span>
                                        </NavLink>
                                    );
                                })}
                            </div>
                        </div>
                    ))}
                </nav>

                {/* User settings */}
                <div className="border-t border-slate-200 p-4 dark:border-slate-800">
                    <p className="mb-3 px-3 text-[10px] font-bold tracking-[0.15em] text-slate-400">
                        KORISNIČKI NALOG
                    </p>

                    <NavLink
                        to="/profil"
                        onClick={closeMenu}
                        className={linkClass}
                    >
                        <UserCircle size={19} />
                        <span>Moj profil</span>
                        <ChevronRight size={16} className="ml-auto" />
                    </NavLink>

                    <NavLink
                        to="/postavke"
                        onClick={closeMenu}
                        className={linkClass}
                    >
                        <Settings size={19} />
                        <span>Postavke</span>
                    </NavLink>

                    <button
                        onClick={() => {
                            logout();
                            closeMenu();
                        }}
                        className="mt-1 flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-red-500 transition hover:bg-red-50 dark:hover:bg-red-950/30"
                    >
                        <LogOut size={19} />
                        <span>Odjava</span>
                    </button>
                </div>

                <div className="border-t border-slate-200 px-5 py-3 dark:border-slate-800">
                    <p className="text-center text-xs text-slate-400">
                        DentaCore v1.0.0
                    </p>
                </div>
            </aside>
        </>
    );
}

export default Navbar;
