import {
  RouterProvider,
  Route,
  createRoutesFromElements,
  createBrowserRouter,
  Navigate,
} from "react-router-dom";

import AuthProvider from "./Context/AuthProvider";

import MainLayout from "./Layouts/MainLayout";
import ProtectedRoute from "./Layouts/Protectedroute";
import PublicRoute from "./Layouts/PublicRoute";

import NotFound from "./Pages/NotFound";
import Forbidden from "./Pages/Forbidden";
import Dashboard from "./Pages/Dashboard";
import Pacijenti from "./Pages/Pacijenti";
import Profil from "./Pages/Profil";
import Login from "./Pages/Login";
import Termini from "./Pages/Termini";
import Korisnici from "./Pages/Korisnici";
import Usluge from "./Pages/Usluge";
import Zalihe from "./Pages/Zalihe";
import Finansije from "./Pages/Finansije";
import Zaposlenici from "./Pages/Zaposlenici";

const router = createBrowserRouter(
  createRoutesFromElements(
    <>
      {/* Javne rute */}
      <Route element={<PublicRoute />}>
        <Route path="/login" element={<Login />} />
      </Route>

      {/* Zaštićene rute - prijava korisnika */}
      <Route element={<ProtectedRoute />}>
        <Route path="/" element={<MainLayout />}>
          <Route index element={<Navigate to="/dashboard" replace />} />

          {/* 403 - bez dodatne provjere dopuštenja */}
          <Route path="403" element={<Forbidden />} />

          {/* Dashboard */}
          <Route element={<ProtectedRoute permission="dashboard.view" />}>
            <Route path="dashboard" element={<Dashboard />} />
          </Route>

          {/* Pacijenti */}
          <Route element={<ProtectedRoute permission="pacijenti.view" />}>
            <Route path="pacijenti" element={<Pacijenti />} />
          </Route>

          {/* Profil */}
          <Route element={<ProtectedRoute permission="profil.view" />}>
            <Route path="profil" element={<Profil />} />
          </Route>

          <Route element={<ProtectedRoute permission="usluge.view" />}>
            <Route path="usluge" element={<Usluge />} />
          </Route>

          {/* Termini */}
          <Route element={<ProtectedRoute permission="termini.view" />}>
            <Route path="termini" element={<Termini />} />
          </Route>
          {/* Zalihe */}
          <Route element={<ProtectedRoute permission="zalihe.view" />}>
            <Route path="zalihe" element={<Zalihe />} />
          </Route>

          {/* Finansije */}
          <Route element={<ProtectedRoute permission="finansije.view" />}>
            <Route path="finansije" element={<Finansije />} />
          </Route>

          {/* Korisnici */}
          <Route element={<ProtectedRoute permission="korisnici.view" />}>
            <Route path="korisnici" element={<Korisnici />} />
          </Route>

          <Route element={<ProtectedRoute permission="zaposlenici.view" />}>
            <Route path="zaposlenici" element={<Zaposlenici />} />
          </Route>
          <Route element={<ProtectedRoute permission="smjene.view" />}>
            <Route path="smjene" element={<Zaposlenici />} />
          </Route>
        </Route>
      </Route>

      {/* Nepostojeće rute */}
      <Route path="*" element={<NotFound />} />
    </>,
  ),
);

const App = () => {
  return (
    <AuthProvider>
      <RouterProvider router={router} />
    </AuthProvider>
  );
};

export default App;
