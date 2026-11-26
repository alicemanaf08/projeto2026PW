import { Outlet, useLocation } from "react-router-dom";
import Voltar from "../componentes/Voltar.jsx";
import { ProvedorFuncionario } from "./CodigoFuncionario.jsx";

export default function MoldeFuncionario() {
  const { pathname } = useLocation();
  const noInicio = pathname === "/app" || pathname === "/app/";
  return (
    <ProvedorFuncionario>
      <div className="fundo-func">
        <div className="cartao-func">
          <header className="cab">
            {!noInicio && <Voltar />}
            <strong>Para funcionários</strong>
            <img src="/img/logo.png" alt="Hotel Shiva" />
          </header>
          <div className="corpo">
            <Outlet />
          </div>
        </div>
      </div>
    </ProvedorFuncionario>
  );
}
