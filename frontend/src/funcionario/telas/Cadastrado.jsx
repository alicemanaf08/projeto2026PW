import { useLocation, useParams } from "react-router-dom";
import Botao from "../../componentes/Botao.jsx";
import { Sucesso } from "../comum.jsx";

export default function Cadastrado({ tipo }) {
  const { cod } = useParams();
  const { state } = useLocation();
  const ehCliente = tipo === "cliente";
  const rotulo = ehCliente ? "CLIENTE" : "FUNCIONARIO";
  const quem = ehCliente ? "Cliente" : "Funcionário";
  return (
    <>
      <Sucesso>
        {state?.jaExistia ? `Este CPF já estava cadastrado!` : `${quem} cadastrado com sucesso!`} CODIGO DO {rotulo}: {cod}
      </Sucesso>
      {ehCliente && (
        <Botao cor="verde" to={`/app/reservas/nova?cliente=${cod}`}>
          Fazer reserva
        </Botao>
      )}
      <Botao to={`/app/${ehCliente ? "clientes" : "funcionarios"}/${cod}`} cor={ehCliente ? "contorno" : "verde"}>
        Ver dados
      </Botao>
    </>
  );
}
