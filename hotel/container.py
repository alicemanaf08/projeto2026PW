from .banco import Banco
from .config import Config
from .repositorios import (AndarRepositorio, ClienteRepositorio, FuncionarioRepositorio,
                           LogRepositorio, QuartoRepositorio, ReservaRepositorio)
from .servicos import HotelServico, RecuperacaoSenha, ReservaServico, Sistema

banco = Banco(Config.DATABASE, Config.SCHEMA)
clientes = ClienteRepositorio(banco)
funcionarios = FuncionarioRepositorio(banco)
andares = AndarRepositorio(banco)
quartos = QuartoRepositorio(banco)
reservas = ReservaRepositorio(banco)
logs = LogRepositorio(banco)
hotel = HotelServico(andares, quartos, reservas)
reserva_servico = ReservaServico(hotel, reservas)
recuperacao = RecuperacaoSenha()
sistema = Sistema(clientes, funcionarios, andares, quartos, reservas, logs, hotel, reserva_servico, recuperacao)
