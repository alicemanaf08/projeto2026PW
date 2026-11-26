import Cartao from "../../componentes/Cartao.jsx";
import { Espera } from "../comum.jsx";
import { useCarregar } from "../ganchos.js";

export default function InfoHotel() {
  const busca = useCarregar("/hotel/info");
  const h = busca.dados;
  if (!h) return <Espera busca={busca} voltar="/inicio" tom="laranja" />;
  return (
    <Cartao voltar="/inicio" tom="laranja" estreito titulo={h.nome.toUpperCase()}>
      <div className="info-hotel">
        <p>Endereço: {h.endereco}</p>
        <p>Telefone: {h.telefone}</p>
        <p>Telefone financeiro: {h.telefone_financeiro}</p>
        <p>
          E-mail: <span className="sem-maiusculas">{h.email}</span>
        </p>
      </div>
    </Cartao>
  );
}
