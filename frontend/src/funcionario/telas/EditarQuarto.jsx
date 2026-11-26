import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import Botao from "../../componentes/Botao.jsx";
import Campo from "../../componentes/Campo.jsx";
import Mensagem from "../../componentes/Mensagem.jsx";
import { api } from "../../lib/api.js";
import { Espera } from "../comum.jsx";
import { useFuncionario } from "../CodigoFuncionario.jsx";
import { useCarregar, useEnvio } from "../ganchos.js";

export default function EditarQuarto() {
  const { numero } = useParams();
  const busca = useCarregar(`quarto|${numero}`, () => api.get(`/func/quartos/${encodeURIComponent(numero)}`));
  if (!busca.dados) return <Espera busca={busca} voltar={`/app/quartos/${numero}`} />;
  return <Formulario quarto={busca.dados.quarto} />;
}

function Formulario({ quarto }) {
  const { chamar } = useFuncionario();
  const ir = useNavigate();
  const { enviando, erro, enviar } = useEnvio();
  const [descricao, setDescricao] = useState(quarto.descricao ?? "");
  const [interditado, setInterditado] = useState(Boolean(quarto.interditado));
  const voltar = `/app/quartos/${quarto.numero}`;

  const concluir = (e) => {
    e.preventDefault();
    enviar(async () => {
      await chamar(`/func/quartos/${quarto.numero}`, { metodo: "PUT", corpo: { descricao: descricao.trim(), interditado: interditado ? 1 : 0 } }, { gerente: true });
      ir(voltar, { replace: true, state: { aviso: "Quarto atualizado." } });
    });
  };

  return (
    <form noValidate onSubmit={concluir} className="form-func">
      <h2>Editar quarto {quarto.numero}</h2>
      <Campo
        como="textarea"
        name="descricao"
        rotulo="Descrição"
        rows={5}
        maxLength={200}
        value={descricao}
        onChange={(e) => setDescricao(e.target.value)}
        dica={`${descricao.length}/200 caracteres`}
      />
      <label className="marcar-func">
        <input type="checkbox" name="interditado" checked={interditado} onChange={(e) => setInterditado(e.target.checked)} />
        Quarto interditado (não pode ser reservado)
      </label>
      <Mensagem>{erro?.message}</Mensagem>
      <div className="par-func">
        <Botao type="submit" disabled={enviando || !descricao.trim()}>
          Concluir edição
        </Botao>
        <Botao to={voltar} cor="contorno">
          Cancelar
        </Botao>
      </div>
    </form>
  );
}
