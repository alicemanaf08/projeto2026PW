import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import Botao from "../../componentes/Botao.jsx";
import Campo from "../../componentes/Campo.jsx";
import Mensagem from "../../componentes/Mensagem.jsx";
import { api } from "../../lib/api.js";
import { corpoCliente } from "../../cliente/regras.js";
import { CamposPessoa, Espera } from "../comum.jsx";
import { useFuncionario } from "../CodigoFuncionario.jsx";
import { useCarregar, useEnvio } from "../ganchos.js";
import { formDe, TIPOS } from "../pessoas.js";

export default function EditarPessoa({ tipo }) {
  const t = TIPOS[tipo];
  const { cod } = useParams();
  const busca = useCarregar(`${tipo}|${cod}`, () => api.get(`${t.api}/${encodeURIComponent(cod)}`));
  if (!busca.dados) return <Espera busca={busca} voltar={`/app/${t.rota}/${cod}`} />;
  return <Formulario t={t} tipo={tipo} pessoa={busca.dados} />;
}

function Formulario({ t, tipo, pessoa }) {
  const { chamar } = useFuncionario();
  const ir = useNavigate();
  const { enviando, erro, enviar } = useEnvio();
  const [form, setForm] = useState(() => formDe(tipo, pessoa));
  const voltar = `/app/${t.rota}/${pessoa.codigo}`;

  const salvar = (e) => {
    e.preventDefault();
    enviar(async () => {
      if (t.gerenteEditar) await chamar(`${t.api}/${pessoa.codigo}`, { metodo: "PUT", corpo: corpoCliente(form) }, { gerente: true });
      else await api.put(`${t.api}/${pessoa.codigo}`, corpoCliente(form));
      ir(voltar, { replace: true, state: { aviso: "Dados salvos com sucesso." } });
    });
  };

  return (
    <form noValidate onSubmit={salvar} className="form-func">
      <Campo rotulo="Código" value={pessoa.codigo} readOnly />
      <CamposPessoa tipo={tipo} valores={form} aoMudar={(k, v) => setForm((f) => ({ ...f, [k]: v }))} />
      <Mensagem>{erro?.message}</Mensagem>
      <div className="par-func">
        <Botao type="submit" disabled={enviando}>
          Salvar edição
        </Botao>
        <Botao to={voltar} cor="contorno">
          Cancelar
        </Botao>
      </div>
    </form>
  );
}
