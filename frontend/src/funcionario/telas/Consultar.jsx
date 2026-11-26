import Botao from "../../componentes/Botao.jsx";

export default function Consultar() {
  return (
    <>
      <Botao to="/app/consultar/quarto" cor="amarelo" grande>
        quarto
      </Botao>
      <Botao to="/app/consultar/cliente" cor="amarelo" grande>
        cliente
      </Botao>
      <Botao to="/app/consultar/funcionario" cor="amarelo" grande>
        funcionario
      </Botao>
    </>
  );
}
