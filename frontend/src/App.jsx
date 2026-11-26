import { Navigate, Route, Routes } from "react-router-dom";
import Cartao from "./componentes/Cartao.jsx";
import Botao from "./componentes/Botao.jsx";
import AreaCliente, { SoDeslogado } from "./cliente/AreaCliente.jsx";
import { ProvedorCliente } from "./cliente/ContextoCliente.jsx";
import { telasLogado, telasPublicas } from "./cliente/rotas.jsx";
import MoldeFuncionario from "./funcionario/MoldeFuncionario.jsx";
import { elementoDaTela as telaFunc, telasFuncionario } from "./funcionario/rotas.jsx";
import Vitrine from "./Vitrine.jsx";

function NaoEncontrada() {
  return (
    <main className="area">
      <Cartao titulo="Página não encontrada" estreito>
        <div className="acoes">
          <Botao to="/">Ir para o início</Botao>
        </div>
      </Cartao>
    </main>
  );
}

function SiteCliente() {
  return (
    <ProvedorCliente>
      <Routes>
        {telasPublicas.map((t) => (
          <Route
            key={t.path}
            path={t.path}
            element={t.path === "/" ? <SoDeslogado>{t.el}</SoDeslogado> : t.el}
          />
        ))}
        <Route element={<AreaCliente />}>
          {telasLogado.map((t) => (
            <Route key={t.path} path={t.path} element={t.el} />
          ))}
        </Route>
        <Route path="*" element={<NaoEncontrada />} />
      </Routes>
    </ProvedorCliente>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/componentes" element={<Vitrine />} />
      <Route path="/app" element={<MoldeFuncionario />}>
        {telasFuncionario.map((t) =>
          t.path === "" ? (
            <Route key="inicio" index element={telaFunc(t)} />
          ) : (
            <Route key={t.path} path={t.path} element={telaFunc(t)} />
          ),
        )}
        <Route path="*" element={<Navigate to="/app" replace />} />
      </Route>
      <Route path="/*" element={<SiteCliente />} />
    </Routes>
  );
}
