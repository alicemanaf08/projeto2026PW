import { Link, useSearchParams } from "react-router-dom";
import Botao from "../../componentes/Botao.jsx";
import Campo from "../../componentes/Campo.jsx";
import { api } from "../../lib/api.js";
import { Espera } from "../comum.jsx";
import { useCarregar } from "../ganchos.js";
import { TIPOS } from "../pessoas.js";

export default function ResultadosPessoas({ tipo }) {
  const t = TIPOS[tipo];
  const [params, setParams] = useSearchParams();
  const q = params.get("q") ?? "";
  const busca = useCarregar(`${tipo}|${q}`, () => api.get(t.api, { consulta: { q } }));

  const topo = (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        setParams({ q: new FormData(e.currentTarget).get("q").trim() });
      }}
    >
      <Campo key={q} name="q" rotulo="Buscar" rotuloOculto className="busca-topo" defaultValue={q} placeholder={t.exemplo} />
    </form>
  );

  if (!busca.dados) return <Espera busca={busca} voltar={t.busca} />;
  const lista = busca.dados;

  if (!lista.length) {
    return (
      <>
        {topo}
        <h2 className="nenhum">{t.nenhum}</h2>
        <Botao to={t.cadastrar}>{t.textoCadastrar}</Botao>
      </>
    );
  }
  return (
    <>
      {topo}
      <h2 className="nenhum">Resultados da consulta:</h2>
      <small className="dica-func">{t.dica}</small>
      {lista.map((p) => (
        <Link key={p.codigo} className="item-lista" to={`/app/${t.rota}/${p.codigo}`}>
          “{p.nome}”
          <br />
          {p.codigo}
        </Link>
      ))}
    </>
  );
}
