import { useParams } from "react-router-dom";
import Cartao from "../../componentes/Cartao.jsx";
import { Espera } from "../comum.jsx";
import { useCarregar } from "../ganchos.js";
import BarraBusca from "./BarraBusca.jsx";
import BotoesQuartos from "./BotoesQuartos.jsx";

export default function QuartosAndar() {
  const { letra } = useParams();
  const busca = useCarregar(`/andares/${encodeURIComponent(letra)}/quartos`);
  return (
    <>
      <BarraBusca />
      {!busca.dados ? (
        <Espera busca={busca} voltar="/andares" />
      ) : (
        <Cartao voltar="/andares" titulo="Escolha um quarto para ver mais informações sobre ele!">
          {busca.dados.length === 0 && <p className="centro">Nenhum quarto neste andar.</p>}
          <BotoesQuartos quartos={busca.dados} />
        </Cartao>
      )}
    </>
  );
}
