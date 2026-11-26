import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import Botao from "../../componentes/Botao.jsx";
import Campo from "../../componentes/Campo.jsx";
import { api } from "../../lib/api.js";
import { Aviso, CLASSE_STATUS_ANDAR, Espera, ROTULO_STATUS_ANDAR, ROTULO_STATUS_QUARTO } from "../comum.jsx";
import { useCarregar } from "../ganchos.js";

export default function Andares() {
  const [params, setParams] = useSearchParams();
  const termo = (params.get("q") ?? "").trim();
  const [texto, setTexto] = useState(termo);
  const buscar = (e) => {
    e.preventDefault();
    const t = texto.trim();
    setParams(t ? { q: t } : {});
  };
  return (
    <>
      <h2>Mapa de andares</h2>
      <form noValidate className="form-func centro" onSubmit={buscar}>
        <Campo
          name="busca"
          rotulo="Pesquisar quartos"
          rotuloOculto
          className="busca-topo"
          placeholder="Pesquisar por descrição ou número"
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
        />
        <Botao type="submit" cor="amarelo" className="btn-pequeno">
          Pesquisar
        </Botao>
      </form>
      {termo ? <Resultados termo={termo} /> : <ListaAndares />}
    </>
  );
}

function ListaAndares() {
  const busca = useCarregar("andares", () => api.get("/andares"));
  if (!busca.dados) return <Espera busca={busca} />;
  return (
    <>
      <Aviso />
      {busca.dados.length === 0 && <p className="centro">Nenhum andar cadastrado.</p>}
      {busca.dados.map((a) => (
        <div key={a.letra} className="andar-bloco">
          <Botao to={`/app/andares/${a.letra}`} cor="amarelo" grande>
            Andar {a.letra}
            <small>
              {a.quartos} {a.quartos === 1 ? "quarto" : "quartos"}
            </small>
          </Botao>
          <p className="status-andar">
            Status do andar:{" "}
            <span className={`status status-${CLASSE_STATUS_ANDAR[a.status] ?? "livre"}`}>
              {ROTULO_STATUS_ANDAR[a.status] ?? a.status}
            </span>
          </p>
          <Botao to={`/app/andares/${a.letra}/status`} cor="contorno" className="btn-pequeno">
            Editar status do andar
          </Botao>
        </div>
      ))}
      <Botao to="/app/quartos/novo" cor="contorno">
        Cadastrar quarto
      </Botao>
    </>
  );
}

function Resultados({ termo }) {
  const busca = useCarregar(`busca-quartos|${termo}`, () => api.get("/quartos", { consulta: { busca: termo } }));
  if (!busca.dados) return <Espera busca={busca} />;
  return (
    <>
      <p className="centro">
        {busca.dados.length ? "Quartos compatíveis com a pesquisa:" : "Nenhum quarto encontrado com essa pesquisa."}
      </p>
      {busca.dados.map((q) => (
        <Link key={q.numero} className="item-lista" to={`/app/quartos/${q.numero}`}>
          {q.numero} · <span className={`status status-${q.status}`}>{ROTULO_STATUS_QUARTO[q.status] ?? q.status}</span>
          <small>{q.descricao}</small>
        </Link>
      ))}
    </>
  );
}
