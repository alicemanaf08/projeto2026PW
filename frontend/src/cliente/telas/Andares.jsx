import Botao from "../../componentes/Botao.jsx";
import Cartao from "../../componentes/Cartao.jsx";
import { Espera } from "../comum.jsx";
import { useCarregar } from "../ganchos.js";

export default function Andares() {
  const busca = useCarregar("/andares");
  if (!busca.dados) return <Espera busca={busca} voltar="/inicio" />;
  return (
    <Cartao voltar="/inicio" titulo="Escolha um andar para ver os quartos disponíveis!">
      {busca.dados.length === 0 && <p className="centro">Nenhum andar cadastrado.</p>}
      <div className="grade-botoes">
        {busca.dados.map((a) => (
          <Botao key={a.letra} to={`/andares/${a.letra}`} grande>
            Andar {a.letra}
            {a.status !== "livre" && <small>{a.status}</small>}
          </Botao>
        ))}
      </div>
    </Cartao>
  );
}
