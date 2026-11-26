import { Navigate, useSearchParams } from "react-router-dom";
import Cartao from "../../componentes/Cartao.jsx";
import { api } from "../../lib/api.js";
import { Espera } from "../comum.jsx";
import { useCarregar } from "../ganchos.js";
import BarraBusca, { lerFiltros, temFiltro } from "./BarraBusca.jsx";
import BotoesQuartos from "./BotoesQuartos.jsx";

export default function BuscaQuartos() {
  const [params] = useSearchParams();
  const q = (params.get("q") ?? "").trim();
  const filtros = lerFiltros(params);
  const chave = params.toString();
  const vazia = !q && !temFiltro(filtros);
  const busca = useCarregar(`busca:${chave}`, () => api.get("/quartos", { consulta: { busca: q, ...filtros } }));
  if (vazia) return <Navigate to="/andares" replace />;
  return (
    <>
      <BarraBusca key={chave} inicial={q} filtrosIniciais={filtros} />
      {!busca.dados ? (
        <Espera busca={busca} voltar="/andares" />
      ) : (
        <Cartao voltar="/andares" titulo={busca.dados.length ? "Resultados compatíveis com a pesquisa!" : "Nenhum quarto encontrado com essa busca."}>
          <BotoesQuartos quartos={busca.dados} />
        </Cartao>
      )}
    </>
  );
}
