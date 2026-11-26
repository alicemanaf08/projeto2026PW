import { useParams } from "react-router-dom";
import Botao from "../../componentes/Botao.jsx";
import { api } from "../../lib/api.js";
import { Aviso, DadosPessoa, Espera } from "../comum.jsx";
import { useCarregar } from "../ganchos.js";
import { TIPOS } from "../pessoas.js";

export default function DadosPessoaTela({ tipo }) {
  const t = TIPOS[tipo];
  const { cod } = useParams();
  const busca = useCarregar(`${tipo}|${cod}`, () => api.get(`${t.api}/${encodeURIComponent(cod)}`));
  if (!busca.dados) return <Espera busca={busca} voltar={t.busca} />;
  const p = busca.dados;
  return (
    <>
      <Aviso />
      <DadosPessoa pessoa={p} tipo={tipo} />
      {tipo === "cliente" && (
        <Botao to={`/app/reservas?cliente=${p.codigo}`} cor="amarelo">
          Ver reserva
        </Botao>
      )}
      <Botao to={`/app/${t.rota}/${p.codigo}/editar`}>Editar</Botao>
      <Botao to={`/app/${t.rota}/${p.codigo}/apagar`} cor="perigo">
        Apagar
      </Botao>
    </>
  );
}
