import { useState } from "react";
import { useNavigate } from "react-router-dom";
import Botao from "../../componentes/Botao.jsx";
import Campo from "../../componentes/Campo.jsx";
import Cartao from "../../componentes/Cartao.jsx";
import Mensagem from "../../componentes/Mensagem.jsx";
import { api } from "../../lib/api.js";
import CamposCliente, { CAMPOS_VAZIOS, SENHA } from "../CamposCliente.jsx";
import { useCliente } from "../ContextoCliente.jsx";
import { useEnvio } from "../ganchos.js";
import { corpoCliente } from "../regras.js";

export default function EditarDados() {
  const { cliente, atualizar } = useCliente();
  const ir = useNavigate();
  const { enviando, erro, enviar } = useEnvio();
  const [f, setF] = useState(() => ({
    ...Object.fromEntries(Object.keys(CAMPOS_VAZIOS).map((k) => [k, cliente[k] ?? ""])),
    relacionados: cliente.relacionados ?? "",
    senha: "",
    confirmar_senha: "",
  }));
  const mudar = (nome, valor) => setF((antes) => ({ ...antes, [nome]: valor }));

  const salvar = () =>
    enviar(async () => {
      const { senha, confirmar_senha, ...dados } = f;
      const trocaSenha = senha || confirmar_senha ? { senha, confirmar_senha } : {};
      if (!senha && confirmar_senha) throw new Error("As senhas não conferem.");
      const r = await api.put("/cliente/me", corpoCliente({ ...dados, ...trocaSenha }));
      atualizar(r.cliente);
      ir("/meus-dados", { replace: true, state: { aviso: "Dados atualizados." } });
    });

  return (
    <Cartao voltar="/meus-dados" tom="laranja" estreito titulo="Editar dados">
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          salvar();
        }}
      >
        <CamposCliente valores={f} aoMudar={mudar} visiveis />
        <Campo name="relacionados" rotulo="Clientes relacionados" dica="Códigos de outros clientes (ex.: CL12345), separados por vírgula. O vínculo vale para os dois lados." value={f.relacionados} onChange={(e) => mudar("relacionados", e.target.value)} />
        <Campo name="senha" rotulo="Nova senha" dica="Deixe em branco para manter a atual." autoComplete="new-password" {...SENHA} value={f.senha} onChange={(e) => mudar("senha", e.target.value)} />
        <Campo name="confirmar_senha" rotulo="Confirme a nova senha" autoComplete="new-password" {...SENHA} value={f.confirmar_senha} onChange={(e) => mudar("confirmar_senha", e.target.value)} />
        <Campo name="codigo" rotulo="Código" dica="O código não pode ser alterado." value={cliente.codigo} readOnly />
        <Mensagem>{erro?.message}</Mensagem>
        <div className="acoes">
          <Botao type="submit" cor="amarelo" disabled={enviando}>
            Salvar edição
          </Botao>
          <Botao to="/meus-dados" cor="contorno">
            Cancelar
          </Botao>
        </div>
      </form>
    </Cartao>
  );
}
