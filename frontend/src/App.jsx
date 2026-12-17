// TODO [Punto 4] Frontend en React (Vite) con rutas y sesión (usa main.jsx, SesionContexto.jsx, paginas/*, servicios/*).
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { SesionProvider } from './contexto/SesionContexto';
import RutaProtegida from './componentes/RutaProtegida';
import Layout from './componentes/layout/Layout';
import Login from './paginas/Login';
import Recuperar from './paginas/Recuperar';
import Dashboard from './paginas/Dashboard';
import Productos from './paginas/Productos';
import Inventario from './paginas/Inventario';
import Facturas from './paginas/Facturas';
import FacturaNueva from './paginas/FacturaNueva';
import FacturaDetalle from './paginas/FacturaDetalle';
import NoEncontrada from './paginas/NoEncontrada';
import Ajustes from './paginas/Ajustes';

// TODO: [04] Frontend desarrollado en React con React Router
export default function App() {
  return (
    <BrowserRouter>
      <SesionProvider>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/recuperar" element={<Recuperar />} />

          <Route
            element={
              <RutaProtegida>
                <Layout />
              </RutaProtegida>
            }
          >
            <Route
              index
              element={
                <RutaProtegida roles={['admin']}>
                  <Dashboard />
                </RutaProtegida>
              }
            />
            <Route
              path="productos"
              element={
                <RutaProtegida roles={['admin']}>
                  <Productos />
                </RutaProtegida>
              }
            />
            <Route
              path="productos/:id/inventario"
              element={
                <RutaProtegida roles={['admin']}>
                  <Inventario />
                </RutaProtegida>
              }
            />
            <Route path="facturas" element={<Facturas />} />
            <Route
              path="facturas/nueva"
              element={
                <RutaProtegida roles={['admin', 'vendedor']}>
                  <FacturaNueva />
                </RutaProtegida>
              }
            />
            <Route
              path="facturas/:id"
              element={
                <RutaProtegida roles={['admin', 'vendedor']}>
                  <FacturaDetalle />
                </RutaProtegida>
              }
            />
            <Route
              path="ajustes"
              element={
                <RutaProtegida roles={['admin']}>
                  <Ajustes />
                </RutaProtegida>
              }
            />
          </Route>

          <Route path="*" element={<NoEncontrada />} />
        </Routes>
      </SesionProvider>
    </BrowserRouter>
  );
}
