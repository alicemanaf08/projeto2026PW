import { Navigate, Outlet } from "react-router-dom";
import Carregando from "../componentes/Carregando.jsx";
import { useCliente } from "./ContextoCliente.jsx";
import TopoCliente from "./TopoCliente.jsx";

export default function AreaCliente() {
  const { cliente } = useCliente();
  if (cliente === undefined) return <Carregando />;
  if (cliente === null) return <Navigate to="/" replace />;
  return (
    <>
      <TopoCliente />
      <main className="area">
        <Outlet />
      </main>
    </>
  );
}

export function SoDeslogado({ children }) {
  const { cliente } = useCliente();
  if (cliente === undefined) return <Carregando />;
  if (cliente) return <Navigate to="/inicio" replace />;
  return children;
}
