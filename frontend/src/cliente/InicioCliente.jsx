import Botao from "../componentes/Botao.jsx";
import Cartao from "../componentes/Cartao.jsx";

export default function InicioCliente() {
  return (
    <Cartao>
      <div className="grade-botoes">
        <Botao to="/andares" cor="verde" grande>
          Consultar quartos
        </Botao>
        <Botao to="/reservas" cor="oliva" grande>
          Minhas reservas
        </Botao>
        <Botao to="/hotel" cor="laranja" grande>
          Informações hotel
        </Botao>
      </div>
    </Cartao>
  );
}
