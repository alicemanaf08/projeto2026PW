import { dataBr } from "../../lib/formatar.js";
import { Espera } from "../comum.jsx";
import { useFuncionario } from "../CodigoFuncionario.jsx";
import { useCarregar } from "../ganchos.js";

const quando = (iso) => `${dataBr(iso)} ${String(iso).slice(11, 16)}`;

export default function Logs() {
  const { chamar } = useFuncionario();
  const busca = useCarregar("logs", () => chamar("/func/logs", {}, { gerente: true }));
  if (!busca.dados) return <Espera busca={busca} voltar="/app/consultar" />;
  return (
    <>
      <h2>Registro de ações</h2>
      {busca.dados.length === 0 && <p className="centro">Nenhuma ação registrada.</p>}
      <ul className="lista-logs">
        {busca.dados.map((l) => (
          <li key={l.id}>
            <strong>{l.acao}</strong> · {l.detalhe}
            <small>
              {quando(l.quando)} · {l.cod_funcionario ?? "sistema"}
            </small>
          </li>
        ))}
      </ul>
    </>
  );
}
