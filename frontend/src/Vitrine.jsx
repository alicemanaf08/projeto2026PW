import { useState } from "react";
import Botao from "./componentes/Botao.jsx";
import Campo from "./componentes/Campo.jsx";
import Cartao from "./componentes/Cartao.jsx";
import Mensagem from "./componentes/Mensagem.jsx";

export default function Vitrine() {
  const [v, setV] = useState("");
  return (
    <main className="area">
      <div className="vitrine">
        <Cartao titulo="Vitrine de componentes" voltar="/">
          <div className="linha">
            {["verde", "oliva", "laranja", "amarelo", "contorno", "perigo"].map((c) => (
              <Botao key={c} cor={c}>
                {c}
              </Botao>
            ))}
          </div>
          <br />
          <Campo rotulo="Campo normal" value={v} onChange={(e) => setV(e.target.value)} placeholder="Digite algo" />
          <Campo rotulo="Campo com erro" erro="Mensagem de erro do campo" defaultValue="abc" />
          <Campo rotulo="Código (imutável)" readOnly value="CL12345" />
          <Campo rotulo="Descrição" como="textarea" dica="Até 200 caracteres" />
          <Mensagem>Mensagem de erro</Mensagem>
          <Mensagem tipo="ok">Mensagem de sucesso</Mensagem>
        </Cartao>
      </div>
    </main>
  );
}
