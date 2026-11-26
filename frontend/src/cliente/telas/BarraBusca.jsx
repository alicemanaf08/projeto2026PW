import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { IconeLupa } from "../../componentes/Icones.jsx";

export const FILTROS_VAZIOS = { casal: "", solteiro: "", ar: "", banheira: "" };
const NUMEROS = ["0", "1", "2", "3", "4"];
const SIM_NAO = [["", "Tanto faz"], ["true", "Com"], ["false", "Sem"]];

export const temFiltro = (f) => Object.values(f).some((v) => v !== "");

export function lerFiltros(params) {
  return Object.fromEntries(Object.keys(FILTROS_VAZIOS).map((k) => [k, params.get(k) ?? ""]));
}

export function montarBusca(texto, filtros) {
  const p = new URLSearchParams();
  if (texto) p.set("q", texto);
  Object.entries(filtros).forEach(([k, v]) => v !== "" && p.set(k, v));
  return `/busca?${p.toString()}`;
}

function Escolha({ nome, rotulo, opcoes, valor, aoMudar }) {
  return (
    <label className="filtro">
      <span>{rotulo}</span>
      <select name={nome} value={valor} onChange={(e) => aoMudar(nome, e.target.value)}>
        {opcoes.map(([v, t]) => (
          <option key={v} value={v}>
            {t}
          </option>
        ))}
      </select>
    </label>
  );
}

export default function BarraBusca({ inicial = "", filtrosIniciais = FILTROS_VAZIOS }) {
  const ir = useNavigate();
  const [texto, setTexto] = useState(inicial);
  const [filtros, setFiltros] = useState(filtrosIniciais);
  const mudar = (k, v) => setFiltros((f) => ({ ...f, [k]: v }));
  const camas = [["", "Qualquer"], ...NUMEROS.map((n) => [n, n])];
  return (
    <form
      className="busca"
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        const t = texto.trim();
        if (t || temFiltro(filtros)) ir(montarBusca(t, filtros));
      }}
    >
      <input name="busca" aria-label="Buscar por descrição" placeholder="Buscar por descrição" value={texto} onChange={(e) => setTexto(e.target.value)} />
      <button type="submit" aria-label="Buscar">
        <IconeLupa />
      </button>
      <details className="filtros" open={temFiltro(filtrosIniciais)}>
        <summary>Filtros{temFiltro(filtros) ? " (ativos)" : ""}</summary>
        <div className="filtros-grade">
          <Escolha nome="casal" rotulo="Camas de casal" opcoes={camas} valor={filtros.casal} aoMudar={mudar} />
          <Escolha nome="solteiro" rotulo="Camas de solteiro" opcoes={camas} valor={filtros.solteiro} aoMudar={mudar} />
          <Escolha nome="ar" rotulo="Ar-condicionado" opcoes={SIM_NAO} valor={filtros.ar} aoMudar={mudar} />
          <Escolha nome="banheira" rotulo="Banheira" opcoes={SIM_NAO} valor={filtros.banheira} aoMudar={mudar} />
          {temFiltro(filtros) && (
            <button type="button" className="filtros-limpar" onClick={() => setFiltros(FILTROS_VAZIOS)}>
              Limpar filtros
            </button>
          )}
        </div>
      </details>
    </form>
  );
}
