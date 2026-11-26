import { useState } from "react";
import { useNavigate } from "react-router-dom";
import Botao from "../../componentes/Botao.jsx";
import Campo from "../../componentes/Campo.jsx";
import Mensagem from "../../componentes/Mensagem.jsx";
import { useFuncionario } from "../CodigoFuncionario.jsx";
import { useEnvio } from "../ganchos.js";

const VAZIO = { numero: "", descricao: "", valor_diaria: "", camas_casal: "0", camas_solteiro: "0", ar: false, banheira: false, status: "livre" };

export default function CadastrarQuarto() {
  const { chamar } = useFuncionario();
  const ir = useNavigate();
  const { enviando, erro, enviar } = useEnvio();
  const [f, setF] = useState(VAZIO);
  const mudar = (k, v) => setF((a) => ({ ...a, [k]: v }));

  const finalizar = (e) => {
    e.preventDefault();
    enviar(async () => {
      const corpo = {
        numero: f.numero.trim().toUpperCase(),
        descricao: f.descricao.trim(),
        valor_diaria: Number(String(f.valor_diaria).replace(",", ".")),
        camas_casal: Number(f.camas_casal) || 0,
        camas_solteiro: Number(f.camas_solteiro) || 0,
        ar: f.ar,
        banheira: f.banheira,
        status: f.status,
      };
      const r = await chamar("/func/quartos", { metodo: "POST", corpo }, { gerente: true });
      ir(`/app/quartos/${r.numero}`, { replace: true, state: { aviso: `Quarto ${r.numero} cadastrado.` } });
    });
  };

  return (
    <form noValidate onSubmit={finalizar} className="form-func">
      <h2>Cadastrar quarto</h2>
      <Campo name="numero" rotulo="Número do quarto (EX: A1)" maxLength={4} value={f.numero} onChange={(e) => mudar("numero", e.target.value)} />
      <Campo como="textarea" name="descricao" rotulo="Descrição" rows={4} maxLength={200} value={f.descricao} onChange={(e) => mudar("descricao", e.target.value)} dica={`${f.descricao.length}/200 caracteres`} />
      <Campo name="valor_diaria" rotulo="Valor da diária (R$)" inputMode="decimal" value={f.valor_diaria} onChange={(e) => mudar("valor_diaria", e.target.value)} />
      <div className="par-func">
        <Campo name="camas_casal" rotulo="Camas de casal" type="number" min="0" value={f.camas_casal} onChange={(e) => mudar("camas_casal", e.target.value)} />
        <Campo name="camas_solteiro" rotulo="Camas de solteiro" type="number" min="0" value={f.camas_solteiro} onChange={(e) => mudar("camas_solteiro", e.target.value)} />
      </div>
      <Campo como="select" name="status" rotulo="Status do quarto" value={f.status} onChange={(e) => mudar("status", e.target.value)}>
        <option value="livre">Livre</option>
        <option value="interditado">Interditado</option>
      </Campo>
      <label className="marcar-func">
        <input type="checkbox" name="ar" checked={f.ar} onChange={(e) => mudar("ar", e.target.checked)} />
        Ar-condicionado
      </label>
      <label className="marcar-func">
        <input type="checkbox" name="banheira" checked={f.banheira} onChange={(e) => mudar("banheira", e.target.checked)} />
        Banheira
      </label>
      <Mensagem>{erro?.message}</Mensagem>
      <div className="par-func">
        <Botao type="submit" disabled={enviando}>
          Finalizar cadastro
        </Botao>
        <Botao to="/app/andares" cor="contorno">
          Cancelar
        </Botao>
      </div>
    </form>
  );
}
