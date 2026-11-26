import { useNavigate, useParams } from "react-router-dom";
import Cartao from "../../componentes/Cartao.jsx";
import Mensagem from "../../componentes/Mensagem.jsx";
import { CabecalhoQuarto, Espera, FormDatas } from "../comum.jsx";
import { useCarregar } from "../ganchos.js";

export default function Quarto() {
  const { numero } = useParams();
  const ir = useNavigate();
  const busca = useCarregar(`/quartos/${encodeURIComponent(numero)}`);
  const quarto = busca.dados;
  if (!quarto) return <Espera busca={busca} voltar="/andares" />;
  return (
    <Cartao voltar={`/andares/${quarto.andar}`}>
      <CabecalhoQuarto quarto={quarto} />
      {quarto.status === "interditado" ? (
        <Mensagem>Quarto interditado: não pode ser reservado no momento.</Mensagem>
      ) : (
        <FormDatas
          textoBotao="Consultar data para reserva"
          aoConsultar={(entrada, saida) => ir(`/quartos/${quarto.numero}/reservar?${new URLSearchParams({ entrada, saida })}`)}
        />
      )}
    </Cartao>
  );
}
