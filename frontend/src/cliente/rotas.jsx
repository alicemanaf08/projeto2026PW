import InicioCliente from "./InicioCliente.jsx";
import Andares from "./telas/Andares.jsx";
import ApagarReserva from "./telas/ApagarReserva.jsx";
import BuscaQuartos from "./telas/BuscaQuartos.jsx";
import Cadastro from "./telas/Cadastro.jsx";
import CodigoGerado from "./telas/CodigoGerado.jsx";
import DetalheReserva from "./telas/DetalheReserva.jsx";
import Disponibilidade from "./telas/Disponibilidade.jsx";
import EditarDados from "./telas/EditarDados.jsx";
import EditarReserva from "./telas/EditarReserva.jsx";
import InfoHotel from "./telas/InfoHotel.jsx";
import Login from "./telas/Login.jsx";
import MeusDados from "./telas/MeusDados.jsx";
import MinhasReservas from "./telas/MinhasReservas.jsx";
import NovaSenha from "./telas/NovaSenha.jsx";
import PagamentoRealizado from "./telas/PagamentoRealizado.jsx";
import PagarReserva from "./telas/PagarReserva.jsx";
import Quarto from "./telas/Quarto.jsx";
import QuartosAndar from "./telas/QuartosAndar.jsx";
import RecuperarSenha from "./telas/RecuperarSenha.jsx";
import ReservaMarcada from "./telas/ReservaMarcada.jsx";


export const telasPublicas = [
  { path: "/", tela: 1, nome: "Login", el: <Login /> },
  { path: "/cadastro", tela: 2, nome: "Cadastro", el: <Cadastro /> },
  { path: "/cadastro/pronto", tela: 3, nome: "Código gerado", el: <CodigoGerado /> },
  { path: "/senha", tela: 4, nome: "Recuperar senha", el: <RecuperarSenha /> },
  { path: "/senha/nova", tela: 5, nome: "Nova senha", el: <NovaSenha /> },
];

export const telasLogado = [
  { path: "/inicio", tela: 6, nome: "Início", el: <InicioCliente /> },
  { path: "/andares", tela: 7, nome: "Andares", el: <Andares /> },
  { path: "/andares/:letra", tela: 8, nome: "Quartos do andar (com busca)", el: <QuartosAndar /> },
  { path: "/busca", tela: 9, nome: "Resultado da busca", el: <BuscaQuartos /> },
  { path: "/quartos/:numero", tela: 10, nome: "Quarto e datas", el: <Quarto /> },
  { path: "/quartos/:numero/reservar", tela: 11, nome: "Quarto livre ou ocupado", el: <Disponibilidade /> },
  { path: "/reservas", tela: 17, nome: "Minhas reservas", el: <MinhasReservas /> },
  { path: "/reservas/:id/marcada", tela: 16, nome: "Reserva marcada", el: <ReservaMarcada /> },
  { path: "/reservas/:id", tela: 18, nome: "Detalhe da reserva", el: <DetalheReserva /> },
  { path: "/reservas/:id/pagar", tela: 13, nome: "Termos e PIX", el: <PagarReserva /> },
  { path: "/reservas/:id/paga", tela: 15, nome: "Pagamento realizado", el: <PagamentoRealizado /> },
  { path: "/reservas/:id/apagar", tela: 19, nome: "Apagar reserva", el: <ApagarReserva /> },
  { path: "/reservas/:id/editar", tela: 20, nome: "Editar reserva", el: <EditarReserva /> },
  { path: "/hotel", tela: 22, nome: "Informações do hotel", el: <InfoHotel /> },
  { path: "/meus-dados", tela: 23, nome: "Meus dados", el: <MeusDados /> },
  { path: "/meus-dados/editar", tela: 24, nome: "Editar meus dados", el: <EditarDados /> },
];
