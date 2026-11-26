import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import Botao from "../../componentes/Botao.jsx";
import Mensagem from "../../componentes/Mensagem.jsx";
import { api } from "../../lib/api.js";
import { corpoCliente } from "../../cliente/regras.js";
import { CamposPessoa, DadosPessoa, Sucesso } from "../comum.jsx";
import { useFuncionario } from "../CodigoFuncionario.jsx";
import { useEnvio } from "../ganchos.js";
import { formVazio } from "../pessoas.js";

export default function CadastrarPessoa({ tipo }) {
  const ehCliente = tipo === "cliente";
  const { garantirCodigo } = useFuncionario();
  const codigoRef = useRef("");
  const ir = useNavigate();
  const { enviando, erro, enviar } = useEnvio();
  const [form, setForm] = useState(() => formVazio(tipo));
  const [previa, setPrevia] = useState(null);
  const mudar = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const rota = ehCliente ? "clientes" : "funcionarios";
  const base = `/func/${rota}`;

  const aposCadastro = (codigo, jaExistia) =>
    ir(`/app/${rota}/cadastrado/${codigo}`, { replace: true, state: { jaExistia } });

  const finalizar = (e) => {
    e.preventDefault();
    enviar(async () => {
      const corpo = corpoCliente(form);
      const codigo = await garantirCodigo({ gerente: !ehCliente });
      codigoRef.current = codigo;
      const p = await api.post(`${base}/preview`, corpo, { codigo });
      if (ehCliente) {
        setPrevia(p);
        return;
      }
      if (p.existe) return aposCadastro(p.codigo, true);
      const r = await api.post(base, { ...corpo, codigo: p.codigo }, { codigo });
      aposCadastro(r.codigo, false);
    });
  };

  const confirmar = () =>
    enviar(async () => {
      const r = await api.post(base, { ...corpoCliente(form), codigo: previa.codigo }, { codigo: codigoRef.current });
      aposCadastro(r.codigo, false);
    });

  if (previa?.existe) {
    return (
      <>
        <Sucesso>Este CPF já está cadastrado! CODIGO DO CLIENTE: {previa.codigo}</Sucesso>
        <Botao cor="amarelo" to={`/app/reservas/nova?cliente=${previa.codigo}`}>
          Fazer reserva
        </Botao>
        <Botao to={`/app/clientes/${previa.codigo}`}>Ver dados do cliente</Botao>
        <Botao cor="contorno" onClick={() => setPrevia(null)}>
          Voltar
        </Botao>
      </>
    );
  }

  if (previa) {
    return (
      <>
        <h2>Confirme os dados do cliente</h2>
        <DadosPessoa pessoa={{ ...form, codigo: previa.codigo }} tipo="cliente" />
        <Mensagem>{erro?.message}</Mensagem>
        <Botao onClick={confirmar} disabled={enviando}>
          Confirmar cadastro
        </Botao>
        <Botao cor="contorno" onClick={() => setPrevia(null)} disabled={enviando}>
          Corrigir dados
        </Botao>
      </>
    );
  }

  return (
    <form noValidate onSubmit={finalizar} className="form-func">
      <CamposPessoa tipo={tipo} valores={form} aoMudar={mudar} />
      <Mensagem>{erro?.message}</Mensagem>
      <div className="par-func">
        <Botao type="submit" disabled={enviando}>
          Finalizar cadastro
        </Botao>
        <Botao to="/app" cor="contorno">
          Cancelar
        </Botao>
      </div>
    </form>
  );
}
