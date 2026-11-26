import { Link, useNavigate } from "react-router-dom";
import { IconePessoa, IconeSair } from "../componentes/Icones.jsx";
import { useCliente } from "./ContextoCliente.jsx";

export default function TopoCliente() {
  const { sair } = useCliente();
  const ir = useNavigate();
  return (
    <header className="topo">
      <Link to="/inicio" className="inicio">
        <span className="marca">
          <img src="/img/icone.png" alt="" />
        </span>
        Início
      </Link>
      <Link to="/meus-dados">
        Meus dados <IconePessoa />
      </Link>
      <button
        type="button"
        className="sair"
        onClick={async () => {
          await sair();
          ir("/");
        }}
      >
        Sair <IconeSair />
      </button>
    </header>
  );
}
