import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";
import Login from "../src/pages/Login";
import Dashboard from "./pages/Dashboard";
import Confirmacion from "./pages/Confirmacion";
import CambiarClave from "./pages/CambiarClave";
import RecuperarClave from "./pages/RecuperarClave";

function App() {
  return (
    // 2. Router envuelve toda la aplicación para permitir la navegación
    <Router>
      <Routes>
        {/* 1. La puerta de entrada */}
        <Route path="/" element={<Login />} />

        {/* 2. El Dashboard y sus diferentes "vistas" internas */}
        {/* Nota como todas usan el componente Dashboard, pero con distinta 'vista' */}
        <Route path="/dashboard" element={<Dashboard vista="principal" />} />
        <Route
          path="/inspecciones"
          element={<Dashboard vista="inspecciones" />}
        />
        <Route
          path="/notificaciones"
          element={<Dashboard vista="notificaciones" />}
        />
        <Route path="/perfil" element={<Dashboard vista="perfil" />} />
        <Route path="/nuevo-inspector" element={<Dashboard vista="nuevo" />} />

        {/* 3. La página de éxito que creamos antes */}
        <Route path="/confirmacion" element={<Confirmacion />} />

        <Route path="/cambiar-clave" element={<CambiarClave />} />

        <Route path="/recuperar-clave" element={<RecuperarClave />} />

        {/* 4. El "Seguro": Si la ruta no existe, vuelve al login */}
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </Router>
  );
}

export default App;
