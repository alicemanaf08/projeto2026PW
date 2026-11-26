export const TIPOS = {
  cliente: {
    tipo: "cliente",
    nome: "cliente",
    api: "/func/clientes",
    rota: "clientes",
    busca: "/app/consultar/cliente",
    pedido: "Insira o código ou o nome do cliente para fazer a busca",
    exemplo: "CL XXXXX",
    nenhum: "Nenhum cliente encontrado!",
    excluido: "Cliente excluído com sucesso!",
    cadastrar: "/app/cadastrar-cliente",
    textoCadastrar: "Cadastrar cliente",
    textoApagar: "Apagar cliente",
    dica: "Clique nos retângulos para ver os dados do cliente",
    gerenteEditar: false,
  },
  funcionario: {
    tipo: "funcionario",
    nome: "funcionário",
    api: "/func/funcionarios",
    rota: "funcionarios",
    busca: "/app/consultar/funcionario",
    pedido: "Insira o código ou o nome do funcionário para fazer a busca",
    exemplo: "FN XXXXX",
    nenhum: "Nenhum funcionário encontrado!",
    excluido: "Funcionário excluído com sucesso!",
    cadastrar: "/app/cadastrar-funcionario",
    textoCadastrar: "Cadastrar funcionário",
    textoApagar: "Apagar funcionário",
    dica: "Clique nos retângulos para ver os dados do funcionário",
    gerenteEditar: true,
  },
};

const ENDERECO = ["rua", "numero", "bairro", "cidade", "estado"];
export const camposDe = (tipo) =>
  tipo === "cliente"
    ? ["nome", "cpf", "nascimento", "telefone", "email", ...ENDERECO, "relacionados"]
    : ["nome", "cpf", "nascimento", "telefone", "cargo", ...ENDERECO];

export const formVazio = (tipo) => Object.fromEntries(camposDe(tipo).map((k) => [k, ""]));
export const formDe = (tipo, dados) => Object.fromEntries(camposDe(tipo).map((k) => [k, dados?.[k] ?? ""]));
