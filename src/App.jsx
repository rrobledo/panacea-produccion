import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { AppLayout } from './components/layout/AppLayout';
import { LoginPage } from './components/auth/LoginPage';
import { OAuthCallback } from './components/auth/OAuthCallback';
import { DashboardPage } from './pages/DashboardPage';
import { PageLoader } from './components/ui';
import { ProveedoresPage } from './pages/proveedores/ProveedoresPage';
import { ProveedorCreatePage } from './pages/proveedores/ProveedorCreatePage';
import { ProveedorEditPage } from './pages/proveedores/ProveedorEditPage';
import { InsumosPage } from './pages/insumos/InsumosPage';
import { InsumoCreatePage } from './pages/insumos/InsumoCreatePage';
import { InsumoEditPage } from './pages/insumos/InsumoEditPage';
import { PreciosPropuestosPage } from './pages/insumos/PreciosPropuestosPage';
import { ProductosPage } from './pages/productos/ProductosPage';
import { ProductoCreatePage } from './pages/productos/ProductoCreatePage';
import { ProductoEditPage } from './pages/productos/ProductoEditPage';
import { ReferenciasArticulosPage } from './pages/referencias-articulos/ReferenciasArticulosPage';
import { ProcesosPage } from './pages/procesos/ProcesosPage';
import { StockArticulosPage } from './pages/stock-articulos/StockArticulosPage';
import { CosteoGrafoPage } from './pages/costeo/CosteoGrafoPage';
import { CentrosTrabajoPage } from './pages/costeo/CentrosTrabajoPage';
import { ManoObraPage } from './pages/configuracion-costos/ManoObraPage';
import { CifPage } from './pages/configuracion-costos/CifPage';
import { BienesPage } from './pages/configuracion-costos/BienesPage';
import { ParametrosPage } from './pages/configuracion-costos/ParametrosPage';
import { CierreMesPage } from './pages/configuracion-costos/CierreMesPage';
import { PreciosSugeridosPage } from './pages/reportes/PreciosSugeridosPage';
import { CostoProductoCapasPage } from './pages/reportes/CostoProductoCapasPage';
import { MaquinariaPage } from './pages/maquinaria/MaquinariaPage';
import { MaquinaCreatePage } from './pages/maquinaria/MaquinaCreatePage';
import { MaquinaEditPage } from './pages/maquinaria/MaquinaEditPage';
import { CargaDiaPage } from './pages/maquinaria/CargaDiaPage';
import { RelevamientoPage } from './pages/relevamiento/RelevamientoPage';
import { RelevamientoMasaPage } from './pages/relevamiento/RelevamientoMasaPage';
import { ComparacionPage } from './pages/relevamiento/ComparacionPage';
import { ProcesoCreatePage } from './pages/procesos/ProcesoCreatePage';
import { ProcesoEditPage } from './pages/procesos/ProcesoEditPage';
import { UbicacionesPage } from './pages/ubicaciones/UbicacionesPage';
import { UbicacionCreatePage } from './pages/ubicaciones/UbicacionCreatePage';
import { UbicacionEditPage } from './pages/ubicaciones/UbicacionEditPage';
import { OrdenesProduccionPage } from './pages/ordenes-produccion/OrdenesProduccionPage';
import { GenerarOrdenesPreviewPage } from './pages/ordenes-produccion/GenerarOrdenesPreviewPage';
import { SemanaProduccionPage } from './pages/ordenes-produccion/SemanaProduccionPage';
import { OrdenProduccionDetailPage } from './pages/ordenes-produccion/OrdenProduccionDetailPage';
import { ProductosFabricadosPage } from './pages/ordenes-produccion/ProductosFabricadosPage';
import { FacturasPage } from './pages/facturas/FacturasPage';
import { FacturaCreatePage } from './pages/facturas/FacturaCreatePage';
import { FacturaEditPage } from './pages/facturas/FacturaEditPage';
import { PlanningPage } from './pages/planning/PlanningPage';
import { ProgramacionPage } from './pages/programacion/ProgramacionPage';
import { ProduccionPage } from './pages/reportes/ProduccionPage';
import { VentasPage } from './pages/reportes/VentasPage';
import { PrecioProductosPage } from './pages/reportes/PrecioProductosPage';
import { EstimacionesPage } from './pages/reportes/EstimacionesPage';
import { CostosMateriaPrimaPage } from './pages/reportes/CostosMateriaPrimaPage';
import { CostosMateriaPrimaDetailPage } from './pages/reportes/CostosMateriaPrimaDetailPage';
import './index.css';

const PrivateRoute = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();
  const location = useLocation();
  if (loading) return <PageLoader />;
  if (!isAuthenticated) return <Navigate to={`/login?redirect=${location.pathname}`} replace />;
  return children;
};

const NotFound = () => (
  <div>
    <div className="page-header"><div className="page-title">404 – No encontrado</div></div>
    <div className="card">
      <div className="card-body" style={{ padding: 60, textAlign: 'center', color: 'var(--gray-400)' }}>
        La página que buscás no existe.
      </div>
    </div>
  </div>
);

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/auth/callback" element={<OAuthCallback />} />
            <Route path="/*" element={
              <PrivateRoute>
                <AppLayout>
                  <Routes>
                    <Route path="/" element={<DashboardPage />} />

                    {/* PROVEEDORES */}
                    <Route path="/proveedores"            element={<ProveedoresPage />} />
                    <Route path="/proveedores/create"     element={<ProveedorCreatePage />} />
                    <Route path="/proveedores/:id/edit"   element={<ProveedorEditPage />} />

                    {/* INSUMOS */}
                    <Route path="/insumos"            element={<InsumosPage />} />
                    <Route path="/insumos/create"     element={<InsumoCreatePage />} />
                    <Route path="/insumos/precios-propuestos" element={<PreciosPropuestosPage />} />
                    <Route path="/insumos/:id/edit"   element={<InsumoEditPage />} />

                    {/* PRODUCTOS */}
                    <Route path="/productos"            element={<ProductosPage />} />
                    <Route path="/productos/create"     element={<ProductoCreatePage />} />
                    <Route path="/productos/:id/edit"   element={<ProductoEditPage />} />
                    <Route path="/referencias-articulos" element={<ReferenciasArticulosPage />} />

                    {/* UBICACIONES */}
                    <Route path="/procesos"               element={<ProcesosPage />} />
                    <Route path="/stock-articulos"        element={<StockArticulosPage />} />
                    <Route path="/costeo-grafo"           element={<CosteoGrafoPage />} />
                    <Route path="/centros-trabajo"        element={<CentrosTrabajoPage />} />
                    <Route path="/configuracion-costos/mano-obra" element={<ManoObraPage />} />
                    <Route path="/configuracion-costos/cif" element={<CifPage />} />
                    <Route path="/configuracion-costos/bienes" element={<BienesPage />} />
                    <Route path="/configuracion-costos/parametros" element={<ParametrosPage />} />
                    <Route path="/configuracion-costos/cierre" element={<CierreMesPage />} />
                    <Route path="/reportes/precios-sugeridos" element={<PreciosSugeridosPage />} />
                    <Route path="/reportes/costo-producto/:id" element={<CostoProductoCapasPage />} />
                    <Route path="/maquinaria"             element={<MaquinariaPage />} />
                    <Route path="/maquinaria/create"      element={<MaquinaCreatePage />} />
                    <Route path="/maquinaria/:id/edit"    element={<MaquinaEditPage />} />
                    <Route path="/carga-dia"              element={<CargaDiaPage />} />
                    <Route path="/relevamiento"           element={<RelevamientoPage />} />
                    <Route path="/relevamiento/comparar"  element={<ComparacionPage />} />
                    <Route path="/relevamiento/:id"       element={<RelevamientoMasaPage />} />
                    <Route path="/procesos/create"        element={<ProcesoCreatePage />} />
                    <Route path="/procesos/:id/edit"      element={<ProcesoEditPage />} />

                    <Route path="/ubicaciones"            element={<UbicacionesPage />} />
                    <Route path="/ubicaciones/create"     element={<UbicacionCreatePage />} />
                    <Route path="/ubicaciones/:id/edit"   element={<UbicacionEditPage />} />

                    {/* ORDENES DE PRODUCCION */}
                    <Route path="/ordenes-produccion"         element={<OrdenesProduccionPage />} />
                    {/* Antes de /:id — si no, "generar" matchea como un id. */}
                    <Route path="/ordenes-produccion/generar" element={<GenerarOrdenesPreviewPage />} />
                    <Route path="/ordenes-produccion/:id"     element={<OrdenProduccionDetailPage />} />
                    <Route path="/productos-fabricados"    element={<ProductosFabricadosPage />} />
                    {/* Fuera de /ordenes-produccion: ahí ya hay un :id dinámico. */}
                    <Route path="/produccion/semana"       element={<SemanaProduccionPage />} />

                    {/* FACTURAS/GASTOS (ctacteprov) */}
                    <Route path="/ctacteprov"            element={<FacturasPage />} />
                    <Route path="/ctacteprov/create"     element={<FacturaCreatePage />} />
                    <Route path="/ctacteprov/:id/edit"   element={<FacturaEditPage />} />

                    {/* PLANNING / PROGRAMACION */}
                    <Route path="/planning"      element={<PlanningPage />} />
                    <Route path="/programacion"  element={<ProgramacionPage />} />

                    {/* REPORTES DE COSTOS */}
                    <Route path="/reportes/produccion"              element={<ProduccionPage />} />
                    <Route path="/reportes/ventas"                  element={<VentasPage />} />
                    <Route path="/reportes/precio-productos"        element={<PrecioProductosPage />} />
                    <Route path="/reportes/estimaciones"            element={<EstimacionesPage />} />
                    <Route path="/reportes/costo-materia-prima"     element={<CostosMateriaPrimaPage />} />
                    <Route path="/reportes/costo-materia-prima/:id" element={<CostosMateriaPrimaDetailPage />} />

                    <Route path="*" element={<NotFound />} />
                  </Routes>
                </AppLayout>
              </PrivateRoute>
            } />
          </Routes>
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
