import Andares from "./telas/Andares.jsx";
import EditarAndar from "./telas/EditarAndar.jsx";
import ApagarPessoa from "./telas/ApagarPessoa.jsx";
import BuscarPessoa from "./telas/BuscarPessoa.jsx";
import BuscarQuarto from "./telas/BuscarQuarto.jsx";
import Cadastrado from "./telas/Cadastrado.jsx";
import CadastrarPessoa from "./telas/CadastrarPessoa.jsx";
import CadastrarQuarto from "./telas/CadastrarQuarto.jsx";
import Consultar from "./telas/Consultar.jsx";
import DadosPessoaTela from "./telas/DadosPessoaTela.jsx";
import EditarPessoa from "./telas/EditarPessoa.jsx";
import EditarQuarto from "./telas/EditarQuarto.jsx";
import FazerReserva from "./telas/FazerReserva.jsx";
import ListaReservas from "./telas/ListaReservas.jsx";
import Logs from "./telas/Logs.jsx";
import QuartoFunc from "./telas/QuartoFunc.jsx";
import QuartosAndar from "./telas/QuartosAndar.jsx";
import ReservaFunc from "./telas/ReservaFunc.jsx";
import ResultadosPessoas from "./telas/ResultadosPessoas.jsx";
import EmBreve from "../componentes/EmBreve.jsx";
import InicioFuncionario from "./InicioFuncionario.jsx";

export const telasFuncionario = [
  { path: "", tela: 1, nome: "Início", el: <InicioFuncionario /> },
  { path: "cadastrar-cliente", tela: 2, nome: "Cadastrar cliente", el: <CadastrarPessoa tipo="cliente" /> },
  { path: "clientes/cadastrado/:cod", tela: 3, nome: "Cliente cadastrado", el: <Cadastrado tipo="cliente" /> },
  { path: "cadastrar-funcionario", tela: 4, nome: "Cadastrar funcionário", el: <CadastrarPessoa tipo="funcionario" /> },
  { path: "funcionarios/cadastrado/:cod", tela: 5, nome: "Funcionário cadastrado", el: <Cadastrado tipo="funcionario" /> },
  { path: "consultar", tela: 6, nome: "Consultar", el: <Consultar /> },
  { path: "consultar/cliente", tela: 7, nome: "Buscar cliente", el: <BuscarPessoa tipo="cliente" /> },
  { path: "consultar/cliente/resultados", tela: 9, nome: "Resultados (clientes) ou nenhum encontrado (8)", el: <ResultadosPessoas tipo="cliente" /> },
  { path: "clientes/:cod", tela: 10, nome: "Dados do cliente", el: <DadosPessoaTela tipo="cliente" /> },
  { path: "clientes/:cod/editar", tela: 11, nome: "Editar cliente", el: <EditarPessoa tipo="cliente" /> },
  { path: "clientes/:cod/apagar", tela: 14, nome: "Apagar cliente (códigos de gerente 12 e 13; excluído 15)", el: <ApagarPessoa tipo="cliente" /> },
  { path: "consultar/funcionario", tela: 16, nome: "Buscar funcionário", el: <BuscarPessoa tipo="funcionario" /> },
  { path: "consultar/funcionario/resultados", tela: 18, nome: "Resultados (funcionários) ou nenhum encontrado (17)", el: <ResultadosPessoas tipo="funcionario" /> },
  { path: "funcionarios/:cod", tela: 19, nome: "Dados do funcionário", el: <DadosPessoaTela tipo="funcionario" /> },
  { path: "funcionarios/:cod/editar", tela: 20, nome: "Editar funcionário", el: <EditarPessoa tipo="funcionario" /> },
  { path: "funcionarios/:cod/apagar", tela: 23, nome: "Apagar funcionário (códigos 21 e 22; excluído 24)", el: <ApagarPessoa tipo="funcionario" /> },
  { path: "consultar/quarto", tela: 25, nome: "Buscar quarto", el: <BuscarQuarto /> },
  { path: "andares", tela: null, nome: "Mapa de andares", el: <Andares /> },
  { path: "andares/:letra", tela: null, nome: "Quartos do andar", el: <QuartosAndar /> },
  { path: "andares/:letra/status", tela: null, nome: "Editar status do andar", el: <EditarAndar /> },
  { path: "quartos/:numero", tela: null, nome: "Quarto (livre ou reservado)", el: <QuartoFunc /> },
  { path: "quartos/:numero/editar", tela: null, nome: "Editar quarto", el: <EditarQuarto /> },
  { path: "quartos/novo", tela: null, nome: "Cadastrar quarto (gerente)", el: <CadastrarQuarto /> },
  { path: "reservas", tela: null, nome: "Lista de reservas", el: <ListaReservas /> },
  { path: "reservas/nova", tela: null, nome: "Fazer reserva", el: <FazerReserva /> },
  { path: "reservas/:id", tela: null, nome: "Reserva (editar e apagar)", el: <ReservaFunc /> },
  { path: "logs", tela: null, nome: "Registro de ações (gerente)", el: <Logs /> },
];

export const elementoDaTela = (t) => t.el ?? <EmBreve compacto tela={t.tela ?? "extra"} nome={t.nome} etapa="F" />;
