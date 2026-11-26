import { useState } from "react";
import { useParams } from "react-router-dom";
import Botao from "../../componentes/Botao.jsx";
import Mensagem from "../../componentes/Mensagem.jsx";
import { api } from "../../lib/api.js";
import { Espera } from "../comum.jsx";
import { useFuncionario } from "../CodigoFuncionario.jsx";
import { useCarregar, useEnvio } from "../ganchos.js";
import { TIPOS } from "../pessoas.js";

export default function ApagarPessoa({ tipo }) {
  const t = TIPOS[tipo];
  const { cod } = useParams();
  const { chamar } = useFuncionario();
  const { enviando, erro, enviar } = useEnvio();
  const [apagado, setApagado] = useState(false);
  const busca = useCarregar(`${tipo}|${cod}`, () => api.get(`${t.api}/${encodeURIComponent(cod)}`));

  if (apagado) {
    return (
      <>
        <h2 className="excluido">{t.excluido}</h2>
        <Botao to="/app">Voltar ao início</Botao>
      </>
    );
  }
  if (!busca.dados) return <Espera busca={busca} voltar={`/app/${t.rota}/${cod}`} />;
  const p = busca.dados;
  const apagar = () =>
    enviar(async () => {
      await chamar(`${t.api}/${p.codigo}`, { metodo: "DELETE" }, { gerente: true });
      setApagado(true);
    });

  return (
    <>
      <p className="pergunta">
        Deseja apagar o {t.nome} “{p.nome}” ({p.codigo})?
      </p>
      <Mensagem>{erro?.message}</Mensagem>
      <Botao to={`/app/${t.rota}/${p.codigo}`} cor="perigo">
        Cancelar
      </Botao>
      <Botao cor="vermelho" onClick={apagar} disabled={enviando}>
        {t.textoApagar}
      </Botao>
    </>
  );
}
