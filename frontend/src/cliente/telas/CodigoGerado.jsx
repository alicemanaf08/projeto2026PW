import { Navigate, useLocation, useNavigate } from "react-router-dom";
import Botao from "../../componentes/Botao.jsx";
import { FundoClaro } from "../comum.jsx";
import { useCliente } from "../ContextoCliente.jsx";

export default function CodigoGerado() {
  const { state } = useLocation();
  const { recarregar } = useCliente();
  const ir = useNavigate();
  if (!state?.codigo) return <Navigate to="/" replace />;
  return (
    <FundoClaro titulo="Cadastro realizado!">
      <p className="mensagem-grande">
        O seu código de cliente é <strong>{state.codigo}</strong>, você pode usar ele para entrar na sua conta e fazer
        consultas!
      </p>
      <div className="acoes">
        <Botao
          cor="amarelo"
          onClick={async () => {
            await recarregar();
            ir("/inicio");
          }}
        >
          Ir para tela inicial!
        </Botao>
      </div>
    </FundoClaro>
  );
}
