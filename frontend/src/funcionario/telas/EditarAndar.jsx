import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import Botao from "../../componentes/Botao.jsx";
import Mensagem from "../../componentes/Mensagem.jsx";
import { api } from "../../lib/api.js";
import { useFuncionario } from "../CodigoFuncionario.jsx";
import { CLASSE_STATUS_ANDAR, Espera, ROTULO_STATUS_ANDAR } from "../comum.jsx";
import { useCarregar, useEnvio } from "../ganchos.js";

export default function EditarAndar() {
  const { letra } = useParams();
  const busca = useCarregar(`andares|${letra}`, () => api.get("/andares"));
  if (!busca.dados) return <Espera busca={busca} voltar="/app/andares" />;
  const andar = busca.dados.find((a) => a.letra === letra.toUpperCase());
  if (!andar) return <p className="centro">Andar não encontrado.</p>;
  return <Formulario andar={andar} />;
}

function Formulario({ andar }) {
  const { chamar } = useFuncionario();
  const ir = useNavigate();
  const { enviando, erro, enviar } = useEnvio();
  const [interditado, setInterditado] = useState(Boolean(andar.interditado));

  const concluir = (e) => {
    e.preventDefault();
    enviar(async () => {
      await chamar(`/func/andares/${andar.letra}`, { metodo: "PUT", corpo: { interditado: interditado ? 1 : 0 } }, { gerente: true });
      ir("/app/andares", { replace: true, state: { aviso: `Status do andar ${andar.letra} atualizado.` } });
    });
  };

  return (
    <form noValidate onSubmit={concluir} className="form-func">
      <h2>Editar status do andar {andar.letra}</h2>
      <p className="centro">
        Status atual:{" "}
        <span className={`status status-${CLASSE_STATUS_ANDAR[andar.status] ?? "livre"}`}>
          {ROTULO_STATUS_ANDAR[andar.status] ?? andar.status}
        </span>
      </p>
      <label className="marcar-func">
        <input type="checkbox" name="interditado" checked={interditado} onChange={(e) => setInterditado(e.target.checked)} />
        Andar interditado (nenhum quarto do andar pode ser reservado)
      </label>
      <span className="dica-func"></span>
      <Mensagem>{erro?.message}</Mensagem>
      <div className="par-func">
        <Botao type="submit" disabled={enviando}>
          Salvar
        </Botao>
        <Botao to="/app/andares" cor="contorno">
          Cancelar
        </Botao>
      </div>
    </form>
  );
}
