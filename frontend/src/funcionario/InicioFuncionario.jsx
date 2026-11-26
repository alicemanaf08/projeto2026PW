import Botao from "../componentes/Botao.jsx";

export default function InicioFuncionario() {
  return (
    <>
      <Botao to="/app/consultar" cor="amarelo" grande>
        Consultar
      </Botao>
      <Botao to="/app/cadastrar-cliente" cor="verde" grande>
        Cadastrar cliente
      </Botao>
      <Botao to="/app/cadastrar-funcionario" cor="verde" grande>
        Cadastrar funcionário
      </Botao>
    </>
  );
}
